/** 数据 Tab 公共小工具：日期、环比、门店类型、排序项 */
const { formatDate } = require('../../utils/util');

const DAY = 864e5;
const day = (offset = 0) => formatDate(Date.now() + offset * DAY);
/** [from, to] 日期数组 */
function days(from, to) { const out = []; for (let i = from; i <= to; i += 1) out.push(day(i)); return out; }
/** offset 天的 HH:mm 时间点 */
function dayTime(offset, h, m) {
  const d = new Date(Date.now() + offset * DAY); d.setHours(h, m, 0, 0);
  return formatDate(d.getTime(), 'YYYY-MM-DD HH:mm');
}
const mmdd = (s) => String(s || '').slice(5);
const HOURS = Array.from({ length: 24 }, (_, i) => `${i < 10 ? '0' : ''}${i}:00`);

/** 环比：缺失「—」，≥0 绿、<0 红 */
function ratio(v) {
  if (v === undefined || v === null || v === '') return { text: '—', up: true, none: true };
  const n = Number(v);
  return { text: `${v}%`, up: !(n < 0), none: false };
}
/** 三档环比 */
const ratios = (o, k) => ['1', '7', '30'].map((n) => ratio(o && o[`${k}_${n}_ratio`]));
const num = (v) => (v === undefined || v === null || v === '' ? 0 : v);
const dash = (v) => (v === undefined || v === null || v === '' ? '—' : v);

const SHOP_TYPES = [
  { value: '', name: '全部类型' }, { value: 'RESTAURANT', name: '餐饮店铺' }, { value: 'VILLAGE', name: '社区' },
  { value: 'SERVICE_STATION', name: '水站' }, { value: 'TAKEOUT', name: '外卖店铺' }, { value: 'MALL', name: '商城店铺' },
  { value: 'KNOWLEDGE', name: '知识店铺' }, { value: 'APPLICATION', name: '应用店铺' }, { value: 'POSITION', name: '招聘店铺' },
];
const SHOP_SORTS = [
  { value: 'lx_add_nums_1', label: '昨日新增' }, { value: 'lx_add_nums_7', label: '7日新增' }, { value: 'lx_add_nums_30', label: '30日新增' },
  { value: 'visit_num_1', label: '昨日扫码' }, { value: 'visit_num_7', label: '7日扫码' }, { value: 'visit_num_30', label: '30日扫码' },
  { value: 'group_customers_news_1', label: '群昨日新增' }, { value: 'group_customers_news_7', label: '群7日新增' }, { value: 'group_customers_news_30', label: '群30日新增' },
  { value: 'lx_all_nums', label: '客户数' }, { value: 'group_retain_custome_nums', label: '群人数' }, { value: 'group_nums', label: '群总数' },
];
const shopUrl = (id, sellerId) => `/subpages/shop/shop-detail/index?id=${id}&tab=data&fixSellerId=${sellerId || ''}`;

module.exports = { DAY, day, days, dayTime, mmdd, HOURS, ratio, ratios, num, dash, SHOP_TYPES, SHOP_SORTS, shopUrl, formatDate };
