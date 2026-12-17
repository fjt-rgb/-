/**
 * 任务首页（原 src/subpages/task/index）：任务 / 计划 / 管理 三页签，外壳用公共 info-shell（橙色模块首页）
 * 复刻原版区块与顺序：全部数（居中大数字）→ 任务数据（三格 + 日期范围 / 数据指标折线）→ 任务类型（分段 + 行）
 *   → 自定义任务类型（查看全部）→ 任务工具（两列）→ 最新动态
 * B1：「目前暂未完成任务数」原写死 22，口径待确认，显示「—」；折线原为假数据，改为按任务创建时间统计（task-chart）
 */
const svc = require('../../../services/task');
const types = require('../utils/types');
const { go, openPage } = require('../../../utils/nav');
const { getStaffPosition } = require('../../../utils/seller');

const C = 'https://feibingassets.cdn.bcebos.com/';
const IMG = `${C}images/connect/`;
const TABS = [
  { title: '任务', icon: `${C}common/%E4%BB%BB%E5%8A%A1.svg`, selectedIcon: `${C}common/%E4%BB%BB%E5%8A%A1act.svg` },
  { title: '计划', icon: `${C}common/%E8%AE%A1%E5%88%92.svg`, selectedIcon: `${C}common/%E8%AE%A1%E5%88%92act.svg` },
  { title: '管理', noHead: true, icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
];
const HEADS = [
  { title: '任务', desc: '任务是协同执行的基本单元，我们通过一个任务安排一组人完成一件事情', icon: `${C}common/%E4%BB%BB%E5%8A%A1%20(1)m.svg`, create: '任务', createIcon: `${C}common/%E4%BB%BB%E5%8A%A1act.svg` },
  // 原计划页签 functionTitle 被注释，「创建一个」行显示为空标题；这里补成「计划」
  { title: '计划', desc: '计划是一个为了一个目标形成的执行分解序列， 由多项基本任务组成的工作清单', icon: `${C}common/%E8%AE%A1%E5%88%92%E4%BB%BB%E5%8A%A1m.svg`, create: '计划', createIcon: `${C}common/%E8%AE%A1%E5%88%92act.svg` },
  { title: '管理', desc: '', icon: '', create: '' },
];
const TASK_TOOLS = [
  { name: '任务分组', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, url: '/subpages/task/template-group-list/index?type=TASK' },
  { name: '任务标签', icon: `${IMG}%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, url: '/pages/subpackage/tag/tag-list/index?type=TASK_TAG' },
  { name: '任务优先级', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E4%BC%98%E5%85%88%E7%BA%A7.png`, url: '/subpages/task/task-risk-list/index?type=Task_PROIO_MANAGE' },
  { name: '任务风险级', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E9%A3%8E%E9%99%A9.png`, url: '/subpages/task/task-risk-list/index?type=Task_Risk_MANAGE' },
];
const PLAN_TOOLS = [
  { name: '计划分组', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, url: '/subpages/task/template-group-list/index?type=PLAN' },
  { name: '计划标签', icon: `${IMG}%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, url: '/pages/subpackage/tag/tag-list/index?type=PLAN_TAG' },
];
const MANAGE = [
  { name: '任务模板管理', desc: '新增和编辑任务模板，设置执行时间、提醒和重复规则。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, url: '/pages/subpackage/template/index?mode=manage&type=TASK_TEMPLATE' },
  { name: '任务类型管理', desc: '通过定义不同任务的类型，我们可以根据使用场景使用对应类型的任务。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, url: '/compon/type-list/index?mode=manage&type=TASK_TYPE_MANAGE', kind: 'TASK' },
  { name: '任务分组管理', desc: '通过定义不同的场景分组，我们可以结合任务的场景对任务进行分组管理。', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, url: '/subpages/task/template-group-list/index?type=TASK' },
  { name: '任务标签管理', desc: '通过定义任务标签，我们可以更加细分的管理任务。', icon: `${IMG}%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, url: '/pages/subpackage/tag/tag-list/index?type=TASK_TAG' },
  { name: '任务优先级管理', desc: '通过自定义任务优先级，我们可以对任务进行优先级管理。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E4%BC%98%E5%85%88%E7%BA%A7.png`, url: '/subpages/task/task-risk-list/index?type=Task_PROIO_MANAGE' },
  { name: '任务风险级管理', desc: '通过定义不同的任务风险级，我们可以对不同任务完成的风险进行分类管理。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E9%A3%8E%E9%99%A9.png`, url: '/subpages/task/task-risk-list/index?type=Task_Risk_MANAGE' },
  { name: '计划类型管理', desc: '通过定义不同的计划类型，我们可以对特定主题的任务模式进行分类管理。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, url: '/compon/type-list/index?mode=manage&type=PLAN_TYPE_MANAGE', kind: 'PLAN' },
  { name: '计划分组管理', desc: '通过定义不同的场景分组，我们可以结合计划的场景对计划进行分组管理。', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, url: '/subpages/task/template-group-list/index?type=PLAN' },
  { name: '计划标签管理', desc: '通过定义计划标签，我们可以更加细分的管理计划。', icon: `${IMG}%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, url: '/pages/subpackage/tag/tag-list/index?type=PLAN_TAG' },
];

const groupsView = (groups) => groups.map((g) => ({ name: g.name, items: g.children.map((c) => ({ name: c.name, type: c.type, icon: c.icon })) }));

Page({
  data: {
    allowed: true,
    checking: true,
    tabs: TABS,
    current: 0,
    head: HEADS[0],
    taskTools: TASK_TOOLS,
    planTools: PLAN_TOOLS,
    manage: MANAGE,
    taskGroups: groupsView(types.TASK_GROUPS),
    planGroups: groupsView(types.PLAN_GROUPS),
    taskTypeIdx: 0,
    planTypeIdx: 0,
    taskExpand: false,
    planExpand: false,
    stats: { total: 0, today: 0, month: 0 },
    statsLoading: true,
    custom: [],
    customLoading: true,
    taskTrends: [],
    taskTrendsState: 'loading',
    planTotal: 0,
    planTrends: [],
    planLoaded: false,
  },

  async onLoad() {
    // A2：仅管理端；非管理员不开放
    const pos = await getStaffPosition().catch(() => '');
    const allowed = pos === 'ADMIN';
    this.setData({ allowed, checking: false });
    if (allowed) this.loadTask();
  },
  onShow() {
    // 从创建 / 管理子页返回后刷新统计与动态
    if (this.shown && this.data.allowed) {
      if (this.data.current === 0) this.loadTask(true);
      if (this.data.current === 1) this.loadPlan();
    }
    this.shown = true;
  },
  onPullDownRefresh() {
    const p = this.data.current === 1 ? this.loadPlan() : this.loadTask(true);
    Promise.resolve(p).finally(() => wx.stopPullDownRefresh());
  },

  onTab(e) {
    const current = e.detail.index;
    this.setData({ current, head: HEADS[current] });
    if (current === 1 && !this.data.planLoaded) this.loadPlan();
  },

  /** 任务页签：统计 + 自定义类型 + 动态 */
  async loadTask(quiet) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const count = (extra) => svc.tasks.list({ pageNum: 1, pageSize: 1, ...extra }, { silent: true }).then((r) => r.total || 0).catch(() => 0);
    if (!quiet) this.setData({ statsLoading: true, customLoading: true });
    // 统计、自定义类型、动态互不依赖：同时发出（原先等统计回来才取后两项）
    const stats = Promise.all([count({}), count({ createdTimeGte: today }), count({ createdTimeGte: month })]);
    svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => {
      const list = types.setCustom('TASK', r.data);
      this.setData({ custom: list.slice(0, 5), customLoading: false });
    }).catch(() => this.setData({ customLoading: false }));
    this.loadTaskTrends();
    if (quiet) { const c = this.selectComponent('#taskChart'); if (c) c.reload(); }
    const [total, todayN, monthN] = await stats;
    this.setData({ stats: { total, today: todayN, month: monthN }, statsLoading: false });
  },

  loadTaskTrends() {
    if (!this.data.taskTrends.length) this.setData({ taskTrendsState: 'loading' });
    return svc.footprints({ targetType: 'task_v2' }, { silent: true })
      .then((r) => this.setData({ taskTrends: r.data || [], taskTrendsState: 'ready' }))
      .catch(() => this.setData({ taskTrendsState: 'error' }));
  },

  async loadPlan() {
    const [res, fp] = await Promise.all([
      svc.plans.list({ pageNum: 1, pageSize: 1 }, { silent: true }).catch(() => ({ total: 0 })),
      svc.footprints({ targetType: 'plan' }, { silent: true }).catch(() => ({ data: [] })),
    ]);
    this.setData({ planTotal: res.total || 0, planTrends: fp.data || [], planLoaded: true });
  },

  onTaskTypeTab(e) { this.setData({ taskTypeIdx: Number(e.currentTarget.dataset.i) }); },
  onPlanTypeTab(e) { this.setData({ planTypeIdx: Number(e.currentTarget.dataset.i) }); },
  toggleTaskExpand() { this.setData({ taskExpand: !this.data.taskExpand }); },
  togglePlanExpand() { this.setData({ planExpand: !this.data.planExpand }); },

  onTaskType(e) {
    const { type, name } = e.currentTarget.dataset;
    go(`/subpages/task/task-list/index?type=${encodeURIComponent(type)}&name=${encodeURIComponent(name)}`);
  },
  onPlanType(e) { go(`/subpages/task/plan-list/index?type=${encodeURIComponent(e.currentTarget.dataset.type)}`); },
  goTaskList() { go('/subpages/task/task-list/index'); },
  goPlanList() { go('/subpages/task/plan-list/index'); },
  goTaskTrends() { go('/compon/trends-list/index?targetType=task_v2'); },
  goPlanTrends() { go('/compon/trends-list/index?targetType=plan'); },
  onUrl(e) { go(e.currentTarget.dataset.url); },

  onManage(e) {
    const it = this.data.manage[e.currentTarget.dataset.i];
    if (it.kind) {
      openPage(it.url, { extraGroups: types.typeGroups(it.kind) }).catch(() => {});
      return;
    }
    go(it.url);
  },

  /** 创建任务：选类型（预置分组 + 企业自定义），按类型进对应表单 */
  onCreate() {
    if (this.data.current === 1) this.onCreatePlan();
    else this.onCreateTask();
  },
  onCreateTask() {
    openPage('/compon/type-list/index?mode=pick&type=TASK_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择任务类型'), {
      extraGroups: types.typeGroups('TASK', 'index'),
      gotoUrl: '/subpages/task/task-addAndEdit/index?from=index',
    }).catch(() => {});
  },
  onCreatePlan() {
    openPage('/compon/type-list/index?mode=pick&type=PLAN_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择计划类型'), {
      extraGroups: types.typeGroups('PLAN', 'index'),
      gotoUrl: '/subpages/task/plan-addAndEdit/index?from=index',
    }).catch(() => {});
  },
});
