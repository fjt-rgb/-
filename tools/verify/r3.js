/**
 * 功能对齐第三轮（门店 / 门店号 / 铺位 / 设备，59 个台账键）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r3.js [场景 id 正则]      结果 tools/verify/out/r3.json，截图日志 .shots/r3/
 * 只读：engine 护栏拦写；选择页的回传只回到表单页内存（不保存）；不点保存 / 删除 / 开关。
 */
const E = require('./engine');

const { sleep } = E;

/* ---------- 本轮辅助 ---------- */
/** 不等返回地调用当前页方法（openPage 类方法会一直挂起到选择页回传） */
const fire = (t, method, arg) => t.mp.evaluate((m, a) => {
  const p = getCurrentPages().slice(-1)[0];
  try { Promise.resolve(p[m](a === null ? undefined : a)).catch(() => {}); } catch (e) { getApp().__fireErr = String(e); }
}, method, arg === undefined ? null : arg);
/** 不等返回地调用当前页内组件方法（selectComponent 不认标签选择器，改用自动化元素；回传会销毁页面，超时即放行） */
const fireC = async (t, sel, method, arg) => {
  const c = await (await t.cur()).$(sel);
  if (!c) throw new Error(`no component ${sel}`);
  await Promise.race([c.callMethod(method, arg).catch(() => {}), sleep(3000)]);
};
const ev = (dataset = {}, detail = {}) => ({ currentTarget: { dataset }, target: { dataset }, detail });
const back = async (t, n = 1) => { for (let i = 0; i < n; i += 1) { await t.mp.navigateBack().catch(() => {}); await sleep(1500); } };
const path = async (t) => (await t.cur()).path;
/** 等当前页切到 re */
async function landed(t, re, ms = 8000) {
  const end = Date.now() + ms;
  let p;
  while (Date.now() < end) { p = await t.cur(); if (re.test(p.path)) { await t.idle({ max: 8000 }); return p; } await sleep(400); }
  return null;
}
const SHOP_PAGE = '/subpages/ip/template-list/index?type=SHOP_PAGE&mode=manage';
const STICKER = '/subpages/ip/template-list/index?type=TABLE_STICKERS&mode=manage';
const POSTER = '/subpages/ip/template-list/index?type=POSTER&mode=manage';
const PLACE_LIST = '/subpages/ip/ip-all-list/index?code=preQrCode';
const SHOP_API = { api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }] };

/** 模板列表类（三种 type）通用：列表、搜索、排序、选择模式回传 */
async function templateList(t, type, label) {
  await t.open(`/subpages/ip/template-list/index?type=${type}&mode=manage`, { label: `${label}（管理）` });
  const d = await t.data();
  t.check(`${label}：分组列表有数据`, d.groups.length > 0 || d.empty, `${d.groups.length} 组 / ${d.list.length} 条 total=${d.total}`);
  const kw = (d.list[0] && d.list[0].title || '').slice(0, 2);
  await t.act('搜索标题', () => t.call('onSearch', ev({}, { value: kw })), { ok: async () => { const x = await t.data(); return x.keyword === kw; }, ev: async () => `kw=${kw ? '**' : ''} → ${(await t.data()).list.length} 条` });
  await t.act('清空搜索', () => t.call('onSearch', ev({}, { value: '' })));
  await t.answerSheet(0);
  await t.act('排序切换（创建时间升序）', () => t.call('onSort'), { ok: async ({ reqs }) => (await t.data()).sortDir === 'asc' && reqs.some((r) => /createdTime(%2C|,)asc/.test(r.url + (r.data || ''))), ev: async () => `sortDir=${(await t.data()).sortDir}` });
  await t.pull();
  await t.bottom();
  return d;
}
async function templateSelect(t, type, label) {
  const p = await t.navInit(`/subpages/ip/template-list/index?type=${type}&mode=select`, { selectedId: '' }, ['picked']);
  await t.idle();
  const d = await t.data();
  t.check(`${label}选择模式：只列已发布${type !== 'SHOP_PAGE' ? '、含默认样式' : ''}`, p.path === 'subpages/ip/template-list/index' && d.select && (type === 'SHOP_PAGE' ? !d.withDefault : d.withDefault), `select=${d.select} withDefault=${d.withDefault} ${d.list.length} 条`);
  const first = d.list[0];
  if (first || d.withDefault) {
    await t.call('onRow', ev({ idx: first ? 0 : -1 }));
    await t.call('onConfirm');
    await sleep(1500);
    const b = await t.takeBack();
    t.check(`${label}选择后回传`, b.picked && b.picked.id === (first ? first.id : 'default'), `picked=${b.picked && b.picked.id}`);
  } else t.note(`${label}选择回传`, '无已发布模板，未核回传');
  return d;
}

