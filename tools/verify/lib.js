/**
 * 运行验证（V3 / V4）公共库：连接开发者工具自动化端口、只读护栏、截图、记录。
 *
 * 依赖 miniprogram-automator：先找本目录 node_modules（`npm i` 装，node_modules 不提交），
 * 再找环境变量 AUTOMATOR（指向 miniprogram-automator 包目录）。
 *
 * 前置：开发者工具 CLI 打开自动化端口
 *   /Applications/wechatwebdevtools.app/Contents/MacOS/cli auto --project <仓库根> --auto-port 9441
 * 页面空白且无异常 → 编译了旧构建：close / open 项目后重新 auto。
 *
 * 护栏（生产接口只读）：逻辑层替换 wx.request（见 guard 注释），只观察、不改数据；
 *   PUT / DELETE / PATCH 一律拦下（回 fail），POST 只放行查询类白名单（统计 / 数据 / 登录），其余拦下并记录。
 *   showModal / showActionSheet 记录并按脚本预设的答案回调（默认「取消」），等同用户点了取消；showToast 只记录。
 */
const fs = require('fs');
const path = require('path');

function loadAutomator() {
  const tries = [path.join(__dirname, 'node_modules/miniprogram-automator'), process.env.AUTOMATOR, 'miniprogram-automator'].filter(Boolean);
  for (const t of tries) {
    try { return require(t); } catch (e) { /* 下一个 */ }
  }
  throw new Error('找不到 miniprogram-automator：在 tools/verify 下 npm i，或设 AUTOMATOR=<包目录>');
}
const automator = loadAutomator();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (p, ms = 20000, what = '') => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout ${ms} ${what}`)), ms))]);

/** 只读放行的 POST（查询类）；其余 POST 视为写，拦下 */
const POST_READ = /login|_stat\b|_stat\?|statistics|\/fb\/data|\/data\b|_data\b|query|search|table_data|operate_data|private_data|\/get_[a-z_]*list/i;

async function connect(port = process.env.PORT || 9441) {
  const mp = await automator.connect({ wsEndpoint: `ws://127.0.0.1:${port}` });
  mp.__exc = [];
  mp.on('exception', (e) => mp.__exc.push(String(e.message).slice(0, 300)));
  mp.__err = [];
  mp.on('console', (m) => { if (m.type === 'error') mp.__err.push(JSON.stringify(m.args).slice(0, 300)); });
  return mp;
}

/**
 * 护栏：在小程序逻辑层直接替换 wx.request / showModal / showActionSheet / showToast（wx 上这些属性 configurable）。
 * 不用 mockWxMethod：它会把 mock 函数的返回值当结果回调 success（业务收到假响应），
 * 返回挂起的 Promise 又会卡住自动化通道（之后 reLaunch 报 pageNotFound，只能重启项目）。
 */
async function guard(mp) {
  // 热重编译中 getApp() 可能暂时为空：等它就绪
  await waitFor(() => mp.evaluate(() => typeof getApp === 'function' && !!getApp()).catch(() => false), 90000, 2000);
  await mp.evaluate(() => {
    const app = getApp();
    const orig = app.__orig || (app.__orig = { request: wx.request, showModal: wx.showModal, showActionSheet: wx.showActionSheet, showToast: wx.showToast });
    const def = (k, fn) => Object.defineProperty(wx, k, { value: fn, configurable: true, writable: false, enumerable: true });
    const later = (fn) => setTimeout(fn, 30);
    const req = (opt = {}) => {
      app.__req = app.__req || [];
      const m = String(opt.method || 'GET').toUpperCase();
      const rec = { m, url: opt.url, data: opt.data, t: Date.now() };
      app.__req.push(rec);
      const write = m === 'PUT' || m === 'DELETE' || m === 'PATCH'
        || (m === 'POST' && !/login|_stat\b|_stat\?|statistics|\/fb\/data|\/data\b|_data\b|query|search|table_data|operate_data|private_data|\/get_[a-z_]*list/i.test(opt.url));
      if (write) {
        rec.blocked = true;
        rec.done = Date.now();
        later(() => { if (opt.fail) opt.fail({ errMsg: 'request:fail blocked by verify guard' }); if (opt.complete) opt.complete({}); });
        return { abort() {}, onHeadersReceived() {}, offHeadersReceived() {} };
      }
      return orig.request.call(wx, {
        ...opt,
        success: (res) => {
          rec.status = res.statusCode;
          const d = res.data;
          rec.total = d && d.total;
          rec.n = d && Array.isArray(d.data) ? d.data.length : undefined;
          rec.code = d && d.code;
          rec.done = Date.now();
          if (opt.success) opt.success(res);
        },
        fail: (e) => { rec.fail = e && e.errMsg; rec.done = Date.now(); if (opt.fail) opt.fail(e); },
      });
    };
    req.__vg = true;
    def('request', req);
    def('showModal', (opt = {}) => {
      (app.__ui = app.__ui || []).push({ k: 'modal', title: opt.title, content: opt.content, t: Date.now() });
      const yes = !!app.__modalYes;
      app.__modalYes = false; // 一次性
      const r = { confirm: yes, cancel: !yes, errMsg: 'showModal:ok' };
      later(() => { if (opt.success) opt.success(r); if (opt.complete) opt.complete(r); });
      return Promise.resolve(r);
    });
    def('showActionSheet', (opt = {}) => {
      (app.__ui = app.__ui || []).push({ k: 'sheet', items: opt.itemList, t: Date.now() });
      const idx = app.__sheetIdx;
      app.__sheetIdx = undefined;
      later(() => {
        if (idx == null) { if (opt.fail) opt.fail({ errMsg: 'showActionSheet:fail cancel' }); } else if (opt.success) opt.success({ tapIndex: idx, errMsg: 'showActionSheet:ok' });
      });
    });
    def('showToast', (opt = {}) => {
      (app.__ui = app.__ui || []).push({ k: 'toast', title: opt.title, t: Date.now() });
      return orig.showToast.call(wx, opt);
    });
    return true;
  });
}

