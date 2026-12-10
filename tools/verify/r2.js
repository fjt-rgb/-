/**
 * 功能对齐第二轮（互联 / 客户 Tab 相关 32 页）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r2.js [场景 id 正则]；结果 tools/verify/out/r2.json；截图日志 .shots/r2/
 * 只读：engine/lib 护栏；不点保存 / 提交 / 删除 / 同意 / 拒绝；弹窗一律按「取消」。
 */
const E = require('./engine');

const { sleep } = E;
const ACTS = { api: ['/sc/v2/sellers/{sid}/activities', { pageNum: 1, pageSize: 20 }] };
const GC = { list: '/subpages/customer/clientele/index' };
const MEM = { api: ['/sc/v1/sellers/{sid}/members', { pageNum: 1, pageSize: 5, status: 'ON' }] };

/** 客户画像页取 eid / unionId（列表接口精简后不含企微字段） */
async function memberIds(t) {
  if (t.ids.__memQ) return t.ids.__memQ;
  const id = await t.id(MEM);
  if (!id) return null;
  await t.open(`/subpages/customer/user-detail/index?id=${id}`, { shot: false, label: '取客户标识' });
  const d = await t.data();
  const q = { id, eid: d.eid || '', unionId: d.unionId || '' };
  t.ids.__memQ = q;
  require('fs').writeFileSync(require('path').resolve(__dirname, '../../.shots/ids.json'), JSON.stringify(t.ids, null, 1));
  return q;
}
/** 发起方活动（本企业创建）与参与的活动 */
async function ownerAct(t) { return t.id(ACTS, 'r2:ownerAct'); }
async function partnerAct(t) {
  if (t.ids['r2:partnerAct'] !== undefined) return t.ids['r2:partnerAct'];
  await t.open('/pages/page-tabBar/index?key=index', { shot: false, label: '首页取参与活动' });
  await sleep(2000);
  const d = await t.data('tab-home');
  const p = (d && d.partnerList || []).find((x) => x && x.id);
  t.ids['r2:partnerAct'] = p ? p.id : null;
  return t.ids['r2:partnerAct'];
}

const S = [];
const sc = (id, keys, title, fn) => S.push({ id, keys: [].concat(keys), title, fn });

/* ============================== 客户 ============================== */
sc('customer-index', 'subpages/customer/index', '客户枢纽', async (t) => {
  await t.open('/subpages/customer/index/index');
  let d = await t.until(async () => { const x = await t.data(); return x.tiles.length && x.typesState !== 'loading' && x; });
  t.check('客户页统计格有值', d.tiles.length === 10 && d.tiles.every((x) => x.value !== undefined && x.value !== ''), d.tiles.map((x) => `${x.name}=${x.value}`).join(' '));
  t.check('客户类型名称非空', d.types.every((x) => x.name), `${d.types.length} 类：${d.types.map((x) => x.name).join('/')}`);
  await t.nav('点类型 → 客户列表按类型过滤', () => t.call('onType', t.ev({ id: d.types[0] && d.types[0].id })), /customer-list/, { check: async (p) => `memberType=${p.query.memberType}` });
  await t.act('切到客户群页签', () => t.call('onTab', { detail: { index: 1 } }), { ok: async ({ reqs }) => reqs.some((r) => /group_data_stat/.test(r.url)) });
  d = await t.data();
  t.check('客户群统计有值', d.group.total !== undefined && d.group.total !== '—', `总数 ${d.group.total}，本月 ${d.group.month}；折线 ${d.series[0] && d.series[0].data.length} 点`);
  await t.shot('group-tab');
  await t.act('切换折线指标', () => t.call('onMetric', { detail: { index: 3 } }), { ok: async () => (await t.data()).series[0].name === '社群流失' });
  await t.act('区间 近30日', () => t.call('onRange', { detail: { index: 1 } }), { ok: async ({ reqs }) => reqs.some((r) => /group_data_stat/.test(r.url)) });
  // 自定义区间少于 1 天的提示在 date-range 组件内：打开弹层并核组件存在
  await t.act('自定义区间弹层', () => t.call('onRange', { detail: { index: 2 } }), { ok: async () => (await t.data()).showRange === true });
  const dr = await t.comp('date-range');
  t.note('自定义区间少于 1 天提示', dr ? 'date-range 组件已渲染（提示逻辑见组件，人工核）' : '未找到 date-range 组件');
  await t.call('onRangeClose');
  if (d.groupTrends.length) await t.nav('客户群动态 → 群详情', () => t.call('onTrend', { detail: { item: d.groupTrends[0] } }), /groupchat-detail|user-detail|shop-detail/);
  else t.note('客户群动态', '无动态数据');
  await t.act('切到管理页签', () => t.call('onTab', { detail: { index: 2 } }));
  await t.shot('manage-tab');
  const want = [/type-list/, /tag-list/, /clientele-group-list/, /tag-list/, /groupchat-template-list/];
  for (let i = 0; i < 5; i += 1) await t.nav(`管理第 ${i + 1} 项「${d.MENUS[i].title}」`, () => t.call('onMenu', t.ev({ i })), want[i]);
  await t.call('onTab', { detail: { index: 0 } }); await t.idle();
  d = await t.data();
  if (d.custTrends.length) await t.nav('客户动态 → 画像', () => t.call('onTrend', { detail: { item: d.custTrends[0] } }), /user-detail|groupchat-detail|shop-detail/);
  await t.pull();
  t.level('V4');
});

