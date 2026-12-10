/**
 * 互联商城（原 subpages/connect/connect-market，标题统一 C12）
 * 左分类右商品；重构：左右按同一索引联动（原错位一格）；价格位改「去小店查看」；点商品打开微信小店首页。
 */
const svc = require('../../../services/connect');

Page({
  data: { state: 'loading', groups: [], current: 0 },
  onLoad(q) { this.q = q; this.load(); },
  onPullDownRefresh() { this.load(); },
  async load() {
    try {
      const res = await svc.listProducts({
        pageNum: 1, pageSize: 500, type: 'VIRTUAL_PRODUCT', sort: 'order,desc', status: 'ON',
        shopId: this.q.shopId, sellerId: this.q.sellerId,
      }, { silent: true });
      const groups = [];
      (res.data || []).forEach((p) => {
        const c = (p.catalogs && p.catalogs[0]) || { id: 'none', name: '未分类' };
        let g = groups.find((x) => x.id === c.id);
        if (!g) { g = { id: c.id, name: c.name || '未分类', items: [] }; groups.push(g); }
        g.items.push({ id: p.id, name: p.name, description: p.description || '', img: (p.media && p.media[0] && p.media[0].url) || '' });
      });
      const current = this.data.current < groups.length ? this.data.current : 0;
      this.setData({ state: groups.length ? 'ready' : 'empty', groups, current });
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onTab(e) { this.setData({ current: Number(e.currentTarget.dataset.i) }); },
  onProduct() {
    wx.navigateToMiniProgram({ appId: svc.WECHAT_SHOP.appId, path: svc.WECHAT_SHOP.path, envVersion: 'release', fail() {} });
  },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
