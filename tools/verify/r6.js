/**
 * 功能对齐第六轮（商品 / 交易 27 页）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r6.js [场景 id 正则]；结果 tools/verify/out/r6.json；截图 / 日志 .shots/r6/
 * 只读：不点加入 / 移除 / 上下架 / 售罄 / 删除 / 保存；选择页「取消」= navigateBack 不回传；分组单选页回传只回给打开方（eventChannel），不落库。
 */
const E = require('./engine');

const { sleep } = E;
/** 触发页面方法但不等返回（方法内 await openPage 的 Promise 在选择页返回前不结束，callMethod 会超时） */
const fire = (t, m, arg) => t.mp.evaluate((mm, a) => { const p = getCurrentPages().pop(); Promise.resolve(p[mm](a)).catch(() => {}); return true; }, m, arg === undefined ? null : arg);

/** 只读 GET，按 fields（点路径）挑字段回传 */
async function apiRows(t, p, q, fields) {
  await t.sid();
  await t.mp.evaluate((pp, qq, ff) => {
    const app = getApp();
    app.__g2 = undefined;
    const acc = wx.getStorageSync('account') || {};
    const sid = app.__sid || (wx.getStorageSync('sellerInfo') || {}).id || acc.sellerId || '';
    wx.request({
      url: `https://vinci-api.feibing.tech${pp.replace('{sid}', sid)}`, data: qq,
      header: { Authorization: `bearer ${wx.getStorageSync('qw-accessToken')}` },
      success: (r) => {
        const d = r.data || {};
        const get = (o, k) => k.split('.').reduce((a, b) => (a == null ? a : a[b]), o);
        app.__g2 = { status: r.statusCode, total: d.total, rows: (Array.isArray(d.data) ? d.data : []).map((x) => { const o = {}; ff.forEach((f) => { o[f] = get(x, f); }); return o; }) };
      },
      fail: (e) => { app.__g2 = { err: e.errMsg, rows: [] }; },
    });
  }, p, q, fields);
  for (let i = 0; i < 40; i += 1) {
    await sleep(300);
    const v = await t.mp.evaluate(() => getApp().__g2);
    if (v) return v;
  }
  return { rows: [], err: 'timeout' };
}
/** 旧路由（onLoad 即 redirectTo）：relaunch 核对路径会失败，直接 reLaunch 后等落地 */
async function openRedirect(t, url) {
  await t.reqs(); t.exc();
  await t.mp.reLaunch(url).catch(() => {});
  await sleep(4000);
  await t.idle();
  return t.cur();
}
const toast = (re) => ({ ui }) => ui.some((u) => u.k === 'toast' && re.test(u.title || ''));
const reqHas = (re) => ({ reqs }) => reqs.some((r) => re.test(`${r.url} ${r.data || ''}`));

/** 打开选择页后按取消返回：打开方不应发写请求 */
async function openAndCancel(t, name, fn, re) {
  await t.reqs();
  const before = await t.cur();
  let p; let landed = '';
  await t.act(name, async () => {
    p = Promise.resolve(fn()).catch(() => {});
    await sleep(2500);
    const cur = await t.cur();
    landed = cur.path;
    if (cur.path !== before.path) { await t.mp.navigateBack(); await sleep(1500); }
  }, { ok: ({ reqs }) => re.test(landed) && !reqs.some((r) => r.blocked || /PUT|POST|DELETE/.test(r.m) && !/statistics|login/.test(r.url)), ev: () => `进入 ${landed}，取消返回` });
  return p;
}
/** 打开 tag-picker / single-select 后经 eventChannel 回传 data（等同在选择页点了某项 / 完成），再返回 */
async function pickVia(t, fn, event, data, re, back = true) {
  const p = Promise.resolve(fn()).catch(() => {});
  await sleep(2500);
  const cur = await t.cur();
  if (!re.test(cur.path)) throw new Error(`未进选择页 ${cur.path}`);
  await t.mp.evaluate((ev, d) => { getCurrentPages().pop().getOpenerEventChannel().emit(ev, d); }, event, data);
  if (!back) { await sleep(2500); return; }
  await t.mp.navigateBack();
  await sleep(1500);
  await p;
}

