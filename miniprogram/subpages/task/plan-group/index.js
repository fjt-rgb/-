/** 计划内分组（原 src/subpages/task/plan-group）：组内任务分页；添加任务、移除任务（多选）、删除分组 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const types = require('../utils/types');
const { go } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { name: '', removing: false, removeMap: {}, removeCount: 0 },
  onLoad(q) {
    this.planId = q.id || '';
    const name = q.name || q.pid; // 原参数 pid = 组名
    this.setData({ name: name ? decodeURIComponent(name) : '' });
    if (this.data.name) wx.setNavigationBarTitle({ title: this.data.name }); // 原 level=2 标题为组名
    // 类型角标含自定义任务类型（原 TASK_TYPE_MANAGE）
    svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('TASK', r.data)).catch(() => {}).then(() => this.reload());
  },
  onShow() { if (this.hidden) { this.hidden = false; this.reload(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const r = await svc.tasks.list({ planId: this.planId, metadataKey: 'PlanGroup', metadataValue: this.data.name, pageNum, pageSize }, { silent: true });
    return { data: (r.data || []).map(codec.decorateTask), total: r.total || 0 };
  },
  onOpen(e) { go(`/subpages/task/task-detail/index?id=${e.detail.id}`); },
  /** 添加任务：未在计划内先挂计划，再归入本组 */
  onAdd() {
    wx.navigateTo({
      url: '/subpages/task/task-select-list/index?type=TASK',
      success: (res) => res.eventChannel.emit('init', {
        selected: this.data.list.map((i) => i.raw),
        saveSelection: (changes) => this.saveGroupSelection(changes),
        saveErrorText: '保存分组任务失败，请重试',
      }),
    });
  },
  async saveGroupSelection({ added, removed }) {
    const target = this.data.name;
    const readTask = async ({ id }) => {
      const { data } = await svc.tasks.get(id, { silent: true });
      if (!data || data.id !== id) throw Error('任务详情无效');
      return data;
    };
    const [tasks, removals] = await Promise.all([Promise.all(added.map(readTask)), Promise.all(removed.map(readTask))]);
    const inPlan = (item) => (item.plans || []).some((plan) => plan.id === this.planId);
    const groupOf = (item) => (item.metadata || {}).PlanGroup;
    const moves = tasks.filter((item) => inPlan(item) && groupOf(item) && groupOf(item) !== target);
    if (moves.length) {
      const details = moves.map((item) => `${item.name || item.id}：${groupOf(item)} → ${target}`).join('\n');
      if (!(await confirm(details, '确认移动任务？'))) return;
    }
    for (const item of tasks) {
      if (!inPlan(item)) await svc.tasks.addPlan(item.id, this.planId);
      if (!inPlan(item) || groupOf(item) !== target) await svc.tasks.setPlanGroup(item.id, this.planId, target);
    }
    const results = await this.detach(removals.filter((item) => inPlan(item) && groupOf(item) === target));
    if (results.some((result) => result.status === 'rejected')) throw Error('任务移出失败');
    if (added.length || removed.length) toast('操作成功', 'success');
    return true;
  },
  /** 从计划移出：过滤 plans 并清空组名 */
  detach(items) {
    return Promise.allSettled(items.map((t) => svc.tasks.update({
      ...t, plans: (t.plans || []).filter((p) => p.id !== this.planId), metadata: { ...(t.metadata || {}), PlanGroup: '' },
    })));
  },
  onManage() {
    wx.showActionSheet({
      itemList: ['移除任务', '删除该分组'],
      success: async ({ tapIndex }) => {
        if (tapIndex === 0) {
          if (!this.data.list.length) { toast('暂无可移除的任务'); return; } // 原：列表为空时该项不生效
          this.setData({ removing: true, removeMap: {}, removeCount: 0 });
          return;
        }
        if (!(await confirm('删除分组后，组内任务将移出本计划', '确认删除该分组？'))) return;
        wx.showLoading({ title: '请稍后', mask: true });
        try {
          await this.deleteVerifiedGroup();
          wx.hideLoading();
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (error) { wx.hideLoading(); toast('未确认分组删除，请刷新核对'); this.reload(); }
      },
    });
  },
  async deleteVerifiedGroup() {
    const read = (pageNum) => svc.tasks.list({ planId: this.planId, metadataKey: 'PlanGroup', metadataValue: this.data.name, pageNum, pageSize: 100 }, { silent: true });
    const tasks = new Map();
    let total;
    for (let pageNum = 1; ; pageNum++) {
      const result = await read(pageNum);
      if (pageNum === 1) total = Number(result.total);
      if (result.total == null || !Number.isSafeInteger(total) || total !== Number(result.total) || !Array.isArray(result.data)) throw Error('分组数量异常');
      for (const item of result.data) {
        if (!item.id || tasks.has(item.id)) throw Error('任务清单异常');
        tasks.set(item.id, item);
      }
      if (tasks.size === total) break;
      if (!result.data.length || tasks.size > total) throw Error('任务清单不完整');
    }
    const items = Array.from(tasks.values());
    for (let offset = 0; offset < items.length; offset += 8) {
      const results = await this.detach(items.slice(offset, offset + 8));
      if (results.some((result) => result.status !== 'fulfilled')) throw Error('任务移出失败');
    }
    const remaining = await read(1);
    if (![0, '0'].includes(remaining.total) || !Array.isArray(remaining.data) || remaining.data.length) throw Error('仍有任务');
    await svc.plans.removeGroup(this.planId, this.data.name);
  },
  onCheck(e) {
    const map = { ...this.data.removeMap };
    if (map[e.detail.id]) delete map[e.detail.id]; else map[e.detail.id] = true;
    this.setData({ removeMap: map, removeCount: Object.keys(map).length });
  },
  onCancelRemove() { this.setData({ removing: false, removeMap: {}, removeCount: 0 }); },
  async onRemove() {
    const items = this.data.list.filter((i) => this.data.removeMap[i.id]).map((i) => i.raw);
    if (!items.length) { toast('请选择需要移除的内容'); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await this.detach(items);
    wx.hideLoading();
    const failed = items.filter((item, index) => results[index].status === 'rejected');
    if (failed.length) {
      const removeMap = {};
      failed.forEach((item) => { removeMap[item.id] = true; });
      this.setData({ removeMap, removeCount: failed.length, list: this.data.list.filter((item) => !this.data.removeMap[item.id] || removeMap[item.id]) });
      toast(`${failed.length}条移除失败，请重试`);
      return;
    }
    toast('移除成功', 'success');
    this.onCancelRemove();
    this.reload();
  },
});
