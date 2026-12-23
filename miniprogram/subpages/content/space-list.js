/**
 * 内容库列表（原 src/subpages/source/content-depot-list）
 * 分组宫格 + 名称 / 类型 / 标签筛选 + 分页；卡片编辑 / 删除；批量编辑标签 / 回收
 * 重构：标准导航栏；分组只用 CONTENT_GROUP_MANAGE 接口结果（加载中骨架）；批量编辑标签只开一次标签页
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { go, openPage } = require('../../utils/nav');
const { confirm, toast, formatDate } = require('../../utils/util');

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    groups: [], groupsLoading: true, catalogId: '',
    keyword: '', typeOptions: [{ name: '全部类型', id: '' }], typeIndex: 0, tags: [], tagText: '不限标签',
    editing: false, checked: {}, checkedCount: 0, batchItems: C.BATCH_TOOL_ITEMS, banner: C.DEFAULT_BANNER,
  },

  async onLoad(query) {
    this.query = query || {};
    this.titleBase = query.title ? decodeURIComponent(query.title) : '内容库';
    if (query.title) wx.setNavigationBarTitle({ title: this.titleBase });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.loadGroups();
    await this.loadTypes();
    this.reload();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  /** G1：总数写进导航标题「内容库（12）」（替代卡内计数行），刷新 / 筛选后随第 1 页更新 */
  onListTotal(total) { wx.setNavigationBarTitle({ title: `${this.titleBase}（${total}）` }); },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },

  async loadGroups() {
    const res = await svc.listCatalogs('CONTENT_GROUP_MANAGE').catch(() => null);
    this.setData({ groups: ((res && res.data) || []).map((g) => ({ id: g.id, name: g.name })), groupsLoading: false });
  },
  async loadTypes() {
    const custom = await svc.listCustomTypes('CONTENT_TYPE_MANAGE').catch(() => []);
    const options = [{ name: '全部类型', id: '' }]
      .concat(C.SPACE_TYPES.flatMap((g) => g.children.map((c) => ({ name: c.name, id: c.type }))))
      .concat(custom.map((t) => ({ name: t.title, id: t.id })));
    const typeIndex = Math.max(0, options.findIndex((o) => o.id && o.id === this.query.type));
    this.setData({ typeOptions: options, typeIndex });
  },

  fetchPage({ pageNum, pageSize }) {
    const { catalogId, keyword, tags, typeOptions, typeIndex } = this.data;
    const params = { pageNum, pageSize, type: typeOptions[typeIndex].id || '' };
    if (catalogId) params.catalogId = catalogId;
    if (keyword) params.titleLike = keyword;
    if (tags.length) params.tagCode = tags.map((t) => t.code).join(',');
    return svc.listSpaces(params).then((res) => ({
      total: res.total,
      data: (res.data || []).map((s) => ({
        ...s,
        _type: C.spaceTypeName(s),
        _date: formatDate(s.modifiedTime, 'YYYY.MM.DD'),
        _group: (s.catalogs && s.catalogs[0] && s.catalogs[0].name) || '',
        _views: (s.metadata && s.metadata.viewNumber) || 0,
      })),
    }));
  },

  applyFilters(filters) {
    this.setData({ ...filters, checked: {}, checkedCount: 0, list: [], total: 0 });
    return this.reload();
  },
  onGroup(e) { return this.applyFilters({ catalogId: e.detail.value }); },
  onSearch(e) {
    if (e.detail.value !== this.data.keyword) return this.applyFilters({ keyword: e.detail.value });
  },
  /** G8：清除全部筛选 */
  onClear() { return this.applyFilters({ keyword: '', catalogId: '', typeIndex: 0, tags: [], tagText: '不限标签' }); },
  onType(e) { return this.applyFilters({ typeIndex: Number(e.detail.value) }); },
  async onTags() {
    const tags = await H.pickTags('CONTENT_TAG', this.data.tags, '选择内容库标签');
    const tagText = !tags.length ? '不限标签' : (tags.length > 1 ? `${tags[0].name}等${tags.length}个标签` : tags[0].name);
    return this.applyFilters({ tags, tagText });
  },

  onItem(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.editing) { this.toggle(id); return; }
    go(`/subpages/content/space-detail?id=${id}`);
  },
  onEdit(e) {
    openPage(`/subpages/content/space-form?id=${e.currentTarget.dataset.id}`, undefined, 'saved').then(() => this.reload());
  },
  onMore(e) {
    const { id } = e.currentTarget.dataset;
    wx.showActionSheet({
      itemList: ['删除'], itemColor: '#ff4d4f',
      success: () => {
        wx.showModal({
          title: '确认删除此内容库？', content: '删除后此内容库将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875', cancelText: '取消',
          success: async (r) => {
            if (!r.confirm) return;
            await svc.deleteSpace(id);
            wx.showToast({ title: '操作成功' });
            this.reload();
          },
        });
      },
    });
  },
  async onAdd() {
    const saved = await H.createSpace();
    if (saved) this.reload();
  },

  /* —— 批量 —— */
  onBatch() { this.setData({ editing: true, checked: {}, checkedCount: 0 }); },
  onCancelBatch() { this.setData({ editing: false, checked: {}, checkedCount: 0 }); },
  onBatchItem(e) {
    const fn = { tags: 'onBatchTags', recycle: 'onBatchRecycle', cancel: 'onCancelBatch' }[e.detail.key];
    if (fn) this[fn]();
  },
  toggle(id) {
    if (!this.data.list.some((item) => item.id === id)) return;
    const on = !this.data.checked[id];
    this.setData({ [`checked.${id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
  },
  selectedItems() { return this.data.list.filter((it) => this.data.checked[it.id]); },
  async onBatchTags() {
    const items = this.selectedItems();
    if (!items.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${items.length}条内容库标签吗?`, '编辑标签提示'))) return;
    const tagId = (tag) => tag.eid || tag.id;
    const common = (items[0].tags || []).filter((tag) => tagId(tag) &&
      (!tag.metadata || !tag.metadata.code || tag.metadata.code === 'CONTENT_TAG') &&
      items.every((item) => (item.tags || []).some((candidate) => tagId(candidate) === tagId(tag))));
    const tags = await H.pickTags('CONTENT_TAG', common, '选择内容库标签').catch(() => null);
    if (!tags) return;
    const selected = new Set(tags.map(tagId));
    const removed = new Set(common.map(tagId).filter((id) => !selected.has(id)));
    const commonIds = new Set(common.map(tagId));
    const added = H.toTagPayload(tags.filter((tag) => tagId(tag) && !commonIds.has(tagId(tag))));
    if (!removed.size && !added.length) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      const results = await Promise.allSettled(items.map(async ({ id }) => {
        const { data: latest } = await svc.getSpace(id);
        if (!latest || latest.id !== id) throw new Error('内容库加载失败');
        const kept = (latest.tags || []).filter((tag) => !removed.has(tagId(tag)));
        const existing = new Set(kept.map(tagId));
        await svc.updateSpace({ ...latest, tags: kept.concat(added.filter((tag) => !existing.has(tagId(tag)))) });
      }));
      wx.hideLoading();
      const failed = results.filter((result) => result.status === 'rejected').length;
      if (failed) toast(`${failed} 条内容库更新失败，请重试`);
      else wx.showToast({ title: '编辑标签成功' });
      this.onCancelBatch();
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },
  async onBatchRecycle() {
    const items = this.selectedItems();
    if (!items.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${items.length}条内容吗?`, '回收提示'))) return;
    const current = new Set(this.selectedItems().map((item) => item.id));
    if (items.length !== current.size || items.some((item) => !current.has(item.id))) {
      toast('勾选已变化，请重新确认');
      return;
    }
    await svc.batchDeleteSpaces(items.map((i) => i.id));
    wx.showToast({ title: '回收成功' });
    this.onCancelBatch();
    this.reload();
  },
});
