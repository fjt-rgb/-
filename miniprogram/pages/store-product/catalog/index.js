/**
 * 门店商品分类设置（重构原生 takeaway/catalogs_ta）：?shopId=&catalogType=&typeName=
 * 重构：页内新建 / 改名 / 删除（原点行进入的编辑页已注释，死链）；标题「{类型名}分类设置」
 */
const svc = require('../../../services/product');
const { toast, confirm } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

Page({
  data: { allowed: true, state: 'loading', rows: [], modal: false, modalTitle: '', modalValue: '', saving: false },

  async onLoad(q) {
    this.q = q;
    const typeName = q.typeName ? decodeURIComponent(q.typeName) : '';
    wx.setNavigationBarTitle({ title: `${typeName}分类设置` });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.load();
  },
  onPullDownRefresh() { if (this.data.allowed) this.load(); else wx.stopPullDownRefresh(); },

  async load() {
    if (!this.data.rows.length) this.setData({ state: 'loading' });
    try {
      const res = await svc.catalogs.all({ type: this.q.catalogType, scopeId: this.q.shopId, sort: 'order,desc' }, { silent: true });
      const rows = (res.data || []).map((c) => ({ id: c.id, name: c.name, desc: c.description || '', icon: c.icon || '', raw: c }));
      this.setData({ rows, state: rows.length ? 'ready' : 'empty' });
    } catch (e) {
      this.setData({ state: this.data.rows.length ? 'ready' : 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onRow(e) {
    const row = this.data.rows[e.currentTarget.dataset.i];
    wx.showActionSheet({
      itemList: ['修改名称', '删除'],
      success: async ({ tapIndex }) => {
        if (tapIndex === 0) { this.editing = row; this.setData({ modal: true, modalTitle: '修改类目', modalValue: row.name }); return; }
        if (!(await confirm('删除后该类目下的商品将显示为未分类', `删除「${row.name}」？`))) return;
        try { await svc.catalogs.remove(row.id); toast('删除成功', 'success'); this.load(); } catch (err) { /* 已提示 */ }
      },
    });
  },
  onAdd() { this.editing = null; this.setData({ modal: true, modalTitle: '新建类目', modalValue: '' }); },
  onCancel() { this.setData({ modal: false }); },
  async onConfirm(e) {
    const name = e.detail.value;
    this.setData({ saving: true });
    try {
      if (this.editing) await svc.catalogs.update({ ...this.editing.raw, id: this.editing.id, name });
      else await svc.catalogs.create({ name, type: this.q.catalogType, scopeId: this.q.shopId, scopeType: 'VINCI_SC_SHOP', order: 0, icon: '' });
      toast('保存成功', 'success');
      this.setData({ modal: false });
      this.load();
    } catch (err) { /* 已提示 */ } finally { this.setData({ saving: false }); }
  },
});
