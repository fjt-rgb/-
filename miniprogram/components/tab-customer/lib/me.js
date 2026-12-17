/** 当前登录员工：企微 userid（openId）、企业 id、职位（源 taro-base getAccountInfo / getStaffInfo） */
const { login } = require('../../../utils/login');

async function getMe() {
  const s = await login();
  const account = s.account || {};
  const staff = s.staff || {};
  return {
    openId: account.openId || staff.nickName || '',
    sellerId: (account.seller && account.seller.id) || '',
    sellerName: (account.seller && account.seller.name) || '',
    position: staff.position || '',
    isAdmin: staff.position === 'ADMIN',
    staff,
  };
}

/** 客户模块管理页可用职位：管理 Tab 宫格「线上客户网络」root（components/tab-manage/menu.js），店员不可用 */
const MANAGE_ROLES = ['ADMIN', 'AREA_MANAGER', 'MANAGER'];
/** 页内权限（同门店 lib.isAdmin 做法）：职位读不到按无权限 */
async function canManage() { return MANAGE_ROLES.includes((await getMe().catch(() => ({}))).position); }

module.exports = { getMe, canManage, MANAGE_ROLES };
