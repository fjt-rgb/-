/**
 * 新增商家（原 subpages/stream/pos-add）：带 parentId 时新建并挂到该上下游，否则只新建商家
 * 重构：必填项（名称、简介、logo）加星号；标签写入 metadata.tags（原写一处读另一处而丢失）；
 * 成功提示「添加成功」并回传 saved；缺项切到对应 Tab；提交 loading 防重复。
 */
const svc = require('../../../services/stream');
const { pickStaffs, isAdmin } = require('../utils');
const { getSellerId } = require('../../../utils/seller');
const { toast } = require('../../../utils/util');
const { openPage } = require('../../../utils/nav');

const TAG_CODE = 'MERCHANT_TAG';

Page({
  data: {
    navTitle: '添加商家', navH: 0, denied: false,
    parentId: '', parentName: '', tab: 0, tabs: ['商家', '设置'], saving: false, sellerId: '',
    groups: [{ id: 'default', name: '默认分组' }], groupIdx: 0,
    form: { name: '', description: '', logo: [], staffs: [], tags: [] },
  },
  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  async onLoad(q) {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.setData({ parentId: q.parentId || '', sellerId: await getSellerId() });
    if (q.parentId) svc.getSpace(q.parentId, { silent: true }).then((r) => this.setData({ parentName: (r.data || {}).name || '' })).catch(() => {});
    svc.listCatalogs('MERCHANT_GROUP', { silent: true })
      .then((r) => this.setData({ groups: [{ id: 'default', name: '默认分组' }].concat(r.data || []) })).catch(() => {});
  },
  onCancel() { wx.navigateBack(); },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onLogo(e) { this.setData({ 'form.logo': e.detail.value }); },
  onGroup(e) { this.setData({ groupIdx: Number(e.detail.value) }); },
  async onAddStaff() {
    try { this.setData({ 'form.staffs': await pickStaffs(this.data.form.staffs.map((s) => s.id)) }); } catch (e) { /* 取消 */ }
  },
  onRemoveStaff(e) {
    const list = this.data.form.staffs.slice();
    list.splice(e.currentTarget.dataset.i, 1);
    this.setData({ 'form.staffs': list });
  },
  onTags() {
    openPage(`/compon/tag-picker/index?mode=flat&categoryCode=${TAG_CODE}&title=选择商家标签`, { selected: this.data.form.tags, searchParams: { categoryCode: TAG_CODE } })
      .then((p) => this.setData({ 'form.tags': ((p && p.list) || []).map((t) => ({ id: t.id, name: t.name, metadata: { code: TAG_CODE } })) }))
      .catch(() => {});
  },

  async onSubmit() {
    const { form, parentId, saving, groups, groupIdx, sellerId } = this.data;
    if (saving) return;
    if (!form.name.trim()) { toast('请输入商家名称'); this.setData({ tab: 0 }); return; }
    if (!form.description.trim()) { toast('请输入商家简介'); this.setData({ tab: 0 }); return; }
    if (!form.logo.length) { toast('请上传logo'); this.setData({ tab: 0 }); return; }
    const g = groups[groupIdx];
    const data = {
      type: 'DEFAULT', name: form.name.trim(), description: form.description.trim(), logo: form.logo[0],
      catalogs: [{ id: g.id, name: g.name }],
      wxStaffs: form.staffs.map((s) => ({ id: s.id, name: s.name })),
      metadata: { stage: 'INTERNDED_MERCHANTS', sellerId, isMe: 'yes', tags: JSON.stringify(form.tags) },
    };
    this.setData({ saving: true });
    try {
      if (parentId) await svc.addCompany(parentId, data);
      else await svc.createSeller(data);
      toast('添加成功', 'success');
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', { parentId });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
});
