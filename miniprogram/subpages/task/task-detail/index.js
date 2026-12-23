/**
 * 任务详情（合并原 src/subpages/task/task-detail 达人版 与 task-detail-b 企微 / 项目版）：任务 / 执行 / 数据 / 设置
 * B 类（企微 / 项目）：执行 / 奖励 / 排行；A 类（达人）：报名 / 执行 / 奖励 / 排行
 * 外壳用公共 info-shell（theme=brand 青色头），底部图片页签与导航标题按原 InfoPage tabList；数据卡用全局 .ocard / .statis-lg（54rpx 粗）
 */
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');

const FB = 'https://fbbc.cdn.bcebos.com/';
/** 原 InfoPage tabList 的图标 */
const TABS = [
  { title: '任务', icon: `${FB}20240524/1faa220881a64450b44dd7fba50f0a42.png`, selectedIcon: `${FB}20240524/d4244c5fe2ae4a4280e32f1a73ac7614.png` },
  { title: '执行', icon: `${FB}20240812/10550c2b137547f3be4e2c1aefa2cedf.png`, selectedIcon: `${FB}20240812/70d4314e320740ec9484d738f8a5e30a.png` },
  { title: '数据', icon: `${FB}20240812/db2cd6d2bf9f479bb3968510a7a08a25.png`, selectedIcon: `${FB}20240812/88b3c2b4ee614c04867c73a16f1eb099.png` },
  { title: '设置', icon: `${FB}20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${FB}20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];
const IMG = 'https://feibingassets.cdn.bcebos.com/images/connect/';
/** 设置页签菜单（原 managerList） */
const SETTINGS = [
  { key: 'mode', name: '任务执行方式', desc: '设置任务执行方式更好管理任务', icon: 'https://feibingassets.cdn.bcebos.com/icon/OKR.svg' },
  { key: 'time', name: '任务执行时间', desc: '设置任务执行时间更好管理任务', icon: 'https://feibingassets.cdn.bcebos.com/icon/OKR.svg' },
  { key: 'plan', name: '任务计划关联', desc: '任务所属计划设置', icon: `${IMG}%E9%97%A8%E5%BA%97%E5%9F%8E%E5%B8%82%E6%9E%B6%E6%9E%84.png` },
  { key: 'follow', name: '任务关注人设置', desc: '设置任务关注人更好管理任务', icon: `${IMG}%E8%8C%83%E5%9B%B4%E8%A7%84%E5%88%99.png` },
  { key: 'catalog', name: '任务分组', desc: '设置任务分组更好细分任务', icon: `${IMG}%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png` },
  { key: 'tags', name: '任务标签', desc: '设置任务标签更好细分任务', icon: `${IMG}%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
];
const MEDALS = [
  'https://fbbc.cdn.bcebos.com/20240815/c645ce800d554625acc94e366a9d95d2.png',
  'https://fbbc.cdn.bcebos.com/20240815/284283706629470eae9190c26e0765be.png',
  'https://fbbc.cdn.bcebos.com/20240815/452351e631a444058465976ba6f6a92c.png',
];
const STATUS_FILTER = [{ label: '全部', value: '' }, { label: '未完成', value: 'OPEN' }, { label: '已完成', value: 'DONE' }];

/** 子任务奖励（元）：已完成且已结束才计 */
function subMoney(sub) {
  const req = codec.parse(sub.metadata && sub.metadata.requirements, {}) || {};
  const m = Number((req.fans_info || {}).task_money) / 100;
  return Number.isNaN(m) ? 0 : m;
}
/** 执行行展示 */
function decorateSub(sub, i) {
  const st = codec.SUB_STATUS[sub.subStatus];
  const staff = (sub.execStaffs || [])[0] || {};
  const md = sub.metadata || {};
  const open = sub.status !== 'CLOSE' && sub.status !== 'DONE';
  return {
    id: sub.id,
    avatar: staff.avatar || codec.DEFAULT_AVATAR,
    openid: staff.nickName || staff.id || '',
    corpId: sub.sellerId || (sub.seller && sub.seller.id) || '',
    shop: (sub.seller && sub.seller.name) || '-',
    subText: st ? st.text : '异常',
    subColor: st ? st.color : 'red',
    doneText: sub.status === 'CLOSE' ? '已关闭' : (sub.status === 'OPEN' ? '未完成' : '已完成'),
    doneColor: sub.status === 'CLOSE' ? '#999' : (sub.status === 'OPEN' ? 'red' : 'green'),
    hasForm: !!md.registration_form,
    hasNote: !!md.submit_results,
    canPass: sub.subStatus === 'SIGN',
    canReject: (sub.subStatus === 'SIGN' || sub.subStatus === 'FINISH') && open,
    canApprove: sub.subStatus === 'FINISH' && open,
    money: (sub.subStatus === 'FINISH' && sub.status === 'DONE' ? subMoney(sub) : 0).toFixed(2),
    medal: MEDALS[i] || '',
    rank: i + 1,
    raw: sub,
  };
}

Page({
  data: {
    tabs: TABS,
    titles: ['任务', '执行', '数据', '设置'],
    settings: SETTINGS,
    settingVals: {},
    current: 0,
    loading: true,
    error: '',
    task: null,
    isB: true,
    moments: false,
    qrPath: '',
    stat: { total: 0, done: 0, undone: 0 },
    endText: '',
    attachments: [],
    description: '',
    tags: [],
    subs: [],
    subTotal: 0,
    subsState: 'loading',
    plans: [],
    planCount: 0,
    plansLoading: false,
    unavailablePlanCount: 0,
    trends: [],
    trendsLoading: true,
    // 执行
    execTabs: [],
    execIdx: 0,
    statusFilter: STATUS_FILTER,
    statusIdx: 0,
    rows: [],
    rowsLoading: false,
    rowsFinished: false,
    rowsError: false,
    // 数据
    data: { distribute: 0, distributeDone: 0, distributeOpen: 0, apply: 0, reject: 0, applyDone: 0, applyOpen: 0, totalMoney: '-', paid: '-', remain: '-' },
    // 设置
    executors: [],
    executorTotal: 0,
    execShow: false,
    execAll: [],
    timeText: '',
    catalogName: '',
    tagsText: '',
    detailShow: false,
    detailMode: 'SIGN',
    detailList: [],
  },

  onLoad(q) {
    this.id = q.id || (q.scene ? decodeURIComponent(q.scene).replace(/^id=/, '') : '');
    this.rowsPage = 1;
    this.load();
  },
  onShow() {
    // 编辑 / 子任务新增返回后刷新
    if (this.hidden) { this.hidden = false; this.load(true); }
  },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.load(true).finally(() => wx.stopPullDownRefresh()); },
  onReachBottom() { if (this.data.current === 1) this.loadRows(); },

  async load(quiet) {
    if (!this.id) { this.setData({ loading: false, error: '未找到该任务' }); return; }
    if (!quiet) this.setData({ loading: true, error: '' });
    try {
      const res = await svc.tasks.get(this.id, { silent: true });
      const t = res.data || {};
      this.task = t;
      const d = codec.decode(t);
      const isB = types.isB(t.type);
      const md = t.metadata || {};
      const execTabs = isB ? ['执行', '奖励', '排行'] : ['报名', '执行', '奖励', '排行'];
      const catalogName = ((t.catalogs || [])[0] || {}).name || '未分类';
      const timeText = `${formatDate(t.startTime, 'MM月DD日 HH:mm')} - ${formatDate(t.endTime, 'MM月DD日 HH:mm')}`;
      const tagsText = (t.tags || []).map((x) => x.name).join('、');
      this.setData({
        loading: false,
        // 原导航标题：任务 / 任务名 / 数据 / 设置
        titles: ['任务', t.name || '执行', '数据', '设置'],
        'settingVals.mode': t.targetType === 'STAFF' ? '人员执行方式' : '门店执行方式',
        'settingVals.time': timeText,
        'settingVals.catalog': catalogName,
        'settingVals.tags': tagsText,
        task: { id: t.id, name: t.name, type: t.type, typeName: types.taskTypeName(t.type), open: t.status === 'OPEN', targetType: t.targetType },
        isB,
        moments: t.type === 'TASK_TYPE_WX_MOMENTS',
        qrPath: `subpages/task/task-detail/index?id=${t.id}`,
        description: codec.mediaDoc(t.media) || '-',
        stat: { total: (t.childTasks || []).length || md.TASKS || 0, done: md.DONE || 0, undone: md.UNDONE || 0 },
        endText: codec.endText(t.endTime),
        attachments: d.attachments,
        tags: (t.tags || []).map((x) => x.name),
        tagsText,
        execTabs,
        timeText,
        catalogName,
      });
      wx.setNavigationBarTitle({ title: t.name || '任务详情' });
      this.loadSubs();
      this.loadPlans(t.plans || []);
      this.loadStats(d);
      svc.footprints({ targetType: 'task_v2', targetId: this.id }, { silent: true })
        .then((r) => this.setData({ trends: r.data || [], trendsLoading: false }))
        .catch(() => this.setData({ trendsLoading: false }));
      if (this.data.current === 1) this.resetRows();
    } catch (e) {
      // 不弹后端原话
      this.setData({ loading: false, error: '任务加载失败，请稍后重试' });
    }
  },
  retry() { this.load(); },

  async loadSubs() {
    const request = this.subsRequest = {};
    this.setData({ subsState: 'loading' });
    try {
      const r = await svc.tasks.list({ parentId: this.id, pageNum: 1, pageSize: 3 }, { silent: true });
      if (request !== this.subsRequest) return;
      const subs = (r.data || []).map(codec.decorateTask);
      this.setData({ subs, subTotal: r.total == null ? subs.length : r.total, subsState: 'ready' });
    } catch (error) {
      if (request === this.subsRequest) this.setData({ subsState: 'error' });
    }
  },
  async loadPlans(plans) {
    const valid = plans.filter((p) => p && p.id);
    const request = this.plansRequest = {};
    this.plans = valid;
    const planCount = valid.length;
    this.setData({
      plans: [], planCount, plansLoading: !!planCount, unavailablePlanCount: 0,
      'settingVals.plan': planCount ? `关联${planCount}项` : '未关联',
    });
    const list = await Promise.all(valid.map((p) => svc.plans.get(p.id, { silent: true }).then((r) => r.data).catch(() => null)));
    if (request !== this.plansRequest) return;
    const readable = list.filter((plan, index) => plan && plan.id === valid[index].id);
    this.setData({
      plans: readable.slice(0, 3).map(codec.decoratePlan),
      unavailablePlanCount: planCount - readable.length,
      plansLoading: false,
    });
  },
  /** 执行 / 报名统计 + 执行人 + 奖励公式 */
  async loadStats(d) {
    const q = (extra) => svc.tasks.subTasks(this.id, { pageNum: 1, pageSize: 100, ...extra }, { silent: true }).catch(() => ({ data: [], total: 0 }));
    const DIS = { metadataKey: 'task_mode', metadataValue: 'DISTRIBUTE' };
    const APP = { metadataKey: 'task_mode', metadataValue: 'APPLICATION' };
    const [dis, disOpen, app, appOpen, fail, all] = await Promise.all([
      q(DIS), q({ ...DIS, status: 'OPEN', pageSize: 1 }), q({ ...APP, pageSize: 1 }), q({ ...APP, status: 'OPEN', pageSize: 1 }),
      q({ ...APP, subStatus: 'FAIL', pageSize: 1 }), q({ ...APP, subStatus: 'FINISH' }),
    ]);
    const distribute = dis.total || 0;
    const distributeOpen = disOpen.total || 0;
    const apply = app.total || 0;
    const applyOpen = appOpen.total || 0;
    const fans = (d.requirements && d.requirements.fans_info) || {};
    const totalMoney = Number(fans.total_amount) || 0;
    const paid = (all.data || []).reduce((s, x) => s + subMoney(x), 0);
    const execAll = (dis.data || []).map(decorateSub);
    this.setData({
      data: {
        distribute, distributeDone: distribute - distributeOpen, distributeOpen,
        apply, reject: fail.total || 0, applyDone: apply - applyOpen, applyOpen,
        totalMoney: totalMoney.toFixed(2), paid: paid.toFixed(2),
        ratio: totalMoney ? `${Math.round((paid / totalMoney) * 100)}%` : '0%',
        remain: (totalMoney - paid).toFixed(2),
      },
      executors: execAll.slice(0, 8),
      executorTotal: distribute,
      'settingVals.follow': `${distribute}人`,
      execAll,
    });
  },

  onTab(e) {
    const current = e.detail.index;
    this.setData({ current });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    if (current === 1 && !this.data.rows.length) this.resetRows();
  },

  /* ---------- 任务 Tab ---------- */
  async onTags() {
    const selected = (this.task.tags || []);
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=TASK_TAG&title=' + encodeURIComponent('任务标签'), { selected }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'TASK_TAG' } }));
    await svc.tasks.putTags(this.id, tags);
    toast('操作成功', 'success');
    this.load(true);
  },
  onAddSub() { go(`/subpages/task/task-addAndEdit/index?taskParentId=${this.id}&type=${encodeURIComponent(this.task.type)}`); },
  onSub(e) { go(`/subpages/task/task-detail/index?id=${e.currentTarget.dataset.id}`); },
  onAllSubs() { go(`/subpages/task/task-sublist/index?parentId=${this.id}`); },
  onPlan(e) { go(`/subpages/task/plan-detail/index?id=${e.currentTarget.dataset.id}`); },
  onAllPlans() { go(`/subpages/task/plan-task-list/index?taskId=${this.id}`); },
  onTrends() { go(`/compon/trends-list/index?targetType=task_v2&id=${this.id}`); },

  /** 关联计划后继续写入分组，失败时只重试尚未完成的分组。 */
  onAddPlan() {
    let pendingGroups;
    const saveSelection = async ({ added, removed }) => {
      if (!pendingGroups) {
        if (!added.length && !removed.length) return true;
        const { data: task } = await svc.tasks.get(this.id, { silent: true });
        const removedIds = new Set(removed.map((item) => item.id));
        const plans = new Map((task.plans || []).filter((item) => !removedIds.has(item.id)).map((item) => [item.id, item]));
        added.forEach(({ id, name }) => plans.set(id, { id, name }));
        await svc.tasks.update({ ...task, plans: Array.from(plans.values()) });
        pendingGroups = added.slice();
      }
      try {
        while (pendingGroups.length) {
          const { id } = pendingGroups[0];
          const { data: plan } = await svc.plans.get(id, { silent: true });
          const group = (plan.planGroups || [])[0] || '任务分组';
          if (!(plan.planGroups || []).length) await svc.plans.addGroup(id, group);
          await svc.tasks.setPlanGroup(this.id, id, group);
          pendingGroups.shift();
        }
      } catch (error) {
        this.load(true);
        return false;
      }
      this.load(true);
      return true;
    };
    wx.navigateTo({
      url: '/subpages/task/task-select-list/index?type=PLAN',
      success: (res) => res.eventChannel.emit('init', { selected: this.plans || [], saveSelection }),
    });
  },

  /* ---------- 执行 Tab ---------- */
  onExecTab(e) { this.setData({ execIdx: e.detail.index }); this.resetRows(); },
  onStatus(e) { this.setData({ statusIdx: Number(e.detail.value) }); this.resetRows(); },
  /** 当前子页签：sign / exec / reward / rank */
  kind() { return this.data.execTabs[this.data.execIdx]; },
  resetRows() {
    this.rowsPage = 1;
    this.setData({ rows: [], rowsLoading: false, rowsFinished: false, rowsError: false });
    return this.loadRows();
  },
  async loadRows() {
    if (this.data.rowsLoading || this.data.rowsFinished) return;
    const request = this.rowsRequest = {};
    const kind = this.kind();
    const params = { pageNum: this.rowsPage, pageSize: 20, metadataKey: 'task_mode' };
    // 达人类「报名 / 奖励 / 排行」查报名数据；「执行」查派发数据
    params.metadataValue = kind === '执行' || this.data.isB ? 'DISTRIBUTE' : 'APPLICATION';
    const status = STATUS_FILTER[this.data.statusIdx].value;
    if (status) params.status = status;
    this.setData({ rowsLoading: true, rowsError: false });
    try {
      const r = await svc.tasks.subTasks(this.id, params, { silent: true });
      if (request !== this.rowsRequest) return;
      const start = this.data.rows.length;
      const rows = this.data.rows.concat((r.data || []).map((s, i) => decorateSub(s, start + i)));
      this.rowsPage += 1;
      this.setData({ rows, rowsFinished: rows.length >= (r.total || 0) || (r.data || []).length < 20 });
    } catch (e) {
      if (request !== this.rowsRequest) return;
      this.setData({ rowsError: true });
      if (this.data.rows.length) toast('加载失败，请稍后重试');
    } finally { if (request === this.rowsRequest) this.setData({ rowsLoading: false }); }
  },
  onDetail(e) {
    const { i, mode } = e.currentTarget.dataset;
    const md = this.data.rows[i].raw.metadata || {};
    const list = codec.parse(mode === 'SIGN' ? md.registration_form : md.submit_results, []) || [];
    const detailList = mode === 'SIGN' ? list.map((f) => ({
      title: f.title, type: f.form_type,
      value: f.form_type === 'radio' ? (f.select_list || [])[f.form_value]
        : f.form_type === 'checkbox' ? (f.select_list || []).filter((_, k) => (f.form_value || []).includes(k)).join(',')
          : f.form_value,
    })) : list;
    this.setData({ detailShow: true, detailMode: mode, detailList });
  },
  closeDetail() { this.setData({ detailShow: false }); },
  copy(e) { wx.setClipboardData({ data: e.currentTarget.dataset.url }); },
  previewImg(e) { wx.previewImage({ urls: [e.currentTarget.dataset.url] }); },
  /** 通过 / 驳回 / 审核通过：按操作显示标题 */
  async onAudit(e) {
    const { i, status } = e.currentTarget.dataset;
    const row = this.data.rows[i];
    const MAP = { PROGRESS: ['通过提示', '确定要通过吗？'], FAIL: ['驳回提示', '确定要驳回吗？'], FINISH: ['审核通过提示', '确定要审核通过吗？'] };
    const [title, content] = MAP[status];
    if (!(await confirm(content, title))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      if (status === 'FINISH') await svc.tasks.done(row.id);
      await svc.tasks.updateSubStatus(row.id, status);
      wx.hideLoading();
      toast('操作成功', 'success');
      this.resetRows();
      this.loadStats(codec.decode(this.task));
    } catch (err) { wx.hideLoading(); }
  },

  /* ---------- 设置 Tab ---------- */
  onSetting(e) {
    const MAP = { mode: 'onMode', time: 'onTime', plan: 'onAllPlans', follow: 'openExec', catalog: 'onCatalog', tags: 'onTags' };
    const fn = MAP[e.currentTarget.dataset.key];
    if (fn) this[fn]();
  },
  openExec() { this.setData({ execShow: true }); },
  closeExec() { this.setData({ execShow: false }); },
  onMode() { toast('暂不支持修改执行方式'); }, // A29：执行方式只读
  onTime() { toast('暂不支持修改执行时间'); }, // A29：执行时间只读
  async onCatalog() {
    const cur = ((this.task.catalogs || [])[0] || {}).id || '';
    const r = await openPage(`/subpages/task/group-select-list/index?type=TASK&checkId=${cur}`, {}, 'groupChoose').catch(() => null);
    if (!r) return;
    const catalogs = r.item ? [{ id: r.item.id, name: r.item.name }] : [{ id: 'default', name: '未分类' }];
    try {
      const { data: moved } = await svc.tasks.moveToCatalog(this.id, catalogs[0].id);
      if (!moved) {
        // 旧任务没有分组时，专用接口返回空。用最新详情补写首个分组。
        const { data: latest } = await svc.tasks.get(this.id, { silent: true });
        if (!latest || latest.id !== this.id) throw new Error('任务详情无效');
        await svc.tasks.update({ ...latest, catalogs });
      }
    } catch (error) {
      toast('修改分组失败，请重试');
      return;
    }
    toast('修改分组成功', 'success');
    this.load(true);
  },

  /* ---------- 「…」 ---------- */
  onMore() {
    const open = this.data.task && this.data.task.open;
    // 原 task-detail-b：开启/关闭、导出、编辑、删除（原 task-detail 无开启/关闭）。导出页提交按 B1 如实提示未开放
    const acts = [open ? '关闭' : '开启', '编辑', '删除']; // 导出按 B1 隐藏（业主 2026-12-10 确认）
    wx.showActionSheet({
      itemList: acts,
      success: async ({ tapIndex }) => {
        const act = acts[tapIndex];
        if (act === '导出') { go(`/subpages/task/task-export/index?id=${this.id}`); return; }
        if (act === '编辑') { go(types.formUrl(this.task.type, `id=${this.id}`)); return; }
        if (act === '删除') {
          if (!(await confirm('删除后相应任务将会永久失效', '确认删除此任务？'))) return;
          await svc.tasks.remove(this.id);
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 1000);
          return;
        }
        if (open) {
          if (!(await confirm('关闭后相应任务将会失效', '确认关闭此任务？'))) return;
          await svc.tasks.close(this.id);
        } else {
          if (!(await confirm('开启后相应任务将会重新生效', '确认开启此任务？'))) return;
          await svc.tasks.open(this.id);
        }
        toast('操作成功', 'success');
        this.load(true);
      },
    });
  },
  noop() {},
});
