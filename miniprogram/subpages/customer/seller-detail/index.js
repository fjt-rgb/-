/**
 * 商户详情（原 taro-base pages/customer/seller-detail，src 页 re-export）
 * 仅管理员；info-shell 主色头 + 底部图片 Tab 商家（默认）/ 门店 / 数据；「设置」页签（版本总开关）不做（A21）
 * 头卡（商家、数据页签）：logo、「名称(状态)」、简称 + 行业、商户码（指向本页）
 * 门店：该商户门店列表（subpages/shop/components/shop-list 只读模式，分包异步化引用；原 taro-base shop-list_1）
 * 商家：商家数据（客户 / 门店 / 员工）、商家门店数据（总数 / 本月新增 / 活跃）+ 区间参与请求的折线、商家私域数据 / 商家动态（原版即无数据源，显示空态）
 */
const svc = require('../../../services/customer');
const data = require('../../../services/data');
const { getMe } = require('../lib/me');
const { day, short } = require('../lib/date');

const CDN = 'https://fbbc.cdn.bcebos.com';
const TABS = [
  { title: '商家', icon: `${CDN}/20240305/a39f3a21d72841c19e6d5febdd883c03.png`, selectedIcon: `${CDN}/20240305/ce66f696e66243ab91de994b8744b815.png` },
  { title: '门店', icon: `${CDN}/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png`, selectedIcon: `${CDN}/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png` },
  { title: '数据', icon: `${CDN}/20240812/db2cd6d2bf9f479bb3968510a7a08a25.png`, selectedIcon: `${CDN}/20240812/88b3c2b4ee614c04867c73a16f1eb099.png` },
];
const DASH = '—';

Page({
  data: {
    state: 'loading', tab: 0, tabs: TABS, seen: { 0: true }, ADMIN_ICON: 'https://feibingassets.cdn.bcebos.com/icon/ADMIN.png',
    id: '', seller: null, head: {}, qrcode: '',
    counts: { customer: DASH, shops: DASH, staffs: DASH }, shopStat: { total: DASH, month: DASH, active: DASH },
    range: 0, rangeLabel: '自定义', start: '', end: '', showRange: false, metric: 0,
    x: [], series: [], chartState: 'loading',
  },
  async onLoad(q) {
    const id = q.id || (q.scene ? decodeURIComponent(q.scene) : '');
    this.setData({ id, qrcode: id ? `subpages/customer/seller-detail/index?id=${id}` : '' });
    const me = await getMe().catch(() => ({}));
    if (!me.isAdmin) { this.setData({ state: 'denied' }); return; }
    this.load();
  },
  onPullDownRefresh() {
    // 门店页签组件分包异步加载完成前是占位 view，没有 refresh
    const b = this.board();
    const p = this.data.tab === 0 ? this.load() : Promise.resolve(b && b.refresh && b.refresh());
    Promise.resolve(p).finally(() => wx.stopPullDownRefresh());
  },
  onReachBottom() { const b = this.board(); if (b && b.loadMore) b.loadMore(); },
  board() { return this.data.tab === 1 ? this.selectComponent('#shops') : (this.data.tab === 2 ? this.selectComponent('#corp') : null); },
  async load() {
    const id = this.data.id;
    if (!this.data.seller) this.setData({ state: 'loading' });
    try {
      const res = await svc.getSeller(id);
      const s = res.data || {};
      const md = s.metadata || {};
      const fac = s.type === 'FACILITATOR';
      this.setData({
        state: 'ready', seller: s,
        // 原版：服务商取简称作标题、全称作描述；普通商户相反
        head: {
          logo: s.logo || '', name: s.name || '',
          title: `${(fac ? (s.description || s.name) : s.name) || '未命名商户'}${s.statusName ? `(${s.statusName})` : ''}`,
          desc: [fac ? s.name : (s.description || s.name), md.corp_sub_industry || md.corp_industry].filter(Boolean).join('  '),
        },
        'counts.customer': (s.corpStatisticsVo && s.corpStatisticsVo.customerCount) || 0,
      });
    } catch (e) { this.setData({ state: this.data.seller ? 'ready' : 'error' }); return; }
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const [shops, staffs, active, month] = await Promise.all([
      svc.countShops(id).catch(() => 0),
      svc.countStaffs(id).catch(() => 0),
      svc.countShops(id, { status: 'PUBLISHED' }).catch(() => 0),
      svc.countShops(id, { status: 'PUBLISHED', createdTimeGte: monthStart.getTime(), createdTimeLte: Date.now() }).catch(() => 0),
    ]);
    this.setData({ 'counts.shops': shops, 'counts.staffs': staffs, shopStat: { total: shops, month, active } });
    this.loadChart();
  },
  /** 门店折线：区间参与请求（参数待后端确认，先传 dateType + 起止日期） */
  async loadChart() {
    const { range, start, end, id } = this.data;
    const p = range === 2 ? { dateType: 0, startDate: start, endDate: end } : { dateType: range ? 30 : 7, startDate: day(range ? -30 : -7), endDate: day(-1) };
    this.setData({ chartState: this.rows ? 'ready' : 'loading' });
    try {
      const rows = await data.stat(id, 'vinci_seller_shop_count_stat', p);
      this.rows = Array.isArray(rows) ? rows : [];
      this.setData({ chartState: 'ready' });
      this.draw();
    } catch (e) {
      // 接口参数待后端确认：失败按无数据处理（空坐标 +「暂无数据」），不弹失败
      this.rows = [];
      this.setData({ chartState: 'ready' });
      this.draw();
    }
  },
  draw() {
    const k = this.data.metric ? 'totalshopcount' : 'shopcount';
    const rows = this.rows || [];
    this.setData({ x: rows.map((r) => String(r.month || r.stat_date || '')), series: [{ name: this.data.metric ? '门店总数' : '新增门店', data: rows.map((r) => Number(r[k] || 0)), color: 1 }] });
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
  onTab(e) {
    const i = e.detail.index;
    this.setData({ tab: i, [`seen.${i}`]: true });
  },
  onBack() { wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }); },
  onShareAppMessage() { return { title: this.data.head.name || '商户详情', path: `/subpages/customer/seller-detail/index?id=${this.data.id}` }; },
});
