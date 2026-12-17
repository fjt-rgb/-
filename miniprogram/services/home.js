/** 首页用到的接口 */
const { request, createService } = require('../utils/request');
const { SC_API, SC_BASE_V3, CC_API } = require('./api');

const activities = createService(SC_API.activity);
const partners = createService(SC_API.partners);
const contents = createService(CC_API.contents);
const staffs = createService(SC_API.staffs);

async function brandStats(startDate, endDate) {
  const res = await request({ url: '/sc/v1/sellers/{sellerId}/common_seller_stat/statistics', method: 'POST', data: { startDate, endDate }, silent: true });
  let payload = Array.isArray(res) ? res : res.data;
  for (let depth = 0; depth < 5; depth += 1) {
    if (payload === '' || payload === null) return [];
    if (typeof payload === 'string') payload = JSON.parse(payload);
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== 'object') break;
    if (payload.code != null && !['0', '200'].includes(String(payload.code))) break;
    payload = payload.list ?? payload.result ?? payload.data;
  }
  throw new Error('品牌统计格式异常');
}

module.exports = {
  /** 自己发起的互联活动 */
  listConnect: (pageNum, pageSize = 5) => activities.getList({ pageNum, pageSize, type: 'CONNECT_SPACE' }),
  /** 参与（已签约）的互联活动 */
  listJoined: (pageNum, sellerId, pageSize = 5) => request({
    url: `${SC_BASE_V3}/partners`,
    data: { pageNum, pageSize, activityType: 'CONNECT_SPACE', append: 'ACTIVITY', state: 'agreed', partnerSellerId: sellerId },
  }),
  /** 活动下已签约的伙伴（统计伙伴数 / 商户数） */
  async listActivityPartners(params) {
    const query = { ...params, pageSize: 200, state: 'agreed', append: 'ACTIVITY' };
    const records = [];
    const seen = new Set();
    let received = 0;
    for (let pageNum = 1; ; pageNum += 1) {
      const { data, total } = await partners.getList({ ...query, pageNum }, { silent: true });
      if (!Array.isArray(data)) throw new Error('合作记录格式异常');
      const previousCount = seen.size;
      received += data.length;
      for (const record of data) {
        if (!record || (record.id && seen.has(record.id))) continue;
        if (record.id) seen.add(record.id);
        records.push(record);
      }
      const hasTotal = total != null && total !== '' && Number.isFinite(Number(total));
      if (pageNum > 1 && data.length && previousCount === seen.size) throw new Error('合作记录分页重复');
      if (hasTotal ? received >= Number(total) : data.length < query.pageSize) {
        return { data: records, total: records.length };
      }
      if (!data.length || !seen.size) throw new Error('合作记录分页异常');
    }
  },
  listGuide: (catalogId) => contents.getList({ pageNum: 1, pageSize: 6, catalogId, type: 'SHOUTING', sort: 'order,desc', status: 'PUBLISHED' }),
  getContent: (id) => contents.get({ id }),
  /** 员工客户统计：[{date, increase, total}] */
  staffCustomerStats: async (userId, startTime, endTime) => {
    if (typeof userId !== 'string' || !userId.trim()) throw new Error('未获取到企微员工身份');
    const res = await request({ url: '/sc/v1/sellers/{sellerId}/fb/data', method: 'POST', silent: true,
      data: { api: '/customer_statistics/c/table_data', startTime, endTime, userId: userId.trim() } });
    const rows = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    if (!Array.isArray(rows)) throw new Error('员工统计格式异常');
    return rows;
  },
  updateStaff: (staff) => staffs.put(staff, { silent: true }),
  brandStats,
  brandStat: async (date) => (await brandStats(date, date))[0] || null,
};
