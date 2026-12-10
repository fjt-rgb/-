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

module.exports = { getMe };
