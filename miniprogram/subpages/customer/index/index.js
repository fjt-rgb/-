/**
 * 客户枢纽（原 src/subpages/customer/index，InfoPage 三页签 客户 / 客户群 / 管理）
 * 复刻原版：info-shell 橙色头 + 头卡（图标、标题、简介）+ 底部图片 Tab；首次骨架、之后静默刷新；单卡失败可重试
 * B1：今日新增（飞冰）、共有群客户、活跃客户群数无接口，恢复格子显示「—」（原版写死 - / 26）
 * 两页动态分别请求，点动态按目标类型跳客户画像 / 群详情
 */
const svc = require('../../../services/customer');
const cnet = require('../../../services/cnet');
const { getSellerId } = require('../../../utils/seller');
const { go, openPage } = require('../../../utils/nav');
const { day, days, short, formatDate } = require('../lib/date');
const { BUILTIN_TYPES } = require('../lib/consts');
const { canManage } = require('../lib/me');

const IMG = 'https://feibingassets.cdn.bcebos.com/images/connect/';
const CDN = 'https://fbbc.cdn.bcebos.com';
const TABS = [
  { title: '客户', icon: `${CDN}/20240219/74f62308f18c4b8ab48a2b3772072abe.png`, selectedIcon: `${CDN}/20240219/5070be7d9cbe4f4a82df4dfd03a1b431.png` },
  { title: '客户群', icon: `${CDN}/20240219/3a8baa2e794b4fa4b47817810c63befd.png`, selectedIcon: `${CDN}/20240219/ab41618222884d6dba64423498e179d7.png` },
  { title: '管理', icon: `${CDN}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];
const HEROES = [
  { title: '客户', icon: `${CDN}/20240218/80bb3d74ee2c44f4a8f49ec5a2c11f96.png`, desc: '品牌一站式管理客户多维度信息的统一入口。快速管理和了解客户资源情况，为客户运营提供清晰的主数据等完整画像。' },
  { title: '客户群', icon: `${CDN}/20240218/aa0c0c1c88744829b028c140c0d92ee9.png`, desc: '企业微信外部客户群是最主要的私域运营阵地，我们提供一站式的客户群管理能力。' },
  {},
];
const CUST_TAG_ICON = `${IMG}%E5%AE%A2%E6%88%B7%E6%A0%87%E7%AD%BE.png`;
const GROUP_METRICS = ['社群新增', '社群总数', '社群留存', '社群流失', '社群留存总数', '社群流失客户总数'];
const GROUP_KEYS = ['group_customers_news', 'group_users_news_all', 'group_customers_retain', 'group_customers_lost', 'group_customers_retain_all', 'group_customers_lost_all'];
const TYPE_ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg';
const MENUS = [
  { key: 'type', title: '客户类型管理', desc: '通过定义不同的客户类型，我们可以根据场景使用对应类型的客户进行业务管理', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
  { key: 'tag', title: '客户标签管理', desc: '企业客户标签由管理员或一级管理规则的负责人配置。配置后，企业成员可以对客户打企业客户标签', icon: `${IMG}%E5%AE%A2%E6%88%B7%E6%A0%87%E7%AD%BE.png`, url: '/pages/subpackage/tag/tag-list/index?type=CUSTOMER_TAG' },
  { key: 'group', title: '客户群分组管理', desc: '通过定义不同的场景分组，我们可以结合客户群的场景对客户群进行分组', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, url: '/subpages/customer/clientele-group-list/index' },
  { key: 'gtag', title: '客户群标签管理', desc: '企业客户群标签由管理员或一级管理规则的负责人配置。配置后，企业成员可以对客户群打企业客户群标签', icon: `${IMG}%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86%E6%9E%B6%E6%9E%84.png`, url: '/pages/subpackage/tag/tag-list/index?type=GROUPCHAT_TAG' },
  { key: 'tpl', title: '客户群模板管理', desc: '通过定义不同的客户群模板类型，我们可以根据场景使用对应类型的客户群模板进行业务管理', icon: `${IMG}%E9%97%A8%E5%BA%97%E5%9F%8E%E5%B8%82%E6%9E%B6%E6%9E%84.png`, url: '/pages/subpackage/groupchat/groupchat-template-list/index' },
];
const TOOLS = [
  { title: '客户群标签', icon: `${IMG}%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86%E6%9E%B6%E6%9E%84.png`, url: '/pages/subpackage/tag/tag-list/index?type=GROUPCHAT_TAG' },
  { title: '客户群群发', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, url: '/subpages/customer/inspection-template-list/index' },
  { title: '客户群模板', icon: `${IMG}%E9%97%A8%E5%BA%97%E5%9F%8E%E5%B8%82%E6%9E%B6%E6%9E%84.png`, url: '/pages/subpackage/groupchat/groupchat-template-list/index' },
];

Page({
  data: {
    denied: false,
    tab: 0, tabs: TABS, HEROES, CUST_TAG_ICON, MENUS, TOOLS, GROUP_METRICS,
    first: true, groupFirst: true, sellerId: '',
    cust: { total: '—', today: '—' }, tiles: [], tilesErr: false,
    types: [], typesState: 'loading', custTrends: [], custTrendState: 'loading',
    group: { total: '—', month: '—' }, groupErr: false,
    range: 0, rangeLabel: '自定义', start: '', end: '', showRange: false, metric: 0, x: [], series: [], chartState: 'loading',
    groupTrends: [], groupTrendState: 'loading',
  },
  async onLoad(q) {
    // 店员不可用（宫格「线上客户网络」root）；onShow 等门控结果再请求
    this.gate = canManage().then((ok) => { if (!ok) this.setData({ denied: true }); return ok; });
    if (q.tab) this.setData({ tab: Math.min(2, Number(q.tab) || 0) });
    this.setData({ sellerId: await getSellerId().catch(() => '') });
  },
  async onShow() { if (await this.gate) this.loadTab(); },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } Promise.resolve(this.loadTab()).finally(() => wx.stopPullDownRefresh()); },
  onTab(e) { this.setData({ tab: e.detail.index }); this.loadTab(); },
  loadTab() {
    if (!this.data.sellerId) return getSellerId().then((sid) => { this.setData({ sellerId: sid }); return this.loadTab(); }).catch(() => {});
    if (this.data.tab === 0) return Promise.all([this.loadCustomer(), this.loadTypes(), this.loadTrends('sellerMember', 'custTrends', 'custTrendState')]);
    if (this.data.tab === 1) return Promise.all([this.loadGroup(), this.loadChart(), this.loadTrends('selllerGroupChat', 'groupTrends', 'groupTrendState')]);
    return null;
  },

  /* ---------- 客户 ---------- */
  async loadCustomer() {
    const sid = this.data.sellerId;
    const [seller, basic, fbRows] = await Promise.all([
      svc.getSeller(sid).then((r) => r.data).catch(() => null),
      svc.stat(sid, 'common_seller_stat', { startDate: day(-1), endDate: day(0) }, [], { silent: true }).catch(() => null),
      svc.stat(sid, 'vinci_rpt_custome_login_stat', { startDate: day(-1), endDate: day(-1) }, [], { silent: true }).catch(() => null),
    ]);
    const v = (seller && seller.corpStatisticsVo) || null;
    const b = basic || fbRows ? { ...((basic || [])[0] || {}), ...((fbRows || [])[0] || {}) } : null;
    const val = (o, k) => (o ? (o[k] || 0) : '—');
    this.setData({
      first: false,
      cust: { total: val(v, 'customerCount'), today: val(v, 'todayIncreaseCustomerCount') },
      tilesErr: !v && !b,
      tiles: [
        ['企微总客户数', val(v, 'customerCount')], ['流失总客户数', val(b, 'seller_lost_nums')],
        ['今日新增', val(v, 'todayIncreaseCustomerCount')], ['今日新增（飞冰）', '—'], // B1：无接口
        ['昨日新增', val(b, 'add_nums_last_day')], ['昨日新增（飞冰）', val(b, 'add_nums_fb')],
        ['7日新增', val(b, 'add_nums_7_day')], ['7日新增（飞冰）', val(b, 'add_nums_fb7')],
        ['30日新增', val(b, 'add_nums_30_day')], ['30日新增（飞冰）', val(b, 'add_nums_fb30')],
      ].map(([name, value]) => ({ name, value })),
    });
  },
  async loadTypes() {
    if (!this.data.types.length) this.setData({ typesState: 'loading' });
    try {
      const res = await cnet.listCustomerTypes(5);
      this.setData({
        typesState: 'ready',
        types: (res.data || []).map((c) => {
          const body = cnet.parse(c.body, {}) || {};
          return { id: c.id, name: c.title || c.name, logo: body.logo || TYPE_ICON };
        }),
      });
    } catch (e) { this.setData({ typesState: 'error' }); }
  },
  async loadTrends(targetType, key, stateKey) {
    if (!this.data[key].length) this.setData({ [stateKey]: 'loading' });
    try {
      const res = await cnet.listFootprints({ targetType, pageSize: 10 });
      this.setData({ [key]: res.data || [], [stateKey]: 'ready' });
    } catch (e) { this.setData({ [stateKey]: 'error' }); }
  },
  onAllCustomers() { go('/subpages/customer/customer-list/index'); },
  onType(e) { go(`/subpages/customer/customer-list/index?memberType=${e.currentTarget.dataset.id}`); },
  onCustTag() { go('/pages/subpackage/tag/tag-list/index?type=CUSTOMER_TAG'); },
  onAllTrends(e) { go(`/compon/trends-list/index?targetType=${e.currentTarget.dataset.t}`); },
  onTrend(e) {
    const it = e.detail.item || {};
    const id = it.targetId || (it.target && it.target.id);
    if (!id) return;
    // footprint 的类型在 target.type（如 VINCI_SC_SHOP / sellerShop / sellerMember），没有 targetType 字段
    const t = it.targetType || (it.target && it.target.type) || '';
    if (/group/i.test(t)) go(`/subpages/customer/groupchat-detail/index?id=${id}`);
    else if (/shop/i.test(t)) go(`/subpages/shop/shop-detail/index?id=${id}`);
    else if (/member|customer|user/i.test(t)) go(`/subpages/customer/user-detail/index?id=${id}`);
  },
  retryCustTrends() { this.loadTrends('sellerMember', 'custTrends', 'custTrendState'); },
  retryGroupTrends() { this.loadTrends('selllerGroupChat', 'groupTrends', 'groupTrendState'); },

  /* ---------- 客户群 ---------- */
  async loadGroup() {
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    try {
      const [all, month] = await Promise.all([
        cnet.listGroupChats({ pageNum: 1, pageSize: 1 }, { silent: true }),
        cnet.listGroupChats({ pageNum: 1, pageSize: 1, createdTimeGte: monthStart.getTime() }, { silent: true }),
      ]);
      this.setData({ group: { total: all.total || 0, month: month.total || 0 }, groupErr: false, groupFirst: false });
    } catch (e) { this.setData({ groupErr: true, groupFirst: false }); }
  },
  async loadChart() {
    const { range, start, end, sellerId } = this.data;
    const p = { startDate: range === 2 ? start : day(range ? -30 : -7), endDate: range === 2 ? end : day(-1), corpId: sellerId, dateType: 10 };
    this.setData({ chartState: this.rows ? 'ready' : 'loading' });
    try {
      const rows = await svc.stat(sellerId, 'vinci_seller_group_data_stat', p, [], { silent: true });
      this.rows = Array.isArray(rows) ? rows : [];
      this.setData({ chartState: 'ready' });
      this.draw();
    } catch (e) { this.setData({ chartState: 'error' }); }
  },
  draw() {
    const { range, start, end, metric } = this.data;
    let ds;
    if (range === 2) {
      ds = []; const s = new Date(start.replace(/-/g, '/')); const e = new Date(end.replace(/-/g, '/'));
      for (let d = s; d <= e; d = new Date(d.getTime() + 864e5)) ds.push(formatDate(d.getTime()));
    } else ds = days(range ? -30 : -7, -1);
    const k = GROUP_KEYS[metric];
    const at = (d) => (this.rows || []).find((r) => String(r.date || r.stat_date).slice(0, 10) === d) || {};
    this.setData({ x: ds.map((d) => d.slice(5)), series: [{ name: GROUP_METRICS[metric], data: ds.map((d) => Number(at(d)[k] || 0)), color: 3 }] });
  },
  onRange(e) {
    const i = e.detail.index;
    if (i === 2) { this.setData({ showRange: true }); return; }
    this.setData({ range: i, rangeLabel: '自定义' });
    this.loadChart();
  },
  onRangeClose() { this.setData({ showRange: false }); },
  onRangeOk(e) {
    const { start, end } = e.detail;
    this.setData({ showRange: false, range: 2, start, end, rangeLabel: `${short(start)}-${short(end)}` });
    this.loadChart();
  },
  onMetric(e) { this.setData({ metric: e.detail.index }); this.draw(); },
  onAllGroups() { go('/subpages/customer/clientele/index'); },
  onTool(e) { go(e.currentTarget.dataset.url); },

  /* ---------- 管理 ---------- */
  onMenu(e) {
    const m = MENUS[e.currentTarget.dataset.i];
    if (m.key === 'type') {
      // 内置类型经 eventChannel 传入公共类型列表（原 setBackInfo 全局对象）
      openPage('/compon/type-list/index?mode=manage&type=CUSTOMET_TYPE_PATTERN&headTitle=客户类型', {
        extraGroups: [{
          name: '通用', id: '1b3nc131er4q6h2ow3i3exg3', disabled: true,
          data_list: BUILTIN_TYPES.map((t) => ({ title: t.label, id: t.value, disabled: true, status: 'PUBLISHED', body: JSON.stringify({ logo: t.logo }) })),
        }],
      }).catch(() => {});
      return;
    }
    go(m.url);
  },
});
