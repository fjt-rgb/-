/** 当前员工企微 userid（openId）与企业 id（数据 Tab 主包内用，不依赖分包） */
const { login } = require('../../utils/login');

async function getMe() {
  const s = await login();
  const account = s.account || {};
  const staff = s.staff || {};
  return {
    openId: account.openId || staff.nickName || '',
    sellerId: (account.seller && account.seller.id) || '',
    sellerName: (account.seller && account.seller.name) || '',
    position: staff.position || '',
  };
}

module.exports = { getMe };
