/**
 * 全量截图（只读）：app.json 里每个路由 reLaunch → 等网络空闲 → 截图。
 * 详情类页面（没有 id 只能看到空态）先从列表页数据 / 列表接口取一条真实 id，带 id 截图，同名覆盖默认态。
 *
 * 用法：node tools/verify/shots.js [路由正则]
 * 环境：OUT（默认 <仓库>/.shots/new5，已 git-ignore）、FRESH=1（忽略进度重拍）、PORT
 * 产物：OUT/<路由 / 换 __>.png；OUT/index.json { route: {url, landed, ms, idle, exc, err, blocked, ok, at} }
 * 进度：每拍一张就写 index.json，断线重跑会跳过已成功的路由。
 * 只读：lib.js 护栏拦写请求；不点任何按钮。截图可能含企业 / 客户数据，只留本地，不进报告。
 */
const fs = require('fs');
const path = require('path');
const L = require('./lib');

const ROOT = path.resolve(__dirname, '../..');
const OUT = process.env.OUT || path.join(ROOT, '.shots/new5');
const app = JSON.parse(fs.readFileSync(path.join(ROOT, 'miniprogram/app.json'), 'utf8'));
const ROUTES = [...app.pages, ...app.subpackages.flatMap((s) => s.pages.map((p) => `${s.root}/${p}`))];
const fileOf = (route) => path.join(OUT, `${route.replace(/\//g, '__')}.png`);

/**
 * 详情类页面的 id 来源：[目标路由, 查询模板（{id} 替换）, 来源]
 * 来源：{ list: 列表页 url } 从列表页数据取第一条记录的 id；{ api: [path, query], pick? } 调只读列表接口
 */