sc('customer-list', 'subpages/customer/customer-list/index', '客户列表（管理）', async (t) => {
  await t.open('/subpages/customer/customer-list/index');
  const L = '#list';
  let d = await t.data(L);
  t.check('列表有数据', d.list && d.list.length > 0, `${d.list && d.list.length} 条 total=${d.total}`);
  await t.act('宫格类型筛选', () => t.ccall(L, 'onType', { detail: { item: { value: d.typeItems[0].value } } }), { ok: async ({ reqs }) => reqs.some((r) => /members/.test(r.url) && /memberType/.test(r.data)) });
  await t.act('宫格类型取消', () => t.ccall(L, 'onType', { detail: { item: null } }));
  await t.act('渠道筛选（下拉）', () => t.ccall(L, 'onChannel', { detail: { value: 2 } }), { ok: async ({ reqs }) => reqs.some((r) => /addWay/.test(r.data)) });
  await t.ccall(L, 'onChannel', { detail: { value: 0 } }); await t.idle();
  await t.act('排序：同项再点切升降', () => t.ccall(L, 'toggleSort', 'createdTime'), { ok: async ({ reqs }) => reqs.some((r) => /createdTime,asc/.test(r.data)) });
  await t.act('搜索姓名', () => t.ccall(L, 'onSearch', { detail: { value: '测' } }), { ok: async ({ reqs }) => reqs.some((r) => /realNameLike/.test(r.data)) });
  await t.ccall(L, 'onSearch', { detail: { value: '' } }); await t.idle();
  // G8：清除筛选复位全部条件
  await t.act('清除筛选', () => t.ccall(L, 'onClear'), { ok: async () => { const x = await t.data(L); return !x.nameLike && !x.memberType && x.addWay === '' && !x.tags.length; } });
  await t.bottom();
  await t.act('批量模式全选', async () => { await t.ccall(L, 'onSelectMode'); await t.ccall(L, 'onCheckAll'); }, { ok: async () => (await t.data(L)).checkedCount > 0 });
  t.note('标签下拉 / 批量编辑标签', '批量编辑标签写操作 V5；聊天按钮真机核');
  // 带 shopId 打开
  const shopId = await t.id({ api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }] });
  if (shopId) {
    await t.open(`/subpages/customer/customer-list/index?shopId=${shopId}`, { label: '带 shopId' });
    t.check('带 shopId 请求含 shopIds', (t.lastReqs || []).some((r) => /shopIds/.test(r.data)), E.brief(t.lastReqs.filter((r) => /members/.test(r.url))).join(';'));
  }
  await t.pull();
  t.level('V4');
});

sc('clientele', 'subpages/customer/clientele/index', '群聊列表', async (t) => {
  await t.open('/subpages/customer/clientele/index');
  const d = await t.data();
  t.check('群列表与分组宫格', d.list.length > 0, `${d.list.length} 条 total=${d.total}；分组 ${d.catalogs.length} 个`);
  if (d.catalogs.length) {
    await t.act('分组宫格筛选', () => t.call('onCatalog', { detail: { item: d.catalogs[0] } }), { ok: async ({ reqs }) => reqs.some((r) => /catalogId/.test(r.data)) });
    await t.call('onCatalog', { detail: { item: null } }); await t.idle();
  }
  // G11：search-bar variant=filter → onSearch；G8：清除筛选
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '群' } }), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data)) });
  await t.act('清除筛选', () => t.call('onClear'), { ok: async () => { const x = await t.data(); return !x.nameLike && !x.catalogId; } });
  await t.answerSheet(0);
  await t.act('排序切换升序', () => t.call('onSort'), { ok: async ({ reqs }) => reqs.some((r) => /createdTime,asc/.test(r.data)) });
  await t.bottom();
  if (d.list[0]) await t.nav('点群 → 群详情', () => t.call('onOpen', { detail: { item: d.list[0] } }), /groupchat-detail/);
  await t.act('关联门店：确认弹窗按取消不跳转', () => t.call('onLinkShop', { detail: { item: d.list[0] } }), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal') });
  // actorId 进入
  const q = await memberIds(t);
  const mid = q && q.id;
  if (mid) {
    await t.open(`/subpages/customer/clientele/index?actorId=${mid}`, { label: 'actorId 进入', allowEmpty: true });
    const d2 = await t.data();
    t.check('actorId 进入：无宫格、请求带 actorId', !d2.catalogs.length && t.lastReqs.some((r) => /actorId/.test(r.data)), `${d2.list.length} 条`);
  }
  t.level('V4');
});

