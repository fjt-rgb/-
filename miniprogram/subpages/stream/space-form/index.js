/**
 * 上下游 / 联盟共用表单（合并原 subpages/stream/stream-add 与 subpages/union/union-add）
 * kind=stream：新建 / 编辑上下游（type、id、parentId、from=index）；kind=union：添加联盟（type、typeName）
 * 重构：标准导航栏；管理员「选择」入口带已选、可单个移除；缺项切到对应 Tab；loading + 成功提示；
 * 编辑页解散带确认；联盟写 creatorId（D10）；保存后 eventChannel 回传 saved{type}；删除无用的分组请求。
 */
const svc = require('../../../services/stream');
const connectSvc = require('../../../services/connect');
const { pickStaffs, isAdmin } = require('../utils');
const { getSellerId, getStaffInfo } = require('../../../utils/seller');
const { toast } = require('../../../utils/util');
const { openPage } = require('../../../utils/nav');

Page({
  data: {
    navTitle: '添加上下游', navH: 0, denied: false,
    kind: 'stream', id: '', type: '', typeName: '', parentId: '', parentName: '', from: '',
    tab: 0, tabs: [], saving: false, state: 'ready', sellerId: '',
    form: { name: '', brief: '', expectNum: '', cover: [], catalog: null, staffs: [], tags: [] },
  },

  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  async onLoad(q) {
    const kind = q.kind === 'union' ? 'union' : 'stream';
    const typeName = decodeURIComponent(q.typeName || '');
    // 上下游只许企业管理员；联盟（kind=union，互联 Tab 入口）不属上下游模块，不在此门控
    if (kind === 'stream' && !(await isAdmin())) { this.setData({ denied: true, navTitle: q.id ? '编辑上下游' : '添加上下游' }); return; }
    this.setData({
      kind, id: q.id || '', type: q.type || '', typeName, parentId: q.parentId || '', from: q.from || '',
      tabs: kind === 'union' ? ['联盟', '设置'] : ['基本信息', '设置'],
      sellerId: await getSellerId(),
    });
    this.setData({ navTitle: kind === 'union' ? `添加${typeName || '联盟'}` : (q.id ? '编辑上下游' : '添加上下游') });
    if (q.parentId) svc.getSpace(q.parentId, { silent: true }).then((r) => this.setData({ parentName: (r.data || {}).name || '' })).catch(() => {});
    if (q.id) this.loadSpace(q.id);
  },

  async loadSpace(id) {
    this.setData({ state: 'loading' });
    try {
      const res = await svc.getSpace(id);
      const s = res.data || {};
      this.raw = s;
      const md = s.metadata || {};
      this.setData({
        state: 'ready', type: s.type || this.data.type, parentId: s.parentId || this.data.parentId,
        form: {
          name: s.name || '', brief: s.brief || '', expectNum: s.expectNum != null ? String(s.expectNum) : '',
          cover: md.cover ? String(md.cover).split(',').filter(Boolean) : [],
          catalog: (s.catalogs || []).find((c) => c.id && c.id !== 'default') || null,
          staffs: (s.members || []).map((m) => ({ id: m.id, name: m.name || m.id })),
          tags: s.tags || [],
        },
      });
    } catch (e) { this.setData({ state: 'error' }); }
  },

  onCancel() { wx.navigateBack(); },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value }); },

  onGroup() {
    const sel = this.data.form.catalog;
    openPage('/subpages/stream/picker/index?kind=streamGroup&mode=single', { selected: sel ? [sel] : [] })
      .then((p) => this.setData({ 'form.catalog': (p && p.items && p.items[0]) || null })).catch(() => {});
  },

  async onAddStaff() {
    try {
      const picked = await pickStaffs(this.data.form.staffs.map((s) => s.id));
      this.setData({ 'form.staffs': picked });
    } catch (e) { /* 取消选择 */ }
  },
  onRemoveStaff(e) {
    const list = this.data.form.staffs.slice();
    list.splice(e.currentTarget.dataset.i, 1);
    this.setData({ 'form.staffs': list });
  },

  onTags() {
    const code = this.data.kind === 'union' ? 'MERCHANT_TAG' : 'STREAM_TAG';
    const title = this.data.kind === 'union' ? '选择联盟标签' : '选择上下游标签';
    openPage(`/compon/tag-picker/index?mode=flat&categoryCode=${code}&title=${encodeURIComponent(title)}`, { selected: this.data.form.tags, searchParams: { categoryCode: code } })
      .then((p) => this.setData({ 'form.tags': ((p && p.list) || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code } })) })).catch(() => {});
  },

  /** 校验：缺项切到对应 Tab */
  validate() {
    const { form, kind } = this.data;
    const fail = (msg, tab) => { toast(msg); this.setData({ tab }); return false; };
    if (kind === 'union') {
      if (!form.name.trim()) return fail('请输入联盟名称', 0);
      if (!form.brief.trim()) return fail('请输入联盟简介', 0); // 原 union-add 文案
      if (!form.cover.length) return fail('请上传封面', 0);
      if (!form.staffs.length) return fail('请选择管理员', 1);
      return true;
    }
    if (!form.name.trim()) return fail('请输入上下游名称', 0);
    if (!/^[1-9]\d*$/.test(String(form.expectNum).trim())) return fail('请输入正确的期望人数', 0);
    if (!form.brief.trim()) return fail('请输入上下游简介', 0);
    if (!form.cover.length) return fail('请上传上下游封面', 0);
    if (!form.staffs.length) return fail('请选择管理员', 1);
    return true;
  },

  async onSubmit() {
    if (this.data.saving || !this.validate()) return;
    this.setData({ saving: true });
    try {
      if (this.data.kind === 'union') await this.saveUnion();
      else await this.saveStream();
      toast(this.data.kind === 'union' ? '创建联盟成功' : '保存成功', 'success');
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', { type: this.data.type, id: this.data.id });
      setTimeout(() => {
        if (this.data.kind === 'stream' && !this.data.id && this.data.from === 'index') wx.redirectTo({ url: '/subpages/stream/stream-list/index' });
        else wx.navigateBack();
      }, 800);
    } catch (e) {
      this.setData({ saving: false });
    }
  },

  async saveUnion() {
    const { form, type, typeName, sellerId } = this.data;
    const staff = (await getStaffInfo().catch(() => null)) || {};
    const members = form.staffs.map((s) => ({ id: s.id, name: s.name }));
    await connectSvc.createSpace({
      type, name: form.name.trim(), description: form.brief.trim(), brief: form.brief.trim(),
      tags: form.tags, members, wxStaffs: members,
      creatorId: staff.name || staff.nickName || '', // D10：「我发起的」按此过滤
      metadata: {
        typeName, stage: 'INTERNDED_MERCHANTS', sellerId, isUnion: 'yes', logo: form.cover[0],
        staffItem: JSON.stringify(staff), createdTime: JSON.stringify(Date.now()),
      },
    });
  },

  async saveStream() {
    const { form, type, id, parentId } = this.data;
    const base = id ? { ...this.raw } : { type };
    const data = {
      ...base,
      name: form.name.trim(), brief: form.brief.trim(), expectNum: Number(form.expectNum),
      catalogs: form.catalog ? [{ id: form.catalog.id, name: form.catalog.name, type: form.catalog.type }] : [],
      tags: form.tags,
      members: form.staffs.map((s) => ({ id: s.id, name: s.name })),
      metadata: { ...(base.metadata || {}), cover: form.cover.join(',') },
    };
    if (parentId) data.parentId = parentId;
    if (id) await svc.updateSpace({ ...data, id });
    else await svc.createSpace(data);
  },

  /** 编辑页解散：与详情相同的确认 */
  onDissolve() {
    wx.showModal({
      title: '确认解散此上下游？', content: '解散后相应上下游将会永久失效', confirmText: '确认解散', confirmColor: '#ff3c32',
      success: async (r) => {
        if (!r.confirm) return;
        try {
          await svc.deleteSpace(this.data.id);
          toast('操作成功', 'success');
          const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
          if (ch && ch.emit) ch.emit('saved', { removed: true, id: this.data.id });
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },
  onRetry() { this.loadSpace(this.data.id); },
});
