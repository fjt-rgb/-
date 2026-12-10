/** 首页用到的接口 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE_V3, CC_API } = require('./api');

const activities = createService(SC_API.activity);
const partners = createService(SC_API.partners);
const contents = createService(CC_API.contents);
const staffs = createService(SC_API.staffs);

module.exports = {
  /** 自己发起的互联活动 */
  listConnect: (pageNum, pageSize = 5) => activities.getList({ pageNum, pageSize, type: 'CONNECT_SPACE' }),
  /** 参与（已签约）的互联活动 */
  listJoined: (pageNum, sellerId, pageSize = 5) => request({
    url: `${SC_BASE_V3}/partners`,
    data: { pageNum, pageSize, activityType: 'CONNECT_SPACE', append: 'ACTIVITY', state: 'agreed', partnerSellerId: sellerId },
  }),
  /** 活动下已签约的伙伴（统计伙伴数 / 商户数） */
  listActivityPartners: (params) => partners.getList({ pageNum: 1, pageSize: 999, state: 'agreed', append: 'ACTIVITY', ...params }),
  listGuide: (catalogId) => contents.getList({ pageNum: 1, pageSize: 6, catalogId, type: 'SHOUTING', sort: 'order,desc', status: 'PUBLISHED' }),
  getContent: (id) => contents.get({ id }),
  /** 员工客户统计：[{date, increase, total}] */
  staffCustomerStats: async (userId, startTime, endTime) => {
    const res = await request({ url: '/sc/v1/sellers/{sellerId}/fb/data', method: 'POST', data: { api: '/customer_statistics/c/table_data', startTime, endTime, userId } });
    try { return typeof res.data === 'string' ? JSON.parse(res.data) : (res.data || []); } catch (e) { return []; }
  },
  updateStaff: (staff) => staffs.put(staff, { silent: true }),
  /** 品牌数据（原 ItemCardTwo）：common_seller_stat 当天一行 {shop_nums, seller_add_nums, group_nums, group_custome_nums} */
  brandStat: async (date) => {
    const res = await request({ url: '/sc/v1/sellers/{sellerId}/common_seller_stat/statistics', method: 'POST', data: { startDate: date, endDate: date }, silent: true });
    let rows = [];
    try { rows = typeof res.data === 'string' ? JSON.parse(res.data) : (res.data || []); } catch (e) { rows = []; }
    return (Array.isArray(rows) && rows[0]) || null;
  },
};
