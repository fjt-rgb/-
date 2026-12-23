/**
 * 门店节点接口与工具（docs/design/50-tab-manage/3-offline/08-shop/shop-architecture.md）
 * 原 taro-base services/sc/shop · bc/tag · sc/tags-sc · sc/catalogs · sc/configs · sc/coupon · sc/seller(statistics)
 * 门店 PUT 一律「取全量 → classify.merge → PUT」（D17：后端确认局部更新前按全量写）
 */
const { request, createService } = require('../utils/request');
const { SC_API, BC_API, CC_API, SC_BASE, XC_BASE } = require('./api');
const { getSellerIdSync } = require('../utils/login');
const { getStaffPosition } = require('../utils/seller');
const { APPID } = require('../config/index');
const staffSvc = require('./staff');

const shops = createService(SC_API.shop);
const tagsSc = createService(SC_API.tags);
const tagsBc = createService(BC_API.tag);
const catalogs = createService(SC_API.catalog);
const configs = createService(SC_API.configs);
const coupons = createService(SC_API.coupon);
const couponsPlatform = createService(SC_API.couponsPlatform);
const ccContents = createService(CC_API.contents);
const staffs = createService(SC_API.staffs);
const footprints = createService(SC_API.footprints);
const activities = createService(SC_API.activity);
const bcConfigs = createService(BC_API.configs);

const A = 'https://feibingassets.cdn.bcebos.com';
const F = 'https://fbbc.cdn.bcebos.com';

/** 内置门店类型（原 constants/typeList shopTypeListDefault；O2O 组为占位类型，选择页不展示） */
const SHOP_TYPE_GROUPS = [
  {
    name: '零售', id: '8w14m3c4bizz2xddswghu7cm', sys: true,
    children: [
      { name: '实体店铺', type: 'RESTAURANT', icon: `${A}/images/connect/%E9%A4%90%E9%A5%AE.png` },
      { name: '商城店铺', type: 'MALL', icon: `${A}/images/connect/%E7%94%B5%E5%95%86.png` },
      { name: '知识店铺', type: 'KNOWLEDGE', icon: `${A}/images/connect/%E7%9F%A5%E8%AF%86%E5%BA%93.png` },
    ],
  },
  {
    name: '电商', id: 'm5xzr22orexuhq2dx1q9ib9i', sys: true,
    children: [
      { name: '微信小店', type: 'INSPECT_WXXD', icon: `${F}/20250616/8b530aaf5d784aab865bd6681ae3e8b2.png` },
      { name: '京东店铺', type: 'INSPECT_JD', icon: `${F}/20250616/6420fa4dd77c4c72b7c0cfd87c4c2e7f.png` },
      { name: '淘宝店铺', type: 'INSPECT_TB', icon: `${F}/20250616/66d42b2f91a04944ad7dbfd1cc612053.png` },
      { name: '天猫店铺', type: 'INSPECT_TM', icon: `${F}/20250616/f0aaad19a7bb47b1a6df8f8394756121.png` },
      { name: '拼多多店铺', type: 'INSPECT_PDD', icon: `${F}/20250616/ce5f7b88eb3548839845786690821959.png` },
      { name: '抖音店铺', type: 'INSPECT_DY', icon: `${F}/20250616/826676962e8f4a3ca20eab5756842eee.png` },
    ],
  },
];

/** 类型名映射表（原详情只认 6 个，电商与自定义显示为空 → 统一一张表） */
const BUILTIN_TYPES = [{ name: '微信小店', type: 'WECHAT_STORE' }, { name: '服务站', type: 'SERVICE_STATION' }]
  .concat(...SHOP_TYPE_GROUPS.map((g) => g.children));

