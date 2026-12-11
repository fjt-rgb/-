/** 好友上限列表（复刻原 src/subpages/customer/customer-limit：「上限好友」说明常显）：rpt_employee_customer_limit_stat，员工 + 关联门店 */
const svc = require('../../../services/customer');
const { getSellerId } = require('../../../utils/seller');
const { canManage } = require('../lib/me');

Page({
  data: { denied: false, state: 'loading', list: [], sellerId: '' },
  async onLoad() {
    if (!(await canManage())) { this.setData({ denied: true }); return; }
    this.setData({ sellerId: await getSellerId().catch(() => '') });
    this.load();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    if (!this.data.list.length) this.setData({ state: 'loading' });
    try {
      const rows = await svc.stat(this.data.sellerId, 'rpt_employee_customer_limit_stat', {}, [], { silent: true });
      const list = (Array.isArray(rows) ? rows : []).map((r, i) => ({ id: r.employee_id || i, openid: r.employee_id, shops: Array.isArray(r.shops) ? (r.shops.join('、') || '—') : (r.shops || '—') }));
      this.setData({ list, state: list.length ? 'ready' : 'empty' });
    } catch (e) { this.setData({ state: 'error' }); }
  },
});
