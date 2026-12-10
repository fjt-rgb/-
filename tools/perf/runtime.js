/**
 * 性能基线（运行时部分）：经开发者工具自动化端口逐页测量。
 *
 * 用法：node tools/perf/runtime.js [tag=baseline] [页面 id 正则]
 *   环境：RUNS（每页测几遍，默认 2，时间取中位数）、FRESH=1（不续跑）、COLD=1（先重启项目测冷启动）
 *   结果：tools/perf/out/runtime-<tag>.json；每页完成追加一行到 tools/perf/out/progress.md
 *   之后 node tools/perf/measure.mjs --report <tag> 合并出报告。
 *
 * 复用 tools/verify：lib.js 护栏（生产接口只读：PUT/DELETE/PATCH 与非查询 POST 一律拦下；弹窗按「取消」）、
 * engine.js 开发者工具独占锁与重启。本脚本只 reLaunch 页面、调 onReachBottom，不点任何保存 / 提交 / 删除。
 *
 * 测量手段（只在开发者工具逻辑层注入，不进发布代码）：
 *   - setData：页面 / 组件原型上的 setData 是不可配置访问器，改包 WeixinJSBridge.publish，记 vdSync / vdSyncBatch（setData 实际传到视图层的数据）次数、JSON 字符数、其中的图片 URL；
 *   - 请求：护栏记录的 wx.request（发起 / 完成时刻、方法、URL、参数）→ 数量、重复、串行链深度；
 *   - wx.getPerformance().createObserver：route / firstRender / firstPaint / FCP / LCP / evaluateScript / loadPackage。
 * 注意：模拟器时间 ≠ 真机；计数类（请求数、串行深度、setData 次数与体积）与设备无关，是主要比较口径。
 */
const fs = require('fs');
const path = require('path');
const L = require('../verify/lib');
const E = require('../verify/engine');

