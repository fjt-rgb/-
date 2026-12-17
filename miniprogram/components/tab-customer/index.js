/**
 * 客户 Tab（原 src/pages/customer/customer-list → taro-base pages/customer/customer-list）
 * 分段：服务商 / 普通商户 / 企微好友；本企业 type=DEFAULT 或非管理员只有企微好友
 * 头部复刻原白底左对齐分段（无「客户」标题，右侧为胶囊）
 * 企微好友列表与底栏同属主包，管理页复用该列表。
 * 宿主转发：show / refresh / loadMore
 */
const { login } = require('../../utils/login');
const { getSellerType } = require('../../utils/seller');

const ALL = [
  { key: 'FACILITATOR', title: '服务商' },
  { key: 'DEFAULT', title: '普通商户' },
  { key: 'friend', title: '企微好友' },
];

Component({
  options: { addGlobalClass: true },
  data: { statusH: 20, navH: 44, segs: [], current: 0, key: '', sellerId: '', ready: false },
  lifetimes: {
    attached() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH });
      this.setBarColor();
      this.initSegments();
    },
    detached() { this.disposed = true; },
  },
  methods: {
    async initSegments() {
      if (this.resolvingSegments) return;
      this.resolvingSegments = true;
      let segs = [ALL[2]];
      let sellerId = '';
      this.retrySellerType = false;
      try {
        const { account, staff } = await login();
        const seller = (account && account.seller) || {};
        sellerId = seller.id || '';
        if (staff && staff.position === 'ADMIN' && sellerId) {
          const type = seller.type || await getSellerType(sellerId).catch(() => '');
          this.retrySellerType = !type;
          if (type && type !== 'DEFAULT') segs = ALL;
        }
      } catch (e) { /* 登录失败时保留好友入口 */ }
      this.resolvingSegments = false;
      if (this.disposed) return;
      // 补齐企业类型后保留当前分段，避免刷新时跳走。
      const current = Math.max(0, segs.findIndex((seg) => seg.key === this.data.key));
      this.setData({ segs, key: segs[current].key, current, sellerId, ready: true });
    },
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
    refresh() {
      if (this.retrySellerType) this.initSegments();
      const l = this.list();
      return l && l.refresh ? l.refresh() : null;
    },
    loadMore() { const l = this.list(); return l && l.more ? l.more() : null; },
  },
});
