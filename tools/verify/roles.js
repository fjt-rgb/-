/**
 * 职位门控运行核（模拟职位，前端门控）：真实账号只有管理员，这里在逻辑层改写登录会话里的职位，
 * 逐职位核底栏、管理宫格、各模块首页可达 / 无权限态、区域经理战区范围、数据 Tab 默认看板、列表按本人过滤。
 *
 * 模拟方式（只读，不写后端）：
 *   - 职位：getApp().$debug.login.getSession().staff.position 改为目标职位（开发版调试入口，见 app.js）；
 *     login() 单例返回同一会话对象，所有 getStaffPosition / getMe 读到的即模拟职位。
 *   - 战区：本企业没有真实区域经理，tags?staffUserId=<本人> 的响应在请求层改写为一个真实战区标签
 *     （北方大区，取自 shops/count?type=1 的真实数据），其余请求原样走生产接口。
 *   - 护栏同 lib.js：PUT / DELETE / PATCH 与非查询 POST 一律拦下；不点保存 / 提交 / 删除。
 * 结论只说明前端门控；后端是否拒绝越权请求需真实职位账号核。
 *
 * 用法：node tools/verify/roles.js [场景 id 正则]；结果 tools/verify/out/roles.json；截图 .shots/roles/；进度 .shots/roles-progress.md
 */
const fs = require('fs');
const path = require('path');
const E = require('./engine');
const L = require('./lib');

const { sleep, T } = L;
const ROOT = path.resolve(__dirname, '../..');
const PROG = path.join(ROOT, '.shots/roles-progress.md');
const MENU = require('../../miniprogram/components/tab-manage/menu');

/** 真实战区（北方大区，12 家门店；全企业 106 家） */
const ZONE_ID = '6acf167e06eeb5043afaa612';

const ROLES = {
  ADMIN: { position: 'ADMIN', label: '管理员' },
  AREA_MANAGER: { position: 'AREA_MANAGER', label: '区域经理', zone: true },
  AREA_NOZONE: { position: 'AREA_MANAGER', label: '区域经理（未绑战区）', zone: false },
  MANAGER: { position: 'MANAGER', label: '店长' },
  WAITER: { position: 'WAITER', label: '店员' },
};

/** 老版规则（web-wework-connect-mobile pages/page-tabBar tabList · pages/tool newList） */
const OLD_TABS = (pos) => ['index', ...(pos === 'ADMIN' ? ['space'] : []), 'customer', 'data', 'manager'];
const OLD_GRID = {
  管理和安全: { root: ['ADMIN'], items: { 企业管理: null, 安全中心: null, 标签中心: null, 商务中心: null } },
  组织和协同: { root: ['ADMIN'], items: { 上下游: null, 任务: null } },
  线下零售网络: { root: ['ADMIN'], items: { 铺位: null, 门店: null, 门店号: null, 设备: null, 商品: null, 交易: null } },
  线上客户网络: { root: ['ADMIN', 'AREA_MANAGER', 'MANAGER'], items: { 客户: null, 素材: ['ADMIN'], 卡券: ['ADMIN', 'AREA_MANAGER'], 接龙: ['ADMIN', 'AREA_MANAGER'] } },
};
function oldGrid(pos) {
  const out = [];
  Object.entries(OLD_GRID).forEach(([g, d]) => {
    if (!d.root.includes(pos)) return;
    Object.entries(d.items).forEach(([t, r]) => { if (!r || r.includes(pos)) out.push(`${g}/${t}`); });
  });
  return out;
}
/** 菜单项 → 允许职位（分组 root ∩ 项 root） */
const ENTRIES = [];
MENU.forEach((g) => g.children.forEach((c) => ENTRIES.push({ group: g.title, title: c.title, url: c.url, roles: (c.root || g.root || ['ADMIN', 'AREA_MANAGER', 'MANAGER', 'WAITER']).filter((p) => !g.root || g.root.includes(p)) })));

const DENY_TEXT = /无权限访问，请联系管理员|仅企业管理员可用|暂无权限，请联系管理员|仅对企业管理员开放|仅管理员可用/;
const DENY_MODAL = /仅管理员可使用该功能/;
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/\/sellers\/[^/?]+/, '/sellers/{sid}');

/* ---------------- 职位模拟 ---------------- */

