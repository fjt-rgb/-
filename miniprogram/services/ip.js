/**
 * 门店号节点接口（docs/design/50-tab-manage/3-offline/09-ip/ip-architecture.md 第二节）
 * 原 taro-base/services/sc/place.ts、sc/contents、sc/catalogs、sc/footprints、sc/staffs、sc/seller.getStatistics、bc/tools.picture
 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE, BC_API } = require('./api');

const placeSvc = createService(SC_API.places);
const contentSvc = createService(SC_API.contents);
const catalogSvc = createService(SC_API.catalog);
const footprintSvc = createService(SC_API.footprints);
const staffSvc = createService(SC_API.staffs);

/** 门店号类型：门店号 / 渠道码 */
const PLACE_TYPES = { preQrCode: 'DESK,SINGLE', qrCode: 'CHANNEL' };

const places = {
  /** keyword catalogId shopId types sort pageNum pageSize */
  list: (params, opt) => placeSvc.getList({ sort: 'createdTime,desc', ...params }, opt),
  /** 只取总数 */
  count: (types, opt) => placeSvc.getList({ types, pageNum: 1, pageSize: 1 }, opt).then((r) => r.total || 0),
  get: (id, opt) => placeSvc.get({ id }, opt),
  storeNumberDefaults: () => request({ url: `${SC_API.places}/store-number-defaults` }),
  create: (data, opt) => placeSvc.post(data, opt),
  /** 整对象 PUT */
  update: (data, opt) => placeSvc.put(data, opt),
  remove: (id, opt) => placeSvc.delete({ id }, opt),
};

/** 门店号模板 SHOP_PAGE / 海报 POSTER / 桌贴 TABLE_STICKERS */
const contents = {
  list: (params, opt) => contentSvc.getList(params, opt),
  all: (params, opt) => contentSvc.getAll(params, opt),
  get: (id, opt) => contentSvc.get({ id }, opt),
  create: (data, opt) => contentSvc.post(data, opt),
  update: (data, opt) => contentSvc.put(data, opt),
  remove: (id, opt) => contentSvc.delete({ id }, opt),
};

/** 分组：TABLE 门店号分组 / SHOP_PAGE 模板分组 */
const catalogs = {
  all: (type, opt) => catalogSvc.getAll({ type, sort: 'order,desc' }, opt),
  get: (id, opt) => catalogSvc.get({ id }, opt),
  create: (data, opt) => catalogSvc.post(data, opt),
  update: (data, opt) => catalogSvc.put(data, opt),
  remove: (id, opt) => catalogSvc.delete({ id }, opt),
};

module.exports = {
  PLACE_TYPES,
  places,
  contents,
  catalogs,
  /** 加好友总开关：data 真值为开 */
  getSwitch: () => request({ url: SC_API.getStoreNumberStatusUrl, silent: true }).then((r) => !!(r && r.data)),
  setSwitch: (open) => request({ url: SC_API.setStoreNumberStatusUrl, method: 'GET', data: { open: !!open }, silent: true, retryOnTimeout: false }),
  licenseAccounts: (sellerId) => request({
    url: `${SC_API.sellers}/{sellerId}/licenses/list/active/account`, method: 'POST',
    data: { sellerId, corpid: sellerId, limit: 1000 }, silent: true,
  }),
  /** 新增门店趋势：data 为 JSON 字符串 [{month,shopcount,totalshopcount}] */
  shopStat: (sellerId, body) => request({
    url: `${SC_BASE}/sellers/${sellerId}/vinci_seller_shop_count_stat/statistics`, method: 'POST', data: body, silent: true,
  }).then((r) => {
    try { return JSON.parse((r && r.data) || '[]') || []; } catch (e) { return []; }
  }),
  /** 动态 */
  footprints: (params, opt) => footprintSvc.getList({ type: 'LOG', pageNum: 1, pageSize: 20, ...params }, opt),
  /** 员工：按企微 userid */
  staffsByWxUserIds: (wxUserids) => staffSvc.getList({ wxUserids, pageSize: 50 }),
  /** 服务端合成图片（D7：items 字段含义待后端确认，参数照旧） */
  picture: (data) => request({ url: `${BC_API.tools}/picture`, method: 'POST', data, silent: true }),
};
