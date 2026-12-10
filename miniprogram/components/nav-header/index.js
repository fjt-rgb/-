/** 自定义导航：高度与胶囊对齐，占位撑开；theme=brand(主色白字) | white(白底黑字) | sub(橙底白字)；bg/color 自定义；slot left（返回键右侧） */
Component({
  options: { multipleSlots: true },
  properties: {
    title: { type: String, value: '' },
    theme: { type: String, value: 'white' },
    /** 自定义底色 / 字色（覆盖 theme），如原页面橙色头 #ff7007 */
    bg: String,
    color: String,
    back: { type: Boolean, value: false },
    /** 为 true 时返回键只触发 back 事件，由页面决定是否返回（如有未保存修改先确认） */
    interceptBack: { type: Boolean, value: false },
  },
  data: { statusH: 20, navH: 44 },
  lifetimes: {
    attached() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH });
      this.triggerEvent('height', { height: statusH + navH });
    },
  },
  methods: {
    onBack() {
      if (this.data.interceptBack) { this.triggerEvent('back'); return; }
      if (getCurrentPages().length > 1) wx.navigateBack();
      else wx.reLaunch({ url: '/pages/page-tabBar/index' });
    },
  },
});
