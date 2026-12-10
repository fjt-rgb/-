/**
 * 导出任务（原 src/subpages/task/task-export）
 * B1：导出接口确定前入口隐藏；本页保留筛选表单，提交如实提示未开放（原页面只 toast「导出成功」）
 */
const types = require('../utils/types');
const { toast } = require('../../../utils/util');

Page({
  data: {
    doneOptions: ['已执行', '未执行'],
    doneIdx: 0,
    typeNames: [],
    typeIdx: 0,
    statusOptions: [{ label: '待完成', value: 'OPEN' }, { label: '已结束', value: 'CLOSE' }],
    statusIdx: 0,
    startDate: '',
    endDate: '',
    leaveOptions: ['是', '否'],
    leaveIdx: 1,
  },
  onLoad(q) {
    this.id = q.id || '';
    const names = types.TASK_TYPES.map((t) => t.name);
    const idx = Math.max(0, types.TASK_TYPES.findIndex((t) => t.type === q.type));
    this.setData({ typeNames: names, typeIdx: idx });
  },
  onPick(e) { this.setData({ [e.currentTarget.dataset.k]: Number(e.detail.value) }); },
  onDate(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  onExport() { toast('导出功能暂未开放'); }, // B1
});
