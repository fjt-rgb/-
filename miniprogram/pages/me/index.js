/** 我的（原 pages/me）：头像 + 昵称头部，我的订单 / 我的兑换券 */
const { go } = require('../../utils/nav');
const { login } = require('../../utils/login');

Page({
  data: { avatar: '', nick: '微信用户' },

  onLoad() {
    // 原版用 OpenData（现已统一返回灰头像「微信用户」）；有员工 / 用户资料时显示真实头像昵称
    login().then((s) => {
      const staff = (s && s.staff) || {};
      const user = (s && s.user) || {};
      const wxUser = user.wxUser || {};
      const avatar = staff.avatar || user.avatar || wxUser.avatarUrl || '';
      const nick = staff.name || user.nickname || user.nickName || wxUser.nickName || '';
      if (avatar || nick) this.setData({ avatar, nick: nick || '微信用户' });
    }).catch(() => {});
  },

  toOrders() { go('/pages/subpackage/order/order-list/index?type=corp'); },
  toCoupons() { go('/pages/subpackage/coupon/coupon-list/index'); },
});
