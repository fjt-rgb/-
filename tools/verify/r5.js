/**
 * 功能对齐第五轮（管理 › 客户群配置 / 卡券 / 接龙 / 素材 · 内容库 · 频道）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r5.js [场景 id 正则]      结果：tools/verify/out/r5.json；截图日志：.shots/r5/
 * 只读：engine/lib 护栏拦写；不点保存 / 提交 / 删除；选择页「完成 / 确定」只回传给打开方（本脚本里打开方是 navInit 桩），不落库。
 */
const E = require('./engine');

const { sleep } = E;
const SID = '{sid}';
const SC = `/sc/v1/sellers/${SID}`;

/** 只读 GET，返回行（带指定 metadata 字段），供挑选特定类型的记录 id */
async function rows(t, p, q = {}, mdKeys = []) {
  await t.sid();
  await t.mp.evaluate((pp, qq, keys) => {
    const app = getApp();
    app.__rows = undefined;
    const sid = app.__sid || '';
    wx.request({
      url: `https://vinci-api.feibing.tech${pp.replace('{sid}', sid)}`, data: qq,
      header: { Authorization: `bearer ${wx.getStorageSync('qw-accessToken')}` },
      success: (r) => {
        const d = (r.data && r.data.data) || [];
        const list = Array.isArray(d) ? d : [d];
        app.__rows = list.map((x) => {
          const md = {};
          keys.forEach((k) => { md[k] = x && x.metadata ? (typeof x.metadata[k] === 'string' ? x.metadata[k].slice(0, 300) : x.metadata[k]) : undefined; });
          return { id: x.id, name: x.name, title: x.title, type: x.type, parentId: x.parentId, level: x.level, status: x.status, md, mdKeys: x.metadata ? Object.keys(x.metadata).slice(0, 40) : [] };
        });
      },
      fail: () => { app.__rows = []; },
    });
  }, p, q, mdKeys);
  for (let i = 0; i < 40; i += 1) {
    await sleep(300);
    const v = await t.mp.evaluate(() => getApp().__rows);
    if (v) return v;
  }
  return [];
}
/** 缓存的挑选 id */
async function pickId(t, key, fn) {
  if (t.ids[key]) return t.ids[key];
  const v = await fn();
  if (v) { t.ids[key] = v; require('fs').writeFileSync(require('path').resolve(__dirname, '../../.shots/ids.json'), JSON.stringify(t.ids, null, 1)); }
  return v;
}
const back = async (t) => { await t.mp.navigateBack().catch(() => {}); await sleep(1500); };
const base = async (t) => { await t.open('/pages/page-tabBar/index?key=manager', { label: '起点', shot: false }); };

/* ---------- id 来源 ---------- */
const VIDEO_PDIDS = ['wxVideoList', 'wxVideoShowSwiper', 'wxVideoTopSwiper'];
const PRODUCT_PDIDS = ['wxProductHotSales', 'wxProductGaoyong', 'wxProductLowPrice', 'wxProductIncLusive', 'wxProductQuality', 'wxSelectedGifts', 'wxSuperBrands',
  'wxBrandOsmun', 'wxBrandOsmunPro', 'wxBrandNongFuSpring', 'wxBrandTsingtaoBeer', 'wxBrandAdoptaCow', 'wxBrandBosideng', 'wxSelectShop', 'wxProductctHd',
  'wxProductSellerItem', 'wxProductSellerItemBL', 'wxProductctHdBL', 'wxHotCourseBL', 'wxTrainingCourseBL', 'wxListenCourseBL', 'wxFeaturedCourseBL'];
async function channels(t) {
  if (t._channels) return t._channels;
  const all = await rows(t, `${SC}/catalogs`, { type: 'CONTENT_CHANNEL_MANAGE', pageNum: 1, pageSize: 999 }, ['pdId', 'system', 'cover']);
  t._channels = all;
  return all;
}
const top = (c) => !c.parentId || Number(c.level || 1) === 1;
const matId = (t, key, type, pick) => pickId(t, key, async () => {
  const r = await rows(t, `${SC}/contents`, { type: 'FILE_TYPE_MANAGE', pageNum: 1, pageSize: 100, ...(type ? { metadataKey: type[0], metadataValue: type[1] } : {}) }, ['scType', 'typee', 'blockList', 'attachments', 'product']);
  const hit = r.find(pick || (() => true));
  return hit && hit.id;
});
const ATTACH = ['QW_PYQWA', 'QW_SQQFWA', 'QW_SLQFWA', 'XMT_XHSBJ', 'XMT_DZDPPJ', 'XMT_GZHWZ', 'XMT_DSPJB', 'XMT_DRTDWA'];
const blockMat = (t) => matId(t, 'r5:mat:block', null, (x) => !ATTACH.includes(x.md.scType) && !/^(AI_|WJSC|YXCJ)/.test(x.md.scType || '') && !['VIDEO_WX_TYPE', 'SHOP_WX_TYPE'].includes(x.md.typee) && x.md.blockList && x.md.blockList.length > 5);
const attachMat = (t) => matId(t, 'r5:mat:attach', null, (x) => ATTACH.includes(x.md.scType) && /"(content|imgUrl|url|title)":"[^"]+"/.test(String(x.md.attachments)));
const videoMat = (t) => matId(t, 'r5:mat:video', ['typee', 'VIDEO_WX_TYPE']);
const productMat = (t) => matId(t, 'r5:mat:product', ['typee', 'SHOP_WX_TYPE']);
const spaceId = (t) => pickId(t, 'r5:space', async () => { const r = await rows(t, '/cc/v1/spaces', { pageNum: 1, pageSize: 20 }, ['contents', 'wxEmployees']); const h = r.find((x) => x.md.contents && x.md.contents.length > 4) || r[0]; return h && h.id; });
const catId = (t, type, pick) => pickId(t, `r5:cat:${type}`, async () => { const r = await rows(t, `${SC}/catalogs`, { type, pageNum: 1, pageSize: 999 }, []); const h = r.find(pick || (() => true)); return h && h.id; });
const shopId = (t) => t.id({ api: [`${SC}/shops`, { pageNum: 1, pageSize: 5 }] });
const activityId = (t) => t.id({ list: '/subpages/activitys/activitys-list-two/index' });
const moldId = (t) => t.id({ list: '/pages/subpackage/coupons/coupon-list/index' });

/** 素材分组二级里的素材（取分组 → 组内素材） */
async function materialGroupWithItems(t) {
  return pickId(t, 'r5:matgroup', async () => {
    const gs = await rows(t, `${SC}/catalogs`, { type: 'FILE_GROUP_MANAGE', pageNum: 1, pageSize: 999 }, []);
    for (const g of gs.slice(0, 8)) {
      const c = await rows(t, `${SC}/contents`, { catalogId: g.id, pageNum: 1, pageSize: 5 }, []);
      if (c.length) return g.id;
    }
    return gs[0] && gs[0].id;
  });
}

/* ============================== 卡券 · 兑换券 ============================== */
const S = [];
S.push({ id: 'coupon-center', keys: ['pages/subpackage/coupon/coupon-list/index'], title: '兑换券中心', async fn(t) {
  await t.open('/pages/subpackage/coupon/coupon-list/index');
  const d = await t.data();
  t.check('列表加载完（无错误态）', !d.error, `未使用 ${d.list.length}/${d.total}`);
  const acc = await t.account();
  t.note('职位', `当前账号 ${acc.position || '未知'}；非管理员只看自己的券（userId）需非管理员账号核`);
  await t.act('切页签「已使用」', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async ({ reqs }) => reqs.some((r) => /status=CONSUMED|CONSUMED/.test(`${r.url}${r.data}`)) });
  const d1 = await t.data();
  t.note('已使用', `${d1.list.length}/${d1.total}`);
  await t.bottom();
  if (d1.list[0]) await t.act('复制券码', () => t.call('onCopy', t.ev({ code: d1.list[0].code })));
  else t.note('复制券码', '无券数据，未核');
  await t.pull();
  t.level('V4');
} });

/* ============================== 门店群配置 ============================== */
S.push({ id: 'groupchat-list', keys: ['pages/subpackage/groupchat/groupchat-list/index'], title: '门店群配置', async fn(t) {
  const sid = await shopId(t);
  await t.open(`/pages/subpackage/groupchat/groupchat-list/index?id=${sid}&name=x`);
  const d = await t.data();
  const title = await t.mp.evaluate(() => { const p = getCurrentPages().pop(); return p && p.__route__; });
  t.check('门店进入：ways 加载、已关联群回显', d.state === 'ready', `链接 ${d.ways.length} 条，当前 wayIndex=${d.wayIndex}，群 ${d.chats.length} 个 ${title}`);
  await t.nav('点链接进裂变群链接选择页（不选直接返回不改）', () => t.call('onPickWay'), /subpages\/shop\/picker/, { v3: true });
  const d2 = await t.data();
  t.check('返回后链接未改', d2.wayIndex === d.wayIndex, `wayIndex=${d2.wayIndex}`);
  if (d.chats[0]) await t.nav('群行进群详情', () => t.call('onChat', t.ev({ id: d.chats[0].id })), /subpages\/customer\/groupchat-detail/, { v3: true });
  else t.note('群行进群详情', '本门店未关联群');
  await t.pull('下拉刷新');
  t.note('V5', '选链接 / 关联社群写入待测试环境');
  t.level('V4');
} });

