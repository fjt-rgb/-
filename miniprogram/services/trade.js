/**
 * 交易节点接口（docs/design/50-tab-manage/3-offline/12-trade/trade-architecture.md 第二节）
 * 原页面内裸调 wx.request + 自选 token → 统一请求层；金额一律分
 */
const { request, createService } = require('../utils/request');
const { TC_API, SC_API } = require('./api');
const { CORPID } = require('../config/index');
const { getSellerIdSync } = require('../utils/login');

const orderSvc = createService(TC_API.orders);
const footprintSvc = createService(SC_API.footprints);

/** 原 order-list 非企微分支写死的平台门店 id（应移入 config，见报告） */
const PLATFORM_SHOP_ID = require('../config/whitelist').platformShopId;

/** 订单状态 */
const STATUS = [
  { name: '全部类型', value: '' },
  { name: '待支付', value: 10 }, { name: '已取消', value: 11 }, { name: '超时取消', value: 12 },
  { name: '已部分支付', value: 20 }, { name: '已支付', value: 21 }, { name: '支付异常', value: 99 },
];
const statusName = (s) => { const f = STATUS.find((x) => x.value !== '' && String(x.value) === String(s)); return f ? f.name : ''; };

/** D3：列表固定只看 bizCode=701,501、source=204 */
const LIST_BASE = { bizCode: '701,501', source: 204, append: 'items,payments,fulfillment,address' };

function orderDayRange(day) {
  const start = new Date(`${day}T00:00:00+08:00`);
  return { createdTimeGe: start.toISOString(), createdTimeLt: new Date(start.getTime() + 86400000).toISOString() };
}

/** 分 → 「0.00」 */
function yuan(fen) {
  const n = Number(fen);
  return Number.isNaN(n) || fen == null ? '0.00' : (n / 100).toFixed(2);
}
function parseJSON(v, def) {
  if (v == null || v === '') return def;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return def; }
}

function orderTags(order) {
  const metadata = parseJSON(order.metadata, {}) || {};
  const tags = order.tags == null ? parseJSON(metadata.tagList, []) : order.tags;
  return Array.isArray(tags) ? tags.filter(Boolean) : [];
}

function isTradeTag(tag) {
  const metadata = parseJSON(tag.metadata, {}) || {};
  return !metadata.code || metadata.code === 'TRANSACTION_TAG';
}

module.exports = {
  orderDayRange,
  orderTags, isTradeTag,
  STATUS, statusName, yuan, parseJSON, PLATFORM_SHOP_ID,

  /** 订单列表：status shopId nameLike tagCode sort pageNum pageSize */
  list: (params, opt) => orderSvc.getList({ ...LIST_BASE, sellerId: getSellerIdSync(), sort: 'createdTime,desc', ...params }, opt),
  async listTagged(params, tags, opt) {
    const ids = new Set(tags.map((tag) => String(tag.eid || tag.id || '')).filter(Boolean));
    if (!ids.size) return [];
    const result = await orderSvc.getAll({ ...LIST_BASE, sellerId: getSellerIdSync(), ...params }, opt);
    return (result.data || []).filter((order) =>
      orderTags(order).some((tag) => isTradeTag(tag) && ids.has(String(tag.eid || tag.id || ''))));
  },
  /** 订单数（首页） */
  count: (params = {}, opt) => orderSvc.getList({ ...LIST_BASE, sellerId: getSellerIdSync(), pageNum: 1, pageSize: 1, ...params }, opt).then((r) => r.total || 0),
  /** D3：单条接口 */
  get: (id, opt) => orderSvc.get({ id, append: 'items,payments,address' }, opt),
  /** D3：订单打标签保存接口待后端确认，暂按整单 PUT /tc/v1/orders/{id} */
  saveTags: (order, tags, opt) => orderSvc.put({ id: order.id, tags }, opt),

  /** 订单中心：type=corp 本企业已支付采购单；否则我的订单（A1） */
  purchaseOrders: (params, corp, opt) => {
    const base = { sort: 'createdTime,desc', append: 'items,payments,fulfillment,address', bizCode: 803, status: 21, ...params };
    if (corp) return orderSvc.getList({ ...base, sellerId: getSellerIdSync() }, opt);
    return request({ url: TC_API.myOrders, data: { ...base, shopId: PLATFORM_SHOP_ID, sellerId: CORPID }, ...opt });
  },

  /** 动态：订单 VINCI_TC_ORDER */
  footprints: (targetId = '', opt) => footprintSvc.getList({ type: 'LOG', pageNum: 1, pageSize: 50, targetType: 'VINCI_TC_ORDER', targetId }, opt),
};