const SHOPS = { api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }] };
const ACTS = { api: ['/sc/v2/sellers/{sid}/activities', { pageNum: 1, pageSize: 5 }] };
const ID_PAGES = [
  ['pages/guide/index', 'id={id}', { api: ['/cc/v1/contents', { pageNum: 1, pageSize: 100, type: 'SHOUTING', status: 'PUBLISHED' }], pick: (r) => r.find((c) => typeof c.body === 'string' && /<(p|img|div|span|h\d)\b/i.test(c.body) && !/^\s*[{[]/.test(c.body)) }],
  ['subpages/stream/stream-detail/index', 'id={id}', { list: 'subpages/stream/stream-list/index' }],
  ['subpages/stream/stream-seller-detail/index', 'id={id}', { list: 'subpages/stream/stream-seller-list/index' }],
  ['subpages/task/task-detail/index', 'id={id}', { list: 'subpages/task/task-list/index' }],
  ['subpages/task/plan-task-list/index', 'taskId={id}', { list: 'subpages/task/task-list/index' }],
  ['subpages/task/plan-detail/index', 'id={id}', { list: 'subpages/task/plan-list/index' }],
  ['subpages/task/plan-staff-list/index', 'planId={id}', { list: 'subpages/task/plan-list/index' }],
  ['subpages/poi/detail', 'kind=poi&id={id}', { list: 'subpages/poi/list?kind=poi' }],
  // 门店列表 / 客户列表的数据在子组件里，页面 data 取不到：走只读列表接口
  ['subpages/shop/shop-detail/index', 'id={id}', SHOPS],
  ['subpages/shop/shop-staff-list/index', 'shopId={id}', SHOPS],
  ['subpages/shop/shop-money-list/index', 'id={id}', SHOPS],
  ['subpages/shop/shop-tag-info/index', 'id={id}', { api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'SHOP_TAG' }] }],
  ['subpages/ip/ip-detail/index', 'id={id}', { list: 'subpages/ip/ip-all-list/index' }],
  ['subpages/ip/ip-template-preview/index', 'id={id}', { list: 'subpages/ip/template-list/index' }],
  ['subpages/equipment/equipment-info/index', 'id={id}', { list: 'subpages/equipment/equipment-list/index' }],
  ['subpages/equipment/equipment-inspection-record/index', 'id={id}', { list: 'subpages/equipment/equipment-list/index' }],
  ['subpages/product/product-info/index', 'id={id}', { list: 'subpages/product/product-list-new/index' }],
  ['subpages/product/product-detail/index', 'id={id}', { list: 'subpages/product/product-list-new/index' }],
  ['pages/subpackage/transaction/transaction-detail/index', 'id={id}', { list: 'pages/subpackage/transaction/new-list/index' }],
  ['pages/subpackage/tag/tag-info/index', 'id={id}', { api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'CUSTOMER_TAG' }] }],
  ['subpages/content/material-detail', 'id={id}', { list: 'subpages/content/material-list' }],
  ['subpages/content/space-detail', 'id={id}', { list: 'subpages/content/space-list' }],
  ['subpages/content/staff-list', 'id={id}', { list: 'subpages/content/space-list' }],
  ['subpages/content/channel-node', 'id={id}', { list: 'subpages/content/channel-list' }],
  ['pages/subpackage/coupons/coupons-detail/index', 'id={id}', { list: 'pages/subpackage/coupons/coupon-list/index' }],
  ['subpages/activitys/activitys-detail/index', 'id={id}', { list: 'subpages/activitys/activitys-list-two/index' }],
  ['subpages/activitys/activitys-info/index', 'id={id}', { list: 'subpages/activitys/activitys-list-two/index' }],
  ['subpages/connect/connect-detail/index', 'id={id}', ACTS],
  ['subpages/connect/connect-introduce/index', 'id={id}', ACTS],
  ['subpages/connect/member-list/index', 'id={id}', ACTS],
  ['subpages/connect/connect-apply-list/index', 'id={id}', ACTS],
  ['subpages/connect/connect-report-list/index', 'id={id}', ACTS],
  ['subpages/connect/connect-investment/index', 'id={id}', ACTS],
  ['subpages/connect/connect-plan/index', 'id={id}', ACTS],
  ['subpages/customer/user-detail/index', 'id={id}', { api: ['/sc/v1/sellers/{sid}/members', { pageNum: 1, pageSize: 5 }] }],
  ['subpages/customer/seller-detail/index', 'id={id}', { api: ['/sc/v1/sellers/{sid}', {}], self: true }],
  ['subpages/customer/groupchat-detail/index', 'id={id}', { list: 'subpages/customer/clientele/index' }],
];

