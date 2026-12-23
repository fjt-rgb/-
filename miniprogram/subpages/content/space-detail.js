/**
 * 内容库详情（原 src/subpages/source/source-detailXin）：内容库 / 素材 / 设置 三个页签 + 内容库码
 * 重构：素材卡角标显示素材类型名；成员 (+) 预选并保留管理员交集、(−) 进门店成员勾选移除；只收 id；
 * B1：「内容库数据」折线在统计接口确定前隐藏
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { go, openPage } = require('../../utils/nav');

const TABS = [
  { title: '内容库', image: `${C.IMG}/%E5%86%85%E5%AE%B9%E5%BA%93_d_3.png`, selectedImage: `${C.IMG}/%E5%86%85%E5%AE%B9%E5%BA%93_3.png` },
  { title: '素材', image: `${C.IMG}/%E7%B4%A0%E6%9D%90_d.png`, selectedImage: `${C.IMG}/%E7%B4%A0%E6%9D%90.png` },
  { title: '设置', image: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedImage: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
];

Page({
  data: {
    denied: false,
    id: '', tabs: TABS, current: 0, loading: true, error: '', space: null, typeName: '', sellerId: '',
    contents: [], shown: [], groups: [], groupsLoading: true, groupId: '',
    employees: [], staffs: [], groupName: '', tagText: '',
    trends: [], trendState: 'loading', qrShow: false, qrPath: '', customTypes: [],
  },

  async onLoad(query) {
    this.setData({ id: query.id || '', qrPath: `subpages/connect/connect-detail/index?id=${query.id || ''}` });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    H.sellerId().then((sellerId) => this.setData({ sellerId }));
    svc.listCustomTypes('FILE_TYPETWO_MANAGE').then((t) => this.setData({ customTypes: t.map((x) => ({ id: x.id, title: x.title })) }, () => this.applyContents())).catch(() => {});
    this.loadGroups();
    this.loadTrends();
    this.load();
  },
  onShow() {
    if (this._dirty && !this.data.denied) { this._dirty = false; this.load(); }
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } Promise.all([this.load(), this.loadTrends()]).finally(() => wx.stopPullDownRefresh()); },

  async load() {
    this.setData({ error: '' });
    try {
      const { data } = await svc.getSpace(this.data.id);
      const md = data.metadata || {};
      this.raw = data;
      const g = (data.catalogs || [])[0];
      this.allContents = C.parseSpaceContents(md.contents);
      this.setData({
        loading: false, space: data, typeName: C.spaceTypeName(data),
        employees: C.safeParse(md.wxEmployees, []) || [], staffs: C.safeParse(md.wxStaffs, []) || [],
        groupName: g && g.id !== 'default' ? g.name : '',
        tagText: (data.tags || []).map((t) => t.name).join('、'),
      });
      this.applyContents();
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },
  async loadGroups() {
    const res = await svc.listCatalogs('CONTENT_GROUP_MANAGE').catch(() => null);
    this.setData({ groups: ((res && res.data) || []).map((g) => ({ id: g.id, name: g.name })), groupsLoading: false });
  },
  async loadTrends() {
    if (!this.data.id) return;
    if (!this.data.trends.length) this.setData({ trendState: 'loading' });
    const res = await svc.listFootprints('VINCI_SC_SPACE', 20, this.data.id).catch(() => null);
    if (!res) { this.setData({ trendState: this.data.trends.length ? 'ready' : 'error' }); return; }
    this.setData({ trends: res.data || [], trendState: 'ready' });
  },

  /** 素材页签：按分组过滤，并补类型名 */
  applyContents() {
    const all = this.allContents || [];
    const { groupId, customTypes } = this.data;
    const shown = all.filter((it) => !groupId || (it.catalogs || []).some((c) => c && c.id === groupId))
      .map((it) => ({ ...it, _type: C.typeNameOf(it, customTypes) }));
    this.setData({ contents: all, shown });
  },

  onTab(e) { this.setData({ current: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },
  onGroup(e) { this.setData({ groupId: e.detail.value }); this.applyContents(); },

  /** 写回内容库：metadata 里的数组必须再 stringify */
  async save(patch, tip = '操作成功') {
    const raw = this.raw;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await svc.updateSpace({ ...raw, ...patch, metadata: { ...raw.metadata, ...(patch.metadata || {}) } });
      wx.hideLoading();
      wx.showToast({ title: tip });
      await this.load();
    } catch (e) { wx.hideLoading(); }
  },

  /* —— 头部 —— */
  onQrcode() { this.setData({ qrShow: true }); },
  closeQr() { this.setData({ qrShow: false }); },
  onMore() {
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: ({ tapIndex }) => {
        if (tapIndex === 0) {
          openPage(`/subpages/content/space-form?id=${this.data.id}`, undefined, 'saved').then(() => this.load());
          return;
        }
        wx.showModal({
          title: '确认删除此内容库？', content: '删除后此内容库将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875', cancelText: '取消',
          success: async (r) => {
            if (!r.confirm) return;
            await svc.deleteSpace(this.data.id);
            wx.showToast({ title: '操作成功', mask: true });
            setTimeout(() => wx.navigateBack(), 1000);
          },
        });
      },
    });
  },

  /* —— 内容库页签 —— */
  toTrends() { if (this.data.id) go(`${H.ROUTES.trends}?targetType=VINCI_SC_SPACE&id=${encodeURIComponent(this.data.id)}`); },
  async onTags() {
    const tags = await H.pickTags('CONTENT_TAG', (this.raw && this.raw.tags) || [], '选择内容库标签');
    this.save({ tags: H.toTagPayload(tags) }, '标签修改成功');
  },

  /* —— 素材页签 —— */
  onOpenMaterial(e) { H.openMaterialDetail(e.detail.item); },
  async onAddMaterial() {
    const all = this.allContents || [];
    const picked = await H.openPicker('kind=material&mode=multi', { selected: all.map((c) => c.id), items: all });
    if (!picked) return;
    const items = (picked.items || []).map(({ _type, ...it }) => it);
    this.save({ metadata: { contents: JSON.stringify(items.map((it) => JSON.stringify(it))) } }, '保存成功');
  },

  /* —— 设置页签 —— */
  async onAddStaff() {
    const users = await H.selectContacts(this.data.employees.map((e) => e.id));
    if (!users) return;
    const ids = new Set(users.map((u) => u.id));
    this.save({ metadata: { wxEmployees: JSON.stringify(users), wxStaffs: JSON.stringify(this.data.staffs.filter((s) => ids.has(s.id))) } });
  },
  onRemoveStaff() { this._dirty = true; go(`/subpages/content/staff-list?id=${this.data.id}&remove=1`); },
  onStaffList() { this._dirty = true; go(`/subpages/content/staff-list?id=${this.data.id}`); },
  async onSpaceGroup() {
    const g0 = (this.raw.catalogs || [])[0];
    const picked = await H.openPicker('kind=group&catalogType=CONTENT_GROUP_MANAGE&mode=single', { selected: g0 ? [g0.id] : [] });
    const g = picked && picked.items && picked.items[0];
    if (g) this.save({ catalogs: [{ id: g.id, name: g.name }] }, '修改分组成功');
  },

  onShareAppMessage() {
    const s = this.data.space || {};
    return { title: s.title || '内容库', path: `/subpages/content/space-detail?id=${this.data.id}` };
  },
});