S.push({ id: 'groupchat-template-list', keys: ['pages/subpackage/groupchat/groupchat-template-list/index'], title: '客户群模板', async fn(t) {
  await t.open('/pages/subpackage/groupchat/groupchat-template-list/index', { allowEmpty: true });
  const d = await t.data();
  t.check('列表加载', !d.error, `${d.list.length}/${d.total}`);
  await t.bottom(); await t.pull();
  if (d.list[0]) {
    await t.act('删除弹窗按取消（不删）', () => t.call('onDelete', t.ev({ i: 0 })), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'modal') && !reqs.some((r) => r.m === 'DELETE') });
    await t.nav('编辑跳转', () => t.call('onEdit', t.ev({ id: d.list[0].id })), /groupchat-template-edit/, { v3: true, withQuery: false });
  } else t.note('删除 / 编辑', '无模板数据');
  await t.nav('新增跳转', () => t.call('onAdd'), /groupchat-template-edit/);
  t.level('V4');
} });

S.push({ id: 'groupchat-template-edit', keys: ['pages/subpackage/groupchat/groupchat-template-edit/index'], title: '编辑模板', async fn(t) {
  const id = await t.id({ list: '/pages/subpackage/groupchat/groupchat-template-list/index' });
  if (id) {
    await t.open(`/pages/subpackage/groupchat/groupchat-template-edit/index?id=${id}`);
    const d = await t.data();
    t.check('编辑态回显名称 / 客服', d.state === 'ready' && !!d.key, `名称 ${d.key ? '有' : '空'}，客服 ${d.staffList.length}，所属人 ${d.ownerList.length}`);
    if (d.staffList.length) {
      await t.act('移除客服（本地，不保存）', () => t.call('onRemove', t.ev({ k: 'staffList', i: 0 })));
      const d2 = await t.data();
      t.check('移除后少一位', d2.staffList.length === d.staffList.length - 1, `${d.staffList.length}→${d2.staffList.length}`);
    }
  } else t.note('编辑态', '无模板 id');
  await t.open('/pages/subpackage/groupchat/groupchat-template-edit/index', { label: '新增模板' });
  await t.act('必填提示：名称为空', () => t.call('onSave'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /模板名称不能为空/.test(u.title)) && !reqs.length });
  await t.call('onKey', t.ev({}, { value: '核验' }));
  await t.act('必填提示：客服为空', () => t.call('onSave'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /客服人员不能为空/.test(u.title)) && !reqs.length });
  t.note('真机核', '企微选人 selectEnterpriseContact、ww-open-data 姓名');
  t.note('V5', '保存');
  t.level('V4');
} });

S.push({ id: 'employee-list', keys: ['pages/subpackage/employee/employee-list/index'], title: '企业员工列表', async fn(t) {
  await base(t);
  // 门店号详情「切换客服」：只带 searchValue → 全员列表；当前员工经 init 传入并勾选
  const first = await t.api(`${SC}/staffs`, { pageNum: 1, pageSize: 3 });
  const cur = (first.data || [])[0];
  await t.navInit(`/pages/subpackage/employee/employee-list/index?type=radio&searchValue=${encodeURIComponent('x')}`, cur ? [{ id: cur.id, nickName: cur.name || cur.id }] : [], ['staffList', 'picked']);
  await t.idle();
  await t.v3('员工列表（切换客服入口）');
  await t.shot('employee-list');
  const d = await t.data();
  t.check('全员列表（未预填搜索）且当前员工已勾选', !d.nameLike && d.list.length > 0, `${d.list.length}/${d.total}，勾选 ${d.checkedCount}`);
  await t.bottom();
  const nick = d.list[1] && d.list[1].nickName;
  if (nick) {
    await t.act('单选切换', () => t.call('onToggle', t.ev({ nick })));
    const d2 = await t.data();
    t.check('单选只剩一项', d2.checkedCount === 1 && d2.checked[nick], `勾选 ${d2.checkedCount}`);
  }
  await t.act('搜索姓名（企微通讯录搜索）', () => t.call('onSearch', t.ev({}, { value: '张' })), { ok: async ({ reqs }) => reqs.some((r) => /contact\/search|staffs/.test(r.url)) });
  const d3 = await t.data();
  t.note('搜索结果', `${d3.list.length} 条`);
  await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
  const d4 = await t.data();
  if (d4.list[0]) {
    await t.call('onToggle', t.ev({ nick: d4.list[0].nickName }));
    const d5 = await t.data();
    if (!d5.checkedCount) await t.call('onToggle', t.ev({ nick: d4.list[0].nickName }));
    await t.act('确定回传', () => t.call('onOk'));
    const b = await t.takeBack();
    t.check('回传 staffList', Array.isArray(b.staffList) && b.staffList.length === 1, `${(b.staffList || []).length} 人`);
  }
  t.note('真机核', 'ww-open-data 姓名；回到门店号详情写回客服属 V5');
  t.level('V4');
} });

/* ============================== 卡券 ============================== */
S.push({ id: 'coupons-index', keys: ['pages/subpackage/coupons/index'], title: '卡券首页', async fn(t) {
  await t.open('/pages/subpackage/coupons/index');
  const d = await t.data();
  t.check('管理员：总数与类型数有值', d.allowed && d.total !== '—' && d.types.every((x) => x.count !== ''), `总数 ${d.total}；${d.types.map((x) => `${x.name}=${x.count}`).join(' ')}`);
  await t.nav('类型 › 列表已按类型筛', () => t.call('onType', t.ev({ type: 'DISCOUNT' })), /coupons\/coupon-list/, { check: async () => { const x = await t.data(); return `typeIdx=${x.typeIdx}`; } });
  await t.nav('全部卡券', () => t.call('onAll'), /coupons\/coupon-list/);
  await t.nav('卡券标签', () => t.call('onTool', t.ev({ key: 'tag' })), /tag-list/, { v3: true });
  await t.nav('卡券分组', () => t.call('onTool', t.ev({ key: 'group' })), /group\/group-list/, { v3: true });
  await t.call('onTab', t.ev({}, { index: 1 }));
  await t.nav('类型管理页出现「卡券」预置分组', () => t.call('onTool', t.ev({ key: 'type' })), /compon\/type-list/, {
    check: async () => { await sleep(1500); const x = await t.text(); return /卡券/.test(x) && /现金券/.test(x) ? '含「卡券」组与现金券' : `文字：${x.slice(0, 80)}`; },
  });
  await t.call('onTab', t.ev({}, { index: 0 }));
  await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
  await t.pull();
  t.note('非管理员无权限态', '需非管理员账号核（页面内校验 ADMIN / AREA_MANAGER）');
  t.level('V4');
} });

async function couponList(t, label) {
  await t.open('/pages/subpackage/coupons/coupon-list/index', { label });
  const d = await t.data();
  t.check('列表有值', d.allowed && d.list.length > 0, `${d.list.length}/${d.total}`);
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '券' })), { ok: async ({ reqs }) => reqs.some((r) => /"name"|name=/.test(`${r.url}${r.data}`)) });
  await t.act('清空搜索', () => t.call('onSearch', t.ev({}, { value: '' })));
  await t.act('类型筛选（折扣券）', () => t.call('onType', t.ev({}, { value: 2 })), { ok: async ({ reqs }) => reqs.some((r) => /DISCOUNT/.test(`${r.url}${r.data}`)) });
  await t.act('类型筛选回全部', () => t.call('onType', t.ev({}, { value: 0 })));
  await t.nav('标签筛选进标签选择页', () => t.call('onTags'), /tag-picker/);
  await t.bottom();
  // G2：空态「清除筛选」复位全部筛选
  await t.call('onType', t.ev({}, { value: 1 })); await t.idle();
  await t.act('清除筛选', () => t.call('onClear'), { ok: async () => { const x = await t.data(); return x.typeIdx === 0 && !x.name && x.tagText === '不限标签'; } });
  return d;
}
S.push({ id: 'coupons-list', keys: ['pages/subpackage/coupons/coupons-list/index'], title: '卡券列表（随优惠券列表）', async fn(t) {
  const d = await couponList(t, '卡券列表');
  if (d.list[0]) await t.nav('点卡进详情', () => t.call('onOpen', t.ev({}, { id: d.list[0].id })), /coupons-detail/, { v3: true });
  t.level('V4');
} });

