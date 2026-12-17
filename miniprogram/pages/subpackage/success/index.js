/**
 * 成功页（原 pages/subpackage/success）：只做 type=pay（其余 connect / peoplePackage / product 无调用方，不实现）
 * 「返回商城」按运行环境进入应用商城或互联商城。
 */
const { CORPID } = require('../../../config/index');
const { platformShopId } = require('../../../config/whitelist');
const { isQy } = require('../../../utils/env');
const { MARKET_URL } = require('../../../utils/public-tabs');

Page({
  data: { type: 'pay' },
  onLoad(q) { this.setData({ type: q.type || 'pay' }); },
  toMarket() {
    const url = isQy() ? `/subpages/connect/connect-market/index?sellerId=${CORPID}&shopId=${platformShopId}` : MARKET_URL;
    wx.redirectTo({ url, fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) });
  },
  toOrders() { wx.redirectTo({ url: '/pages/subpackage/order/order-list/index' }); },
});
