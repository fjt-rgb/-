/**
 * 品牌数据卡（原 pages/index/components/activity-card-two · ItemCardTwo，仅管理员）
 * 统计条取 common_seller_stat 当天：门店数 / 客户数 / 客户群数 / 群客户数，取不到显示「—」；
 * 两张图共用截至昨天的 30 日统计，按日期对齐后独立切换范围与指标。
 */
const home = require('../../../services/home');
const { beijingDate, trendDates, statisticsDate } = require('../statistics');

const totals = [
  ['总客户数', 'seller_add_nums'], ['总门店数', 'shop_nums'],
  ['总群数', 'group_nums'], ['总群客户数', 'group_custome_nums'],
];

function chart(history, range, [name, field], color) {
  const points = history.slice(range === 1 ? -30 : -7);
  const data = points.map(({ row }) => {
    const value = row && row[field];
    if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
    return Number.isFinite(Number(value)) ? Number(value) : null;
  });
  const series = data.some((value) => value !== null) ? [{ name, data, color }] : [];
  return { x: points.map(({ date }) => date), series };
}

const show = (v) => (v === undefined || v === null || v === '' ? '—' : v);

Component({
  data: {
    stats: ['—', '—', '—', '—'],
    newNames: ['新客户数'], allNames: totals.map(([name]) => name),
    newDate: 0, allDate: 0, metric: 0, chartState: 'loading',
    newChart: { x: [], series: [] }, allChart: { x: [], series: [] },
  },
  lifetimes: {
    attached() { this.refresh(); },
    detached() { this.disposed = true; },
  },
  methods: {
    refresh() {
      return Promise.all([this.loadSummary(), this.loadCharts()]);
    },
    async loadSummary() {
      const pending = this.summaryRequest = home.brandStat(beijingDate(Date.now()));
      const row = await pending.catch(() => null);
      if (this.disposed || pending !== this.summaryRequest || !row) return;
      this.setData({ stats: [show(row.shop_nums), show(row.seller_add_nums), show(row.group_nums), show(row.group_custome_nums)] });
    },
    async loadCharts() {
      const dates = trendDates();
      this.setData({ chartState: 'loading' });
      const pending = this.chartRequest = home.brandStats(dates[0], dates[dates.length - 1]);
      const rows = await pending.catch(() => null);
      if (this.disposed || pending !== this.chartRequest) return;
      if (!rows) {
        this.setData({ chartState: 'error' });
        return;
      }
      const byDate = new Map();
      rows.forEach((row) => {
        const date = row && statisticsDate(row.stat_date || row.date || row.statDate || row.s_date);
        if (date) byDate.set(date, row);
      });
      this.history = dates.map((date) => ({ date, row: byDate.get(date) }));
      this.draw({ chartState: 'ready' });
    },
    draw(patch) {
      const { newDate, allDate, metric } = { ...this.data, ...patch };
      const history = this.history || [];
      this.setData({
        ...patch,
        newChart: chart(history, newDate, ['新客户数', 'add_nums'], 3),
        allChart: chart(history, allDate, totals[metric], 1),
      });
    },
    onNewDate(event) { this.draw({ newDate: event.detail.index }); },
    onAllDate(event) { this.draw({ allDate: event.detail.index }); },
    onMetric(event) { this.draw({ metric: event.detail.index }); },
  },
});