S.push({ id: 'coupons-detail', keys: ['pages/subpackage/coupons/coupons-detail/index'], title: '卡券详情', async fn(t) {
  const id = await moldId(t);
  await t.open(`/pages/subpackage/coupons/coupons-detail/index?id=${id}`);
  const d = await t.data();
  t.check('三格有值、标签回显', d.state === 'ready' && d.d.quantity !== undefined && d.d.used !== undefined && d.d.left !== undefined, `总 ${d.d.quantity} 领 ${d.d.used} 剩 ${d.d.left}；标签 ${d.d.tags.length}；分组 ${d.d.group ? '有' : '无'}`);
  await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
  const shell = await t.comp('info-shell');
  if (shell) {
    await t.act('卡券码浮层', () => shell.callMethod('onQr'), { allowBlock: true, ev: async ({ reqs }) => (reqs.some((r) => r.blocked && /qr-codes/.test(r.url)) ? '生成小程序码 POST 被护栏拦（只读环境），浮层已打开' : '') });
    const sd = await shell.data();
    t.check('浮层打开', sd.qrShow, `qrShow=${sd.qrShow}`);
    await shell.callMethod('onQrClose');
  }
  t.note('V5', '改标签、改分组、修改库存后返回刷新');
  t.level('V4');
} });

S.push({ id: 'coupons-edit-old', keys: ['pages/subpackage/coupons/coupons-edit/index'], title: 'Taro 券编辑（有意不做 A6/A31）', async fn(t) {
  await t.open('/pages/subpackage/coupons/coupon-edit/index', { label: '新建优惠券（替代页）' });
  const d = await t.data();
  t.check('老 coupons-edit 无入口，统一到 coupon-edit 新建态', d.state === 'ready' && !d.isEdit, `state=${d.state}`);
  t.note('有意不做', 'A6、A31：老页不可达；替代页另核（createCoupon 条）');
} });

/* ============================== 接龙 ============================== */
S.push({ id: 'activitys-index', keys: ['subpages/activitys/index'], title: '接龙首页', async fn(t) {
  await t.open('/subpages/activitys/index');
  const d = await t.data();
  t.check('总数 / 进行中有值', d.allowed && d.total !== '—' && d.published !== '—', `总 ${d.total} 进行中 ${d.published}`);
  const ty = d.types[0];
  await t.nav('类型 › 列表按类型筛', () => t.call('onType', t.ev({ type: ty.type })), /activitys-list-two/, { check: async () => { const x = await t.data(); return `typeIdx=${x.typeIdx}`; } });
  await t.nav('进行中 › 列表带状态 chip', () => t.call('onPublished'), /activitys-list-two/, { check: async () => { const x = await t.data(); return `statusText=${x.statusText}`; } });
  await t.nav('活动标签', () => t.call('onTool', t.ev({ key: 'tag' })), /tag-list/);
  await t.nav('接龙分组', () => t.call('onTool', t.ev({ key: 'group' })), /group\/group-list/);
  await t.call('onTab', t.ev({}, { index: 1 }));
  await t.nav('类型管理页「接龙」分组', () => t.call('onTool', t.ev({ key: 'type' })), /compon\/type-list/, {
    check: async () => { await sleep(1500); const x = await t.text(); return /接龙/.test(x) ? '含「接龙」组' : `文字：${x.slice(0, 80)}`; },
  });
  await t.call('onTab', t.ev({}, { index: 0 }));
  await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
  await t.pull();
  t.note('非管理员无权限态', '需非管理员账号核');
  t.level('V4');
} });

S.push({ id: 'activitys-list-old', keys: ['subpages/activitys/activitys-list/index'], title: '旧路由重定向', async fn(t) {
  const sid = await shopId(t);
  await t.open('/pages/page-tabBar/index?key=manager', { label: '起点', shot: false });
  await t.reqs();
  await t.mp.evaluate((s) => { wx.navigateTo({ url: `/subpages/activitys/activitys-list/index?type=SELLER_LUCKY_DRAW&shopId=${s}` }); }, sid);
  await sleep(3500); await t.idle();
  const p = await t.cur();
  t.check('旧路由带 ?type / ?shopId 重定向到 activitys-list-two 并带参', p.path === 'subpages/activitys/activitys-list-two/index' && p.query.shopId === sid && p.query.type === 'SELLER_LUCKY_DRAW', `${p.path}?${Object.keys(p.query).join(',')}`);
  await t.v3('重定向后列表');
  const reqs = t.lastReqs || [];
  t.check('请求带 shopId 与 type', reqs.some((r) => /shopId/.test(`${r.url}${r.data}`) && /SELLER_LUCKY_DRAW/.test(`${r.url}${r.data}`)), t.brief(reqs).slice(0, 4).join('; '));
  t.level('V4');
} });

S.push({ id: 'activitys-list-two', keys: ['subpages/activitys/activitys-list-two/index'], title: '接龙列表', async fn(t) {
  await t.open('/subpages/activitys/activitys-list-two/index');
  const d = await t.data();
  t.check('列表有值、分组格子', d.allowed && d.list.length > 0 && d.catalogItems.length >= 1, `${d.list.length}/${d.total}；分组 ${d.catalogItems.length}`);
  await t.act('分组筛选（默认分组）', () => t.call('onCatalog', t.ev({}, { value: d.catalogItems[0].value })), { ok: async ({ reqs }) => reqs.some((r) => /catalogId/.test(`${r.url}${r.data}`)) });
  await t.act('分组取消', () => t.call('onCatalog', t.ev({}, { value: '' })));
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '接龙' })), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(`${r.url}${r.data}`)) });
  await t.act('清空搜索', () => t.call('onSearch', t.ev({}, { value: '' })));
  await t.act('类型筛选', () => t.call('onType', t.ev({}, { value: 1 })), { ok: async ({ reqs }) => reqs.some((r) => /"type"|type=/.test(`${r.url}${r.data}`)) });
  await t.act('类型回全部', () => t.call('onType', t.ev({}, { value: 0 })));
  await t.nav('标签筛选进标签选择页', () => t.call('onTags'), /tag-picker/);
  await t.bottom();
  await t.call('onBatch');
  await t.call('onCheckAll');
  const b = await t.data();
  t.check('批量态全选', b.batch && b.checkedCount === b.list.length, `${b.checkedCount}/${b.list.length}`);
  await t.act('批量编辑标签确认框按取消（不写）', () => t.call('onBatchTags'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'modal') && !reqs.some((r) => r.blocked) });
  await t.call('onCancelBatch');
  await t.call('onType', t.ev({}, { value: 1 })); await t.idle();
  await t.act('清除筛选（G2 空态动作）', () => t.call('onClear'), { ok: async () => { const x = await t.data(); return x.typeIdx === 0 && !x.nameLike && !x.catalogId && !x.statusText; } });
  const sid = await shopId(t);
  await t.open(`/subpages/activitys/activitys-list-two/index?shopId=${sid}`, { label: '带 shopId', allowEmpty: true });
  t.check('带 shopId 只看本店', (t.lastReqs || []).some((r) => r.url.includes(`shopId=${sid}`) || String(r.data).includes(sid)), '');
  t.note('V5', '批量编辑标签（追加）、回收');
  t.level('V4');
} });

S.push({ id: 'activitys-detail', keys: ['subpages/activitys/activitys-detail/index'], title: '接龙详情', async fn(t) {
  const id = await activityId(t);
  await t.open(`/subpages/activitys/activitys-detail/index?id=${id}`);
  const d = await t.data();
  t.check('浏览 / 参与人数有值', d.d && d.d.views !== undefined && d.d.views !== '', JSON.stringify({ views: d.d && d.d.views, actors: d.d && d.d.actors }));
  await t.nav('接龙数据 › 带 id', () => t.call('onData'), /activitys-info/, { withQuery: true, check: async (p) => `id=${p.query.id === id}` });
  await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
  const shell = await t.comp('info-shell');
  if (shell) {
    await t.act('接龙码浮层', () => shell.callMethod('onQr'), { allowBlock: true });
    t.check('浮层打开', (await shell.data()).qrShow, '');
    await shell.callMethod('onQrClose');
  }
  t.note('V5', '改标签、改分组（含回默认分组）');
  t.level('V4');
} });

