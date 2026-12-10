/**
 * Tab 壳（主包首页）：登录 → 过滤底栏 → 渲染当前 Tab 组件。
 * 下拉刷新 / 触底 / onShow 转发给当前 Tab 组件（组件实现 refresh / loadMore / show 方法即可）。
 */
const { login } = require('../../utils/login');
const { isQy } = require('../../utils/env');
const { filterTabs } = require('../../utils/tabs');

Page({
  data: { state: 'loading', tabs: [], current: 'index' },

  onLoad(query) {
    this.wantKey = query.key || 'index';
    if (!isQy()) {
      // 非企业微信：A1 待定（默认进应用商城）；当前仅提示
      this.setData({ state: 'notQy' });
      return;
    }
    this.boot();
  },

  async boot() {
    this.setData({ state: 'loading' });
    try {
      const s = await login();
      const position = (s.staff && s.staff.position) || '';
      const tabs = filterTabs(position);
      const current = tabs.some((t) => t.key === this.wantKey) ? this.wantKey : (tabs[0] && tabs[0].key) || 'index';
      this.setData({ state: 'ready', tabs, current });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  onRetry() { this.boot(); },

  onTabChange(e) {
    this.setData({ current: e.detail.key });
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  },

  active() { return this.selectComponent('#tab'); },

  onShow() {
    const c = this.active();
    if (c && c.show) c.show();
  },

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
