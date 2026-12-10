/** 步骤条（替代 taro-ui AtSteps）：items [{title, status: success|error|''}]，current 下标；clickable 时可点切换 */
Component({
  properties: { items: { type: Array, value: [] }, current: { type: Number, value: 0 }, clickable: Boolean },
  methods: {
    onTap(e) { if (this.data.clickable) this.triggerEvent('change', { index: Number(e.currentTarget.dataset.i) }); },
  },
});