S.push({ id: 'activitys-info', keys: ['subpages/activitys/activitys-info/index'], title: '接龙数据', async fn(t) {
  // 参与人最多的接龙
  const id = await pickId(t, 'r5:act:many', async () => {
    const r = await rows(t, '/sc/v2/sellers/{sid}/activities', { pageNum: 1, pageSize: 50 }, []);
    return (r[0] || {}).id;
  }) || await activityId(t);
  await t.open(`/subpages/activitys/activitys-info/index?id=${id}`);
  const d = await t.data();
  t.check('人数与参与人列表', d.state === 'ready' && d.actors === (d.list.length + (d.finished ? 0 : d.actors - d.list.length)), `浏览 ${d.views} 参与 ${d.actors} 列表 ${d.list.length}`);
  await t.bottom('触底加载参与人');
  const d2 = await t.data();
  t.check('触底后列表不减', d2.list.length >= d.list.length, `${d.list.length}→${d2.list.length}`);
  await t.act('切页签', () => t.call('onTab', t.ev({}, { index: 2 })));
  t.check('页签切到群数据', (await t.data()).tab === 2, '');
  t.level('V4');
} });

/* ============================== 内容库 ============================== */
S.push({ id: 'space-form', keys: ['subpages/content/content-create/index'], title: '内容库表单', async fn(t) {
  const id = await spaceId(t);
  await t.open(`/subpages/content/space-form?id=${id}`);
  const d = await t.data();
  t.check('编辑回显（图标、分组、成员、标签）', !d.loading && !d.error && !!d.title && !!d.logo, `标题 有；图标 ${d.logo ? '有' : '无'}；分组 ${d.groupName || '无'}；成员 ${d.employees.length}；标签 ${d.tags.length}`);
  await t.act('图标浮层开', () => t.call('openIcon'));
  t.check('图标浮层', (await t.data()).iconShow, '');
  await t.call('closeIcon');
  await t.call('onTab', t.ev({}, { index: 1 }));
  // 门店成员本页编辑后回填：打开 staff-list?local=1，点完成回传
  await t.nav('门店成员（本页编辑）', () => t.call('onStaffList'), /content\/staff-list/, {
    back: false, check: async () => { await sleep(1000); const x = await t.data(); return `local=${x.local} 成员 ${x.employees.length}`; },
  });
  await t.act('完成回填', () => t.call('onDone'));
  const p = await t.cur();
  const d2 = await t.data();
  t.check('回到表单、成员保留', p.path === 'subpages/content/space-form' && d2.employees.length === d.employees.length, `${p.path} 成员 ${d2.employees.length}`);
  t.note('真机核', '企微选人 (+)');
  t.note('V5', '新建 / 编辑保存');
  t.level('V4');
} });

S.push({ id: 'group-manage-space', keys: ['subpages/content/content-groupnrk-list/index'], title: '内容库分组', async fn(t) {
  await t.open('/subpages/content/group-manage?kind=space');
  const d = await t.data();
  t.check('一级分组', !d.error && d.groups.length >= 0, `${d.groups.length} 组`);
  const gid = await pickId(t, 'r5:spacegroup', async () => {
    for (const g of d.groups.slice(0, 8)) {
      const r = await rows(t, '/cc/v1/spaces', { catalogId: g.id, pageNum: 1, pageSize: 2 }, []);
      if (r.length) return g.id;
    }
    return d.groups[0] && d.groups[0].id;
  });
  if (!gid) { t.note('二级', '无分组'); return; }
  await t.open(`/subpages/content/group-manage?kind=space&id=${gid}`, { label: '二级内容库行', allowEmpty: true });
  const d2 = await t.data();
  t.check('二级内容库行', !d2.error, `${d2.items.length} 个`);
  if (d2.items[0]) await t.nav('点卡进内容库详情', () => t.call('onOpenItem', t.ev({ id: d2.items[0].id })), /space-detail/, { v3: true });
  t.note('V5', '添加 / 移除内容库、删分组');
  t.level('V4');
} });

S.push({ id: 'group-manage-material', keys: ['subpages/content/content-groupsc-list/index'], title: '素材分组', async fn(t) {
  await t.open('/subpages/content/group-manage?kind=material');
  const d = await t.data();
  const reqs = t.lastReqs || [];
  t.check('一级分组', !d.error, `${d.groups.length} 组；请求 ${t.brief(reqs.filter((r) => /catalogs/.test(r.url))).join(';')}`);
  t.note('分组顺序', `新版未带 sort（后端默认序）；原版 sort=desc，见请求参数：${reqs.filter((r) => /catalogs/.test(r.url)).map((r) => r.data).join(' ').slice(0, 120)}`);
  const gid = await materialGroupWithItems(t);
  await t.open(`/subpages/content/group-manage?kind=material&id=${gid}`, { label: '二级素材', allowEmpty: true });
  const d2 = await t.data();
  t.check('二级素材', !d2.error, `${d2.items.length} 条`);
  await t.answerSheet(1);
  await t.act('更多管理 › 移除素材 → 移除态', () => t.call('onMore'));
  const d3 = await t.data();
  t.check('进入移除态（无素材时提示）', d2.items.length ? d3.removing : !d3.removing, `removing=${d3.removing}`);
  await t.call('onCancelRemove');
  t.note('V5', '增删分组、添加 / 移除素材');
  t.level('V4');
} });

/* ---------- 选择页 picker ---------- */
S.push({ id: 'picker-material-plain', keys: ['subpages/content/content-select-list/index'], title: '素材选择（无活入口）', async fn(t) {
  await t.open('/subpages/content/picker?kind=material&mode=multi', { label: '素材选择页直开' });
  const d = await t.data();
  t.check('列表有值', d.list.length > 0, `${d.list.length}/${d.total}`);
  t.note('入口', '本节点无活入口（同 ledger）');
} });

S.push({ id: 'picker-material-channel', keys: ['subpages/content/content-select-list-two/index'], title: '频道节点添加内容（预选已挂）', async fn(t) {
  const chs = await channels(t);
  const normal = chs.filter((c) => top(c) && !VIDEO_PDIDS.includes(c.md.pdId) && !PRODUCT_PDIDS.includes(c.md.pdId));
  let ch = null; let linked = [];
  for (const c of normal.slice(0, 15)) { linked = await rows(t, `${SC}/contents`, { catalogId: c.id, pageNum: 1, pageSize: 5 }, []); if (linked.length) { ch = c; break; } }
  if (!ch) { t.note('预选', '无挂内容的频道'); ch = normal[0]; }
  await t.open(`/subpages/content/channel-node?id=${ch.id}`, { label: '频道节点' });
  await t.nav('添加内容 → 素材选择页', () => t.call('onAddContent'), /content\/picker/, {
    back: false, wait: 4000, check: async () => { const x = await t.data(); return `预选 ${x.count}（已挂 ${linked.length}+）`; },
  });
  const x = await t.data();
  t.check('预选已挂内容', linked.length ? x.count >= linked.length : true, `count=${x.count}`);
  await back(t);
  t.note('V5', '完成后增删生效');
  t.level('V4');
} });

S.push({ id: 'picker-space', keys: ['subpages/content/content-select-listnrk/index'], title: '选择内容库（分组添加）', async fn(t) {
  await base(t);
  const r = await rows(t, '/cc/v1/spaces', { pageNum: 1, pageSize: 2 }, []);
  const sel = r.map((x) => x.id);
  await t.navInit('/subpages/content/picker?kind=space&mode=multi', { selected: sel, items: r.map((x) => ({ id: x.id, title: x.title })) });
  await t.idle();
  await t.v3('内容库选择页');
  const d = await t.data();
  t.check('预选回显', d.count === sel.length && sel.every((id) => d.checked[id]), `count=${d.count}`);
  if (sel[0]) {
    // G5：取消勾选即时生效；移除确认挪到「确定」时统一弹一次（按取消 → 留在选择页、不回传）
    await t.act('取消勾选已有（不弹框）', () => t.call('onTap', t.ev({ id: sel[0] })), { ok: async ({ ui }) => !ui.some((u) => u.k === 'modal') && !(await t.data()).checked[sel[0]] });
    await t.act('确定 → 移除确认框（按取消）', () => t.call('onConfirm'), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal' && /移除 1 个内容库/.test(u.title)) });
    t.check('取消确认后不回传、留在选择页', !Object.keys(await t.takeBack()).length && /content\/picker/.test((await t.cur()).path), '');
  }
  t.note('V5', '完成后分组内容库变化');
  t.level('V4');
} });

S.push({ id: 'picker-material-group', keys: ['subpages/content/content-select-listsc/index'], title: '素材分组二级添加（预选组内）', async fn(t) {
  const gid = await materialGroupWithItems(t);
  await t.open(`/subpages/content/group-manage?kind=material&id=${gid}`, { label: '素材分组二级', allowEmpty: true });
  const g = await t.data();
  await t.nav('添加素材 → 选择页', () => t.call('onAddItems'), /content\/picker/, {
    back: false, wait: 4000, check: async () => { const x = await t.data(); return `预选 ${x.count} / 组内 ${g.items.length}`; },
  });
  const x = await t.data();
  t.check('预选组内素材', x.count === g.items.length, `count=${x.count}`);
  await back(t);
  t.level('V4');
} });

S.push({ id: 'product-picker-channel', keys: ['subpages/content/content-select-listsp-two/index'], title: '商品频道选品', async fn(t) {
  const chs = await channels(t);
  const pc = chs.find((c) => PRODUCT_PDIDS.includes(c.md.pdId));
  if (!pc) { t.note('商品频道', '本企业无商品频道；以无 catalogId 打开'); }
  await t.open(`/subpages/content/product-picker?mode=channel&catalogId=${pc ? pc.id : ''}&catalogName=x`);
  const d = await t.data();
  t.check('推广选品有值', d.list.length > 0 && !d.error, `${d.list.length} 条；页签 ${d.tabs.join('/')}`);
  await t.act('联盟选品页签', () => t.call('onTab', t.ev({}, { index: 1 })));
  const d1 = await t.data();
  t.check('联盟选品有值', !d1.error, `${d1.list.length} 条`);
  if (d.tabs.length > 2) { await t.act('小店选品页签', () => t.call('onTab', t.ev({}, { index: 2 }))); t.note('小店', `${(await t.data()).list.length} 条`); }
  await t.call('onTab', t.ev({}, { index: 0 })); await t.idle();
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '茶' })), { ok: async ({ reqs }) => reqs.some((r) => /keyword/.test(String(r.data))) });
  await t.act('触底 nextKey', () => t.call('onReachBottom'), { ev: async ({ reqs }) => reqs.map((r) => r.data).join(' ').slice(0, 100) });
  t.note('V5', '添加 / 移除商品（真实频道）');
  t.level('V4');
} });

