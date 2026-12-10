/**
 * 市场商品详情（原 subpages/product/product-detail）：横幅轮播、名称、简介、分享、详情图文；底栏价格 · 我要上架 · 联系客服
 * 重构：显示价格（D1 按分存）；「我要上架」进新表单 mode=copy 预填；客服配置优先读后端下发（C16）
 */
const svc = require('../../../services/product');
const { go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { CORPID } = require('../../../config/index');

/** C16：客服由后端按平台配置下发；接口确定前回落到平台客服链接（原页面写死值） */
const FALLBACK_KF_URL = 'https://work.weixin.qq.com/kfid/kfcd7a7ce470acb0174';

Page({
  data: { state: 'loading', d: {}, copy: false },

  onLoad(q) {
    this.id = q.id;
    this.setData({ copy: !!q.copy });
    this.load();
  },
  onPullDownRefresh() { this.load().then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.getPlatform(this.id, { silent: true });
      const p = res.data;
      if (!p) { this.setData({ state: 'missing' }); return; }
      this.raw = p;
      const media = p.media || [];
      const intro = media.filter((m) => m.layout === 'DETAIL').length ? media.filter((m) => m.layout === 'DETAIL') : media.filter((m) => m.layout === 'INTRODUCTION');
      const detail = intro.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map((m, i) => {
        if (m.type === 'IMAGE') return { k: i, kind: 'image', urls: String(m.url || '').split(',').filter(Boolean) };
        if (m.type === 'VIDEO') return { k: i, kind: 'video', url: m.url };
        return { k: i, kind: 'text', text: String(m.text || '').split('-DOCUMENT')[0] };
      });
      const banner = svc.mediaOf(p, 'BANNER');
      this.setData({
        state: 'ready',
        d: { name: p.name, description: p.description || '', price: svc.toYuan(p.price), banner: banner.length ? banner : svc.mediaOf(p, 'COVER'), detail },
      });
      wx.setNavigationBarTitle({ title: p.name || '商品详情' });
    } catch (e) {
      this.setData({ state: this.raw ? 'ready' : 'error' });
    }
  },
  onPreview(e) {
    const { urls, cur } = e.currentTarget.dataset;
    wx.previewImage({ urls, current: cur });
  },
  onShareAppMessage() {
    return { title: this.data.d.name || '商品', path: `/subpages/product/product-detail/index?id=${this.id}` };
  },
  onCopy() { go(`/subpages/product/product-edit-new/index?mode=copy&id=${this.id}`); },
  onService() {
    const meta = (this.raw && this.raw.metadata) || {};
    const url = meta.kfUrl || FALLBACK_KF_URL;
    const corpId = meta.kfCorpId || CORPID;
    if (!wx.openCustomerServiceChat) { toast('当前环境不支持客服会话'); return; }
    wx.openCustomerServiceChat({ extInfo: { url }, corpId, fail: () => toast('客服暂不可用，请稍后再试') });
  },
});
