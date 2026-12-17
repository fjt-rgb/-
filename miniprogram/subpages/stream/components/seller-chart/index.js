/**
 * 新增商家 / 商家总数折线（原中枢 EchartsOptions + CustomEcharts + AtCalendar 弹层）
 * 重构：自定义日期改区间选择（起止两个日期）；区间标签统一「12.01 ~ 12.07」；失败显示可重试提示。
 */
const svc = require('../../../../services/stream');
const { offsetDate, dateRange, rangeLabel } = require('../../utils');

const METRICS = ['新增商家', '商家总数'];

Component({
  data: {
    dateItems: ['近7天', '近30天', '自定义'], dateIdx: 0, metricItems: METRICS, metricIdx: 0,
    x: [], series: [], state: 'loading',
    show: false, start: '', end: '', today: '',
  },
  lifetimes: {
    attached() {
      this.range = [offsetDate(-7), offsetDate(-1)];
      this.setData({ today: offsetDate(0) });
      this.load();
    },
  },
  methods: {
    async load() {
      const request = this.chartRequest = {};
      this.setData({ state: 'loading' });
      try {
        const [s, e] = this.range;
        const rows = await svc.statistics(s, e);
        if (request !== this.chartRequest) return;
        this.rows = rows;
        this.setData({ state: 'ready' });
        this.draw();
      } catch (err) {
        if (request === this.chartRequest) this.setData({ state: 'error' });
      }
    },
    draw() {
      const [s, e] = this.range;
      const dates = dateRange(s, e);
      const key = this.data.metricIdx === 0 ? 'add_nums' : 'seller_add_nums';
      const data = dates.map((d) => { const r = (this.rows || []).find((x) => x.stat_date === d); return Number((r && r[key]) || 0); });
      this.setData({ x: dates.map((d) => d.slice(5)), series: [{ name: METRICS[this.data.metricIdx], data, color: this.data.metricIdx }] });
    },
    onDate(e) {
      const i = e.detail.index;
      if (i === 2) { this.setData({ show: true, start: this.range[0], end: this.range[1] }); return; }
      this.range = i === 0 ? [offsetDate(-7), offsetDate(-1)] : [offsetDate(-30), offsetDate(-1)];
      this.setData({ dateIdx: i, 'dateItems[2]': '自定义' });
      this.load();
    },
    onMetric(e) { this.setData({ metricIdx: e.detail.index }); this.draw(); },
    onStart(e) { this.setData({ start: e.detail.value }); },
    onEnd(e) { this.setData({ end: e.detail.value }); },
    onClose() { this.setData({ show: false }); },
    onConfirm() {
      const { start, end } = this.data;
      if (!start || !end) { wx.showToast({ title: '请选择时间范围', icon: 'none' }); return; }
      if (start > end) { wx.showToast({ title: '开始日期不能晚于结束日期', icon: 'none' }); return; }
      this.range = [start, end];
      this.setData({ show: false, dateIdx: 2, 'dateItems[2]': rangeLabel(start, end) });
      this.load();
    },
  },
});
