/** 企业与员工身份（都先等登录） */
const { login, getSellerIdSync } = require('./login');
const { request } = require('./request');

let sellerCache = null;

async function getSellerId() {
  await login();
  return getSellerIdSync();
}

/** 企业信息（含 wx_cp_statistics）；同一会话缓存，force 强制刷新 */
async function getSellerInfo(force = false) {
  const id = await getSellerId();
  if (!id) return null;
  if (!force && sellerCache && sellerCache.id === id) return sellerCache;
  const res = await request({ url: `/sc/v1/sellers/${id}`, data: { append: 'wx_cp_statistics' } });
  sellerCache = res.data;
  return sellerCache;
}

/** 客户 Tab 只需要企业类型。已有资料可复用，兜底请求不附带统计。 */
function getCachedSellerType(id) {
  return sellerCache && sellerCache.id === id ? sellerCache.type : undefined;
}

async function getSellerType(id) {
  const cached = getCachedSellerType(id);
  if (cached) return cached;
  const res = await request({ url: `/sc/v1/sellers/${id}`, silent: true, timeout: 6000, retryOnTimeout: false });
  return res && res.data && res.data.type;
}

async function getStaffInfo() {
  const s = await login();
  return s.staff;
}

/** ADMIN 管理员 · AREA_MANAGER 区域经理 · MANAGER 店长 · WAITER 店员 */
async function getStaffPosition() {
  const staff = await getStaffInfo();
  return (staff && staff.position) || '';
}

module.exports = { getSellerId, getSellerInfo, getCachedSellerType, getSellerType, getStaffInfo, getStaffPosition };
