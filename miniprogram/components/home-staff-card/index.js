/**
 * 员工数据卡（原 pages/index/components/activity-card-three · ItemCardThree）
 * 统计条：客户数（取最近一天 total）/ 客户群数 / 群客户数（老版写死 '-'，无接口 → 「—」）；
 * 新客户数（增量）/ 总客户数（全量）两张折线，各自近 7 / 30 天切换并重新请求。
 */
const home = require('../../services/home');

function range(days) {
  const d = new Date();
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 23, 59).getTime();
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, 0, 0).getTime();
  return [start, end];
}

Component({
  data: {
    total: '—',
    newDate: 0, allDate: 0, newLoading: true, allLoading: true,
    newChart: { x: [], series: [] },
    allChart: { x: [], series: [] },
  },
  lifetimes: {
    attached() { this.refresh(); },
  },
  methods: {
    /** 宿主下拉刷新时调用 */
    refresh() {
      // 两张图区间相同（默认都是近 7 日）时共用一次统计请求
      const shared = this.data.newDate === this.data.allDate ? this.fetch(this.data.newDate) : null;
      return Promise.all([this.loadNew(shared), this.loadAll(shared)]);
    },
    async fetch(idx) {
      const account = wx.getStorageSync('account') || {};
      const [s, e] = range(idx === 1 ? 30 : 7);
      const rows = await home.staffCustomerStats(account.openId, s, e).catch(() => null);
      return Array.isArray(rows) ? rows : null;
    },
    async loadNew(shared) {
      this.setData({ newLoading: true });
      const rows = await (shared || this.fetch(this.data.newDate));
      const patch = { newLoading: false };
      if (rows) {
        const last = rows[rows.length - 1];
        const total = last && last.total != null ? last.total : null;
        patch.total = total == null ? '—' : total;
        patch.newChart = { x: rows.map((r) => r.date), series: [{ name: '新客户数', data: rows.map((r) => Number(r.increase) || 0), color: 3 }] };
      }
      this.setData(patch);
    },
    async loadAll(shared) {
      this.setData({ allLoading: true });
      const rows = await (shared || this.fetch(this.data.allDate));
      const patch = { allLoading: false };
      if (rows) patch.allChart = { x: rows.map((r) => r.date), series: [{ name: '总客户数', data: rows.map((r) => Number(r.total) || 0), color: 1 }] };
      this.setData(patch);
    },
    onNewDate(e) { this.setData({ newDate: e.detail.index }); this.loadNew(); },
    onAllDate(e) { this.setData({ allDate: e.detail.index }); this.loadAll(); },
  },
});
