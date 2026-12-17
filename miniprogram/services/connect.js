/**
 * 互联 Tab 与互联活动接口（docs/design/20-tab-connect/connect-architecture.md 第二节）
 * 来源：taro-base services sc/sellerSpace、sc/activity、sc/myActivity、mc/activity、sc/partners、cc/contents、xc/miniapps、bc/configs
 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE, SC_BASE_V3, MC_API, CC_API, BC_API, XC_BASE } = require('./api');
const { APPID } = require('../config/index');

const spaces = createService(SC_API.sellerSpace);
const scActivity = createService(SC_API.activity);
const mcActivity = createService(MC_API.activity);
const partners = createService(SC_API.partners);
const ccContents = createService(CC_API.contents);
const scContents = createService(SC_API.contents);
const catalogs = createService(SC_API.catalog);
const shops = createService(SC_API.shop);

/** 五类联盟（type 为后端枚举，EXCHANFGE 为原拼写） */
const ALLIANCE_TYPES = [
  { type: 'STARMAP_ALLIANCE', name: '星图联盟', desc: '达人探店机构合作', icon: 'https://fbbc.cdn.bcebos.com/20240510/a31e5187b6284d97a42dace0baa645df.png' },
  { type: 'EXCHANFGE_ALLIANCE', name: '换量联盟', desc: '私域流量换量合作', icon: 'https://fbbc.cdn.bcebos.com/20240510/fe7bf543fd96444c85cdc70211deeb78.png' },
  { type: 'CITIES_ALLIANCE', name: '城市联盟', desc: '城市业务拓展合作', icon: 'https://fbbc.cdn.bcebos.com/20240510/994c26d03e0343d892b6beca626009e7.png' },
  { type: 'TIKTOK_ALLIANCE', name: '抖音联盟', desc: '抖音推广合作联盟', icon: 'https://fbbc.cdn.bcebos.com/20240513/8102cfa792054aea9c839806731dccd2.png' },
  { type: 'PROCUREMENT_ALLIANCE', name: '采购联盟', desc: '集采合作联盟', icon: 'https://feibingassets.cdn.bcebos.com/common/%E8%BE%BE%E4%BA%BA%E6%A6%9C.png' },
];

/** 微信小店（互联商城跳转目标）。TODO：architecture 要求集中到 config/whitelist.js，该文件为共享文件，待统一迁移 */
const WECHAT_SHOP = { appId: 'wxc17dfd8b26d3a833', path: 'pages/store-home/store-home' };

module.exports = {
  ALLIANCE_TYPES,
  WECHAT_SHOP,

  /* ---------- 联盟（spaces） ---------- */
  listSpaces: (params, opt) => spaces.getList(params, opt),
  createSpace: (data) => spaces.post(data),

  /* ---------- 互联活动 ---------- */
  /** mc 读：详情 / 基本信息 / 招商计划 */
  getActivity: (id, opt) => mcActivity.get({ id }, opt),
  /** sc v2 读写：新建 / 编辑 */
  getActivityForEdit: (id) => scActivity.get({ id }),
  createActivity: (data) => scActivity.post(data),
  updateActivity: (data) => scActivity.put(data),
  /** 发起方改状态 */
  changeActivityStatus: (activity, status) => request({ url: `${SC_API.myActivity}/${activity.id}`, method: 'PUT', data: { ...activity, status } }),
  deleteActivity: (id) => request({ url: `${MC_API.activity}/by/${id}`, method: 'DELETE' }),
  setActivityMetadata: (id, key, value) => request({ url: `${MC_API.activity}/${id}/metadata`, method: 'POST', data: { id, key, value }, retryOnTimeout: false }),

  /* ---------- 加入关系（partners） ---------- */
  /** 当前企业名下 */
  listPartners: (params, opt) => partners.getList(params, opt),
  /** 指定企业名下（身份判定用活动发起企业） */
  listPartnersOf: (sellerId, params, opt) => request({ url: `${SC_BASE}/sellers/${sellerId}/partners`, data: params, ...(opt || {}) }),
  applyJoin: (activitySellerId, data) => request({ url: `${SC_BASE}/sellers/${activitySellerId}/partners`, method: 'POST', data }),
  setPartnerMetadata: (id, key, value) => request({ url: `${SC_API.partners}/${id}/metadata`, method: 'POST', data: { id, key, value } }),
  setPartnerMetadataOf: (sellerId, id, key, value) => request({ url: `${SC_BASE}/sellers/${sellerId}/partners/${id}/metadata`, method: 'POST', data: { id, key, value, sellerId } }),
  listPartnersV3: (params, opt) => request({ url: `${SC_BASE_V3}/partners`, data: params, ...(opt || {}) }),

  /* ---------- 内容（学堂、报备） ---------- */
  listContents: (params, opt) => ccContents.getList(params, opt),
  getContent: (id, opt) => ccContents.get({ id }, opt),
  putContent: (data) => ccContents.put(data),
  setContentMetadata: (id, key, value) => request({ url: `${CC_API.contents}/${id}/metadata`, method: 'POST', data: { key, value } }),
  createReport: (data) => scContents.post(data, { retryOnTimeout: false }),
  updateReport: (data) => scContents.put(data),

  /* ---------- 其它 ---------- */
  listProducts: (params, opt) => request({ url: SC_API.productsPlatform, data: params, ...(opt || {}) }),
  listShops: () => shops.getList({ pageNum: 1, pageSize: 999 }),
  listCatalogs: (type) => catalogs.getList({ pageNum: 1, pageSize: 999, sort: 'order,desc', type }),
  getSeller: (id, opt) => request({ url: `${SC_API.sellers}/${id}`, ...(opt || {}) }),
  /** 小程序码 scene → 参数串 */
  getSceneConfig: (scene) => request({ url: `${BC_API.configs}/${scene}`, silent: true }),
  /** 生成邀请小程序码，返回图片 URL */
  createInviteCode: async (query) => {
    const res = await request({
      url: `${XC_BASE}/miniapps/${APPID}/qr-codes/unlimit`, method: 'POST',
      data: { thirdAppId: APPID, page: 'subpages/connect/connect-detail/index', query },
    });
    return res && res.data && res.data.url;
  },
  /** 企业首次进入标记（与首页同一接口） */
  markInitApp: (sellerId, list) => request({ url: `${SC_BASE}/sellers/${sellerId}/metadata/initApp`, method: 'PUT', data: list, silent: true }),
};