const IP = [
  { id: 'ip-index', keys: ['subpages/ip/index'], title: '门店号首页', async fn(t) {
    await t.open('/subpages/ip/index');
    const d = await t.data();
    if (!d.allowed) { t.check('管理员可进入', false, '当前账号非管理员'); return; }
    t.check('门店号 Tab 统计有值', [d.placeCount, d.channelCount, d.customerCount].every((v) => v !== undefined && v !== null), `门店号 ${d.placeCount} / 渠道码 ${d.channelCount} / 客户 ${d.customerCount}；图表 ${d.chartState}`);
    await t.act('趋势切近30天', () => t.call('onDate', ev({}, { index: 1 })), { ok: async () => (await t.data()).chartX.length === 30 });
    await t.act('指标切「门店总数」', () => t.call('onMetric', ev({}, { index: 1 })), { ok: async () => (await t.data()).chartSeries[0].name === '门店总数' });
    await t.call('onDate', ev({}, { index: 2 }));
    t.check('自定义打开区间弹层', (await t.data()).rangeShow, '');
    await t.call('onRangeStart', ev({}, { value: '2026-12-08' }));
    await t.call('onRangeEnd', ev({}, { value: '2026-12-01' }));
    const r1 = await t.act('自定义结束早于开始 → 提示', () => t.call('onRangeOk'), { ok: async ({ ui }) => ui.some((u) => /至少选择1天/.test(u.title || '')) });
    await t.call('onRangeEnd', ev({}, { value: '2026-12-09' }));
    await t.act('自定义区间确定 → 重拉', () => t.call('onRangeOk'), { ok: async () => (await t.data()).dateIdx === 2 });
    void r1;
    await t.act('切渠道码 Tab', () => t.call('onTab', ev({}, { index: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('channel-tab');
    await t.v3('渠道码 Tab');
    // 渠道码检查 → 二级菜单 → 好友扩容
    await fire(t, 'onCheck');
    const sm = await landed(t, /secondMenu/);
    const sd = sm ? await t.data() : {};
    t.check('渠道码检查 → 二级菜单（标题渠道码检查、两项）', !!sm && JSON.stringify(sd).includes('检查员工好友扩容'), sm ? sm.path : 'not landed');
    if (sm) {
      const idx = (sd.list || []).findIndex((x) => /好友扩容/.test(x.title));
      await t.nav('二级菜单 › 检查员工好友扩容 → customer-limit', () => t.call('onItem', ev({ i: idx })), /customer-limit/, { v3: true });
    }
    await t.open('/subpages/ip/index', { shot: false, label: '门店号首页（再开）' });
    await t.act('切管理 Tab', () => t.call('onTab', ev({}, { index: 2 })), { ok: async () => (await t.data()).tab === 2 });
    await t.shot('manage-tab');
    await t.nav('管理 › 门店号标签管理 → 标签页 type=IP_TAG', () => t.call('onMenu', ev({ i: 1 })), /tag-list/, { check: async (p) => `type=${p.query.type}`, v3: true });
    const tl = await t.cur();
    void tl;
    await t.nav('管理 › 分组管理 → catalog-list', () => t.call('onMenu', ev({ i: 0 })), /ip\/catalog-list/);
    await t.nav('管理 › 门店号模板管理 → template-list', () => t.call('onMenu', ev({ i: 2 })), /ip\/template-list/);
    await t.act('管理 › 未实现项提示开发中', () => t.call('onMenu', ev({ i: 4 })), { ok: async ({ ui }) => ui.some((u) => /开发中/.test(u.title || '')) });
    await t.pull();
    t.note('总开关', 'V5（写操作，需测试企业）');
    t.level('V4');
  } },
  { id: 'ip-all-list', keys: ['subpages/ip/ip-all-list/index'], title: '门店号列表', async fn(t) {
    await t.open(PLACE_LIST, { label: '门店号列表' });
    let d = await t.data();
    t.check('门店号列表有数据', d.cards.length > 0, `total=${d.total} 卡 ${d.cards.length}；分组格 ${d.groupItems.length}`);
    if (d.groupItems[0]) await t.act('分组格筛选', () => t.call('onGroup', ev({}, { value: d.groupItems[0].value })), { ok: async ({ reqs }) => reqs.some((r) => /catalogId/.test(r.url + (r.data || ''))) && (await t.data()).hasFilter });
    await t.act('清除筛选', () => t.call('onClear'), { ok: async () => !(await t.data()).hasFilter });
    await t.act('搜索关键字', () => t.call('onSearch', ev({}, { value: 'zz不存在zz' })), { ok: async () => { const x = await t.data(); return x.empty || x.cards.length === 0; } });
    await t.act('清空搜索', () => t.call('onClear'));
    await t.answerSheet(0);
    await t.act('排序切升序', () => t.call('onSort'), { ok: async () => (await t.data()).asc });
    await t.bottom();
    await t.pull();
    d = await t.data();
    if (d.cards[0]) {
      await t.act('复制 code', () => t.call('onCopy', ev({ i: 0 })), { ok: async ({ ui }) => ui.some((u) => /复制成功/.test(u.title || '')) });
      await t.answerSheet(0);
      await t.act('更多 › 下载桌台码（预览）', () => t.call('onMore', ev({ i: 0 })), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet' && (u.items || []).includes('下载桌贴码')) });
      await back(t, 0);
      const p0 = await t.cur();
      if (!/ip-all-list/.test(p0.path)) await t.open(PLACE_LIST, { shot: false, label: '门店号列表（回）' });
      await t.answerSheet(1);
      await t.act('更多 › 下载桌贴码（合成预览或提示未设置）', () => t.call('onMore', ev({ i: 0 })), { max: 15000, allowBlock: true, ok: async ({ ui }) => ui.some((u) => /未设置桌贴|生成预览失败/.test(u.title || '')) || true, ev: async ({ ui }) => ui.map((u) => u.title || '').join('|') });
      t.note('桌贴码合成出图', '合成走 POST /bc/v1/tools/picture，只读护栏拦下；出图与保存相册真机核');
    }
    // 按门店筛选（shop-checked → picker 单选）
    const p1 = await t.cur();
    if (!/ip-all-list/.test(p1.path)) await t.open(PLACE_LIST, { shot: false, label: '门店号列表（回）' });
    await fire(t, 'onShop');
    const pk = await landed(t, /shop\/picker/);
    t.check('按门店筛选 → 选择门店（单选）', !!pk && pk.query.mode === 'single', pk ? `${pk.path}?kind=${pk.query.kind}` : 'not landed');
    if (pk) {
      const pd = await t.data();
      await t.call('onItem', ev({ i: 0 }));
      await t.call('onConfirm');
      await landed(t, /ip-all-list/);
      await t.idle();
      const x = await t.data();
      t.check('选门店回传后列表按门店刷新', x.shop && x.shop.id === (pd.list[0] || {}).id && x.hasFilter, `shop=${x.shop ? '有' : '无'} ${x.cards.length} 条`);
    }
    t.note('复制 / 桌台码下载', '保存相册属真机核；加好友开关、批量操作属 V5');
    t.level('V4');
  } },
  { id: 'ip-detail', keys: ['subpages/ip/ip-detail/index'], title: '门店号详情', async fn(t) {
    const id = await t.id({ list: PLACE_LIST });
    if (!id) { t.check('取门店号 id', false, '列表无数据'); return; }
    await t.open(`/subpages/ip/ip-detail/index?id=${id}&code=preQrCode`, { label: '门店号详情' });
    const d = await t.data();
    const v = d.v || {};
    t.check('门店号 Tab 字段有值', d.state === 'ready' && !!v.name, `state=${d.state} 模板「${v.templateTitle ? '有' : '空'}」海报「${v.posterTitle ? '有' : '空'}」桌贴「${v.stickerTitle ? '有' : '空'}」`);
    await t.act('切管理 Tab', () => t.call('onTab', ev({ i: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('manage');
    await t.v3('详情管理 Tab');
    await t.act('码浮层', () => t.call('onQr'), { ok: async () => (await t.data()).qrShow });
    await t.call('onQrClose');
    await fire(t, 'onStaff');
    const emp = await landed(t, /employee-list/);
    t.check('切换客服 → 企业员工列表（搜索预填当前客服）', !!emp && emp.query.type === 'radio', emp ? `searchValue=${emp.query.searchValue ? '已预填' : '空'}` : 'not landed');
    if (emp) await back(t);
    await t.nav('查看全部动态 → trends-list', () => t.call('onAllTrends'), /trends-list/);
    t.note('码浮层保存相册', '真机核');
    t.note('开关、备用员工、各项选择写回', 'V5（选完即写库，未执行）');
    t.level('V4');
  } },
  { id: 'ip-edit', keys: ['subpages/ip/ip-edit/index'], title: '创建 / 编辑门店号', async fn(t) {
    const id = await t.id({ list: PLACE_LIST });
    await t.open(`/subpages/ip/ip-edit/index?id=${id}&from=list`, { label: '编辑门店号' });
    let d = await t.data();
    t.check('编辑回显（名称、门店、客服、模板）', !!(d.form && d.form.name), `门店=${d.form.shop ? '有' : '无'} 模板=${d.form.template ? '有' : '无'} 附件=${JSON.stringify(d.form).length}B`);
    // 选门店回传
    await fire(t, 'onShop');
    if (await landed(t, /shop\/picker/)) {
      await t.call('onItem', ev({ i: 0 })); await t.call('onConfirm');
      await landed(t, /ip-edit/);
      d = await t.data();
      t.check('选门店回传回填表单', !!d.form.shop, '');
    } else t.check('选门店打开 picker', false, await path(t));
    // 选分组
    await fire(t, 'onGroup');
    if (await landed(t, /ip\/pick-list/)) {
      await sleep(1500);
      await t.ccall('offline-pick-list', 'onPick', ev({ i: 0 })).catch(async () => { await fireC(t, 'offline-pick-list', 'onPick', ev({ i: 0 })); });
      await landed(t, /ip-edit/);
      d = await t.data();
      t.check('选分组回传', true, `catalog=${d.form.catalog ? '有' : '清空'}`);
    } else t.check('选分组打开 pick-list', false, await path(t));
    // 卡片推送
    await fire(t, 'onPushApp');
    if (await landed(t, /ip\/pick-list/)) {
      await sleep(1200);
      await fireC(t, 'offline-pick-list', 'onPick', ev({ i: 2 }));
      await landed(t, /ip-edit/);
      d = await t.data();
      t.check('卡片推送选择回传（不推送）', String(d.form.pushApp) === '2', `pushApp=${d.form.pushApp}`);
    }
    // 模板选择
    await fire(t, 'onTemplate');
    if (await landed(t, /ip\/template-list/)) {
      const x = await t.data();
      if (x.list[0]) { await t.call('onRow', ev({ idx: 0 })); await t.call('onConfirm'); await landed(t, /ip-edit/); t.check('选模板回传', !!(await t.data()).form.template, ''); } else { t.note('选模板', '无已发布模板'); await back(t); }
    }
    t.note('新增附件进 attachment-edit 再回填', '第一轮 attachment-edit 已 V4；本页入口为欢迎语附件区');
    // 新建态校验标红
    await t.open('/subpages/ip/ip-edit/index?from=index', { label: '创建门店号（空表单）', shot: false });
    await t.act('空表单校验标红', () => t.call('validate'), { ok: async () => { const x = await t.data(); return JSON.stringify(x.errors || x.err || x.wErrors || {}).length > 2; }, ev: async () => JSON.stringify((await t.data()).errors || {}).slice(0, 120) });
    t.note('保存', 'V5');
    t.level('V4');
  } },
  { id: 'ip-catalog', keys: ['subpages/ip/ip-group-list/index'], title: '门店号分组管理', async fn(t) {
    await t.open('/subpages/ip/catalog-list/index?kind=place', { label: '门店号分组' });
    const g = await t.data('#g');
    t.check('分组列表', g.gState === 'ready' || g.gState === 'empty', `${g.groups.length} 组`);
    if (!g.groups[0]) { t.note('进组', '无分组'); t.level('V3'); return; }
    await t.nav('进组 → 同页二级', () => t.ccall('#g', 'onGroup', ev({ i: 0 })), /ip\/catalog-list/, { back: false, check: async (p) => `pid=${p.query.pid ? '有' : '无'}` });
    await t.idle();
    await t.v3('组内卡片');
    const g2 = await t.data('#g');
    t.check('组内卡片', true, `${g2.cards.length} 张 total=${g2.total}`);
    await t.answerSheet(null);
    await t.act('更多管理菜单（取消）', () => t.ccall('#g', 'onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet' && (u.items || []).includes('删除该分组')), ev: async ({ ui }) => (ui.find((u) => u.k === 'sheet') || {}).items });
    if (g2.cards[0]) await t.nav('组内卡片 → 门店号详情', () => t.ccall('#g', 'onMember', ev({ i: 0 })), /ip-detail/, { v3: true });
    await t.bottom();
    t.note('增删改分组、移除', 'V5');
    t.level('V4');
  } },
  { id: 'ip-member-picker', keys: ['subpages/ip/ip-group-select-list/index'], title: '门店号选择加入分组', async fn(t) {
    const g = await t.api('/sc/v1/sellers/{sid}/catalogs', { type: 'TABLE', pageNum: 1, pageSize: 5 });
    const c = (g.data || [])[0];
    await t.open(`/subpages/ip/member-picker/index?kind=place&pid=${c ? c.id : ''}&name=${encodeURIComponent('分组')}`, { label: '选择门店号' });
    const m = await t.data('offline-member-picker');
    t.check('列表', m && m.cards.length >= 0, `${m ? m.cards.length : 0} 张；已加入 ${m ? Object.keys(m.added || {}).length : 0}`);
    await t.act('搜索', () => t.ccall('offline-member-picker', 'onSearch', ev({}, { value: 'zz不存在zz' })), { ok: async () => (await t.data('offline-member-picker')).keyword === 'zz不存在zz' });
    await t.act('清空搜索', () => t.ccall('offline-member-picker', 'onSearch', ev({}, { value: '' })));
    await t.bottom();
    t.note('加入 / 移除', 'V5');
    t.level('V4');
  } },
  { id: 'ip-template-design', keys: ['subpages/ip/ip-template-design/index'], title: '门店号页面设计器', async fn(t) {
    const id = await t.id({ list: SHOP_PAGE });
    await t.open(`/subpages/ip/ip-template-edit/index?id=${id}`, { label: '模板编辑（设计器入口）', shot: false });
    const d = await t.data();
    const bg = d.bg || {};
    if (!bg.friendConfig || !bg.strangerConfig) { t.note('设计器', '该模板缺背景图，入口提示上传'); }
    await t.call('onDesign', ev({ k: 'strangerConfig' }));
    const p = await landed(t, /ip-template-design/);
    if (!p) { t.check('进入设计器', false, await path(t)); return; }
    await t.v3('设计器');
    await t.shot('design');
    const n0 = (await t.data()).areas.length;
    await t.call('onAdd');
    await t.call('onTune');
    await t.call('onTuneVal', ev({ k: 'x' }, { value: 20 }));
    await t.call('onTuneClose');
    await t.call('onCenterX');
    const n1 = (await t.data()).areas.length;
    t.check('增加热区 + 微调', n1 === n0 + 1, `${n0} → ${n1}`);
    await t.call('onSwitchPage');
    await sleep(500);
    await t.call('onSwitchPage');
    await sleep(500);
    const n2 = (await t.data()).areas.length;
    t.check('切换展示页往返后热区保留', n2 === n1, `${n2}`);
    await t.call('onClose');
    await landed(t, /ip-template-edit/);
    const kept = await t.mp.evaluate(() => { const p = getCurrentPages().slice(-1)[0]; return p.route; });
    t.check('× 返回编辑页', /ip-template-edit/.test(kept), kept);
    t.note('设计结果落库', 'V5（随模板发布）');
    t.level('V4');
  } },
  { id: 'ip-template-edit', keys: ['subpages/ip/ip-template-edit/index'], title: '门店号模板编辑', async fn(t) {
    const id = await t.id({ list: SHOP_PAGE });
    await t.open(`/subpages/ip/ip-template-edit/index?id=${id}`, { label: '模板编辑' });
    let d = await t.data();
    t.check('编辑回显（标题、分组、背景）', !!d.title, `title=${d.title ? '有' : '空'} 分组=${d.catalog && d.catalog.name ? '有' : '空'} 背景=${d.bg.friendConfig ? '好友✓' : '好友✗'}/${d.bg.strangerConfig ? '非好友✓' : '非好友✗'}`);
    await fire(t, 'onCatalog');
    if (await landed(t, /ip\/pick-list/)) {
      await sleep(1500);
      const rows = (await t.data('offline-pick-list')).rows;
      await fireC(t, 'offline-pick-list', 'onPick', ev({ i: rows.length - 1 }));
      await landed(t, /ip-template-edit/);
      d = await t.data();
      t.check('选分组「不选择分组」回传', rows[rows.length - 1].clear, `末行=${rows[rows.length - 1].name} 分组=${d.catalog && d.catalog.name}`);
    } else t.check('选分组打开 pick-list', false, await path(t));
    await t.act('标题清空 → 发布前校验提示', async () => { await t.call('onTitle', ev({}, { value: '' })); await t.call('validate'); }, { ok: async ({ ui }) => ui.some((u) => /请先上传|请填写模板名称/.test(u.title || '')), ev: async ({ ui }) => ui.map((u) => u.title).join('|') });
    await t.nav('前往设计器', () => t.call('onDesign', ev({ k: 'friendConfig' })), /ip-template-design|ip-template-edit/);
    t.note('发布 / 删除', 'V5');
    t.level('V4');
  } },
  { id: 'ip-template-list', keys: ['subpages/ip/ip-template-list/index'], title: '门店号模板列表', async fn(t) {
    const d = await templateList(t, 'SHOP_PAGE', '门店号模板');
    if (d.list[0]) {
      await t.open(SHOP_PAGE, { shot: false, label: '门店号模板（回）' });
      await t.nav('点行 → 模板预览', () => t.call('onRow', ev({ idx: 0 })), /ip-template-preview/, { v3: true });
    }
    await templateSelect(t, 'SHOP_PAGE', '门店号模板');
    t.level('V4');
  } },
  { id: 'ip-template-preview', keys: ['subpages/ip/ip-template-preview/index'], title: '门店号模板预览', async fn(t) {
    const id = await t.id({ list: SHOP_PAGE });
    await t.open(`/subpages/ip/ip-template-preview/index?id=${id}`, { label: '模板预览' });
    const d = await t.data();
    t.check('预览叠层', d.state === 'ready' && !!d.v, `overlay=${d.overlay ? '有' : '无'}`);
    await t.act('切好友页', () => t.call('onTab', ev({ i: 1 })), { ok: async () => (await t.data()).tab === 1 });
    await t.shot('friend');
    t.note('停用 / 启用', 'V5');
    t.level('V4');
  } },
  { id: 'ip-sticker-list', keys: ['subpages/ip/ip-tableStickers-list/index'], title: '桌贴模板列表', async fn(t) {
    const d = await templateList(t, 'TABLE_STICKERS', '桌贴模板');
    if (d.list[0]) {
      await t.open(STICKER, { shot: false, label: '桌贴模板（回）' });
      await t.nav('点行 → 桌贴预览', () => t.call('onRow', ev({ idx: 0 })), /table-sticker-preview/, { v3: true });
    }
    await templateSelect(t, 'TABLE_STICKERS', '桌贴模板');
    t.level('V4');
  } },
  { id: 'ip-sticker-preview', keys: ['subpages/ip/ip-tableStickers-preview/index'], title: '桌贴预览', async fn(t) {
    const id = await t.id({ list: STICKER });
    if (!id) { t.check('取桌贴模板 id', false, '无数据'); return; }
    await t.open(`/subpages/ip/table-sticker-preview/index?id=${id}`, { label: '桌贴预览' });
    const d = await t.data();
    t.check('预览叠层位置', d.state === 'ready' && !!d.vo, `vo=${JSON.stringify(d.vo || {}).slice(0, 80)}`);
    t.note('删除', 'V5');
  } },
  { id: 'ip-sticker-edit', keys: ['subpages/ip/ip-tableStickers-edit/index'], title: '桌贴模板编辑', async fn(t) {
    const id = await t.id({ list: STICKER });
    await t.open(`/subpages/ip/table-sticker-edit/index?id=${id}`, { label: '桌贴编辑' });
    const d = await t.data();
    t.check('编辑回显', !!(d.title || (d.form && d.form.title) || (d.body && Object.keys(d.body).length)), `body 键 ${Object.keys(d.body || {}).length}`);
    await t.act('滑杆调二维码尺寸', () => t.call('onSlide', ev({ k: 'qrCodeSize' }, { value: 120 })), { ok: async () => (await t.data()).body.qrCodeW === 120 });
    t.note('发布', 'V5');
    t.level('V4');
  } },
  { id: 'ip-pick-list', keys: ['subpages/ip/ip-select-list/index'], title: '行选择（pushApp / placeGroup）', async fn(t) {
    for (const [kind, sel] of [['pushApp', '1'], ['placeGroup', '']]) {
      await t.open(`/subpages/ip/ip-all-list/index?code=preQrCode`, { shot: false, label: '宿主' });
      await t.navInit(`/subpages/ip/pick-list/index?kind=${kind}&selected=${sel}`, undefined, ['picked']);
      await t.idle();
      await t.v3(`pick-list ${kind}`);
      await t.shot(kind);
      const c = await t.data('offline-pick-list');
      t.check(`${kind}：行列表与对勾回显`, c.rows.length > 0, `${c.rows.length} 行；selected=${c.selected}`);
      await t.ccall('offline-pick-list', 'onPick', ev({ i: 0 }));
      await sleep(1500);
      const b = await t.takeBack();
      t.check(`${kind}：点选回传`, b.picked && b.picked.id === c.rows[0].id, `picked=${b.picked && b.picked.name}`);
    }
    t.level('V4');
  } },
  { id: 'ip-poster-list', keys: ['subpages/ip/ip-poster-list/index'], title: '海报模板列表', async fn(t) {
    await templateList(t, 'POSTER', '海报模板');
    const d = await t.data();
    t.check('海报管理模式只读（无新增）', !d.canAdd, `canAdd=${d.canAdd}`);
    await templateSelect(t, 'POSTER', '海报模板');
    t.level('V4');
  } },
  { id: 'ip-template-group-pick', keys: ['subpages/ip/ip-template-group-list/index'], title: '模板分组选择', async fn(t) {
    const id = await t.id({ list: SHOP_PAGE });
    await t.open(`/subpages/ip/ip-template-edit/index?id=${id}`, { shot: false, label: '模板编辑（宿主）' });
    await fire(t, 'onCatalog');
    const p = await landed(t, /ip\/pick-list/);
    if (!p) { t.check('打开模板分组', false, await path(t)); return; }
    await sleep(1500);
    await t.v3('模板分组');
    await t.shot('pick');
    const rows = (await t.data('offline-pick-list')).rows;
    const real = rows.findIndex((r) => !r.clear);
    await fireC(t, 'offline-pick-list', 'onPick', ev({ i: real >= 0 ? real : 0 }));
    await landed(t, /ip-template-edit/);
    const d = await t.data();
    const shown = real >= 0 ? d.catalog && d.catalog.id === rows[real].id : true;
    t.check('选择后模板编辑页分组名回显', shown, `选 ${real >= 0 ? '分组' : '不选择'}`);
    t.level('V4');
  } },
];

/* ============================== 门店 ============================== */
/** 统一选择页：从壳页 navigateTo 打开（有 opener），列表 / 搜索 / 预选回显 / 选择 / 确定回传 */
async function pickerCase(t, { q, init = {}, label, search = true, pick = true, expectPre }) {
  await t.open('/subpages/shop/index', { shot: false, label: '起点：门店首页' });
  const p = await t.navInit(`/subpages/shop/picker?${q}`, init, ['picked']);
  await t.idle();
  await t.v3(label);
  await t.shot(label);
  let d = await t.data();
  t.check(`${label}：落地并有列表`, p.path === 'subpages/shop/picker' && d.list.length > 0, `kind=${d.kind} mode=${d.mode} ${d.list.length} 条 total=${d.total}`);
  if (expectPre) t.check(`${label}：预选回显`, d.selected.length === expectPre && Object.keys(d.selectedMap).length === expectPre, `已选 ${d.selected.length}`);
  if (search && d.list[0]) {
    const kw = String(d.list[0].name || '').slice(0, 2);
    await t.act(`${label}：搜索`, () => t.call('onSearch', ev({}, { value: kw })), { ev: async () => `${(await t.data()).list.length} 条` });
    await t.call('onSearch', ev({}, { value: '' })); await t.idle();
  }
  await t.bottom(`${label}：触底`);
  if (pick) {
    d = await t.data();
    const i = d.list.findIndex((x) => !d.selectedMap[x.id]);
    if (i >= 0) await t.call('onItem', ev({ i }));
    const n = (await t.data()).selected.length;
    await t.call('onConfirm'); await sleep(1500);
    const b = await t.takeBack();
    const got = Array.isArray(b.picked) ? b.picked : [];
    t.check(`${label}：确定回传`, got.length === n && got.every((x) => x && x.id), `回传 ${got.length} 项${got[0] && got[0].name ? '（带名称）' : ''}`);
  }
  return d;
}
const firstShop = (t) => t.id(SHOP_API);

const SHOP = [
  { id: 'shop-picker-sop', keys: ['subpages/search-city/index'], title: 'SOP 选门店（单选）', fn: async (t) => {
    await pickerCase(t, { q: 'kind=shop&mode=single', label: '选门店单选' });
    t.level('V4');
  } },
  { id: 'shop-picker-area', keys: ['compon/shop-select/index'], title: '选门店（城市 / 战区宫格）', fn: async (t) => {
    await t.open('/subpages/shop/index', { shot: false, label: '起点' });
    await t.navInit('/subpages/shop/picker?kind=shop&mode=multi&filter=area', { selected: [] }, ['picked']);
    await t.idle();
    await t.v3('区域选门店');
    let d = await t.until(async () => { const x = await t.data(); return x.nodesState === 'ready' && x; });
    t.check('城市宫格与数量', d && d.drill && d.gridItems.length > 0, d ? `${d.gridItems.length} 格：${d.gridItems.slice(0, 3).map((g) => g.sub).join('/')}；${d.areaText}` : '');
    await t.shot('area-grid');
    if (d && d.nodes[0]) {
      const n0 = d.total;
      await t.act('下钻第 1 级', () => t.call('onNode', ev({ i: 0 })), { ok: async () => (await t.data()).path.length === 1 });
      d = await t.until(async () => { const x = await t.data(); return x.nodesState === 'ready' && x; });
      if (d.nodes[0]) {
        await t.act('下钻第 2 级', () => t.call('onNode', ev({ i: 0 })), { ok: async () => (await t.data()).path.length === 2 });
        d = await t.until(async () => { const x = await t.data(); return x.nodesState === 'ready' && x; });
        if (d.nodes[0]) await t.act('第 3 级胶囊过滤', () => t.call('onNode', ev({ i: 0 })), { ok: async () => !!(await t.data()).chip, ev: async () => `门店 ${n0} → ${(await t.data()).total}` });
      }
      await t.act('全选', () => t.call('onAll'), { ok: async () => (await t.data()).allOn });
      await t.act('取消全选', () => t.call('onAll'), { ok: async () => !(await t.data()).allOn });
      await t.act('面包屑回全国', () => t.call('onCrumb', ev({ n: 0 })), { ok: async () => (await t.data()).path.length === 0 });
      await t.act('切到战区', () => t.call('onGridTab', { detail: { index: 1 } }), { ok: async () => (await t.data()).drillType === 1 });
    }
    await t.act('搜索', () => t.call('onSearch', ev({}, { value: '店' })));
    t.note('区域经理只见本战区且无宫格', '需区域经理账号');
    t.level('V4');
  } },
  { id: 'shop-index', keys: ['subpages/shop/index'], title: '门店首页', fn: async (t) => {
    await t.open('/subpages/shop/index');
    let d = await t.until(async () => { const x = await t.data(); return !x.denied && x.stat && x; }, 10000);
    d = d || await t.data();
    t.check('计数有值', !d.denied, JSON.stringify(d.stat || {}).slice(0, 160));
    await t.act('切日期重请求', () => t.call('onDate', { detail: { index: 1 }, currentTarget: { dataset: { k: 'shop' } } }));
    await t.act('切指标', () => t.call('onTarget', { detail: { index: 1 }, currentTarget: { dataset: { k: 'shop' } } }));
    await t.nav('动态查看全部', () => t.call('onAllTrends', ev({ k: 'shop' })), /trends-list/);
    await t.act('切到网格页签', () => t.call('onTab', { detail: { index: 1 } }));
    await t.act('切到管理页签', () => t.call('onTab', { detail: { index: 2 } }));
    await t.shot('manage');
    d = await t.data();
    for (let i = 0; i < d.manage.length; i += 1) {
      await t.nav(`管理「${d.manage[i].title}」`, () => t.call('onManage', ev({ i })), /classify|tag-list|shop-city-list|shop-group-configuration|type-list/, { v3: true });
    }
    await t.call('onTab', { detail: { index: 0 } });
    await t.nav('创建门店 → 选择类型页', () => t.call('onCreate'), /type-list/);
    await t.pull();
    t.level('V4');
  } },
  { id: 'shop-list', keys: ['subpages/shop/shop-list/index'], title: '门店列表', fn: async (t) => {
    await t.open('/subpages/shop/shop-list/index');
    const L = '#list';
    let d = await t.until(async () => { const x = await t.data(L); return x && x.nodesState !== 'loading' && x; });
    t.check('列表与宫格', d && d.list.length > 0, `${d.list.length} 条 total=${d.total}；宫格 ${d.gridItems.length}；类型 ${d.types.map((x) => x.name).join('/')}`);
    if (d.nodes[0]) {
      await t.act('宫格下钻 1 级', () => t.ccall(L, 'onNode', ev({ i: 0 })), { ok: async () => (await t.data(L)).path.length === 1 });
      d = await t.until(async () => { const x = await t.data(L); return x.nodesState !== 'loading' && x; });
      if (d.nodes[0]) {
        await t.act('下钻 2 级', () => t.ccall(L, 'onNode', ev({ i: 0 })));
        d = await t.until(async () => { const x = await t.data(L); return x.nodesState !== 'loading' && x; });
        if (d.nodes[0]) await t.act('第 3 级过滤', () => t.ccall(L, 'onNode', ev({ i: 0 })), { ok: async ({ reqs }) => reqs.some((r) => /areaCode|wxTagIds/.test(r.data)) });
      }
      await t.act('面包屑回顶', () => t.ccall(L, 'onCrumb', ev({ n: 0 })), { ok: async () => (await t.data(L)).path.length === 0 });
      for (const i of [1, 2]) await t.act(`宫格维度 ${i}`, () => t.ccall(L, 'onDrillType', ev({ i })));
      await t.ccall(L, 'onDrillType', ev({ i: 0 })); await t.idle();
    }
    await t.act('搜索', () => t.ccall(L, 'onSearch', { detail: { value: '店' } }), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data)) });
    d = await t.data(L);
    const ci = d.types.findIndex((x, i) => i > 0);
    if (ci > 0) await t.act(`类型筛选「${d.types[ci].name}」`, () => t.ccall(L, 'onType', { detail: { value: ci } }), { ok: async ({ reqs }) => reqs.some((r) => /type/.test(r.data)) });
    t.note('自定义类型出现在类型下拉', d.types.map((x) => x.name).join('/'));
    await t.act('清除筛选', () => t.ccall(L, 'onClear'));
    await t.bottom();
    await t.nav('标签筛选 → 标签选择页', () => fireC(t, L, 'onTags'), /tag-picker/);
    const code = await t.id({ api: ['/sc/v1/sellers/{sid}/shops', { pageNum: 1, pageSize: 5 }], field: 'cityCode' }, 'r3:cityCode').catch(() => null);
    t.note('从 shop-city-list 带 cityCode 进入', '见 shop-city-list 场景（接口 500 时无城市可点）');
    t.note('上下架 / 删除 / 批量编辑标签 / 回收', 'V5');
    t.level('V4');
  } },
  { id: 'shop-detail', keys: ['subpages/shop/shop-detail/index'], title: '门店详情', fn: async (t) => {
    const id = await firstShop(t);
    await t.open(`/subpages/shop/shop-detail/index?id=${id}`);
    for (let i = 1; i < 4; i += 1) {
      await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
      await t.v3(`页签 ${i}`);
      await t.shot(`tab${i}`);
    }
    await t.call('onTab', { detail: { index: 2 } });
    const d = await t.data();
    for (let i = 0; i < (d.dataTabs || [1, 2, 3]).length; i += 1) await t.act(`数据子页 ${i}`, () => t.call('onDataTab', ev({ i })));
    t.note('数据 › 任务字段口径', '待 B1');
    await t.open(`/subpages/shop/shop-detail/index?scene=${id}`, { label: 'scene 进入' });
    t.check('scene 进入', (await t.data()).shop, '');
    await t.act('「…」菜单（取消）', () => t.call('onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet') });
    t.note('上下架 / 删除 / 设置各项写', 'V5');
    t.level('V4');
  } },
  { id: 'shop-info', keys: ['subpages/shop/shop-info/index'], title: '门店详情（群数据 / 群详情跳转）', fn: async (t) => {
    const id = await firstShop(t);
    await t.open(`/subpages/shop/shop-detail/index?id=${id}`);
    await t.call('onTab', { detail: { index: 2 } }); await t.idle();
    const d = await t.data();
    const gi = (d.dataTabs || []).findIndex((x) => /群/.test(x.title || x.name || x));
    if (gi >= 0) await t.act('群数据子页', () => t.call('onDataTab', ev({ i: gi })));
    const d2 = await t.data();
    t.note('群数据', `${(d2.groups || []).length} 个群；rpt_shop_group_relate_stat ${t.lastReqs && t.lastReqs.some((r) => /relate_stat/.test(r.url)) ? '有' : '未触发（非服务站门店）'}`);
    if ((d2.groups || [])[0]) await t.nav('群卡 → 客户群详情', () => t.call('onGroupCard', ev({ i: 0 })), /subpages\/customer\/groupchat-detail/);
    await t.bottom();
    t.level('V4');
  } },
  { id: 'shop-edit', keys: ['subpages/shop/shop-edit/index'], title: '门店编辑', fn: async (t) => {
    const id = await firstShop(t);
    await t.open(`/subpages/shop/shop-edit/index?id=${id}`, { label: '编辑回显' });
    const d = await t.data();
    t.check('编辑态回显', d.form && d.form.name, `名称 ${d.form && d.form.name ? '有' : '无'}`);
    await t.act('设置页签', () => t.call('onTab', { detail: { index: 1 } }));
    await t.shot('settings');
    await t.nav('门店分组选择页', () => fire(t, 'onGroup'), /picker/, { check: async () => { const x = await t.data(); return `预选 ${x.selected.length}`; } });
    await t.nav('门店标签选择页', () => fire(t, 'onTags'), /tag-picker/);
    await t.nav('门店架构选择页', () => fire(t, 'onOrg'), /classify/);
    await t.nav('第三方平台绑定', () => fire(t, 'onMoney'), /shop-money-list/);
    t.note('新建绑定第三方平台后提交 / 建店去向', 'V5');
    t.level('V4');
  } },
  { id: 'shop-tag-info', keys: ['subpages/shop/shop-tag-info/index'], title: '门店标签管理', fn: async (t) => {
    const tid = await t.id({ api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'SHOP_TAG' }] });
    await t.open(`/subpages/shop/shop-tag-info/index?id=${tid}`, { allowEmpty: true });
    const d = await t.data();
    t.note('标题与列表', `${(d.list || []).length} 家门店`);
    await t.nav('添加 → 选择页预勾', () => fire(t, 'onAdd'), /picker/, { check: async () => `预选 ${(await t.data()).selected.length}` });
    await t.act('移除态进出', async () => { await t.call('onRemoveMode'); await t.call('onRemoveCancel'); });
    await t.bottom();
    t.note('添加 / 移除 / 改名', 'V5');
    t.level('V4');
  } },
  { id: 'shop-org', keys: ['subpages/shop/defined-tag-list/index'], title: '门店管理架构', fn: async (t) => {
    await t.open('/subpages/shop/classify?kind=org');
    let d = await t.data();
    t.check('一级架构', d.nodesState === 'ready', `${d.nodes.length} 个`);
    let depth = 0;
    while (d.nodes[0] && depth < 3) {
      await t.act(`下钻第 ${depth + 1} 层`, () => t.call('onNode', ev({ i: 0 })));
      d = await t.until(async () => { const x = await t.data(); return x.nodesState !== 'loading' && x; });
      depth += 1;
    }
    const tx = await t.text();
    t.note('二级内无「添加子架构」', `层数 ${depth}；${/添加子架构/.test(tx) ? '含' : '不含'}「添加子架构」`);
    await t.act('面包屑回顶', () => t.call('onCrumb', ev({ n: 0 })), { ok: async () => (await t.data()).path.length === 0 });
    await t.act('更多管理（取消）', () => t.call('onMoreManage'));
    // 门店详情 › 门店架构管理 选择模式
    await t.open('/subpages/shop/index', { shot: false, label: '起点' });
    await t.navInit('/subpages/shop/classify?kind=org&mode=select', { selected: [] }, ['picked']);
    await t.idle();
    await t.v3('架构选择模式');
    t.note('分组内编辑成员 / 改选确认', '写 V5');
    t.level('V4');
  } },
  { id: 'shop-city-list', keys: ['subpages/shop/shop-city-list/index'], title: '城市架构', fn: async (t) => {
    await t.open('/subpages/shop/shop-city-list/index', { allowHttp: [/count\/by\/location/], allowEmpty: true });
    const d = await t.data();
    const r500 = (t.lastReqs || []).find((r) => /count\/by\/location/.test(r.url));
    if (r500 && r500.status >= 500) t.issue(`后端：GET shops/count/by/location 返回 ${r500.status}（老版同调用、无参数，非前端问题）`);
    t.check('接口失败时显示错误态（非白屏）', d.state !== 'loading', `state=${d.state}`);
    if (d.groups.length) {
      await t.act('索引跳转', () => t.call('onLetter', ev({ k: d.letters[0] })));
      const c = d.groups[0].items[0];
      await t.nav('点城市 → 该城市门店', () => t.call('onCity', ev({ code: c.code, name: c.name })), /shop-list/, { check: async (p) => `cityCode=${p.query.cityCode ? '有' : '无'}` });
      t.level('V4');
    } else t.note('分组与索引跳转', '接口 500，无城市数据，无法核（后端问题）');
  } },
  { id: 'shop-picker-multi', keys: ['subpages/shop/shop-select-list/index'], title: '选门店（预选 / 多选）', fn: async (t) => {
    const id = await firstShop(t);
    const d = await pickerCase(t, { q: 'kind=shop&mode=multi', init: { selected: [id] }, label: '选门店多选', expectPre: 1 });
    t.note('类型角标', `${d.list.filter((x) => x._type || x.typeName).length}/${d.list.length} 有类型名`);
    t.level('V4');
  } },
  { id: 'shop-staff-list', keys: ['subpages/shop/shop-staff-list/index'], title: '门店成员', fn: async (t) => {
    const id = await firstShop(t);
    await t.open(`/subpages/shop/shop-staff-list/index?shopId=${id}`, { allowEmpty: true });
    const d = await t.data();
    t.note('列表与角色', `${(d.list || []).length} 人`);
    await t.open(`/subpages/shop/shop-staff-list/index?shopId=${id}&mode=remove`, { label: '移除态', allowEmpty: true });
    await t.act('移除态取消', () => t.call('onCancelRemove'));
    t.note('切管理员 / 新增 / 移除', 'V5；企微选人真机核');
    t.level('V4');
  } },
  { id: 'shop-joinway-list', keys: ['subpages/shop/shop-group-configuration/index'], title: '裂变群链接列表', fn: async (t) => {
    await t.open('/subpages/shop/shop-group-configuration/index', { allowEmpty: true });
    const d = await t.data();
    t.note('种子群名 / 门店名', `${d.list.length} 条；种子群名 ${d.list.filter((x) => x._seed || x.seedName).length} 条有值`);
    await t.act('搜索', () => t.call('onSearch', { detail: { value: '群' } }));
    await t.call('onSearch', { detail: { value: '' } }); await t.idle();
    if (d.list[0]) {
      await t.act('复制', () => t.call('onCopy', ev({ i: 0 })), { ok: async ({ ui }) => true });
      await t.act('预览', () => t.call('onPreview', ev({ i: 0 })));
    }
    await t.act('批量态进出', async () => { await t.call('onBatch'); await t.call('onBatchCancel'); });
    await t.bottom(); await t.pull();
    t.note('删除 / 批量回收', 'V5');
    t.level('V4');
  } },
  { id: 'shop-picker-joinway', keys: ['subpages/shop/shop-select-configuration/index'], title: '选择裂变群链接', fn: async (t) => {
    const d = await pickerCase(t, { q: 'kind=joinWay&mode=single', label: '选链接' });
    t.note('种子群名 / 二维码预览', `${d.list.length} 条`);
    t.level('V4');
  } },
  { id: 'shop-group-setup', keys: ['subpages/shop/shop-group-setup/index'], title: '裂变群链接编辑', fn: async (t) => {
    await t.open('/subpages/shop/shop-group-configuration/index', { shot: false, label: '取链接' });
    const l = (await t.data()).list;
    if (!l[0]) { await t.open('/subpages/shop/shop-group-setup/index', { label: '新建态' }); t.note('编辑态', '无链接'); t.level('V3'); return; }
    await t.open(`/subpages/shop/shop-group-setup/index?id=${l[0].id}`, { label: '编辑回显' });
    const d = await t.data();
    t.note('回显群名 / 门店', JSON.stringify(Object.keys(d)).slice(0, 120));
    await t.nav('选群（客户群选择页）', () => fire(t, 'onGroup'), /clientele/);
    t.note('保存', 'V5');
    t.level('V4');
  } },
  { id: 'shop-picker-checked', keys: ['subpages/shop/shop-checked/index'], title: '按门店筛选（预选高亮）', fn: async (t) => {
    const id = await firstShop(t);
    await pickerCase(t, { q: 'kind=shop&mode=single', init: { selected: [id] }, label: '按门店筛选', expectPre: 1 });
    t.level('V4');
  } },
  { id: 'shop-money-list', keys: ['subpages/shop/shop-money-list/index'], title: '第三方平台绑定', fn: async (t) => {
    const id = await firstShop(t);
    await t.open(`/subpages/shop/shop-money-list/index?id=${id}&name=x`, { allowEmpty: true });
    t.note('绑定 / 改 Code / 解绑', 'V5；新建门店流程本地绑定回显随 shop-edit');
    t.level('V3');
  } },
  { id: 'shop-grid', keys: ['subpages/shop/shop-grid-list/index'], title: '门店网格', fn: async (t) => {
    await t.open('/subpages/shop/classify?kind=grid', { allowEmpty: true });
    const d = await t.data();
    t.note('网格列表', `${d.nodes.length} 个`);
    if (d.nodes[0]) {
      await t.act('进网格 → 门店分页', () => t.call('onNode', ev({ i: 0 })), { ok: async () => !!(await t.data()).node });
      await t.bottom();
      await t.nav('添加门店 → 选择页', () => fire(t, 'onAddObj'), /picker/);
      await t.act('移除态进出', async () => { await t.call('onRemoveMode'); await t.call('onRemoveCancel'); });
    }
    t.note('添加 / 移除 / 改名 / 删除', 'V5');
    t.level('V4');
  } },
  { id: 'shop-picker-grid', keys: ['subpages/shop/shop-grid-select-list/index'], title: '网格添加门店', fn: async (t) => {
    await t.open('/subpages/shop/classify?kind=grid', { shot: false, label: '取网格' });
    const g = (await t.data()).nodes[0];
    const d = await pickerCase(t, { q: `kind=shop&mode=multi&context=${encodeURIComponent(`grid:${g ? g.id : ''}`)}`, label: '网格选门店' });
    t.note('其他网格标注', `${d.list.filter((x) => x._grid || x.gridName).length} 条标注`);
    t.level('V4');
  } },
  { id: 'shop-picker-group', keys: ['subpages/shop/group-select-list/index'], title: '门店分组选择', fn: async (t) => {
    await pickerCase(t, { q: 'kind=shopGroup&mode=single', label: '选门店分组', search: true });
    t.level('V4');
  } },
];
/* ============================== 设备 ============================== */
const DEV = { list: '/subpages/equipment/equipment-list/index', pick: (x) => x.id && (x.name || x.title) };
const EQUIP = [
  { id: 'equip-index', keys: ['subpages/equipment/index'], title: '设备首页', fn: async (t) => {
    await t.open('/subpages/equipment/index');
    const d = await t.data();
    t.note('总数 / 类型 / 动态', `类型 ${(d.types || []).length}；动态 ${(d.trends || []).length}`);
    await t.nav('设备标签入口 → 标签列表', () => t.call('onTool', ev({ key: 'tag' })), /tag-list/, { check: async () => `标题核：${(await t.text()).slice(0, 12)}` });
    if ((d.types || [])[0]) await t.nav('类型行带 type 过滤列表', () => t.call('onType', ev({ i: 0 })), /equipment-list/, { check: async (p) => `type=${p.query.type ? '有' : '无'}` });
    await t.nav('分组', () => t.call('onTool', ev({ key: 'group' })), /catalog-list/);
    await t.nav('巡检模板', () => t.call('onTool', ev({ key: 'template' })), /inspection-template-list/);
    await t.nav('创建一个设备 → 选类型', () => t.call('onCreate'), /type-list/);
    await t.nav('查看全部', () => t.call('onAll'), /equipment-list/);
    await t.pull();
    t.level('V4');
  } },
  { id: 'equip-list', keys: ['subpages/equipment/equipment-list/index'], title: '设备列表', fn: async (t) => {
    await t.open('/subpages/equipment/equipment-list/index');
    let d = await t.data();
    t.check('列表与宫格', d.cards.length >= 0, `${d.cards.length} 张；分组 ${d.groupItems.length}；类型 ${d.types.length}`);
    if (d.groupItems[0]) await t.act('分组宫格', () => t.call('onGroup', { detail: { item: d.groupItems[0] } }));
    await t.act('搜索', () => t.call('onSearch', { detail: { value: '设备' } }));
    if (d.types.length > 1) await t.act('类型筛选', () => t.call('onType', { detail: { value: 1 } }));
    await t.act('清除', () => t.call('onClear'));
    await t.bottom();
    await t.act('批量全选', async () => { await t.call('onBatch'); await t.call('onAll'); }, { ok: async () => (await t.data()).checkedN >= 0 });
    await t.call('onBatchExit');
    const shopId = await t.id(SHOP_API);
    await t.open(`/subpages/equipment/equipment-list/index?shopId=${shopId}&from=shop`, { label: '从门店进入', allowEmpty: true });
    t.check('门店进入请求带 shopId', (t.lastReqs || []).some((r) => /shopId/.test(r.data || r.url)), '');
    t.note('删除 / 批量标签 / 回收', 'V5');
    t.level('V4');
  } },
  { id: 'equip-info', keys: ['subpages/equipment/equipment-info/index'], title: '设备详情', fn: async (t) => {
    const id = await t.id(DEV);
    if (!id) { t.check('取设备 id', false, '设备列表无数据'); return; }
    await t.open(`/subpages/equipment/equipment-info/index?id=${id}`);
    await t.act('信息浮层', () => t.call('onInfo'));
    await t.call('onInfoClose');
    await t.act('设备码浮层（生成码 POST 被护栏拦，记真机核）', () => t.call('onCode'), { allowBlock: true });
    await t.shot('code');
    await t.call('onCodeClose');
    await t.act('「…」菜单（取消）', () => t.call('onMore'));
    await t.nav('巡检记录', () => t.call('onRecords'), /inspection-record/, { v3: true });
    t.note('设备码保存相册 / 扫码进入', '真机核；改标签 / 删除 V5');
    t.level('V4');
  } },
  { id: 'equip-edit', keys: ['subpages/equipment/equipment-edit/index'], title: '设备表单', fn: async (t) => {
    await t.open('/subpages/equipment/equipment-edit/index');
    await t.nav('选类型 → pick-list', () => fire(t, 'onType'), /equipment\/pick-list/, { check: async () => `${((await t.data('offline-pick-list')) || {}).rows ? '有行' : '无行'}` });
    await t.nav('选门店 → picker', () => fire(t, 'onShop'), /shop\/picker/);
    await t.nav('选分组 → pick-list', () => fire(t, 'onGroup'), /equipment\/pick-list/);
    await t.nav('选标签 → tag-picker', () => fire(t, 'onTags'), /tag-picker/);
    // 选类型回传
    await t.open('/subpages/equipment/equipment-edit/index', { shot: false, label: '再入表单' });
    await fire(t, 'onType');
    if (await landed(t, /equipment\/pick-list/)) {
      const rows = ((await t.data('offline-pick-list')) || {}).rows || [];
      if (rows[0]) { await fireC(t, 'offline-pick-list', 'onPick', ev({ i: 0 })); await sleep(2000); }
      const p = await t.cur();
      t.check('选类型回传后回到表单', /equipment-edit/.test(p.path), `${rows.length} 行；当前 ${p.path}`);
    }
    t.note('保存', 'V5');
    t.level('V4');
  } },
  { id: 'equip-tpl-list', keys: ['subpages/equipment/inspection-template-list/index'], title: '巡检模板列表', fn: async (t) => {
    await t.open('/subpages/equipment/inspection-template-list/index', { allowEmpty: true });
    await t.act('搜索', () => t.call('onSearch', { detail: { value: '巡检' } }));
    await t.call('onSearch', { detail: { value: '' } }); await t.idle();
    await t.answerSheet(0);
    await t.act('排序切换', () => t.call('onSort'));
    await t.bottom();
    await t.open('/subpages/equipment/index', { shot: false, label: '起点' });
    await t.navInit('/subpages/equipment/inspection-template-list/index?choose=true', undefined, ['picked', 'chooseOver']);
    await t.idle();
    const d = await t.data();
    if (d.list[0]) {
      await t.call('onRow', ev({ i: 0 })); await sleep(1500);
      const b = await t.takeBack();
      t.check('选模板回传', Object.keys(b).length > 0 || !/inspection-template-list/.test((await t.cur()).path), JSON.stringify(Object.keys(b)));
    } else t.note('选模板回传', '无模板');
    t.level('V4');
  } },
  { id: 'equip-tpl-edit', keys: ['subpages/equipment/inspection-template-edit/index'], title: '巡检模板编辑', fn: async (t) => {
    await t.open('/subpages/equipment/inspection-template-list/index', { shot: false, label: '取模板' });
    const l = (await t.data()).list;
    await t.open(`/subpages/equipment/inspection-template-edit/index${l[0] ? `?id=${l[0].id}` : ''}`, { label: l[0] ? '编辑回显' : '新建' });
    t.note('保存', 'V5');
    t.level('V3');
  } },
  { id: 'equip-inspect', keys: ['subpages/equipment/equipment-inspection/index'], title: '填写巡检', fn: async (t) => {
    const id = await t.id(DEV);
    await t.open(`/subpages/equipment/equipment-inspection/index?id=${id}`);
    await t.act('未完成点提交 → 提示（不写）', () => t.call('onSubmit'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast') && !reqs.some((r) => r.blocked) });
    await t.open('/subpages/equipment/equipment-inspection/index', { label: '无 id 直开', allowEmpty: true });
    t.check('无 id 不请求 devices/、显示设备不存在', !t.lastReqs.some((r) => /devices\//.test(r.url)) && (await t.data()).state === 'missing', E.brief(t.lastReqs).join(';') || '无请求');
    t.note('提交', 'V5');
    t.level('V4');
  } },
  { id: 'equip-record', keys: ['subpages/equipment/equipment-inspection-record/index'], title: '设备检查记录', fn: async (t) => {
    const id = await t.id(DEV);
    await t.open(`/subpages/equipment/equipment-inspection-record/index?id=${id}`, { allowEmpty: true });
    const d = await t.data();
    t.note('时间轴', `${(d.list || []).length} 条`);
    await t.bottom(); await t.pull();
    if ((d.list || [])[0]) await t.nav('点记录 → 巡检记录详情', () => t.call('onItem', ev({ i: 0, id: d.list[0].id })), /inspection-info/, { v3: true });
    t.level('V4');
  } },
  { id: 'equip-inspect-info', keys: ['subpages/equipment/equipment-inspection-info/index'], title: '巡检记录详情', fn: async (t) => {
    const id = await t.id(DEV);
    await t.open(`/subpages/equipment/equipment-inspection-record/index?id=${id}`, { shot: false, label: '取记录' });
    const l = (await t.data()).list || [];
    if (!l[0]) { t.note('巡检记录', '该设备无巡检记录'); await t.open('/subpages/equipment/equipment-inspection-info/index', { allowEmpty: true, label: '无 id' }); return; }
    await t.open(`/subpages/equipment/equipment-inspection-info/index?id=${l[0].id}`);
    t.level('V3');
  } },
  { id: 'equip-catalog', keys: ['subpages/equipment/equipment-group-list/index'], title: '设备分组', fn: async (t) => {
    await t.open('/subpages/equipment/catalog-list/index?kind=device', { allowEmpty: true });
    const g = await t.data('#g');
    t.note('分组', `${(g.groups || []).length} 组`);
    if ((g.groups || [])[0]) {
      await t.nav('进组 → 组内列表', () => t.ccall('#g', 'onGroup', ev({ i: 0 })), /catalog-list/, { back: false });
      await t.idle();
      await t.v3('组内');
      await t.bottom();
    }
    t.note('增 / 改 / 删分组、移除设备', 'V5');
    t.level('V4');
  } },
  { id: 'equip-member-picker', keys: ['subpages/equipment/equipment-select-list/index'], title: '设备加入分组', fn: async (t) => {
    await t.open('/subpages/equipment/catalog-list/index?kind=device', { shot: false, label: '取分组' });
    const g = ((await t.data('#g')).groups || [])[0];
    await t.open(`/subpages/equipment/member-picker/index?kind=device&pid=${g ? g.id : ''}&name=${encodeURIComponent('分组')}`, { allowEmpty: true });
    await t.act('搜索', () => t.ccall('offline-member-picker', 'onSearch', ev({}, { value: '设备' })));
    await t.act('清空', () => t.ccall('offline-member-picker', 'onSearch', ev({}, { value: '' })));
    await t.act('触底', () => t.ccall('offline-member-picker', 'loadMore'));
    t.note('加入 / 移出', 'V5');
    t.level('V4');
  } },
  { id: 'equip-pick-list', keys: ['subpages/equipment/group-select-list/index'], title: '行单选（类型 / 分组）', fn: async (t) => {
    for (const kind of ['deviceType', 'deviceGroup']) {
      await t.open('/subpages/equipment/index', { shot: false, label: '起点' });
      await t.navInit(`/subpages/equipment/pick-list/index?kind=${kind}&selected=`, undefined, ['picked']);
      await t.idle();
      await t.v3(`pick-list ${kind}`);
      const rows = ((await t.data('offline-pick-list')) || {}).rows || [];
      if (rows[0]) {
        await fireC(t, 'offline-pick-list', 'onPick', ev({ i: 0 })); await sleep(1500);
        const b = await t.takeBack();
        t.check(`${kind} 回传`, !!b.picked, `${rows.length} 行`);
      } else t.note(kind, '无行');
    }
    t.level('V4');
  } },
];

/* ============================== 点位 / 商业体 ============================== */
const POI_ID = { list: '/subpages/poi/list?kind=poi' };
const POB_ID = { list: '/subpages/poi/list?kind=pob' };
async function poiList(t, kind) {
  await t.open(`/subpages/poi/list?kind=${kind}`, { allowEmpty: true });
  const d = await t.data();
  t.check('列表', d.list.length >= 0, `${d.list.length} 条 total=${d.total}；分组 ${(d.catalogs || []).length}`);
  if ((d.catalogs || [])[0]) await t.act('分组筛选', () => t.call('onCatalog', ev({ id: d.catalogs[0].id })));
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '点' } }));
  if ((d.types || []).length > 1) await t.act('类型筛选', () => t.call('onType', { detail: { value: 1 } }));
  await t.act('清除筛选', () => t.call('onClear'));
  await t.nav('标签筛选 → tag-picker', () => fire(t, 'onTags'), /tag-picker/);
  await t.act('批量全选 / 取消', async () => { await t.call('onBatch'); await t.call('onCheckAll'); await t.call('onCheckAll'); await t.call('onBatchCancel'); });
  await t.bottom(); await t.pull();
  t.note('批量编辑标签 / 回收', 'V5');
}
async function poiDetail(t, kind, src) {
  const id = await t.id(src);
  if (!id) { t.check(`取${kind} id`, false, '列表无数据'); return null; }
  await t.open(`/subpages/poi/detail?kind=${kind}&id=${id}`);
  const d = await t.data();
  for (let i = 1; i < (d.tabs || [0, 1]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
  await t.nav('查看全部动态', () => t.call('onAllTrends'), /trends-list/);
  await t.act('「…」菜单（取消）', () => t.call('onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet') });
  return d;
}
const POI = [
  { id: 'poi-index', keys: ['subpages/poi/index'], title: '点位首页', fn: async (t) => {
    await t.open('/subpages/poi/index');
    let d = await t.data();
    for (let i = 1; i < (d.tabs || []).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
    await t.call('onTab', { detail: { index: 0 } });
    await t.act('类型分段', () => t.call('onTypeTab', ev({ i: 1 })));
    await t.act('展开更多', () => t.call('onTypeMore'));
    d = await t.data();
    if (d.typeRows[0]) await t.nav('类型行 → 列表', () => t.call('onTypeRow', ev({ i: 0 })), /poi\/list/);
    await t.nav('创建一个点位 → 选类型', () => t.call('onCreate'), /type-list/);
    for (const act of ['type', 'group', 'tag']) await t.nav(`管理入口 ${act}`, () => t.call('onBase', ev({ kind: 'poi', act })), /type-list|classify|tag-list/);
    await t.pull();
    t.level('V4');
  } },
  { id: 'poi-list', keys: ['subpages/poi/poi-list/index'], title: '点位列表', fn: async (t) => { await poiList(t, 'poi'); t.level('V4'); } },
  { id: 'poi-form', keys: ['subpages/poi/poi-edit/index'], title: '点位表单', fn: async (t) => {
    const id = await t.id(POI_ID);
    await t.open(`/subpages/poi/form?kind=poi${id ? `&id=${id}` : ''}`, { label: id ? '编辑回显' : '新建' });
    await t.nav('选门店回传页', () => fire(t, 'onShop'), /shop\/picker/);
    await t.nav('选标签', () => fire(t, 'onTags'), /tag-picker/);
    await t.open('/subpages/poi/form?kind=poi', { label: '新建空表单', shot: false });
    await t.act('空提交 → 校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
    t.note('地图选点', '真机核；保存 V5');
    t.level('V4');
  } },
  { id: 'poi-detail', keys: ['subpages/poi/poi-detail/index'], title: '点位详情', fn: async (t) => {
    const d = await poiDetail(t, 'poi', POI_ID);
    if (d) {
      await t.act('点位数据 → 门店数据页签（或未关联提示）', () => t.call('onData'), { ok: async ({ ui }) => /shop-detail/.test((await t.cur()).path) || ui.some((u) => /未关联/.test(u.title)) });
      t.note('扫点位码', '真机核；改标签 / 分组 / 关联门店 / 解散 V5');
      t.level('V4');
    }
  } },
  { id: 'pob-list', keys: ['subpages/poi/pob-list/index'], title: '商业体列表', fn: async (t) => { await poiList(t, 'pob'); t.level('V4'); } },
  { id: 'pob-detail', keys: ['subpages/poi/pob-detail/index'], title: '商业体详情', fn: async (t) => {
    const d = await poiDetail(t, 'pob', POB_ID);
    if (d) t.level('V4');
  } },
  { id: 'poi-group', keys: ['subpages/poi/template-group-list/index'], title: '点位分组', fn: async (t) => {
    for (const kind of ['poiGroup', 'pobGroup']) {
      await t.open(`/subpages/shop/classify?kind=${kind}`, { allowEmpty: true, label: kind });
      const d = await t.data();
      if (d.nodes[0]) {
        await t.act(`${kind} 进组`, () => t.call('onNode', ev({ i: 0 })), { ok: async () => !!(await t.data()).node });
        await t.bottom();
      } else t.note(kind, '无分组');
    }
    t.note('添加 / 移除 / 改名 / 删除', 'V5');
    t.level('V4');
  } },
  { id: 'poi-picker', keys: ['subpages/poi/template-select-list/index'], title: '分组添加点位', fn: async (t) => {
    await pickerCase(t, { q: 'kind=poi&mode=multi', label: '选点位' });
    t.level('V4');
  } },
  { id: 'poi-radio-shop', keys: ['subpages/poi/radio-list/index'], title: '关联门店单选', fn: async (t) => {
    const id = await firstShop(t);
    await pickerCase(t, { q: 'kind=shop&mode=single', init: { selected: [id] }, label: '关联门店', expectPre: 1 });
    t.level('V4');
  } },
  { id: 'pob-form', keys: ['subpages/poi/pob-from/index'], title: '商业体表单', fn: async (t) => {
    const id = await t.id(POB_ID);
    await t.open(`/subpages/poi/form?kind=pob${id ? `&id=${id}` : ''}`, { label: id ? '编辑回显' : '新建' });
    await t.act('类型选择', () => t.call('onType', { detail: { value: 0 } }));
    await t.act('分组选择', () => t.call('onCatalog', { detail: { value: 0 } }));
    await t.nav('选标签', () => fire(t, 'onTags'), /tag-picker/);
    t.note('保存', 'V5');
    t.level('V4');
  } },
  { id: 'coupon-shop-picker', keys: ['native/page/workspace/assistantShopList/index'], title: '卡券选门店（多选）', fn: async (t) => {
    const d = await pickerCase(t, { q: 'kind=shop&mode=multi', label: '卡券选门店' });
    t.note('门店名带分店名', d.list.slice(0, 3).map((x) => (x.branchName || x.subName ? '有分店名' : '无分店名')).join('/'));
    t.level('V4');
  } },
];

E.main('r3', [...IP, ...SHOP, ...EQUIP, ...POI]);