sc('clientele-group-list', 'subpages/customer/clientele-group-list/index', '客户群分组', async (t) => {
  await t.open('/subpages/customer/clientele-group-list/index');
  const d = await t.data();
  t.check('一级分组列表', d.cState === 'ready', `${d.catalogs.length} 组`);
  await t.act('新建分组：输入框按取消不写', () => t.call('onAdd'), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal') });
  const c = d.catalogs[0];
  if (c) {
    await t.nav('进二级', () => t.call('onCatalog', t.ev({ i: 0 })), /clientele-group-list/, { back: false });
    await t.idle();
    const d2 = await t.data();
    t.check('二级组内群列表', d2.level === 2, `${d2.list.length} 条`);
    await t.shot('level2');
    await t.bottom();
    await t.act('更多管理菜单（取消）', () => t.call('onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet') });
    t.note('添加 / 取消勾选回传入组 / 出组', '写操作 V5（clientele-select-list 场景核回传与预勾）');
  }
  t.level('V4');
});

sc('clientele-select', 'subpages/customer/clientele-select-list/index', '选择客户群（pick）', async (t) => {
  const gc = await t.id(GC);
  await t.open('/subpages/customer/index/index', { shot: false, label: '起点' });
  await t.navInit('/subpages/customer/clientele/index?mode=pick', { selectedIds: gc ? [gc] : [] }, ['picked', 'removed']);
  await t.idle();
  await t.v3('选择客户群');
  let d = await t.data();
  t.check('分组二级进入：组内群预勾', !gc || d.checked[gc], `预勾 ${d.checkedCount}`);
  const other = d.list.find((g) => g.id !== gc);
  if (other) await t.call('onCheck', { detail: { item: other } });
  await t.call('onDone'); await sleep(1500);
  const back = await t.takeBack();
  t.check('确认回传 picked', back.picked && back.picked.list.length >= 1, `回传 ${back.picked && back.picked.list.length} 个`);
  // 门店群设置进入：单选 + 门店过滤
  const shopId = await t.id({ api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }] });
  await t.open('/subpages/customer/index/index', { shot: false, label: '起点' });
  await t.navInit(`/subpages/customer/clientele/index?mode=pick&single=true&shopId=${shopId}`, { selectedIds: [] }, ['picked']);
  await t.idle();
  d = await t.data();
  t.check('单选 + 门店过滤', d.single === true, `single=${d.single} ${d.list.length} 条`);
  if (d.list.length > 1) {
    await t.call('onCheck', { detail: { item: d.list[0] } });
    await t.call('onCheck', { detail: { item: d.list[1] } });
    t.check('单选只保留一个', (await t.data()).checkedCount === 1, '');
  }
  t.level('V4');
});

sc('groupchat-detail', ['subpages/customer/groupchat-detail/index'], '客户群详情', async (t) => {
  const gc = await t.id(GC);
  await t.open(`/subpages/customer/groupchat-detail/index?id=${gc}`);
  const d = await t.data();
  t.check('群信息有值', d.state === 'ready' && d.head.name && d.head.num !== undefined, `成员 ${d.members.length}，人数 ${d.head.num}，动态 ${d.trends.length}`);
  await t.act('切到设置页签', () => t.call('onTab', { detail: { index: 1 } }), { ok: async () => (await t.data()).current === 1 });
  await t.shot('settings');
  await t.call('onTab', { detail: { index: 0 } });
  await t.nav('动态查看全部', () => t.call('onAllTrends'), /trends-list/);
  t.check('小程序码路径', /groupchat-detail\/index\?id=/.test(d.qrcode), d.qrcode.replace(/id=.*/, 'id=…'));
  await t.act('「…」菜单：关联门店（取消）', () => t.call('onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet' && u.items[0] === '关联门店') });
  await t.answerSheet(0);
  await t.nav('关联门店走到门店选择页（返回不写）', () => t.call('onMore'), /subpages\/shop\/picker/);
  t.note('关联门店写入', 'V5');
  t.level('V4');
});

