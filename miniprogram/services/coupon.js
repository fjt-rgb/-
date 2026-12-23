/**
 * 卡券节点接口（docs/design/50-tab-manage/4-online/15-coupon/coupon-architecture.md 第二节）
 * 原 taro-base/services/sc/couponMolds.ts、sc/coupon；原生 services/workspace/couponActivity
 * 金额一律分；折扣 0–100（80 = 8 折）；getLimit=1、dailyLimit=-1 固定
 */
const { createService, request } = require('../utils/request');
const { SC_API, MC_API } = require('./api');
const { toast } = require('../utils/util');

const moldSvc = createService(SC_API.couponMolds);
const couponSvc = createService(SC_API.coupon);
const shopSvc = createService(SC_API.shop);
const footprintSvc = createService(SC_API.footprints);

/** 筛选用类型；可创建的只有现金券 / 折扣券 */
const TYPES = [
  { name: '所有类型', value: '' }, { name: '现金券', value: 'CASH' }, { name: '折扣券', value: 'DISCOUNT' },
  { name: '兑换券', value: 'EXCHANGE' }, { name: '商品券', value: 'PRODUCT' }, { name: '三方券', value: 'THIRD' },
];
const SCENES = { CONSUME: '买单', DINE: '点餐', TAKEOUT: '外卖' };
const DEFAULT_IMG = 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%9B%BE%E7%89%87_list_2.png';

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const day = (t) => { if (!t) return ''; const d = new Date(t); return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function parseJSON(v, def) {
  if (v == null || v === '') return def;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return def; }
}
const typeName = (t) => { const f = TYPES.find((x) => x.value && x.value === t); return f ? f.name : ''; };
/** 分 → 元，去掉多余的 0 */
const yuan = (fen) => { const n = Number(fen) || 0; return String(Number((n / 100).toFixed(2))); };

/** 有效期文案（原生 couponList changeNetDataToLocalData） */
function validity(m) {
  if (m.expireType === 'FIX_DAYS' && m.fixedBeginTerm) return `领取后${m.fixedBeginTerm}天生效，${m.fixedTerm}天有效期`;
  if (m.expireType === 'FIX_DAYS') return `领取后${m.fixedTerm}天有效`;
  if (m.startTime || m.endTime) return `${day(m.startTime)}至${day(m.endTime)}`;
  return '';
}

/** 券模板 → 卡片展示字段 */
function decorate(m) {
  const meta = m.metadata || {};
  const left = (Number(m.quantity) || 0) - (Number(m.usedQuantity) || 0);
  return {
    id: m.id,
    raw: m,
    name: m.name,
    type: m.type,
    typeName: m.typeName || typeName(m.type),
    face: m.type === 'DISCOUNT' ? String((Number(m.discount) || 0) / 10) : yuan(m.reduceFee),
    cond: Number(m.leastFee) ? `满${yuan(m.leastFee)}元可用` : '无门槛',
    validity: validity(m),
    scenes: (parseJSON(meta.scene, []) || []).map((s) => SCENES[s] || s).filter(Boolean),
    shops: (m.shops || []).map((s) => s.name).filter(Boolean),
    quantity: Number(m.quantity) || 0,
    left,
    description: m.description || '',
    createdTime: m.createdTime,
  };
}

module.exports = {
  TYPES, SCENES, DEFAULT_IMG, typeName, yuan, validity, decorate, parseJSON, day,

  molds: {
    /** pageNum pageSize type name shopId tagCode catalogId */
    list: (params, opt) => moldSvc.getList(params, opt),
    count: (params = {}, opt) => moldSvc.getList({ ...params, pageNum: 1, pageSize: 1 }, opt).then((r) => r.total || 0),
    get: (id, opt) => moldSvc.get({ id }, opt),
    create: (data, opt) => moldSvc.post(data, opt),
    /** 更新库存、标签等卡券配置。 */
    update: (data, opt) => moldSvc.put(data, opt),
    /**
     * 改分组：必须走 MC 接口（原 taro-base/services/mc/couponMolds）。
     * SC 的 PUT /sc/v1/.../coupon-molds/{id} 会静默丢弃 catalogs（不报错、不落库），
     * 走 SC 时「添加卡券」永远不生效 → 组内一直查不到。
     */
    async moveToCatalog(id, catalog) {
      const { data } = await request({ url: `${MC_API.couponMolds}/${encodeURIComponent(id)}`, method: 'PUT', data: { id, catalogs: [catalog] } });
      const cats = data && Array.isArray(data.catalogs) ? data.catalogs : null;
      if (cats && !cats.some((item) => item.id === catalog.id)) {
        const message = '卡券分组保存失败，请重试';
        toast(message);
        throw new Error(message);
      }
      return data;
    },
  },
  /** 兑换券：status=NORMAL|CONSUMED moldId=- userId */
  listCoupons: (params, opt) => couponSvc.getList({ sort: 'createdTime,desc', moldId: '-', append: 'COUPON_MOLD_DETAIL', ...params }, opt),
  getShop: (id, opt) => shopSvc.get({ id }, opt),
  /** 动态：券模板 sellerCouponMold */
  footprints: (targetId = '', opt) => footprintSvc.getList({ type: 'LOG', pageNum: 1, pageSize: 50, targetType: 'sellerCouponMold', targetId }, opt),
};
