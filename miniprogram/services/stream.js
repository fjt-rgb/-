/**
 * 上下游接口（docs/design/50-tab-manage/2-collab/05-stream/stream-architecture.md 第二节）
 * 来源：taro-base services sc/sellerSpace、sc/seller、sc/catalogs、sc/contents、sc/footprints、sc/member、sc/clues、sc/opportunity
 */
const { request, createService } = require('../utils/request');
const { SC_API } = require('./api');
const { getSellerId } = require('../utils/seller');
const { FB_SELLER_ID } = require('../config/index');

const spaces = createService(SC_API.sellerSpace);
const sellers = createService(SC_API.sellers);
const catalogs = createService(SC_API.catalog);
const contents = createService(SC_API.contents);
const footprints = createService(SC_API.footprints);
const members = createService(SC_API.member);
const clues = createService(SC_API.clues);
const opportunity = createService(SC_API.opportunity);

/** 五种联盟类型：上下游一侧一律排除（D11） */
const ALLIANCE_TYPES = ['STARMAP_ALLIANCE', 'EXCHANFGE_ALLIANCE', 'CITIES_ALLIANCE', 'TIKTOK_ALLIANCE', 'PROCUREMENT_ALLIANCE'];
const ICON_TYPE = 'https://feibingassets.cdn.bcebos.com/icon/%E4%BC%81%E5%BE%AE.svg';
/** 内置上下游类型（原 STREAM_OPTIONS） */
const BUILTIN_GROUPS = [
  { name: '零售网络', children: [{ id: 'STREAM_JOIN', name: '加盟上下游', icon: ICON_TYPE }] },
  { name: '供应网络', children: [{ id: 'STREAM_SUPPLY', name: '供应上下游', icon: ICON_TYPE }] },
];
const STAGES = [
  { value: 'INTERNDED_MERCHANTS', label: '意向商户' },
  { value: 'FORMAL_SIGNING', label: '正式签约' },
  { value: 'OPENED_STORE', label: '已开店' },
];

/** D11：后端不支持 notTypes，按 metadata.isUnion / type 过滤当前页 */
function dropUnion(res) {
  const data = (res.data || []).filter((s) => !(s.metadata && s.metadata.isUnion === 'yes') && !ALLIANCE_TYPES.includes(s.type));
  return { ...res, data };
}

/** 商家列表基础参数：白名单企业不带服务商过滤（原写死企业 id，改读 config） */
async function sellerBase() {
  const sellerId = await getSellerId();
  const p = { wxMiniAppFbContactInstalled: true, append: 'wx_cp_statistics' };
  if (sellerId !== FB_SELLER_ID) p.facilitatorId = sellerId;
  return p;
}

module.exports = {
  ALLIANCE_TYPES, BUILTIN_GROUPS, STAGES,

  /* ---------- 上下游 spaces ---------- */
  // 不传 notTypes：老版 stream-list / stream 首页都把它注释掉了（后端带此参数报错，列表「加载失败」、计数为 0）；联盟按 dropUnion 在前端剔除（D11）
  listSpaces: async (params, opt) => dropUnion(await spaces.getList(params, opt)),
  countSpaces: async () => (await spaces.getList({ pageNum: 1, pageSize: 1 }, { silent: true })).total || 0,
  getSpace: (id, opt) => spaces.get({ id }, opt),
  createSpace: (data) => spaces.post(data),
  updateSpace: (data) => spaces.put(data),
  deleteSpace: (id) => spaces.delete({ id }),
  /** 新增商家并挂到上下游 */
  addCompany: (parentId, data) => request({ url: `${SC_API.sellerSpace}/${parentId}/add/company`, method: 'POST', data: { ...data, id: parentId } }),

  /* ---------- 类型 ---------- */
  /** 自定义上下游类型（各类型目录下 PUBLISHED 的 contents） */
  async listCustomTypes() {
    const cats = await catalogs.getAll({ type: 'STREAM_TYPE_MANAGE' }, { silent: true }).catch(() => ({ data: [] }));
    const ids = (cats.data || []).map((c) => c.id).concat('default');
    const all = await Promise.all(ids.map((catalogId) => contents.getList({ type: 'STREAM_TYPE_MANAGE', catalogId, status: 'PUBLISHED', pageNum: 1, pageSize: 100 }, { silent: true }).catch(() => ({ data: [] }))));
    const seen = new Set();
    const out = [];
    all.forEach((r) => (r.data || []).forEach((c) => {
      if (seen.has(c.id)) return;
      seen.add(c.id);
      let body = {};
      try { body = typeof c.body === 'string' && c.body.length > 2 ? JSON.parse(c.body) : (c.body || {}); } catch (e) { body = {}; }
      out.push({ id: c.id, name: c.title, icon: body.logo || 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg' });
    }));
    return out;
  },

  /* ---------- 商家 sellers ---------- */
  async listSellers(params, opt) { return sellers.getList({ ...(await sellerBase()), ...params }, opt); },
  async countSellers() { return ((await sellers.getList({ ...(await sellerBase()), pageNum: 1, pageSize: 1 }, { silent: true })).total) || 0; },
  async monthNewSellers() {
    const sellerId = await getSellerId();
    return ((await sellers.getList({ pageNum: 1, pageSize: 1, belongSellerId: sellerId }, { silent: true })).total) || 0;
  },
  /** 不带服务商过滤（分组内商家） */
  listSellersPlain: (params, opt) => sellers.getList(params, opt),
  getSeller: (id, opt) => sellers.get({ id }, opt),
  updateSeller: (data) => sellers.put(data),
  createSeller: (data) => sellers.post(data),
  /** 新增商家 / 商家总数折线：[{stat_date, add_nums, seller_add_nums}] */
  async statistics(startDate, endDate) {
    const sellerId = await getSellerId();
    const res = await request({ url: `${SC_API.sellers}/${sellerId}/common_seller_stat/statistics`, method: 'POST', data: { startDate, endDate }, silent: true });
    try { return typeof res.data === 'string' ? JSON.parse(res.data) : (res.data || []); } catch (e) { return []; }
  },

  /* ---------- 分组 catalogs ---------- */
  listCatalogs: (type, opt) => catalogs.getAll({ type }, opt),
  getCatalog: (id) => catalogs.get({ id }),
  createCatalog: (data) => catalogs.post(data),
  updateCatalog: (data) => catalogs.put(data),
  deleteCatalog: (id) => catalogs.delete({ id }),

  /* ---------- 动态 / 关联对象 ---------- */
  listFootprints: (targetType, targetId, pageSize = 20) => footprints.getList({ type: 'LOG', pageNum: 1, pageSize, targetType, targetId: targetId || '' }, { silent: true }),
  getMember: (id) => members.get({ id }, { silent: true }),
  listMembersOf: (companyId) => members.getAll({ companyId, needTotal: true, needContent: true, verbose: true }, { silent: true }),
  listCluesOf: (companyId) => clues.getAll({ companyId, trace: true }, { silent: true }),
  listSpacesOf: (companyId) => spaces.getAll({ companyId, trace: true }, { silent: true }),
  listOpportunityOf: (companyId) => opportunity.getAll({ companyId, trace: true }, { silent: true }),
};
