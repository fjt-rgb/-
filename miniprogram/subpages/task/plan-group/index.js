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
    const page = this;
    wx.navigateTo({
      url: '/subpages/task/task-select-list/index?type=TASK',
      events: {
        async selectChange({ item }) {
          try {
            if (!(item.plans || []).some((p) => p.id === page.planId)) await svc.tasks.addPlan(item.id, page.planId);
            await svc.tasks.setPlanGroup(item.id, page.planId, page.data.name);
            toast('添加成功', 'success');
          } catch (e) { /* 请求层已提示 */ }
        },
        async selectRemove({ item }) {
          const [r] = await page.detach([item]);
          if (r.status === 'fulfilled') toast('移除成功', 'success');
        },
      },
      success: (res) => res.eventChannel.emit('init', { selected: page.data.list.map((i) => i.raw) }),
    });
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
          await svc.plans.removeGroup(this.planId, this.data.name);
          // 原只移出已加载的那几页；这里先取全组再移出
          let all = this.data.list.map((i) => i.raw);
          if (!this.data.finished) {
            const r = await svc.tasks.list({ planId: this.planId, metadataKey: 'PlanGroup', metadataValue: this.data.name, pageNum: 1, pageSize: Math.max(this.data.total || 0, 20) }, { silent: true }).catch(() => null);
            if (r && r.data) all = r.data;
          }
          await this.detach(all);
          wx.hideLoading();
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { wx.hideLoading(); }
      },
    });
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
    await this.detach(items);
    wx.hideLoading();
    toast('移除成功', 'success');
    this.onCancelRemove();
    this.reload();
  },
});
