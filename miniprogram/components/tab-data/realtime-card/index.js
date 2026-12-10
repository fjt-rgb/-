/** 实时访问数据（原 corp-tab-base 分节 / corp-tab-overview 卡）：扫码次数 / 扫码人数，当前（只到当前小时）/ 1天前 / 7天前；plain 时为白底块内分节 */
const data = require('../../../services/data');
const { dayTime, HOURS, formatDate } = require('../lib');

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, plain: Boolean },
  data: { state: 'loading', kind: 0, x: HOURS, series: [] },
  observers: { sellerId(v) { if (v) this.refresh(); } },
  methods: {
    async refresh() {
      const sid = this.data.sellerId;
      if (!sid) return;
      this.setData({ state: this.raw ? 'ready' : 'loading' });
      try {
        const now = formatDate(Date.now(), 'YYYY-MM-DD HH:mm');
        this.raw = await Promise.all([
          data.stat(sid, 'h5visit_stat_instant', { startDate: dayTime(0, 0, 0), endDate: now }),
          data.stat(sid, 'h5visit_stat_instant', { startDate: dayTime(-1, 0, 0), endDate: dayTime(-1, 23, 59) }),
          data.stat(sid, 'h5visit_stat_instant', { startDate: dayTime(-7, 0, 0), endDate: dayTime(-7, 23, 59) }),
        ]);
        this.setData({ state: 'ready' });
        this.draw();
      } catch (e) { this.setData({ state: 'error' }); }
    },
    draw() {
      if (!this.raw) return;
      const key = this.data.kind ? 'uv' : 'pv';
      const hour = new Date().getHours();
      const pick = (rows, limit) => HOURS.map((t, i) => {
        if (limit && i >= hour) return null;
        const r = (rows || []).find((it) => formatDate(it.stat_date, 'HH:mm') === t);
        return r ? Number(r[key] || 0) : 0;
      }).filter((v) => v !== null);
      this.setData({
        series: [
          { name: '当前', data: pick(this.raw[0], true), color: '130,134,233' },
          { name: '1天前', data: pick(this.raw[1]), color: '106,188,246' },
          { name: '7天前', data: pick(this.raw[2]), color: '243,158,77' },
        ],
      });
    },
    onKind(e) { this.setData({ kind: e.detail.index }); this.draw(); },
  },
});
