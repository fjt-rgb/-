/** 底部按钮栏（原 BottomBtnGroup）：cancelText 可空；confirm / cancel 事件；loading 时禁用 */
Component({
  options: { multipleSlots: true },
  properties: {
    confirmText: { type: String, value: '保存' },
    cancelText: String,
    loading: Boolean,
    disabled: Boolean,
    /**
     * button：两个按钮（表单 取消 / 保存）
     * tool：列表页底栏，复刻原 List 页脚 AtTabBar —— 左「⊕ 新增」（confirm）右「批量操作」（cancel），图标 + 文字
     */
    variant: { type: String, value: 'button' },
    confirmIcon: { type: String, value: '/assets/icons/add-circle.svg' },
    cancelIcon: { type: String, value: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png' },
    /**
     * tool 变体的多项模式（如批量态「编辑标签 / 回收 / 取消编辑」）：[{key, text, icon?, danger?, disabled?}]
     * 非空时替代 confirm / cancel 两项，点击触发 itemtap {key, index}
     */
    items: { type: Array, value: [] },
  },
  methods: {
    onConfirm() {
      if (this.data.loading) return;
      this.triggerEvent(this.data.disabled ? 'disabledtap' : 'confirm');
    },
    onCancel() { this.triggerEvent('cancel'); },
    onItem(e) {
      const index = Number(e.currentTarget.dataset.i);
      const it = this.data.items[index];
      if (!it || it.disabled) return;
      this.triggerEvent('itemtap', { key: it.key, index });
    },
  },
});
