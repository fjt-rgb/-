/**
 * 上下游列表（原 subpages/stream/stream-list）
 * 分组筛选、名称搜索、排序、类型、标签；卡片「…」解散 / 编辑；批量编辑标签与回收。
 * 界面复刻原版：filter-grid「筛选类型」、大图卡、底栏 bottom-bar tool「⊕ 新增上下游 / 批量操作」。
 * 重构：数量显示接口 total；批量并发并汇总成功 / 失败；排除联盟（D11）；类型徽标读完整类型表。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/stream');
const { loadTypeMap, streamView, batch, batchToast, isAdmin } = require('../utils');
const { go, openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    icons: {
      tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
      trash: 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%88%A0%E9%99%A4.svg',
      exit: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
    },
    groupItems: [], groupId: '', types: [{ id: '', name: '全部类型' }], typeIdx: 0, tags: [],
    kw: '', sortDir: 'desc', batchMode: false, checked: {}, checkedCount: 0, parentId: '',
  },
  pageSize: 20,

  async onLoad(q) {
    this.kw = '';
    this.raws = {};
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    const t = await loadTypeMap().catch(() => ({ list: [], map: {} }));
    this.typeMap = t.map;
    const types = [{ id: '', name: '全部类型' }].concat(t.list.map((x) => ({ id: x.id, name: x.name })));
    const typeIdx = Math.max(0, types.findIndex((x) => x.id === q.type));
    const name = decodeURIComponent(q.name || '');
    wx.setNavigationBarTitle({ title: name || '上下游列表' });
    this.setData({ types, typeIdx, parentId: q.parentId || '' });
    svc.listCatalogs('STREAM', { silent: true }).then((r) => this.setData({ groupItems: (r.data || []).map((g) => ({ label: g.name, value: g.id })) })).catch(() => {});
    this.reload();
  },

  async fetchPage({ pageNum, pageSize }) {
    const { groupId, types, typeIdx, tags, sortDir, parentId } = this.data;
    const params = { pageNum, pageSize, sort: `createdTime,${sortDir}` };
    if (types[typeIdx].id) params.type = types[typeIdx].id;
    if (groupId) params.catalogId = groupId;
    if (parentId) params.parentId = parentId;
    if (this.kw) params.nameLike = this.kw;
    if (tags.length === 1) params.tagId = tags[0].id;
    else if (tags.length > 1) params.tagIds = tags.map((t) => t.id).join(',');
    const res = await svc.listSpaces(params, { silent: true });
    return { total: res.total, data: (res.data || []).map((s) => { this.raws[s.id] = s; return streamView(s, this.typeMap); }) };
  },
  /** 原 useDidShow 每次显示都重拉（详情里解散 / 编辑后返回列表即更新） */
  onShow() { if (this.shown && !this.data.denied) this.reload(); this.shown = true; },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },

  /** filter-grid 再点已选项回传 ''（取消筛选） */
  onGroup(e) {
    this.setData({ groupId: e.detail.value || '' });
    this.reload();
  },
  onSearch(e) { this.kw = e.detail.value; this.setData({ kw: this.kw }); this.reload(); },
  /** G8：清除全部筛选（分组 / 搜索 / 类型 / 标签） */
  onClear() { this.kw = ''; this.setData({ kw: '', groupId: '', typeIdx: 0, tags: [] }); this.reload(); },
  onSort() {
    wx.showActionSheet({
      itemList: [`按添加时间排序 ${this.data.sortDir === 'desc' ? '↓' : '↑'}`],
      success: () => { this.setData({ sortDir: this.data.sortDir === 'desc' ? 'asc' : 'desc' }); this.reload(); },
    });
  },
  onType(e) { this.setData({ typeIdx: Number(e.detail.value) }); this.reload(); },
  onTagFilter() {
    openPage('/compon/tag-picker/index?mode=flat&categoryCode=STREAM_TAG&title=选择上下游标签', { selected: this.data.tags, searchParams: { categoryCode: 'STREAM_TAG' } })
      .then((p) => { this.setData({ tags: (p && p.list) || [] }); this.reload(); }).catch(() => {});
  },

  onOpen(e) { go(`/subpages/stream/stream-detail/index?id=${e.detail.id}`); },
  onEdit(e) { this.openForm(`/subpages/stream/space-form/index?kind=stream&id=${e.detail.id}`); },
  openForm(url) { openPage(url, undefined, 'saved').then(() => this.reload()).catch(() => {}); },
  onMore(e) {
    const id = e.detail.id;
    wx.showActionSheet({ itemList: ['删除'], itemColor: '#ff3c32', success: () => this.dissolve([id]) });
  },
  dissolve(ids, title) {
    wx.showModal({
      title: title || '确认解散此上下游？',
      content: ids.length > 1 ? `确定要回收${ids.length}条上下游吗？解散后将永久失效` : '解散后相应上下游将会永久失效',
      confirmText: '确认解散', confirmColor: '#ff3c32',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中', mask: true });
        const res = await batch(ids, (id) => svc.deleteSpace(id));
        wx.hideLoading();
        batchToast('操作', res);
        this.exitBatch();
        this.reload();
      },
    });
  },

  /* ---------- 新增 ---------- */
  onAdd() {
    const extraGroups = svc.BUILTIN_GROUPS.map((g) => ({ name: g.name, sys: true, data_list: g.children.map((c) => ({ id: c.id, title: c.name, status: 'PUBLISHED', disabled: true, body: JSON.stringify({ logo: c.icon }) })) }));
    openPage('/compon/type-list/index?mode=pick&type=STREAM_TYPE_MANAGE&headTitle=选择上下游类型', { extraGroups })
      .then((t) => {
        if (!t) return;
        this.openForm(`/subpages/stream/space-form/index?kind=stream&type=${t.id || t.type}&typeName=${encodeURIComponent(t.title || t.name || '')}`);
      }).catch(() => {});
  },

  /* ---------- 批量 ---------- */
  enterBatch() { this.setData({ batchMode: true, checked: {}, checkedCount: 0 }); },
  clearCheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  exitBatch() { this.setData({ batchMode: false, checked: {}, checkedCount: 0 }); },
  onCheck(e) {
    const id = e.detail.id;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  checkAll() {
    const all = this.data.checkedCount === this.data.list.length && this.data.list.length > 0;
    const checked = {};
    if (!all) this.data.list.forEach((x) => { checked[x.id] = true; });
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  checkedIds() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) toast('请勾选要批量操作的数据');
    return ids;
  },
  batchTags() {
    const ids = this.checkedIds();
    if (!ids.length) return;
    openPage('/compon/tag-picker/index?mode=flat&categoryCode=STREAM_TAG&title=选择上下游标签', { selected: [], searchParams: { categoryCode: 'STREAM_TAG' } })
      .then(async (p) => {
        const tags = ((p && p.list) || []).map((t) => ({ ...t, eid: t.id, metadata: { ...(t.metadata || {}), code: 'STREAM_TAG' } }));
        wx.showLoading({ title: '处理中', mask: true });
        const res = await batch(ids, (id) => svc.updateSpace({ ...this.raws[id], id, tags }));
        wx.hideLoading();
        batchToast('编辑标签', res);
        this.exitBatch();
        this.reload();
      }).catch(() => {});
  },
  batchRecycle() {
    const ids = this.checkedIds();
    if (ids.length) this.dissolve(ids, '回收提示');
  },
});
