/**
 * 区间选择浮层（替代 AtFloatLayout + AtCalendar 区间，原 user-list / 客户枢纽 / 商户详情）
 * 校验沿用原文案：未选完「请选择时间范围」，结束早于开始「请至少选择1天」
 * 事件 confirm {start, end}（YYYY-MM-DD）、close
 */
const { formatDate } = require('../../../../utils/util');

Component({
  properties: { show: Boolean, start: String, end: String, title: { type: String, value: '选择时间范围' } },
  data: { s: '', e: '', today: '' },
  observers: {
    show(v) { if (v) this.setData({ s: this.data.start, e: this.data.end, today: formatDate(Date.now()) }); },
  },
  methods: {
    onStart(e) { this.setData({ s: e.detail.value }); },
    onEnd(e) { this.setData({ e: e.detail.value }); },
    onClose() { this.triggerEvent('close'); },
    onOk() {
      const { s, e } = this.data;
      if (!s || !e) { wx.showToast({ title: '请选择时间范围', icon: 'none' }); return; }
      if (s > e) { wx.showToast({ title: '请至少选择1天', icon: 'none' }); return; }
      this.triggerEvent('confirm', { start: s, end: e });
    },
  },
});