/** 三方平台（原 config/let ShopTempleteOptions） */
const PLATFORMS = [
  { code: '1', name: '大众点评门店', background: '#FF6633', avatar: 'https://www.dpfile.com/app/node-content-web/client/media/dpicon-notitle.13d8819e.png' },
  { code: '2', name: '抖音门店', background: '#201C1D', avatar: 'https://p8.itc.cn/q_70/images03/20231229/837d3c121aa445d2a6ed35505d029f8f.png' },
  { code: '3', name: '快手门店', background: '#FE4907', avatar: 'https://img1.baidu.com/it/u=3265574172,3605276168&fm=253&fmt=auto&app=138&f=JPEG?w=500&h=501' },
  { code: '4', name: '美团外卖门店', background: '#FCC100', avatar: 'https://x0.ifengimg.com/res/2020/3478E2197A8E694E50F82DE98A8AF98751774744_size24_w640_h640.jpeg' },
  { code: '5', name: '饿了么门店', background: '#0096FD', avatar: 'https://p7.itc.cn/q_70/images03/20200809/81aca1eef7d64789903f6bdf6a78daf5.jpeg' },
  { code: '6', name: '小红书门店', background: '#F30A0C', avatar: 'https://img1.baidu.com/it/u=3306421877,561137471&fm=253&fmt=auto&app=138&f=JPEG?w=500&h=500' },
  { code: '7', name: '高德门店', background: '#2B9EE5', avatar: 'https://pic2.zhimg.com/v2-ac89cd4c25b950d2575f80dd6398df92_im.jpg' },
];

const STATUS_NAME = { STASH: '预存', UNAUDITED: '待审核', PUBLISHED: '正常', CLOSED: '已关闭', DELETED: '已删除', TRASHED: '下架', TERMINATION: '终止合作' };

/** 安全解析 JSON 串，失败返回 fallback */
function parseJSON(v, fallback) {
  if (v == null || v === '') return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

const tagKey = (t) => (t && (t.id || t.eid)) || '';

/**
 * shopClassify：门店五类归类混存三处，任何一类的修改只替换自己那一类（架构文档第二节）
 * shopTags(tags·SHOP_TAG) · orgNodes(tags·metadata.grade) · groupTags(tags·GROUP_TAG 只保留) · customTag(customTags[0]) · gridId(metadata.shopGridId)
 */
const classify = {
  read(shop = {}) {
    const tags = shop.tags || [];
    const md = (t) => t.metadata || {};
    const shopTags = tags.filter((t) => md(t).code === 'SHOP_TAG');
    const orgNodes = tags.filter((t) => md(t).grade && md(t).code !== 'SHOP_TAG' && md(t).code !== 'GROUP_TAG')
      .sort((a, b) => Number(md(a).grade) - Number(md(b).grade));
    const groupTags = tags.filter((t) => md(t).code === 'GROUP_TAG');
    const others = tags.filter((t) => !shopTags.includes(t) && !orgNodes.includes(t) && !groupTags.includes(t));
    return {
      shopTags, orgNodes, groupTags, others,
      customTag: (shop.customTags || [])[0] || null,
      gridId: (shop.metadata && shop.metadata.shopGridId) || '',
    };
  },
  /**
   * patch: { shopTags?, orgNodes?, customTag?(null 清空), gridId?, members?, admins?, fields? }
   * 成员：管理员 ⊆ 成员（setMembers 时 wxStaffs = wxStaffs ∩ members）
   */
  merge(shop, patch = {}) {
    const r = classify.read(shop);
    const has = (k) => Object.prototype.hasOwnProperty.call(patch, k);
    const shopTags = has('shopTags') ? patch.shopTags.map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'SHOP_TAG' } })) : r.shopTags;
    const orgNodes = has('orgNodes') ? patch.orgNodes : r.orgNodes;
    const out = { ...shop, ...(patch.fields || {}) };
    out.tags = [...r.others, ...r.groupTags, ...orgNodes, ...shopTags];
    if (has('customTag')) out.customTags = patch.customTag ? [patch.customTag] : [];
    if (has('gridId')) out.metadata = { ...(out.metadata || {}), shopGridId: patch.gridId || '' };
    if (has('members') || has('admins')) {
      const members = has('members') ? patch.members : (shop.wxEmployees || []);
      const ids = new Set(members.map((m) => m.id));
      const admins = (has('admins') ? patch.admins : (shop.wxStaffs || [])).filter((s) => ids.has(s.id));
      out.wxEmployees = members;
      out.wxStaffs = admins;
    }
    return out;
  },
  /** 架构路径显示名 */
  orgText(shop, sep = '-') { return classify.read(shop).orgNodes.map((t) => t.name).join(sep); },
  tagKey,
};

