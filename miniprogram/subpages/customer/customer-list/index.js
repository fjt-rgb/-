/**
 * 管理 › 客户列表（原 src/subpages/customer/customer-list）
 * 入参：memberType（客户类型，只用 query，不再监听 defaultCatalog）、shopId；列表与版式（复刻原筛选卡 / 白卡 / 页脚批量操作）在 components/customer-list（scope=manage）
 * 重构：开启下拉刷新
 */
Page({
  data: { query: {} },
  onLoad(q) { this.setData({ query: { memberType: q.memberType || '', shopId: q.shopId || '' } }); },
  list() { return this.selectComponent('#list'); },
  onPullDownRefresh() { const l = this.list(); if (l) l.refresh(); else wx.stopPullDownRefresh(); },
  onReachBottom() { const l = this.list(); if (l) l.more(); },
});
