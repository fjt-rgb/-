/**
 * 内容库表单（原 src/subpages/content/content-create）
 * 内容库页签：标题 * + 图标、简介、封面、分组；设置页签：成员宫格 + 门店成员、内容库标签
 * 重构：(+) 预选并保留管理员交集，(−) 进门店成员勾选移除；类型从选类型页 query 传入；保存后回传 saved
 * 写回时 wxEmployees / wxStaffs 必须 JSON.stringify
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { emitBack, openPage } = require('../../utils/nav');
const { getStaffInfo } = require('../../utils/seller');
const { toast } = require('../../utils/util');

Page({
  data: {
    navTitle: '创建内容库', navH: 0, denied: false,
    id: '', loading: true, error: '', submitting: false, tab: 0, tabs: ['内容库', '设置'],
    title: '', description: '', cover: [], logo: C.DEFAULT_LOGO, groupId: '', groupName: '', tags: [],
    employees: [], staffs: [], sellerId: '', iconShow: false,
  },

  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  async onLoad(query) {
    const id = query.id || '';
    this.typeCode = query.typeId || '';
    this.typeTitle = query.typeTitle ? decodeURIComponent(query.typeTitle) : '';
    this.raw = null;
    this.setData({ navTitle: id ? '编辑内容库' : '创建内容库' });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.setData({ id, sellerId: await H.sellerId() });
    if (id) this.load(); else this.setData({ loading: false });
  },

  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.getSpace(this.data.id);
      const md = data.metadata || {};
      this.raw = data;
      const g = (data.catalogs || [])[0];
      this.setData({
        loading: false, title: data.title || '', description: data.description || '', cover: md.cover ? [md.cover] : [],
        logo: md.logo || C.DEFAULT_LOGO, groupId: g && g.id !== 'default' ? g.id : '', groupName: g && g.id !== 'default' ? g.name : '',
        tags: data.tags || [], employees: C.safeParse(md.wxEmployees, []) || [], staffs: C.safeParse(md.wxStaffs, []) || [],
      });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  onCover(e) { this.setData({ cover: e.detail.value }); },
  openIcon() { this.setData({ iconShow: true }); },
  closeIcon() { this.setData({ iconShow: false }); },
  onIcon(e) { this.setData({ logo: e.detail.value, iconShow: false }); },

  async onGroup() {
    const picked = await H.openPicker('kind=group&catalogType=CONTENT_GROUP_MANAGE&mode=single', { selected: this.data.groupId ? [this.data.groupId] : [] });
    const g = picked && picked.items && picked.items[0];
    if (g) this.setData({ groupId: g.id, groupName: g.name });
  },
  async onTags() {
    const tags = await H.pickTags('CONTENT_TAG', this.data.tags, '选择内容库标签');
    this.setData({ tags });
  },

  /** (+)：预选已有成员；管理员保留与新名单的交集 */
  async onAddStaff() {
    const users = await H.selectContacts(this.data.employees.map((e) => e.id));
    if (!users) return;
    const ids = new Set(users.map((u) => u.id));
    this.setData({ employees: users, staffs: this.data.staffs.filter((s) => ids.has(s.id)) });
  },
  onRemoveStaff() { this.openStaff(true); },
  onStaffList() { this.openStaff(false); },
  async openStaff(remove) {
    const picked = await openPage(`/subpages/content/staff-list?local=1${remove ? '&remove=1' : ''}`, { wxEmployees: this.data.employees, wxStaffs: this.data.staffs });
    if (picked) this.setData({ employees: picked.wxEmployees || [], staffs: picked.wxStaffs || [] });
  },

  async onSubmit() {
    if (this.data.submitting) return;
    const { id, title, description, cover, logo, groupId, groupName, tags, employees, staffs } = this.data;
    if (!title.trim()) { toast('请输入内容库标题'); return; }
    this.setData({ submitting: true });
    try {
      const raw = this.raw || {};
      const md = raw.metadata || {};
      const typeJson = md.type || JSON.stringify({ id: this.typeCode, title: this.typeTitle, type: this.typeCode });
      const payload = {
        ...raw, title, description,
        type: raw.type || this.typeCode,
        catalogs: [{ id: groupId || 'default', name: groupName || '未分类' }],
        tags: H.toTagPayload(tags),
        metadata: {
          ...md, logo, type: typeJson, viewNumber: md.viewNumber || 1, cover: cover.join(''),
          wxEmployees: JSON.stringify(employees || []), wxStaffs: JSON.stringify(staffs || []),
        },
      };
      if (!id) payload.creator = await getStaffInfo().catch(() => undefined);
      const res = id ? await svc.updateSpace({ ...payload, id }) : await svc.createSpace(payload);
      wx.showToast({ title: id ? '保存成功' : '创建成功' });
      setTimeout(() => emitBack(this, (res && res.data) || payload, 'saved'), 800);
    } catch (e) {
      this.setData({ submitting: false });
    }
  },
  onCancel() { wx.navigateBack(); },
});
