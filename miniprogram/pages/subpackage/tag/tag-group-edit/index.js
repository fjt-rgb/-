/**
 * 新建 / 编辑标签组（原 tag-group-edit?type=&catalogId=）
 * 重构：G4 nav-header 青色头 + 门店式分组白卡（原生导航栏改自定义，返回键同样拦截未保存修改）、「完成」放底部；全部请求完成后才提示成功，任一失败提示并留页（新建时已建的组转为编辑态）；
 * 删组先等组内标签全部删完再删组（D14）；有未保存修改时返回前确认「放弃修改？」。
 */
const tag = require('../../../../services/tag');
const { guardAdmin } = require('../../../../services/ent');
const { typeName } = require('../tag-types');
const { message } = require('../../../../utils/request');
const { toast } = require('../../../../utils/util');

let uid = 0;
const row = (t = {}) => ({ key: `r${(uid += 1)}`, id: t.id || '', name: t.name || '', focus: false });

Page({
  data: { title: '新建标签组', type: '', catalogId: '', name: '', rows: [], state: 'ready', saving: false, deleting: false },
  async onLoad(q) {
    if (!(await guardAdmin())) return;
    const catalogId = q.catalogId && q.catalogId !== 'undefined' ? q.catalogId : '';
    this.setData({ type: q.type || '', catalogId, rows: catalogId ? [] : [row()] });
    this.setTitle();
    if (catalogId) this.load();
  },
  onUnload() { this.guard(false); },
  setTitle() {
    const t = typeName(this.data.type);
    this.setData({ title: `${this.data.catalogId ? '编辑' : '新建'}${t ? t.replace('标签', '') : ''}标签组` });
  },
  /** 读服务端当前状态作为比对基线 */
  async load() {
    this.setData({ state: 'loading' });
    try {
      const [c, t] = await Promise.all([
        tag.getCatalog(this.data.catalogId),
        tag.groupTags({ type: this.data.type, catalogId: this.data.catalogId }),
      ]);
      this.catalog = c.data || {};
      const saved = (t.data || []).map((item) => ({ id: item.id, name: item.name }));
      const draft = this.pendingForm;
      const rows = draft ? draft.rows.map((item) => {
        const match = saved.find((entry) => item.id ? entry.id === item.id : entry.name === item.name);
        return match ? { ...item, id: match.id } : item;
      }) : saved.map(row);
      if (draft) {
        const previous = new Set((this.origin || []).map((item) => item.id));
        saved.forEach((item) => {
          if (!previous.has(item.id) && !rows.some((entry) => entry.id === item.id)) rows.push(row(item));
        });
      }
      this.origin = saved;
      this.pendingForm = null;
      this.setData({ state: 'ready', name: draft ? draft.name : this.catalog.name || '', rows });
      this.guard(!!draft);
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },
  /** 未保存修改时拦截返回 */
  guard(dirty) {
    if (dirty === this.dirty) return;
    this.dirty = dirty;
    if (dirty && wx.enableAlertBeforeUnload) wx.enableAlertBeforeUnload({ message: '放弃修改？' });
    if (!dirty && wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
  },
  /** 自定义导航返回键：有未保存修改先确认（系统返回手势仍由 enableAlertBeforeUnload 拦截） */
  onBack() {
    const back = () => { if (getCurrentPages().length > 1) wx.navigateBack(); else wx.reLaunch({ url: '/pages/page-tabBar/index' }); };
    if (!this.dirty) { back(); return; }
    wx.showModal({ title: '放弃修改？', confirmText: '放弃', cancelText: '取消', success: (r) => { if (r.confirm) { this.guard(false); back(); } } });
  },
  onName(e) { this.setData({ name: e.detail.value }); this.guard(true); },
  onRow(e) { this.setData({ [`rows[${e.currentTarget.dataset.i}].name`]: e.detail.value }); this.guard(true); },
  onAddRow() {
    const r = row(); r.focus = true;
    this.setData({ rows: this.data.rows.concat(r) });
    this.guard(true);
  },
  onDelRow(e) {
    const i = Number(e.currentTarget.dataset.i);
    this.setData({ rows: this.data.rows.filter((_, k) => k !== i) });
    this.guard(true);
  },
  validate() {
    const name = this.data.name.trim();
    if (this.data.rows.some((r) => r.id && !r.name.trim())) { toast('标签内容不能为空，删除请点左侧按钮'); return null; }
    const rows = this.data.rows.map((r) => ({ ...r, name: r.name.trim() })).filter((r) => r.name);
    if (!name) { toast('请输入标签组名称'); return null; }
    if (!rows.length) { toast('至少需要一个标签'); return null; }
    const names = rows.map((r) => r.name);
    const dup = names.find((n, i) => names.indexOf(n) !== i);
    if (dup) { toast(`标签「${dup}」重复`); return null; }
    return { name, rows };
  },
  async onSubmit() {
    if (this.data.saving || this.pendingForm) return;
    const form = this.validate();
    if (!form) return;
    this.setData({ saving: true });
    wx.showLoading({ title: '处理中，请稍后', mask: true });
    try {
      const failed = this.data.catalogId ? await this.saveEdit(form) : await this.saveNew(form);
      wx.hideLoading();
      if (failed.length) {
        this.pendingForm = form;
        wx.showModal({ title: '部分标签未保存', content: message(failed[0].e) || '请稍后重试', showCancel: false, confirmText: '知道了' });
        await this.load();
        return;
      }
      this.guard(false);
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.emitSaved();
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.hideLoading();
      wx.showModal({ title: '保存失败', content: message(e), showCancel: false, confirmText: '知道了' });
    } finally {
      this.setData({ saving: false });
    }
  },
  /** 新建：先建组，再并行建标签；返回失败项 */
  async saveNew({ name, rows }) {
    const { type } = this.data;
    const res = await tag.addCatalog({ name, type }, { silent: true });
    const catalog = res.data;
    // 组已建好：之后失败也按编辑态留页
    this.setData({ catalogId: catalog.id });
    this.setTitle();
    this.emitSaved();
    const results = await tag.settle(rows.map((r) => tag.addTag({ name: r.name, type, catalog, sellerId: catalog.sellerId }, { silent: true })));
    return results.filter((r) => !r.ok);
  },
  /** 编辑：改组名 → 删去掉的 → 改名 / 新增；返回失败项 */
  async saveEdit({ name, rows }) {
    const { type, catalogId } = this.data;
    const catalog = { id: catalogId, name };
    if (name !== this.catalog.name) await tag.renameCatalog(catalog, { silent: true });
    const keep = new Set(rows.filter((r) => r.id).map((r) => r.id));
    const removed = this.origin.filter((o) => !keep.has(o.id));
    const sellerId = this.catalog.sellerId;
    const tasks = [
      ...removed.map((o) => tag.deleteTag(o.id, { silent: true })),
      ...rows.filter((r) => r.id && (this.origin.find((o) => o.id === r.id) || {}).name !== r.name)
        .map((r) => tag.updateTag({ id: r.id, name: r.name, type, catalog, sellerId }, { silent: true })),
      ...rows.filter((r) => !r.id).map((r) => tag.addTag({ name: r.name, type, catalog, sellerId }, { silent: true })),
    ];
    const results = await tag.settle(tasks);
    return results.filter((r) => !r.ok);
  },
  emitSaved() {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('saved');
  },
  onDelete() {
    wx.showModal({
      title: '确认要删除该标签组？',
      content: '删除标签组后，会删除组内的全部标签，请谨慎操作',
      confirmText: '确认删除', cancelText: '取消', confirmColor: '#ff4d4f',
      success: (r) => { if (r.confirm) this.doDelete(); },
    });
  },
  /** D14：逐个删组内标签，全部成功后再删组 */
  async doDelete() {
    this.setData({ deleting: true });
    wx.showLoading({ title: '删除中', mask: true });
    try {
      const list = (await tag.groupTags({ type: this.data.type, catalogId: this.data.catalogId }, { silent: true })).data || [];
      const failed = (await tag.settle(list.map((t) => tag.deleteTag(t.id, { silent: true })))).filter((x) => !x.ok);
      if (failed.length) throw failed[0].e;
      await tag.deleteCatalog(this.data.catalogId, { silent: true });
      wx.hideLoading();
      this.guard(false);
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.emitSaved();
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      wx.hideLoading();
      wx.showModal({ title: '删除失败', content: message(e), showCancel: false, confirmText: '知道了' });
      this.load();
    } finally {
      this.setData({ deleting: false });
    }
  },
});
