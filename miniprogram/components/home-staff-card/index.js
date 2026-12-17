/**
 * 员工数据卡（原 pages/index/components/activity-card-three · ItemCardThree）
 * 统计条：客户数（取最近一天 total）/ 客户群数 / 群客户数（老版写死 '-'，无接口 → 「—」）；
 * 新客户数（增量）/ 总客户数（全量）两张折线，各自近 7 / 30 天切换并重新请求。
 */
const home = require('../../services/home');
const { login } = require('../../utils/login');
const { trendDates, statisticsDate } = require('../tab-home/statistics');

function range(days) {
  const dates = trendDates().slice(-days);
  const start = Date.parse(`${dates[0]}T00:00:00+08:00`);
  return { dates, start, end: start + days * 86400000 - 1 };
}

Component({
  data: {
    total: '—',
    newError: '', allError: '',
    newDate: 0, allDate: 0, newLoading: true, allLoading: true,
    newChart: { x: [], series: [] },
    allChart: { x: [], series: [] },
  },
  lifetimes: {
    attached() { this.refresh(); },
    detached() { this.newRequest = this.allRequest = null; },
  },
  methods: {
    /** 宿主下拉刷新时调用 */
    refresh() {
      return Promise.all([this.loadChart('new'), this.loadChart('all')]);
    },
    async loadChart(kind) {
      const token = this[`${kind}Request`] = {};
      const current = () => this[`${kind}Request`] === token;
      const isNew = kind === 'new';
      this.setData({ [`${kind}Loading`]: true, [`${kind}Error`]: '', [`${kind}Chart`]: { x: [], series: [] } });
      try {
        const { account, staff } = await login();
        if (!current()) return;
        const id = [account?.openId, staff?.nickName, account?.user?.wx?.openId]
          .find((value) => typeof value === 'string' && value.trim());
        if (!id) {
          this.setData({ total: '—', [`${kind}Error`]: '未获取到企微员工身份，请重新进入' });
          return;
        }
        const { dates, start, end } = range(this.data[`${kind}Date`] === 1 ? 30 : 7);
        const key = `${account?.seller?.id}:${id}:${start}`;
        if (!this.pending) this.pending = new Map();
        if (!this.pending.has(key)) {
          const request = home.staffCustomerStats(id.trim(), start, end).finally(() => this.pending.delete(key));
          this.pending.set(key, request);
        }
        const rows = await this.pending.get(key);
        if (!current()) return;
        const byDate = new Map(rows.map((row) => [statisticsDate(row.date), row]));
        const data = dates.map((date) => {
          const value = byDate.get(date)?.[isNew ? 'increase' : 'total'];
          return value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
        });
        const series = data.some((value) => value != null) ? [{ name: isNew ? '新客户数' : '总客户数', data, color: isNew ? 3 : 1 }] : [];
        const patch = { [`${kind}Chart`]: { x: dates, series } };
        if (!isNew) patch.total = data.slice().reverse().find((value) => value != null) ?? '—';
        this.setData(patch);
      } catch (error) {
        if (current()) this.setData({ [`${kind}Error`]: '员工统计加载失败' });
      } finally {
        if (current()) this.setData({ [`${kind}Loading`]: false });
      }
    },
    onNewDate(e) { this.setData({ newDate: e.detail.index }); return this.loadChart('new'); },
    onAllDate(e) { this.setData({ allDate: e.detail.index }); return this.loadChart('all'); },
  },
});