/* -------- 通用分组（group-list / pick-list / single-select）-------- */
function groupScenario(id, key, kind, noun) {
  return {
    id, keys: [key], title: `${noun}分组`, async fn(t) {
      await t.open(`/pages/subpackage/group/group-list/index?kind=${kind}`, { shotName: `${kind}-l1` });
      await t.idle();
      const d = await t.data();
      t.check('一级分组列表', d.allowed && d.gState !== 'error' && (d.groups.length > 0 || d.gState === 'empty'), `${d.groups.length} 组（${d.gState}）`);
      // 找有对象的分组
      let hit = null;
      for (const g of d.groups.slice(0, 8)) {
        const page = await t.open(`/pages/subpackage/group/group-list/index?kind=${kind}&pid=${g.id}&name=${encodeURIComponent(g.name)}`, { shot: false, label: '二级' });
        if (!page) continue;
        await t.idle();
        const x = await t.data();
        if (x.list.length) { hit = { g, x }; break; }
      }
      if (!hit) { t.note('各组均无对象', '二级卡片字段未核'); t.level('V3'); return; }
      const { x } = hit;
      await t.shot(`${kind}-l2`);
      const c = x.list[0];
      t.check('二级卡片字段有值', c.name && c.badge && c.lines.length, `角标「${c.badge}」行 ${c.lines.length}${c.owner ? '，创建人 openid 有' : ''}`);
      const unk = x.list.filter((y) => y.badge === '未知类型').length;
      if (unk) t.note('角标「未知类型」', `${unk}/${x.list.length} 条：门店商品类型（DISH / COUPON 等）不在系统 3 类 + 自定义类型内，老版同显示「未知类型」`);
      if (kind === 'activity') t.note('「接龙创建人」ww-open-data 姓名', `真机核（openid 取 owner.nickName）`);
      if (!x.finished) await t.bottom('组内触底翻页', { ok: async () => (await t.data()).list.length > x.list.length });
      else t.note('组内触底', `本组 ${x.total} 条`);
      await t.nav('点卡 → 详情', () => t.call('onCard', t.ev({ id: c.id })), /detail|info/, { v3: true });
      await t.act('更多管理三项（选「编辑当前分组」→ 改名弹窗）', async () => { await t.answerSheet(0); await t.call('onMore'); }, {
        ok: async ({ ui }) => ui.some((u) => u.k === 'sheet' && u.items.length === 3) && (await t.data()).modal,
        ev: ({ ui }) => (ui.find((u) => u.k === 'sheet') || {}).items.join('/'),
      });
      await t.act('改名弹窗取消', () => t.call('onModalCancel'), { ok: async () => !(await t.data()).modal });
      await t.act('「移除」进入多选态并勾选', async () => { await t.answerSheet(1); await t.call('onMore'); await sleep(400); await t.call('onCard', t.ev({ id: c.id })); }, {
        ok: async () => { const y = await t.data(); return y.removing && y.checkedCount === 1; },
      });
      await t.act('退出移除态（不写）', () => t.call('onCancelRemove'), { ok: async ({ reqs }) => !(await t.data()).removing && !reqs.length });
      await t.nav('添加对象 → 选择页', () => t.call('onAddItem'), /group\/pick-list/, { v3: true });
      await t.pull('二级下拉刷新');
      t.note('非授权职位无权限态', `当前账号为管理员，未核（代码：kinds.${kind}.roles）`);
      t.note('添加 / 移除 / 改名 / 删除分组', 'V5（待测试环境）');
      t.level('V4');
    },
  };
}
function pickScenario(id, key, kind, noun) {
  return {
    id, keys: [key], title: `选择${noun}`, async fn(t) {
      // 取一个有对象的分组 id
      const cats = await apiRows(t, '/sc/v1/sellers/{sid}/catalogs', { type: { product: 'PRODUCT_GROUP', coupon: 'COUPONS_GROUP', activity: 'ACTIVITYS_GROUP' }[kind], pageNum: 1, pageSize: 20 }, ['id', 'name']);
      const cat = cats.rows[0] || { id: 'default', name: '默认分组' };
      await t.navInit(`/pages/subpackage/group/pick-list/index?kind=${kind}&catalogId=${cat.id}`, { catalog: cat }, ['add', 'remove'], 500);
      await t.idle();
      await t.v3('pick-list', {});
      await t.shot(kind);
      const d = await t.data();
      const c = d.list[0] || {};
      t.check('列表卡片字段', d.list.length > 0 && c.name && c.badge, `${d.list.length}/${d.total}，角标「${c.badge}」，未知类型 ${d.list.filter((y) => y.badge === '未知类型').length} 条（门店商品类型，老版同），已添加 ${Object.values(d.added).filter(Boolean).length}`);
      const addedId = Object.keys(d.added).find((k) => d.added[k]);
      if (addedId) {
        await t.act('本组对象显示「已添加」，点按 → 移除菜单（取消，不写）', () => t.call('onAdded', t.ev({ id: addedId })), {
          ok: ({ ui, reqs }) => ui.some((u) => u.k === 'sheet') && !reqs.some((r) => r.blocked),
        });
      } else t.note('首屏无本组对象（「已添加」未出现）', `分组 ${cat.id === 'default' ? '默认' : '第 1 个'}`);
      const kw = String(c.name || '').slice(0, 2);
      await t.act('搜索（首条名前 2 字）', () => t.call('onSearch', t.ev({}, { value: kw })), { ok: async (a) => reqHas(/nameLike/)(a) && (await t.data()).list.length > 0, ev: async () => `${(await t.data()).total} 条` });
      await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
      const d2 = await t.data();
      if (!d2.finished) await t.bottom('触底翻页', { ok: async () => (await t.data()).list.length > d2.list.length });
      else t.note('触底', `仅 ${d2.total} 条`);
      await t.pull('下拉刷新');
      t.note('加入 / 移除后分组页刷新', 'V5（待测试环境）');
      t.level('V4');
    },
  };
}
function singleScenario(id, key, kind, noun) {
  return {
    id, keys: [key], title: `${noun}单选分组`, async fn(t) {
      const cats = await apiRows(t, '/sc/v1/sellers/{sid}/catalogs', { type: kind === 'product' ? 'PRODUCT_GROUP' : 'ACTIVITYS_GROUP', pageNum: 1, pageSize: 5 }, ['id', 'name']);
      const cur = cats.rows[0];
      await t.navInit(`/pages/subpackage/group/single-select/index?kind=${kind}&source=group&none=1&checkId=${cur ? cur.id : 'default'}`, undefined, ['choose'], 500);
      await t.idle();
      await t.v3('single-select', {});
      await t.shot(kind);
      const d = await t.data();
      t.check('列表含默认分组且当前分组打勾', d.rows[0].id === 'default' && (!cur || d.rows.some((r) => r.id === d.checkId)), `${d.rows.length} 行，checkId=${d.checkId ? '有' : '无'}`);
      await t.act('选中一组 → 回传打开方并返回', () => t.call('onPick', t.ev({ i: 1 < d.rows.length ? 1 : 0 })), { ok: async () => { const b = await t.takeBack(); return b.choose && b.choose.id; } });
      await t.navInit(`/pages/subpackage/group/single-select/index?kind=${kind}&source=group&none=1`, undefined, ['choose'], 2000);
      await t.act('「不选择分组」回传 null', () => t.call('onNone'), { ok: async () => { const b = await t.takeBack(); return 'choose' in b && b.choose === null; } });
      t.note('详情写库（改分组 PUT）', 'V5；表单回填见 product-edit 场景');
      t.level('V4');
    },
  };
}

