/**
 * 客户 Tab 节点接口（docs/design/30-tab-customer/customer-architecture.md 第二节）
 * 源：taro-base/services/sc/member.ts、seller.ts（getCustomerData / getStatistics）、tc/orders、xc/miniapps
 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE, TC_API, XC_BASE } = require('./api');
const { APPID, FB_SELLER_ID } = require('../config/index');
const { getSession } = require('../utils/login');

const members = createService(SC_API.member);
const sellers = createService(SC_API.sellers);
const shops = createService(SC_API.shop);
const staffs = createService(SC_API.staffs);
const configs = createService(SC_API.configs);
const participants = createService(SC_API.participants);
const coupons = createService(SC_API.coupon);
const activities = createService(SC_API.activity);

const TAB_LIST_OPTIONS = { silent: true };
const FIRST_PAGE_TTL = 30000;
let cachedSession;
const firstPages = new Map();
const copy = (body) => body == null ? body : JSON.parse(JSON.stringify(body));

/** 只复用本次登录时刚取过的第一页，下拉、搜索和排序仍然发起请求。 */
async function loadTabPage(kind, params, reuse, fetch) {
  if (params.pageNum !== 1) return fetch();
  const session = getSession();
  if (cachedSession !== session) {
    firstPages.clear();
    cachedSession = session;
  }
  if (!session) return fetch();
  const key = JSON.stringify([kind, params]);
  const previous = firstPages.get(key);
  if (reuse && previous && previous.body && Date.now() - previous.savedAt < FIRST_PAGE_TTL) {
    return copy(previous.body);
  }
  if (reuse && previous && previous.pending) return previous.pending.then(copy);

  const entry = {};
  firstPages.delete(key);
  firstPages.set(key, entry);
  if (firstPages.size > 8) firstPages.delete(firstPages.keys().next().value);
  try {
    entry.pending = fetch();
    const body = await entry.pending;
    if (getSession() === session && firstPages.get(key) === entry && body && Array.isArray(body.data)) {
      entry.body = copy(body);
      entry.savedAt = Date.now();
    }
    return body;
  } catch (error) {
    if (firstPages.get(key) === entry) firstPages.delete(key);
    throw error;
  } finally {
    entry.pending = null;
  }
}

/** JSON 字符串安全解析：失败 / 空返回 dft */
function parse(s, dft) {
  if (s == null || s === '') return dft;
  if (typeof s !== 'string') return s;
  try {
    const v = JSON.parse(s);
    return v == null ? dft : v;
  } catch (e) { return dft; }
}

/** SCRM 代理：POST fb/data，body {api, ...data}；返回体 data 为 JSON 字符串，这里解析后返回 */
async function scrm(api, data = {}, dft = null, opt = {}) {
  const res = await request({ url: SC_API.fb, method: 'POST', data: { ...data, api }, ...opt });
  return { message: res && res.message, data: parse(res && res.data, dft) };
}

/** 统计封装：POST /sc/v1/sellers/{id}/{api}/statistics，data 为 JSON 字符串 */
async function stat(sellerId, api, data = {}, dft = [], opt = {}) {
  const res = await request({ url: `${SC_BASE}/sellers/${sellerId}/${api}/statistics`, method: 'POST', data, ...opt });
  return parse(res && res.data, dft);
}

/** 添加渠道（ADD_WAY） */
const ADD_WAY = {
  0: '未知来源', 1: '扫描二维码', 2: '搜索手机号', 3: '名片分享', 4: '群聊', 5: '手机通讯录', 6: '微信联系人',
  7: '来自微信的添加好友申请', 8: '安装第三方应用时自动添加的客服人员', 9: '搜索邮箱', 201: '内部成员共享', 202: '管理员/负责人分配',
};

module.exports = {
  parse, scrm, stat, ADD_WAY,

  /* 客户 */
  listMembers: (params, opt) => members.getList(params, opt),
  listTabMembers: (params, reuse) => loadTabPage('members', params, reuse, () => members.getList(params, TAB_LIST_OPTIONS)),
  getMember: (id, opt) => members.get({ id }, opt),
  async putMember(member, opt) {
    const result = await members.put(member, opt);
    firstPages.clear();
    return result;
  },
  async deleteMember(id) {
    const result = await members.delete({ id });
    firstPages.clear();
    return result;
  },

  /* 画像附属 */
  listGroupChats: (params, opt) => activities.getList({ type: 'GROUP_CHAT', ...params }, opt),
  listParticipants: (thirdUnionId, pageNum = 1, pageSize = 3, opt) => participants.getList({ pageNum, pageSize, append: 'ACTIVITY', thirdUnionIds: thirdUnionId }, opt),
  listCoupons: (thirdUnionId, pageNum = 1, pageSize = 3, opt) => coupons.getList({ pageNum, pageSize, append: 'COUPON_MOLD_DETAIL', thirdUnionIds: thirdUnionId }, opt),
  /** 订单（原直连 vinci-api 改走请求层）；客户过滤字段见 D6 */
  listOrders: (params, opt) => request({ url: TC_API.orders, data: params, ...opt }),
  listTemplates: (params, opt) => configs.getList({ pageNum: 1, pageSize: 100, type: 'GROUP_CHAT_TEMPLATE', ...params }, opt),
  /** 企微 userid（逗号分隔）→ 员工档案，按 nickName 去重 */
  async staffsByWxIds(wxUserids) {
    const res = await staffs.getList({ wxUserids, status: 'ON', wxCpStatus: 1, pageNum: 1, pageSize: 100 });
    const out = [];
    (res.data || []).forEach((s) => { if (!out.some((u) => u.nickName === s.nickName)) out.push(s); });
    return out;
  },
  /** 小程序码（scene 方式，页面 onLoad 解析 options.scene） */
  qrcode: (page, scene) => request({
    url: `${XC_BASE}/miniapps/${APPID}/qr-codes/unlimit`, method: 'POST',
    data: { page, scene, query: `id=${scene}`, thirdAppId: APPID },
  }),

  /* 商户 */
  /** 服务商 / 普通商户列表；飞冰企业去掉 facilitatorId（看全部） */
  listSellers(params, facilitatorId, reuse) {
    const data = { wxMiniAppFbContactInstalled: true, append: 'wx_cp_statistics', ...params };
    if (facilitatorId && facilitatorId !== FB_SELLER_ID) data.facilitatorId = facilitatorId;
    return loadTabPage('sellers', data, reuse, () => sellers.getList(data, TAB_LIST_OPTIONS));
  },
  getSeller: (id) => request({ url: `${SC_BASE}/sellers/${id}`, data: { append: 'wx_cp_statistics' } }),
  countShops: (sellerId, params = {}) => shops.getList({ sellerId, pageNum: 1, pageSize: 1, ...params }, { silent: true }).then((r) => r.total || 0),
  countStaffs: (sellerId) => staffs.getList({ sellerId, pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0),
};
