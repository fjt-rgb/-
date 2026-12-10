/** 搜索框：输入防抖 300ms 触发 search；确认键立即触发；清空触发 search('') */
Component({
  properties: { placeholder: { type: String, value: '搜索' }, value: String, sticky: Boolean, variant: { type: String, value: '' } },
  data: { kw: '' },
  observers: { value(v) { this.setData({ kw: v || '' }); } },
  methods: {
    onInput(e) {
      this.setData({ kw: e.detail.value });
      clearTimeout(this.t);
      this.t = setTimeout(() => this.triggerEvent('search', { value: this.data.kw.trim() }), 300);
    },
    onConfirm() { clearTimeout(this.t); this.triggerEvent('search', { value: this.data.kw.trim() }); },
    onClear() { this.setData({ kw: '' }); clearTimeout(this.t); this.triggerEvent('search', { value: '' }); },
  },
});
