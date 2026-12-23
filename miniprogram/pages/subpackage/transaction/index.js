/**
 * 交易首页（原 pages/subpackage/transaction/index，InfoPage 橙色）：交易 Tab · 管理 Tab
 * 交易 Tab：企业今日订单额（金额 + 订单总数量）、交易数据（统计灰框 + 日期范围 / 数据指标 + 折线）、常用工具、最新动态
 * 重构：按老版复刻区块；「企业今日订单额」原把门店数标成「元」→ 金额接口确定前显示「—」，订单总数量用真实订单数；
 *       交易总数用真实订单数，本月新增和活跃交易数显示「—」，无趋势数据时显示空坐标轴；
 *       常用工具原四项均无动作 → 换成可用的「订单列表」「订单标签」；「订单分组管理」原仅提示开发中，照旧提示；
 *       不再多发结果不展示的请求，仅进入与下拉时请求；页面内校验管理员
 */
const svc = require('../../../services/trade');
const { go } = require('../../../utils/nav');
const { getStaffPosition } = require('../../../utils/seller');

const { toast } = require('../../../utils/util');

const A = 'https://feibingassets.cdn.bcebos.com';
const DASH = '—';
const DAY = 86400000;
const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const dayAt = (time) => new Date(time).toISOString().slice(0, 10);

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '交易', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: 'https://fbbc.cdn.bcebos.com/20250408/90d8fa59cd2e4b4fb452165a1088d904.png',
    dash: DASH,
    total: DASH,
    paid: DASH,
    dates: ['近7天', '近30天', '自定义'],
    chartDates: [],
    chartSeries: [],
    chartState: 'loading',
    startDay: '',
    endDay: '',
    latestDay: '',
    targets: ['新增交易', '交易总数'],
    dateIdx: 0,
    targetIdx: 0,
    trends: [], trendsLoading: true, trendsError: false,
    tools: [
      { key: 'list', title: '订单列表', icon: `${A}/iconfont/%E6%9F%A5%E7%9C%8B%E4%B9%A6%E7%B1%8D.svg` },
      { key: 'tag', title: '订单标签', icon: `${A}/iconfont/%E6%9F%A5%E7%9C%8B-2.svg` },
    ],
    menus: [
      { key: 'group', title: '订单分组管理', desc: '通过定义不同的场景分组，我们可以结合交易的场景对订单进行分组管理。', icon: `${A}/images/connect/%E8%AE%BE%E5%A4%87%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '订单标签管理', desc: '通过定义订单标签，我们可以更加细分的管理交易。', icon: `${A}/images/connect/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
    ],
  },

  async onLoad() {
    const endDay = today();
    this.setData({ startDay: dayAt(Date.parse(endDay) - 6 * DAY), endDay, latestDay: endDay });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.loaded = true;
    this.load();
  },
  onPullDownRefresh() {
    if (!this.loaded) { wx.stopPullDownRefresh(); return; }
    this.load().then(() => wx.stopPullDownRefresh());
  },
  load() { return Promise.all([this.loadCount(), this.loadTrends(), this.loadChart()]); },
  loadCount() { return Promise.all([this.fetchCount('total'), this.fetchCount('paid')]); },
  retryCount(event) { return this.fetchCount(event.currentTarget.dataset.key); },
  async fetchCount(key) {
    const request = this[`${key}Request`] = {};
    this.setData({ [`${key}Error`]: false, [key]: DASH });
    try {
      const count = await svc.count({ ...svc.orderDayRange(today()), ...(key === 'paid' ? { status: 21 } : {}) }, { silent: true });
      if (request === this[`${key}Request`]) this.setData({ [key]: count });
    } catch (error) {
      if (request === this[`${key}Request`]) this.setData({ [`${key}Error`]: true });
    }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints('', { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  /** 日期范围 / 数据指标 */
  onDate(e) {
    this.setData({ dateIdx: e.detail.index });
    return this.loadChart();
  },
  onCustomDate(e) {
    const key = e.currentTarget.dataset.key;
    const next = { startDay: this.data.startDay, endDay: this.data.endDay, [key]: e.detail.value };
    const span = (Date.parse(next.endDay) - Date.parse(next.startDay)) / DAY;
    if (span < 0 || span >= 31) { toast('请选择不超过31天的有效日期范围'); return; }
    this.setData(next);
    return this.loadChart();
  },
  onTarget(e) {
    this.setData({ targetIdx: e.detail.index });
    return this.loadChart();
  },
  async loadChart() {
    const request = this.chartRequest = {};
    const { dateIdx, targetIdx, startDay, endDay, targets } = this.data;
    const end = Date.parse(dateIdx === 2 ? endDay : today());
    const start = dateIdx === 2 ? Date.parse(startDay) : end - (dateIdx === 1 ? 29 : 6) * DAY;
    const days = [];
    for (let time = start; time <= end; time += DAY) days.push(dayAt(time));
    this.setData({ chartState: 'loading', chartDates: days.map((day) => day.slice(5)), chartSeries: [] });
    try {
      const values = [];
      for (let offset = 0; offset < days.length; offset += 5) {
        const batch = await Promise.all(days.slice(offset, offset + 5).map((day) => {
          const range = svc.orderDayRange(day);
          return svc.count(targetIdx === 0 ? range : { createdTimeLt: range.createdTimeLt }, { silent: true });
        }));
        if (request !== this.chartRequest) return;
        values.push(...batch);
      }
      this.setData({ chartState: 'ready', chartSeries: [{ name: targets[targetIdx], data: values }] });
    } catch (error) {
      if (request === this.chartRequest) this.setData({ chartState: 'error' });
    }
  },
  onTodayList() { go(`/pages/subpackage/transaction/new-list/index?day=${today()}`); },
  onList() { go('/pages/subpackage/transaction/new-list/index'); },
  onTool(e) {
    const { key } = e.currentTarget.dataset;
    if (key === 'list') this.onList();
    else if (key === 'group') toast('功能开发中'); // 原版同样只提示
    else go('/pages/subpackage/tag/tag-list/index?type=TRANSACTION_TAG');
  },
  onAllTrends() { go('/compon/trends-list/index?targetType=VINCI_TC_ORDER'); },
  onTrend(e) {
    const t = (e.detail.item && e.detail.item.target) || {};
    if (t.id) go(`/pages/subpackage/transaction/transaction-detail/index?id=${t.id}`);
  },
});