/** 在护栏之上再包一层 wx.request：tags?staffUserId 的响应改写为真实战区（仅 zone 角色） */
async function installRewrite(mp, zone) {
  await mp.evaluate((z) => {
    const app = getApp();
    app.__zone = z;
    const inner = wx.request;
    if (inner.__role) return true;
    const rw = (opt = {}) => {
      const d = opt.data || {};
      const hit = app.__zone && /\/tags(\?|$)/.test(String(opt.url).split('#')[0].replace(/\?.*$/, '?')) && (d.staffUserId || /staffUserId=/.test(opt.url));
      if (!hit) return inner(opt);
      (app.__rw = app.__rw || []).push({ url: opt.url, t: Date.now() });
      return inner({ ...opt, success: (res) => { if (opt.success) opt.success({ ...res, statusCode: 200, data: { code: 0, total: 1, data: [app.__zone] } }); } });
    };
    rw.__vg = true;
    rw.__role = true;
    Object.defineProperty(wx, 'request', { value: rw, configurable: true, writable: false, enumerable: true });
    return true;
  }, zone || null);
}

/** 等登录完成并改写会话职位；返回生效后的职位 */
async function applyRole(mp, role, zoneTag) {
  await L.ensureGuard(mp);
  await installRewrite(mp, role.zone ? zoneTag : null);
  await mp.evaluate(() => { getApp().$debug.login.login().catch(() => {}); return true; });
  const pos = await L.waitFor(() => mp.evaluate((p) => {
    const s = getApp().$debug.login.getSession();
    if (!s || !s.staff) return '';
    if (!s.__real) s.__real = { position: s.staff.position };
    s.staff.position = p;
    return s.staff.position;
  }, role.position), 30000, 500);
  return pos;
}
const curPos = (mp) => mp.evaluate(() => { const s = getApp().$debug && getApp().$debug.login.getSession(); return s && s.staff ? s.staff.position : ''; }).catch(() => '');

/** 真实战区标签对象（只读 GET tags/{id}） */
async function zoneTag(t) {
  if (t.ids.__zoneTag) return t.ids.__zoneTag;
  await t.sid();
  const r = await L.apiGet(t.mp, `/sc/v1/sellers/{sid}/tags/${ZONE_ID}`);
  const tag = r && r.data && r.data.id ? { id: r.data.id, name: r.data.name, type: r.data.type, metadata: { grade: '1' } } : { id: ZONE_ID, name: '北方大区', type: '1', metadata: { grade: '1' } };
  t.ids.__zoneTag = tag;
  return tag;
}

/**
 * 以模拟职位 reLaunch 打开页面：不走 t.open（管理员校验页会弹窗后 reLaunch 回壳页，落地核对会误判）
 * 返回 { path, data, text, reqs, ui, exc, posOk }
 */
