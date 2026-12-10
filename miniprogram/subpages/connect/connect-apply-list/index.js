/**
 * 申请管理（原 subpages/connect/connect-apply-list，标题统一 C12）
 * 重构：拒绝二次确认；处理后就地移除不整表重拉；联系电话不明文展示，点「拨打电话」。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/connect');
const { toast } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { busy: '' },
  pageSize: 20,
  onLoad(q) { this.activityId = q.id; this.reload(); },
  async fetchPage({ pageNum, pageSize }) {
    const res = await svc.listPartners({ pageNum, pageSize, activityId: this.activityId, state: 'apply' }, { silent: true });
    return { total: res.total, data: res.data || [] };
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  onAgree(e) { this.decide(e.currentTarget.dataset.id, 'agreed'); },
  onReject(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '拒绝申请', content: '拒绝后该企业不能加入本活动，确定拒绝吗？', confirmText: '拒绝', confirmColor: '#ff4d4f',
      success: (r) => { if (r.confirm) this.decide(id, 'reject'); },
    });
  },
  async decide(id, state) {
    if (this.data.busy) return;
    this.setData({ busy: id });
    try {
      await svc.setPartnerMetadata(id, 'state', state);
      toast('操作成功', 'success');
      const list = this.data.list.filter((x) => x.id !== id);
      this.setData({ list, empty: list.length === 0, total: Math.max(0, this.data.total - 1) });
    } catch (e) { /* 请求层已提示 */ } finally {
      this.setData({ busy: '' });
    }
  },
  onCall(e) {
    const phone = e.currentTarget.dataset.phone;
    if (phone) wx.makePhoneCall({ phoneNumber: String(phone), fail() {} });
  },
});