/** 热重编译会重置逻辑层（护栏随之丢失）：导航前后都核一次，缺了就重装 */
async function ensureGuard(mp) {
  const on = await mp.evaluate(() => !!(wx.request && wx.request.__vg)).catch(() => false);
  if (!on) await guard(mp);
  return !on;
}

async function unguard(mp) {
  await mp.evaluate(() => {
    const o = getApp().__orig;
    if (!o) return;
    Object.keys(o).forEach((k) => Object.defineProperty(wx, k, { value: o[k], configurable: true, writable: false, enumerable: true }));
  }).catch(() => {});
}

/** 只读 GET（取列表 id 用）：path 以 / 开头，{sid} 换成当前企业；带当前 token */
async function apiGet(mp, p, query = {}) {
  await mp.evaluate((pp, q) => {
    const app = getApp();
    app.__get = undefined;
    const acc = wx.getStorageSync('account') || {};
    const sid = (wx.getStorageSync('sellerInfo') || {}).id || acc.sellerId || (acc.seller && acc.seller.id) || app.__sid || '';
    const url = `https://vinci-api.feibing.tech${pp.replace('{sid}', sid)}`;
    wx.request({
      url, data: q, header: { Authorization: `bearer ${wx.getStorageSync('qw-accessToken')}` },
      // 只回传精简字段（大包经 evaluate 回传会超时）
      success: (r) => {
        const d = r.data || { code: -1 };
        const slim = (x) => (x && typeof x === 'object' ? {
          id: x.id, name: x.name, title: x.title, type: x.type, status: x.status,
          body: typeof x.body === 'string' ? x.body.slice(0, 200) : undefined,
          metadata: x.metadata ? { guideCatalogId: x.metadata.guideCatalogId } : undefined,
        } : x);
        app.__get = { code: d.code, total: d.total, message: d.message, data: Array.isArray(d.data) ? d.data.map(slim) : slim(d.data) };
      },
      fail: (e) => { app.__get = { code: -1, message: e.errMsg }; },
    });
  }, p, query);
  for (let i = 0; i < 40; i += 1) {
    await sleep(300);
    const v = await mp.evaluate(() => getApp().__get);
    if (v) return v;
  }
  return { code: -1, message: 'timeout' };
}
/** 当前企业 id：从首页请求里取 */
async function sellerId(mp) {
  const sid = await mp.evaluate(() => {
    const r = (getApp().__req || []).find((x) => /\/sellers\/[^/?]+/.test(x.url));
    return r ? /\/sellers\/([^/?]+)/.exec(r.url)[1] : '';
  });
  if (sid) await mp.evaluate((s) => { getApp().__sid = s; }, sid);
  return sid;
}

/** 取并清空请求日志 / 界面反馈日志 */
const takeReq = (mp) => mp.evaluate(() => { const a = getApp(); const r = a.__req || []; a.__req = []; return r.map((x) => ({ ...x, data: x.data && JSON.stringify(x.data).slice(0, 2000) })); });
const takeUi = (mp) => mp.evaluate(() => { const a = getApp(); const r = a.__ui || []; a.__ui = []; return r; });
const answerModal = (mp, yes) => mp.evaluate((y) => { getApp().__modalYes = y; }, yes);
const answerSheet = (mp, idx) => mp.evaluate((i) => { getApp().__sheetIdx = i; }, idx);

async function relaunch(mp, url, wait = 3500) {
  const u = url.startsWith('/') ? url : `/${url}`;
  const want = u.slice(1).split('?')[0];
  // 热重编译时 reLaunch 可能被吞或落到别的页：核对路径，不对就等一下重来
  for (let i = 0; i < 4; i += 1) {
    await ensureGuard(mp);
    try { await T(mp.reLaunch(u), 25000, u); } catch (e) {
      try { await T(mp.callWxMethod('reLaunch', { url: u }), 25000, u); } catch (e2) { /* 下面核对 */ }
    }
    await sleep(wait);
    const pg = await T(mp.currentPage(), 10000).catch(() => null);
    // 落地后护栏若丢了 = 期间重编译过，这一趟作废重来
    if (pg && pg.path === want && !(await ensureGuard(mp))) return pg;
    await sleep(5000);
  }
  throw new Error(`relaunch not landed: ${u}`);
}