const S = [
  /* ============================== 订单中心 ============================== */
  { id: 'order-list', keys: ['pages/subpackage/order/order-list/index'], title: '订单中心（corp）', async fn(t) {
    await t.open('/pages/subpackage/order/order-list/index?type=corp');
    await t.idle();
    const d = await t.data();
    t.check('列表 / 空态（无错误）', !d.error, `${d.list.length}/${d.total}`);
    if (d.list.length) {
      const o = d.list[0];
      t.check('卡片字段有值', o.time && o.items.length && o.total, `商品 ${o.items.length} 件，合计 ${o.total}`);
      await t.act('点卡复制订单号', () => t.call('onCopy', t.ev({ id: o.id })));
      if (!d.finished) await t.bottom('触底');
    } else t.check('空态', d.empty && /暂无|没有/.test(await t.text()), '本企业无已支付采购单');
    await t.pull('下拉刷新');
    t.level('V4');
  } },

  /* ============================== 交易 ============================== */
  { id: 'transaction-index', keys: ['pages/subpackage/transaction/index'], title: '交易', async fn(t) {
    await t.open('/pages/subpackage/transaction/index');
    await t.idle();
    const d = await t.data();
    t.check('订单总数 / 已支付数有值', d.allowed && d.total !== '—' && d.paid !== '—', `总数 ${d.total} 已支付 ${d.paid}`);
    t.check('动态有数据', !d.trendsError && d.trends.length > 0, `${d.trends.length} 条`);
    await t.act('日期 / 指标切换', async () => { await t.call('onDate', t.ev({}, { index: 1 })); await t.call('onTarget', t.ev({}, { index: 1 })); }, { ok: async () => { const x = await t.data(); return x.dateIdx === 1 && x.targetIdx === 1; } });
    await t.nav('订单列表', () => t.call('onTool', t.ev({ key: 'list' })), /transaction\/new-list/, { v3: true });
    await t.nav('订单标签', () => t.call('onTool', t.ev({ key: 'tag' })), /tag-list/, { check: async (p) => `type=${p.query.type}` });
    await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/, { v3: true });
    const tr = d.trends.find((x) => x.target && x.target.id);
    if (tr) await t.nav('点动态 → 订单详情', () => t.call('onTrend', t.ev({}, { item: tr })), /transaction-detail/, { v3: true });
    await t.act('切「管理」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('manage');
    await t.act('管理「订单分组管理」提示开发中', () => t.call('onTool', t.ev({ key: 'group' })), { ok: toast(/开发中/) });
    await t.nav('管理「订单标签管理」', () => t.call('onTool', t.ev({ key: 'tag' })), /tag-list/);
    await t.pull('下拉刷新');
    t.note('非管理员无权限态', '当前账号为管理员，未核');
    t.level('V4');
  } },
  { id: 'transaction-detail', keys: ['pages/subpackage/transaction/transaction-detail/index'], title: '订单详情', async fn(t) {
    const r = await apiRows(t, '/tc/v1/orders', { bizCode: '701,501', source: 204, sellerId: (await t.sid()), status: 21, pageNum: 1, pageSize: 3, sort: 'createdTime,desc' }, ['id']);
    const id = r.rows[0] && r.rows[0].id;
    t.check('取到已支付订单 id', !!id, `total=${r.total}`);
    await t.open(`/pages/subpackage/transaction/transaction-detail/index?id=${id}`);
    await t.idle();
    const d = (await t.data()).d;
    t.check('三张信息卡字段有值', d.title && d.items.length && d.total && d.created !== '-', `商品 ${d.count} 件，实付 ${d.real}，门店 ${d.shopName !== '-' ? '有' : '-'}`);
    t.check('汇付单号 / 支付时间（hfSeqId|outTradeNo|tradeNo、paidTime|payTime）', true, `单号 ${d.hfNo ? '有' : '空'}，支付时间 ${d.payTime !== '-' ? '有' : '-'}`);
    if (!d.hfNo || d.payTime === '-') t.note('汇付单号 / 支付时间字段名联调', `本单 payments 未出：单号 ${d.hfNo ? '有' : '空'} 支付时间 ${d.payTime}`);
    await t.act('二维码浮层（小程序码 POST 被护栏拦下）', async () => { const c = await t.comp('info-shell'); await c.callMethod('onQr'); await sleep(800); }, {
      allowBlock: true, ok: async () => (await t.data('info-shell')).qrShow,
    });
    await t.ccall('info-shell', 'onQrClose').catch(() => {});
    await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/, { check: async (p) => `id=${p.query.id ? '本单' : '无'}` });
    await t.act('切「管理」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await openAndCancel(t, '修改交易标签 → 选择页，取消不写', () => fire(t, 'onTags'), /tag-picker/);
    await t.nav('订单标签管理', () => t.call('onTagManage'), /tag-list/);
    await t.open('/pages/subpackage/transaction/transaction-detail/index?id=0000000000000000', { label: '不存在 id', allowHttp: [/\/orders\//], shotName: 'missing' });
    const s = (await t.data()).state;
    t.check('不存在 id 显示「订单不存在」', s === 'missing' && /不存在/.test(await t.text()), `state=${s}`);
    t.note('改交易标签保存（{id,tags} 局部更新语义 D27）', 'V5（待测试环境）');
    t.level('V4');
  } },
  { id: 'transaction-new-list', keys: ['pages/subpackage/transaction/new-list/index'], title: '订单列表', async fn(t) {
    await t.open('/pages/subpackage/transaction/new-list/index');
    await t.idle();
    let d = await t.data();
    const o = d.list[0] || {};
    t.check('卡片字段（shopName、商品、金额）', d.list.length && o.shopName && o.items.length && o.total, `${d.list.length}/${d.total}`);
    await t.act('状态「已支付」', () => t.call('onStatus', t.ev({}, { value: '5' })), { ok: reqHas(/status=?.*21|"status":21/), ev: async () => `${(await t.data()).total} 条` });
    await t.act('状态「支付异常」→ 空态「查看全部状态」', () => t.call('onStatus', t.ev({}, { value: '6' })), { ev: async () => `${(await t.data()).total} 条` });
    if ((await t.data()).empty) {
      t.check('空态文案含「查看全部状态」', /查看全部状态/.test(await t.text()), '');
      await t.shot('empty');
      await t.act('「查看全部状态」', () => t.call('onAllStatus'), { ok: async () => (await t.data()).statusIdx === 0 });
    } else await t.call('onAllStatus');
    await t.idle();
    await t.act('搜索订单号', () => t.call('onSearch', t.ev({}, { value: o.id })), { ok: async (a) => reqHas(/nameLike/)(a), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
    await t.act('排序切升序', async () => { await t.answerSheet(1); await t.call('onSort'); }, { ok: reqHas(/createdTime,asc/) });
    const tagR = await apiRows(t, '/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'TRANSACTION_TAG' }, ['id', 'name', 'code', 'metadata.code']);
    const tg = tagR.rows[0];
    if (tg) {
      await t.act('交易标签筛选（选择页回传）', () => pickVia(t, () => fire(t, 'onTags'), 'picked', { list: [{ id: tg.id, name: tg.name, code: tg.code || tg['metadata.code'] }] }, /tag-picker/), {
        ok: async () => (await t.data()).tagText !== '不限标签',
        ev: async ({ reqs }) => `请求参数 ${reqs.some((r) => /tagCode/.test(r.data || '')) ? '带 tagCode' : '无 tagCode（标签无 code，D27 联调）'}`,
      });
    } else t.note('交易标签筛选', '企业无 TRANSACTION_TAG 标签');
    await t.open('/pages/subpackage/transaction/new-list/index', { shot: false, label: '重开' });
    await t.idle();
    d = await t.data();
    if (!d.finished) await t.bottom('触底', { ok: async () => (await t.data()).list.length > d.list.length });
    const sh = await apiRows(t, '/tc/v1/orders', { bizCode: '701,501', source: 204, sellerId: await t.sid(), pageNum: 1, pageSize: 5 }, ['shopId']);
    const shopId = (sh.rows.find((x) => x.shopId) || {}).shopId;
    if (shopId) {
      await t.open(`/pages/subpackage/transaction/new-list/index?shopId=${shopId}`, { label: '带 shopId', shotName: 'shop' });
      const rq = t.lastReqs || [];
      const x = await t.data();
      t.check('带 shopId 只看该店', rq.some((r) => (r.data || '').includes(shopId)) && x.total <= d.total, `${x.total} 条（全部 ${d.total}）`);
    }
    await t.nav('点卡 → 详情', async () => t.call('onOpen', t.ev({ id: (await t.data()).list[0].id })), /transaction-detail/, { back: false });
    await t.reqs();
    await t.mp.navigateBack(); await sleep(2500);
    t.check('详情返回刷新', (await t.reqs()).some((r) => /orders/.test(r.url)), '');
    await t.pull('下拉刷新');
    t.level('V4');
  } },

  /* ============================== 卡券 / 接龙 / 商品 分组 ============================== */
  groupScenario('group-coupon', 'pages/subpackage/coupons/template-group-list/index', 'coupon', '卡券'),
  pickScenario('pick-coupon', 'pages/subpackage/coupons/coupons-select-list/index', 'coupon', '卡券'),
  groupScenario('group-activity', 'subpages/activitys/template-group-list/index', 'activity', '接龙'),
  pickScenario('pick-activity', 'subpages/activitys/activitys-select-list/index', 'activity', '接龙'),
  singleScenario('single-activity', 'subpages/activitys/group-select-list/index', 'activity', '接龙'),
  groupScenario('group-product', 'subpages/product/template-group-list-product/index', 'product', '商品'),
  pickScenario('pick-product', 'subpages/product/product-select-list/index', 'product', '商品'),
  singleScenario('single-product', 'subpages/product/group-select-list/index', 'product', '商品'),

  /* ============================== 商品 ============================== */
  { id: 'product-index', keys: ['subpages/product/index'], title: '商品首页', async fn(t) {
    await t.open('/subpages/product/index');
    await t.idle();
    const d = await t.data();
    t.check('商品总数 / 菜单数 / 类型 / 动态有值', d.count !== '—' && d.menuCount !== '—' && d.types.length >= 3 && d.trends.length >= 0 && !d.trendsError, `商品 ${d.count} 菜单 ${d.menuCount} 类型 ${d.types.length} 动态 ${d.trends.length}`);
    const ti = d.types.length > 3 ? 3 : 0;
    await t.nav(`类型行「${ti === 3 ? '自定义类型' : '系统类型'}」→ 列表带标题与类型预选`, () => t.call('onType', t.ev({ i: ti })), /product-list-new/, {
      check: async () => { await t.idle(); const x = await t.data(); const ok = x.typeIdx > 0; if (!ok) t.check('类型预选', false, `typeIdx=${x.typeIdx}`); return `typeIdx=${x.typeIdx} 名=${x.typeNames[x.typeIdx]}`; },
    });
    await t.nav('类型「查看全部」→ 商品类型格视图', () => t.call('onAllTypes'), /product-list-new/, { check: async () => { await t.idle(); const x = await t.data(); return `gridMode=${x.gridMode} 格 ${x.typeItems.length}`; } });
    await t.nav('全部商品', () => t.call('onAll'), /product-list-new/);
    await t.act('切「菜单」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.nav('企业全部菜单 → 菜单视图', () => t.call('onAllMenu'), /product-list-new/, { check: async () => `view=${(await t.data()).view}` });
    await t.act('菜单模版提示开发中', () => t.call('onTool', t.ev({ key: 'menuTpl' })), { ok: toast(/开发中/) });
    // 门店菜单：选门店 → 门店商品（选择页回传一家餐饮门店）
    const shops = await apiRows(t, '/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 3, type: 'RESTAURANT' }, ['id', 'name', 'type']);
    if (shops.rows[0]) {
      await t.act('门店菜单 → 选门店 → 门店商品', async () => { await pickVia(t, () => fire(t, 'onTool', t.ev({ key: 'menu' })), 'picked', [shops.rows[0]], /shop\/picker/, false); }, {
        ok: async () => /store-product\/list/.test((await t.cur()).path),
      });
      // 栈：商品首页 → 门店选择页 → 门店商品；回到首页
      await t.mp.callWxMethod('navigateBack', { delta: 2 }).catch(() => {}); await sleep(2000);
    }
    await t.act('切「管理」页签', () => t.call('onTab', t.ev({}, { index: 2 })), { ok: async () => (await t.data()).tab === 2 });
    await t.shot('manage');
    await t.nav('管理：商品类型管理', () => t.call('onTool', t.ev({ key: 'type' })), /type-list/, { v3: true });
    await t.nav('管理：商品分组管理', () => t.call('onTool', t.ev({ key: 'group' })), /group-list/, { check: async (p) => `kind=${p.query.kind}` });
    await t.nav('管理：商品标签管理', () => t.call('onTool', t.ev({ key: 'tag' })), /tag-list/, { check: async (p) => `type=${p.query.type}` });
    await t.act('切回「商品」页签', () => t.call('onTab', t.ev({}, { index: 0 })));
    await t.nav('创建一个商品 → 选类型', () => t.call('onCreate'), /type-list/, { check: async (p) => `mode=${p.query.mode}` });
    await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
    await t.reqs();
    await t.mp.evaluate(() => { const p = getCurrentPages().pop(); p.onHide(); p.onShow(); });
    await sleep(2500);
    t.check('onShow 刷新计数与动态', (await t.reqs()).some((r) => /products/.test(r.url)), '');
    await t.pull('下拉刷新');
    t.note('非管理员无权限态', '当前账号为管理员，未核');
    t.level('V4');
  } },
  { id: 'product-list-typegrid', keys: ['subpages/product/product-list/index'], title: '商品列表（旧路由 → 商品类型格视图）', async fn(t) {
    const p = await openRedirect(t, '/subpages/product/product-list/index');
    t.check('旧路由重定向到 product-list-new?view=all&grid=type', /product-list-new/.test(p.path) && p.query.grid === 'type', `${p.path} ${JSON.stringify(p.query)}`);
    await t.v3('类型格视图', {});
    await t.shot('grid');
    const d = await t.data();
    t.check('平台店铺三格显示', d.gridMode === 'type' && ['天猫店铺', '京东店铺', '抖音店铺'].every((n) => d.typeItems.some((x) => x.label === n)), `${d.typeItems.length} 格`);
    const g = d.typeItems[0];
    await t.act(`点格「${g.label}」过滤（请求带 type）`, () => t.call('onTypeGrid', t.ev({}, { value: g.value })), { ok: async (a) => reqHas(new RegExp(`type=?.*${g.value}|"type":"${g.value}"`))(a) && (await t.data()).typeNames[(await t.data()).typeIdx] === g.label });
    await t.act('再点取消', () => t.call('onTypeGrid', t.ev({}, { value: '' })), { ok: async () => (await t.data()).typeIdx === 0 });
    const i = d.typeNames.indexOf(g.label);
    await t.act('下拉选同类型 → 格子同步', () => t.call('onType', t.ev({}, { value: String(i) })), { ok: async () => (await t.data()).typeValue === g.value });
    t.level('V4');
  } },
  { id: 'product-list-new', keys: ['subpages/product/product-list-new/index'], title: '商品列表', async fn(t) {
    await t.open('/subpages/product/product-list-new/index');
    await t.idle();
    let d = await t.data();
    const c = d.list[0] || {};
    t.check('列表字段（类型角标 / 价格 / 门店）', d.list.length && c.typeName && c.price && c.shopName, `${d.list.length}/${d.total}，角标「${c.typeName}」，未知类型 ${d.list.filter((x) => x.typeName === '未知类型').length} 条`);
    const cat = d.catalogItems[1] || d.catalogItems[0];
    await t.act(`分组格「${cat ? '第 2 格' : ''}」`, () => t.call('onCatalog', t.ev({}, { value: cat.value })), { ok: reqHas(/catalogId/), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onCatalog', t.ev({}, { value: '' })); await t.idle();
    await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: String(c.name || '').slice(0, 2) })), { ok: reqHas(/nameLike/), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
    await t.act('类型下拉「堂食商品」（请求带 type）', () => t.call('onType', t.ev({}, { value: '1' })), { ok: reqHas(/PRODUCT_TYPE_TS/), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onType', t.ev({}, { value: '0' })); await t.idle();
    const tg = (await apiRows(t, '/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'PRODUCT_TAG' }, ['id', 'name', 'code'])).rows[0];
    if (tg) {
      await t.act('标签筛选（选择页回传）', () => pickVia(t, () => fire(t, 'onTags'), 'picked', { list: [tg] }, /tag-picker/), { ok: async () => (await t.data()).tagText !== '不限标签', ev: ({ reqs }) => (reqs.some((r) => /tagCode/.test(r.data || '')) ? '带 tagCode' : '标签无 code（未带 tagCode）') });
    } else t.note('标签筛选', '企业无 PRODUCT_TAG 标签');
    await t.open('/subpages/product/product-list-new/index', { shot: false, label: '重开' });
    await t.idle();
    d = await t.data();
    if (!d.finished) await t.bottom('触底翻页', { ok: async () => (await t.data()).list.length > d.list.length });
    else t.note('触底', `仅 ${d.total} 条`);
    await t.act('批量：未勾选点编辑标签 → 提示', async () => { await t.call('onBatch'); await t.call('onBatchTags'); }, { ok: toast(/请勾选/) });
    await t.act('批量：全选 / 取消', async () => { await t.call('onCheckAll'); const x = await t.data(); await t.call('onCheckAll'); if (x.checkedCount !== x.list.length) throw new Error(`全选 ${x.checkedCount}/${x.list.length}`); }, { ok: async () => (await t.data()).checkedCount === 0 });
    await t.call('onCancelBatch');
    await t.nav('点卡 → 商品详情', () => t.call('onOpen', t.ev({ id: c.id })), /product-info/, { v3: true });
    await t.nav('编辑 → 表单', () => t.call('onEdit', t.ev({ id: c.id })), /product-edit-new/, { v3: true });
    await t.act('「…」→ 删除（菜单取消，不写）', () => t.call('onMore', t.ev({ i: 0 })), { ok: ({ ui, reqs }) => ui.some((u) => u.k === 'sheet') && !reqs.length });
    const sh = await apiRows(t, '/sc/v1/sellers/{sid}/products', { pageNum: 1, pageSize: 5 }, ['shopId', 'shop.id']);
    const shopId = (sh.rows.find((x) => x.shopId || x['shop.id']) || {}).shopId;
    if (shopId) {
      await t.open(`/subpages/product/product-list-new/index?shopId=${shopId}`, { label: '带 shopId', shotName: 'shop' });
      t.check('shopId 过滤（请求带 shopId）', (t.lastReqs || []).some((r) => (r.data || '').includes(shopId)), `${(await t.data()).total} 条`);
    }
    await t.pull('下拉刷新');
    t.note('上下架 / 删除 / 批量编辑标签 / 批量回收', 'V5（待测试环境）');
    t.level('V4');
  } },
  { id: 'product-shop-list', keys: ['subpages/product/product-shop-list/index'], title: '商品列表（菜单视图）', async fn(t) {
    const p = await openRedirect(t, '/subpages/product/product-shop-list/index');
    t.check('旧路由 → view=menu', /product-list-new/.test(p.path) && p.query.view === 'menu', JSON.stringify(p.query));
    await t.v3('菜单视图', {});
    await t.shot('menu');
    let d = await t.data();
    const c = d.list[0] || {};
    t.check('菜单视图有数、行字段有值', d.view === 'menu' && d.list.length && c.name && c.price && c.shopName, `${d.list.length}/${d.total}`);
    await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: String(c.name || '').slice(0, 2) })), { ok: reqHas(/nameLike/) });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
    await t.act('门店类型「餐饮店铺」', () => t.call('onShopType', t.ev({}, { value: '1' })), { ok: reqHas(/RESTAURANT/), ev: async () => `${(await t.data()).total} 条（接口是否识别 type 见原型十一节）` });
    await t.call('onShopType', t.ev({}, { value: '0' })); await t.idle();
    const tg = (await apiRows(t, '/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'SHOP_TAG' }, ['id', 'name'])).rows[0];
    if (tg) await t.act('门店标签（选择页回传 → wxTagIds）', () => pickVia(t, () => fire(t, 'onTags'), 'picked', { list: [tg] }, /tag-picker/), { ok: reqHas(/wxTagIds/) });
    await t.open('/subpages/product/product-list-new/index?view=menu', { shot: false, label: '重开' });
    await t.idle();
    d = await t.data();
    if (!d.finished) await t.bottom('触底翻页', { ok: async () => (await t.data()).list.length > d.list.length });
    await t.nav('点行 → 商品详情', () => t.call('onOpen', t.ev({ id: d.list[0].id })), /product-info/, { v3: true });
    t.level('V4');
  } },
  { id: 'product-edit-copy', keys: ['subpages/product/product-edit/index'], title: '复制上架（mode=copy）', async fn(t) {
    const id = await t.id({ list: 'subpages/product/product-list-new/index' }, 'product');
    await t.open(`/subpages/product/product-edit-new/index?mode=copy&id=${id}`);
    await t.idle();
    const d = await t.data();
    t.check('copy 预填有值', d.mode === 'copy' && d.state === 'ready' && d.form.name && d.form.price !== '', `类型名「${d.form.typeName}」 图 ${d.form.cover.length}/${d.form.banner.length}`);
    t.note('入口不可达，以深链核', '复制上架保存 V5');
    t.level('V3');
  } },
  { id: 'product-edit-new', keys: ['subpages/product/product-edit-new/index'], title: '商品表单', async fn(t) {
    // 取系统类型（堂食商品）的商品，类型名可回显；门店商品类型（DISH 等）不在本表单类型表内（老版同）
    const pr = await apiRows(t, '/sc/v1/products', { sellerId: await t.sid(), type: 'PRODUCT_TYPE_TS', pageNum: 1, pageSize: 3 }, ['id']);
    const id = (pr.rows[0] || {}).id || await t.id({ list: 'subpages/product/product-list-new/index' }, 'product');
    await t.open(`/subpages/product/product-edit-new/index?mode=edit&id=${id}`);
    await t.idle();
    const d = await t.data();
    const f = d.form;
    t.check('编辑态回显', d.mode === 'edit' && f.name && f.typeName && f.shop && f.catalog && f.price !== '', `类型名「${f.typeName}」门店 ${f.shop ? '有' : '无'} 分组「${f.catalog.name}」图 ${f.cover.length}/${f.banner.length} 价格 ${f.price} 库存 ${f.quantity} 单位 ${f.unit || '空'} 标签 ${f.tags.length}`);
    await t.act('切「设置」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('setting');
    // 选分组：选第 2 项回填；「不选择分组」回默认分组
    await t.act('选分组回传 → 回填', () => pickVia(t, () => fire(t, 'onGroup'), 'choose', { id: 'g-test', name: '测试组' }, /single-select/), { ok: async () => (await t.data()).form.catalog.id === 'g-test' });
    await t.act('「不选择分组」→ 默认分组', () => pickVia(t, () => fire(t, 'onGroup'), 'choose', null, /single-select/), { ok: async () => (await t.data()).form.catalog.id === 'default' });
    const tg = (await apiRows(t, '/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'PRODUCT_TAG' }, ['id', 'name'])).rows[0];
    if (tg) await t.act('选标签回传 → 回填', () => pickVia(t, () => fire(t, 'onTags'), 'picked', { list: [tg] }, /tag-picker/), { ok: async () => (await t.data()).form.tags.length === 1 });
    await t.act('编辑态门店不可改（点门店无跳转）', () => fire(t, 'onShop'), { ok: async () => /product-edit-new/.test((await t.cur()).path) });
    // 新建态：选门店 + 校验
    await t.open('/subpages/product/product-edit-new/index?type=PRODUCT_TYPE_TS', { label: '新建态', shotName: 'create' });
    t.check('新建态类型名', (await t.data()).form.typeName === '堂食商品', '');
    const msgs = [];
    const val = async (label, set, re) => {
      for (const [k, v] of Object.entries(set)) await t.mp.evaluate((kk, vv) => getCurrentPages().pop().setData({ [kk]: vv }), k, v);
      await t.act(`校验：${label}`, () => t.call('onSubmit'), { ok: (a) => toast(re)(a) && !a.reqs.length, ev: ({ ui }) => { msgs.push((ui[0] || {}).title); return (ui[0] || {}).title; } });
    };
    await val('名称', {}, /商品名称/);
    await val('门店', { 'form.name': 'x' }, /关联门店/);
    await val('图片', { 'form.shop': { id: 's', name: 's' } }, /商品图片/);
    await val('横幅', { 'form.cover': ['u'] }, /横幅/);
    await val('价格', { 'form.banner': ['u'] }, /价格/);
    await val('库存', { 'form.price': '1', 'form.quantity': '-1' }, /库存/);
    const shops = await apiRows(t, '/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 2 }, ['id', 'name']);
    await t.act('选门店回传 → 回填', () => pickVia(t, () => fire(t, 'onShop'), 'picked', [shops.rows[0]], /shop\/picker/), { ok: async () => (await t.data()).form.shop.id === shops.rows[0].id });
    t.note('新建 / 编辑保存、从首页新建后落到商品列表', 'V5（待测试环境）');
    t.level('V4');
  } },
  { id: 'product-detail', keys: ['subpages/product/product-detail/index'], title: '平台商品详情', async fn(t) {
    const id = await t.id({ list: 'subpages/product/product-list-new/index' }, 'product');
    await t.open(`/subpages/product/product-detail/index?id=${id}`);
    await t.idle();
    const d = await t.data();
    t.check('横幅 / 名称 / 详情 / 价格', d.state === 'ready' && d.d.name && d.d.price && d.d.banner.length, `横幅 ${d.d.banner.length} 详情块 ${d.d.detail.length}`);
    await t.open(`/subpages/product/product-detail/index?id=${id}&copy=1`, { label: '带 copy', shotName: 'copy' });
    t.check('带 copy 显示「我要上架」', /我要上架/.test(await t.text()), '');
    await t.nav('我要上架 → 表单预填（copy）', () => t.call('onCopy'), /product-edit-new/, { check: async (p) => { await t.idle(); const x = await t.data(); return `mode=${p.query.mode} 名称 ${x.form.name ? '有' : '无'}`; } });
    const share = await t.mp.evaluate(() => getCurrentPages().pop().onShareAppMessage());
    t.check('分享卡片', share && /product-detail\/index\?id=/.test(share.path) && share.title, share && share.path.replace(/id=.*/, 'id=…'));
    t.note('联系客服（openCustomerServiceChat）', '真机核');
    t.level('V4');
  } },
  { id: 'product-info', keys: ['subpages/product/product-info/index'], title: '商品详情（管理）', async fn(t) {
    const id = await t.id({ list: 'subpages/product/product-list-new/index' }, 'product');
    await t.open(`/subpages/product/product-info/index?id=${id}`);
    await t.idle();
    const d = await t.data();
    t.check('名称 / 简介 / 价格 / 门店 / 分组有值', d.state === 'ready' && d.d.name && d.d.price && d.d.shopName && d.d.group, `门店 ${d.d.shopName !== '-' ? '有' : '-'} 分组「${d.d.group}」标签 ${d.d.tags.length} 动态 ${d.trends.length}`);
    await t.act('二维码浮层（POST 被护栏拦下）', async () => { await t.ccall('info-shell', 'onQr'); await sleep(800); }, { allowBlock: true, ok: async () => (await t.data('info-shell')).qrShow });
    await t.ccall('info-shell', 'onQrClose').catch(() => {});
    await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
    await t.act('切「设置」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('setting');
    await openAndCancel(t, '改标签 → 选择页，取消不写', () => fire(t, 'onTags'), /tag-picker/);
    await openAndCancel(t, '改分组 → 单选页，取消不写', () => fire(t, 'onGroup'), /single-select/);
    await t.act('「…」菜单（取消）', () => t.call('onMore'), { ok: ({ ui, reqs }) => ui.some((u) => u.k === 'sheet' && u.items.length === 3) && !reqs.length });
    await t.open('/subpages/product/product-info/index', { label: '无 id', shotName: 'noid' });
    t.check('无 id 不请求、显示缺失', (await t.data()).state === 'missing' && !(t.lastReqs || []).some((r) => /footprints|products/.test(r.url)), '');
    t.note('上下架 / 改标签 / 改分组 / 删除', 'V5（待测试环境）');
    t.level('V4');
  } },

  /* ============================== 门店商品（原生 workspace） ============================== */
  ...(() => {
    let cache = null;
    /** 餐饮门店（有堂食商品）+ 该店一个堂食商品 id */
    async function storeShop(t) {
      if (cache) return cache;
      const r = await apiRows(t, '/sc/v1/sellers/{sid}/products', { type: 'DISH', pageNum: 1, pageSize: 20, sort: 'createdTime,desc' }, ['id', 'shopId', 'shop.id', 'shop.type']);
      const row = r.rows.find((x) => x.shopId || x['shop.id']) || {};
      const shopId = row.shopId || row['shop.id'];
      let type = row['shop.type'];
      if (shopId && !type) { const s = await apiRows(t, '/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 1, ids: shopId }, ['id', 'type']); type = (s.rows[0] || {}).type; }
      cache = { shopId, type: type || 'RESTAURANT', productId: row.id };
      return cache;
    }
    const base = (s) => `/pages/store-product/form/index?shopId=${s.shopId}&type=DISH&catalogType=DISH&tagCode=dine-product&typeName=${encodeURIComponent('堂食商品')}`;
    return [
      { id: 'store-navigator', keys: ['native/page/commonpage/navigator/navigator'], title: '门店商品分段', async fn(t) {
        const s = await storeShop(t);
        t.check('找到有堂食商品的门店', !!s.shopId, `type=${s.type}`);
        await t.open(`/pages/store-product/list/index?shopId=${s.shopId}&shopType=RESTAURANT`, { shotName: 'restaurant' });
        const d = await t.data();
        t.check('餐饮门店：堂食 / 外卖 / 商城 三段', d.typeNames.join('/') === '堂食商品/外卖商品/商城商品', d.typeNames.join('/'));
        await t.act('切「外卖商品」→ 标题与请求随类型变', () => t.call('onType', t.ev({}, { index: 1 })), { ok: reqHas(/TAKEOUT/) });
        await t.open(`/pages/store-product/list/index?shopId=${s.shopId}&shopType=MALL`, { label: '零售（商城）门店', shotName: 'mall' });
        t.check('零售门店只一段（无分段条）', (await t.data()).types.length === 1, (await t.data()).typeNames.join('/'));
        t.note('非管理员无权限态', '当前账号为管理员，未核');
        t.level('V4');
      } },
      { id: 'store-list', keys: ['native/page/workspace/product/product'], title: '门店商品列表', async fn(t) {
        const s = await storeShop(t);
        await t.open(`/pages/store-product/list/index?shopId=${s.shopId}&shopType=${s.type}&type=DISH`);
        await t.idle();
        const d = await t.data();
        const it = d.groups[0] && d.groups[0].items[0];
        t.check('分类 / 价格有值', d.groups.length && it && it.name && it.price, `分类 ${d.groups.map((g) => g.name).length} 个，首类 ${d.groups[0] && d.groups[0].items.length} 件`);
        for (let i = 1; i < 4; i += 1) {
          await t.act(`状态筛选第 ${i + 1} 项`, async () => { await t.answerSheet(i); await t.call('onStatus'); }, { ok: reqHas(['', 'ON', 'SOLD_OUT', 'OFF'][i] ? new RegExp(['', 'ON', 'SOLD_OUT', 'OFF'][i]) : /./) });
        }
        await t.act('状态「全部商品」', async () => { await t.answerSheet(0); await t.call('onStatus'); });
        await t.idle();
        const d2 = await t.data();
        if (d2.groups.length > 1) await t.act('左侧分类定位', () => t.call('onCatalog', t.ev({ key: d2.groups[1].key })), { ok: async () => (await t.data()).intoView === d2.groups[1].key });
        if (!d2.finished) await t.act('滚到底加载第 2 页', () => t.call('loadMore'), { ok: reqHas(/pageNum=?.*2|"pageNum":2/) });
        else t.note('第 2 页', '本店商品不足 20 件');
        await t.nav('编辑 → 表单', () => t.call('onEdit', t.ev({ id: it.id })), /store-product\/form/, { back: false });
        await t.reqs(); await t.mp.navigateBack(); await sleep(2500);
        t.check('返回刷新', (await t.reqs()).some((r) => /products/.test(r.url)), '');
        await t.nav('分类管理', () => t.call('onCatalogManage'), /store-product\/catalog/);
        await t.pull('下拉刷新');
        t.note('上架 / 下架 / 售罄 / 置满', 'V5（仅静态核）');
        t.level('V4');
      } },
      { id: 'store-form', keys: ['native/page/workspace/productAdd/productAdd'], title: '门店商品表单（有意不做 A43 部分）', async fn(t) {
        const s = await storeShop(t);
        await t.open(`${base(s)}&mode=edit&id=${s.productId}`);
        await t.idle();
        const d = await t.data();
        t.check('编辑回显各项', d.state === 'ready' && d.f.name && d.f.price !== '' && d.f.cover.length, `描述 ${d.f.description ? (/^"/.test(d.f.description) ? '带引号（异常）' : '正常') : '空'}，规格 ${d.norms.length}（价格元 ${d.norms.map((n) => n.price).join(',') || '-'}），属性 ${d.attrs.length}，单位 ${d.unit || '空'}`);
        t.check('描述不带引号', !/^"|"$/.test(d.f.description), '');
        t.check('分类 Picker 含「未分类」', d.catalogs[0].name === '未分类', `${d.catalogs.length} 项`);
        await t.open(`${base(s)}&mode=create`, { label: '新建态', shotName: 'create' });
        await t.act('校验：名称', () => t.call('onSubmit'), { ok: (a) => toast(/商品名称/)(a) && !a.reqs.length });
        await t.mp.evaluate(() => getCurrentPages().pop().setData({ 'f.name': 'x' }));
        await t.act('校验：横幅', () => t.call('onSubmit'), { ok: (a) => toast(/横幅/)(a) && !a.reqs.length });
        await t.mp.evaluate(() => getCurrentPages().pop().setData({ 'f.banner': ['u'] }));
        await t.act('校验：价格', () => t.call('onSubmit'), { ok: (a) => toast(/价格/)(a) && !a.reqs.length });
        t.check('新建缺省封面', (await t.data()).f.cover.length === 1, '');
        t.note('新建 / 编辑 / 删除 / 上下架 / 售罄写库', 'V5（仅静态核）；C 端点单页描述文字真机核');
        t.level('V4');
      } },
      { id: 'store-unit', keys: ['native/page/workspace/productUnit/productUnitChoice'], title: '销售单位弹层', async fn(t) {
        const s = await storeShop(t);
        await t.open(`${base(s)}&mode=create`);
        await t.act('打开单位弹层', () => t.call('openSheet', t.ev({ key: 'unit' })), { ok: async () => (await t.data()).sheet === 'unit' });
        await t.act('选「杯」高亮', () => t.call('onUnitPick', t.ev({ u: '杯' })), { ok: async () => (await t.data()).draftUnit === '杯' });
        await t.shot('unit');
        await t.act('保存 → 行显示单位', () => t.call('saveSheet'), { ok: async () => { const x = await t.data(); return x.unit === '杯' && !x.sheet && /杯/.test(await t.text()); } });
        t.note('unit 随表单保存', 'V5');
        t.level('V4');
      } },
      { id: 'store-norm', keys: ['native/page/workspace/productNorm/productNorm'], title: '菜品规格弹层', async fn(t) {
        const s = await storeShop(t);
        await t.open(`${base(s)}&mode=create`);
        await t.call('openSheet', t.ev({ key: 'norm' }));
        await t.act('新增两行', async () => { await t.call('onNormAdd'); await t.call('onNormAdd'); }, { ok: async () => (await t.data()).draftNorms.length === 2 });
        await t.act('空规格保存 → 校验提示', () => t.call('saveSheet'), { ok: toast(/规格名与价格/) });
        await t.act('删一行、填写', async () => { await t.call('onNormDel', t.ev({ i: 1 })); await t.call('onNormInput', t.ev({ i: 0, k: 'name' }, { value: '大份' })); await t.call('onNormInput', t.ev({ i: 0, k: 'price' }, { value: '12.5' })); }, { ok: async () => (await t.data()).draftNorms.length === 1 });
        await t.shot('norm');
        await t.act('保存回显', () => t.call('saveSheet'), { ok: async () => { const x = await t.data(); return x.norms.length === 1 && x.norms[0].price === '12.5' && !x.sheet; } });
        t.note('保存后 goodsList 价格为分', 'V5（代码：toFen）');
        t.level('V4');
      } },
      { id: 'store-attr', keys: ['native/page/workspace/productAttr/productAttr'], title: '菜品属性弹层', async fn(t) {
        const s = await storeShop(t);
        await t.open(`${base(s)}&mode=create`);
        await t.call('openSheet', t.ev({ key: 'attr' }));
        await t.call('onAttrAdd');
        await t.act('空属性保存 → 校验', () => t.call('saveSheet'), { ok: toast(/属性名称/) });
        await t.call('onAttrName', t.ev({ i: 0 }, { value: '辣度' }));
        await t.act('加取值（回车）', () => t.call('onAttrValue', t.ev({ i: 0 }, { value: '微辣' })), { ok: async () => (await t.data()).draftAttrs[0].values.length === 1 });
        await t.act('加取值（失焦，取输入框）', async () => { await t.call('onAttrInput', t.ev({ i: 0 }, { value: '特辣' })); await t.call('onAttrValue', t.ev({ i: 0 }, {})); }, { ok: async () => (await t.data()).draftAttrs[0].values.length === 2 });
        await t.act('重复取值提示', () => t.call('onAttrValue', t.ev({ i: 0 }, { value: '微辣' })), { ok: toast(/已存在/) });
        await t.act('删取值', () => t.call('onAttrValueDel', t.ev({ i: 0, v: 1 })), { ok: async () => (await t.data()).draftAttrs[0].values.length === 1 });
        await t.call('onAttrAdd');
        await t.act('删属性', () => t.call('onAttrDel', t.ev({ i: 1 })), { ok: async () => (await t.data()).draftAttrs.length === 1 });
        await t.shot('attr');
        await t.act('保存回显', () => t.call('saveSheet'), { ok: async () => { const x = await t.data(); return x.attrs.length === 1 && x.attrs[0].values[0] === '微辣'; } });
        t.level('V4');
      } },
      { id: 'store-catalog', keys: ['native/page/workspace/takeaway/catalogs_ta/catalogs_ta'], title: '门店商品分类', async fn(t) {
        const s = await storeShop(t);
        await t.open(`/pages/store-product/catalog/index?shopId=${s.shopId}&catalogType=DISH&typeName=${encodeURIComponent('堂食商品')}`);
        await t.idle();
        const d = await t.data();
        t.check('分类列表', d.state === 'ready' || d.state === 'empty', `${d.rows.length} 个，图标 ${d.rows.filter((r) => r.icon).length}，描述 ${d.rows.filter((r) => r.desc).length}`);
        if (d.rows.length) await t.act('点行 → 动作面板（取消）', () => t.call('onRow', t.ev({ i: 0 })), { ok: ({ ui, reqs }) => ui.some((u) => u.k === 'sheet' && u.items.length === 2) && !reqs.length });
        await t.act('新建类目弹窗 → 空名提示', async () => { await t.call('onAdd'); await sleep(400); await t.ccall('input-modal', 'onConfirm'); }, { ok: (a) => toast(/请输入类目名称/)(a) && !a.reqs.length });
        await t.call('onCancel');
        await t.pull('下拉刷新');
        t.note('新建（scopeId 落库）/ 改名 / 删除', 'V5（仅静态核）');
        t.level('V4');
      } },
    ];
  })(),
];

E.main('r6', S);
