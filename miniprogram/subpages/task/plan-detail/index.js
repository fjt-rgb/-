/**
 * 计划详情（原 src/subpages/task/plan-detail）：计划 / 任务 / 设置
 * 重构：导航「…」编辑 / 删除；去掉无用 fb 请求；任务组各自展开；A28：T35 计划任务 Tab 提供「新增动作」
 * 外壳用公共 info-shell（theme=brand 青色头）；任务组内任务行复刻原卡（封面、类型角标、起止时间、创建人、子任务数）
 */
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { pickContacts } = require('../utils/contacts');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');

const C = 'https://feibingassets.cdn.bcebos.com/';
const TABS = [
  { title: '计划', icon: `${C}common/%E8%AE%A1%E5%88%92.svg`, selectedIcon: `${C}common/%E8%AE%A1%E5%88%92act.svg` },
  { title: '任务', icon: `${C}common/%E4%BB%BB%E5%8A%A1.svg`, selectedIcon: `${C}common/%E4%BB%BB%E5%8A%A1act.svg` },
  { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
];
const prompt = (title, content = '') => new Promise((resolve) => wx.showModal({
  title, content, editable: true, placeholderText: '请输入分组名称',
  success: (r) => resolve(r.confirm ? String(r.content || '').trim() : null), fail: () => resolve(null),
}));

Page({
  data: {
    tabs: TABS, titles: ['计划', '任务', '设置'], current: 0, trendsLoading: true, loading: true, error: '', plan: null, desc: '', qrPath: '', isT35: false,
    members: [], memberTotal: 0, tags: [], tagsText: '', catalogName: '', trends: [], groups: [], memberShow: false, avatar: codec.DEFAULT_AVATAR,
  },
  onLoad(q) {
    this.id = q.id || (q.scene ? decodeURIComponent(q.scene).replace(/^id=/, '') : '');
    this.load();
  },
  onShow() { if (this.hidden) { this.hidden = false; this.load(true); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.load(true).finally(() => wx.stopPullDownRefresh()); },

  async load(quiet) {
    const request = this.planRequest = {};
    if (!this.id) { this.setData({ loading: false, error: '未找到该计划' }); return; }
    if (!quiet) this.setData({ loading: true, error: '' });
    try {
      const p = (await svc.plans.get(this.id, { silent: true })).data || {};
      if (request !== this.planRequest) return;
      if (!p.id) throw Error('计划不存在');
      this.plan = p;
      const catalogName = ((p.catalogs || [])[0] || {}).name || '默认分组';
      const members = (p.members || []).map((m) => ({ id: m.id || m.eid, openid: m.eid || m.id, name: m.name || '' }));
      this.setData({
        loading: false, error: '',
        plan: { id: p.id, name: p.name, icon: (p.metadata && p.metadata.icon) || '', typeName: types.planTypeName(p.type) },
        desc: `${catalogName}  ${p.createdTime ? formatDate(p.createdTime, 'YYYY-MM-DD HH:mm') : '-'}`,
        qrPath: `subpages/task/plan-detail/index?id=${p.id}`,
        isT35: p.type === 'PLAN_T35',
        members, memberTotal: members.length,
        corpId: p.sellerId || (p.seller && p.seller.id) || '',
        tags: (p.tags || []).map((t) => t.name),
        tagsText: (p.tags || []).map((t) => t.name).join(','),
        catalogName,
      });
      this.loadGroups(p.planGroups || []);
      svc.footprints({ targetType: 'plan', targetId: this.id }, { silent: true })
        .then((r) => this.setData({ trends: r.data || [], trendsLoading: false }))
        .catch(() => this.setData({ trendsLoading: false }));
    } catch (e) {
      // 不弹后端原话
      if (request === this.planRequest) this.setData({ loading: false, error: '计划加载失败，请稍后重试' });
    }
  },
  retry() { this.load(); },
  /** 每个计划内分组拉任务（前 20，展示前 3，各自展开）；类型角标含自定义任务类型（原 TASK_TYPE_MANAGE，只拉一次） */
  async loadGroups(names) {
    const request = this.groupsRequest = {};
    if (!this.typesP) this.typesP = svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('TASK', r.data)).catch(() => { this.typesP = null; });
    await this.typesP;
    const prev = {};
    this.data.groups.forEach((g) => { prev[g.name] = g.open; });
    const groups = await Promise.all(names.map((name) => this.fetchGroup(name, !!prev[name])));
    if (request === this.groupsRequest) this.setData({ groups });
  },
  async fetchGroup(name, open) {
    try {
      const result = await svc.tasks.list({ planId: this.id, metadataKey: 'PlanGroup', metadataValue: name, pageNum: 1, pageSize: 20 }, { silent: true });
      return { name, open, total: result.total || 0, tasks: (result.data || []).map(codec.decorateTask) };
    } catch (error) { return { name, open, error: true, tasks: [] }; }
  },
  async retryGroup(event) {
    const index = event.currentTarget.dataset.index;
    const group = this.data.groups[index];
    const request = this.groupsRequest;
    const result = await this.fetchGroup(group.name, group.open);
    if (request === this.groupsRequest && this.data.groups[index] === group) this.setData({ [`groups[${index}]`]: result });
  },
  onTab(e) { this.setData({ current: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },

  /* ---------- 计划 Tab ---------- */
  onAllStaff() { go(`/subpages/task/plan-staff-list/index?planId=${this.id}&type=PLAN`); },
  async onTags() {
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=PLAN_TAG&title=' + encodeURIComponent('计划标签'), { selected: this.plan.tags || [] }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'PLAN_TAG' } }));
    await svc.plans.putTags(this.id, tags);
    toast('操作成功', 'success');
    this.load(true);
  },
  onTrends() { go(`/compon/trends-list/index?targetType=plan&id=${this.id}`); },

  /* ---------- 任务 Tab ---------- */
  async onAddGroup() {
    const name = await prompt('添加分组');
    if (name === null) return;
    if (!name) { toast('请输入分组名称'); return; }
    await svc.plans.addGroup(this.id, name);
    toast('创建成功', 'success');
    this.load(true);
  },
  onGroup(e) { go(`/subpages/task/plan-group/index?id=${this.id}&name=${encodeURIComponent(e.currentTarget.dataset.name)}`); },
  toggleGroup(e) { const i = e.currentTarget.dataset.i; this.setData({ [`groups[${i}].open`]: !this.data.groups[i].open }); },
  onTask(e) { go(`/subpages/task/task-detail/index?id=${e.currentTarget.dataset.id}`); },
  onAction() { go(`/subpages/task/action-edit/index?planId=${this.id}&planName=${encodeURIComponent(this.plan.name || '')}`); }, // A28

  /* ---------- 设置 Tab ---------- */
  async onAddMember() {
    const list = await pickContacts(this.data.members.map((m) => m.openid));
    if (!list || !list.length) return;
    await svc.plans.addMembers(this.id, list);
    toast('操作成功', 'success');
    this.load(true);
  },
  onDelMember() { go(`/subpages/task/plan-staff-list/index?planId=${this.id}&type=PLAN&deleteStaff=true`); },
  openMembers() { this.setData({ memberShow: true }); },
  closeMembers() { this.setData({ memberShow: false }); },
  async onCatalog() {
    const cur = ((this.plan.catalogs || [])[0] || {}).id || '';
    const r = await openPage(`/subpages/task/group-select-list/index?type=PLAN&checkId=${cur}`, {}, 'groupChoose').catch(() => null);
    if (!r) return;
    const catalogs = r.item ? [{ id: r.item.id, name: r.item.name }] : [{ id: 'default', name: '默认分组' }];
    await svc.plans.update({ ...this.plan, catalogs });
    toast('修改分组成功', 'success');
    this.load(true);
  },
  onTemplate() { toast('暂不支持修改计划模版'); }, // A29：计划模版只读

  /* ---------- 「…」 ---------- */
  onMore() {
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: async ({ tapIndex }) => {
        if (tapIndex === 0) { go(`/subpages/task/plan-addAndEdit/index?id=${this.id}&type=${encodeURIComponent(this.plan.type || '')}`); return; }
        if (!(await confirm('删除后相应计划将会永久失效', '确认删除此计划？'))) return;
        await svc.plans.remove(this.id);
        toast('操作成功', 'success');
        setTimeout(() => wx.navigateBack(), 1000);
      },
    });
  },
});
