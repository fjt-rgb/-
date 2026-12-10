/** 服务指引详情（原 pages/index/guide）：富文本内容；仅 onLoad 与下拉刷新时请求 */
const home = require('../../services/home');

Page({
  data: { html: '', state: 'loading' },
  onLoad(q) { this.id = q.id; this.load(); },
  async load() {
    if (!this.id) { this.setData({ state: 'empty' }); return; }
    try {
      const res = await home.getContent(this.id);
      const c = (res && res.data) || {};
      if (c.title) wx.setNavigationBarTitle({ title: c.title });
      const body = typeof c.body === 'string' ? c.body : '';
      // 图片按宽度自适应（原样式固定 900rpx 高会拉伸）
      this.setData({ html: body.replace(/<img/gi, '<img style="max-width:100%;height:auto;display:block"'), state: body ? 'ready' : 'empty' });
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
  onPullDownRefresh() { this.load(); },
});
