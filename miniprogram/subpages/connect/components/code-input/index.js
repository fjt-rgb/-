/** 6 格企业服务码输入（透明 input 覆盖）：只收字母数字并转大写（原 connect-report-edit） */
Component({
  properties: { value: { type: String, value: '' }, disabled: Boolean, length: { type: Number, value: 6 } },
  data: { cells: [], focus: false },
  observers: {
    'value, length': function (v, n) {
      const s = v || '';
      this.setData({ cells: Array.from({ length: n }, (_, i) => s[i] || '') });
    },
  },
  methods: {
    onInput(e) {
      const raw = e.detail.value || '';
      const v = raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase().slice(0, this.data.length);
      this.triggerEvent('change', { value: v });
      return v;
    },
    onFocus() { this.setData({ focus: true }); },
    onBlur() { this.setData({ focus: false }); },
  },
});
