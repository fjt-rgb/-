/**
 * 接龙列表（合并原 activitys-list-two 与 activitys-list，D3 统一 mc/v1/activities）
 * ?type=&shopId=&catalogId=&status=PUBLISHED
 * 重构：始终保留「全部 / 默认分组」；搜索与无搜索同一分支；浏览人数取 metadata.view_num；加载锁在 paged-list；
 *       批量编辑标签只开一次、按项追加到 metadata.tagList（C8）；回收全部完成再刷新并汇总；不显示新增（接龙在 C 端创建）；
 *       参与人摘要（原另一套列表）保留前 5 位；页面内校验管理员 / 区域经理
 * 版式复刻原版：filter-grid「筛选类型 · 分组」、白底搜索 + 类型 / 标签下拉、原卡片（类型角标、右上状态）、
 *       bottom-bar tool 页脚（批量操作；批量态 编辑标签 / 回收 / 取消编辑）；浏览人数取真实 view_num（原写死 100）
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/relay');
const product = require('../../../services/product');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

const TAG_URL = `/compon/tag-picker/index?mode=flat&categoryCode=ACTIVITY_TAG&title=${encodeURIComponent('选择接龙标签')}`;
const TYPE_LIST = [{ name: '全部类型', type: '' }].concat(svc.TYPES);
const BATCH_ICON = 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png';
/** 原卡片右下时间：YYYY-MM-DD HH:mm */
const dashTime = (t) => (t ? t.replace(/\//g, '-') : '');

Page({
  behaviors: [pagedList],
  data: {
    allowed: true,
    // filter-grid 选项：再点已选项取消 = 全部
    catalogItems: [{ label: svc.DEFAULT_GROUP.name, value: svc.DEFAULT_GROUP.id }],
    catalogId: '',
    batchIcon: BATCH_ICON,
    nameLike: '',
    typeNames: TYPE_LIST.map((t) => t.name),
    typeIdx: 0,
    tagText: '不限标签',
    statusText: '',
    batch: false,
    checked: {},
    checkedCount: 0,
    allChecked: false,
  },

  async onLoad(q) {
    this.pageSize = 20;
    this.shopId = q.shopId || '';
    this.status = q.status || '';
    this.tags = [];
    const typeIdx = Math.max(0, TYPE_LIST.findIndex((t) => t.type && t.type === q.type));
    this.setData({ typeIdx, catalogId: q.catalogId || '', statusText: this.status === 'PUBLISHED' ? '进行中' : '' });
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.loadCatalogs();
    this.reload();
  },
  onShow() { if (this.needRefresh) { this.needRefresh = false; this.reload(); } },
  onPullDownRefresh() { if (this.data.allowed) this.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { if (this.data.allowed) this.loadMore(); },

  async loadCatalogs() {
    const cats = await product.catalogs.all({ type: 'ACTIVITYS_GROUP', status: 'PUBLISHED' }, { silent: true }).then((r) => r.data || []).catch(() => []);
    this.setData({ catalogItems: [{ label: svc.DEFAULT_GROUP.name, value: svc.DEFAULT_GROUP.id }].concat(cats.filter((c) => c.id !== 'default').map((c) => ({ label: c.name || '未命名分组', value: c.id }))) });
  },
  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const { nameLike, catalogId, typeIdx } = this.data;
    // 原 Filter defaultSort="createdTime,desc" 随 filterConfig 下发
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    const type = TYPE_LIST[typeIdx].type;
    if (type) params.type = type;
    if (nameLike) params.nameLike = nameLike;
    if (catalogId) params.catalogId = catalogId;
    if (this.shopId) params.shopId = this.shopId;
    if (this.status) params.status = this.status;
    if (this.tags.length) params.tagCode = this.tags.map((t) => t.code).filter(Boolean).join(',');
    const res = await svc.list(params, { silent: true });
    if (seq !== this._seq) return res;
    if (pageNum === 1 || !this.raws) {
      const retained = {};
      Object.keys(this.data.checked).forEach((id) => {
        if (this.raws && this.raws[id]) retained[id] = this.raws[id];
      });
      this.raws = retained;
    }
    (res.data || []).forEach((a) => { this.raws[a.id] = a; });
    const visible = (pageNum === 1 ? [] : this.data.list).concat(res.data || []);
    this.setData({ allChecked: visible.length > 0 && visible.every((item) => this.data.checked[item.id]) });
    return {
      data: (res.data || []).map((a) => {
        const d = svc.decorate(a);
        delete d.raw; // 原始对象留在 this.raws，不进 setData
        return {
          ...d,
          timeDash: dashTime(d.time),
          tags: d.tags.map((t) => t.name).filter(Boolean),
          actorTop: (a.actors || []).slice(0, 5).map((p, i) => ({ k: i, name: p.nickName || '匿名' })),
          actorMore: Math.max(0, (a.actors || []).length - 5),
        };
      }),
      total: res.total || 0,
    };
  },

  /* ---------- 筛选 ---------- */
  applyFilters(filters) {
    this.setData({ ...filters, list: [], total: 0, checked: {}, checkedCount: 0, allChecked: false });
    return this.reload();
  },
  onCatalog(e) { return this.applyFilters({ catalogId: e.detail.value || '' }); },
  onSearch(e) {
    if (e.detail.value !== this.data.nameLike) return this.applyFilters({ nameLike: e.detail.value });
  },
  onType(e) { return this.applyFilters({ typeIdx: Number(e.detail.value) }); },
  /** 清除全部筛选（空态「清除筛选」） */
  onClear() {
    this.status = '';
    this.tags = [];
    return this.applyFilters({ nameLike: '', catalogId: '', typeIdx: 0, tagText: '不限标签', statusText: '' });
  },
  /** G2：总数写进导航标题「活动列表（N）」，替代「现有X N」计数行 */
  onListTotal(total) { wx.setNavigationBarTitle({ title: `活动列表（${total}）` }); },
  onClearStatus() { this.status = ''; return this.applyFilters({ statusText: '' }); },
  async onTags() {
    const r = await openPage(TAG_URL, { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    const n = this.tags.length;
    return this.applyFilters({ tagText: !n ? '不限标签' : (n > 1 ? `${this.tags[0].name} 等${n}个标签` : this.tags[0].name) });
  },

  /* ---------- 卡片 ---------- */
  onOpen(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.batch) { this.toggle(id); return; }
    this.needRefresh = true;
    go(`/subpages/activitys/activitys-detail/index?id=${id}`);
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0, allChecked: false }); },
  onCancelBatch() { this.setData({ batch: false, checked: {}, checkedCount: 0, allChecked: false }); },
  toggle(id) {
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length, allChecked: this.data.list.length > 0 && this.data.list.every((item) => checked[item.id]) });
  },
  onCheckAll() {
    const checked = { ...this.data.checked };
    this.data.list.forEach(({ id }) => {
      if (this.data.allChecked) delete checked[id]; else checked[id] = true;
    });
    this.setData({ checked, checkedCount: Object.keys(checked).length, allChecked: !this.data.allChecked && this.data.list.length > 0 });
  },
  onClearCheck() { this.setData({ checked: {}, checkedCount: 0, allChecked: false }); },
  async onBatchTags() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${ids.length}条接龙标签吗?`, '编辑标签提示'))) return;
    const r = await openPage(TAG_URL, { selected: [] }).catch(() => null);
    if (!r || !(r.list || []).length) return;
    const add = r.list.map((t) => ({ id: t.id, name: t.name, code: t.code, metadata: { ...(t.metadata || {}), code: 'ACTIVITY_TAG' } }));
    const selected = ids.map((id) => this.raws && this.raws[id]);
    if (selected.some((item) => !item)) { toast('数据已变化，请重新选择'); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    // C8：追加到 metadata.tagList，按 id 去重
    let res;
    try {
      res = await Promise.allSettled(selected.map(async (item) => {
        const old = svc.tagsOf(item);
        const merged = old.concat(add.filter((tag) => !old.some((existing) => existing.id === tag.id)));
        return svc.update({ ...item, metadata: { ...(item.metadata || {}), tagList: JSON.stringify(merged) } }, { silent: true });
      }));
    } finally { wx.hideLoading(); }
    const fail = res.filter((x) => x.status === 'rejected').length;
    if (fail) wx.showModal({ title: '提示', content: `成功${ids.length - fail}条，失败${fail}条`, showCancel: false });
    else toast('编辑标签成功', 'success');
    this.onCancelBatch();
    this.reload();
  },
  async onRecycle() {
    const selectedIds = () => this.data.list.filter((item) => this.data.checked[item.id]).map((item) => item.id);
    const ids = selectedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}条接龙活动吗?`, '回收提示'))) return;
    const current = new Set(selectedIds());
    if (ids.length !== current.size || ids.some((id) => !current.has(id))) {
      toast('勾选已变化，请重新确认');
      return;
    }
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.remove(id, { silent: true })));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    if (fail) wx.showModal({ title: '提示', content: `成功${ids.length - fail}条，失败${fail}条`, showCancel: false });
    else toast('回收成功', 'success');
    this.onCancelBatch();
    this.reload();
  },
});
