/**
 * 门店成员（原 src/subpages/content/content-staff-list）
 * ?id= 直接读写内容库；?local=1 表单内编辑（init 收 {wxEmployees, wxStaffs}，「完成」回传 picked）；&remove=1 直接进入勾选移除
 * 重构：「确认移除」读 metadata.wxStaffs，成员与管理员一并移除；新增成员预选并保留管理员交集
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { onInit, emitBack } = require('../../utils/nav');
const { toast } = require('../../utils/util');

Page({
  data: {
    denied: false,
    id: '', local: false, loading: true, error: '', sellerId: '', avatar: C.DEFAULT_AVATAR,
    employees: [], adminMap: {}, removing: false, checked: {}, saving: false,
  },

  async onLoad(query) {
    const local = query.local === '1';
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.setData({ id: query.id || '', local, removing: query.remove === '1', sellerId: await H.sellerId() });
    if (local) {
      this.staffs = [];
      onInit(this, (init) => {
        this.staffs = (init && init.wxStaffs) || [];
        this.apply((init && init.wxEmployees) || [], this.staffs);
        this.setData({ loading: false });
      });
    } else {
      this.load();
    }
  },

  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.getSpace(this.data.id);
      this.raw = data;
      const md = data.metadata || {};
      this.staffs = C.safeParse(md.wxStaffs, []) || [];
      this.apply(C.safeParse(md.wxEmployees, []) || [], this.staffs);
      this.setData({ loading: false });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  apply(employees, staffs) {
    this.staffs = staffs;
    const adminMap = {};
    staffs.forEach((s) => { adminMap[s.id] = true; });
    this.setData({ employees, adminMap });
  },

  /** 写回：内容库模式调接口，表单模式只改本页 */
  async commit(employees, staffs) {
    if (this.data.local) { this.apply(employees, staffs); return true; }
    this.setData({ saving: true });
    try {
      const raw = this.raw;
      const res = await svc.updateSpace({ ...raw, metadata: { ...raw.metadata, wxEmployees: JSON.stringify(employees), wxStaffs: JSON.stringify(staffs) } });
      this.raw = (res && res.data) || { ...raw, metadata: { ...raw.metadata, wxEmployees: JSON.stringify(employees), wxStaffs: JSON.stringify(staffs) } };
      this.apply(employees, staffs);
      wx.showToast({ title: '操作成功' });
      return true;
    } catch (e) { return false; } finally { this.setData({ saving: false }); }
  },

  onAdmin(e) {
    const { id } = e.currentTarget.dataset;
    const emp = this.data.employees.find((x) => x.id === id);
    const staffs = this.data.adminMap[id] ? this.staffs.filter((s) => s.id !== id) : this.staffs.concat(emp);
    this.commit(this.data.employees, staffs);
  },

  async onAdd() {
    const users = await H.selectContacts(this.data.employees.map((x) => x.id));
    if (!users) return;
    const ids = new Set(users.map((u) => u.id));
    this.commit(users, this.staffs.filter((s) => ids.has(s.id)));
  },
  onStartRemove() { this.setData({ removing: true, checked: {} }); },
  onCancelRemove() { this.setData({ removing: false, checked: {} }); },
  onItem(e) {
    if (!this.data.removing) return;
    const { id } = e.currentTarget.dataset;
    this.setData({ [`checked.${id}`]: !this.data.checked[id] });
  },
  async onConfirmRemove() {
    const sel = this.data.checked;
    if (!Object.keys(sel).some((k) => sel[k])) { toast('请选择要移除的成员'); return; }
    const ok = await this.commit(this.data.employees.filter((x) => !sel[x.id]), this.staffs.filter((s) => !sel[s.id]));
    if (ok) this.setData({ removing: false, checked: {} });
  },

  onDone() { emitBack(this, { wxEmployees: this.data.employees, wxStaffs: this.staffs }); },
});