const { sleep, T } = L;
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const PROGRESS = path.join(OUT, 'progress.md');
const tag = process.argv[2] || 'baseline';
const filter = process.argv[3] ? new RegExp(process.argv[3]) : null;
const RUNS = Number(process.env.RUNS || 2);
const FILE = path.join(OUT, `runtime-${tag}.json`);
const ids = fs.existsSync(path.join(ROOT, '.shots/ids.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, '.shots/ids.json'), 'utf8')) : {};
const idOf = (k) => ids[k] || ids[JSON.stringify(k)] || '';

/* ---------------- 页面清单：5 个 Tab + 模块首页 + 列表 + 详情 ---------------- */
const P = [];
const pg = (id, url, kind) => P.push({ id, url, kind });
pg('tab-index', '/pages/page-tabBar/index?key=index', 'tab');
pg('tab-space', '/pages/page-tabBar/index?key=space', 'tab');
pg('tab-customer', '/pages/page-tabBar/index?key=customer', 'tab');
pg('tab-data', '/pages/page-tabBar/index?key=data', 'tab');
pg('tab-manager', '/pages/page-tabBar/index?key=manager', 'tab');
// 模块首页
pg('home-customer', '/subpages/customer/index/index', 'home');
pg('home-shop', '/subpages/shop/index', 'home');
pg('home-task', '/subpages/task/index/index', 'home');
pg('home-ip', '/subpages/ip/index', 'home');
pg('home-equipment', '/subpages/equipment/index', 'home');
pg('home-product', '/subpages/product/index', 'home');
pg('home-content', '/subpages/content/index', 'home');
pg('home-stream', '/subpages/stream/index', 'home');
pg('home-poi', '/subpages/poi/index', 'home');
pg('home-coupons', '/pages/subpackage/coupons/index', 'home');
pg('home-trade', '/pages/subpackage/transaction/index', 'home');
pg('home-activity', '/subpages/activitys/index', 'home');
pg('home-tag', '/pages/subpackage/tag/index', 'home');
pg('home-management', '/subpages/management/index', 'home');
// 列表
pg('list-customer', '/subpages/customer/customer-list/index', 'list');
pg('list-clientele', '/subpages/customer/clientele/index', 'list');
pg('list-shop', '/subpages/shop/shop-list/index', 'list');
pg('list-task', '/subpages/task/task-list/index', 'list');
pg('list-plan', '/subpages/task/plan-list/index', 'list');
pg('list-equipment', '/subpages/equipment/equipment-list/index', 'list');
pg('list-product', '/subpages/product/product-list-new/index', 'list');
pg('list-material', '/subpages/content/material-list', 'list');
pg('list-stream', '/subpages/stream/stream-list/index', 'list');
pg('list-coupon', '/pages/subpackage/coupons/coupon-list/index', 'list');
pg('list-activity', '/subpages/activitys/activitys-list-two/index', 'list');
pg('list-trade', '/pages/subpackage/transaction/new-list/index', 'list');
pg('list-tag', '/pages/subpackage/tag/tag-list/index', 'list');
pg('list-poi', '/subpages/poi/list?kind=poi', 'list');
pg('list-ip', '/subpages/ip/ip-all-list/index?code=preQrCode', 'list');
// 详情（id 取自 tools/verify 的 .shots/ids.json 缓存）
pg('detail-shop', `/subpages/shop/shop-detail/index?id=${idOf(['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }])}`, 'detail');
pg('detail-user', `/subpages/customer/user-detail/index?id=${idOf(['/sc/v1/sellers/{sid}/members', { pageNum: 1, pageSize: 5, status: 'ON' }])}`, 'detail');
pg('detail-task', `/subpages/task/task-detail/index?id=${idOf(['/subpages/task/task-list/index', ''])}`, 'detail');
pg('detail-plan', `/subpages/task/plan-detail/index?id=${idOf(['/subpages/task/plan-list/index', ''])}`, 'detail');
pg('detail-connect', `/subpages/connect/connect-detail/index?id=${idOf('r2:ownerAct')}`, 'detail');
pg('detail-equipment', `/subpages/equipment/equipment-info/index?id=${idOf(['/subpages/equipment/equipment-list/index', ''])}`, 'detail');
pg('detail-product', `/subpages/product/product-info/index?id=${idOf('product')}`, 'detail');
pg('detail-ip', `/subpages/ip/ip-detail/index?id=${idOf(['/subpages/ip/ip-all-list/index?code=preQrCode', ''])}&code=preQrCode`, 'detail');
pg('detail-material', `/subpages/content/material-detail?id=${idOf('r5:mat:attach')}`, 'detail');
pg('detail-coupon', `/pages/subpackage/coupons/coupons-detail/index?id=${idOf(['/pages/subpackage/coupons/coupon-list/index', ''])}`, 'detail');
pg('detail-tag', `/pages/subpackage/tag/tag-info/index?id=${idOf(['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'CUSTOMER_TAG' }])}`, 'detail');
pg('detail-stream', `/subpages/stream/stream-detail/index?id=${idOf(['/subpages/stream/stream-list/index', ''])}`, 'detail');
pg('detail-activity', `/subpages/activitys/activitys-detail/index?id=${idOf(['/subpages/activitys/activitys-list-two/index', ''])}`, 'detail');

/* ---------------- 逻辑层探针（dev-only，经 evaluate 注入） ---------------- */
async function installHook(mp) {
  return mp.evaluate(() => {
    const app = getApp();
    // setData 在页面 / 组件原型上是不可配置的访问器，包不了；改在逻辑层→视图层的桥上记录渲染数据同步（vdSync / vdSyncBatch），
    // 这正是 setData 实际传输的数据（含框架合并后的批次）。
    const B = typeof WeixinJSBridge !== 'undefined' ? WeixinJSBridge : null;
    let patched = false;
    if (B && !(B.publish && B.publish.__ph)) {
      const orig = B.publish;
      const wrapped = function (name, data) {
        if (name === 'vdSync' || name === 'vdSyncBatch' || name === 'appDataChange') {
          try {
            const s = typeof data === 'string' ? data : JSON.stringify(data) || '';
            const a = getApp();
            (a.__sd = a.__sd || []).push({ who: name, chars: s.length, keys: '', t: Date.now() });
            const im = s.match(/https?:\/\/[^"\s\\]+?\.(?:png|jpe?g|gif|webp|bmp)(?:\?[^"\s\\]*)?/gi);
            if (im) { a.__imgs = a.__imgs || {}; im.forEach((u) => { a.__imgs[u] = 1; }); }
          } catch (e) { /* 探针失败不影响页面 */ }
        }
        return orig.apply(this, arguments);
      };
      wrapped.__ph = true;
      wrapped.__orig = orig;
      B.publish = wrapped;
      patched = true;
    }
    if (!app.__perfObs) {
      app.__perf = [];
      try {
        const perf = wx.getPerformance();
        app.__perfObs = perf.createObserver((list) => { list.getEntries().forEach((e) => app.__perf.push({ n: e.name, ty: e.entryType, s: e.startTime, d: e.duration, path: e.path || e.moduleName || e.packageName || '', nav: e.navigationType })); });
        app.__perfObs.observe({ entryTypes: ['navigation', 'render', 'script', 'loadPackage'] });
      } catch (e) { app.__perfErr = String(e); }
    }
    return { patched, bridge: !!B };
  });
}
const hookAlive = (mp) => mp.evaluate(() => !!(typeof WeixinJSBridge !== 'undefined' && WeixinJSBridge.publish.__ph && getApp().__perfObs)).catch(() => false);

const reset = (mp) => mp.evaluate(() => { const a = getApp(); a.__req = []; a.__sd = []; a.__imgs = {}; a.__t0 = Date.now(); return a.__t0; });
const collect = (mp) => mp.evaluate(() => {
  const a = getApp();
  return {
    t0: a.__t0,
    req: (a.__req || []).map((r) => ({ m: r.m, url: r.url, data: r.data ? JSON.stringify(r.data).slice(0, 1500) : '', t: r.t, done: r.done, status: r.status, blocked: r.blocked, n: r.n, total: r.total })),
    sd: a.__sd || [],
    imgs: Object.keys(a.__imgs || {}),
    perf: (a.__perf || []).filter((e) => e.s >= a.__t0 - 20),
  };
});

/* ---------------- 分析 ---------------- */
const strip = (u) => E.strip(u).split('?')[0];
function analyzeReq(list, t0) {
  const reqs = list.filter((r) => !/\/login|wx-miniapp|wx-cp/.test(r.url)).sort((a, b) => a.t - b.t);
  const keyOf = (r) => `${r.m} ${E.strip(r.url)} ${r.data}`;
  const cnt = {};
  reqs.forEach((r) => { cnt[keyOf(r)] = (cnt[keyOf(r)] || 0) + 1; });
  const dupList = Object.entries(cnt).filter(([, n]) => n > 1).map(([k, n]) => `${k.split(' ').slice(0, 2).join(' ')} ×${n}`);
  // 串行链：B 在 A 完成后 300ms 内发起 → 视为被 A 触发
  const depth = []; const prev = [];
  reqs.forEach((b, i) => {
    let best = 0; let from = -1;
    for (let j = 0; j < i; j += 1) {
      const a = reqs[j];
      if (a.done && a.done <= b.t + 5 && b.t - a.done <= 300 && depth[j] > best) { best = depth[j]; from = j; }
    }
    depth[i] = best + 1; prev[i] = from;
  });
  let end = depth.indexOf(Math.max(0, ...depth));
  const chain = [];
  while (end >= 0) { chain.unshift(strip(reqs[end].url).replace(/^\/(sc|uc)\/v\d\/sellers\/\{sid\}/, '') || '/seller'); end = prev[end]; }
  const lastDone = Math.max(0, ...reqs.map((r) => r.done || 0));
  return {
    count: reqs.length,
    dup: dupList.length ? dupList.reduce((n, s) => n + Number(s.split('×')[1]) - 1, 0) : 0,
    dupList,
    depth: Math.max(0, ...depth),
    chain,
    firstAt: reqs.length ? reqs[0].t - t0 : null,
    netDoneAt: reqs.length ? lastDone - t0 : null,
    blocked: reqs.filter((r) => r.blocked).length,
    urls: reqs.map((r) => `${r.m} ${strip(r.url)} +${r.t - t0}..${r.done ? r.done - t0 : '?'}`),
  };
}
function analyzeSd(sd, t0) {
  const chars = sd.reduce((n, x) => n + x.chars, 0);
  const max = sd.reduce((m, x) => (x.chars > m.chars ? x : m), { chars: 0 });
  return { count: sd.length, bytes: chars, max: max.chars, maxKeys: max.keys, maxWho: max.who, lastAt: sd.length ? sd[sd.length - 1].t - t0 : null };
}
function analyzePerf(perf, route) {
  const mine = perf.filter((e) => !e.path || route.startsWith(e.path) || e.path.startsWith(route));
  const pick = (n) => mine.find((e) => e.n === n);
  const r = pick('route'); const fr = pick('firstRender'); const fp = pick('firstPaint'); const fcp = pick('firstContentfulPaint');
  const lcp = mine.filter((e) => e.n === 'largestContentfulPaint').pop();
  return {
    route: r ? r.d : null,
    firstRender: fr && r ? Math.round(fr.s + (fr.d || 0) - r.s) : fr ? fr.d : null,
    firstPaint: fp && r ? Math.round(fp.s - r.s) : null,
    fcp: fcp && r ? Math.round(fcp.s - r.s) : null,
    lcp: lcp && r ? Math.round(lcp.s - r.s) : null,
    evaluateScript: perf.filter((e) => e.n === 'evaluateScript').map((e) => ({ path: e.path, d: e.d })),
    loadPackage: perf.filter((e) => e.ty === 'loadPackage').map((e) => ({ n: e.n, path: e.path, d: e.d })),
  };
}
const THUMB = /x-bce-process|x-oss-process|imageView2|imageMogr|thumbnail/;
const dbg = (...a) => { if (process.env.DEBUG) console.log('  ·', ...a); };
const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };

