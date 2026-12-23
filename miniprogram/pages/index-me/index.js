/**
 * 我（原 pages/index/me）：管理首页头像行进入；我的订单（本企业已支付采购单，type=corp）/ 我的兑换券
 * 与底部 TabBar 的「我的」（pages/me，灰色头）是两个页面，同原版
 */
const { go } = require('../../utils/nav');

Page({
  toOrders() { go('/pages/subpackage/order/order-list/index?type=corp'); },
  toCoupons() { go('/pages/subpackage/coupon/coupon-list/index'); },
});
