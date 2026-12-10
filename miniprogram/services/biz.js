/**
 * 商务中心节点接口（docs/design/50-tab-manage/1-security/04-business/biz-architecture.md 第二节），全部只读。
 */
const { request, createService } = require('../utils/request');
const { SC_API } = require('./api');
const { FB_SELLER_ID } = require('../config/index');

const sellers = createService(SC_API.sellers);
const coupons = createService(SC_API.coupon);
const contents = createService(SC_API.contents);
const shops = createService(SC_API.shop);

const DAY = 864e5;

/** 平台企业（可看全部企业列表）；原写死在页面里。TODO：建议移到 config/whitelist.js（共享文件，本节点不改） */
const isPlatform = (sellerId) => sellerId === FB_SELLER_ID;

/** 企业列表公共参数；平台企业不带 facilitatorId */
function sellerParams({ type, nameLike, sort, pageNum, pageSize, facilitatorId }) {
  const p = { wxMiniAppFbContactInstalled: true, append: 'wx_cp_statistics', sort: sort || 'createdTime,desc', pageNum, pageSize };
  if (type) p.type = type;
  if (nameLike) p.nameLike = nameLike;
  if (facilitatorId) p.facilitatorId = facilitatorId;
  return p;
}

/** 席位（coupons moldId='-'）；D15：空闲 = NORMAL，已使用 = CONSUMED */
function seatParams({ status, nameLike, pageNum, pageSize }) {
  const p = { moldId: '-', sort: 'createdTime,desc', pageNum, pageSize };
  if (status) p.status = status;
  if (nameLike) p.nameLike = nameLike;
  return p;
}

module.exports = {
  isPlatform,

  /** 企业列表 / 计数 */
  listSellers: (q) => sellers.getList(sellerParams(q)),
  countSellers: (q) => sellers.getList(sellerParams({ ...q, pageNum: 1, pageSize: 1 }), { silent: true }).then((r) => r.total || 0),

  /** 互通账号 7 天内到期数：区间 [现在, 现在+7天]（原区间颠倒） */
  dueCount: () => {
    const now = Date.now();
    return request({
      url: `${SC_API.sellers}/{sellerId}/accounts`,
      data: { type: 'WX_CP', metadataKey: 'accountType', metadataValue: 2, qwExpireGte: now, qwExpireLte: now + 7 * DAY, pageNum: 1, pageSize: 1 },
      silent: true,
    }).then((r) => r.total || 0);
  },

  /** 席位 */
  listSeats: (q) => coupons.getList(seatParams(q)),
  countSeats: (status) => coupons.getList(seatParams({ status, pageNum: 1, pageSize: 1 }), { silent: true }).then((r) => r.total || 0),

  /** 门店按月统计 [{month, shopcount, totalshopcount}] */
  shopCountStat: async (sellerId) => {
    const res = await request({ url: `${SC_API.sellers}/${sellerId}/vinci_seller_shop_count_stat/statistics`, method: 'POST', data: { dateType: 7 }, silent: true });
    try { return typeof res.data === 'string' ? JSON.parse(res.data || '[]') : (res.data || []); } catch (e) { return []; }
  },

  /** 退款申请（contents REFUND_REQUEST） */
  listRefunds: ({ status, nameLike, pageNum, pageSize }) => {
    const p = { type: 'REFUND_REQUEST', pageNum, pageSize };
    if (status) p.status = status;
    if (nameLike) p.nameLike = nameLike;
    return contents.getList(p);
  },

  /** 目标企业的店铺（请求层用 data.sellerId 替换路径） */
  listShops: ({ sellerId, nameLike, type, provinceCode, wxTagIds, pageNum, pageSize }) => {
    const p = { sellerId, pageNum, pageSize };
    if (nameLike) p.nameLike = nameLike;
    if (type) p.type = type;
    if (provinceCode) p.provinceCode = provinceCode;
    if (wxTagIds) p.wxTagIds = wxTagIds;
    return shops.getList(p);
  },
  /** 区域格子：type 0 城市 · 1 战区 · 2 自定义 → [{id, name, metadata.count}] */
  shopRegions: ({ sellerId, type }) => shops.at('/count', { sellerId, type }, { silent: true }),
};
