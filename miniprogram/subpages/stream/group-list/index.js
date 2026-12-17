/**
 * 两级分组（合并原 stream-group-list 与 template-group-list-merchant）
 * kind=stream（catalog STREAM，组员是上下游）| merchant（catalog MERCHANT_GROUP，组员是商家）；level=1 分组列表，level=2 组内对象
 * 重构：一级显示组内数量、空状态「还没有分组」+ 添加；添加 / 移除统一走 picker 的 picked.added；
 * 删除分组先把组内对象移到默认分组；「移除」有数据时可点、无数据置灰。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/stream');
const { loadTypeMap, streamView, sellerView, batch, batchToast, isAdmin } = require('../utils');
const { go, openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');

const CFG = {
  stream: { catalog: 'STREAM', title: '上下游分组', noun: '上下游', pick: 'stream' },
  merchant: { catalog: 'MERCHANT_GROUP', title: '商家分组', noun: '商家', pick: 'seller' },
};
const DEFAULT_CATALOG = { id: 'default', name: '默认分组' };

Page({
  behaviors: [pagedList],
  data: { denied: false, kind: 'stream', level: 1, pid: '', noun: '上下游', groups: [], groupState: 'loading', removeMode: false, checked: {}, checkedCount: 0 },
  pageSize: 20,

  async onLoad(q) {
    const kind = CFG[q.kind] ? q.kind : 'stream';
    const level = Number(q.level) === 2 && q.pid ? 2 : 1;
    this.cfg = CFG[kind];
    this.raws = {};
    this.setData({ kind, level, pid: q.pid || '', noun: this.cfg.noun });
    wx.setNavigationBarTitle({ title: level === 2 ? decodeURIComponent(q.name || '') || this.cfg.title : this.cfg.title });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (level === 1) { this.loadGroups(); return; }
    if (kind === 'stream') this.typeMap = (await loadTypeMap().catch(() => ({ map: {} }))).map;
    svc.getCatalog(q.pid).then((r) => { this.catalog = r.data; }).catch(() => {});
    this.reload();
  },
  /** 原 useDidShow 一、二级都重拉（从详情改了分组 / 解散后返回即更新）；移除勾选中不打断 */
  onShow() {
    if (this.shown && !this.data.denied) {
      if (this.data.level === 1) this.loadGroups();
      else if (!this.data.removeMode) this.reload();
    }
    this.shown = true;
  },

  /* ---------- 一级 ---------- */
  async loadGroups() {
    const request = this.groupsRequest = {};
    try {
      const res = await svc.listCatalogs(this.cfg.catalog);
      if (request !== this.groupsRequest) return;
      const groups = (res.data || []).filter((g) => !(g.metadata && g.metadata.parentId)).map((g) => ({ id: g.id, name: g.name, count: '-' }));
      this.setData({ groups, groupState: 'ready' });
      groups.forEach((group) => this.countOf(group.id).then((count) => {
        if (request !== this.groupsRequest) return;
        const index = this.data.groups.findIndex((item) => item.id === group.id);
        if (index >= 0) this.setData({ [`groups[${index}].count`]: count });
      }).catch(() => {}));
    } catch (e) {
      if (request === this.groupsRequest) this.setData({ groupState: 'error' });
    } finally { if (request === this.groupsRequest) wx.stopPullDownRefresh(); }
  },
  async countOf(catalogId) {
    const p = { pageNum: 1, pageSize: 1, catalogId };
    const res = this.data.kind === 'stream' ? await svc.listSpaces(p, { silent: true }) : await svc.listSellersPlain(p, { silent: true });
    return res.total || 0;
  },
  onGroupTap(e) {
    const g = this.data.groups[e.currentTarget.dataset.i];
    go(`/subpages/stream/group-list/index?kind=${this.data.kind}&level=2&pid=${g.id}&name=${encodeURIComponent(g.name)}`);
  },
  onAddGroup() {
    wx.showModal({
      title: '添加分组', editable: true, placeholderText: '请输入分组名称',
      success: async (r) => {
        if (!r.confirm) return;
        const name = (r.content || '').trim();
        if (!name) { toast('请输入分组名称'); return; }
        try {
          await svc.createCatalog({ name, type: this.cfg.catalog, metadata: {}, icon: '' });
          toast('创建成功', 'success');
          this.loadGroups();
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },

  /* ---------- 二级 ---------- */
  async fetchPage({ pageNum, pageSize }) {
    const p = { pageNum, pageSize, catalogId: this.data.pid };
    if (this.data.kind === 'stream') {
      const res = await svc.listSpaces(p, { silent: true });
      return { total: res.total, data: (res.data || []).map((s) => { this.raws[s.id] = s; return streamView(s, this.typeMap); }) };
    }
    const res = await svc.listSellersPlain(p, { silent: true });
    return { total: res.total, data: (res.data || []).map((s) => { this.raws[s.id] = s; return sellerView(s); }) };
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } if (this.data.level === 1) this.loadGroups(); else this.reload(); },
  onReachBottom() { if (this.data.level === 2 && !this.data.denied) this.loadMore(); },

  onOpen(e) {
    const id = e.detail.id;
    if (this.data.kind === 'stream') go(`/subpages/stream/stream-detail/index?id=${id}`);
    else go(`/subpages/customer/seller-detail/index?id=${id}`);
  },
  putItem(id, catalogs) {
    const raw = this.raws[id] || { id };
    return this.data.kind === 'stream' ? svc.updateSpace({ ...raw, id, catalogs }) : svc.updateSeller({ ...raw, id, catalogs });
  },
  catalogRef() { return { id: this.data.pid, name: (this.catalog && this.catalog.name) || '', type: this.cfg.catalog }; },

  onAddItems() {
    openPage(`/subpages/stream/picker/index?kind=${this.cfg.pick}&mode=multi`, { selected: [] })
      .then(async (p) => {
        const added = (p && p.added) || [];
        if (!added.length) return;
        added.forEach((it) => { if (it && it.id) this.raws[it.id] = it; });
        wx.showLoading({ title: '处理中', mask: true });
        const res = await batch(added.map((it) => it.id), (id) => this.putItem(id, [this.catalogRef()]));
        wx.hideLoading();
        batchToast('添加', res);
        this.reload();
      }).catch(() => {});
  },
  onManage() {
    const hasData = this.data.list.length > 0;
    const items = ['编辑当前分组', `移除${this.data.noun}${hasData ? '' : '（暂无）'}`, '删除该分组'];
    wx.showActionSheet({
      itemList: items,
      success: (r) => {
        if (r.tapIndex === 0) this.onRename();
        else if (r.tapIndex === 1 && hasData) this.setData({ removeMode: true, checked: {}, checkedCount: 0 });
        else if (r.tapIndex === 2) this.onDeleteGroup();
      },
    });
  },
  onRename() {
    const old = (this.catalog && this.catalog.name) || '';
    wx.showModal({
      title: '编辑分组', editable: true, placeholderText: '请输入分组名称', content: old,
      success: async (r) => {
        if (!r.confirm) return;
        const name = (r.content || '').trim();
        if (!name) { toast('请输入分组名称'); return; }
        try {
          await svc.updateCatalog({ ...(this.catalog || {}), id: this.data.pid, name });
          this.catalog = { ...(this.catalog || {}), name };
          wx.setNavigationBarTitle({ title: name });
          toast('编辑成功', 'success'); // 原版文案
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },
  onDeleteGroup() {
    const n = this.data.total || 0;
    wx.showModal({
      title: '删除分组', content: n ? `组内${n}个${this.data.noun}将移到默认分组，确认删除该分组？` : '请确认是否要删除该分组',
      confirmText: '删除', confirmColor: '#ff3c32',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '处理中', mask: true });
        try {
          // 先把组内全部对象移到默认分组
          const p = { pageNum: 1, pageSize: 500, catalogId: this.data.pid };
          const all = this.data.kind === 'stream' ? await svc.listSpaces(p, { silent: true }) : await svc.listSellersPlain(p, { silent: true });
          (all.data || []).forEach((s) => { this.raws[s.id] = s; });
          const moved = await batch((all.data || []).map((s) => s.id), (id) => this.putItem(id, [DEFAULT_CATALOG]));
          if (moved.fail) { wx.hideLoading(); toast(`有${moved.fail}个${this.data.noun}未能移出，请重试`); return; }
          await svc.deleteCatalog(this.data.pid);
          wx.hideLoading();
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { wx.hideLoading(); }
      },
    });
  },
  onCheck(e) {
    const id = e.detail.id;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  cancelRemove() { this.setData({ removeMode: false, checked: {}, checkedCount: 0 }); },
  async confirmRemove() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast(`请选择需要移除的${this.data.noun}`); return; }
    wx.showLoading({ title: '处理中', mask: true });
    const res = await batch(ids, (id) => this.putItem(id, [DEFAULT_CATALOG]));
    wx.hideLoading();
    batchToast('移除', res);
    this.cancelRemove();
    this.reload();
  },
});
