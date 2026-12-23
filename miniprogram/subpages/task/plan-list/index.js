/**
 * 计划列表（原 src/subpages/task/plan-list）：分组 / 状态筛选、搜索、类型 / 标签筛选、批量编辑标签 / 回收
 * 界面复刻原版：filter-grid「筛选类型」分组 / 状态，底栏 bottom-bar tool「⊕ 新增计划 / 批量操作」
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');

const STATUS = [{ value: 'OPEN', label: '开启' }, { value: 'CLOSED', label: '关闭' }];

Page({
  behaviors: [pagedList],
  data: {
    icons: {
      tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
      trash: 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%88%A0%E9%99%A4.svg',
      exit: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
    },
    filterTabs: ['分组', '状态'], filterTab: 0, catalogs: [], statuses: STATUS, catalogId: '', status: '', nameLike: '',
    typeNames: ['全部类型'], typeIdx: 0, tagText: '不限标签', batch: false, checked: {}, checkedCount: 0,
  },
  onLoad(q) {
    this.type = q.type ? decodeURIComponent(q.type) : '';
    this.tags = [];
    this.typeList = [{ name: '全部类型', type: '' }].concat(types.PLAN_TYPES.map((t) => ({ name: t.name, type: t.type })));
    // 先取自定义计划类型（PLAN_TYPE_MANAGE）再拉列表，卡片类型角标才认得自定义类型
    this.loadMeta().then(() => this.reload());
  },
  onShow() { if (this.hidden) { this.hidden = false; this.reload(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async loadMeta() {
    const [cats, custom] = await Promise.all([
      svc.catalogs.all('PLAN', { silent: true }).then((r) => r.data || []).catch(() => []),
      svc.customTypes('PLAN_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('PLAN', r.data)).catch(() => []),
    ]);
    this.typeList = this.typeList.concat(custom.map((c) => ({ name: c.name, type: c.type })));
    this.setData({
      catalogs: [{ value: 'default', label: '默认分组' }].concat(cats.map((c) => ({ value: c.id, label: c.name }))),
      typeNames: this.typeList.map((t) => t.name),
      typeIdx: Math.max(0, this.typeList.findIndex((t) => t.type === this.type)),
    });
  },
  async fetchPage({ pageNum, pageSize }) {
    const { catalogId, status, nameLike } = this.data;
    const params = { pageNum, pageSize };
    if (this.type) params.type = this.type;
    if (catalogId) params.catalogId = catalogId;
    if (status) params.status = status;
    if (nameLike) params.nameLike = nameLike;
    if (this.tags.length) params.tagIds = this.tags.map((t) => t.id).join(',');
    const r = await svc.plans.list(params, { silent: true });
    return { data: (r.data || []).map(codec.decoratePlan), total: r.total || 0 };
  },
  onFilterTab(e) { this.setData({ filterTab: e.detail.index }); },
  /** filter-grid 再点已选项回传 ''（取消筛选） */
  onFilter(e) {
    return this.applyFilters({ [this.data.filterTab === 0 ? 'catalogId' : 'status']: e.detail.value || '' });
  },
  onSearch(e) {
    if (e.detail.value !== this.data.nameLike) return this.applyFilters({ nameLike: e.detail.value });
  },
  applyFilters(filters) {
    this.setData({ ...filters, checked: {}, checkedCount: 0, list: [], total: 0 });
    return this.reload();
  },
  /** G8：清除全部筛选 */
  onClear() { this.type = ''; this.tags = []; return this.applyFilters({ nameLike: '', catalogId: '', status: '', typeIdx: 0, tagText: '不限标签' }); },
  onType(e) { const i = Number(e.detail.value); this.type = this.typeList[i].type; return this.applyFilters({ typeIdx: i }); },
  async onTags() {
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=PLAN_TAG&title=' + encodeURIComponent('选择标签'), { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    return this.applyFilters({ tagText: this.tags.length ? this.tags.map((t) => t.name).join('、') : '不限标签' });
  },
  onOpen(e) { go(`/subpages/task/plan-detail/index?id=${e.detail.id}`); },
  onAdd() {
    openPage('/compon/type-list/index?mode=pick&type=PLAN_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择计划类型'), {
      extraGroups: types.typeGroups('PLAN'), gotoUrl: '/subpages/task/plan-addAndEdit/index',
    }).catch(() => {});
  },
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onCancelBatch() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  onCheck(e) {
    if (!this.data.list.some((item) => item.id === e.detail.id)) return;
    const checked = { ...this.data.checked };
    if (checked[e.detail.id]) delete checked[e.detail.id]; else checked[e.detail.id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onClearCheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  onCheckAll() {
    const all = this.data.list.every((item) => this.data.checked[item.id]);
    const checked = {};
    if (!all) this.data.list.forEach((i) => { checked[i.id] = true; });
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  selectedIds() { return this.data.list.filter((item) => this.data.checked[item.id]).map((item) => item.id); },
  async onBatchTags() {
    const ids = this.selectedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=PLAN_TAG&title=' + encodeURIComponent('编辑标签'), { selected: [] }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'PLAN_TAG' } }));
    if (!(await confirm(`确定要为${ids.length}条计划设置所选标签吗?`, '编辑标签提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.plans.putTags(id, tags)));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    toast(fail ? `${ids.length - fail}条成功，${fail}条失败` : '编辑标签成功', fail ? 'none' : 'success');
    this.onCancelBatch();
    this.reload();
  },
  async onRecycle() {
    const ids = this.selectedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}条计划吗?`, '回收提示'))) return;
    const current = new Set(this.selectedIds());
    if (ids.length !== current.size || ids.some((id) => !current.has(id))) {
      toast('勾选已变化，请重新确认');
      return;
    }
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.plans.remove(id)));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    toast(fail ? `${ids.length - fail}条成功，${fail}条失败` : '回收成功', fail ? 'none' : 'success');
    this.onCancelBatch();
    this.reload();
  },
});
