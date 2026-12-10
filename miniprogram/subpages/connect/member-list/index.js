/**
 * 伙伴管理 / 客户管理（合并原 connect-partners-list + connect-customer-list）
 * kind=partner|customer；roles=逗号分隔角色；role=当前身份（非发起方只看本企业邀请的）
 * 重构：都可下拉刷新与触底；空态「暂无伙伴 / 暂无客户」。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/connect');
const { getSellerId } = require('../../../utils/seller');
const { go } = require('../../../utils/nav');

Page({
  behaviors: [pagedList],
  data: { kind: 'partner' },
  pageSize: 20,
  async onLoad(q) {
    this.q = { id: q.id, roles: decodeURIComponent(q.roles || ''), role: q.role || '' };
    const kind = q.kind === 'customer' ? 'customer' : 'partner';
    this.setData({ kind });
    wx.setNavigationBarTitle({ title: kind === 'partner' ? '伙伴管理' : '客户管理' });
    if (this.q.role !== 'owner') this.mySellerId = await getSellerId();
    this.reload();
  },
  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize, activityId: this.q.id, state: 'agreed', partnerRoles: this.q.roles };
    if (this.q.role !== 'owner') params.inviterSellerId = this.mySellerId;
    const res = await svc.listPartners(params, { silent: true });
    const partner = this.data.kind === 'partner';
    return {
      total: res.total,
      data: (res.data || []).map((it) => {
        const s = it.seller || {};
        const md = s.metadata || {};
        return {
          id: it.id, sellerId: s.id, logo: md.logo || '', role: (it.metadata && it.metadata.role) || '',
          title: partner ? (md.description || s.name || '') : (s.name || ''),
          note: partner ? (s.name || '') : (md.description || s.name || ''),
        };
      }),
    };
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  onTap(e) {
    const id = e.currentTarget.dataset.id;
    go(`/subpages/customer/seller-detail/index?id=${id}${this.data.kind === 'partner' ? '&hide=true' : ''}`);
  },
});
