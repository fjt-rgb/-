/**
 * 任务列表（原 src/subpages/task/task-list）：分组筛选、搜索、类型 / 标签筛选、卡片操作、批量编辑标签 / 回收
 * 路由参数：type name shopId(→execShopId) planId parentId
 * 界面复刻原版：filter-grid「筛选类型」、卡片底部「…」「编辑」、底栏 bottom-bar tool「⊕ 新增任务 / 批量操作」
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: {
    icons: {
      tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
      trash: 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%88%A0%E9%99%A4.svg',
      exit: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
    },
    catalogs: [],
    catalogId: '',
    nameLike: '',
    typeNames: ['全部类型'],
    typeIdx: 0,
    tagText: '不限标签',
    batch: false,
    checked: {},
    checkedCount: 0,
  },

  onLoad(q) {
    this.base = {};
    if (q.shopId) this.base.execShopId = q.shopId;
    if (q.planId) this.base.planId = q.planId;
    if (q.parentId) this.base.parentId = q.parentId;
    this.tags = [];
    this.typeList = [{ name: '全部类型', type: '' }].concat(types.TASK_TYPES.map((t) => ({ name: t.name, type: t.type })));
    const type = q.type ? decodeURIComponent(q.type) : '';
    if (q.name) wx.setNavigationBarTitle({ title: decodeURIComponent(q.name) });
    this.type = type;
    this.loadMeta();
    this.reload();
  },
  onShow() {
    // 编辑 / 新增返回后只刷第一页
    if (this.back) { this.back = false; this.reload(); }
  },
  onHide() { this.back = true; },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async loadMeta() {
    const [cats, custom] = await Promise.all([
      svc.catalogs.all('TASK', { silent: true }).then((r) => r.data || []).catch(() => []),
      svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('TASK', r.data)).catch(() => []),
    ]);
    this.typeList = this.typeList.concat(custom.map((c) => ({ name: c.name, type: c.type })));
    const typeIdx = Math.max(0, this.typeList.findIndex((t) => t.type === this.type));
    this.setData({
      catalogs: [{ value: 'default', label: '默认分组' }].concat(cats.map((c) => ({ value: c.id, label: c.name }))),
      typeNames: this.typeList.map((t) => t.name),
      typeIdx,
    });
    // 自定义类型名到位后刷新卡片类型标
    if (custom.length && this.data.list.length) this.setData({ list: this.data.list.map((i) => codec.decorateTask(i.raw)) });
  },

  async fetchPage({ pageNum, pageSize }) {
    const { catalogId, nameLike } = this.data;
    const params = { pageNum, pageSize, ...this.base };
    if (this.type) params.type = this.type;
    if (catalogId) params.catalogId = catalogId;
    if (nameLike) params.nameLike = nameLike;
    if (this.tags.length) params.tagIds = this.tags.map((t) => t.id).join(',');
    const res = await svc.tasks.list(params, { silent: true });
    return { data: (res.data || []).map(codec.decorateTask), total: res.total || 0 };
  },

  /** filter-grid 再点一次已选项会回传 ''（取消筛选） */
  onCatalog(e) {
    const catalogId = e.detail.value || '';
    if (catalogId !== this.data.catalogId) this.applyFilters({ catalogId });
  },
  onSearch(e) {
    const nameLike = e.detail.value;
    if (nameLike !== this.data.nameLike) this.applyFilters({ nameLike });
  },
  /** G8：清除全部筛选 */
  onClear() {
    this.type = '';
    this.tags = [];
    this.applyFilters({ nameLike: '', catalogId: '', typeIdx: 0, tagText: '不限标签' });
  },
  onType(e) {
    const typeIdx = Number(e.detail.value);
    if (typeIdx === this.data.typeIdx) return;
    this.type = this.typeList[typeIdx].type;
    this.applyFilters({ typeIdx });
  },
  async onTags() {
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=TASK_TAG&title=' + encodeURIComponent('选择标签'), { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    this.applyFilters({ tagText: this.tags.length ? this.tags.map((t) => t.name).join('、') : '不限标签' });
  },
  applyFilters(filters) {
    this.setData({ ...filters, checked: {}, checkedCount: 0, list: [], total: 0 });
    return this.reload();
  },

  onOpen(e) {
    const { id } = e.detail;
    if (this.data.list.some((item) => item.id === id)) go(`/subpages/task/task-detail/index?id=${id}`);
  },
  /** 原卡片「导出」→ task-export?id。按 B1 隐藏入口（业主 2026-12-10 确认），保留处理函数待接口确定后恢复 */
  onExport(e) {
    const { id } = e.detail;
    if (this.data.list.some((item) => item.id === id)) go(`/subpages/task/task-export/index?id=${id}`);
  },
  onEdit(e) {
    const item = this.data.list.find((i) => i.id === e.detail.id);
    if (item) go(types.formUrl(item.type, `id=${item.id}`));
  },
  onMore(e) {
    const item = this.data.list.find((i) => i.id === e.detail.id);
    if (!item) return;
    // 原「…」只有 开启/关闭、删除；导出、编辑在卡片按钮上
    const acts = [item.open ? '关闭' : '开启', '删除'];
    wx.showActionSheet({
      itemList: acts,
      success: async ({ tapIndex }) => {
        const act = acts[tapIndex];
        if (act === '删除') {
          if (!(await confirm('删除后相应任务将会永久失效', '确认删除此任务？'))) return;
          await svc.tasks.remove(item.id);
          toast('操作成功', 'success');
          this.reload();
          return;
        }
        if (item.open) {
          if (!(await confirm('关闭后相应任务将会失效', '确认关闭此任务？'))) return;
          await svc.tasks.close(item.id);
        } else {
          if (!(await confirm('开启后相应任务将会重新生效', '确认开启此任务？'))) return;
          await svc.tasks.open(item.id);
        }
        toast('操作成功', 'success');
        this.reload();
      },
    });
  },

  onAdd() {
    openPage('/compon/type-list/index?mode=pick&type=TASK_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择任务类型'), {
      extraGroups: types.typeGroups('TASK'),
      gotoUrl: '/subpages/task/task-addAndEdit/index',
    }).catch(() => {});
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onCancelBatch() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  onCheck(e) {
    const { id } = e.detail;
    if (!this.data.list.some((item) => item.id === id)) return;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onCheckAll() {
    const all = this.data.list.every((item) => this.data.checked[item.id]);
    const checked = {};
    if (!all) this.data.list.forEach((i) => { checked[i.id] = true; });
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onClearCheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  selectedIds() { return this.data.list.filter((item) => this.data.checked[item.id]).map((item) => item.id); },
  async onBatchTags() {
    const ids = this.selectedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=TASK_TAG&title=' + encodeURIComponent('编辑标签'), { selected: [] }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'TASK_TAG' } }));
    if (!(await confirm(`确定要为${ids.length}条任务设置所选标签吗?`, '编辑标签提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.tasks.putTags(id, tags)));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    toast(fail ? `${ids.length - fail}条成功，${fail}条失败` : '编辑标签成功', fail ? 'none' : 'success');
    this.onCancelBatch();
    this.reload();
  },
  async onRecycle() {
    const ids = this.selectedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}条任务吗?`, '回收提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.tasks.remove(id)));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    toast(fail ? `${ids.length - fail}条成功，${fail}条失败` : '回收成功', fail ? 'none' : 'success');
    this.onCancelBatch();
    this.reload();
  },
});