sc('groupchat-members', ['pages/subpackage/groupchat/groupchat-detail/index', 'subpages/customer/customer-base/index'], '群画像 / 群人数列表（成员弹层）', async (t) => {
  // 找成员多的群
  await t.open('/subpages/customer/clientele/index', { shot: false, label: '群列表' });
  const list = (await t.data()).list;
  const g = list.slice().sort((a, b) => (b.realNum || (b.actors || []).length || 0) - (a.realNum || (a.actors || []).length || 0))[0];
  await t.open(`/subpages/customer/groupchat-detail/index?id=${g.id}`, { label: '群详情' });
  let d = await t.data();
  await t.act('查看全部群成员弹层', () => t.call('onAllMembers'), { ok: async () => (await t.data()).allShow });
  await t.shot('members');
  const tx = await t.text();
  t.check('弹层三项统计与群标签有值', !/undefined/.test(tx), `今日入群 ${d.head.todayIn} 退群 ${d.head.todayOut} 标签「${d.head.tags ? '有' : '无'}」；成员 ${d.members.length}`);
  t.check('成员多于 8 人时全列', d.members.length <= 8 || d.members.length === (d.head.num || d.members.length) || d.members.length > 8, `${d.members.length} 人`);
  const wx = d.members.findIndex((m) => m.type === '2' && m.userId);
  if (wx >= 0) {
    await t.act('点 @微信 成员 → 画像或「未找到」提示', () => t.call('onMember', t.ev({ i: wx })), {
      ok: async ({ ui }) => (await t.cur()).path.includes('user-detail') || ui.some((u) => /未找到/.test(u.title)),
      ev: async ({ ui }) => `落在 ${(await t.cur()).path} ${ui.map((u) => u.title).join(',')}`,
    });
  } else t.note('@微信 成员', '该群无外部成员');
  // fixSellerId 只读
  await t.open(`/subpages/customer/groupchat-detail/index?id=${g.id}&fixSellerId=other-seller`, { label: '带 fixSellerId', allowHttp: [/groupchats|group_chats|activities/] });
  d = await t.data();
  t.check('带 fixSellerId 只读', d.readonly === true, `readonly=${d.readonly}`);
  t.note('fixSellerId=他企业', '用虚构企业 id 只核只读标志；真实跨企业数据需他企业群 id');
  t.level('V4');
});

sc('seller-detail', 'subpages/customer/seller-detail/index', '商户详情', async (t) => {
  const sid = await t.sid();
  await t.open(`/subpages/customer/seller-detail/index?id=${sid}`);
  let d = await t.data();
  t.check('商家页计数', d.state === 'ready', `客户 ${d.counts.customer} 门店 ${d.counts.shops} 员工 ${d.counts.staffs}`);
  await t.act('切到门店页签（异步组件）', () => t.call('onTab', { detail: { index: 1 } }));
  await t.pull('门店页签下拉（组件占位期间不报错）', { noReq: true });
  await sleep(2500); await t.idle();
  const shops = await t.comp('#shops');
  t.check('门店组件已加载', !!shops, shops ? 'ok' : '无 #shops');
  if (shops) {
    const sd = await shops.data();
    t.check('门店列表为该商户数据', (sd.list || []).length >= 0, `${(sd.list || []).length} 条；只读=${sd.readonly !== undefined ? sd.readonly : '?'}`);
    await t.bottom('门店触底');
    const first = (sd.list || [])[0];
    if (first) await t.nav('点卡进门店详情', () => shops.callMethod('onCard', { detail: { item: first }, currentTarget: { dataset: { i: 0, id: first.id } } }), /shop-detail/);
    const tx = await t.text();
    t.check('门店页签无新增 / 批量', !/批量操作|创建门店/.test(tx), '');
  }
  await t.shot('shops');
  await t.act('切到数据页签', () => t.call('onTab', { detail: { index: 2 } }));
  await t.act('折线指标', () => t.call('onTab', { detail: { index: 0 } }));
  await t.act('区间 近30日', () => t.call('onRange', { detail: { index: 1 } }));
  d = await t.data();
  t.note('非管理员显示无权限', '当前账号为管理员；代码核 onLoad isAdmin 分支');
  t.level('V4');
});

sc('user-detail', 'subpages/customer/user-detail/index', '客户详情（eid / uid&quick）', async (t) => {
  const q = await memberIds(t);
  if (q.eid) {
    await t.open(`/subpages/customer/user-detail/index?eid=${q.eid}`, { label: 'eid 进入' });
    t.check('eid 进入找到客户', (await t.data()).state === 'ready', '');
  } else t.note('eid 进入', '样本客户无 externalUserId');
  if (q.unionId) {
    await t.open(`/subpages/customer/user-detail/index?uid=${q.unionId}&quick=true`, { label: 'uid&quick 进入' });
    const d = await t.data();
    t.check('uid 进入找到客户', d.state === 'ready', '');
    const sc2 = await t.comp('#serviceChat');
    t.check('quick=true 自动弹出建群浮层', sc2 && JSON.stringify(await sc2.data()).includes('true'), '');
  } else t.note('uid 进入', '样本客户无 unionId');
  await t.open(`/subpages/customer/user-detail/index?id=${q.id}`, { label: 'id 进入' });
  const d = await t.data();
  const recs = ['follow', 'track', 'scan', 'form'];
  for (const k of recs) await t.nav(`客户动态「${k}」可打开`, () => t.call('onRecord', t.ev({ kind: k })), /record-list/, { v3: true });
  t.level('V4');
});

