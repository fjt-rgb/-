/**
 * 任务 / 计划分组（原 src/subpages/task/template-group-list）
 * 一级：type=TASK｜PLAN 分组列表（显示关联数量）+ 添加分组；二级：pid name 组内任务 / 计划分页 + 添加 / 移除 / 编辑 / 删除分组
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const types = require('../utils/types');
const C = require('../utils/consts');
const { go } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');

const DEFAULT_CATALOG = { name: '默认分组', id: 'default' };
const prompt = (title, content = '') => new Promise((resolve) => wx.showModal({
  title, content, editable: true, placeholderText: '请输入分组名称',
  success: (r) => resolve(r.confirm ? String(r.content || '').trim() : null), fail: () => resolve(null),
}));

Page({
  behaviors: [pagedList],
  data: { level: 1, type: 'TASK', kindName: '任务', groupName: '', groups: [], gLoading: true, gError: '', icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png', removing: false, removeMap: {}, removeCount: 0 },

  onLoad(q) {
    const type = q.type === 'PLAN' ? 'PLAN' : 'TASK';
    const kindName = type === 'PLAN' ? '计划' : '任务';
    this.pid = q.pid || '';
    const level = this.pid ? 2 : 1;
    const groupName = q.name ? decodeURIComponent(q.name) : '';
    this.setData({ type, kindName, level, groupName });
    wx.setNavigationBarTitle({ title: level === 2 ? groupName : `${kindName}分组` });
    if (level === 1) { this.loadGroups(); return; }
    // 原 getTypeFn：组内卡片的自定义类型名，会话内未缓存时拉一次
    this.typesReady = types.getCustom(type).length ? Promise.resolve()
      : svc.customTypes(type === 'PLAN' ? 'PLAN_TYPE_MANAGE' : 'TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom(type, r.data)).catch(() => {});
    this.reload();
  },
  onShow() { if (this.hidden) { this.hidden = false; if (this.data.level === 1) this.loadGroups(); else this.reload(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { if (this.data.level === 1) this.loadGroups().finally(() => wx.stopPullDownRefresh()); else this.reload(); },
  onReachBottom() { if (this.data.level === 2) this.loadMore(); },

  /* ---------- 一级 ---------- */
  async loadGroups() {
    const request = this.groupsRequest = {};
    this.setData({ gLoading: !this.data.groups.length, gError: '' });
    try {
      const { data } = await svc.catalogs.all(this.data.type, { silent: true });
      if (request !== this.groupsRequest) return;
      const list = (data || []).map((c) => ({ id: c.id, name: c.name, count: '' }));
      this.setData({ groups: list, gLoading: false });
      // 关联数量（重构新增）
      const svcList = this.data.type === 'PLAN' ? svc.plans.list : svc.tasks.list;
      list.forEach((group) => {
        svcList({ catalogId: group.id, pageNum: 1, pageSize: 1 }, { silent: true }).then((result) => {
          if (request !== this.groupsRequest) return;
          const index = this.data.groups.findIndex((entry) => entry.id === group.id);
          if (index >= 0) this.setData({ [`groups[${index}].count`]: result.total || 0 });
        }).catch(() => {});
      });
    } catch (e) {
      if (request === this.groupsRequest) this.setData({ gLoading: false, gError: (e && e.message) || '加载失败' });
    }
  },
  onGroup(e) {
    const g = this.data.groups[e.currentTarget.dataset.i];
    go(`/subpages/task/template-group-list/index?type=${this.data.type}&pid=${g.id}&name=${encodeURIComponent(g.name)}`);
  },
  async onAddGroup() {
    const name = await prompt('添加分组');
    if (name === null) return;
    if (!name) { toast('请输入分组名称'); return; }
    await svc.catalogs.create({ name, type: this.data.type, order: '', icon: '' });
    toast('创建成功', 'success');
    this.loadGroups();
  },

  /* ---------- 二级 ---------- */
  async fetchPage({ pageNum, pageSize }) {
    const isPlan = this.data.type === 'PLAN';
    await this.typesReady;
    const r = await (isPlan ? svc.plans.list : svc.tasks.list)({ catalogId: this.pid, pageNum, pageSize }, { silent: true });
    return { data: (r.data || []).map(isPlan ? codec.decoratePlan : codec.decorateTask), total: r.total || 0 };
  },
  onOpen(e) { if (!this.data.removing) go(`/subpages/task/${this.data.type === 'PLAN' ? 'plan' : 'task'}-detail/index?id=${e.detail.id}`); },
  onAdd() {
    const page = this;
    const isPlan = this.data.type === 'PLAN';
    const catalog = { id: this.pid, name: this.data.groupName };
    wx.navigateTo({
      url: `/subpages/task/task-select-list/index?type=${this.data.type}`,
      events: {
        async selectChange({ item }) {
          await (isPlan ? svc.plans.update : svc.tasks.update)({ ...item, catalogs: [catalog] });
        },
        async selectRemove({ item }) {
          await (isPlan ? svc.plans.update : svc.tasks.update)({ ...item, catalogs: [DEFAULT_CATALOG] });
        },
      },
      success: (res) => res.eventChannel.emit('init', { selected: page.data.list.map((i) => i.raw) }),
    });
  },
  onManage() {
    wx.showActionSheet({
      itemList: ['编辑当前分组', `移除${this.data.kindName}`, '删除该分组'],
      success: async ({ tapIndex }) => {
        if (tapIndex === 0) {
          const name = await prompt('编辑分组', this.data.groupName);
          if (name === null) return;
          if (!name) { toast('请输入分组名称'); return; }
          const cur = (await svc.catalogs.get(this.pid)).data || {};
          await svc.catalogs.update({ ...cur, id: this.pid, name });
          this.setData({ groupName: name });
          wx.setNavigationBarTitle({ title: name });
          toast('编辑成功', 'success');
        } else if (tapIndex === 1) {
          // 原版组内无内容时此项不响应
          if (!this.data.list.length) { toast(`暂无可移除的${this.data.kindName}`); return; }
          this.setData({ removing: true, removeMap: {}, removeCount: 0 });
        } else {
          if (!(await confirm('请确认是否要删除该分组'))) return;
          await svc.catalogs.remove(this.pid);
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        }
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
    const items = this.data.list.filter((i) => this.data.removeMap[i.id]);
    if (!items.length) { toast('请选择需要移除的内容'); return; }
    const isPlan = this.data.type === 'PLAN';
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await Promise.allSettled(items.map(async (item) => (isPlan ? svc.plans.update : svc.tasks.update)({ ...item.raw, catalogs: [DEFAULT_CATALOG] })));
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
