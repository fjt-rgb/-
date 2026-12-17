/**
 * Tab 壳（主包首页）：登录 → 过滤底栏 → 渲染当前 Tab 组件。
 * 下拉刷新 / 触底 / onShow 转发给当前 Tab 组件（组件实现 refresh / loadMore / show 方法即可）。
 */
const { login, getSession } = require('../../utils/login');
const { isQy } = require('../../utils/env');
const { filterTabs } = require('../../utils/tabs');
const { MARKET_URL } = require('../../utils/public-tabs');
const { warmFirstPage } = require('../../components/tab-customer/first-page');

Page({
  data: { state: 'loading', tabs: [], current: 'index' },

  onLoad(query) {
    this.wantKey = query.key || 'index';
    this.onRetry();
  },

  async boot() {
    this.setData({ state: 'loading' });
    try {
      const s = await login();
      const position = (s.staff && s.staff.position) || '';
      const tabs = filterTabs(position);
      const current = tabs.some((t) => t.key === this.wantKey) ? this.wantKey : (tabs[0] && tabs[0].key) || 'index';
      this.setData({ state: 'ready', tabs, current });
      if (current === 'index' && tabs.some((t) => t.key === 'customer')) {
        this.customerWarmTimer = setTimeout(() => {
          if (this.data.current === 'index' && getSession() === s) {
            Promise.resolve(warmFirstPage(s)).catch(() => {});
          }
        }, 600);
      }
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  onRetry() {
    if (isQy()) return this.boot();
    this.setData({ state: 'loading' });
    wx.redirectTo({ url: MARKET_URL, fail: () => this.setData({ state: 'marketError' }) });
  },

  onTabChange(e) {
    const { key } = e.detail;
    if (key === this.data.current || !this.data.tabs.some((tab) => tab.key === key)) return;
    clearTimeout(this.customerWarmTimer);
    this.setData({ current: key });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  active() { return this.selectComponent('#tab'); },

  onShow() {
    const c = this.active();
    if (c && c.show) c.show();
  },
  onHide() { clearTimeout(this.customerWarmTimer); },
  onUnload() { clearTimeout(this.customerWarmTimer); },

  async onPullDownRefresh() {
    const c = this.active();
    try { if (c && c.refresh) await c.refresh(); } finally { wx.stopPullDownRefresh(); }
  },

  onReachBottom() {
    const c = this.active();
    if (c && c.loadMore) c.loadMore();
  },

  onShareAppMessage() {
    return { title: '飞冰互联', path: '/pages/page-tabBar/index' };
  },
});