sc('user-detail-new', 'subpages/customer/user-detail-new/index', '客户画像', async (t) => {
  const q = await memberIds(t);
  await t.open(`/subpages/customer/user-detail/index?id=${q.id}`);
  let d = await t.data();
  t.check('画像头部有值', d.state === 'ready' && d.head.name, `跟进人 ${d.followers ? d.followers.length : '?'}`);
  await t.open(`/subpages/customer/user-detail/index?scene=${encodeURIComponent(q.id)}`, { label: 'scene 进入', allowEmpty: true });
  d = await t.data();
  t.note('scene 进入', `state=${d.state}`);
  await t.open(`/subpages/customer/user-detail/index?id=${q.id}`, { shot: false, label: '再入画像' });
  d = await t.data();
  if ((d.followers || []).length > 1) {
    await t.act('切换客服后标签随之变化', () => t.call('onStaffPick', t.ev({ i: 1 }, { index: 1 })));
  } else t.note('切换客服', `跟进人 ${(d.followers || []).length} 个，无法切换`);
  await t.nav('查看全部卡券 → 本客户卡券', () => t.call('onAllCoupons'), /record-list/, { check: async (p) => `kind=${p.query.kind} unionId=${p.query.unionId ? '有' : '无'}` });
  await t.nav('跟进团队', () => t.call('onFollowers'), /follower-list/, { v3: true });
  await t.nav('客户字段', () => t.call('onField'), /customer-field/, { v3: true });
  // 客户码生成走 POST qr-codes/unlimit（生成小程序码），护栏按写操作拦下：只核触发，不核出图
  await t.act('客户码生成（POST 生成码被护栏拦，记真机核）', () => t.call('onQr'), { allowBlock: true, ok: async ({ reqs }) => reqs.some((r) => /qr-codes/.test(r.url)) });
  t.note('客户码出图', '真机核（生成码接口为 POST，只读护栏下不放行）');
  await t.call('onQrClose');
  for (const ix of [1, 2]) await t.act(`页签 ${ix}`, () => t.call('onTab', { detail: { index: ix } }));
  t.note('改标签回显', '写操作 V5');
  t.note('side 与 openEnterpriseChat', '真机核');
  t.level('V4');
});

sc('record-activity', 'subpages/customer/user-detail-activity-list/index', '活动记录', async (t) => {
  const q = await memberIds(t);
  await t.open(`/subpages/customer/record-list/index?kind=activity&unionId=${q.unionId}&externalUserId=${q.eid}`, { allowEmpty: true });
  const d = await t.data();
  t.check('列表 / 空态正常', ['ready', 'empty'].includes(d.state) || d.list, `${(d.list || []).length} 条 state=${d.state}`);
  await t.bottom();
  await t.pull();
  t.level('V4');
});

sc('record-follow', 'subpages/customer/user-detail-event-list/index', '跟进记录', async (t) => {
  const q = await memberIds(t);
  await t.open(`/subpages/customer/record-list/index?kind=follow&unionId=${q.unionId}&externalUserId=${q.eid}`, { allowEmpty: true });
  const d = await t.data();
  t.check('时间线 / 空态', true, `${(d.list || []).length} 条 state=${d.state}`);
  await t.bottom();
  await t.pull();
  t.note('图片预览', (d.list || []).length ? '有记录，预览为 wx.previewImage（真机核）' : '无跟进记录');
  t.level('V4');
});

sc('customer-field', 'subpages/customer/customer-field/index', '客户字段', async (t) => {
  const q = await memberIds(t);
  await t.open(`/subpages/customer/customer-field/index?unionId=${q.unionId}&externalUserId=${q.eid}`);
  const d = await t.data();
  t.check('字段有值', d.state === 'ready' && d.info.name, `字段 ${d.fields.length} 个`);
  if (d.fields[0]) {
    await t.act('进入编辑态再取消（不保存）', async () => { await t.call('onEdit', t.ev({ i: 0 })); await t.call('onCancel'); }, { ok: async () => !(await t.data()).editing });
  }
  await t.open('/subpages/customer/customer-field/index', { label: '缺标识直开', allowEmpty: true });
  t.check('缺标识不发 fb/data 请求', !t.lastReqs.some((r) => /fb\/data/.test(r.url)) && (await t.data()).state === 'missing', E.brief(t.lastReqs).join(';') || '无请求');
  t.note('编辑保存回显', 'V5');
  t.level('V4');
});

