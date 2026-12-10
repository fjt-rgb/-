/**
 * 成功页（原 pages/subpackage/success）：只做 type=pay（其余 connect / peoplePackage / product 无调用方，不实现）
 * 重构：「返回商城」原 switchTab 到非 Tab 页无反应 → redirectTo；应用商城 market-list 随 A1 未注册，跳转失败时回应用首页（reLaunch 壳页）
 */
Page({
  data: { type: 'pay' },
  onLoad(q) { this.setData({ type: q.type || 'pay' }); },
  toMarket() { wx.redirectTo({ url: '/pages/subpackage/market/market-list/index', fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }); },
  toOrders() { wx.redirectTo({ url: '/pages/subpackage/order/order-list/index' }); },
});
