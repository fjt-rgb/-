/** 子任务列表（原 src/subpages/task/task-sublist）：parentId 下全部子任务，分页 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const types = require('../utils/types');
const { go } = require('../../../utils/nav');

Page({
  behaviors: [pagedList],
  onLoad(q) {
    this.parentId = q.parentId || '';
    // 原 getTypeFn：自定义任务类型名（卡片黄色类型标），会话内未缓存时拉一次
    this.typesReady = types.getCustom('TASK').length ? Promise.resolve()
      : svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('TASK', r.data)).catch(() => {});
    this.reload();
  },
  // 原 useDidShow：从子任务详情返回刷新
  onShow() { if (this.hidden) { this.hidden = false; this.reload(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    await this.typesReady;
    const r = await svc.tasks.list({ pageNum, pageSize, parentId: this.parentId }, { silent: true });
    return { data: (r.data || []).map(codec.decorateTask), total: r.total || 0 };
  },
  onOpen(e) { go(`/subpages/task/task-detail/index?id=${e.detail.id}`); },
});
