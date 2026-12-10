/**
 * 通用分组管理（合并 subpages/product/template-group-list-product、coupons/template-group-list、activitys/template-group-list）
 * ?kind=product|coupon|activity            一级：分组列表 + 添加分组
 * ?kind=&pid=&name=                         二级：组内对象（10 条一页）+ 添加对象 · 更多管理（编辑 / 移除 / 删除分组）
 * 重构：触底加载组内下一页；删除分组前把组内对象移回默认分组；一级给空状态；「移除」在组内无对象时灰且不可点
 */
const pagedList = require('../../../../behaviors/paged-list');
const product = require('../../../../services/product');
const { getKind, DEFAULT_GROUP } = require('../kinds');
const { go } = require('../../../../utils/nav');
const { toast, confirm } = require('../../../../utils/util');
const { getStaffPosition } = require('../../../../utils/seller');

Page({
  behaviors: [pagedList],
  data: {
    allowed: true,
    kind: 'product',
    noun: '商品',
    icon: '',
    pid: '',
    // 一级
    groups: [],
    gState: 'loading',
    // 二级
    removing: false,
    checked: {},
    checkedCount: 0,
    // 弹窗
    modal: false,
    modalTitle: '',
    modalValue: '',
    saving: false,
  },

  async onLoad(q) {
    this.pageSize = 10;
    this.k = getKind(q.kind);
    const pid = q.pid || '';
    const name = q.name ? decodeURIComponent(q.name) : '';
    this.setData({ kind: q.kind || 'product', noun: this.k.noun, icon: this.k.icon, pid });
    wx.setNavigationBarTitle({ title: pid ? (name || this.k.title) : this.k.title });
    const pos = await getStaffPosition().catch(() => '');
    if (!this.k.roles.includes(pos)) { this.setData({ allowed: false }); return; }
    this.catalog = pid ? { id: pid, name } : null;
    this.ready = true;
    if (pid) { this.loadCatalog(); this.reload(); } else this.loadGroups();
  },
  onShow() {
    if (!this.ready || !this.hidden) return;
    this.hidden = false;
    if (this.data.pid) { if (this.dirty) { this.dirty = false; this.reload(); } } else this.loadGroups();
  },
  onHide() { this.hidden = true; },
  onPullDownRefresh() {
    if (!this.ready) { wx.stopPullDownRefresh(); return; }
    if (this.data.pid) this.reload(); else this.loadGroups();
  },
  onReachBottom() { if (this.data.pid) this.loadMore(); },

  /* ---------- 一级 ---------- */
  async loadGroups() {
    if (!this.data.groups.length) this.setData({ gState: 'loading' });
    try {
      const res = await product.catalogs.all({ type: this.k.catalogType }, { silent: true });
      const groups = (res.data || []).map((c) => ({ id: c.id, name: c.name, raw: c }));
      this.setData({ groups, gState: groups.length ? 'ready' : 'empty' });
    } catch (e) {
      this.setData({ gState: this.data.groups.length ? 'ready' : 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onGroup(e) {
    const g = this.data.groups[e.currentTarget.dataset.i];
    go(`/pages/subpackage/group/group-list/index?kind=${this.data.kind}&pid=${g.id}&name=${encodeURIComponent(g.name)}`);
  },
  onAddGroup() { this.editing = null; this.setData({ modal: true, modalTitle: '添加分组', modalValue: '' }); },

  /* ---------- 二级 ---------- */
  async loadCatalog() {
    try {
      const res = await product.catalogs.get(this.data.pid, { silent: true });
      if (res.data) {
        this.catalog = res.data;
        wx.setNavigationBarTitle({ title: res.data.name || this.k.title });
      }
    } catch (e) { /* 用路由里的名字 */ }
  },
  async fetchPage({ pageNum, pageSize }) {
    if (pageNum === 1 && this.k.prepare) await this.k.prepare();
    const res = await this.k.list({ pageNum, pageSize, catalogId: this.data.pid }, { silent: true });
    const rows = res.data || [];
    if (pageNum === 1 || !this.raws) this.raws = {};
    rows.forEach((r) => { this.raws[r.id] = r; });
    return { data: rows.map(this.k.card), total: res.total || 0 };
  },
  onCard(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.removing) { this.toggle(id); return; }
    go(this.k.detail(id));
  },
  onAddItem() {
    wx.navigateTo({
      url: `/pages/subpackage/group/pick-list/index?kind=${this.data.kind}&catalogId=${this.data.pid}`,
      events: { add: () => { this.dirty = true; }, remove: () => { this.dirty = true; } },
      success: (res) => res.eventChannel.emit('init', { catalog: { id: this.catalog.id, name: this.catalog.name } }),
    });
  },
  onMore() {
    const { noun, list } = this.data;
    const items = ['编辑当前分组', `移除${noun}`, '删除该分组'];
    wx.showActionSheet({
      itemList: items,
      success: ({ tapIndex }) => {
        if (tapIndex === 0) { this.editing = this.catalog; this.setData({ modal: true, modalTitle: '编辑分组', modalValue: this.catalog.name || '' }); }
        if (tapIndex === 1) {
          if (!list.length) { toast(`组内暂无${noun}`); return; }
          this.setData({ removing: true, checked: {}, checkedCount: 0 });
        }
        if (tapIndex === 2) this.removeGroup();
      },
    });
  },
  toggle(id) {
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onCancelRemove() { this.setData({ removing: false, checked: {}, checkedCount: 0 }); },
  async onRemove() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast(`请选择需要移除的${this.data.noun}`); return; }
    if (!(await confirm(`移除后${this.data.noun}将回到默认分组`, `移除${ids.length}个${this.data.noun}？`))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const items = ids.map((id) => (this.raws || {})[id]).filter(Boolean);
    const res = await Promise.allSettled(items.map((it) => this.k.move(it, DEFAULT_GROUP)));
    wx.hideLoading();
    const fail = res.filter((r) => r.status === 'rejected').length;
    toast(fail ? `移除成功${items.length - fail}个，失败${fail}个` : '移除成功', fail ? 'none' : 'success');
    this.onCancelRemove();
    this.reload();
  },
  /** 删除分组：先把组内对象全部移回默认分组，再删分组 */
  async removeGroup() {
    const { noun, total } = this.data;
    const tip = total ? `组内${total}个${noun}将移回默认分组` : '请确认是否要删除该分组';
    const ok = await new Promise((resolve) => wx.showModal({
      title: '提示', content: tip, confirmText: '确认删除', confirmColor: '#ff4d4f', success: (r) => resolve(!!r.confirm),
    }));
    if (!ok) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      const all = [];
      for (let p = 1; p < 100; p += 1) {
        const res = await this.k.list({ pageNum: p, pageSize: 100, catalogId: this.data.pid }, { silent: true });
        const rows = res.data || [];
        all.push(...rows);
        if (all.length >= (res.total || 0) || rows.length < 100) break;
      }
      const moved = await Promise.allSettled(all.map((it) => this.k.move(it, DEFAULT_GROUP)));
      const fail = moved.filter((r) => r.status === 'rejected').length;
      if (fail) {
        wx.hideLoading();
        wx.showModal({ title: '提示', content: `有${fail}个${noun}未能移回默认分组，分组未删除，请稍后重试`, showCancel: false });
        this.reload();
        return;
      }
      await product.catalogs.remove(this.data.pid);
      wx.hideLoading();
      toast('操作成功', 'success');
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.hideLoading();
    }
  },

  /* ---------- 新建 / 改名 ---------- */
  onModalCancel() { this.setData({ modal: false }); },
  async onModalConfirm(e) {
    const name = e.detail.value;
    this.setData({ saving: true });
    try {
      if (this.editing) {
        const data = { ...(this.editing.raw || this.editing), id: this.editing.id, name };
        await product.catalogs.update(data);
        this.catalog = { ...this.catalog, name };
        wx.setNavigationBarTitle({ title: name });
        toast('编辑成功', 'success');
      } else {
        await product.catalogs.create({ name, order: '', icon: '', type: this.k.catalogType });
        toast('创建成功', 'success');
        this.loadGroups();
      }
      this.setData({ modal: false });
    } catch (err) { /* 请求层已提示 */ } finally {
      this.setData({ saving: false });
    }
  },
  noop() {},
});
