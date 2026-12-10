/** 上下游卡（原 stream-list getNode；large 为原列表大图版式）：封面、名称 + 类型徽标、简介、创建人、时间、标签；可勾选；footer 显示「…」「编辑」 */
Component({
  properties: { item: Object, checkable: Boolean, checked: Boolean, footer: Boolean, extra: String, large: Boolean },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { id: this.data.item.id }); },
    onMore() { this.triggerEvent('more', { id: this.data.item.id }); },
    onEdit() { this.triggerEvent('edit', { id: this.data.item.id }); },
    onExtra() { this.triggerEvent('extra', { id: this.data.item.id }); },
  },
});
