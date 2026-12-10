/**
 * 商品节点接口（docs/design/50-tab-manage/3-offline/11-product/product-architecture.md 第二节）
 * 原 taro-base/services/sc/products.ts、products-platform.ts、catalogs、contents、shop、footprints；原生 services/workspace/product
 * 价格口径 D1：统一存分、页面按元录入与显示
 */
const { request, createService } = require('../utils/request');
const { SC_API, CC_API } = require('./api');
const { getSellerIdSync } = require('../utils/login');

const productSvc = createService(SC_API.products);
const platformSvc = createService(SC_API.productsPlatform);
const catalogSvc = createService(SC_API.catalog);
const contentSvc = createService(SC_API.contents);
const shopSvc = createService(SC_API.shop);
const footprintSvc = createService(SC_API.footprints);
const ccContentSvc = createService(CC_API.contents);

/** 系统商品类型（原 constants/typeList productTypeListDefault） */
const SYS_TYPES = [
  { name: '堂食商品', type: 'PRODUCT_TYPE_TS', icon: 'https://feibingassets.cdn.bcebos.com/icon/%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86.svg' },
  { name: '外卖商品', type: 'PRODUCT_TYPE_WM', icon: 'https://feibingassets.cdn.bcebos.com/icon/%E7%94%B5%E5%95%86.svg' },
  { name: '商场商品', type: 'PRODUCT_TYPE_SC', icon: 'https://feibingassets.cdn.bcebos.com/icon/%E9%97%A8%E5%BA%97%E8%90%A5%E5%BB%BA.svg' },
];
/** 选类型公共页的预置分组（原 setBackInfo BasicTypeForm） */
const SYS_TYPE_GROUPS = [{
  id: 'm6kzr80uh6fuhq9zi5q98g70', name: '基本商品', sys: true, disabled: true,
  data_list: SYS_TYPES.map((t) => ({ id: t.type, title: t.name, status: 'PUBLISHED', body: JSON.stringify({ logo: t.icon }) })),
}];

/** 平台店铺商品类型（原 product-list typeBase） */
const PLATFORM_TYPES = [
  { name: '天猫店铺', type: 'GOODS_TYPE_MANAGE_1' },
  { name: '京东店铺', type: 'GOODS_TYPE_MANAGE_2' },
  { name: '抖音店铺', type: 'GOODS_TYPE_MANAGE_3' },
];

/** 门店类型（原 product-shop-list shopTypeList） */
const SHOP_TYPES = [
  { name: '全部类型', value: '' },
  { name: '餐饮店铺', value: 'RESTAURANT' }, { name: '社区', value: 'VILLAGE' }, { name: '水站', value: 'SERVICE_STATION' },
  { name: '外卖店铺', value: 'TAKEOUT' }, { name: '商城店铺', value: 'MALL' }, { name: '知识店铺', value: 'KNOWLEDGE' },
  { name: '应用店铺', value: 'APPLICATION' }, { name: '招聘店铺', value: 'POSITION' },
];

/** 门店商品类型（原 src/native/config/shop.js PRODUCT_TYPE） */
const STORE_PRODUCT_TYPES = [
  { name: '堂食商品', type: 'DISH', catalogType: 'DISH', tagCode: 'dine-product', shopTypes: ['RESTAURANT'] },
  { name: '外卖商品', type: 'TAKEOUT', catalogType: 'TAKEOUT', tagCode: 'takeout-product', shopTypes: ['RESTAURANT', 'TAKEOUT'] },
  { name: '商城商品', type: 'MALL', catalogType: 'MALL', tagCode: 'mall-product', shopTypes: ['MALL', 'RESTAURANT', 'SERVICE_STATION'] },
  { name: '应用商品', type: 'APPLICATION', catalogType: 'CP_APP', tagCode: 'cp_app_product', shopTypes: ['APPLICATION'] },
  { name: '课程商品', type: 'CURRICULUM', catalogType: 'CURRICULUM', tagCode: 'knowledge-material', shopTypes: ['KNOWLEDGE'] },
  { name: '招聘职位', type: 'POSITION', catalogType: 'POSITION', tagCode: 'position_product', shopTypes: ['POSITION'] },
];

