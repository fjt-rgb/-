/**
 * 任务卡片（原 subpages/task/task-list、task-sublist、template-group-list、task-select-list 内联卡片合一）
 * mode=list：右侧灰框完成数 / 阶段 + 创建人行 + 操作行「…」「编辑」（复刻原 task-list 卡片）；mode=brief：右上完成状态，底部创建人或执行人
 * events: open · check · more · export · edit（均带 {id}）
 */
Component({
  options: { multipleSlots: true },
  properties: {
    item: { type: Object, value: {} },
    mode: { type: String, value: 'list' },
    checkable: Boolean,
    checked: Boolean,
    person: { type: String, value: 'owner' }, // owner 创建人 | exec 执行人
  },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { id: this.data.item.id }); },
    onMore() { this.triggerEvent('more', { id: this.data.item.id }); },
    onExport() { this.triggerEvent('export', { id: this.data.item.id }); },
    onEdit() { this.triggerEvent('edit', { id: this.data.item.id }); },
  },
});
