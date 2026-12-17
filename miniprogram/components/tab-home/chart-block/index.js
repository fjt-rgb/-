/**
 * 首页卡片里的一组图（原 EchartsOptions ×2 + CustomEcharts）：「日期范围」近7天 / 近30天 +「数据指标」下拉 + 折线。
 * na=true：老版这组图数据写死为 0（无接口），只画空坐标并盖「暂无数据」，不画假折线（B1）。
 * 日期、指标切换分别发 date、target 事件 {index}。
 */
const { lastDays } = require('../../../utils/util');

Component({
  properties: {
    names: { type: Array, value: [] },
    date: { type: Number, value: 0 },
    x: { type: Array, value: [] },
    series: { type: Array, value: [] },
    na: Boolean,
    loading: Boolean,
    last: Boolean,
  },
  data: { dates: ['近7天', '近30天'], target: 0, naX: [], empty: true },
  observers: {
    'na, date, series': function (na, date, series) {
      const empty = na || !(series || []).some((s) => (s.data || []).length);
      this.setData({ empty, naX: na ? lastDays(date === 1 ? 30 : 7) : [] });
    },
  },
  methods: {
    onDate(e) {
      const { index } = e.detail;
      if (index === this.data.date) return;
      this.setData({ date: index });
      this.triggerEvent('date', { index });
    },
    onTarget(event) {
      const { index } = event.detail;
      this.setData({ target: index });
      this.triggerEvent('target', { index });
    },
  },
});
