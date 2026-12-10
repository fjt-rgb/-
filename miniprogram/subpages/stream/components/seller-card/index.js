/** 商家卡（原 stream-seller-list getNode）：logo、名称 + 行业徽标、简介、统计、添加时间；可勾选 / 右侧按钮 */
Component({
  properties: { item: Object, checkable: Boolean, checked: Boolean, extra: String },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { id: this.data.item.id }); },
    onExtra() { this.triggerEvent('extra', { id: this.data.item.id }); },
  },
});