/* ---------------- 单页测量 ---------------- */
async function measurePage(mp, p) {
  const route = p.url.slice(1).split('?')[0];
  const runs = [];
  let run0Retried = false;
  for (let i = 0; i < RUNS; i += 1) {
    await L.ensureGuard(mp);
    dbg('guard ok');
    if (!(await hookAlive(mp))) dbg('hook', await installHook(mp));
    const t0 = await reset(mp);
    dbg('relaunch', p.url);
    await L.relaunch(mp, p.url, 200);
    dbg('landed');
    if (!(await hookAlive(mp))) { await installHook(mp); if (!run0Retried) { run0Retried = true; i -= 1; continue; } }
    const idle = await L.waitIdle(mp, { max: 20000, quiet: 1500, min: 1500 });
    await sleep(600);
    dbg('idle', idle);
    const c = await T(collect(mp), 20000, 'collect');
    dbg('collected', c.req.length, c.sd.length);
    const run = { idleMs: idle, req: analyzeReq(c.req, t0), setData: analyzeSd(c.sd, t0), perf: analyzePerf(c.perf, route), imgs: c.imgs };
    // 首个 Tab 页再拿一次组件原型（Tab 组件挂载后）
    if ((p.kind === 'list' || p.kind === 'tab') && i === 0) {
      const bottoms = [];
      for (let k = 0; k < 2; k += 1) {
        const tb = await reset(mp);
        const page = await T(mp.currentPage(), 8000);
        await T(page.callMethod('onReachBottom'), 15000).catch(() => {});
        await L.waitIdle(mp, { max: 12000, quiet: 1200, min: 1200 });
        const cb = await collect(mp);
        bottoms.push({ req: cb.req.length, ...analyzeSd(cb.sd, tb) });
      }
      run.bottom = bottoms;
    }
    runs.push(run);
  }
  const f = runs[0];
  const imgs = [...new Set(runs.flatMap((r) => r.imgs))];
  return {
    id: p.id, url: p.url.replace(/id=[^&]+/, 'id=…'), kind: p.kind,
    idleMs: med(runs.map((r) => r.idleMs)),
    perf: {
      route: med(runs.map((r) => r.perf.route)), firstRender: med(runs.map((r) => r.perf.firstRender)),
      firstPaint: med(runs.map((r) => r.perf.firstPaint)), fcp: med(runs.map((r) => r.perf.fcp)), lcp: med(runs.map((r) => r.perf.lcp)),
      loadPackage: f.perf.loadPackage, evaluateScript: f.perf.evaluateScript,
    },
    req: { ...f.req, netDoneAt: med(runs.map((r) => r.req.netDoneAt)), counts: runs.map((r) => r.req.count) },
    setData: { ...f.setData, lastAt: med(runs.map((r) => r.setData.lastAt)), counts: runs.map((r) => r.setData.count) },
    bottom: f.bottom ? { count: f.bottom[1].count, bytes: f.bottom[1].bytes, first: f.bottom[0], second: f.bottom[1] } : null,
    images: { total: imgs.length, noThumb: imgs.filter((u) => !THUMB.test(u)).length, hosts: [...new Set(imgs.map((u) => u.split('/')[2]))], sample: imgs.filter((u) => !THUMB.test(u)).slice(0, 3), all: imgs.slice(0, 300) },
  };
}

