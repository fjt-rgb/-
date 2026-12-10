/**
 * 数据 Tab 节点接口（docs/design/40-tab-data/data-architecture.md 第二节）
 * 源：taro-base/services/sc/{seller,shop,tags}.ts、rpt.ts、bc/tag.ts
 * stat / fb 返回体 data 为 JSON 字符串，这里统一解析，失败按空数据
 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE, BC_API } = require('./api');
const whitelist = require('../config/whitelist');

const shops = createService(SC_API.shop);
const tags = createService(SC_API.tags);
const staffs = createService(SC_API.staffs);

function parse(s, dft) {
  if (s == null || s === '') return dft;
  if (typeof s !== 'string') return s;
  try { const v = JSON.parse(s); return v == null ? dft : v; } catch (e) { return dft; }
}

/*
 * 企业名单：应放 config/whitelist.js（原页面写死企业 ID）。
 * 共享文件不归本节点改，这里先读 whitelist 的同名字段，缺省回落原值；已在报告中登记。
 */
const LIST = {
  platform: whitelist.platformSeller || ['wwa0eca081a49d28e9'],
  lx: whitelist.lxRankSeller || ['wpV3cNDAAAvsUNlzYH2yxBxy5e3dw9mA'],
  water: whitelist.waterStationSeller || ['wpV3cNDAAA7_b3ws0LuYGv3xQ6eT7nBg'],
};
const inList = (key, sellerId) => (LIST[key] || []).includes(sellerId);

/** 统计：POST /sc/v1/sellers/{id}/{api}/statistics */
async function stat(sellerId, api, data = {}, dft = []) {
  const res = await request({ url: `${SC_BASE}/sellers/${sellerId}/${api}/statistics`, method: 'POST', data, silent: true });
  return parse(res && res.data, dft);
}

/** SCRM 代理（个人数据） */
async function fb(api, data = {}, dft = []) {
  const res = await request({ url: SC_API.fb, method: 'POST', data: { ...data, api }, silent: true });
  return parse(res && res.data, dft);
}

/** 门店统计分页：{list, total}，pageNumber 从 0 起 */
async function shopStat(sellerId, params, pageNumber, pageSize = 20, api = 'vinci_shop_rpt_fb_customer_stat') {
  const order = params.order || { field: 'lx_add_nums_1', direction: 'desc' };
  const body = { ...params, order, ext: { query: { page: { orders: [order, { field: 'shop_name', direction: 'desc' }], pageNumber, pageSize } } } };
  const d = await stat(sellerId, api, body, { list: [], total: 0 });
  return { list: (d && d.list) || [], total: (d && d.total) || 0 };
}

/** 任务统计中文键映射（D13：不丢首行，缺字段显示「—」） */
const TASK_KEYS = {
  '7日新增': 'add_7', '30日新增': 'add_30', '昨日新增': 'add_1', '已完成任务': 'done',
  '总任务数': 'total', '未完成任务': 'undone', '门店': 'shop', '昨日完成任务': 'done_1',
};
async function taskStat(params) {
  const res = await request({ url: `${SC_API.rpt}?api=rpt_task_stat_filter_type`, method: 'POST', data: params, silent: true });
  const raw = parse(res && res.data !== undefined ? res.data : res, []);
  const rows = Array.isArray(raw) ? raw : [];
  return rows.map((r) => {
    const o = {};
    Object.keys(r || {}).forEach((k) => { o[TASK_KEYS[k] || k] = r[k]; });
    return o;
  });
}

module.exports = {
  parse, stat, fb, shopStat, taskStat, inList,

  /** 区域卡：type 0 城市 / 1 战区；返回按门店数降序 */
  async shopsCount(params) {
    const res = await request({ url: `${SC_API.shop}/count`, data: params, silent: true });
    const list = (res && res.data) || [];
    return list.slice().sort((a, b) => ((b.metadata && b.metadata.count) || 0) - ((a.metadata && a.metadata.count) || 0));
  },
  /** 拉新评分 · 各省战区 */
  async lxData(sellerId, statDate) {
    const res = await request({ url: `${SC_API.shop}/province/lx/data`, method: 'POST', data: { statDate, sellerId }, silent: true });
    return parse(res && res.data, []) || [];
  },
  getTag: (id) => request({ url: `${BC_API.tag}/${id}`, silent: true }).then((r) => r.data),
  /** 负责的战区标签 */
  myAreaTags: (openId) => tags.getList({ staffUserId: openId, pageNum: 1, pageSize: 100 }, { silent: true }).then((r) => r.data || []),
  /** 绑定的门店 */
  myShops: (openId, sellerId) => shops.getList({ wxStaffId: openId, status: 'PUBLISHED', pageNum: 1, pageSize: 100, ...(sellerId ? { sellerId } : {}) }, { silent: true }).then((r) => r.data || []),
  getShop: (id, sellerId) => shops.get(sellerId ? { id, sellerId } : { id }, { silent: true }).then((r) => r.data),
  getSeller: (id) => request({ url: `${SC_BASE}/sellers/${id}`, data: { append: 'wx_cp_statistics' }, silent: true }).then((r) => r.data),
  staffPosition: (wxUserids) => staffs.getList({ wxUserids, status: 'ON', wxCpStatus: 1 }, { silent: true }).then((r) => r.data || []),
};