const LIST_KEYS = ['list', 'rows', 'items', 'records', 'data', 'shops', 'tags', 'devices', 'tasks', 'plans', 'materials', 'spaces', 'orders', 'coupons', 'templates', 'groups'];
/** 页面数据里第一条像业务记录的 id（同原 crawl.js） */
function findId(data) {
  const ok = (x) => x && typeof x === 'object' && (typeof x.id === 'string' || typeof x.id === 'number') && String(x.id).length >= 4;
  for (const k of LIST_KEYS) {
    const v = data[k];
    if (Array.isArray(v)) { const hit = v.find(ok); if (hit) return hit.id; }
  }
  const seen = new Set();
  const walk = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 4 || seen.has(v)) return null;
    seen.add(v);
    if (Array.isArray(v)) {
      const hit = v.find(ok); if (hit) return hit.id;
      for (const x of v.slice(0, 3)) { const r = walk(x, depth + 1); if (r) return r; }
      return null;
    }
    for (const [k, x] of Object.entries(v)) { if (/tab|menu|option|filter|catalog|type|status|stat/i.test(k)) continue; const r = walk(x, depth + 1); if (r) return r; }
    return null;
  };
  return walk(data, 0);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const idxFile = path.join(OUT, 'index.json');
  const idx = fs.existsSync(idxFile) && process.env.FRESH !== '1' ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
  const save = () => fs.writeFileSync(idxFile, JSON.stringify(idx, null, 1));
  const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
  const mp = await L.connect();
  await L.guard(mp);
  const idCache = {};

  async function idFrom(src) {
    const key = JSON.stringify(src.list || src.api);
    if (key in idCache) return idCache[key];
    let id = null;
    try {
      if (src.list) {
        const page = await L.relaunch(mp, `/${src.list}`, 500);
        await L.waitIdle(mp);
        id = findId(await page.data());
      } else {
        await L.relaunch(mp, '/pages/page-tabBar/index?key=manager', 500);
        await L.waitIdle(mp);
        await L.sellerId(mp);
        const r = await L.apiGet(mp, src.api[0], src.api[1]);
        if (src.self) id = r.data && r.data.id;
        else { const rows = r.data || []; const hit = src.pick ? src.pick(rows) : rows.find((x) => x && x.id); id = hit ? hit.id : null; }
      }
    } catch (e) { id = null; }
    idCache[key] = id;
    return id;
  }

  async function shoot(route, url, extra = {}) {
    mp.__exc.splice(0); mp.__err.splice(0);
    await L.takeReq(mp);
    const t0 = Date.now();
    const rec = { url, ...extra, at: new Date().toISOString() };
    try {
      let page;
      try { page = await L.relaunch(mp, url, 300); } catch (e) { page = await mp.currentPage(); rec.redirect = true; }
      rec.landed = page && page.path;
      rec.idle = await L.waitIdle(mp);
      await L.sleep(600);
      await L.T(mp.screenshot({ path: fileOf(route) }), 25000, 'screenshot');
      rec.ok = true;
    } catch (e) { rec.ok = false; rec.fail = String(e.message || e).slice(0, 200); }
    const rq = await L.takeReq(mp).catch(() => []);
    rec.requests = rq.length;
    rec.blocked = rq.filter((r) => r.blocked).map((r) => `${r.m} ${r.url.replace(/^https?:\/\/[^/]+/, '')}`);
    rec.httpErr = rq.filter((r) => r.status && r.status >= 400).map((r) => `${r.status} ${r.url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]}`);
    rec.exc = mp.__exc.splice(0);
    rec.err = mp.__err.splice(0).slice(0, 5);
    rec.ms = Date.now() - t0;
    idx[route] = rec;
    save();
    console.log(`${rec.ok ? 'ok  ' : 'FAIL'} ${route}${url.includes('?') ? ` ?${url.split('?')[1]}` : ''}${rec.exc.length ? ` EXC ${rec.exc[0].slice(0, 120)}` : ''}${rec.blocked.length ? ` BLOCKED ${rec.blocked.join(',')}` : ''}`);
  }

  try {
    const idMap = Object.fromEntries(ID_PAGES.map(([r, q, src]) => [r, { q, src }]));
    for (const route of ROUTES) {
      if (filter && !filter.test(route)) continue;
      if (idx[route] && idx[route].ok && fs.existsSync(fileOf(route))) continue;
      const spec = idMap[route];
      if (spec) {
        const id = await idFrom(spec.src);
        if (id) { await shoot(route, `/${route}?${spec.q.replace('{id}', encodeURIComponent(id))}`, { idFrom: spec.src.list || spec.src.api[0] }); continue; }
        await shoot(route, `/${route}`, { idMissing: true });
        continue;
      }
      await shoot(route, `/${route}`);
    }
  } finally {
    await L.unguard(mp);
    await mp.disconnect();
  }
  const all = Object.values(idx);
  console.log(`\nroutes ${ROUTES.length}，已拍 ${all.filter((r) => r.ok).length}，失败 ${all.filter((r) => !r.ok).length}，带 id ${all.filter((r) => r.idFrom).length}，缺 id ${all.filter((r) => r.idMissing).length}，有异常 ${all.filter((r) => r.exc && r.exc.length).length}，拦写 ${all.filter((r) => r.blocked && r.blocked.length).length}`);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