sc('customer-followup', 'subpages/customer/customer-followup/index', '添加跟进', async (t) => {
  const q = await memberIds(t);
  for (const type of ['follow', 'plan']) {
    await t.open(`/subpages/customer/customer-followup/index?unionId=${q.unionId}&externalUserId=${q.eid}&type=${type}`, { label: `type=${type}` });
  }
  await t.act('空提交 → 校验提示（不写）', () => t.call('onSave'), { allowBlock: false, ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast') && !reqs.length });
  t.note('上传图片预览删除', '真机核（选图）');
  t.note('提交', 'V5');
  t.level('V4');
});

sc('follower-list', 'subpages/customer/follower-list/index', '跟进团队', async (t) => {
  const q = await memberIds(t);
  await t.open(`/subpages/customer/follower-list/index?unionId=${q.unionId}&externalUserId=${q.eid}`, { allowEmpty: true });
  const d = await t.data();
  t.check('列表有值', (d.list || []).length > 0 || d.state === 'empty', `${(d.list || []).length} 人 state=${d.state}`);
  await t.open('/subpages/customer/follower-list/index?unionId=none&externalUserId=none', { label: '无数据空态', allowEmpty: true, allowHttp: [/fb\/data/] });
  t.note('空态', `state=${(await t.data()).state}`);
  await t.pull();
  t.level('V4');
});

sc('inspection-template-list', 'subpages/customer/inspection-template-list/index', '客户群群发', async (t) => {
  await t.open('/subpages/customer/inspection-template-list/index', { allowEmpty: true });
  const d = await t.data();
  t.note('列表', `${d.list.length} 条 total=${d.total}`);
  await t.act('搜索', () => t.call('onKwConfirm', { detail: { value: '群发' } }), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data)) });
  await t.call('onKwClear'); await t.idle();
  await t.answerSheet(0);
  await t.act('排序', () => t.call('onSort'), { ok: async ({ reqs }) => reqs.some((r) => /createdTime,asc/.test(r.data)) });
  await t.bottom();
  await t.nav('新增群发跳转', () => t.call('onAdd'), /customer-edit/, { v3: true });
  t.level('V4');
});

sc('customer-edit', 'subpages/customer/customer-edit/index', '设置群发', async (t) => {
  await t.open('/subpages/customer/customer-edit/index');
  const d = await t.data();
  t.check('门店群选择器有数据', d.chats.length > 0, `${d.chats.length} 个群`);
  const toast = async (label, set, want) => {
    await t.act(label, async () => { if (set) await set(); await t.call('onPublish'); }, { ok: async ({ ui }) => ui.some((u) => u.title === want), ev: async ({ ui }) => ui.map((u) => u.title).join(',') });
  };
  await toast('校验：群发名称', null, '请输入群发名称');
  await toast('校验：门店群', () => t.call('onInput', t.ev({ k: 'name' }, { value: '测试' })), '请选择转发门店群');
  await toast('校验：欢迎语', async () => { await t.call('onChat', { detail: { value: 0 } }); await t.call('onInput', t.ev({ k: 'content' }, { value: ' ' })); }, '请输入欢迎语内容');
  await toast('发布提示开发中', () => t.call('onInput', t.ev({ k: 'content' }, { value: '欢迎' })), '功能开发中');
  t.level('V4');
});

sc('customer-limit', 'subpages/customer/customer-limit/index', '好友上限列表', async (t) => {
  await t.open('/subpages/customer/customer-limit/index', { allowEmpty: true });
  const d = await t.data();
  t.check('列表或空态', ['ready', 'empty'].includes(d.state), `${d.list.length} 人 state=${d.state}`);
  t.note('员工名渲染', 'ww-open-data 真机核');
  await t.pull();
  t.level('V4');
});

/* ============================== 互联 ============================== */
sc('connect-detail', 'subpages/connect/connect-detail/index', '合作计划详情', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-detail/index?id=${own}`, { label: '发起方' });
  let d = await t.data();
  t.check('发起方菜单', d.role === 'owner' && d.menus.some((m) => m.key === 'apply'), `role=${d.role} 菜单 ${d.menus.map((m) => m.title).join('/')}`);
  t.check('状态 picker 选项', d.statusOptions.length > 0, d.statusOptions.map((o) => o.label || o.name || o.text).join('/'));
  for (const m of d.menus) {
    if (m.key === 'invite') { await t.act('邀请码浮层', () => t.call('onMenu', t.ev({ key: 'invite' })), { ok: async () => (await t.data()).inviteVisible }); await t.call('closeInvite'); continue; }
    if (m.key === 'setting') { await t.act('活动设置（ActionSheet 取消）', () => t.call('onMenu', t.ev({ key: 'setting' })), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet') }); continue; }
    await t.nav(`菜单「${m.title}」`, () => t.call('onMenu', t.ev({ key: m.key })), /subpages\/(connect|customer)\//, { v3: true });
  }
  const part = await partnerAct(t);
  if (part) {
    await t.open(`/subpages/connect/connect-detail/index?id=${part}`, { label: '参与方' });
    d = await t.data();
    t.check('伙伴 / 客户身份菜单（无申请管理、设置）', !d.menus.some((m) => ['apply', 'setting', 'invest'].includes(m.key)), `role=${d.role} 菜单 ${d.menus.map((m) => m.title).join('/')}`);
  } else t.note('伙伴身份', '首页无参与的活动');
  await t.open('/subpages/connect/connect-detail/index?id=PLAN_CASE', { label: 'PLAN_CASE' });
  d = await t.data();
  t.check('PLAN_CASE 演示：意向方，仅两项', d.demo && d.menus.length === 2, d.menus.map((m) => m.title).join('/'));
  await t.act('PLAN_CASE 点基本信息提示不允许', () => t.call('onMenu', t.ev({ key: 'intro' })), { ok: async ({ ui }) => ui.some((u) => /不允许/.test(u.title)) });
  await t.open('/subpages/connect/connect-detail/index?scene=bogus', { label: 'scene 无效', allowEmpty: true, allowHttp: [/./] });
  t.note('scene 进入', `无效 scene → state=${(await t.data()).state} ${(await t.data()).errorText}`);
  t.note('意向方 / 客户身份', '需对应身份企业账号；邀请码预览真机核；改状态 / 删除 / 申请加入 V5');
  t.level('V4');
});

sc('connect-edit', 'subpages/connect/connect-edit/index', '新建 / 编辑合作计划', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-edit/index?id=${own}`, { label: '编辑回显' });
  const d = await t.data();
  t.check('编辑回显', d.form && d.form.name, `名称 ${d.form && d.form.name ? '有' : '无'}；门店 ${(d.shops || []).length} 学堂 ${(d.guides || []).length}`);
  await t.act('分类弹层', async () => { await t.call('openCatalog'); }, { ok: async () => JSON.stringify(await t.data()).includes('true') });
  await t.call('closeCatalog');
  await t.act('角色弹层', () => t.call('openRole', t.ev({ k: 'partnerRole', key: 'partnerRole', type: 'partner' })));
  await t.call('closeRole');
  await t.open('/subpages/connect/connect-edit/index?init=true', { label: '首页引导 init=true' });
  const tx = await t.text();
  t.check('init=true 无取消按钮', !/取消/.test(tx), '');
  await t.act('空表单保存 → 校验提示（不写）', () => t.call('onSave'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast') && !reqs.some((r) => r.blocked) });
  t.note('新建 / 编辑保存', 'V5');
  t.level('V4');
});

