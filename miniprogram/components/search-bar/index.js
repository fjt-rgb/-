/** 搜索框：输入防抖 300ms 触发 search；确认键立即触发；清空触发 search('') */
Component({
  properties: { placeholder: { type: String, value: '搜索' }, value: String, sticky: Boolean, variant: { type: String, value: '' } },
  data: { kw: '' },
  observers: { value(value) { clearTimeout(this.t); this.setData({ kw: value || '' }); } },
  lifetimes: { detached() { clearTimeout(this.t); } },
  methods: {
    reset() { clearTimeout(this.t); this.setData({ kw: '' }); },
    onInput(e) {
      this.setData({ kw: e.detail.value });
      clearTimeout(this.t);
      this.t = setTimeout(() => this.triggerEvent('search', { value: this.data.kw.trim() }), 300);
    },
    onConfirm() { clearTimeout(this.t); this.triggerEvent('search', { value: this.data.kw.trim() }); },
    onClear() { this.reset(); this.triggerEvent('search', { value: '' }); },
  },
});