/** 跨企业门店：fixSellerId 为空回落当前企业 */
const sid = (fixSellerId) => (fixSellerId && fixSellerId !== 'undefined' ? fixSellerId : getSellerIdSync());

/** 统计 POST /sc/v1/sellers/{id}/{api}/statistics，data 为 JSON 串时解析 */
async function stat(api, data = {}, sellerId) {
  const res = await request({ url: `${SC_BASE}/sellers/${sid(sellerId)}/${api}/statistics`, method: 'POST', data, silent: true });
  return parseJSON(res && res.data, null);
}

/** 统计结果统一为数组：既有 [..] 也有 {list:[..]} 两种形态 */
function rows(d) { return Array.isArray(d) ? d : ((d && d.list) || []); }
async function statRows(api, data, sellerId) { return rows(await stat(api, data, sellerId)); }

let typeCache = null;

const api = {
  SHOP_TYPE_GROUPS, BUILTIN_TYPES, PLATFORMS, STATUS_NAME, classify, parseJSON, stat, statRows, sid,
  shopCustomerStats: (data, sellerId) => statRows('shop-customers', data, sellerId),

  /** 仅管理员（picker 除外）；非管理员返回 false */
  async isAdmin() { return (await getStaffPosition().catch(() => '')) === 'ADMIN'; },

  // ---- 门店 ----
  list: (params, opt) => shops.getList(params, opt),
  listAll: (params, opt) => shops.getAll(params, opt),
  get: (id, fixSellerId, opt) => request({ url: `${SC_API.shop}/${id}`, data: { sellerId: sid(fixSellerId) }, ...(opt || {}) }),
  recordMiniAppQrVisit: (id, fixSellerId) => request({
    url: `${SC_BASE}/sellers/${sid(fixSellerId)}/shops/${id}/miniapp-qr-visits`,
    method: 'POST',
    silent: true,
    retryOnTimeout: false,
  }),
  create: (data) => shops.post(data, { retryOnTimeout: false }),
  update: (data, fixSellerId) => request({ url: `${SC_API.shop}/${data.id}`, method: 'PUT', data: fixSellerId ? { ...data, sellerId: sid(fixSellerId) } : data }),
  remove: (id, opt) => shops.delete({ id }, opt),
  count: (params) => request({ url: `${SC_API.shop}/count`, data: params }),
  countByLocation: () => request({ url: `${SC_API.shop}/count/by/location` }),
  /** 取全量 → 合并 → PUT；patch 为 classify.merge 的入参或函数 (shop)=>shop */
  async save(id, patch, fixSellerId) {
    const { data } = await api.get(id, fixSellerId);
    const next = typeof patch === 'function' ? patch(data) : classify.merge(data, patch);
    await api.update(next, fixSellerId);
    return next;
  },

  /** 门店类型（内置 + SHOP_TYPE_MANAGE 自定义），会话内缓存 */
  async types(force) {
    if (typeCache && !force) return typeCache;
    const res = await ccContents.getAll({ type: 'SHOP_TYPE_MANAGE', status: 'PUBLISHED' }, { silent: true }).catch(() => ({ data: [] }));
    const custom = (res.data || []).map((c) => ({ name: c.title, type: c.id, custom: true, content: c }));
    typeCache = BUILTIN_TYPES.concat(custom);
    return typeCache;
  },
  typeName(types, type) { const t = (types || BUILTIN_TYPES).find((x) => x.type === type); return t ? t.name : ''; },
  getContent: (id) => ccContents.get({ id }),

  // ---- 归类：标签 / 架构 / 分组（sc 查，bc 增删改）----
  getTag: (id) => tagsSc.get({ id }),
  listTags: (params, opt) => tagsSc.getList(params, opt),
  listTagsAll: (params, opt) => tagsSc.getAll(params, opt),
  createTag: (data) => tagsBc.post(data),
  updateTag: (data) => tagsBc.put(data),
  deleteTag: (id) => tagsBc.delete({ id }),
  listCustomGroups: () => request({ url: BC_API.tag, data: { type: 'CUSTOM_TAG', onlyTop: true, pageNum: 1, pageSize: 200 } }),

  // ---- 网格 / 点位分组（catalogs）----
  listCatalogs: (type, opt) => catalogs.getAll({ type }, opt),
  getCatalog: (id) => catalogs.get({ id }),
  createCatalog: (data) => catalogs.post(data),
  updateCatalog: (data) => catalogs.put(data),
  deleteCatalog: (id) => catalogs.delete({ id }),

  // ---- 员工 / 动态 / 小程序码 ----
  staffCount: () => staffs.getList({ status: 'ON', pageNum: 1, pageSize: 1 }, { silent: true }),
  /**
   * 成员档案：按企微 userid 取员工档案，返回 { [wxUserid]: { avatar, realName } }
   * 门店成员 id 就是企微 userid（选人 / 通讯录都是），档案头像与真实姓名由企微同步
   */
  staffProfiles: (wxUserids) => staffSvc.profiles(wxUserids),
  footprints: (targetType, targetId = '', pageSize = 20) => footprints.getList({ type: 'LOG', pageNum: 1, pageSize, targetType, targetId }, { silent: true }),
  sceneQuery: (scene) => bcConfigs.get({ id: scene }),

  // ---- 激活码 ----
  listCoupons: (params) => coupons.getList({ moldId: '-', status: 'NORMAL', sort: 'createdTime,desc', ...params }),
  /** 核销激活码得 certId（D18：先核销再建店） */
  async activateCode(code) {
    const { data } = await couponsPlatform.getList({ code });
    const c = (data || [])[0];
    if (!c) throw { message: '激活码无效' };
    try {
      const res = await request({ url: `${SC_API.couponsPlatform}/${c.id}/activate/sellers/${getSellerIdSync()}`, method: 'PUT', retryOnTimeout: false });
      return res.data || {};
    } catch (error) {
      if (error && error.message === 'timeout') throw { ...error, message: 'timeout', redemptionUncertain: true };
      throw error;
    }
  },

  // ---- 裂变群 ----
  listJoinWays: (params, opt) => configs.getList({ type: 'GROUP_CHAT_JOIN_WAY', ...params }, opt),
  getJoinWay: (id) => configs.get({ id }),
  deleteJoinWay: (id, opt) => configs.delete({ id }, opt),
  createJoinWay: (data) => request({ url: `${SC_API.configs}/chat/add/join/way`, method: 'POST', data }),
  updateJoinWay: (id, data) => request({ url: `${SC_API.configs}/chat/${id}/update/join/way`, method: 'POST', data }),
  getActivity: (id) => activities.get({ id }, { silent: true }),
  /** 裂变群配置解析：二维码、群名、种子群 id、门店 id、状态 */
  parseJoinWay(item) {
    const md = item.metadata || {};
    const res = parseJSON(md.configRes, {}) || {};
    const src = parseJSON(md.configSource, {}) || {};
    const val = parseJSON(item.value, {}) || {};
    const jw = res.join_way || {};
    const vj = val.join_way || {};
    return {
      id: item.id,
      configId: item.key,
      qrCode: jw.qr_code || '',
      link: md.qrCode || '',
      roomBaseName: jw.room_base_name || vj.room_base_name || '-',
      roomBaseId: vj.room_base_id || '',
      remark: vj.remark || '',
      chatId: (vj.chat_id_list || [])[0] || '',
      chatIdList: vj.chat_id_list || [],
      shopId: src.shopId || md.shopId || '',
      closed: !!md.errCode,
      createdTime: item.createdTime,
    };
  },

  /** 小程序码：返回图片 URL */
  async qrcode(path) {
    const [page, query = ''] = path.split('?');
    const res = await request({ url: `${XC_BASE}/miniapps/${APPID}/qr-codes/unlimit`, method: 'POST', data: { page, query, thirdAppId: APPID } });
    return (res.data && res.data.url) || '';
  },
};

module.exports = api;