/* ---------------- 冷启动 ---------------- */
async function cold() {
  await E.lock('perf:cold');
  try {
    await E.restartDevtools();
    const mp = await L.connect();
    try {
      await L.waitFor(() => mp.evaluate(() => typeof getApp === 'function' && !!getApp()).catch(() => false), 90000, 1000);
      await sleep(8000);
      const r = await mp.evaluate(() => {
        const perf = wx.getPerformance();
        return perf.getEntries().map((e) => ({ n: e.name, ty: e.entryType, s: e.startTime, d: e.duration, path: e.path || e.moduleName || e.packageName || '' }));
      });
      const launch = r.find((e) => e.n === 'appLaunch');
      const fr = r.find((e) => e.n === 'firstRender');
      return {
        appLaunch: launch ? launch.d : null,
        firstRender: fr && launch ? Math.round(fr.s + (fr.d || 0) - launch.s) : null,
        evaluateScript: r.filter((e) => e.n === 'evaluateScript').map((e) => ({ path: e.path, d: e.d })),
        entries: r.slice(0, 40),
      };
    } finally { await mp.disconnect().catch(() => {}); }
  } finally { E.unlock(); }
}

async function main() {
  const prev = fs.existsSync(FILE) && process.env.FRESH !== '1' ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { tag, pages: [] };
  const out = { ...prev, tag, at: new Date().toISOString(), runs: RUNS };
  if (process.env.COLD === '1') {
    try { out.launch = await cold(); } catch (e) { out.launch = { error: String(e.message || e) }; }
    fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
    fs.appendFileSync(PROGRESS, `- ${new Date().toISOString().slice(0, 16)} [${tag}] 冷启动 ${JSON.stringify({ appLaunch: out.launch.appLaunch, firstRender: out.launch.firstRender, error: out.launch.error })}\n`);
  }
  for (const p of P) {
    if (filter && !filter.test(p.id)) continue;
    if (!filter && out.pages.some((x) => x.id === p.id && !x.error)) continue;
    if (/id=(&|$)/.test(p.url)) { out.pages = out.pages.filter((x) => x.id !== p.id).concat({ id: p.id, error: '缺 id 缓存' }); continue; }
    await E.lock(`perf:${p.id}`);
    let res;
    try {
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        const mp = await L.connect().catch(() => null);
        if (!mp) { await E.restartDevtools(); continue; }
        try {
          dbg('connected');
          await L.guard(mp);
          dbg('hook0', await T(installHook(mp), 15000, 'hook'));
          res = await measurePage(mp, p);
          break;
        } catch (e) {
          res = { id: p.id, error: String(e.message || e).slice(0, 200) };
          if (attempt < 2 && /not landed|timeout|ECONN|socket/i.test(res.error)) { await mp.disconnect().catch(() => {}); await E.restartDevtools(); continue; }
        } finally { await mp.disconnect().catch(() => {}); }
      }
    } finally { E.unlock(); }
    out.pages = out.pages.filter((x) => x.id !== p.id).concat(res);
    out.pages.sort((a, b) => P.findIndex((x) => x.id === a.id) - P.findIndex((x) => x.id === b.id));
    fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
    const line = res.error ? `失败 ${res.error}` : `req ${res.req.count} 深 ${res.req.depth} 重 ${res.req.dup} · setData ${res.setData.count}/${res.setData.bytes} · 首渲 ${res.perf.firstRender} · 空闲 ${res.idleMs}${res.bottom ? ` · 触底 ${res.bottom.count}/${res.bottom.bytes}` : ''}`;
    console.log(`${p.id}: ${line}`);
    fs.appendFileSync(PROGRESS, `- ${new Date().toISOString().slice(0, 16)} [${tag}] ${p.id} ${line}\n`);
    await sleep(1500);
  }
  console.log(`写出 ${path.relative(ROOT, FILE)}（${out.pages.length} 页）`);
}

main().catch((e) => { console.error('ERR', e); process.exit(1); });