/**
 * 以 navigateTo 打开页面并经 eventChannel 发 init；回传事件写到 getApp().__back[event]
 */
async function navWithInit(mp, url, init, events = ['picked', 'saved', 'addItem'], wait = 3000) {
  await ensureGuard(mp);
  await mp.evaluate((u, d, evs) => {
    const app = getApp();
    app.__back = {};
    const handlers = {};
    evs.forEach((ev) => { handlers[ev] = (x) => { app.__back[ev] = x; }; });
    wx.navigateTo({ url: u, events: handlers, success: (res) => { if (d !== null && res.eventChannel) res.eventChannel.emit('init', d); } });
  }, url, init === undefined ? null : init, events);
  await sleep(wait);
  return mp.currentPage();
}
const takeBack = (mp) => mp.evaluate(() => { const b = getApp().__back || {}; getApp().__back = {}; return JSON.parse(JSON.stringify(b)); });

/** 等网络空闲：护栏记录里没有未完成请求、且最近 quiet 毫秒没有新请求（最多 max 毫秒） */
async function waitIdle(mp, { max = 15000, quiet = 1200, min = 1500 } = {}) {
  const start = Date.now();
  await sleep(min);
  while (Date.now() - start < max) {
    const st = await mp.evaluate(() => {
      const r = getApp().__req || [];
      const now = Date.now();
      const pending = r.filter((x) => !x.done).length;
      const last = r.reduce((m, x) => Math.max(m, x.t, x.done || 0), 0);
      return { pending, idleFor: now - last };
    }).catch(() => ({ pending: 0, idleFor: quiet }));
    if (!st.pending && st.idleFor >= quiet) return Date.now() - start;
    await sleep(300);
  }
  return -1;
}

async function waitFor(fn, ms = 10000, step = 400) {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { last = await fn(); if (last) return last; } catch (e) { last = null; }
    await sleep(step);
  }
  return last;
}

/** 页面全文（含自定义组件内文字） */
async function text(page) {
  try {
    const el = await T(page.$('page'), 8000);
    return el ? (await T(el.text(), 8000)).replace(/\s+/g, ' ') : '';
  } catch (e) { return ''; }
}
const BAD = /undefined|\[object Object\]|NaN\b/;

class Recorder {
  constructor(outDir, shotDir, name = 'r1') {
    this.outDir = outDir;
    this.shotDir = shotDir;
    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(shotDir, { recursive: true });
    this.file = path.join(outDir, `${name}.json`);
    this.pages = fs.existsSync(this.file) && process.env.FRESH !== '1' ? JSON.parse(fs.readFileSync(this.file, 'utf8')) : [];
    this.log = fs.createWriteStream(path.join(shotDir, `${name}.log`), { flags: 'a' });
  }
  start(page, title) {
    this.pages = this.pages.filter((p) => p.page !== page);
    this.cur = { page, title, level: 'V2', checks: [], issues: [], shots: [], at: new Date().toISOString() };
    this.pages.push(this.cur);
    this.say(`\n## ${page} ${title || ''}`);
    return this.cur;
  }
  check(name, ok, evidence = '') {
    const ev = typeof evidence === 'string' ? evidence : JSON.stringify(evidence);
    this.cur.checks.push({ name, ok: !!ok, evidence: ev.slice(0, 600) });
    this.say(`${ok ? '  ok ' : '  FAIL'} ${name} ${ev.slice(0, 200)}`);
    this.save();
    return !!ok;
  }
  issue(s) { this.cur.issues.push(s); this.say(`  ISSUE ${s}`); this.save(); }
  level(l) { this.cur.level = l; this.save(); }
  async shot(mp, name) {
    const f = path.join(this.shotDir, `${name.replace(/[\/\\:*?"<>|\s]+/g, '_')}.png`);
    try { await T(mp.screenshot({ path: f }), 20000); this.cur.shots.push(f); } catch (e) { this.say(`  shot fail ${name} ${e.message}`); }
    return f;
  }
  say(s) { console.log(s); this.log.write(`${s}\n`); }
  save() { fs.writeFileSync(this.file, JSON.stringify(this.pages, null, 1)); }
}

/** 脱敏：手机号 / 中文姓名不进报告 */
const mask = (s) => String(s).replace(/1\d{10}/g, '1**********');

module.exports = {
  automator, sleep, T, connect, guard, ensureGuard, unguard, takeReq, takeUi, answerModal, answerSheet,
  apiGet, sellerId, relaunch, navWithInit, takeBack, waitFor, waitIdle, text, BAD, Recorder, mask, POST_READ,
};
