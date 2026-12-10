/** 底部弹层：show 控制；点遮罩 / 关闭触发 close */
Component({
  options: { multipleSlots: true },
  properties: { show: Boolean, title: String, round: { type: Boolean, value: true } },
  methods: { onClose() { this.triggerEvent('close'); }, noop() {} },
});
