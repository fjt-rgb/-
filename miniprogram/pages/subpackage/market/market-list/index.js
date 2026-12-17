const market = require('../../../../services/market');
const { ASSETS } = require('../../../../config/index');
const { formatDate } = require('../../../../utils/util');
const { isQy } = require('../../../../utils/env');
const { ME_URL, PUBLIC_TABS } = require('../../../../utils/public-tabs');

const DEFAULT_COVER = `${ASSETS}/images/connect/%E5%9B%BE%E7%89%87_list_2.png`;

function contentGroups(metadata) {
  let groups = metadata && metadata.blockList;
  if (typeof groups === 'string') {
    try { groups = JSON.parse(groups); } catch (error) { groups = []; }
  }
  if (!Array.isArray(groups)) return [];
  return groups.filter(Boolean).map((group, index) => ({
    key: index,
    title: group.title || '',
    blocks: (Array.isArray(group.blocks) ? group.blocks : []).filter(Boolean).map((block, blockIndex) => ({
      ...block,
      key: blockIndex,
      type: block.type === 'BIG_IMAGE' ? 'BIG_IMG' : block.type,
      url: Array.isArray(block.url) ? block.url : (typeof block.url === 'string' && block.url ? [block.url] : []),
    })),
  }));
}

Page({
  data: {
    statusHeight: 0, navHeight: 44, tabs: PUBLIC_TABS, state: 'loading', cards: [], qy: false,
    company: { name: '星图广场', logo: '', subtitle: '' },
    detailState: '', detail: null, current: 0, scrollTarget: '', contactImage: '',
  },

  onLoad() {
    const { statusBarHeight = 0 } = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const menu = wx.getMenuButtonBoundingClientRect && wx.getMenuButtonBoundingClientRect();
    const navHeight = menu && menu.height ? (menu.top - statusBarHeight) * 2 + menu.height : 44;
    this.setData({ statusHeight: statusBarHeight, navHeight, qy: isQy() });
    return this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    const seller = market.getMarketSeller().then(({ data }) => {
      if (data) this.setData({ company: {
        name: data.name || '星图广场', logo: data.logo || '',
        subtitle: data.description === '飞冰科技' ? '上海飞冰科技有限公司' : '',
      } });
    }).catch(() => {});
    try {
      const { data } = await market.listMarketCards();
      if (!Array.isArray(data)) throw new Error('商城列表格式有误');
      const cards = data.map((card) => ({
        id: card.id, title: card.title, description: card.description || '暂无描述',
        cover: (card.metadata && card.metadata.cover) || DEFAULT_COVER,
      }));
      this.setData({ cards, state: cards.length ? 'ready' : 'empty' });
    } catch (error) {
      this.setData({ state: 'error' });
    }
    await seller;
  },

  onTabChange(e) { if (e.detail.key === 'me') wx.redirectTo({ url: ME_URL }); },

  onCardTap(e) {
    this.cardId = e.currentTarget.dataset.id;
    return this.loadDetail();
  },

  async loadDetail() {
    const sequence = this.detailSequence = (this.detailSequence || 0) + 1;
    this.setData({ detailState: 'loading', detail: null, current: 0, scrollTarget: '' });
    try {
      const { data } = await market.getMarketCard(this.cardId);
      if (sequence !== this.detailSequence) return;
      if (!data || !data.id) throw new Error('未找到内容');
      this.setData({ detailState: 'ready', detail: {
        title: data.title, description: data.description, cover: (data.metadata && data.metadata.cover) || DEFAULT_COVER,
        author: data.creator && data.creator.nickName, authorName: data.creator && data.creator.name, sellerId: data.sellerId,
        modifiedTime: formatDate(data.modifiedTime, 'YYYY.MM.DD HH:mm:ss'), groups: contentGroups(data.metadata),
      } });
    } catch (error) {
      if (sequence === this.detailSequence) this.setData({ detailState: 'error' });
    }
  },

  onCloseDetail() {
    this.detailSequence = (this.detailSequence || 0) + 1;
    this.setData({ detailState: '', detail: null, contactImage: '' });
  },

  onSectionTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    this.setData({ current: index, scrollTarget: '' }, () => {
      this.setData({ scrollTarget: `market-section-${index}` });
    });
  },

  onDetailScroll() {
    const now = Date.now();
    if (this.lastScrollCheck && now - this.lastScrollCheck < 80) return;
    this.lastScrollCheck = now;
    const sequence = this.detailSequence;
    const query = wx.createSelectorQuery();
    query.select('.detail-scroll').boundingClientRect();
    query.selectAll('.section').boundingClientRect();
    query.exec(([viewport, sections]) => {
      if (!viewport || !sections || sequence !== this.detailSequence) return;
      let current = 0;
      let distance = Infinity;
      sections.forEach((section, index) => {
        const gap = Math.abs(section.top - viewport.top);
        if (gap < distance) {
          current = index;
          distance = gap;
        }
      });
      if (current !== this.data.current) this.setData({ current });
    });
  },

  onImageTap(e) {
    const { url } = e.currentTarget.dataset;
    if (!url) return;
    const urls = this.data.detail.groups.flatMap((group) => group.blocks)
      .filter((block) => block.type === 'BIG_IMG' || block.type === 'MIN_IMAGE').flatMap((block) => block.url);
    wx.previewImage({ current: url, urls: urls.length ? urls : [url] });
  },

  onContactTap(e) {
    const { url } = e.currentTarget.dataset;
    if (url) this.setData({ contactImage: url });
  },

  onContactClose() { this.setData({ contactImage: '' }); },
  onContactImageTap() {},

  onAddressTap(e) {
    const { location } = e.currentTarget.dataset;
    if (!location || location.latitude == null || location.longitude == null) return;
    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) wx.openLocation({ latitude, longitude, scale: 18 });
  },
});
