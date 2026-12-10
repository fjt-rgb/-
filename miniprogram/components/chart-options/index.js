/** 图表选项行（原 EchartsOptions）：type=tags 圆角标签 | options 下拉 */
Component({
  properties: {
    title: String,
    type: { type: String, value: 'tags' },
    items: { type: Array, value: [] },
    current: { type: Number, value: 0 },
    hideTitle: Boolean,
  },
  methods: {
    onTag(e) { this.triggerEvent('change', { index: Number(e.currentTarget.dataset.i) }); },
    onPick(e) { this.triggerEvent('change', { index: Number(e.detail.value) }); },
  },
});
