/**
 * 点位 / 商业体列表（合并原 src/subpages/poi/poi-list 与 pob-list）kind=poi|pob&type=
 * 重构：type 直接作为查询条件并预选；分组格子可多选（界面复刻原「筛选类型 · 分组」格子 + 白卡筛选 + 图标页脚）；
 *      空状态区分「筛选无结果」与「还没有数据」；商业体 metadata JSON 安全解析；删除不存在的 shopsCount 调用
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/poi');
const { openPage, go } = require('../../utils/nav');
const { toast, confirm, formatDate } = require('../../utils/util');
const { isAdmin, extraGroups, replaceTags } = require('./lib');

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    kind: 'poi',
    label: '点位',
    catalogs: [],
    catalogRows: [], // 分组格子按 3 列分行
    catalogIds: [],
    catalogMap: {},
    types: [],
    typeIndex: 0,
    nameLike: '',
    tags: [],
    tagText: '不限标签',
    filtered: false,
    batch: false,
    checked: {},
    checkedCount: 0,
  },

  async onLoad(q) {
    const kind = q.kind === 'pob' ? 'pob' : 'poi';
    const cfg = svc.KIND[kind];
    this.kind = kind;
    this.setData({ kind, label: cfg.label, types: cfg.types });
    wx.setNavigationBarTitle({ title: `${cfg.label}列表` });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    const types = await svc.types(kind);
    const typeIndex = Math.max(0, types.findIndex((t) => t.type === (q.type || '')));
    this.setData({ types, typeIndex });
    if (q.type && typeIndex > 0) wx.setNavigationBarTitle({ title: types[typeIndex].name });
    this.typeNames = {};
    types.forEach((t) => { if (t.type) this.typeNames[t.type] = t.name; });
    this.loadCatalogs();
    this.seen = svc.stamp[kind];
    this.reload();
  },
  onShow() {
    if (this.seen !== undefined && this.seen !== svc.stamp[this.kind]) { this.seen = svc.stamp[this.kind]; this.reload(); }
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  onReachBottom() { this.loadMore(); },

  async loadCatalogs() {
    const res = await svc.listCatalogs(this.kind, { silent: true }).catch(() => ({ data: [] }));
    const catalogs = res.data || [];
    const catalogRows = [];
    catalogs.forEach((c, i) => { if (i % 3 === 0) catalogRows.push([]); catalogRows[catalogRows.length - 1].push(c); });
    this.setData({ catalogs, catalogRows });
  },

  fetchPage({ pageNum, pageSize }) {
    const { types, typeIndex, nameLike, tags, catalogIds } = this.data;
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    if (nameLike) params.nameLike = nameLike;
    if (types[typeIndex] && types[typeIndex].type) params.type = types[typeIndex].type;
    if (tags.length) params.tagCode = tags.map((t) => t.code || t.id).join(',');
    if (catalogIds.length) params.catalogId = catalogIds.join(',');
    return svc.list(this.kind, params).then((res) => ({ ...res, data: (res.data || []).map((it) => this.decorate(it)) }));
  },

  /** 卡片展示字段预处理 */
  decorate(it) {
    const o = this.kind === 'pob' ? svc.normalizePob(it) : it;
    const owner = o._owner || {};
    return {
      ...o,
      _img: this.kind === 'pob' ? (o._siteImg[0] || '') : svc.firstImg(o.siteImg),
      _typeName: this.typeNames[o.type] || '',
      _time: formatDate(o.createdTime, 'YYYY-MM-DD HH:mm'),
      _catalog: ((o.catalogs || []).filter((c) => c.id !== 'default')[0] || {}).name || '未分组',
      _owner: owner.name || owner.nickName || '',
      _corp: (o.seller && o.seller.eid) || '',
      _tags: (o.tags || []).filter((t) => !t.metadata || !t.metadata.code || t.metadata.code === svc.KIND[this.kind].tagCode).map((t) => t.name),
    };
  },

  setFiltered() {
    const { nameLike, typeIndex, tags, catalogIds } = this.data;
    const selection = this.data.batch ? { checked: {}, checkedCount: 0, list: [], total: 0 } : {};
    this.setData({ filtered: !!(nameLike || typeIndex || tags.length || catalogIds.length), ...selection });
    return this.reload();
  },
  onSearch(e) {
    if (e.detail.value === this.data.nameLike) return;
    this.setData({ nameLike: e.detail.value });
    return this.setFiltered();
  },
  onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.setFiltered(); },
  onCatalog(e) {
    const id = e.currentTarget.dataset.id;
    const map = { ...this.data.catalogMap };
    if (map[id]) delete map[id]; else map[id] = true;
    this.setData({ catalogMap: map, catalogIds: Object.keys(map) });
    this.setFiltered();
  },
  async onTags() {
    const cfg = svc.KIND[this.kind];
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent(`选择${cfg.label}标签`)}`, {
      selected: this.data.tags, searchParams: { categoryCode: cfg.tagCode, type: cfg.tagCode },
    }).catch(() => null);
    if (!res) return;
    const tags = res.list || [];
    this.setData({ tags, tagText: tags.length ? tags.map((t) => t.name).join('、') : '不限标签' });
    this.setFiltered();
  },
  onClear() {
    this.setData({ nameLike: '', typeIndex: 0, tags: [], tagText: '不限标签', catalogIds: [], catalogMap: {} });
    this.setFiltered();
  },

  onCard(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (!it) return;
    if (this.data.batch) {
      const key = `checked.${it.id}`;
      const on = !this.data.checked[it.id];
      this.setData({ [key]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
      return;
    }
    go(`/subpages/poi/detail?kind=${this.kind}&id=${it.id}`);
  },
  onCreate() {
    const cfg = svc.KIND[this.kind];
    openPage(`/compon/type-list/index?mode=pick&type=${cfg.typeManage}&headTitle=${encodeURIComponent('选择类型')}`, {
      extraGroups: extraGroups(cfg.options), gotoUrl: `/subpages/poi/form?kind=${this.kind}`,
    }).catch(() => {});
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onBatchCancel() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  /** 原 Table 勾选条「全选 / 取消选择」：全选当前已加载项，再点取消全选 */
  onCheckAll() {
    const all = !this.data.list.every((item) => this.data.checked[item.id]);
    const checked = {};
    if (all) this.data.list.forEach((it) => { checked[it.id] = true; });
    this.setData({ checked, checkedCount: all ? this.data.list.length : 0 });
  },
  onUncheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  checkedIds() { return this.data.list.filter((item) => this.data.checked[item.id]).map((item) => item.id); },
  async onBatchTags() {
    const ids = this.checkedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    const cfg = svc.KIND[this.kind];
    // 原版：以首个勾选项的本类标签为初值
    const first = this.data.list.find((it) => it.id === ids[0]) || {};
    const initial = (first.tags || []).filter((t) => t.metadata && t.metadata.code === cfg.tagCode);
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent(`编辑${cfg.label}标签`)}`, {
      selected: initial, searchParams: { categoryCode: cfg.tagCode, type: cfg.tagCode },
    }).catch(() => null);
    if (!res) return;
    const tags = res.list || [];
    wx.showLoading({ title: '保存中', mask: true });
    const results = await Promise.all(ids.map((id) => svc.save(this.kind, id, (o) => replaceTags(o, tags, cfg.tagCode)).then(() => true, () => false)));
    wx.hideLoading();
    const fail = results.filter((r) => !r).length;
    toast(fail ? `${fail} 条保存失败` : '操作成功', fail ? 'none' : 'success');
    this.onBatchCancel();
    this.reload();
  },
  async onBatchRemove() {
    const ids = this.checkedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    const unit = this.kind === 'poi' ? '条点位' : '个商业体';
    if (!(await confirm(`确定要回收${ids.length}${unit}吗?`, '回收提示'))) return;
    const current = new Set(this.checkedIds());
    if (ids.length !== current.size || ids.some((id) => !current.has(id))) {
      toast('勾选已变化，请重新确认');
      return;
    }
    wx.showLoading({ title: '删除中...', mask: true });
    const results = await Promise.all(ids.map((id) => svc.remove(this.kind, id, { silent: true }).then(() => true, () => false)));
    wx.hideLoading();
    const fail = results.filter((r) => !r).length;
    toast(fail ? `${fail} 条删除失败` : '删除成功', fail ? 'none' : 'success');
    this.seen = svc.stamp[this.kind];
    this.onBatchCancel();
    this.reload();
  },
});