S.push({ id: 'staff-list', keys: ['subpages/content/content-staff-list/index'], title: '门店成员', async fn(t) {
  const id = await spaceId(t);
  await t.open(`/subpages/content/staff-list?id=${id}`, { allowEmpty: true });
  const d = await t.data();
  t.check('列表与身份标签', !d.error, `成员 ${d.employees.length}，管理员 ${Object.keys(d.adminMap).length}`);
  await base(t);
  await t.navInit('/subpages/content/staff-list?local=1', { wxEmployees: [{ id: 'u1', name: '成员一' }, { id: 'u2', name: '成员二' }], wxStaffs: [{ id: 'u1', name: '成员一' }] });
  await t.idle();
  await t.v3('表单模式');
  const l = await t.data();
  t.check('表单模式回显', l.local && l.employees.length === 2 && l.adminMap.u1, `成员 ${l.employees.length}`);
  await t.act('完成回填', () => t.call('onDone'));
  const b = await t.takeBack();
  t.check('picked 回传成员', b.picked && (b.picked.wxEmployees || []).length === 2, JSON.stringify(Object.keys(b.picked || {})));
  t.note('真机核', '企微选人增成员');
  t.note('V5', '设为管理、增删成员写库');
  t.level('V4');
} });

S.push({ id: 'picker-group', keys: ['subpages/content/group-select-list/index'], title: '分组选择（三处入口）', async fn(t) {
  const out = [];
  for (const [ct, label] of [['FILE_GROUP_MANAGE', '素材'], ['CONTENT_GROUP_MANAGE', '内容库']]) {
    await base(t);
    const gs = await rows(t, `${SC}/catalogs`, { type: ct, pageNum: 1, pageSize: 999 }, []);
    const sel = gs[0] ? [gs[0].id] : [];
    await t.navInit(`/subpages/content/picker?kind=group&catalogType=${ct}&mode=single`, { selected: sel });
    await t.idle();
    await t.v3(`${label}分组选择`);
    const d = await t.data();
    t.check(`${label}分组：当前分组打勾`, !sel.length || d.checked[sel[0]], `${d.list.length} 组`);
    const other = d.list[1] || d.list[0];
    if (other) {
      await t.act(`${label}分组：点选回传`, () => t.call('onTap', t.ev({ id: other.id })));
      const b = await t.takeBack();
      t.check(`${label}分组回传`, b.picked && b.picked.items && b.picked.items[0] && b.picked.items[0].id === other.id, '');
    }
    out.push(label);
  }
  // 素材表单入口：onGroup 打开 picker
  const mid = await attachMat(t);
  await t.open(`/subpages/content/material-form?id=${mid}&form=attach`, { label: '素材表单', shot: false });
  await t.nav('素材表单 › 分组 → 选择页', () => t.call('onGroup'), /content\/picker/, { withQuery: true });
  t.level('V4');
} });

