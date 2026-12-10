/**
 * 左滑操作行（替代 AtSwipeAction）：默认插槽放行内容，右侧按钮文字 text，点按钮触发 action。
 * closeKey 变化时收起（页面在操作完成 / 取消后改它）。width 为按钮宽度（px）。
 */
Component({
  properties: {
    text: { type: String, value: '删除' },
    width: { type: Number, value: 70 },
    disabled: Boolean,
    closeKey: { type: null, value: 0 },
  },
  methods: {
    onAction() { this.triggerEvent('action'); },
  },
});
