/**
 * 客户群分组（原 src/subpages/customer/clientele-group-list，一级 / 二级同页）
 * 一级：分组列表 + 添加分组（空状态）；二级（?id=&name=）：关联客户群、添加客户群、更多管理（编辑 / 移除客户群 / 删除分组）
 * 文案统一「客户群」；有群时「移除客户群」可用
 */
const pagedList = require('../../../behaviors/paged-list');
const cnet = require('../../../services/cnet');
const { getSellerId } = require('../../../utils/seller');
const { go, openPage } = require('../../../utils/nav');
const { ICON } = require('../lib/consts');
const { canManage } = require('../lib/me');

function askName(title, value = '') {
  return new Promise((resolve) => {
    wx.showModal({
      title, editable: true, placeholderText: '请输入分组名称', content: value,
      success: (r) => resolve(r.confirm ? (r.content || '').trim() : null), fail: () => resolve(null),
    });
  });
}

Page({
  behaviors: [pagedList],
  data: { denied: false, level: 1, catalog: null, catalogs: [], cState: 'loading', ICON, sellerId: '', removing: false, checked: {}, checkedCount: 0, busy: false },
  async onLoad(q) {
    this.pageSize = 20;
    this.gate = canManage().then((ok) => { if (!ok) this.setData({ denied: true }); return ok; });
    if (!(await this.gate)) return;
    this.setData({ sellerId: await getSellerId().catch(() => '') });
    if (q.id) {
      this.setData({ level: 2, catalog: { id: q.id, name: decodeURIComponent(q.name || '') } });
      wx.setNavigationBarTitle({ title: decodeURIComponent(q.name || '客户群分组') });
      this.reload();
    } else {
      wx.setNavigationBarTitle({ title: '客户群分组' });
    }
  },
  async onShow() { if (this.data.level === 1 && await this.gate) this.loadCatalogs(); },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } if (this.data.level === 1) this.loadCatalogs().finally(() => wx.stopPullDownRefresh()); else this.reload(); },
  onReachBottom() { if (this.data.level === 2 && !this.data.denied) this.loadMore(); },

  /* ---------- 一级 ---------- */
  async loadCatalogs() {
    if (!this.data.catalogs.length) this.setData({ cState: 'loading' });
    try {
      const res = await cnet.listCatalogs();
      this.setData({ catalogs: res.data || [], cState: 'ready' });
    } catch (e) { this.setData({ cState: 'error' }); }
  },
  onCatalog(e) {
    const c = this.data.catalogs[e.currentTarget.dataset.i];
    go(`/subpages/customer/clientele-group-list/index?id=${c.id}&name=${encodeURIComponent(c.name)}`);
  },
  async onAdd() {
    const name = await askName('添加分组');
    if (name === null) return;
    if (!name) { wx.showToast({ title: '请输入分组名称', icon: 'none' }); return; }
    try { await cnet.createCatalog(name); wx.showToast({ title: '创建成功', icon: 'success' }); this.loadCatalogs(); } catch (e) { /* 已提示 */ }
  },

  /* ---------- 二级 ---------- */
  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const result = await cnet.listGroupChats({ pageNum, pageSize, catalogId: this.data.catalog.id }, { silent: true });
    if (seq === this._seq && pageNum === 1) this.setData({ checked: {}, checkedCount: 0 });
    return result;
  },
  onOpen(e) { go(`/subpages/customer/groupchat-detail/index?id=${e.detail.item.id}`); },
  /** 原 clientele-select-list：组内已有群预勾「已添加」，取消勾选 = 移出本组（原 handleRemove），新勾选 = 入组 */
  async onAddChats() {
    const inGroup = this.data.list.map((g) => g.id);
    const res = await openPage('/subpages/customer/clientele/index?mode=pick', { selectedIds: inGroup }).catch(() => null);
    if (!res) return;
    const list = res.list || [];
    const pickedIds = list.map((g) => g.id);
    const add = list.filter((g) => !inGroup.includes(g.id));
    const remove = this.data.list.filter((g) => !pickedIds.includes(g.id));
    if (!add.length && !remove.length) { wx.showToast({ title: '请选择需要添加的客户群', icon: 'none' }); return; }
    await this.moveChats(add, { id: this.data.catalog.id, name: this.data.catalog.name }, remove);
  },
  async moveChats(list, catalog, removeList = []) {
    this.setData({ busy: true });
    wx.showLoading({ title: '保存中', mask: true });
    let fail = 0;
    for (const chat of list) {
      try { await cnet.setGroupCatalog(chat, catalog); } catch (e) { fail += 1; }
    }
    for (const chat of removeList) {
      try { await cnet.setGroupCatalog(chat, null); } catch (e) { fail += 1; }
    }
    wx.hideLoading();
    this.setData({ busy: false });
    wx.showToast({ title: fail ? `${fail}个保存失败` : '操作成功', icon: fail ? 'none' : 'success' });
    this.reload();
  },
  onMore() {
    const acts = [
      ['编辑当前分组', () => this.onEdit()],
      ['移除客户群', () => { if (!this.data.list.length) { wx.showToast({ title: '暂无可移除的客户群', icon: 'none' }); return; } this.setData({ removing: true, checked: {}, checkedCount: 0 }); }],
      ['删除该分组', () => this.onDelete()],
    ];
    wx.showActionSheet({ itemList: acts.map((a) => a[0]), success: ({ tapIndex }) => acts[tapIndex][1]() });
  },
  async onEdit() {
    const c = this.data.catalog;
    const name = await askName('编辑分组', c.name);
    if (name === null) return;
    if (!name) { wx.showToast({ title: '请输入分组名称', icon: 'none' }); return; }
    try {
      const full = (await cnet.getCatalog(c.id)).data || c;
      await cnet.updateCatalog({ ...full, name });
      this.setData({ 'catalog.name': name });
      wx.setNavigationBarTitle({ title: name });
      wx.showToast({ title: '编辑成功', icon: 'success' });
    } catch (e) { /* 已提示 */ }
  },
  async onDelete() {
    const { confirm } = await wx.showModal({ content: '请确认是否要删除该分组', confirmColor: '#ff3c32' });
    if (!confirm) return;
    try { await cnet.deleteCatalog(this.data.catalog.id); wx.showToast({ title: '删除成功', icon: 'success' }); setTimeout(() => wx.navigateBack(), 500); } catch (e) { /* 已提示 */ }
  },
  onCheck(e) {
    const id = e.detail.item.id;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onRemoveCancel() { this.setData({ removing: false, checked: {}, checkedCount: 0 }); },
  async onRemoveOk() {
    if (this.data.busy || this.data.loading) return;
    const list = this.data.list.filter((g) => this.data.checked[g.id]);
    if (list.length !== this.data.checkedCount) {
      this.onRemoveCancel();
      wx.showToast({ title: '列表已变化，请重新选择', icon: 'none' });
      return;
    }
    if (!list.length) { wx.showToast({ title: '请选择需要移除的客户群', icon: 'none' }); return; }
    this.setData({ removing: false });
    await this.moveChats(list, null);
  },
});
