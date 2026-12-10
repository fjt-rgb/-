/**
 * 门户 / 内容库详情的彩色头（原 taro-base InfoPage 头部）：自绘导航（返回 + 标题 + 右上「...」）+ 信息头（图标 / 标题 / 描述 / 二维码）+「创建一个X」
 * color：头部底色（门户 #ff7007，内容库详情 #13c2c2）
 */
Component({
  options: { multipleSlots: true },
  properties: {
    color: { type: String, value: '#ff7007' },
    navTitle: String,
    title: String,
    badge: String,
    desc: String,
    icon: String,
    showInfo: { type: Boolean, value: true },
    qrcode: Boolean,
    more: Boolean,
    createText: String,
    createIcon: String,
  },
  data: { statusH: 20, navH: 44 },
  lifetimes: {
    attached() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH });
    },
  },
  methods: {
    onBack() {
      if (getCurrentPages().length > 1) wx.navigateBack();
      else wx.reLaunch({ url: '/pages/page-tabBar/index' });
    },
    onMore() { this.triggerEvent('more'); },
    onQrcode() { this.triggerEvent('qrcode'); },
    onCreate() { this.triggerEvent('create'); },
  },
});
