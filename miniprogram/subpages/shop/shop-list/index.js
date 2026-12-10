/**
 * 门店列表（原 src/subpages/shop/shop-list）?cityCode=&sellerId=|fixSellerId=&shopId=&title=
 * 页壳：职位判断 + 标题；列表、下钻、筛选、门店卡操作、新增 / 批量在 ../components/shop-list（商户详情「门店」页签以只读模式复用）
 */
const { isAdmin } = require('../lib');

Page({
  data: { state: 'loading', query: {} },

  async onLoad(q) {
    if (q.title) wx.setNavigationBarTitle({ title: decodeURIComponent(q.title) });
    if (!(await isAdmin())) { this.setData({ state: 'denied' }); return; }
    this.setData({ state: 'ready', query: { fixSellerId: q.sellerId || q.fixSellerId || '', cityCode: q.cityCode || '', shopId: q.shopId || '' } });
  },
  list() { return this.selectComponent('#list'); },
  onPullDownRefresh() {
    const l = this.list();
    if (l && l.refresh) l.refresh(); else wx.stopPullDownRefresh();
  },
  onReachBottom() { const l = this.list(); if (l && l.loadMore) l.loadMore(); },
});