S.push({ id: 'product-picker-bind', keys: ['subpages/content/content-select-list-source/index'], title: '素材绑定商品', async fn(t) {
  const pid = await pickId(t, 'r5:productId', async () => {
    const r = await rows(t, `${SC}/contents`, { type: 'FILE_TYPE_MANAGE', metadataKey: 'typee', metadataValue: 'SHOP_WX_TYPE', pageNum: 1, pageSize: 5 }, ['product']);
    for (const x of r) { try { const p = JSON.parse(x.md.product || '{}'); if (p.productId) return String(p.productId); } catch (e) { /* 截断 */ } const m = /"productId":"?(\d+)/.exec(x.md.product || ''); if (m) return m[1]; }
    return null;
  });
  await base(t);
  await t.navInit('/subpages/content/product-picker?mode=bind', { selected: pid ? [pid] : [] });
  await t.idle({ max: 20000 });
  await t.v3('选品（绑定）');
  const d = await t.data();
  t.check('列表有值', d.list.length > 0, `${d.list.length} 条；已绑定 ${Object.keys(d.added).length}`);
  const i = d.list.findIndex((x) => d.added[x.id]);
  if (i >= 0) {
    await t.act('点已绑定 → 取消绑定确认（按取消，不回传）', () => t.call('onTap', t.ev({ i })), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal') });
    t.check('仍在选品页', (await t.cur()).path === 'subpages/content/product-picker', '');
  } else t.note('回显已绑定', pid ? '已绑定商品不在第一页' : '无商品素材');
  if (d.list[0] && !d.added[d.list[0].id]) {
    await t.act('点选商品回传', () => t.call('onTap', t.ev({ i: 0 })));
    const b = await t.takeBack();
    t.check('picked 回传商品', b.picked && b.picked.items && b.picked.items.length === 1, '');
  }
  t.note('V5', '表单保存后详情商品正确');
  t.level('V4');
} });

/* ---------- 频道 ---------- */
S.push({ id: 'group-manage-channel', keys: ['subpages/channel/channel-new-list/index'], title: '频道分组（一级）', async fn(t) {
  await t.open('/subpages/content/group-manage?kind=channel');
  const d = await t.data();
  t.check('分组行', !d.error && d.groups.length > 0, `${d.groups.length} 组`);
  t.note('V5', '添加分组');
} });

S.push({ id: 'channel-node-root', keys: ['subpages/channel/channel-group-list/index'], title: '频道节点（普通 / 商品 / 系统）', async fn(t) {
  const chs = (await channels(t)).filter(top);
  const sys = chs.find((c) => c.md.system === '1' || c.md.system === true || /^(xingtu|feibing|sudishop)/.test(c.md.pdId || ''));
  const prod = chs.find((c) => PRODUCT_PDIDS.includes(c.md.pdId));
  const normal = chs.find((c) => c !== sys && c !== prod && !VIDEO_PDIDS.includes(c.md.pdId) && !/^(xingtu|feibing|sudishop|wx)/.test(c.md.pdId || ''));
  let any = false;
  for (const [c, label] of [[normal, '普通频道'], [prod, '商品频道'], [sys, '系统频道']]) {
    if (!c) { t.note(label, '本企业无'); continue; }
    await t.open(`/subpages/content/channel-node?id=${c.id}`, { label, allowEmpty: true });
    const d = await t.data();
    t.check(`${label}：标题 / 子频道 / 内容卡`, !d.error0 && !!d.root, `子频道 ${d.children.length}；内容 ${d.list.length}/${d.total}；system=${d.system} product=${d.product}`);
    any = true;
  }
  const vid = chs.find((c) => VIDEO_PDIDS.includes(c.md.pdId));
  if (vid) {
    await t.open('/subpages/content/channel-list', { label: '频道列表', shot: false });
    await t.act('视频频道：提示并返回', async () => { await t.call('onItem', t.ev({ id: vid.id })); await sleep(3500); }, { ok: async ({ ui }) => ui.some((u) => u.k === 'toast' && /视频频道/.test(u.title)) });
    const p = await t.cur();
    t.check('视频频道进入后自动返回', p.path === 'subpages/content/channel-list', p.path);
  } else t.note('视频频道', '本企业无');
  t.note('V5', '添加子频道带封面、添加 / 移除内容、编辑、删除');
  if (any) t.level('V4');
} });

S.push({ id: 'channel-form-new', keys: ['subpages/channel/channel-create/index'], title: '创建频道', async fn(t) {
  await t.open('/subpages/content/channel-form', { label: '创建频道' });
  await t.act('空标题提示', () => t.call('onSubmit'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /请输入频道标题/.test(u.title)) && !reqs.length });
  await t.open('/subpages/content/channel-list', { label: '频道列表', shot: false });
  await t.nav('列表入口 → 创建频道', () => t.call('onAdd'), /channel-form/);
  await t.open('/subpages/content/index', { label: '门户', shot: false });
  await t.call('onTab', t.ev({}, { index: 2 }));
  await t.nav('门户「创建一个频道」→ 创建频道', () => t.call('onCreate'), /channel-form/);
  t.note('V5', '创建后频道列表出现、pdId 与封面写入');
  t.level('V4');
} });

S.push({ id: 'channel-list', keys: ['subpages/channel/channel-two-list/index'], title: '频道列表', async fn(t) {
  await t.open('/subpages/content/channel-list');
  const d = await t.data();
  t.check('分组 / 未分组 / 总数', !d.error && d.total > 0, `分组 ${d.groups.length}，未分组 ${d.ungrouped.length}，总 ${d.total}`);
  if (d.groups[0]) {
    await t.call('toggle', t.ev({ id: d.groups[0].id }));
    t.check('折叠', (await t.data()).fold[d.groups[0].id] === true, '');
  }
  await t.pull();
  const blocked = (t.lastReqs || []).filter((r) => r.blocked);
  t.check('非空企业不触发初始化写', !blocked.length, '');
  t.note('V5', '空企业首次初始化只建一套');
  t.level('V4');
} });

async function drill(t, depth) {
  const chs = (await channels(t)).filter((c) => top(c) && !VIDEO_PDIDS.includes(c.md.pdId));
  const all = await rows(t, `${SC}/catalogs`, { type: 'FILE_TYPE_MANAGE', pageNum: 1, pageSize: 999 }, []);
  const kids = (id) => all.filter((x) => x.parentId === id);
  let root = chs.find((c) => kids(c.id).some((k) => depth < 3 || kids(k.id).length));
  if (!root) root = chs.find((c) => kids(c.id).length);
  return { root, kids };
}
S.push({ id: 'channel-node-child', keys: ['subpages/channel/channel-chi-list/index'], title: '子频道（二层）', async fn(t) {
  const { root } = await drill(t, 2);
  if (!root) { t.note('子频道', '本企业无子频道'); return; }
  await t.open(`/subpages/content/channel-node?id=${root.id}`, { label: '频道根' });
  const d = await t.data();
  await t.act('下钻子频道', () => t.call('onChild', t.ev({ i: 0 })));
  const d2 = await t.data();
  t.check('面包屑两层、角标', d2.path.length === 2, `path=${d2.path.length}；内容 ${d2.list.length}`);
  await t.bottom();
  await t.act('面包屑回第一层', () => t.call('onCrumb', t.ev({ i: 0 })));
  t.check('回根', (await t.data()).path.length === 1 && d.children.length > 0, '');
  t.level('V4');
} });

S.push({ id: 'channel-node-grandchild', keys: ['subpages/channel/channel-chitwo-list/index'], title: '子频道分组（三层）', async fn(t) {
  const { root, kids } = await drill(t, 3);
  const c1 = root && kids(root.id).find((k) => kids(k.id).length);
  if (!c1) { t.note('三层', '本企业无三层子频道'); return; }
  await t.open(`/subpages/content/channel-node?id=${root.id}`, { label: '频道根' });
  let d = await t.data();
  await t.call('onChild', t.ev({ i: d.children.findIndex((x) => x.id === c1.id) })); await t.idle();
  d = await t.data();
  await t.call('onChild', t.ev({ i: 0 })); await t.idle();
  d = await t.data();
  t.check('三层下钻', d.path.length === 3, `path=${d.path.length}`);
  const txt = await t.text();
  // 页面文字含隐藏弹层标题「添加子频道」，按底栏取消钮的显示条件（第 3 层起为空）判定
  const last = d.path[d.path.length - 1] || {};
  const bar = await t.comp('bottom-bar');
  const bd = bar ? await bar.data() : {};
  t.check('三层底栏只剩「更多管理 / 添加内容」', last.level >= 3 && !bd.cancelText && /更多管理/.test(txt) && /添加内容/.test(txt), `level=${last.level} cancelText=${bd.cancelText || '空'}`);
  t.level('V4');
} });

S.push({ id: 'group-manage-channel-2', keys: ['subpages/channel/channel-grouping-list/index'], title: '频道分组（关联频道）', async fn(t) {
  const gid = await catId(t, 'CHANNEL_GROUPING_MANAGE');
  await t.open(`/subpages/content/group-manage?kind=channel&id=${gid}`, { allowEmpty: true });
  const d = await t.data();
  t.check('关联频道', !d.error, `${d.items.length} 个`);
  if (d.items[0]) await t.nav('点频道进节点', () => t.call('onOpenItem', t.ev({ id: d.items[0].id })), /channel-node/);
  t.note('V5', '添加 / 移除频道、改名、删除');
  t.level('V4');
} });

S.push({ id: 'picker-channel', keys: ['subpages/channel/channelgrouping-select-list/index'], title: '频道选择', async fn(t) {
  await base(t);
  const chs = (await channels(t)).filter(top);
  const sel = chs.slice(0, 1).map((c) => c.id);
  await t.navInit('/subpages/content/picker?kind=channel&mode=multi', { selected: sel });
  await t.idle();
  await t.v3('频道选择页');
  const d = await t.data();
  t.check('列表与预选', d.list.length > 0 && d.count === sel.length, `${d.list.length} 个`);
  await t.act('搜索频道名', () => t.call('onSearch', t.ev({}, { value: chs[0] ? String(chs[0].name).slice(0, 2) : 'a' })), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(`${r.url}${r.data}`)) });
  if (sel[0]) {
    // G5：取消勾选不弹框，「确定」时统一确认
    await t.call('onTap', t.ev({ id: sel[0] }));
    await t.act('确定 → 移除确认框（取消）', () => t.call('onConfirm'), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal' && /移除 1 个频道/.test(u.title)) });
  }
  t.level('V4');
} });

S.push({ id: 'channel-form-edit', keys: ['subpages/channel/channel-update/index'], title: '修改频道', async fn(t) {
  const chs = (await channels(t)).filter(top);
  const sysRe = /^(xingtu|feibing|sudishop)/;
  const normal = chs.find((c) => !(c.md.system === '1' || c.md.system === true) && !sysRe.test(c.md.pdId || '') && !VIDEO_PDIDS.includes(c.md.pdId) && !/^wx/.test(c.md.pdId || ''));
  if (normal) {
    await t.open(`/subpages/content/channel-form?id=${normal.id}`, { label: '编辑频道' });
    const d = await t.data();
    t.check('编辑回显四项', !d.loading && !d.error && !!d.name, `名称 有；简介 ${d.description ? '有' : '无'}；封面 ${d.cover.length}；pdId ${d.pdId ? '有' : '无'}`);
  } else t.note('编辑回显', '无非系统频道');
  const sys = chs.find((c) => c.md.system === '1' || c.md.system === true || sysRe.test(c.md.pdId || ''));
  if (sys) {
    await t.open('/subpages/content/channel-list', { label: '起点', shot: false });
    await t.act('系统频道进入编辑即返回', async () => { await t.mp.evaluate((id) => wx.navigateTo({ url: `/subpages/content/channel-form?id=${id}` }), sys.id); await sleep(3500); }, { ok: async ({ ui }) => ui.some((u) => /系统频道不可修改/.test(u.title || '')) });
    t.check('已返回', (await t.cur()).path === 'subpages/content/channel-list', '');
  }
  t.level('V4');
} });

/* ---------- 素材 ---------- */
S.push({ id: 'content-index', keys: ['subpages/source/index'], title: '素材门户', async fn(t) {
  await t.open('/subpages/content/index');
  const d = await t.data();
  t.check('总数 / 类型 / 动态', d.spaceTotal !== '—' && d.materialTotal !== '—' && d.channelTotal !== '—' && d.spaceTypes.length > 0 && d.trendState === 'ready', `内容库 ${d.spaceTotal} 素材 ${d.materialTotal} 频道 ${d.channelTotal}；类型 ${d.spaceTypes.length}；动态 ${d.trends.length}`);
  await t.call('toggleSpaceFold');
  t.check('类型展开', !(await t.data()).spaceFold, '');
  const st = d.spaceTypes[0];
  await t.nav('内容库类型行 → 列表带标题', () => t.call('toSpaceType', t.ev({ id: st.id, title: st.title })), /space-list/, { withQuery: true, check: async (p) => `title=${p.query.title ? '有' : '无'}` });
  for (let i = 0; i < 4; i += 1) {
    await t.call('onTab', t.ev({}, { index: i }));
    await sleep(600);
    await t.v3(`页签 ${i}`, { allowEmpty: true });
  }
  await t.call('onTab', t.ev({}, { index: 1 }));
  const g = d.materialGroups[0];
  await t.nav('素材类型行 → 列表带类型名标题', () => t.call('toMaterialType', t.ev({ type: g.children[0].type, name: g.children[0].name })), /material-list/, { withQuery: true });
  await t.nav('全部素材', () => t.call('toMaterialList'), /material-list/);
  await t.nav('频道列表', () => t.call('toChannelList'), /channel-list/);
  await t.nav('动态查看全部', () => t.call('toTrends'), /trends-list/);
  for (const key of ['spaceType', 'spaceGroup', 'spaceTag', 'materialType', 'materialGroup', 'materialTag', 'channelGroup']) {
    await t.nav(`管理「${key}」`, () => t.call('onMenu', t.ev({ key })), /type-list|group-manage|tag-list/);
  }
  for (const [i, re] of [[0, /type-list/], [1, /type-list/]]) {
    await t.call('onTab', t.ev({}, { index: i }));
    await t.nav(`「创建一个」页签 ${i} → 选类型`, () => t.call('onCreate'), re, { withQuery: true, check: async (p) => `mode=${p.query.mode}` });
  }
  await t.pull();
  t.level('V4');
} });

