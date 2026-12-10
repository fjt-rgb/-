/**
 * 计划 / 任务负责人（原 src/subpages/task/plan-staff-list）：type=PLAN｜TASK，planId 为计划或任务 id
 * 重构：新增按 type 只调一次并刷新；删除支持多选
 */
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const { pickContacts } = require('../utils/contacts');
const { toast, confirm } = require('../../../utils/util');

Page({
  data: { type: 'PLAN', list: [], loading: true, error: '', corpId: '', deleting: false, checked: {}, checkedCount: 0, avatar: codec.DEFAULT_AVATAR },
  onLoad(q) {
    this.id = q.planId || '';
    const type = q.type === 'TASK' ? 'TASK' : 'PLAN';
    this.setData({ type, deleting: q.deleteStaff === 'true' });
    wx.setNavigationBarTitle({ title: type === 'PLAN' ? '计划负责人' : '任务负责人' });
    this.load();
  },
  svc() { return this.data.type === 'PLAN' ? svc.plans : svc.tasks; },
  async load() {
    this.setData({ loading: !this.data.list.length, error: '' });
    try {
      const d = (await this.svc().get(this.id, { silent: true })).data || {};
      const raw = this.data.type === 'PLAN' ? (d.members || []) : (d.execStaffs || []);
      const list = raw.map((m) => ({ id: m.id || m.eid, openid: m.eid || m.nickName || m.id, avatar: m.avatar || codec.DEFAULT_AVATAR }));
      this.setData({ list, loading: false, corpId: d.sellerId || (d.seller && d.seller.id) || '' });
    } catch (e) { this.setData({ loading: false, error: (e && e.message) || '加载失败' }); }
  },
  onMore() {
    wx.showActionSheet({
      itemList: ['新增成员', '删除成员'],
      success: ({ tapIndex }) => (tapIndex === 0 ? this.onAdd() : this.setData({ deleting: true, checked: {}, checkedCount: 0 })),
    });
  },
  async onAdd() {
    const list = await pickContacts(this.data.list.map((m) => m.openid));
    if (!list || !list.length) return;
    await this.svc().addMembers(this.id, list);
    toast('操作成功', 'success');
    this.load();
  },
  onRow(e) {
    if (!this.data.deleting) return;
    const id = e.currentTarget.dataset.id;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onCancel() { this.setData({ deleting: false, checked: {}, checkedCount: 0 }); },
  async onDelete() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast('请选择要移除的成员'); return; }
    if (!(await confirm(`确定移除${ids.length}位成员吗？`))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((mid) => this.svc().removeMember(this.id, mid)));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    toast(fail ? `${ids.length - fail}位成功，${fail}位失败` : '删除成功', fail ? 'none' : 'success');
    this.onCancel();
    this.load();
  },
});
