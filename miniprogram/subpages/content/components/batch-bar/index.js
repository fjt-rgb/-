/** 列表底栏两态（原 taro-base Table 底栏）：常态「新增X / 批量操作」；批量态「编辑标签 / 回收 / 取消编辑」 */
Component({
  properties: { editing: Boolean, addText: String, count: Number },
  methods: {
    onAdd() { this.triggerEvent('add'); },
    onBatch() { this.triggerEvent('batch'); },
    onTags() { this.triggerEvent('tags'); },
    onRecycle() { this.triggerEvent('recycle'); },
    onCancel() { this.triggerEvent('cancel'); },
  },
});