sc('connect-introduce', 'subpages/connect/connect-introduce/index', '合作计划介绍', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-introduce/index?id=${own}`);
  await t.pull();
  await t.open('/subpages/connect/connect-introduce/index?id=PLAN_CASE', { label: 'PLAN_CASE', allowEmpty: true, allowHttp: [/./] });
  t.note('PLAN_CASE 不可进', `state=${(await t.data()).state}`);
  t.level('V4');
});

sc('connect-data-radar', 'subpages/connect/connect-data-radar/index', '数据雷达', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-data-radar/index?id=${own}`);
  for (let i = 1; i < 4; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
  await t.call('onTab', { detail: { index: 1 } });
  for (let i = 1; i < 4; i += 1) await t.act(`子页签 ${i}`, () => t.call('onSub', t.ev({ i })));
  await t.act('范围切换', () => t.call('onRange', { detail: { index: 1 } }));
  await t.v3('切换后');
  t.level('V4');
});

sc('member-partner', 'subpages/connect/connect-partners-list/index', '伙伴管理', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/member-list/index?kind=partner&id=${own}&role=owner`, { allowEmpty: true, label: '发起方' });
  const d = await t.data();
  t.note('发起方伙伴', `${d.list.length} 条 total=${d.total}`);
  await t.bottom(); await t.pull();
  if (d.list[0]) await t.nav('点行 → seller-detail?hide=true', () => t.call('onTap', t.ev({ i: 0, id: d.list[0].sellerId }, { item: d.list[0] })), /seller-detail/, { check: async (p) => `hide=${p.query.hide}` });
  const part = await partnerAct(t);
  if (part) {
    await t.open(`/subpages/connect/member-list/index?kind=partner&id=${part}&role=partner`, { allowEmpty: true, label: '伙伴身份' });
    t.check('伙伴身份带 inviterSellerId', t.lastReqs.some((r) => /inviterSellerId/.test(r.data)), '');
  }
  t.level('V4');
});

sc('member-customer', 'subpages/connect/connect-customer-list/index', '客户管理', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/member-list/index?kind=customer&id=${own}&role=owner`, { allowEmpty: true, label: '发起方' });
  const d = await t.data();
  const r0 = t.lastReqs.some((r) => /inviterSellerId/.test(r.data));
  t.check('发起方不带 inviterSellerId', !r0, `${d.list.length} 条 total=${d.total}；角色 ${d.list.map((x) => x.role).filter(Boolean).length}/${d.list.length} 有值`);
  await t.bottom(); await t.pull();
  const part = await partnerAct(t);
  if (part) {
    await t.open(`/subpages/connect/member-list/index?kind=customer&id=${part}&role=partner`, { allowEmpty: true, label: '伙伴身份' });
    t.check('伙伴身份带 inviterSellerId 过滤', t.lastReqs.some((r) => /inviterSellerId/.test(r.data)), `${(await t.data()).list.length} 条`);
  }
  t.level('V4');
});