/** C15：销售单位存中文 */
const UNITS = ['斤', '个', '颗', '头', '包', '杯'];
/** 门店商品单位（原 productUnitChoice） */
const STORE_UNITS = ['份', 'g', '件', '斤', '袋', '个', '杯'];

const STATUS = { ON: '上架', OFF: '下架', SOLD_OUT: '售罄' };
const DEFAULT_GROUP = { id: 'default', name: '默认分组' };
const DEFAULT_COVER = 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%9B%BE%E7%89%87_list_2.png';

/** 分 → 元（两位小数） */
function toYuan(fen) {
  const n = Number(fen);
  if (fen === '' || fen == null || Number.isNaN(n)) return '0.00';
  return (n / 100).toFixed(2);
}
/** 元 → 分（整数） */
function toFen(yuan) {
  const n = Number(yuan);
  return Number.isNaN(n) ? 0 : Math.round(n * 100);
}
const coverOf = (p) => {
  const m = ((p && p.media) || []).find((i) => i.layout === 'COVER' && i.url);
  return (m && m.url) || DEFAULT_COVER;
};
const mediaOf = (p, layout) => ((p && p.media) || []).filter((i) => i.layout === layout && i.url).map((i) => i.url);

module.exports = {
  SYS_TYPES, SYS_TYPE_GROUPS, PLATFORM_TYPES, SHOP_TYPES, STORE_PRODUCT_TYPES, UNITS, STORE_UNITS, STATUS, DEFAULT_GROUP, DEFAULT_COVER,
  toYuan, toFen, coverOf, mediaOf,

  /** 企业商品（平台查询口径，50 条一页）：nameLike type catalogId tagCode shopId */
  listPlatform: (params, opt) => platformSvc.getList({ sellerId: getSellerIdSync(), ...params }, opt),
  /** 平台商品单条（市场商品详情、复制上架） */
  getPlatform: (id, opt) => platformSvc.get({ id }, opt),
  /** 本企业商品（菜单视图 / 门店商品）：shopId type status nameLike wxTagIds sort */
  list: (params, opt) => productSvc.getList(params, opt),
  get: (id, opt) => productSvc.get({ id, append: 'goods_list' }, opt),
  create: (data, opt) => productSvc.post(data, opt),
  /** 整对象 PUT（改分组、改标签也走它） */
  update: (data, opt) => productSvc.put(data, opt),
  remove: (id, opt) => productSvc.delete({ id }, opt),
  /** 上架 on · 下架 off · 售罄 sold-out */
  setStatus: (id, action, opt) => request({ url: `${SC_API.products}/${id}/${action}`, method: 'PUT', data: {}, ...opt }),

  /** 自定义商品类型（GOODS_TYPE_MANAGE） */
  customTypes: (opt) => contentSvc.getAll({ type: 'GOODS_TYPE_MANAGE', status: 'PUBLISHED' }, opt),
  /** 商品分类名称表（cc contents PRODUCT） */
  productCategories: (opt) => ccContentSvc.getAll({ type: 'PRODUCT', status: 'PUBLISHED' }, opt),

  /** 分类 / 分组：type=PRODUCT_GROUP 等；门店分类带 scopeId scopeType */
  catalogs: {
    all: (params, opt) => catalogSvc.getAll(params, opt),
    list: (params, opt) => catalogSvc.getList(params, opt),
    get: (id, opt) => catalogSvc.get({ id }, opt),
    create: (data, opt) => catalogSvc.post(data, opt),
    update: (data, opt) => catalogSvc.put(data, opt),
    remove: (id, opt) => catalogSvc.delete({ id }, opt),
  },

  /** 门店 */
  listShops: (params, opt) => shopSvc.getList(params, opt),
  getShop: (id, opt) => shopSvc.get({ id }, opt),

  /** 动态：targetType=VINCI_SC_PRODUCT，targetId 可空 */
  footprints: (targetId = '', opt) => footprintSvc.getList({ type: 'LOG', pageNum: 1, pageSize: 50, targetType: 'VINCI_SC_PRODUCT', targetId }, opt),
};