async function visit(t, role, url, opt = {}) {
  const zt = role.zone ? await zoneTag(t) : null;
  const p = await applyRole(t.mp, role, zt);
  if (p !== role.position) throw new Error(`role not applied (timeout) ${p}`);
  await t.reqs(); await t.ui(); t.exc();
  try { await T(t.mp.reLaunch(url), 25000, url); } catch (e) { try { await T(t.mp.callWxMethod('reLaunch', { url }), 25000, url); } catch (e2) { /* 下面核对 */ } }
  await sleep(opt.wait || 1500);
  await L.waitIdle(t.mp, { max: opt.idleMax || 15000 });
  await sleep(opt.settle || 800);
  // 期间若重编译：护栏 / 职位会丢 → 作废重来（engine 按 transient 重跑）
  if (await L.ensureGuard(t.mp)) throw new Error('guard lost (page destroyed) — recompiled');
  const pos = await curPos(t.mp);
  if (pos !== role.position) throw new Error(`role lost (page destroyed): ${pos}`);
  const page = await T(t.mp.currentPage(), 8000);
  const data = opt.sel ? await (await page.$(opt.sel)).data().catch(() => null) : await T(page.data(), 10000).catch(() => null);
  const text = await L.text(page);
  const reqs = await t.reqs();
  const ui = await t.ui();
  const exc = t.exc();
  if (opt.shot !== false) await t.shot(opt.shotName || url.split('?')[0].replace(/^\//, '').split('/').slice(-2).join('-'));
  return { path: page.path, query: page.query, data, text, reqs, ui, exc };
}
const writes = (reqs) => reqs.filter((r) => r.blocked);
const brief = (reqs) => E.brief(reqs);
const modals = (ui) => ui.filter((u) => u.k === 'modal').map((u) => `${u.title || ''}/${u.content || ''}`);

function prog(line) {
  if (!fs.existsSync(PROG)) fs.writeFileSync(PROG, '# 职位模拟核进度（tools/verify/roles.js · 模拟职位，前端门控）\n\n');
  fs.appendFileSync(PROG, `- ${new Date().toISOString().slice(0, 16)} ${line}\n`);
}

/* ---------------- 场景 ---------------- */

function roleScenarios(key) {
  const role = ROLES[key];
  const pos = role.position;
  const L0 = `[${key}]`;
  const S = [];

  /* 底栏 + 首页 Tab */
  S.push({ id: `${key}-tabs`, keys: ['pages/page-tabBar/index'], title: `${role.label} · 底栏与首页`, async fn(t) {
    const v = await visit(t, role, '/pages/page-tabBar/index?key=index', { wait: 3000, shotName: 'tabs-index' });
    const tabs = (v.data && v.data.tabs || []).map((x) => x.key);
    const exp = OLD_TABS(pos);
    t.check(`${L0} 底栏 = 老版（${exp.join('/')}）`, JSON.stringify(tabs) === JSON.stringify(exp), `新 ${tabs.join('/')}；appletCustom=${JSON.stringify(await t.mp.evaluate(() => wx.getStorageSync('appletCustom')))}`);
    const home = await (await (await t.cur()).$('#tab')).data().catch(() => ({}));
    const admin = pos === 'ADMIN';
    t.check(`${L0} 首页 isAdmin=${admin}（查看信息 / 互联活动卡仅管理员）`, !!home.isAdmin === admin && (admin || !/查看信息/.test(v.text)), `isAdmin=${home.isAdmin} 文本含查看信息=${/查看信息/.test(v.text)}`);
    t.check(`${L0} 首页无写请求 / 无异常`, !writes(v.reqs).length && !v.exc.length, `${brief(v.reqs).slice(0, 6).join('; ')} ${v.exc.join('|').slice(0, 200)}`);
    if (!admin) {
      const v2 = await visit(t, role, '/pages/page-tabBar/index?key=space', { wait: 2500, shotName: 'tabs-space' });
      t.check(`${L0} 直开 ?key=space 回落首页（无互联 Tab）`, v2.data && v2.data.current === 'index', `current=${v2.data && v2.data.current}`);
    }
    prog(`${key}-tabs 底栏 ${tabs.join('/')}`);
  } });

  /* 管理宫格 */
  S.push({ id: `${key}-grid`, keys: ['pages/tool/index'], title: `${role.label} · 管理宫格`, async fn(t) {
    const v = await visit(t, role, '/pages/page-tabBar/index?key=manager', { wait: 3000, sel: '#tab', shotName: 'grid' });
    const got = (v.data && v.data.groups || []).flatMap((g) => g.children.map((c) => `${g.title}/${c.title}`));
    const exp = oldGrid(pos);
    t.check(`${L0} 管理宫格 = 老版 newList root 过滤`, JSON.stringify(got) === JSON.stringify(exp), `新 [${got.join(' ')}] / 老 [${exp.join(' ')}]`);
    if (!got.length) t.check(`${L0} 无可见项显示「暂无可用功能」`, /暂无可用功能/.test(v.text), v.text.slice(0, 80));
    prog(`${key}-grid ${got.length} 项`);
  } });

  /* 各模块首页：可达 / 无权限态 */
  S.push({ id: `${key}-modules`, keys: [], title: `${role.label} · 模块首页门控`, async fn(t) {
    const rows = [];
    for (const en of ENTRIES) {
      const allowed = en.roles.includes(pos);
      const v = await visit(t, role, en.url, { shotName: `m-${en.title}` });
      const landed = v.path === en.url.replace(/^\//, '').split('?')[0];
      const dm = modals(v.ui).filter((m) => DENY_MODAL.test(m));
      const dt = DENY_TEXT.exec(v.text);
      const denied = !!(dm.length || dt);
      const w = writes(v.reqs);
      const how = dm.length ? `弹窗「仅管理员可使用该功能」→ ${v.path}` : dt ? `页内「${dt[0]}」` : '无门控';
      const ev = `${how}；请求 ${v.reqs.length}（${brief(v.reqs).slice(0, 4).join('; ')}）${v.exc.length ? ` EXC ${v.exc[0]}` : ''}`;
      if (allowed) {
        t.check(`${L0} ${en.group}/${en.title} 可用（未出无权限态）`, landed && !denied && !v.exc.length && !w.length && !L.BAD.test(v.text), ev);
      } else {
        t.check(`${L0} ${en.group}/${en.title} 非本职位：无权限态`, denied && !w.length && !v.exc.length, ev);
      }
      rows.push(`${en.title}:${allowed ? '可用' : denied ? (dm.length ? '弹窗拒' : '页内拒') : '未拦'}`);
    }
    prog(`${key}-modules ${rows.join(' ')}`);
  } });

  /* 数据 Tab：看板与默认落点（老版 taro-base pages/data） */
  S.push({ id: `${key}-data`, keys: ['pages/data/index'], title: `${role.label} · 数据 Tab 看板`, async fn(t) {
    const v = await visit(t, role, '/pages/page-tabBar/index?key=data', { wait: 3000, sel: '#tab', shotName: 'data' });
    await sleep(1500);
    const d = await (await (await t.cur()).$('#tab')).data();
    const exp = pos === 'ADMIN' ? { def: 'corp', has: ['corp', 'area', 'owner', 'shop'] } : pos === 'AREA_MANAGER' ? { def: 'area', boards: ['area', 'owner'] } : { def: 'owner', boards: ['owner', 'shop'] };
    const okB = exp.boards ? JSON.stringify(d.boards) === JSON.stringify(exp.boards) : exp.has.every((b) => d.boards.includes(b));
    t.check(`${L0} 看板 ${JSON.stringify(exp.boards || exp.has)}，默认 ${exp.def}`, okB && d.board === exp.def, `boards=${d.boards.join('/')} 默认=${d.board}`);
    if (pos === 'AREA_MANAGER') {
      const names = (d.areas || []).map((a) => a.name);
      if (role.zone) t.check(`${L0} 战区看板二级 = 本人战区（改写响应 → 北方大区）`, names.length === 1 && d.area && d.area.id === ZONE_ID, `areas=${names.join('/')}`);
      else t.check(`${L0} 未绑战区：战区列表为空且不报错`, !names.length && !v.exc.length, `areas=${names.join('/') || '空'}；文本 ${v.text.slice(0, 120)}`);
    }
    t.check(`${L0} 数据 Tab 无写请求 / 无异常`, !writes(v.reqs).length && !v.exc.length, brief(v.reqs).slice(0, 6).join('; '));
    prog(`${key}-data boards=${d.boards.join('/')} 默认=${d.board}`);
  } });

  /* 客户 Tab：分段与本人过滤（老版 customer-list staffWxUserid） */
  S.push({ id: `${key}-customer`, keys: ['pages/customer/customer-list/index'], title: `${role.label} · 客户 Tab`, async fn(t) {
    const v = await visit(t, role, '/pages/page-tabBar/index?key=customer', { wait: 3500, sel: '#tab', shotName: 'customer' });
    const segs = (v.data && v.data.segs || []).map((s) => s.key || s.name);
    let mem = v.reqs.filter((r) => /\/members/.test(r.url));
    // 管理员默认落在第一段（服务商 / 商户）：切到好友段再看列表请求
    const fi = segs.indexOf('friend');
    if (fi > 0) {
      const r = await t.act(`${L0} 切到好友段`, () => t.ccall('#tab', 'onSeg', t.ev({ i: fi })));
      mem = r.reqs.filter((x) => /\/members/.test(x.url));
    }
    const filtered = mem.length && mem.every((r) => /staffWxUserid/.test(`${r.url} ${r.data}`));
    if (pos === 'ADMIN') t.check(`${L0} 管理员：好友列表不限本人`, mem.length && !mem.some((r) => /staffWxUserid/.test(`${r.url} ${r.data}`)), `segs=${segs.join('/')}；${brief(mem).join('; ')}`);
    else t.check(`${L0} 非管理员：只有好友段，列表 staffWxUserid=本人`, segs.length === 1 && filtered, `segs=${segs.join('/')}；${mem.map((r) => strip(r.url).split('?')[0] + ' ' + (r.data || '').slice(0, 120)).join('; ')}`);
    if (pos !== 'ADMIN') {
      const v2 = await visit(t, role, '/subpages/customer/seller-detail/index', { shotName: 'seller-detail' });
      t.check(`${L0} 商户详情直开：无权限态`, (v2.data && v2.data.state === 'denied') && !writes(v2.reqs).length, `state=${v2.data && v2.data.state} 文本 ${v2.text.slice(0, 60)}`);
    }
    prog(`${key}-customer segs=${segs.join('/')} 本人过滤=${!!filtered}`);
  } });

  /* 区域经理 / 管理员：门店选择 filter=area */
  if (pos === 'AREA_MANAGER' || pos === 'ADMIN') {
    S.push({ id: `${key}-picker`, keys: ['subpages/shop/picker'], title: `${role.label} · 门店选择（filter=area）`, async fn(t) {
      const v = await visit(t, role, '/subpages/shop/picker?kind=shop&mode=multi&filter=area', { wait: 3000, shotName: 'picker-area' });
      const shopReq = v.reqs.filter((r) => /\/shops(\?|$)/.test(r.url.replace(/\?.*$/, '?')) || /\/shops\?/.test(r.url));
      const d = v.data || {};
      if (pos === 'ADMIN') {
        t.check(`${L0} 管理员：显示城市 / 战区宫格，不限战区`, d.drill === true && !shopReq.some((r) => /wxTagIds/.test(`${r.url} ${r.data}`)), `drill=${d.drill} ${brief(shopReq).join('; ')}`);
      } else if (role.zone) {
        const ok = !d.drill && shopReq.length && shopReq.every((r) => new RegExp(`wxTagIds.{0,4}${ZONE_ID}`).test(`${r.url} ${r.data}`));
        t.check(`${L0} 区域经理：无宫格，门店只查本人战区（wxTagIds=北方大区）`, ok, `drill=${d.drill} 列表 ${(d.list || []).length} 条 total=${shopReq[0] && shopReq[0].total}；${brief(shopReq).join('; ')}`);
        const zt = await zoneTag(t);
        t.note('改写的战区响应', `${zt.name} ${zt.id}；改写次数 ${(await t.mp.evaluate(() => (getApp().__rw || []).length))}`);
      } else {
        t.check(`${L0} 未绑战区：提示「您未绑定战区无法查询」且不查门店`, /未绑定战区/.test(v.text) && !shopReq.length, `denyText=${d.denyText}；${brief(shopReq).join('; ')}`);
      }
      t.check(`${L0} 门店选择无写请求`, !writes(v.reqs).length && !v.exc.length, v.exc.join('|').slice(0, 200) || 'none');
      prog(`${key}-picker drill=${d.drill} n=${(d.list || []).length}`);
    } });
  }

  /* 非管理员：我的兑换券按本人 userId（老版 coupon-list） */
  if (pos !== 'ADMIN') {
    S.push({ id: `${key}-mycoupon`, keys: ['pages/subpackage/coupon/coupon-list/index'], title: `${role.label} · 我的兑换券`, async fn(t) {
      const v = await visit(t, role, '/pages/subpackage/coupon/coupon-list/index', { shotName: 'my-coupon' });
      const cq = v.reqs.filter((r) => /coupon/i.test(r.url) && !/mold/i.test(r.url.split('?')[0]));
      t.check(`${L0} 兑换券列表带本人 userId`, cq.length && cq.every((r) => /userId/.test(`${r.url} ${r.data}`)), brief(cq).concat(cq.map((r) => (r.data || '').slice(0, 100))).join('; '));
      prog(`${key}-mycoupon`);
    } });
  }
  return S;
}

const ORDER = (process.env.ROLES || 'ADMIN,AREA_MANAGER,AREA_NOZONE,MANAGER,WAITER').split(',');
const SCEN = ORDER.flatMap(roleScenarios);

/* 结束后恢复真实职位（同进程最后一步，不算场景） */
async function restore() {
  const mp = await L.connect().catch(() => null);
  if (!mp) return;
  try {
    await mp.evaluate(() => { const s = getApp().$debug && getApp().$debug.login.getSession(); if (s && s.__real) s.staff.position = s.__real.position; getApp().__zone = null; return true; });
    await L.unguard(mp);
  } catch (e) { /* 忽略 */ } finally { await mp.disconnect().catch(() => {}); }
}

// automator 收到无法解析的错误响应会在 ws 回调里抛出（pageNotFound）：记录后继续，由超时与重试兜底
process.on('uncaughtException', (e) => { console.log(`  !! uncaught ${String(e && e.message).slice(0, 120)}`); });

E.run('roles', SCEN).then(restore).catch((e) => { console.error('ERR', e); process.exit(1); });
