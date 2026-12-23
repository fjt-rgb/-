/**
 * 门店详情（原 src/subpages/shop/shop-detail + 数据版 shop-info 合并）?id=&fixSellerId=&tab=main|biz|data|set&scene=
 * 页签：门店 / 经营 / 数据 / 设置
 * 界面复刻原 firstChild / typeList / managerList（门店数据大数字、标签实底、多渠道彩卡、设置项独立卡片）
 * 重构：门店页签加位置卡（地址、导航、联系人；省市区对象取 name，修「[object Object]」）；「门店数据 ›」页内切 Tab；数据·基础改本门店统计；群数据按群取值并跳群详情；
 *      任务子页签：当前企业、本门店、近 30 天（原写死测试企业 wwa0eca081a49d28e9 与 2024 日期），去掉点击；达人 / 采购按 A15 隐藏；成员 ⊕ 后管理员 = 原管理员 ∩ 新成员，⊖ 进成员页删除态；
 *      所有 PUT 取全量 → classify.merge；fixSellerId 为空回落当前企业
 */
const svc = require('../../../services/shop');
const { openPage, go } = require('../../../utils/nav');
const { toast, formatDate } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { R, isAdmin, pickStaffs } = require('../lib');

const F = 'https://fbbc.cdn.bcebos.com';
const M = 'https://feibingassets.cdn.bcebos.com/images/connect';
const KEYS = ['main', 'biz', 'data', 'set'];
const TABS = [
  { title: '门店', icon: `${F}/20250408/d15157789f3b4cb2a27f24f0e73df901.png`, selectedIcon: `${F}/20250408/2e43b016db1c4c9399845a17ff8d523b.png` },
  { title: '经营', icon: `${F}/20250408/d15157789f3b4cb2a27f24f0e73df901.png`, selectedIcon: `${F}/20250408/2e43b016db1c4c9399845a17ff8d523b.png` },
  { title: '数据', icon: `${F}/20250408/e562859410a24b6c8dd45f1cc81db039.png`, selectedIcon: `${F}/20250408/e479f70eccc6426abea941446eb4be9f.png` },
  { title: '设置', icon: `${F}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${F}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];
/** 经营入口（A15：达人管理、采购隐藏） */
const BIZ = [
  {
    title: '门店经营',
    items: [
      { title: '客户管理', icon: `${M}/%E7%A7%81%E5%9F%9F%E7%AE%A1%E7%90%86.png`, url: '/subpages/customer/customer-list/index?shopId=' },
      { title: '素材管理', icon: `${M}/%E7%89%A9%E6%96%99%E7%AE%A1%E7%90%86.png`, url: '/subpages/content/material-list?shopId=' },
      { title: '活动管理', icon: `${M}/%E6%B4%BB%E5%8A%A8%E7%AE%A1%E7%90%86.png`, url: '/subpages/activitys/activitys-list-two/index?shopId=' },
      { title: '订单管理', icon: `${M}/%E8%AE%A2%E5%8D%95%E7%AE%A1%E7%90%86.png`, url: '/pages/subpackage/transaction/new-list/index?shopId=' },
      { title: '卡券管理', icon: `${M}/%E5%8D%A1%E5%88%B8%E7%AE%A1%E7%90%86.png`, url: '/pages/subpackage/coupons/coupon-list/index?shopId=' },
    ],
  },
  {
    title: '门店管理',
    items: [
      { title: '员工管理', icon: `${M}/%E5%91%98%E5%B7%A5%E7%AE%A1%E7%90%86.png`, staff: true },
      { title: '任务管理', icon: `${M}/%E4%BB%BB%E5%8A%A1%E6%A0%87%E7%AD%BE.png`, url: '/subpages/task/task-list/index?shopId=' },
      { title: '设备管理', icon: `${M}/%E8%AE%BE%E5%A4%87%E7%AE%A1%E7%90%86.png`, url: '/subpages/equipment/equipment-list/index?shopId=' },
      { title: '商品管理', icon: `${M}/%E5%95%86%E5%93%81%E7%B1%BB%E5%9E%8B.png`, url: '/subpages/product/product-list-new/index?shopId=' },
    ],
  },
];
/** 设置页签各项（原 managerList，图标沿用原 CDN） */
const SET_ITEMS = [
  { key: 'group', name: '门店分组', note: '设置门店分组更好细分门店', icon: `${M}/%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png` },
  { key: 'tags', name: '门店标签管理', note: '设置门店标签精细化管理门店', icon: `${M}/%E9%97%A8%E5%BA%97%E6%A0%87%E7%AD%BE.png` },
  { key: 'org', name: '门店架构管理', note: '设置门店的管理组织架构', icon: `${M}/%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86%E6%9E%B6%E6%9E%84.png` },
  { key: 'chats', name: '门店裂变群配置', note: '配置门店内部协同群', icon: `${M}/%E5%AE%A2%E6%88%B7%E7%BE%A4%E6%A8%A1%E7%89%88.png` },
  { key: 'money', name: '第三方平台绑定', note: '门店第三方平台信息绑定', icon: `${M}/%E5%AA%92%E4%BD%93%E7%9F%A9%E9%98%B5.png` },
];
const SET_HANDLERS = { group: 'onGroup', tags: 'onTags', org: 'onOrg', chats: 'onChats', money: 'onMoney' };
const HOURS = Array.from({ length: 24 }, (_, i) => `${i < 10 ? '0' : ''}${i}:00`);
const BASIC = [
  ['all_nums', '企微总客户数'], ['user_lost_nums_all', '流失总客户数'], ['group_customers', '客户群人数'], ['group_nums', '客户群总数'],
  ['', '今日新增'], ['', '今日新增（飞冰）'], ['lx_add_nums_1', '昨日新增'], ['add_nums_fb1', '昨日新增（飞冰）'],
  ['lx_add_nums_7', '7日新增'], ['add_nums_fb7', '7日新增（飞冰）'], ['lx_add_nums_30', '30日新增'], ['add_nums_fb30', '30日新增（飞冰）'],
];
const YESTERDAY = [
  ['h5visit_nums', '扫码人数'], ['h5visit_nums_new', '新扫码数'], ['add_nums', '新增客户'], ['lost_nums', '流失客户'],
  ['h5visit_times', '扫码次数'], ['group_customers_news_1', '新增群客户', 'group_customers_news'], ['group_customers_lost_1', '流失群客户', 'group_customers_lost'],
];

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
function dayStr(offset, h, m) {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return `${formatDate(d, 'YYYY-MM-DD')} ${pad(h)}:${pad(m)}`;
}
/** YYYY-MM-DD，offset 天后（原 getOffsetDate） */
function offDay(offset) { const d = new Date(); d.setDate(d.getDate() + offset); return formatDate(d, 'YYYY-MM-DD'); }
function offDays(from, to) { const a = []; for (let i = from; i <= to; i += 1) a.push(offDay(i)); return a; }
/** 原 shop-info「客户数据」折线 common_seller_stat 指标（原第 5 项「扫码人数」误取 lost_nums → h5visit_nums） */
const TREND = [['新增数', 'add_nums'], ['流失数', 'lost_nums'], ['客户总数', 'seller_add_nums'], ['流失总数', 'seller_lost_nums'], ['扫码人数', 'h5visit_nums']];
/** 服务站门店的四级架构节点（原 tags.find(metadata.grade == '4')） */
function level4Of(shop) { const t = ((shop && shop.tags) || []).find((x) => x.metadata && String(x.metadata.grade) === '4'); return t ? t.id : ''; }
function ratio(v) { return v === undefined || v === null || v === '' ? null : Number(v); }

Page({
  data: {
    denied: false,
    tabs: TABS,
    current: 0,
    key: 'main',
    id: '',
    fixSellerId: '',
    state: 'loading',
    shop: {},
    region: '-',
    loc: {},
    platformsTop: [],
    setItems: SET_ITEMS,
    setValues: {},
    typeName: '',
    shopTags: [],
    orgText: '',
    groupName: '',
    members: [],
    adminMap: {},
    memberCount: 0,
    corp: '',
    defaultAvatar: 'https://feibingassets.cdn.bcebos.com/icon/defaultAvatar.svg',
    platforms: [],
    stat: null,
    trends: [],
    trendsState: 'loading',
    biz: BIZ,
    qrcode: '',
    qy: true,
    // 数据页签
    dataTabs: ['基础', '渠道', '群数据', '任务'],
    dataIndex: 0,
    basic: [],
    basicState: 'idle',
    visitType: 0,
    visit: { x: HOURS, series: [], state: 'idle' },
    yesterday: [],
    trendNames: TREND.map((t) => t[0]),
    trend: { date: 0, target: 0, x: [], series: [], state: 'idle' },
    task: null,
    taskState: 'idle',
    contacts: [],
    contactsState: 'idle',
    groups: [],
    groupsState: 'idle',
  },

  async onLoad(q) {
    let { id = '', fixSellerId = '' } = q;
    let openedFromShopCode = false;
    this.setData({ qy: isQy() });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (q.scene) {
      // 小程序码：scene → bc configs value「id=…&fixSellerId=…」
      try {
        const res = await svc.sceneQuery(decodeURIComponent(q.scene));
        const kv = {};
        String((res.data && res.data.value) || '').split('&').forEach((p) => { const [k, v] = p.split('='); if (k) kv[k] = v; });
        id = kv.id || id; fixSellerId = kv.fixSellerId || fixSellerId;
        const entry = wx.getEnterOptionsSync ? wx.getEnterOptionsSync() : {};
        openedFromShopCode = !!kv.id && [1047, 1048, 1049].includes(entry.scene);
      } catch (e) { /* 走下方错误态 */ }
    }
    if (fixSellerId === 'undefined') fixSellerId = '';
    const tabKey = q.tab || (q.tabCurrent === '2' ? 'data' : 'main');
    const current = Math.max(0, KEYS.indexOf(tabKey));
    this.id = id;
    this.fixSellerId = fixSellerId;
    this.setData({ id, fixSellerId, current, key: KEYS[current], qrcode: `subpages/shop/shop-detail/index?id=${id}${fixSellerId ? `&fixSellerId=${fixSellerId}` : ''}` });
    if (!id) { this.setData({ state: 'gone' }); return; }
    svc.types().then((types) => {
      this.types = types;
      if (this.shop) this.setData({ typeName: svc.typeName(types, this.shop.type) });
    });
    if (openedFromShopCode) svc.recordMiniAppQrVisit(id, fixSellerId).catch(() => {});
    await this.load();
  },
  onShow() {
    if (this.dirty) { this.dirty = false; this.load(); }
  },
  onPullDownRefresh() {
    if (this.data.denied || !this.id) { wx.stopPullDownRefresh(); return; }
    const jobs = [this.load()];
    if (this.data.key === 'main') jobs.push(this.loadTrends());
    if (this.data.key === 'data') {
      this.dataLoaded = {};
      jobs.push(this.loadData());
    }
    Promise.all(jobs).finally(() => wx.stopPullDownRefresh());
  },

  async load() {
    try {
      const { data: shop } = await svc.get(this.id, this.fixSellerId, { silent: true });
      this.shop = shop;
      const r = svc.classify.read(shop);
      const loc = shop.location || {};
      const nm = (v) => (v && typeof v === 'object' ? v.name : v) || '';
      const admins = shop.wxStaffs || [];
      const adminMap = {};
      admins.forEach((a) => { adminMap[a.id] = true; });
      // 成员 = 管理员 ∪ 店员（展示前 8 个）
      const seen = {};
      const members = admins.concat(shop.wxEmployees || []).filter((m) => (seen[m.id] ? false : (seen[m.id] = true)));
      const binding = svc.parseJSON(shop.metadata && shop.metadata.thirdBinding, []) || [];
      const platforms = binding.map((b) => ({ ...b, ...(svc.PLATFORMS.find((p) => p.code === String(b.code)) || {}), thirdCode: b.thirdCode }));
      const province = nm(loc.province) || nm(shop.province);
      const city = nm(loc.city) || nm(shop.city);
      const area = nm(loc.area) || nm(shop.area);
      const shopTags = r.shopTags;
      const orgText = r.orgNodes.map((t) => t.name).join('/');
      const groupName = r.customTag ? r.customTag.name : '';
      const chats = (shop.wxGroupChats || []).length;
      this.setData({
        shop, state: 'ready',
        region: [province, city, area].filter(Boolean).join('-') || '-',
        // 位置卡只收字符串字段（原 location 省市区是 {code,name} 对象）
        loc: { address: loc.address || '', province, city, area, longitude: loc.longitude, latitude: loc.latitude },
        typeName: svc.typeName(this.types, shop.type),
        shopTags, orgText, groupName,
        members: members.slice(0, 8),
        memberCount: members.length,
        adminMap,
        // ww-open-data 的 corpid 取企微企业 id（同门店模块 _corp：seller.eid 优先，回落 seller.id）
        corp: (shop.seller && (shop.seller.eid || shop.seller.id)) || '',
        platforms,
        platformsTop: platforms.slice(0, 3),
        setValues: {
          group: groupName || '未设置',
          tags: shopTags.length ? `${shopTags.length}个标签` : '未设置',
          org: orgText || '未配置',
          chats: chats ? `已关联${chats}个群聊` : '未关联',
          money: platforms.length ? `已绑定${platforms.length}个` : '未绑定',
        },
      });
      this.loadMemberProfiles(members);
      if (this.data.key === 'main') {
        this.loadStat(shop);
        if (!this.mainVisited) {
          this.mainVisited = true;
          this.loadTrends();
        }
      } else if (this.data.key === 'data') {
        return this.loadData();
      }
    } catch (e) {
      if (this.data.state === 'ready') return;
      this.setData({ state: e && e.statusCode === 404 ? 'gone' : 'error' });
    }
  },

  /** 成员头像与真实姓名：按成员 userid 取员工档案（企微同步），取不到静默用默认图 */
  async loadMemberProfiles(members) {
    const ids = members.map((m) => m.id).filter(Boolean);
    if (!ids.length) return;
    try {
      const map = await svc.staffProfiles(ids);
      if (!map || !Object.keys(map).length) return;
      this.setData({
        members: this.data.members.map((m) => {
          const p = map[m.id];
          if (!p) return m;
          return { ...m, avatar: p.avatar || m.avatar || '', realName: p.name || m.realName || '' };
        }),
      });
    } catch (e) { /* 头像缺失不影响列表 */ }
  },

  /** 门店数据：服务站类型走 level4 统计（原逻辑），其它按 shopId */
  async loadStat(shop) {
    try {
      const level4 = shop.type === 'SERVICE_STATION' ? level4Of(shop) : '';
      const rows = level4
        ? await svc.statRows('vinci_shop_level4_rpt_fb_customer_stat', { level4 }, this.fixSellerId)
        : await svc.statRows('rpt_daily_shop_data_stat', { shopId: shop.id }, this.fixSellerId);
      this.setData({ stat: rows[0] || {} });
    } catch (e) { this.setData({ stat: {} }); }
  },

  async loadTrends() {
    if (!this.data.trends.length) this.setData({ trendsState: 'loading' });
    try {
      const res = await svc.footprints('task_v2', this.id, 10);
      this.setData({ trends: res.data || [], trendsState: 'ready' });
    } catch (e) { this.setData({ trendsState: 'error' }); }
  },
  onAllTrends() { go(`/compon/trends-list/index?targetType=task_v2&id=${this.id}`); },

  onTab(e) {
    const current = e.detail.index;
    this.setData({ current, key: KEYS[current] });
    if (KEYS[current] === 'data') this.loadData();
    if (KEYS[current] === 'main' && this.data.state === 'ready' && !this.mainVisited) {
      this.mainVisited = true;
      this.loadStat(this.shop);
      this.loadTrends();
    }
  },
  /** 「门店数据 ›」页内切 Tab（原 redirectTo 本页） */
  onToData() { this.onTab({ detail: { index: 2 } }); },

  /* ---------- 右上「…」 ---------- */
  onMore() {
    const on = this.data.shop.status === 'PUBLISHED';
    wx.showActionSheet({
      itemList: [on ? '下架' : '上架', '编辑', '删除'],
      success: (r) => [() => this.toggleStatus(on), () => this.onEdit(), () => this.onRemove()][r.tapIndex](),
    });
  },
  toggleStatus(on) {
    wx.showModal({
      title: on ? '确认下架此门店？' : '确认上架此门店？',
      content: on ? '下架此门店将会失效' : '上架后门店恢复正常使用',
      confirmColor: on ? '#ff4d4f' : '#13c2c2',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中', mask: true });
        try {
          await svc.save(this.id, { fields: { status: on ? 'TRASHED' : 'PUBLISHED' } }, this.fixSellerId);
          this.emitSaved();
          wx.hideLoading(); toast('操作成功', 'success'); this.load();
        } catch (e) { wx.hideLoading(); }
      },
    });
  },
  onEdit() {
    wx.navigateTo({
      url: `${R.edit}?id=${this.id}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`,
      events: {
        saved: () => {
          this.dirty = true;
          this.emitSaved();
        },
      },
    });
  },
  emitSaved() {
    const channel = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (channel) channel.emit('saved');
  },
  onRemove() {
    wx.showModal({
      title: '确认删除此门店？', content: '删除后相应门店将会永久失效', confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '删除中...', mask: true });
        try {
          await svc.remove(this.id);
          this.emitSaved();
          wx.hideLoading(); toast('删除成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { wx.hideLoading(); }
      },
    });
  },

  /* ---------- 经营 ---------- */
  onBiz(e) {
    const { g, i } = e.currentTarget.dataset;
    const it = BIZ[g].items[i];
    if (it.staff) { this.onStaff(); return; }
    go(`${it.url}${this.id}`);
  },

  /* ---------- 门店数据格子（原：员工数 → 成员页，客户数 → 客户列表，群人数 → 客户群列表） ---------- */
  onCustomers() { go(`/subpages/customer/customer-list/index?shopId=${this.id}`); },
  onGroupChats() { return this.onChats(); },

  /* ---------- 设置 ---------- */
  onSetItem(e) { const fn = SET_HANDLERS[e.currentTarget.dataset.key]; if (fn) this[fn](); },
  onStaff() { this.dirty = true; go(`${R.staff}?shopId=${this.id}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`); },
  onStaffRemove() { this.dirty = true; go(`${R.staff}?shopId=${this.id}&mode=remove${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`); },
  async onStaffAdd() {
    const shop = this.shop || {};
    const cur = (shop.wxStaffs || []).concat(shop.wxEmployees || []).map((m) => m.id);
    const users = await pickStaffs(cur, true);
    if (!users) return;
    wx.showLoading({ title: '保存中', mask: true });
    try {
      // 管理员 = 原管理员 ∩ 新成员（原写 wxStaffs: [] 清空管理员）
      await svc.save(this.id, { members: users }, this.fixSellerId);
      wx.hideLoading(); toast('操作成功', 'success'); this.load();
    } catch (e) { wx.hideLoading(); }
  },
  async onGroup() {
    const cur = svc.classify.read(this.shop || {}).customTag;
    const list = await openPage(`${R.picker}?kind=shopGroup&mode=single`, { selected: cur ? [cur] : [] }).catch(() => null);
    if (!list) return;
    await this.savePatch({ customTag: list[0] || null });
  },
  async onTags() {
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('选择门店标签')}`, {
      selected: this.data.shopTags, searchParams: { categoryCode: 'SHOP_TAG', type: 'SHOP_TAG' },
    }).catch(() => null);
    if (!res) return;
    await this.savePatch({ shopTags: res.list || [] });
  },
  async onOrg() {
    const cur = svc.classify.read(this.shop || {}).orgNodes;
    const list = await openPage(`${R.classify}?kind=org&mode=select`, { selected: cur.slice(-1) }).catch(() => null);
    if (!list) return;
    const node = list[0];
    // 节点连同祖先一起写入（展示为「一级/二级/三级」）
    await this.savePatch({ orgNodes: node ? (node.path || []).concat([node]).map((n) => ({ id: n.id, name: n.name, metadata: n.metadata || {} })) : [] });
  },
  async savePatch(patch) {
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await svc.save(this.id, patch, this.fixSellerId);
      this.emitSaved();
      wx.hideLoading(); toast('操作成功', 'success'); this.load();
    } catch (e) { wx.hideLoading(); }
  },
  onChats() {
    const shop = this.shop || {};
    this.dirty = true;
    openPage(`/pages/subpackage/groupchat/groupchat-list/index?id=${this.id}&name=${encodeURIComponent(shop.name || '')}&type=GROUP_CHAT_JOIN_WAY`, {
      shopInfo: shop, selectedList: (shop.wxGroupChats || []).map((g) => g.id), metadata: shop.metadata || {},
    }).catch(() => {});
  },
  onMoney() {
    this.dirty = true;
    go(`${R.money}?id=${this.id}&name=${encodeURIComponent(this.data.shop.name || '')}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`);
  },

  /* ---------- 数据 ---------- */
  onDataTab(e) { this.setData({ dataIndex: e.currentTarget.dataset.i }); this.loadData(); },
  loadData() {
    if (this.data.state !== 'ready') return Promise.resolve();
    this.dataLoaded = this.dataLoaded || {};
    const i = this.data.dataIndex;
    if (this.dataLoaded[i]) return Promise.resolve();
    this.dataLoaded[i] = true;
    if (i === 0) return Promise.all([this.loadBasic(), this.loadVisit(), this.loadTrend(), this.loadYesterday()]);
    if (i === 1) return this.loadContacts();
    if (i === 2) return this.loadGroups();
    return this.loadTask();
  },
  retryData() { this.dataLoaded = {}; this.loadData(); },
  async loadBasic() {
    this.setData({ basicState: 'loading' });
    try {
      const name = (this.shop && this.shop.name) || '';
      const rows = await svc.shopCustomerStats({ shopName: name, shopStatus: 'PUBLISHED' }, this.fixSellerId);
      const s = rows[0] || {};
      this.setData({ basic: BASIC.map(([k, n]) => ({ n, v: k ? (s[k] || 0) : '-' })), basicState: 'ready' });
    } catch (e) { this.setData({ basicState: 'error' }); }
  },
  /** 实时访问：今天 / 1 天前 / 7 天前按小时（统计路径段为门店 id，同原逻辑） */
  async loadVisit() {
    const rows = this.visitRows = Array(3);
    this.setData({ 'visit.state': 'loading', 'visit.notice': '', 'visit.canRetry': false });
    const now = new Date();
    const periods = [
      [0, `${formatDate(now, 'YYYY-MM-DD')} ${pad(now.getHours())}:${pad(now.getMinutes())}`],
      [-1, dayStr(-1, 23, 59)],
      [-7, dayStr(-7, 23, 59)],
    ];
    const results = await Promise.allSettled(periods.map(async ([off, endDate], i) => {
      const data = await svc.statRows('h5visit_stat_instant', { startDate: dayStr(off, 0, 0), endDate }, this.id);
      if (rows !== this.visitRows) return;
      rows[i] = data;
      this.paintVisit();
      this.setData({ 'visit.notice': '正在加载其余时段' });
    }));
    if (rows !== this.visitRows) return;
    const missing = results.filter((result) => result.status === 'rejected').length;
    this.setData({
      'visit.state': missing === periods.length ? 'error' : 'ready',
      'visit.notice': missing && missing < periods.length ? '部分时段加载失败，点击重试' : '',
      'visit.canRetry': missing > 0,
    });
  },
  paintVisit() {
    const key = this.data.visitType ? 'uv' : 'pv';
    const nowH = new Date().getHours();
    const byHour = (rows, limit) => HOURS.slice(0, limit).map((h) => {
      const r = rows.find((x) => formatDate(x.stat_date, 'HH:mm') === h);
      return r ? Number(r[key]) || 0 : 0;
    });
    const names = ['当前', '1天前', '7天前'];
    this.setData({
      'visit.series': this.visitRows.flatMap((rows, i) => [
        { name: names[i], data: byHour(rows, i === 0 ? nowH + 1 : 24), color: i },
      ]),
      'visit.state': 'ready',
    });
  },
  retryVisit() { if (this.data.visit.canRetry) this.loadVisit(); },
  onVisitType(e) {
    this.setData({ visitType: e.detail.index });
    if (this.data.visit.state === 'ready') this.paintVisit();
  },
  async loadYesterday() {
    try {
      // 原取企业级数据；改为本门店：按 shopId 过滤（字段口径待 B1 确认）
      const rows = await svc.statRows('vinci_connect_operate_data', { shopId: this.id }, this.fixSellerId);
      const s = rows[0] || {};
      const fmt = (v) => (v === null ? '-' : `${v}%`);
      this.setData({
        yesterday: YESTERDAY.map(([k, n, base]) => {
          const b = base || k;
          const r = [ratio(s[`${b}_1_ratio`]), ratio(s[`${b}_7_ratio`]), ratio(s[`${b}_30_ratio`])];
          return { n, v: s[k] || 0, r: r.map((x) => ({ t: fmt(x), up: x !== null && x >= 0 })) };
        }),
      });
    } catch (e) { this.setData({ yesterday: [] }); }
  },
  async loadContacts() {
    this.setData({ contactsState: 'loading' });
    try {
      const rows = await svc.statRows('rpt_shop_contact_data_stat', { shopId: this.id }, this.fixSellerId);
      rows.sort((a, b) => (b.lx_add_nums_1 || 0) - (a.lx_add_nums_1 || 0));
      this.setData({ contacts: rows, contactsState: rows.length ? 'ready' : 'empty' });
    } catch (e) { this.setData({ contactsState: 'error' }); }
  },
  async loadGroups() {
    this.setData({ groupsState: 'loading' });
    const level4 = this.shop && this.shop.type === 'SERVICE_STATION' ? level4Of(this.shop) : '';
    if (level4) { this.groupPage = 0; this.groupDone = false; return this.loadRelateGroups(level4, true); }
    try {
      const sid = svc.sid(this.fixSellerId);
      const rows = await svc.statRows('ads_shop_qw_group_cust_day', { statDate: formatDate(Date.now() - 86400000, 'YYYY-MM-DD'), shopId: this.id, fixSellerId: sid }, this.fixSellerId);
      rows.sort((a, b) => (b.lx_group_user_nums_yd || 0) - (a.lx_group_user_nums_yd || 0));
      this.setData({ groups: rows, groupsState: rows.length ? 'ready' : 'empty' });
    } catch (e) { this.setData({ groupsState: 'error' }); }
  },
  /** 服务站门店（有四级架构节点）：群关联统计 rpt_shop_group_relate_stat 分页 20，触底续页（原 shop-info getGroupList） */
  async loadRelateGroups(level4, reset) {
    if (this.groupBusy || (!reset && this.groupDone)) return;
    this.groupBusy = true;
    try {
      const d = await svc.stat('rpt_shop_group_relate_stat', { level4, ext: { query: { page: { pageNumber: this.groupPage, pageSize: 20 } } } }, this.fixSellerId);
      const rows = Array.isArray(d) ? d : ((d && d.list) || []);
      const groups = (reset ? [] : this.data.groups).concat(rows);
      this.groupPage += 1;
      this.groupDone = !rows.length || groups.length >= ((d && d.total) || groups.length);
      this.setData({ groups, groupsState: groups.length ? 'ready' : 'empty' });
    } catch (e) { if (reset) this.setData({ groupsState: 'error' }); }
    this.groupBusy = false;
  },
  onReachBottom() {
    const level4 = this.shop && this.shop.type === 'SERVICE_STATION' ? level4Of(this.shop) : '';
    if (this.data.key === 'data' && this.data.dataIndex === 2 && level4) this.loadRelateGroups(level4, false);
  },
  /** 群卡跳群详情（原 shop-info 跳 groupchat-detail?id=&fixSellerId=；shop-detail 原跳 undefined 地址） */
  onGroupCard(e) {
    const g = this.data.groups[e.currentTarget.dataset.i];
    const gid = g && (g.group_id || g.id);
    if (gid) go(`/subpages/customer/groupchat-detail/index?id=${gid}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`);
  },
  /** 客户数据折线（原 shop-info getEchartState）：common_seller_stat 近 7 / 30 天、按 stat_date 对齐 */
  async loadTrend() {
    const request = this.trendRequest = {};
    this.setData({ 'trend.state': 'loading' });
    const n = this.data.trend.date ? 30 : 7;
    try {
      const rows = await svc.statRows('common_seller_stat', { startDate: offDay(-n), endDate: offDay(-1), shopEid: this.id }, this.fixSellerId);
      if (request !== this.trendRequest) return;
      this.trendRows = rows;
      this.paintTrend();
    } catch (e) {
      if (request === this.trendRequest) this.setData({ 'trend.state': 'error' });
    }
  },
  paintTrend() {
    const n = this.data.trend.date ? 30 : 7;
    const [name, key] = TREND[this.data.trend.target];
    const x = offDays(-n, -1);
    const rows = this.trendRows || [];
    const data = x.map((day) => { const r = rows.find((it) => it.stat_date === day); return r ? Number(r[key]) || 0 : 0; });
    this.setData({ 'trend.x': x.map((day) => day.slice(5)), 'trend.series': [{ name, data, color: 0 }], 'trend.state': 'ready' });
  },
  onTrendDate(e) { this.setData({ 'trend.date': e.detail.index }); this.loadTrend(); },
  onTrendTarget(e) {
    this.setData({ 'trend.target': e.detail.index });
    if (this.data.trend.state === 'ready') this.paintTrend();
  },
  /** 任务子页签：rpt_shop_task_stat（原写死企业 wwa0eca081a49d28e9、shop_eid 与 2024-10-17~11-16 → 当前 / 跨企业门店所属企业、本门店、近 30 天） */
  async loadTask() {
    this.setData({ taskState: 'loading' });
    try {
      const rows = await svc.statRows('rpt_shop_task_stat', { startDate: offDay(-30), endDate: offDay(-1), shopStatus: 'PUBLISHED', shop_eid: this.id }, this.fixSellerId);
      const task = rows[0] || null;
      this.setData({ task, taskState: task ? 'ready' : 'empty' });
    } catch (e) { this.setData({ taskState: 'error' }); }
  },
});
