/**
 * 任务首页「任务数据」折线（原 src/subpages/task/index：EchartsOptions 日期范围 / 数据指标 + CustomEcharts + AtCalendar 弹层）
 * 原图表是写死的假数据；这里用任务列表接口（createdTimeGte）按创建日统计：
 *   新增任务 = 当日创建数；任务总数 = 截至当日末的累计数（总数 − 之后创建的数）
 * 自定义日期改为起止两个日期选择；失败可点重试。
 */
const svc = require('../../../../services/task');
const { formatDate } = require('../../../../utils/util');

const METRICS = ['新增任务', '任务总数'];
const DAY = 864e5;
/** 区间内最多取这么多条任务做按日统计（超出时只统计前 N 条） */
const MAX_ROWS = 500;

const ymd = (d) => formatDate(d, 'YYYY-MM-DD');
const offsetDate = (n) => ymd(new Date(Date.now() + n * DAY));
const toTs = (s) => new Date(s.replace(/-/g, '/')).getTime();
const rangeLabel = (s, e) => `${s.slice(5).replace('-', '.')}-${e.slice(5).replace('-', '.')}`;
function dayList(s, e) {
  const out = [];
  for (let t = toTs(s); t <= toTs(e) && out.length < 400; t += DAY) out.push(ymd(new Date(t)));
  return out;
}
const createdOf = (t) => formatDate(t.createdTime, 'YYYY-MM-DD');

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
    /** 外部刷新（下拉刷新 / 返回首页） */
    reload() { this.load(); },
    async load() {
      this.setData({ state: 'loading' });
      const [s, e] = this.range;
      const endNext = toTs(e) + DAY;
      try {
        const [rows, after] = await Promise.all([
          svc.tasks.list({ pageNum: 1, pageSize: MAX_ROWS, createdTimeGte: toTs(s) }, { silent: true }),
          svc.tasks.list({ pageNum: 1, pageSize: 1, createdTimeGte: endNext }, { silent: true }),
          this.total == null ? svc.tasks.list({ pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => { this.total = r.total || 0; }) : null,
        ]);
        const perDay = {};
        (rows.data || []).forEach((t) => { const d = createdOf(t); if (d) perDay[d] = (perDay[d] || 0) + 1; });
        this.perDay = perDay;
        this.baseAtEnd = Math.max(0, (this.total || 0) - (after.total || 0));
        this.setData({ state: 'ready' });
        this.draw();
      } catch (err) {
        this.setData({ state: 'error' });
      }
    },
    draw() {
      const [s, e] = this.range;
      const days = dayList(s, e);
      const add = days.map((d) => this.perDay[d] || 0);
      let data = add;
      if (this.data.metricIdx === 1) {
        // 从区间末倒推每日累计
        let acc = this.baseAtEnd;
        data = new Array(days.length);
        for (let i = days.length - 1; i >= 0; i -= 1) { data[i] = acc; acc = Math.max(0, acc - add[i]); }
      }
      this.setData({ x: days.map((d) => d.slice(5)), series: [{ name: METRICS[this.data.metricIdx], data, color: 3 }] });
    },
    onDate(e) {
      const i = e.detail.index;
      if (i === 2) { this.setData({ show: true, start: this.range[0], end: this.range[1] }); return; }
      this.range = i === 0 ? [offsetDate(-7), offsetDate(-1)] : [offsetDate(-30), offsetDate(-1)];
      this.setData({ dateIdx: i, 'dateItems[2]': '自定义' });
      this.load();
    },
    onMetric(e) {
      this.setData({ metricIdx: e.detail.index });
      if (this.data.state === 'ready') this.draw();
    },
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
