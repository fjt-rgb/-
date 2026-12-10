/**
 * 店铺列表（原 business-center/shop-seatlist?id=，从企业列表点进；原 role 参数未用，去掉）
 * 区域格子（城市 / 战区 / 自定义，shops/count）点选即筛选、再点取消；搜索 + 门店类型 + 门店标签（原「不限标签」→ 选择门店标签，wxTagIds）；
 * 有效期按时间戳判定（原格式化字符串比较）；不再发 cc/device。
 * 「新增门店 / 批量操作」底栏属于门店节点对本企业门店的操作，跨企业列表不提供。
 */
const pagedList = require('../../../../behaviors/paged-list');
const biz = require('../../../../services/biz');
const { guardAdmin } = require('../../../../services/ent');
const { go, openPage } = require('../../../../utils/nav');

const SHOP_TYPES = [
  { value: '', name: '全部类型' }, { value: 'RESTAURANT', name: '餐饮店铺' }, { value: 'VILLAGE', name: '社区' },
  { value: 'SERVICE_STATION', name: '水站' }, { value: 'TAKEOUT', name: '外卖店铺' }, { value: 'MALL', name: '商城店铺' },
  { value: 'KNOWLEDGE', name: '知识店铺' }, { value: 'APPLICATION', name: '应用店铺' }, { value: 'POSITION', name: '招聘店铺' },
];
const TYPE_NAME = SHOP_TYPES.reduce((m, t) => { if (t.value) m[t.value] = t.name; return m; }, {});
const REGION_TABS = ['城市', '战区', '自定义'];

Page({
  behaviors: [pagedList],
  data: {
    sellerId: '', now: Date.now(), typeNames: SHOP_TYPES.map((t) => t.name), typeIndex: 0, keyword: '',
    regionTabs: REGION_TABS, regionTab: 0, regions: [[], [], []], picked: null, typeName: TYPE_NAME,
    tags: [], tagText: '不限标签',
  },
  async onLoad(q) {
    if (!(await guardAdmin())) return;
    this.setData({ sellerId: q.id || '' });
    this.loadRegions();
    this.reload();
  },
  onPullDownRefresh() { this.setData({ now: Date.now() }); this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) {
    const { sellerId, keyword, typeIndex, picked, tags } = this.data;
    const q = { sellerId, nameLike: keyword, type: SHOP_TYPES[typeIndex].value, pageNum, pageSize };
    if (picked) {
      if (picked.tab === 0) q.provinceCode = picked.id;
      else q.wxTagIds = picked.id;
    }
    if (tags.length) q.wxTagIds = [q.wxTagIds].concat(tags.map((t) => t.id)).filter(Boolean).join(',');
    return biz.listShops(q);
  },
  async loadRegions() {
    const { sellerId } = this.data;
    const res = await Promise.all([0, 1, 2].map((type) => biz.shopRegions({ sellerId, type }).catch(() => null)));
    const regions = res.map((r) => ((r && r.data) || [])
      .map((x) => ({ id: x.id, name: x.name, count: (x.metadata && x.metadata.count) || 0 }))
      .sort((a, b) => b.count - a.count));
    const first = regions.findIndex((r) => r.length);
    this.setData({ regions, regionTab: first < 0 ? 0 : first });
  },
  onRegionTab(e) { this.setData({ regionTab: e.detail.index }); },
  onRegion(e) {
    const { id } = e.currentTarget.dataset;
    const { picked, regionTab } = this.data;
    this.setData({ picked: picked && picked.id === id && picked.tab === regionTab ? null : { id, tab: regionTab } });
    this.reload();
  },
  onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.reload(); },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },
  /** 原 onClickShopTag：选择门店标签（SHOP_TAG）→ wxTagIds */
  async onTags() {
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('选择门店标签')}`, {
      selected: this.data.tags, searchParams: { categoryCode: 'SHOP_TAG', type: 'SHOP_TAG' },
    }).catch(() => null);
    if (!res) return;
    const tags = res.list || [];
    const n = tags.length;
    this.setData({ tags, tagText: !n ? '不限标签' : (n > 1 ? `${tags[0].name}等${n}个标签` : tags[0].name) });
    this.reload();
  },
  onShop(e) {
    const { id, name } = e.currentTarget.dataset;
    go(`/subpages/shop/shop-detail/index?id=${id}&fixSellerId=${this.data.sellerId}`);
  },
});
