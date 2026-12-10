/**
 * 基本信息（原 subpages/connect/connect-introduce，标题统一「基本信息」C12）
 * 重构：页面底色统一；头像取发起企业 logo（原取值写错恒空）；只在进入与下拉时加载。
 */
const svc = require('../../../services/connect');
const { byLayout, toDisplayBlocks } = require('../utils');
const { formatDate } = require('../../../utils/util');

Page({
  data: { state: 'loading', info: null, cover: '', logo: '', created: '', blocks: [] },
  onLoad(q) { this.id = q.id; this.load(); },
  onPullDownRefresh() { this.load(); },
  async load() {
    try {
      const res = await svc.getActivity(this.id, { silent: true });
      const a = res.data;
      if (!a) throw new Error('empty');
      const layout = byLayout(a.media);
      this.setData({
        state: 'ready', info: a,
        cover: ((layout.COVER || [])[0] || {}).url || '',
        created: formatDate(a.createdTime, 'YYYY-MM-DD HH:mm:ss'),
        blocks: toDisplayBlocks(layout.DETAIL || layout.INTRODUCTION || []),
      });
      svc.getSeller(a.sellerId, { silent: true }).then((r) => {
        const s = (r && r.data) || {};
        this.setData({ logo: s.logo || (s.metadata && s.metadata.logo) || '' });
      }).catch(() => {});
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
