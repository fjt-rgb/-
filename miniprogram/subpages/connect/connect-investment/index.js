/**
 * 招商计划列表（原 subpages/connect/connect-investment）：读活动 metadata.planV
 * 重构：不再触底重复请求；onShow 与下拉重拉。
 */
const svc = require('../../../services/connect');
const { parseJSON } = require('../utils');
const { go } = require('../../../utils/nav');

Page({
  data: { state: 'loading', plans: [], doneCount: 0 },
  onLoad(q) { this.id = q.id; },
  onShow() { this.load(); },
  onPullDownRefresh() { this.load(); },
  async load() {
    try {
      const res = await svc.getActivity(this.id, { silent: true });
      const plans = parseJSON(((res.data || {}).metadata || {}).planV, []) || [];
      this.setData({ state: 'ready', plans: Array.isArray(plans) ? plans : [], doneCount: (Array.isArray(plans) ? plans : []).filter((p) => p.isSwitch === true).length });
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onTap(e) { go(`/subpages/connect/connect-plan/index?id=${this.id}&code=${e.currentTarget.dataset.code}`); },
  onAdd() { go(`/subpages/connect/connect-plan/index?id=${this.id}`); },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