S.push({ id: 'material-list', keys: ['subpages/source/source-list/index'], title: '素材列表', async fn(t) {
  await t.open('/subpages/content/material-list');
  const d = await t.data();
  t.check('列表卡片、类型角标', d.list.length > 0 && d.list.every((x) => x._type !== undefined), `${d.list.length}/${d.total}；角标 ${d.list.slice(0, 3).map((x) => x._type).join('/')}`);
  if (d.groups[0]) await t.act('分组筛选', () => t.call('onGroup', t.ev({}, { value: d.groups[0].id })), { ok: async ({ reqs }) => reqs.some((r) => /catalogId/.test(`${r.url}${r.data}`)) });
  await t.call('onGroup', t.ev({}, { value: '' })); await t.idle();
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '文' })), { ok: async ({ reqs }) => reqs.some((r) => /titleLike/.test(`${r.url}${r.data}`)) });
  await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
  await t.act('类型筛选（进请求参数）', () => t.call('onType', t.ev({}, { value: 1 })), { ok: async ({ reqs }) => reqs.some((r) => /metadataKey/.test(`${r.url}${r.data}`)) });
  await t.call('onType', t.ev({}, { value: 0 })); await t.idle();
  await t.nav('标签筛选进标签页', () => t.call('onTags'), /tag-picker/);
  await t.bottom();
  await t.call('onBatch');
  if (d.list[0]) await t.call('onCheck', t.ev({}, { item: d.list[0] }));
  t.check('批量态勾选', (await t.data()).checkedCount === (d.list[0] ? 1 : 0), '');
  // G1：批量态图标底栏 items → onBatchItem 分发
  await t.act('批量回收确认框（取消）', () => t.call('onBatchItem', t.ev({}, { key: 'recycle' })), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'modal') && !reqs.some((r) => r.blocked) });
  await t.call('onCancelBatch');
  const sid = await shopId(t);
  await t.open(`/subpages/content/material-list?shopId=${sid}`, { label: '门店入口', allowEmpty: true });
  t.check('门店入口按 shopId 过滤', (t.lastReqs || []).some((r) => /metadataKey=shopId|"metadataKey":"shopId"/.test(`${r.url}${r.data}`)), '');
  t.note('V5', '回收、批量编辑标签');
  t.level('V4');
} });

S.push({ id: 'material-detail-blocks', keys: ['subpages/source/source-detail-two/index'], title: '素材详情（内容块）', async fn(t) {
  const id = await blockMat(t);
  if (!id) { t.note('内容块素材', '无'); return; }
  await t.open(`/subpages/content/material-detail?id=${id}`);
  const d = await t.data();
  t.check('blocks 视图有块', d.view === 'blocks' && d.blocks.length > 0, `view=${d.view} 块 ${d.blocks.length}`);
  if (d.blocks.length > 1) {
    await t.act('锚点点击', () => t.call('onAnchor', t.ev({ i: 1 })));
    t.check('高亮第 2 块', (await t.data()).active === 1, '');
  }
  const share = await t.call('onShareAppMessage');
  t.check('转发卡片路径带 id', share && String(share.path).includes(id), share && share.path);
  t.note('滚动高亮', 'IntersectionObserver 随滚动（模拟器手动核）');
  t.level('V4');
} });

S.push({ id: 'material-detail-moments', keys: ['subpages/source/source-detail-yxdt/index'], title: '素材详情（附件型）', async fn(t) {
  const id = await attachMat(t);
  await t.open(`/subpages/content/material-detail?id=${id}`);
  const d = await t.data();
  t.check('有内容与时间', d.view === 'moments' && !!d.time && (d.texts.length + d.images.length + d.links.length + d.videos.length + d.minis.length) > 0, `文 ${d.texts.length} 图 ${d.images.length} 链 ${d.links.length} 视 ${d.videos.length}`);
  if (d.images[0]) await t.act('图片预览', () => t.call('onImage', t.ev({ url: d.images[0] })));
  if (d.links[0]) await t.act('网页卡点击复制链接', () => t.call('onLink', t.ev({ i: 0 })));
  if (!d.images[0] && !d.links[0]) t.note('图片 / 网页卡', '该素材无图片与网页卡');
  t.level('V4');
} });

