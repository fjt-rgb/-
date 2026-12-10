/**
 * 输入弹窗（原 AtModal + Input：添加 / 编辑分组、门店分类新建 / 改名共用）
 * properties: show title value placeholder maxlength loading
 * events: confirm{value}（已 trim，空值不触发并提示 emptyTip）· cancel
 */
Component({
  properties: {
    show: Boolean,
    title: String,
    value: String,
    placeholder: { type: String, value: '请输入' },
    emptyTip: { type: String, value: '请输入内容' },
    maxlength: { type: Number, value: 30 },
    loading: Boolean,
  },
  data: { text: '' },
  observers: {
    'show, value': function (show, value) { if (show) this.setData({ text: value || '' }); },
  },
  methods: {
    onInput(e) { this.setData({ text: e.detail.value }); },
    onCancel() { this.triggerEvent('cancel'); },
    onConfirm() {
      if (this.data.loading) return;
      const value = (this.data.text || '').trim();
      if (!value) { wx.showToast({ title: this.data.emptyTip, icon: 'none' }); return; }
      this.triggerEvent('confirm', { value });
    },
    noop() {},
  },
});
