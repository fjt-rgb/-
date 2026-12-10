/** 计划任务（原 src/subpages/task/plan-task-list）：任务关联的计划；重构只传 taskId，页内取计划 */
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const { go } = require('../../../utils/nav');

Page({
  data: { list: [], loading: true, error: '' },
  onLoad(q) { this.taskId = q.taskId || ''; this.load(); },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const t = (await svc.tasks.get(this.taskId, { silent: true })).data || {};
      const plans = (t.plans || []).filter((p) => p && p.id);
      const list = await Promise.all(plans.map((p) => svc.plans.get(p.id, { silent: true }).then((r) => r.data).catch(() => null)));
      this.setData({ list: list.filter(Boolean).map(codec.decoratePlan), loading: false });
    } catch (e) {
      this.setData({ loading: false, error: (e && e.message) || '加载失败' });
    }
  },
  onOpen(e) { go(`/subpages/task/plan-detail/index?id=${e.detail.id}`); },
});