S.push({ id: 'material-form-block', keys: ['subpages/source/source-create/index'], title: '素材表单（内容块）', async fn(t) {
  const id = await blockMat(t);
  await t.open(`/subpages/content/material-form?id=${id}&form=block`);
  const d = await t.data();
  t.check('编辑回显内容块与块名', !d.loading && !d.error && d.blockList.length > 0 && !!d.title, `块 ${d.blockList.length}；块名 ${d.blockList.filter((b) => b.title).length}`);
  await t.call('openIcon');
  t.check('图标浮层', (await t.data()).iconShow, '');
  await t.call('closeIcon');
  await t.act('块名弹窗（取消）', () => t.call('onBlockTitle', t.ev({ i: 0 })), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal' && /内容块名称/.test(u.title)) });
  await t.call('onAddBlock');
  const d2 = await t.data();
  t.check('增块', d2.blockList.length === d.blockList.length + 1, `${d.blockList.length}→${d2.blockList.length}`);
  await t.act('删块确认（取消不删）', () => t.call('onDelBlock', t.ev({ i: d2.blockList.length - 1 })), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal') });
  t.check('取消后块数不变', (await t.data()).blockList.length === d2.blockList.length, '');
  t.note('V5', '新建 / 编辑保存');
  t.level('V4');
} });

S.push({ id: 'space-list', keys: ['subpages/source/content-depot-list/index'], title: '内容库列表', async fn(t) {
  await t.open('/subpages/content/space-list');
  const d = await t.data();
  t.check('卡片字段（类型角标、分组、浏览数）', d.list.length > 0 && d.list.every((x) => x._type !== undefined && x._views !== undefined), `${d.list.length}/${d.total}`);
  if (d.groups[0]) await t.act('分组筛选', () => t.call('onGroup', t.ev({}, { value: d.groups[0].id })), { ok: async ({ reqs }) => reqs.some((r) => /catalogId/.test(`${r.url}${r.data}`)) });
  await t.call('onGroup', t.ev({}, { value: '' })); await t.idle();
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '库' })), { ok: async ({ reqs }) => reqs.some((r) => /titleLike/.test(`${r.url}${r.data}`)) });
  await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
  await t.act('类型筛选', () => t.call('onType', t.ev({}, { value: 1 })), { ok: async ({ reqs }) => reqs.some((r) => /type=\w/.test(`${r.url}`) || /"type":"\w/.test(String(r.data))) });
  await t.call('onType', t.ev({}, { value: 0 })); await t.idle();
  await t.nav('标签筛选进标签页', () => t.call('onTags'), /tag-picker/);
  await t.open(`/subpages/content/space-list?type=IMAGE_SPACE&title=${encodeURIComponent('图片库')}`, { label: '类型行进入', allowEmpty: true });
  const ty = await t.data();
  t.note('类型行带标题', `typeIndex=${ty.typeIndex}`);
  await t.bottom();
  t.note('V5', '删除、批量标签、批量回收');
  t.level('V4');
} });

S.push({ id: 'space-detail', keys: ['subpages/source/source-detailXin/index'], title: '内容库详情', async fn(t) {
  const id = await spaceId(t);
  await t.open(`/subpages/content/space-detail?id=${id}`);
  const d = await t.data();
  t.check('三页签数据', !d.error && !!d.space, `素材 ${d.contents.length}；成员 ${d.employees.length}；动态 ${d.trends.length}`);
  for (let i = 1; i < 3; i += 1) { await t.call('onTab', t.ev({}, { index: i })); await sleep(500); await t.v3(`页签 ${i}`, { allowEmpty: true }); }
  await t.call('onTab', t.ev({}, { index: 1 }));
  if (d.groups[0]) {
    await t.act('分组过滤', () => t.call('onGroup', t.ev({}, { value: d.groups[0].id })));
    t.note('分组过滤', `${(await t.data()).shown.length}/${d.contents.length}`);
    await t.call('onGroup', t.ev({}, { value: '' }));
  }
  await t.call('onTab', t.ev({}, { index: 0 }));
  await t.call('onQrcode');
  t.check('二维码弹层', (await t.data()).qrShow, `qrPath=${(await t.data()).qrPath.split('?')[0]}`);
  await t.call('closeQr');
  await t.nav('动态查看全部', () => t.call('toTrends'), /trends-list/);
  await t.nav('门店成员', () => t.call('onStaffList'), /staff-list/);
  t.note('真机核', '企微选人加成员');
  t.note('V5', '加素材、改分组、改标签、加 / 减成员、编辑 / 删除');
  t.level('V4');
} });

S.push({ id: 'material-form-attach', keys: ['subpages/source/source-qw2-create/index'], title: '素材表单（附件型）', async fn(t) {
  const id = await attachMat(t);
  await t.open(`/subpages/content/material-form?id=${id}&form=attach`);
  const d = await t.data();
  t.check('编辑回显（门店 / 分组 / 附件 / 标签）', !d.loading && !d.error && d.attachInit.length > 0, `附件 ${d.attachInit.length}；门店 ${d.shopName ? '有' : '无'}；分组 ${d.groupName ? '有' : '无'}；标签 ${d.tags.length}；指定企业字段 special=${d.special}`);
  await t.open('/subpages/content/material-form?form=attach&typeId=AI_TSC', { label: 'AI_TSC 新建' });
  t.check('AI_TSC 隐藏门店 / 分组两行', (await t.data()).hideShopGroup, '');
  await t.call('onTab', t.ev({}, { index: 1 }));
  await t.nav('选门店', () => t.call('onShop'), /shop\/picker/);
  await t.nav('选标签', () => t.call('onTags'), /tag-picker/);
  t.note('添加四类附件', '附件组件 attachment 选择器在 r1 attachment-edit 已核；视频上传 V5');
  t.note('V5', '新建 / 编辑保存、视频附件上传');
  t.level('V4');
} });

S.push({ id: 'material-form-product', keys: ['subpages/source/source-product-update/index'], title: '素材表单（选品）', async fn(t) {
  const id = await productMat(t);
  if (!id) { t.note('商品素材', '无'); return; }
  await t.open(`/subpages/content/material-form?id=${id}&form=product`);
  const d = await t.data();
  t.check('回显商品名', !d.error && !!d.goodsTitle, `商品名 ${d.goodsTitle ? '有' : '无'}`);
  await t.nav('换绑 → 选品页', () => t.call('onGoods'), /product-picker/, { check: async () => { await sleep(1500); const x = await t.data(); return `已绑定标记 ${Object.keys(x.added).length}`; } });
  t.note('V5', '保存与预览');
  t.level('V4');
} });

S.push({ id: 'picker-material', keys: ['subpages/source/source-select-list/index'], title: '素材选择（内容库加素材）', async fn(t) {
  const id = await spaceId(t);
  await t.open(`/subpages/content/space-detail?id=${id}`, { label: '内容库详情', shot: false });
  const s = await t.data();
  await t.nav('加素材 → 选择页', () => t.call('onAddMaterial'), /content\/picker/, { back: false, wait: 4000 });
  const d = await t.data();
  t.check('预选回显', d.count === s.contents.length, `count=${d.count} / 内容库素材 ${s.contents.length}`);
  await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '文' })), { ok: async ({ reqs }) => reqs.some((r) => /titleLike/.test(`${r.url}${r.data}`)) });
  await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
  await t.bottom();
  const d2 = await t.data();
  const pre = Object.keys(d2.checked).find((k) => d2.checked[k]);
  if (pre) {
    await t.call('onTap', t.ev({ id: pre }));
    await t.act('确定 → 移除确认（取消）', () => t.call('onConfirm'), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal' && /移除 \d+ 个素材/.test(u.title)) });
  }
  await back(t);
  t.note('V5', '完成后内容库素材数变化');
  t.level('V4');
} });

S.push({ id: 'material-detail-video', keys: ['subpages/source/source-wxVideo/index'], title: '视频号素材', async fn(t) {
  const id = await videoMat(t);
  if (!id) { t.note('视频号素材', '本企业无'); return; }
  await t.open(`/subpages/content/material-detail?id=${id}&view=video`);
  const d = await t.data();
  t.check('两项有值', d.view === 'video' && !!d.item && !!(d.item.title), `title ${d.item && d.item.title ? '有' : '无'}`);
} });

/* ---------- 原生优惠券 ---------- */
S.push({ id: 'native-coupon-list', keys: ['native/page/workspace/couponActivity/couponList/couponList'], title: '优惠券列表', async fn(t) {
  const d = await couponList(t, '优惠券');
  const sid = await shopId(t);
  await t.open(`/pages/subpackage/coupons/coupon-list/index?shopId=${sid}`, { label: '门店入口', allowEmpty: true });
  t.check('带 shopId 只看本店券', (t.lastReqs || []).some((r) => String(`${r.url}${r.data}`).includes(sid)), '');
  // 商品表单选择回传：choose 模式
  await base(t);
  await t.navInit('/pages/subpackage/coupons/coupon-list/index?pageType=choose', { selected: [] });
  await t.idle();
  await t.v3('选择卡券');
  const c = await t.data();
  if (c.list[0]) {
    await t.call('onCheck', t.ev({}, { id: c.list[0].id }));
    await t.act('确定回传', () => t.call('onConfirm'));
    const b = await t.takeBack();
    t.check('picked 回传券', b.picked && b.picked.list && b.picked.list.length === 1, '');
  }
  await t.open('/pages/subpackage/coupons/coupon-list/index', { label: '列表', shot: false });
  await t.nav('新建入口', () => t.call('onAdd'), /coupon-edit/);
  t.note('新建返回刷新', 'needRefresh 置位后 onShow 重拉（新建 V5）');
  void d;
  t.level('V4');
} });

S.push({ id: 'native-coupon-edit', keys: ['native/page/workspace/couponActivity/createCoupon/createCoupon'], title: '新建优惠券', async fn(t) {
  await t.open('/pages/subpackage/coupons/coupon-edit/index');
  const d = await t.data();
  t.check('默认值', d.f.type === 'CASH' && d.f.threshold === 'FULL' && d.tiers.length === 1 && d.business.length === 1, JSON.stringify({ type: d.f.type, th: d.f.threshold, tiers: d.tiers.length }));
  const v = async () => t.call('validate');
  const set = (k, val) => t.call('onInput', t.ev({ key: k }, { value: val }));
  let m = await v();
  t.check('校验：发放总量', m === '发放总量需大于0', m);
  await set('quantity', '10');
  m = await v(); t.check('校验：名称', m === '请输入优惠券名称', m);
  await set('name', '核验券');
  await t.call('onTier', t.ev({ i: 0, k: 'value' }, { value: '200' }));
  m = await v(); t.check('校验：优惠金额 < 满减', m === '优惠金额要小于满减额度', m);
  await t.call('onTier', t.ev({ i: 0, k: 'value' }, { value: '10' }));
  m = await v(); t.check('校验：有效时间', m === '请选择有效时间', m);
  await t.call('onRadio', t.ev({ key: 'type' }, { value: 'DISCOUNT' }));
  m = await v(); t.check('校验：折扣最高优惠', m === '请输入最高优惠金额!', m);
  await t.call('onRadio', t.ev({ key: 'type' }, { value: 'CASH' }));
  await t.call('onTierAdd');
  t.check('多档 +1', (await t.data()).tiers.length === 2, '');
  await t.call('onTierDel', t.ev({ i: 1 }));
  const sid = await pickId(t, 'r5:dineShop', async () => (await shopId(t)));
  await t.open(`/pages/subpackage/coupons/coupon-edit/index?shopId=${sid}`, { label: '带 shopId' });
  const s = await t.data();
  t.check('带 shopId 隐藏门店', s.fixedShop && s.shops.length === 1, `业务 ${s.business.map((b) => b.name).join('/')}`);
  t.note('选门店后点餐 / 外卖', '依门店 dineConfig / takeoutConfig 开关；本门店业务见上');
  await t.open('/pages/subpackage/coupons/coupon-edit/index', { label: '新建', shot: false });
  await t.nav('选门店 → 门店选择页', () => t.call('onShops'), /shop\/picker/);
  t.note('V5', '新建单档 / 多档、修改库存与描述');
  t.level('V4');
} });

E.main('r5', S);
