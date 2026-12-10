/** 顶部 Tab（替代 AtTabs）：items 为字符串数组，current 下标；可横向滚动 */
Component({
  properties: { items: { type: Array, value: [] }, current: { type: Number, value: 0 }, scroll: Boolean, sticky: Boolean, top: { type: Number, value: 0 } },
  methods: { onTap(e) { const i = Number(e.currentTarget.dataset.i); if (i !== this.data.current) this.triggerEvent('change', { index: i }); } },
});
