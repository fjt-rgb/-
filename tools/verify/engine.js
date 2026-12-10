/**
 * 运行验证场景引擎（第 2–7 轮 r2.js … r7.js 共用）：在 lib.js 护栏之上，按台账页面逐个跑「运行核」。
 *
 * 场景：{ id, keys: [manual.json 老路由键…], title, fn: async (t) => {…} }
 *   id 唯一（同一新路由对应多个台账键时用 id 区分）；fn 里用 t.* 打开页面、检查、交互。
 * 等级：t.open() 全部通过 → V3；场景里显式 t.level('V4') → V4（只读交互核过）。
 *   页面通过 = level ≥ V3 且无失败检查；tools/verify/mark.js 按结果改 manual.json 的「V2 静态。」前缀。
 * 续跑：out/<name>.json 里已完成（done）的场景跳过；带过滤参数或 FRESH=1 时重跑。
 * 用法：node tools/verify/rN.js [场景 id 正则]
 * 环境：PORT（默认 9441）、SHOTS（默认 <仓库>/.shots/<name>）
 * 只读：护栏拦写；showModal 默认按「取消」回；不点保存 / 提交 / 删除。
 */
const fs = require('fs');
const path = require('path');
const L = require('./lib');

const { sleep, T } = L;
const ROOT = path.resolve(__dirname, '../..');
const ID_CACHE = path.join(ROOT, '.shots/ids.json');
const PROGRESS = path.join(ROOT, '.shots/verify-progress.md');

const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/\/sellers\/[^/?]+/, '/sellers/{sid}');
const brief = (list) => list.map((r) => `${r.m} ${strip(r.url).split('?')[0]} ${r.status || (r.blocked ? 'BLOCKED' : r.fail ? 'FAIL' : '?')}${r.total != null ? ` total=${r.total}` : ''}${r.n != null ? ` n=${r.n}` : ''}`);

const LIST_KEYS = ['list', 'rows', 'items', 'records', 'data', 'shops', 'tags', 'devices', 'tasks', 'plans', 'materials', 'spaces', 'orders', 'coupons', 'templates', 'groups'];
/** 页面 / 组件数据里第一条像业务记录的 id（同 shots.js） */
function findId(data, pick) {
  const ok = (x) => x && typeof x === 'object' && (typeof x.id === 'string' || typeof x.id === 'number') && String(x.id).length >= 4 && (!pick || pick(x));
  for (const k of LIST_KEYS) {
    const v = data && data[k];
    if (Array.isArray(v)) { const hit = v.find(ok); if (hit) return hit; }
  }
  const seen = new Set();
  const walk = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 5 || seen.has(v)) return null;
    seen.add(v);
    if (Array.isArray(v)) {
      const hit = v.find(ok); if (hit) return hit;
      for (const x of v.slice(0, 3)) { const r = walk(x, depth + 1); if (r) return r; }
      return null;
    }
    for (const [k, x] of Object.entries(v)) { if (/tab|menu|option|filter|catalog|types?$|status|stat|grid|tools|manage/i.test(k)) continue; const r = walk(x, depth + 1); if (r) return r; }
    return null;
  };
  return walk(data, 0);
}

class Ctx {
  constructor(mp, R, name) {
    this.mp = mp; this.R = R; this.name = name;
    this.ids = fs.existsSync(ID_CACHE) ? JSON.parse(fs.readFileSync(ID_CACHE, 'utf8')) : {};
    this.page = null;
    this.allowHttp = [];
  }
  /* ---------- 记录 ---------- */
  check(name, ok, ev) { return this.R.check(name, ok, ev); }
  /** 信息项：恒为 ok，只留证据（数据不足、需真机 / 测试企业等） */
  note(name, ev) { return this.R.check(`[记] ${name}`, true, ev); }
  issue(s) { this.R.issue(s); }
  level(l) { this.R.level(l); }
  shot(name) { return this.R.shot(this.mp, `${this.name}-${name}`); }
  say(s) { this.R.say(s); }

  /* ---------- 请求 / 界面日志 ---------- */
  reqs() { return L.takeReq(this.mp); }
  ui() { return L.takeUi(this.mp); }
  brief(list) { return brief(list); }
  exc() { return this.mp.__exc.splice(0); }

