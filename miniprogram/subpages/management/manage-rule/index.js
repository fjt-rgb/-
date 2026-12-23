/**
 * 设置管理架构（原 subpages/management/manage-rule，A22）
 * 只读浏览企业微信同步的部门：一级 pid=1，同页下钻（面包屑回上级），下钻后列出本部门成员（分页）。
 * 部门 name 字段是企微部门 id（同 star-maps structure-list），显示用 ww-open-data departmentName。
 * 界面同老版：通栏白行 + 计划分组图标 + 底部「添加成员 / 添加子部门 / 更多管理」；
 * 原三个按钮无事件，现点按说明需到企业微信管理后台操作（架构由企微同步）；下拉刷新每次都停止。
 */
const ent = require('../../../services/ent');
const staffSvc = require('../../../services/staff');
const { getSellerId } = require('../../../utils/seller');
const { isQy, openDataOk } = require('../../../utils/env');

const STAFF_PAGE = 20;
const DEPT_ICON = 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png';

Page({
  data: {
    corpid: '', crumbs: [], depts: [], state: 'loading',
    qy: isQy(), openName: openDataOk(), staffNames: {}, staffAvatars: {},
    deptIcon: DEPT_ICON, footBtns: ['添加成员', '添加子部门', '更多管理'],
    staffs: [], staffTotal: 0, staffLoading: false, staffDone: true,
  },
  async onLoad(q) {
    if (!(await ent.guardAdmin())) return;
    const corpid = await getSellerId();
    // 入口可带 ?pid=&level=（企微部门 id）；不带为一级
    const crumbs = [{ wxId: '1', id: '', root: true }];
    if (q.pid && q.pid !== '1') crumbs.push({ wxId: q.pid, id: q.id || '' });
    this.setData({ corpid, crumbs });
    this.load();
  },
  onPullDownRefresh() { this.load(); },
  onReachBottom() { this.loadStaffs(); },
  current() { const c = this.data.crumbs; return c[c.length - 1]; },
  async load() {
    const cur = this.current();
    this.seq = (this.seq || 0) + 1;
    const seq = this.seq;
    this.staffPage = 1;
    this.setData({ state: 'loading', depts: [], staffs: [], staffTotal: 0, staffLoading: false, staffDone: true });
    try {
      const res = await ent.listDepartments(cur.wxId);
      if (seq !== this.seq) return;
      // 部门名：后端同步时若写入 metadata.wx_dept_name 则直接用（工具里也能显示）；
      // 否则真机企微用 ww-open-data 渲染原生名称，工具里兜底显示「部门 {id}」
      const depts = (res.data || []).map((d) => ({
        id: d.id,
        wxId: d.name,
        name: (d.metadata && d.metadata.wx_dept_name) || '',
      }));
      this.setData({ depts, state: depts.length || cur.id ? 'ready' : 'empty', staffDone: !cur.id });
      if (cur.id) this.loadStaffs();
    } catch (e) {
      if (seq === this.seq) this.setData({ state: 'error' });
    } finally {
      if (seq === this.seq) wx.stopPullDownRefresh();
    }
  },
  async loadStaffs() {
    const cur = this.current();
    if (!cur.id || this.data.staffLoading || this.data.staffDone) return;
    const seq = this.seq;
    this.setData({ staffLoading: true });
    try {
      const res = await ent.listDepartmentStaffs({ departmentId: cur.id, pageNum: this.staffPage, pageSize: STAFF_PAGE });
      if (seq !== this.seq) return;
      const rows = (res.data || []).map((s) => ({ id: s.id, nickName: s.nickName }));
      const staffs = this.staffPage === 1 ? rows : this.data.staffs.concat(rows);
      this.staffPage += 1;
      this.setData({ staffs, staffTotal: res.total || staffs.length, staffDone: rows.length < STAFF_PAGE || staffs.length >= (res.total || 0) });
      this.fillStaffNames(rows);
    } catch (e) {
      /* 成员列表失败不影响部门浏览 */
    } finally {
      if (seq === this.seq) this.setData({ staffLoading: false });
    }
  },
  /** 成员姓名 / 头像档案兜底：ww-open-data 在开发者工具不渲染 */
  async fillStaffNames(rows) {
    const ids = rows.map((s) => s.nickName).filter(Boolean);
    if (!ids.length) return;
    try {
      const map = await staffSvc.profiles(ids);
      const cur = this.data.staffNames || {};
      const avatars = { ...(this.data.staffAvatars || {}) };
      const names = { ...cur };
      ids.forEach((id) => {
        const p = map && map[id];
        if (!p) return;
        if (!names[id] && p.name) names[id] = p.name;
        if (!avatars[id] && p.avatar) avatars[id] = p.avatar;
      });
      this.setData({ staffNames: names, staffAvatars: avatars });
    } catch (e) { /* 档案取不到不影响列表 */ }
  },
  onDept(e) {
    const d = this.data.depts[Number(e.currentTarget.dataset.i)];
    this.setData({ crumbs: this.data.crumbs.concat({ wxId: d.wxId, id: d.id }) });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    this.load();
  },
  onFoot(e) {
    wx.showModal({ title: '提示', content: `组织架构从企业微信同步，${e.currentTarget.dataset.item || '该操作'}请前往企业微信管理后台操作`, showCancel: false, confirmText: '知道了' });
  },
  onCrumb(e) {
    const i = Number(e.currentTarget.dataset.i);
    if (i === this.data.crumbs.length - 1) return;
    this.setData({ crumbs: this.data.crumbs.slice(0, i + 1) });
    this.load();
  },
});
