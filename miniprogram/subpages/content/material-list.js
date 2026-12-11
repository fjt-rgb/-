/**
 * 素材列表（原 src/subpages/source/source-list）
 * 分组宫格 + 名称 / 类型 / 标签筛选 + 分页；卡片预览 / 编辑 / 回收；批量编辑标签 / 回收
 * 重构：标准导航栏；类型筛选进请求参数（D8）；预览 / 编辑统一 routeForContent；标签批量只开一次标签页
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { confirm, toast } = require('../../utils/util');

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    groups: [], groupsLoading: true, catalogId: '',
    keyword: '', typeOptions: [{ name: '全部类型', type: '' }], typeIndex: 0, tags: [], tagText: '不限标签',
    customTypes: [], sellerId: '',
    editing: false, checked: {}, checkedCount: 0, batchItems: C.BATCH_TOOL_ITEMS,
  },
  pageSize: 20,

  async onLoad(query) {
    this.query = query || {};
    this.titleBase = query.name ? decodeURIComponent(query.name) : '素材';
    if (query.name) wx.setNavigationBarTitle({ title: this.titleBase });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    H.sellerId().then((sellerId) => this.setData({ sellerId }));
    this.loadGroups();
    await this.loadTypes();
    this.reload();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  /** G1：总数写进导航标题「素材（12）」（替代卡内计数行），刷新 / 筛选后随第 1 页更新 */
  onListTotal(total) { wx.setNavigationBarTitle({ title: `${this.titleBase}（${total}）` }); },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },

  async loadGroups() {
    const res = await svc.listCatalogs('FILE_GROUP_MANAGE').catch(() => null);
    this.setData({ groups: ((res && res.data) || []).map((g) => ({ id: g.id, name: g.name })), groupsLoading: false });
  },
  async loadTypes() {
    const custom = await svc.listCustomTypes('FILE_TYPETWO_MANAGE').catch(() => []);
    const options = [{ name: '全部类型', type: '' }]
      .concat(C.SOURCE_TYPES.flatMap((g) => g.children.map((c) => ({ name: c.name, type: c.type }))))
      .concat(custom.map((t) => ({ name: t.title, type: t.id })));
    const typeIndex = Math.max(0, options.findIndex((o) => o.type && o.type === this.query.type));
    this.setData({ typeOptions: options, typeIndex, customTypes: custom.map((t) => ({ id: t.id, title: t.title })) });
  },

  fetchPage({ pageNum, pageSize }) {
    const { catalogId, keyword, tags, typeOptions, typeIndex } = this.data;
    const code = typeOptions[typeIndex].type;
    const params = { pageNum, pageSize, ...C.typeFilterParams(code) };
    if (catalogId) params.catalogId = catalogId;
    if (keyword) params.titleLike = keyword;
    if (tags.length) params.tagCode = tags.map((t) => t.code).join(',');
    if (this.query.shopId) { params.metadataKey = 'shopId'; params.metadataValue = this.query.shopId; }
    if (this.query.parentId) params.parentId = this.query.parentId;
    return svc.listMaterials(params).then((res) => {
      const rows = (res.data || []).map((it) => ({ ...it, _type: C.typeNameOf(it, this.data.customTypes) }));
      // 同时带门店与类型时，类型只能在本页过滤（请求只支持一组 metadataKey）
      const data = this.query.shopId && code ? rows.filter((r) => C.typeCodeOf(r) === code) : rows;
      return { data, total: res.total };
    });
  },

  onGroup(e) { this.setData({ catalogId: e.detail.value }); this.reload(); },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },
  /** G8：清除全部筛选 */
  onClear() { this.setData({ keyword: '', catalogId: '', typeIndex: 0, tags: [], tagText: '不限标签' }); this.reload(); },
  onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.reload(); },
  async onTags() {
    const tags = await H.pickTags('MATERIALG_TAG', this.data.tags, '选择素材标签');
    const tagText = !tags.length ? '不限标签' : (tags.length > 1 ? `${tags[0].name}等${tags.length}个标签` : tags[0].name);
    this.setData({ tags, tagText });
    this.reload();
  },

  onOpen(e) { H.openMaterialDetail(e.detail.item); },
  onEdit(e) { H.openMaterialForm(e.detail.item).then((saved) => saved && this.reload()); },
  onMore(e) {
    const { item } = e.detail;
    wx.showActionSheet({
      itemList: ['回收'], itemColor: '#ff4d4f',
      success: () => {
        wx.showModal({
          title: '确认回收此素材？', content: '删除后素材将会删除', confirmText: '确认回收', confirmColor: '#ff7875', cancelText: '取消',
          success: async (r) => {
            if (!r.confirm) return;
            await svc.removeContent(item.id);
            wx.showToast({ title: '操作成功' });
            this.reload();
          },
        });
      },
    });
  },

  async onAdd() {
    const saved = await H.createMaterial();
    if (saved) this.reload();
  },

  /* —— 批量 —— */
  onBatch() { this.setData({ editing: true, checked: {}, checkedCount: 0 }); },
  onCancelBatch() { this.setData({ editing: false, checked: {}, checkedCount: 0 }); },
  onBatchItem(e) {
    const fn = { tags: 'onBatchTags', recycle: 'onBatchRecycle', cancel: 'onCancelBatch' }[e.detail.key];
    if (fn) this[fn]();
  },
  onCheck(e) {
    const { id } = e.detail.item;
    const key = `checked.${id}`;
    const on = !this.data.checked[id];
    this.setData({ [key]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
  },
  selectedItems() { return this.data.list.filter((it) => this.data.checked[it.id]); },
  async onBatchTags() {
    const items = this.selectedItems();
    if (!items.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${items.length}条素材标签吗?`, '编辑标签提示'))) return;
    const tags = await H.pickTags('MATERIALG_TAG', items[0].tags || [], '选择素材标签');
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await Promise.all(items.map(({ _type, ...it }) => svc.updateContent({ ...it, tags: H.toTagPayload(tags) })));
      wx.hideLoading();
      wx.showToast({ title: '编辑标签成功' });
      this.onCancelBatch();
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },
  async onBatchRecycle() {
    const items = this.selectedItems();
    if (!items.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${items.length}条素材吗?`, '回收提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await Promise.all(items.map((it) => svc.removeContent(it.id)));
      wx.hideLoading();
      wx.showToast({ title: '回收成功' });
      this.onCancelBatch();
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },
});
