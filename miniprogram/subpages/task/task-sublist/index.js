/** 子任务列表（原 src/subpages/task/task-sublist）：parentId 下全部子任务，分页 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const { go } = require('../../../utils/nav');

Page({
  behaviors: [pagedList],
  onLoad(q) { this.parentId = q.parentId || ''; this.reload(); },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const r = await svc.tasks.list({ pageNum, pageSize, parentId: this.parentId }, { silent: true });
    return { data: (r.data || []).map(codec.decorateTask), total: r.total || 0 };
  },
  onOpen(e) { go(`/subpages/task/task-detail/index?id=${e.detail.id}`); },
});
