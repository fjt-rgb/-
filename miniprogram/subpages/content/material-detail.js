/**
 * 素材详情（合并 src/subpages/source/source-detail-yxdt · source-detail-two · source-wxVideo）
 * view=moments 朋友圈式（附件型）· blocks 长图文带锚点（内容块型）· video 视频号只读
 * 重构：只收 id 页内取数（原依赖上一页内存对象，时间恒空）；可转发小程序卡片（A10：不做发送到客户 / 群）
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { formatDate } = require('../../utils/util');

Page({
  data: {
    denied: false,
    id: '', view: 'moments', loading: true, error: '', item: null, sellerId: '', avatar: C.DEFAULT_AVATAR,
    time: '', modified: '', cover: '',
    texts: [], images: [], videos: [], links: [], minis: [],
    blocks: [], active: 0,
  },

  async onLoad(query) {
    this.setData({ id: query.id || '', view: query.view || '' });
    if (query.view === 'video') wx.setNavigationBarTitle({ title: '视频号素材' });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    H.sellerId().then((sellerId) => this.setData({ sellerId }));
    this.load();
  },
  onUnload() { if (this.io) this.io.disconnect(); },

  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.getContent(this.data.id);
      const md = data.metadata || {};
      const view = this.data.view || C.routeForContent(data).view;
      if (view !== 'video') wx.setNavigationBarTitle({ title: data.title || '素材详情' });
      const patch = {
        loading: false, item: data, view,
        avatar: (data.creator && data.creator.avatar) || C.DEFAULT_AVATAR,
        time: formatDate(data.createdTime, 'YYYY-MM-DD HH:mm'),
        modified: formatDate(data.modifiedTime || data.createdTime, 'YYYY.MM.DD HH:mm:ss'),
        cover: md.cover || C.DEFAULT_COVER,
      };
      if (view === 'moments') {
        const att = C.safeParse(md.attachments, []) || [];
        const pick = (t) => att.filter((a) => a && a.msgtype === t);
        Object.assign(patch, {
          texts: pick('text').map((a) => (a.text && a.text.content) || '').filter(Boolean),
          images: pick('image').map((a) => a.image && a.image.imgUrl).filter(Boolean),
          videos: pick('video').map((a) => a.video && a.video.url).filter(Boolean),
          links: pick('link').map((a) => a.link || {}),
          minis: pick('miniprogram').map((a) => a.miniprogram || {}),
        });
      } else if (view === 'blocks') {
        const list = C.safeParse(md.blockList, []) || [];
        patch.blocks = list.map((b, i) => {
          let blocks = b.blocks || [];
          if (!blocks.length && b.title && md[b.title]) blocks = this.fromMedia(C.safeParse(md[b.title], []));
          return { title: b.title || '无标题', blocks, key: `blk${i}` };
        });
      }
      this.setData(patch, () => { if (view === 'blocks') this.observeBlocks(); });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  /** C 端媒体格式 → 内容块（原 getMedialist，兼容只存了 metadata[块名] 的老数据） */
  fromMedia(list) {
    const types = ['BIG_IMG', 'ADD_FANS', 'VIDEO', 'MIN_IMAGE', 'DOCUMENT', 'ADDRESS'];
    return (Array.isArray(list) ? list : []).map((m) => {
      const parts = String(m.text || '').split('-');
      const last = parts.pop();
      const type = types.includes(last) ? last : (m.type === 'IMAGE' ? 'BIG_IMG' : m.type);
      const url = m.url && !/logo-fb\.svg$/.test(m.url) ? String(m.url).split(',') : [];
      const text = types.includes(last) ? parts.join('-') : m.text;
      return { type: type === 'BIG_IMG' && url.length > 1 ? 'MIN_IMAGE' : type, url, text: C.safeParse(text, text), title: m.title };
    });
  },

  /** 滚动时高亮当前内容块 */
  observeBlocks() {
    if (this.io) this.io.disconnect();
    this.io = this.createIntersectionObserver({ observeAll: true });
    this.io.relativeToViewport({ top: -60, bottom: -400 }).observe('.blk', (res) => {
      if (res.intersectionRatio > 0) this.setData({ active: Number(res.dataset.i) });
    });
  },
  onAnchor(e) {
    const i = Number(e.currentTarget.dataset.i);
    this.setData({ active: i });
    wx.pageScrollTo({ selector: `#blk${i}`, offsetTop: -50, duration: 300 });
  },

  onImage(e) { wx.previewImage({ current: e.currentTarget.dataset.url, urls: this.data.images }); },
  onLink(e) {
    const it = this.data.links[e.currentTarget.dataset.i];
    if (it && it.url) wx.setClipboardData({ data: it.url, success: () => wx.showToast({ title: '链接已复制', icon: 'none' }) });
  },

  onShareAppMessage() {
    const { item, cover, id, view } = this.data;
    return { title: (item && item.title) || '素材', imageUrl: cover, path: `/subpages/content/material-detail?id=${id}&view=${view}` };
  },
});