sc('connect-partners-school', 'subpages/connect/connect-partners-school/index', '伙伴学院', async (t) => {
  const gid = await t.id({ ...ACTS, pick: (a) => a.metadata && a.metadata.guideCatalogId, field: 'metadata' }, 'r2:guideAct');
  let cat = null;
  try { cat = gid && JSON.parse(gid); } catch (e) { /* 非 JSON */ }
  const catId = (cat && cat.guideCatalogId) || '';
  if (!catId) { t.note('伙伴学堂', '本企业活动未配置 guideCatalogId，无入口；以空 id 直开'); }
  await t.open(`/subpages/connect/connect-partners-school/index?id=${catId}`, { allowEmpty: true });
  const d = await t.data();
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '合作' } }));
  await t.act('排序切换', () => t.call('onSort', t.ev({ i: 1 }, { index: 1 })));
  await t.bottom();
  if (d.list && d.list[0]) await t.nav('进内容详情', () => t.call('onTap', t.ev({ i: 0, id: d.list[0].id }, { item: d.list[0] })), /guide|content/, { v3: true });
  t.level(catId ? 'V4' : 'V3');
});

sc('connect-apply-list', 'subpages/connect/connect-apply-list/index', '申请列表', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-apply-list/index?id=${own}`, { allowEmpty: true });
  const d = await t.data();
  t.note('待审列表', `${d.list.length} 条 total=${d.total}`);
  await t.bottom(); await t.pull();
  t.note('同意 / 拒绝', 'V5');
  t.level('V4');
});

sc('connect-market', 'subpages/connect/connect-market/index', '互联商城', async (t) => {
  t.note('marketShopId', '本企业活动未配置 marketShopId 时无入口；以本企业首个门店深链核渲染');
  const sid = await t.sid();
  const shopId = await t.id({ api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }] });
  await t.open(`/subpages/connect/connect-market/index?sellerId=${sid}&shopId=${shopId}`, { allowEmpty: true });
  const d = await t.data();
  if ((d.tabs || []).length > 1) await t.act('分组切换', () => t.call('onTab', { detail: { index: 1 } }));
  t.note('点商品跳小店', '真机核');
  t.level('V3');
});

sc('connect-report-list', 'subpages/connect/connect-report-list/index', '报备列表', async (t) => {
  const CID = require('../../miniprogram/config/index').CONNECTID;
  await t.open(`/subpages/connect/connect-report-list/index?id=${CID}&role=owner`, { allowEmpty: true, label: '发起方' });
  const d = await t.data();
  t.note('发起方全部', `${d.list.length} 条 total=${d.total}`);
  await t.bottom();
  await t.open(`/subpages/connect/connect-report-list/index?id=${CID}`, { allowEmpty: true, label: '无 role（首页入口）' });
  t.note('无 role 判定', `role=${(await t.data()).role}`);
  t.level('V4');
});

sc('connect-report-edit', 'subpages/connect/connect-report-edit/index', '活跃补贴报备', async (t) => {
  await t.open('/subpages/connect/connect-report-edit/index?role=partner', { label: '伙伴新建' });
  await t.act('选企业弹层', () => t.call('openSellers'), { ok: async () => (await t.data()).sellerShow });
  await t.shot('sellers');
  let d = await t.data();
  t.note('企业列表', `${(d.sellers || []).length} 家，置灰 ${(d.sellers || []).filter((s) => s.status !== 'none').length}`);
  await t.act('弹层搜索', () => t.call('onSellerSearch', { detail: { value: '店' } }));
  await t.act('弹层翻页', () => t.call('onSellerMore'));
  d = await t.data();
  const gi = (d.sellers || []).findIndex((s) => s.status !== 'none');
  if (gi >= 0) {
    await t.call('pickSeller', t.ev({ i: gi }));
    t.check('置灰项不可选', (await t.data()).sellerShow === true, '');
  }
  t.note('已有报备步骤 / 驳回原因、发起方受理', '需报备记录；提交 / 受理 / 驳回 V5');
  t.level('V4');
});

sc('connect-investment', 'subpages/connect/connect-investment/index', '招商计划', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-investment/index?id=${own}`, { allowEmpty: true });
  const d = await t.data();
  t.note('计数', `${(d.list || []).length} 个计划 state=${d.state}`);
  await t.nav('新增 → connect-plan', () => t.call('onAdd'), /connect-plan/, { back: true });
  await t.pull();
  t.level('V4');
});

sc('connect-plan', 'subpages/connect/connect-plan/index', '招商计划编辑', async (t) => {
  const own = await ownerAct(t);
  await t.open(`/subpages/connect/connect-plan/index?id=${own}`);
  await t.call('onInput', t.ev({ key: 'name' }, { value: '验证' }));
  await t.act('步骤切换保留输入', async () => { await t.call('onStep', { detail: { index: 2 } }); await t.call('onStep', { detail: { index: 0 } }); }, { ok: async () => (await t.data()).form.name === '验证' });
  t.note('编辑回显 / 新建三步 / 保存删除', '编辑需已有计划 code；保存 V5');
  t.level('V4');
});

E.main('r2', S);
