/** 卡片（原 taro-base Card）：白底圆角，粗体标题行 + 右侧 extra 插槽 */
Component({
  options: { multipleSlots: true },
  properties: { title: { type: String, value: '', optionalTypes: [null] }, extra: String, link: Boolean },
  methods: { onExtra() { this.triggerEvent('extra'); } },
});
