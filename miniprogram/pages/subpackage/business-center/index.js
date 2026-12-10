/**
 * 商务中心（原 pages/subpackage/business-center/index，InfoPage：商务中心 | 管理）
 * 重构：视图改读 sellers/{id} 的 type 与 metadata（D4，原解析存储 initApp）；企业信息到前骨架、失败可重试；
 * 到期数取到企业后再请求、区间 [现在, 现在+7天]；两种视图到期日都取 metadata.verified_end_time；
 * 账户余额无接口显示「—」（B1，同老版位置）；头卡用原 InfoPage 默认图标；指标序列名与标签一致；不再发 license / 门店 / 员工 / 标签计数等不展示的请求；
 * 续费、金卡、查看详情、账户 / 发票 / 提现 / 互通账号管理统一弹「开发中」（A25）。
 */
const biz = require('../../../services/biz');
const { guardAdmin, notice } = require('../../../services/ent');
const { getSellerInfo } = require('../../../utils/seller');
const { formatDate } = require('../../../utils/util');
const { go } = require('../../../utils/nav');

const DEV = '此功能正在开发中，敬请期待';
const ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E7%BB%84%E7%BB%87%E6%9E%B6%E6%9E%84.svg';
// 原「账户管理」无图标，InfoPage 菜单默认二维码图标
const QR = 'https://feibingassets.cdn.bcebos.com/icon/%E4%BA%8C%E7%BB%B4%E7%A0%81.svg';
const METRICS = [{ key: 'shopcount', name: '新增门店' }, { key: 'totalshopcount', name: '门店总数' }];

/** 到期时间可能是秒级时间戳（之前按毫秒显示成 1970 年） */
function toMs(v) {
  const n = Number(v);
  if (!n) return v;
  return n < 1e12 ? n * 1000 : n;
}

function location(v) {
  if (!v) return '—';
  try { const o = JSON.parse(v); return o.address || o.name || [o.province, o.city].filter(Boolean).join('') || v; } catch (e) { return v; }
}

Page({
  data: {
    tabs: [
      { title: '商务中心', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    // 原 InfoPage 默认头卡图标
    heroIcon: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E7%AE%A1%E7%90%86%E8%82%A1%E4%B8%9C.svg',
    current: 0,
    state: 'loading',
    seller: null,
    stat: { facilitator: '—', merchant: '—', seat: '—', idle: '—', due: '—' },
    metricItems: METRICS.map((m) => m.name),
    metric: 0,
    chart: { x: [], series: [] },
    chartLoading: true,
    menu: [],
  },
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.load();
  },
  onPullDownRefresh() { this.load(true); },
  async load(force = false) {
    if (!this.data.seller) this.setData({ state: 'loading' });
    let s;
    try {
      s = await getSellerInfo(force === true);
    } catch (e) {
      this.setData({ state: 'error' });
      wx.stopPullDownRefresh();
      return;
    }
    if (!s) { this.setData({ state: 'error' }); wx.stopPullDownRefresh(); return; }
    const fac = s.type === 'FACILITATOR';
    const end = s.metadata && s.metadata.verified_end_time;
    this.setData({
      state: 'ready',
      seller: {
        id: s.id, name: s.name, fac, platform: biz.isPlatform(s.id), shopCount: s.shopCount || 0,
        end: end ? formatDate(toMs(end), 'YYYY-MM-DD') || '—' : '—',
        location: location(s.metadata && s.metadata.location),
      },
    });
    this.setMenu('—');
    await Promise.all([this.loadStats(s, fac), this.loadChart(s.id)]);
    wx.stopPullDownRefresh();
  },
  async loadStats(s, fac) {
    const facilitatorId = biz.isPlatform(s.id) ? '' : s.id;
    const jobs = [biz.countSeats(), biz.countSeats('NORMAL')];
    if (fac) jobs.push(biz.countSellers({ type: 'FACILITATOR', facilitatorId }), biz.countSellers({ type: 'DEFAULT', facilitatorId }));
    else jobs.push(biz.dueCount());
    const r = await Promise.all(jobs.map((p) => p.catch(() => '—')));
    const stat = { seat: r[0], idle: r[1] };
    if (fac) { stat.facilitator = r[2]; stat.merchant = r[3]; } else stat.due = r[2];
    this.setData({ stat: { ...this.data.stat, ...stat } });
    this.setMenu(r[0]);
  },
  async loadChart(id) {
    this.setData({ chartLoading: true });
    this.rows = await biz.shopCountStat(id).catch(() => []);
    this.setData({ chartLoading: false });
    this.drawChart();
  },
  drawChart() {
    const rows = this.rows || [];
    const m = METRICS[this.data.metric];
    this.setData({ chart: { x: rows.map((r) => r.month), series: [{ name: m.name, data: rows.map((r) => Number(r[m.key]) || 0), color: 3 }] } });
  },
  setMenu(seat) {
    this.setData({
      menu: [
        { title: '商户管理', items: [
          { title: '账户管理', desc: '飞冰企业账户和支付管理', icon: QR, modal: DEV },
          { title: '席位管理', desc: '采购和分配软件授权席位', icon: ICON, extra: `已购席位 ${seat} 个`, url: '/pages/subpackage/business-center/seat/index' },
        ] },
        { title: '订单管理', items: [
          { title: '订单管理', desc: '采购产品和席位订单管理', icon: ICON, url: '/pages/subpackage/transaction/new-list/index' },
          { title: '发票管理', desc: '发票申请和管理', icon: ICON, modal: DEV },
        ] },
        { title: '结算管理', items: [
          { title: '退款管理', desc: '处理退款申请和操作', icon: ICON, url: '/pages/subpackage/business-center/refund-list/index' },
          { title: '提现管理', desc: '处理提现申请和操作', icon: ICON, modal: DEV },
        ] },
        { title: '企业互通账号', items: [
          { title: '互通账号管理', desc: '企业微信互通账号采购和激活', icon: ICON, modal: DEV },
        ] },
      ],
    });
  },
  onTab(e) { this.setData({ current: e.detail.index }); },
  onMetric(e) { this.setData({ metric: e.detail.index }); this.drawChart(); },
  onDev() { notice(); },
  toAll() { if (this.data.seller.platform) go('/pages/subpackage/business-center/shopall-list/index'); },
  toFacilitators() { go('/pages/subpackage/business-center/seller-list/index?type=FACILITATOR'); },
  toMerchants() { go('/pages/subpackage/business-center/seller-list/index?type=DEFAULT'); },
  toShops() { go(`/subpages/shop/shop-list/index?sellerId=${this.data.seller.id}`); },
  toSeats() { go('/pages/subpackage/business-center/seat/index'); },
});
