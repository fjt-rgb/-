/**
 * 客户 Tab（原 src/pages/customer/customer-list → taro-base pages/customer/customer-list）
 * 分段：服务商 / 普通商户 / 企微好友；本企业 type=DEFAULT 或非管理员只有企微好友
 * 头部复刻原白底左对齐分段（无「客户」标题，右侧为胶囊）
 * 企微好友列表在客户分包（customer-list，分包异步化，占位 view）
 * 宿主转发：show / refresh / loadMore
 */
const { getSellerInfo, getStaffPosition } = require('../../utils/seller');

const ALL = [
  { key: 'FACILITATOR', title: '服务商' },
  { key: 'DEFAULT', title: '普通商户' },
  { key: 'friend', title: '企微好友' },
];

Component({
  options: { addGlobalClass: true },
  data: { statusH: 20, navH: 44, segs: [], current: 0, key: '', sellerId: '', ready: false },
  lifetimes: {
    async attached() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH });
      this.setBarColor();
      let segs = [ALL[2]];
      let sellerId = '';
      try {
        const [seller, position] = await Promise.all([getSellerInfo(), getStaffPosition()]);
        sellerId = (seller && seller.id) || '';
        if (position === 'ADMIN' && seller && seller.type !== 'DEFAULT') segs = ALL;
      } catch (e) { /* 只显示好友 */ }
      this.setData({ segs, key: segs[0].key, current: 0, sellerId, ready: true });
    },
  },
  methods: {
    list() { return this.selectComponent(this.data.key === 'friend' ? '#friends' : '#sellers'); },
    onSeg(e) {
      const i = Number(e.currentTarget.dataset.i);
      if (i === this.data.current) return;
      this.setData({ current: i, key: this.data.segs[i].key });
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    },
    /** 白头配黑色状态栏文字 */
    setBarColor() {
      if (wx.setNavigationBarColor) wx.setNavigationBarColor({ frontColor: '#000000', backgroundColor: '#ffffff', fail() {} });
    },
    show() { this.setBarColor(); },
    refresh() { const l = this.list(); return l && l.refresh ? l.refresh() : null; },
    loadMore() { const l = this.list(); return l && l.more ? l.more() : null; },
  },
});