  /** 打开页面（reLaunch）+ 等网络空闲 + V3 通用检查。opt: { label, allowHttp: [正则], allowEmpty, shot: false, wait } */
  async open(url, opt = {}) {
    const label = opt.label || url.split('?')[0].replace(/^\//, '');
    this.mp.__exc.splice(0);
    await this.reqs(); await this.ui();
    let page;
    // 落地失败多为开发者工具卡住（旧编译 / 自动化通道失效）：抛出，由 run() 重启项目后整场景重跑
    try { page = await L.relaunch(this.mp, url, opt.wait || 400); } catch (e) {
      page = await T(this.mp.currentPage(), 8000).catch(() => null);
      throw new Error(`not landed: ${url.split('?')[0]}（当前 ${page && page.path}）`);
    }
    this.page = page;
    await L.waitIdle(this.mp, { max: opt.idleMax || 15000 });
    await sleep(opt.settle || 500);
    await this.v3(label, opt);
    if (opt.shot !== false) await this.shot(opt.shotName || label.split('/').slice(-2).join('-'));
    return page;
  }

  /** 当前页的 V3 检查：异常、HTTP 错误、加载即写、BAD 文本 */
  async v3(label, opt = {}) {
    const page = this.page = await T(this.mp.currentPage(), 8000).catch(() => this.page);
    const rq = await this.reqs();
    this.lastReqs = rq;
    const exc = this.exc();
    const t = await L.text(page);
    this.lastText = t;
    const bad = L.BAD.exec(t);
    const allow = [...(opt.allowHttp || []), ...this.allowHttp];
    const httpErr = rq.filter((r) => (r.status >= 400 || (r.fail && !r.blocked)) && !allow.some((re) => re.test(r.url)));
    const blocked = rq.filter((r) => r.blocked);
    const oks = [
      this.check(`${label}：无脚本异常`, !exc.length, exc.join(' | ').slice(0, 400) || 'none'),
      this.check(`${label}：接口无 4xx/5xx`, !httpErr.length, httpErr.length ? brief(httpErr).join('; ') : `${rq.length} 个请求`),
      this.check(`${label}：打开过程无写请求`, !blocked.length, blocked.length ? brief(blocked).join('; ') : 'none'),
      this.check(`${label}：渲染有内容且无 undefined/NaN/[object Object]`, (opt.allowEmpty || t.length > 3) && !bad,
        bad ? `含「${bad[0]}」…${L.mask(t.slice(Math.max(0, bad.index - 30), bad.index + 30))}` : `文字 ${t.length} 字；${brief(rq).slice(0, 6).join('; ')}`),
    ];
    if (oks.every(Boolean) && this.R.cur.level === 'V2') this.level('V3');
    return t;
  }

  /** 页面 / 组件数据 */
  async data(sel) {
    const page = await T(this.mp.currentPage(), 8000);
    if (!sel) return T(page.data(), 10000);
    const c = await page.$(sel);
    return c ? T(c.data(), 10000) : null;
  }
  async comp(sel) { const page = await T(this.mp.currentPage(), 8000); return page.$(sel); }
  async call(method, ...args) { const page = await T(this.mp.currentPage(), 8000); return T(page.callMethod(method, ...args), 15000, method); }
  async ccall(sel, method, ...args) { const c = await this.comp(sel); if (!c) throw new Error(`no component ${sel}`); return T(c.callMethod(method, ...args), 15000, method); }
  /** 事件对象（dataset / detail） */
  ev(dataset = {}, detail = {}) { return { currentTarget: { dataset }, target: { dataset }, detail }; }
  async text() { return L.text(await T(this.mp.currentPage(), 8000)); }
  async cur() { return T(this.mp.currentPage(), 8000); }
  async idle(o) { return L.waitIdle(this.mp, o); }
  /** 轮询直到 fn() 为真（返回其值；超时返回最后一次的值） */
  until(fn, ms = 12000, step = 500) { return L.waitFor(fn, ms, step); }

  /**
   * 跑一个只读交互：fn 执行后等空闲，返回 { reqs, exc, ui }；检查无异常、无被拦写（allowBlock 时只记录）
   */
  async act(name, fn, opt = {}) {
    await this.reqs(); await this.ui(); this.exc();
    let err = null;
    try { await fn(); } catch (e) { err = e; }
    await L.waitIdle(this.mp, { max: opt.max || 10000, min: opt.min || 1200 });
    const reqs = await this.reqs();
    const ui = await this.ui();
    const exc = this.exc();
    const blocked = reqs.filter((r) => r.blocked);
    const httpErr = reqs.filter((r) => r.status >= 400 && !(opt.allowHttp || []).some((re) => re.test(r.url)));
    const ok = !err && !exc.length && (opt.allowBlock || !blocked.length) && !httpErr.length && (!opt.ok || await opt.ok({ reqs, ui }));
    const ev = [err && `ERR ${String(err.message).slice(0, 150)}`, exc.length && `EXC ${exc.join('|').slice(0, 200)}`,
      blocked.length && `拦写 ${brief(blocked).join(',')}`, httpErr.length && `HTTP ${brief(httpErr).join(',')}`,
      opt.ev ? await opt.ev({ reqs, ui }) : null, `${brief(reqs).slice(0, 5).join('; ')}`,
      ui.length ? `UI ${ui.map((u) => `${u.k}:${u.title || ''}${u.content ? `/${u.content}` : ''}${u.items ? `[${u.items.join('|')}]` : ''}`).join(' ; ').slice(0, 200)}` : ''].filter(Boolean).join(' · ');
    this.check(name, ok, L.mask(ev));
    return { reqs, ui, exc, ok };
  }
  /** 下拉刷新：发出请求且无异常 */
  pull(label = '下拉刷新', opt = {}) {
    return this.act(label, () => this.call('onPullDownRefresh'), { ...opt, ok: async ({ reqs }) => opt.noReq || reqs.length > 0 });
  }
  /** 触底：无异常；有更多时发请求（只记录） */
  bottom(label = '触底加载', opt = {}) { return this.act(label, () => this.call('onReachBottom'), opt); }

  /** 跳转核：fn 触发后当前页路径匹配 re；随后回到原页（navigateBack） */
  async nav(name, fn, re, opt = {}) {
    const before = await this.cur();
    await this.reqs(); this.exc();
    let err;
    try { await fn(); } catch (e) { err = e; }
    await sleep(opt.wait || 2500);
    const p = await this.cur();
    const hit = re.test(p.path + (opt.withQuery ? `?${new URLSearchParams(p.query)}` : ''));
    // 打开选择页的方法（openPage）要等选择页关闭才返回：调用超时但已落到目标页 = 正常
    if (err && hit && /timeout/i.test(err.message)) err = null;
    const ok = !err && hit;
    const exc = this.exc();
    await L.waitIdle(this.mp, { max: 8000 });
    let extra = '';
    if (ok && opt.v3) { const t = await L.text(p); const bad = L.BAD.exec(t); extra = bad ? ` 目标页含「${bad[0]}」` : ` 目标页 ${t.length} 字`; if (bad) { this.check(name, false, `${p.path}${extra}`); return p; } }
    if (opt.check) extra += ` ${await opt.check(p)}`;
    this.check(name, ok && !exc.length, `${err ? `ERR ${err.message} ` : ''}→ ${p.path}?${Object.entries(p.query || {}).map(([k, v]) => `${k}=${String(v).slice(0, 24)}`).join('&')}${extra}${exc.length ? ` EXC ${exc[0]}` : ''}`);
    if (opt.back !== false && p.path !== before.path) { await this.mp.navigateBack().catch(() => {}); await sleep(1500); }
    return p;
  }
  /** 以 navigateTo + eventChannel init 打开选择页等 */
  async navInit(url, init, events, wait) {
    const p = await L.navWithInit(this.mp, url, init, events, wait);
    this.page = p;
    return p;
  }
  takeBack() { return L.takeBack(this.mp); }
  answerModal(y) { return L.answerModal(this.mp, y); }
  answerSheet(i) { return L.answerSheet(this.mp, i); }

  /**
   * 取真实 id：src = { list: 列表页 url, sel?: 组件选择器, pick?: (rec)=>bool, field?: 'id' }
   *               | { api: [path, query], pick?, field? }
   * 结果缓存在 .shots/ids.json（键 = cacheKey || JSON(src)）
   */
  async id(src, cacheKey) {
    const key = cacheKey || JSON.stringify(src.list ? [src.list, src.sel || ''] : src.api);
    if (this.ids[key] && !process.env.NOCACHE) return this.ids[key];
    let rec = null;
    try {
      if (src.list) {
        await L.relaunch(this.mp, src.list.startsWith('/') ? src.list : `/${src.list}`, 500);
        await L.waitIdle(this.mp);
        await sleep(800);
        const d = await this.data(src.sel);
        rec = findId(d, src.pick);
      } else {
        await this.sid();
        const r = await L.apiGet(this.mp, src.api[0], src.api[1]);
        const rows = Array.isArray(r.data) ? r.data : r.data ? [r.data] : [];
        rec = rows.find((x) => x && x.id && (!src.pick || src.pick(x)));
      }
    } catch (e) { this.say(`  id fail ${key} ${e.message}`); }
    await this.reqs(); this.exc();
    const v = rec ? String(src.field ? rec[src.field] : rec.id) : null;
    if (v && v !== 'undefined') { this.ids[key] = v; fs.writeFileSync(ID_CACHE, JSON.stringify(this.ids, null, 1)); }
    return v && v !== 'undefined' ? v : null;
  }
  /** 当前企业 id（首页请求里取，缓存） */
  async sid() {
    if (this.ids.__sid) { await this.mp.evaluate((s) => { getApp().__sid = s; }, this.ids.__sid); return this.ids.__sid; }
    await L.relaunch(this.mp, '/pages/page-tabBar/index?key=index', 500);
    await L.waitIdle(this.mp);
    const s = await L.sellerId(this.mp);
    if (s) { this.ids.__sid = s; fs.writeFileSync(ID_CACHE, JSON.stringify(this.ids, null, 1)); }
    await this.reqs();
    return s;
  }
  api(p, q) { return L.apiGet(this.mp, p, q); }
  /** 当前账号信息（职位 / 是否管理员） */
  async account() {
    return this.mp.evaluate(() => {
      const a = wx.getStorageSync('account') || {};
      return { position: (a.staff && a.staff.position) || a.position || '', roles: a.roles || (a.staff && a.staff.roles) || '' };
    });
  }
  /** 元素点按 */
  async tap(sel, i = 0) {
    const page = await this.cur();
    const els = await page.$$(sel);
    if (!els[i]) throw new Error(`no element ${sel}[${i}]`);
    await els[i].tap();
  }
  async count(sel) { const page = await this.cur(); return (await page.$$(sel)).length; }
}

/** 进度文件：每个场景结束追加一行 */
function progress(name, rec) {
  const fail = rec.checks.filter((c) => !c.ok).length;
  fs.appendFileSync(PROGRESS, `- ${new Date().toISOString().slice(0, 16)} ${name} ${rec.page} → ${rec.level}${fail ? ` FAIL×${fail}` : ' ok'}\n`);
}

/**
 * 开发者工具独占锁：多个 rN.js 可同时编写 / 运行，但同一时刻只有一个场景驱动开发者工具。
 * 锁目录 .shots/devtools.lock（内含 pid）；持锁进程已退出则视为陈旧锁并接管。
 */
const LOCK = path.join(ROOT, '.shots/devtools.lock');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
async function lock(who) {
  for (let i = 0; ; i += 1) {
    try { fs.mkdirSync(LOCK); fs.writeFileSync(path.join(LOCK, 'pid'), `${process.pid} ${who}`); return; } catch (e) {
      let pid = 0; let owner = '';
      try { [pid, owner] = fs.readFileSync(path.join(LOCK, 'pid'), 'utf8').split(' '); pid = Number(pid); } catch (e2) { /* 刚建还没写 pid */ }
      if (pid && !alive(pid)) { fs.rmSync(LOCK, { recursive: true, force: true }); continue; }
      if (i % 30 === 0) console.log(`  … 等开发者工具锁（${owner || pid}）`);
      await sleep(2000);
    }
  }
}
function unlock() {
  try { if (fs.readFileSync(path.join(LOCK, 'pid'), 'utf8').startsWith(`${process.pid} `)) fs.rmSync(LOCK, { recursive: true, force: true }); } catch (e) { /* 无锁 */ }
}
process.on('exit', unlock);
process.on('SIGINT', () => { unlock(); process.exit(130); });
process.on('SIGTERM', () => { unlock(); process.exit(143); });

/** 重启开发者工具项目（调用方须持锁）：close → open → auto（端口不开再 auto） */
const CLI = '/Applications/wechatwebdevtools.app/Contents/MacOS/cli';
const portOpen = (port = Number(process.env.PORT || 9441)) => new Promise((r) => {
  const s = require('net').connect(port, '127.0.0.1'); s.on('connect', () => { s.end(); r(true); }); s.on('error', () => r(false));
});
async function restartDevtools() {
  const { execFileSync } = require('child_process');
  const cli = (args, ms) => { try { execFileSync(CLI, args, { stdio: 'ignore', timeout: ms }); } catch (e) { console.log(`  cli ${args[0]}: ${String(e.message).slice(0, 80)}`); } };
  const port = String(process.env.PORT || 9441);
  console.log('  >> 重启开发者工具项目');
  cli(['close', '--project', ROOT], 60000);
  cli(['open', '--project', ROOT], 120000);
  for (let i = 0; i < 4 && !(await portOpen()); i += 1) {
    cli(['auto', '--project', ROOT, '--auto-port', port], 330000);
    for (let k = 0; k < 20 && !(await portOpen()); k += 1) await sleep(3000);
  }
  await sleep(10000);
  return portOpen();
}

async function session(fn) {
  const mp = await L.connect();
  try { await L.guard(mp); return await fn(mp); } finally { await mp.disconnect().catch(() => {}); }
}

async function run(name, scenarios) {
  const SHOTS = process.env.SHOTS || path.join(ROOT, '.shots', name);
  const R = new L.Recorder(path.join(__dirname, 'out'), SHOTS, name);
  const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
  if (!fs.existsSync(PROGRESS)) fs.writeFileSync(PROGRESS, '# 运行验证进度（r2–r7）\n\n');
  const ids = new Set(scenarios.map((s) => s.id));
  if (ids.size !== scenarios.length) throw new Error('scenario id 重复');
  for (const sc of scenarios) {
    if (filter && !filter.test(sc.id)) continue;
    const prev = R.pages.find((p) => p.page === sc.id);
    if (!filter && process.env.FRESH !== '1' && prev && prev.done) continue;
    await lock(`${name}:${sc.id}`);
    try {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const rec = R.start(sc.id, sc.title);
        rec.keys = sc.keys;
        let crashed = null; let guardOk = true;
        try {
          await session(async (mp) => {
            const t = new Ctx(mp, R, sc.id.replace(/[^\w-]+/g, '_'));
            try { await sc.fn(t); } catch (e) { crashed = String(e.message || e); }
            guardOk = !(await L.ensureGuard(mp).catch(() => true));
          });
        } catch (e) { crashed = crashed || `连接：${e.message || e}`; }
        if (crashed) {
          R.say(`!! ${sc.id} attempt ${attempt} crashed: ${crashed.slice(0, 200)}`);
          const transient = /page destroyed|timeout|not found|pageNotFound|not exists|not landed|Cannot read properties of (null|undefined)|getApp is not defined|WebSocket|socket|closed|ECONNREFUSED|连接/i.test(crashed);
          if (transient && attempt < 3) {
            if (/not landed|pageNotFound|ECONNREFUSED|连接|timeout/i.test(crashed)) await restartDevtools();
            else await sleep(10000);
            continue;
          }
          R.issue(`脚本异常：${crashed.slice(0, 200)}`);
          R.check('场景跑完', false, crashed.slice(0, 200));
          // 落地类失败属环境问题：不标 done，下次续跑重试
          if (transient) { R.save(); progress(name, rec); break; }
        } else if (!guardOk && attempt < 3) {
          R.say(`!! ${sc.id} attempt ${attempt}: 期间重编译（护栏丢失），重跑`);
          await sleep(8000);
          continue;
        }
        rec.done = true;
        R.save();
        progress(name, rec);
        break;
      }
    } finally { unlock(); }
    // 让出锁：等其它进程有机会拿到（轮询间隔 2s）
    await sleep(4500);
  }
  R.save();
  const mine = R.pages.filter((p) => !filter || filter.test(p.page));
  console.log(`\n${mine.map((p) => `${p.level} ${p.checks.some((c) => !c.ok) ? 'FAIL' : 'ok  '} ${p.page}`).join('\n')}`);
  const pass = R.pages.filter((p) => p.done && !p.checks.some((c) => !c.ok));
  console.log(`\n${name}: ${R.pages.length} 场景，通过 ${pass.length}（V4 ${pass.filter((p) => p.level === 'V4').length} / V3 ${pass.filter((p) => p.level === 'V3').length}），未过 ${R.pages.length - pass.length}`);
}

function main(name, scenarios) {
  run(name, scenarios).catch((e) => { console.error('ERR', e); process.exit(1); });
}

module.exports = { main, run, Ctx, findId, brief, strip, sleep, lock, unlock, restartDevtools };
