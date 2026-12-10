/**
 * 职位成员（迁自老版 pages/subpackage/roles/roles-list，A4 / C13）
 * 列表：企微姓名（ww-open-data）、当前用户标「我」；每页 20，触底续拉。
 * 添加：企业微信通讯录多选 → PUT staffs/wx {userid[], position}。
 * 移除：左滑 → 确认 → PUT staffs/{id} 职位改店员；不能移除自己，管理员至少保留一名。
 */
const pagedList = require('../../../behaviors/paged-list');
const ent = require('../../../services/ent');
const { getSellerId, getStaffInfo } = require('../../../utils/seller');
const { qy } = require('../../../utils/wx');
const { toast } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { pos: {}, corpid: '', meId: '', closeKey: 0, adding: false },
  pageSize: 20,
  async onLoad(q) {
    if (!(await ent.guardAdmin())) return;
    const pos = ent.POSITIONS.find((p) => p.type === q.position) || ent.POSITIONS[0];
    wx.setNavigationBarTitle({ title: pos.title });
    const [corpid, me] = await Promise.all([getSellerId(), getStaffInfo().catch(() => null)]);
    this.me = me || {};
    this.setData({ pos, corpid, meId: this.me.id || '' });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) {
    return ent.listPositionStaffs({ position: this.data.pos.type, pageNum, pageSize });
  },
  changed() {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('changed');
  },
  async onAdd() {
    if (this.data.adding) return;
    if (!wx.qy) { toast('请在企业微信中使用'); return; }
    let res;
    try {
      res = await qy.selectEnterpriseContact({ fromDepartmentId: 0, mode: 'multi', type: ['user'], selectedUserIds: [] });
    } catch (e) { return; }
    const users = ((res && res.result && res.result.userList) || []).map((u) => u.id).filter(Boolean);
    const ids = users.filter((id) => id !== this.me.nickName);
    if (ids.length < users.length) toast('不能修改自己的职位');
    if (!ids.length) return;
    this.setData({ adding: true });
    try {
      await ent.setPosition(ids, this.data.pos.type);
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.changed();
      this.reload();
    } catch (e) {
      /* 请求层已提示 */
    } finally {
      this.setData({ adding: false });
    }
  },
  onRemove(e) {
    const item = this.data.list[Number(e.currentTarget.dataset.i)];
    const close = () => this.setData({ closeKey: this.data.closeKey + 1 });
    if (!item) return;
    if (item.id === this.data.meId) { toast('不能移除自己'); close(); return; }
    if (this.data.pos.type === 'ADMIN' && this.data.total <= 1) { toast('至少保留一名管理员'); close(); return; }
    const { title } = this.data.pos;
    wx.showModal({
      title: `移除${title}？`,
      content: `该成员的职位将改为店员${this.data.pos.type === 'ADMIN' ? '，看不到管理和安全等入口' : ''}。`,
      confirmText: '移除',
      confirmColor: '#ff4d4f',
      success: async (r) => {
        close();
        if (!r.confirm) return;
        try {
          await ent.removePosition(item);
          wx.showToast({ title: '已移除', icon: 'success' });
          this.changed();
          this.reload();
        } catch (err) { /* 请求层已提示 */ }
      },
    });
  },
});
