/**
 * 频道节点（合并 src/subpages/channel/channel-detail-new · channel-node-list）
 * 一页内按面包屑逐级下钻：子频道（FILE_TYPE_MANAGE 目录，parentId + level）+ 本级内容（contents?catalogId 分页）
 * 添加内容：普通频道走素材 picker（多选，增删即时写 content.catalogs）；商品频道走选品页（mode=channel）
 * 重构：系统频道隐藏编辑 / 删除；删除频道先从所在分组的 metadata 摘除再删；视频频道不可进入
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { openPage } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    loading0: true, error0: '', root: null, system: false, product: false,
    path: [], children: [], childrenLoading: false, removing: false, sheet: { show: false, edit: false, name: '', cover: [] }, checked: {}, icon: C.CHANNEL_ICON, sellerId: '', customTypes: [],
  },

  async onLoad(query) {
    this.rootId = query.id || '';
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    H.sellerId().then((sellerId) => this.setData({ sellerId }));
    svc.listCustomTypes('FILE_TYPETWO_MANAGE').then((t) => this.setData({ customTypes: t.map((x) => ({ id: x.id, title: x.title })) })).catch(() => {});
    this.loadRoot();
  },
  onShow() { if (this._dirty && !this.data.denied) { this._dirty = false; this.refresh(); } },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.refresh(); },
  onReachBottom() { if (this.data.path.length && !this.data.denied) this.loadMore(); },

  async loadRoot() {
    this.setData({ loading0: true, error0: '' });
    try {
      const { data } = await svc.getCatalog(this.rootId);
      const pdId = (data.metadata && data.metadata.pdId) || '';
      if (C.VIDEO_PDIDS.includes(pdId)) {
        toast('视频频道暂不支持查看分组内容');
        setTimeout(() => wx.navigateBack(), 1200);
        return;
      }
      wx.setNavigationBarTitle({ title: data.name || '频道' });
      this.setData({
        loading0: false, root: data, system: C.isSystemChannel(data), product: C.PRODUCT_PDIDS.includes(pdId),
        path: [{ id: data.id, name: data.name, level: Number(data.level || 1) }],
      });
      this.refresh();
    } catch (e) {
      this.setData({ loading0: false, error0: '加载失败' });
    }
  },

  current() { const p = this.data.path; return p[p.length - 1]; },
  refresh() { if (!this.data.path.length) return; this.loadChildren(); this.reload(); },

  async loadChildren() {
    const cur = this.current();
    const request = this.childrenRequest = {};
    this.setData({ childrenLoading: true, children: [] });
    const res = await svc.listCatalogs('FILE_TYPE_MANAGE', { parentId: cur.id }).catch(() => null);
    if (request !== this.childrenRequest || cur.id !== this.current().id) return;
    const children = ((res && res.data) || []).filter((c) => c.parentId === cur.id).map((c) => ({
      id: c.id, name: c.name, level: Number(c.level || cur.level + 1), cover: (c.metadata && c.metadata.cover) || '',
    }));
    this.setData({ children, childrenLoading: false });
  },

  fetchPage({ pageNum, pageSize }) {
    return svc.listByCatalog(this.current().id, pageNum, pageSize).then((res) => ({
      total: res.total,
      data: (res.data || []).map((it) => ({ ...it, _type: C.typeNameOf(it, this.data.customTypes) })),
    }));
  },

  /* —— 面包屑 —— */
  onChild(e) {
    const c = this.data.children[e.currentTarget.dataset.i];
    this.setData({ path: this.data.path.concat({ id: c.id, name: c.name, level: c.level }), removing: false, checked: {} });
    this.refresh();
  },
  onCrumb(e) {
    const i = Number(e.currentTarget.dataset.i);
    if (i === this.data.path.length - 1) return;
    this.setData({ path: this.data.path.slice(0, i + 1), removing: false, checked: {} });
    this.refresh();
  },

  /* —— 子频道（名称 + 封面，原 AtModal「添加 / 编辑」带 ImageUpload）—— */
  onAddChild() {
    this.setData({ sheet: { show: true, edit: false, name: '', cover: [] } });
  },
  onSheetName(e) { this.setData({ 'sheet.name': e.detail.value }); },
  onSheetCover(e) { this.setData({ 'sheet.cover': e.detail.value }); },
  onSheetClose() { this.setData({ 'sheet.show': false }); },
  async onSheetOk() {
    const { edit, name: raw, cover } = this.data.sheet;
    const name = (raw || '').trim();
    if (!name) { toast('请输入名称'); return; }
    if (this._sheetBusy) return;
    this._sheetBusy = true;
    const cur = this.current();
    try {
      if (edit) {
        const { data } = await svc.getCatalog(cur.id);
        await svc.updateCatalog({ ...data, name, metadata: { ...(data.metadata || {}), cover: cover[0] || '' } });
        this.setData({ [`path[${this.data.path.length - 1}].name`]: name, 'sheet.show': false });
        wx.showToast({ title: '编辑成功' });
      } else {
        await svc.createCatalog({ name, type: 'FILE_TYPE_MANAGE', parentId: cur.id, level: cur.level + 1, metadata: { cover: cover[0] || '' } });
        this.setData({ 'sheet.show': false });
        wx.showToast({ title: '创建成功' });
        this.loadChildren();
      }
    } catch (e) { /* 请求层已提示 */ }
    this._sheetBusy = false;
  },

  /* —— 更多管理：编辑当前频道 · 移除内容 · 删除该频道 —— */
  onMore() {
    const atRoot = this.data.path.length === 1;
    const locked = atRoot && this.data.system;
    const items = [atRoot ? '编辑当前频道' : '编辑当前子频道', '移除内容', '删除该频道'];
    wx.showActionSheet({
      itemList: items,
      success: ({ tapIndex }) => {
        if (tapIndex === 1) { this.onStartRemove(); return; }
        if (locked) { toast('系统频道不可修改'); return; }
        if (tapIndex === 2) { this.onDelete(); return; }
        if (atRoot) openPage(`/subpages/content/channel-form?id=${this.rootId}`, undefined, 'saved').then(() => this.loadRoot());
        else this.onRename();
      },
    });
  },
  async onRename() {
    const cur = this.current();
    const res = await svc.getCatalog(cur.id).catch(() => null);
    const cover = res && res.data && res.data.metadata && res.data.metadata.cover;
    this.setData({ sheet: { show: true, edit: true, name: cur.name, cover: cover ? [cover] : [] } });
  },
  async onDelete() {
    const atRoot = this.data.path.length === 1;
    const cur = this.current();
    if (!(await confirm(`确定删除「${cur.name}」吗？`, '提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      if (atRoot) {
        const res = await svc.listCatalogs('CHANNEL_GROUPING_MANAGE');
        const owners = ((res && res.data) || []).filter((g) => g.metadata && g.metadata[cur.id]);
        await Promise.all(owners.map((g) => {
          const metadata = { ...g.metadata };
          delete metadata[cur.id];
          return svc.updateCatalog({ ...g, metadata });
        }));
      }
      await svc.deleteCatalog(cur.id);
      wx.hideLoading();
      wx.showToast({ title: '删除成功' });
      if (atRoot) { setTimeout(() => wx.navigateBack(), 800); return; }
      this.setData({ path: this.data.path.slice(0, -1) });
      this.refresh();
    } catch (e) { wx.hideLoading(); }
  },

  /* —— 内容 —— */
  catalogRef() {
    const cur = this.current();
    return { id: cur.id, name: cur.name, type: 'FILE_TYPE_MANAGE' };
  },
  strip: ({ _type, ...it }) => it,
  async onAddContent() {
    const cur = this.current();
    if (this.data.product) {
      this._dirty = true;
      openPage(`${H.ROUTES.productPicker}?mode=channel&catalogId=${cur.id}&catalogName=${encodeURIComponent(cur.name)}`).catch(() => {});
      return;
    }
    const all = await svc.listByCatalog(cur.id, 1, 500).then((r) => r.data || []).catch(() => this.data.list.map(this.strip));
    const picked = await H.openPicker('kind=material&mode=multi', { selected: all.map((c) => c.id), items: all });
    if (!picked) return;
    const ref = this.catalogRef();
    const added = (picked.items || []).filter((it) => (picked.added || []).includes(it.id));
    const removed = all.filter((it) => (picked.removed || []).includes(it.id));
    if (!added.length && !removed.length) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await Promise.all(added.map((it) => svc.updateContent({ ...this.strip(it), catalogs: (it.catalogs || []).filter((c) => c && c.id !== ref.id).concat(ref) })));
      await Promise.all(removed.map((it) => svc.updateContent({ ...it, catalogs: (it.catalogs || []).filter((c) => c && c.id !== ref.id) })));
      wx.hideLoading();
      wx.showToast({ title: '保存成功' });
      this.reload();
    } catch (e) { wx.hideLoading(); }
  },
  onOpen(e) { H.openMaterialDetail(e.detail.item); },
  onEdit(e) { H.openMaterialForm(this.strip(e.detail.item)).then((saved) => saved && this.reload()); },
  onItemMore(e) {
    const { item } = e.detail;
    wx.showActionSheet({
      itemList: ['移除内容'], itemColor: '#ff4d4f',
      success: async () => {
        if (!(await confirm('移除后，该内容将不会在此频道展示', '移除内容'))) return;
        await this.unlink([item]);
      },
    });
  },
  onStartRemove() {
    if (!this.data.list.length) { toast('暂无可移除的内容'); return; }
    this.setData({ removing: true, checked: {} });
  },
  onCancelRemove() { this.setData({ removing: false, checked: {} }); },
  onCheck(e) {
    const { id } = e.detail.item;
    this.setData({ [`checked.${id}`]: !this.data.checked[id] });
  },
  async onConfirmRemove() {
    const items = this.data.list.filter((it) => this.data.checked[it.id]);
    if (!items.length) { toast('请选择需要移除的内容'); return; }
    await this.unlink(items);
    this.onCancelRemove();
  },
  /** 只解除与本频道的关联，不删素材本体 */
  async unlink(items) {
    const id = this.current().id;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await Promise.all(items.map((raw) => {
        const it = this.strip(raw);
        return svc.updateContent({ ...it, catalogs: (it.catalogs || []).filter((c) => c && c.id !== id) });
      }));
      wx.hideLoading();
      wx.showToast({ title: '移除成功' });
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },
});
