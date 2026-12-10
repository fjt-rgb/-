/**
 * 成功页（原 pages/subpackage/success）：只做 type=pay（其余 connect / peoplePackage / product 无调用方，不实现）
 * 重构：「返回商城」原 switchTab 到非 Tab 页无反应 → redirectTo
 */
Page({
  data: { type: 'pay' },
  onLoad(q) { this.setData({ type: q.type || 'pay' }); },
  toMarket() { wx.redirectTo({ url: '/pages/subpackage/market/market-list/index' }); },
  toOrders() { wx.redirectTo({ url: '/pages/subpackage/order/order-list/index' }); },
});
