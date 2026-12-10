/**
 * 企业列表（原 business-center/shopall-list，仅平台企业）：服务商 / 普通商户 / 全部门店
 * 「全部门店」即原 UserList（不限类型的企业列表）；平台企业不带 facilitatorId；onLoad 再校验平台企业。
 */
const biz = require('../../../../services/biz');
const { guardAdmin, notice } = require('../../../../services/ent');
const { getSellerInfo } = require('../../../../utils/seller');

const TABS = [{ key: 'FACILITATOR', title: '服务商' }, { key: 'DEFAULT', title: '普通商户' }, { key: 'ALL', title: '全部门店' }];

Page({
  data: { tabs: TABS, tabTitles: TABS.map((t) => t.title), tabIndex: 0, tabKey: 'FACILITATOR', ready: false },
  async onLoad() {
    if (!(await guardAdmin())) return;
    const s = await getSellerInfo().catch(() => null);
    if (!s || !biz.isPlatform(s.id)) {
      notice('仅平台企业可查看企业列表');
      setTimeout(() => wx.navigateBack(), 1200);
      return;
    }
    this.setData({ ready: true });
  },
  onTab(e) { this.setData({ tabIndex: e.detail.index, tabKey: TABS[e.detail.index].key }); },
  sub() { return this.selectComponent(`#list-${this.data.tabKey}`); },
  onPullDownRefresh() { const c = this.sub(); if (c) c.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { const c = this.sub(); if (c) c.loadMore(); },
});
