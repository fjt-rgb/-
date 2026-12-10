/**
 * 计划卡片（原 subpages/task/plan-list、plan-task-list、template-group-list、task-select-list 内联卡片合一）
 * mode=large：大封面（计划列表，复刻原卡：底部时间创建人 + 任务数环）；mode=brief：小封面 + 描述
 */
Component({
  options: { multipleSlots: true },
  properties: { item: { type: Object, value: {} }, mode: { type: String, value: 'large' }, checkable: Boolean, checked: Boolean },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { id: this.data.item.id }); },
  },
});
