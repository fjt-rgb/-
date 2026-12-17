/** 我的（原 pages/me）：头像 + 昵称头部，我的订单 / 我的兑换券 */
const { go } = require('../../utils/nav');
const { login } = require('../../utils/login');
const { isQy } = require('../../utils/env');
const { MARKET_URL, PUBLIC_TABS } = require('../../utils/public-tabs');

Page({
  data: { avatar: '', nick: '微信用户', publicMode: false, publicTabs: PUBLIC_TABS },

  onLoad() {
    this.setData({ publicMode: !isQy() });
    // 有员工或用户资料时显示头像昵称，否则使用页面默认值。
    login().then((s) => {
      const staff = (s && s.staff) || {};
      const user = (s && s.user) || {};
      const wxUser = user.wxUser || user.wx || {};
      const avatar = staff.avatar || user.avatar || wxUser.avatarUrl || '';
      const nick = staff.name || user.nickname || user.nickName || wxUser.nickName || '';
      if (avatar || nick) this.setData({ avatar, nick: nick || '微信用户' });
    }).catch(() => {});
  },

  onShow() { if (this.data.publicMode && wx.hideHomeButton) wx.hideHomeButton(); },
  onPublicTabChange(e) { if (e.detail.key === 'market') wx.redirectTo({ url: MARKET_URL }); },
  toOrders() { go(this.data.publicMode ? '/pages/subpackage/order/order-list/index' : '/pages/subpackage/order/order-list/index?type=corp'); },
  toCoupons() { go('/pages/subpackage/coupon/coupon-list/index'); },
});
