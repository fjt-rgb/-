const svc = require('../../services/customer');
const { getCachedSellerType } = require('../../utils/seller');
const { dayStart } = require('./lib/date');

const TAB_PAGE_SIZE = 10;
const DEFAULT_SORT_FIELD = 'createdTime';
const DEFAULT_SORT = `${DEFAULT_SORT_FIELD},desc`;
const DEFAULT_FRIEND_DAYS = 30;

function warmFirstPage(session) {
  const { account, staff } = session;
  const seller = account && account.seller;
  if (!seller || !seller.id || !staff || !staff.position) return;
  const isAdmin = staff.position === 'ADMIN';
  const type = seller.type || (isAdmin && getCachedSellerType(seller.id));
  if (isAdmin && !type) return;
  const paging = { pageNum: 1, pageSize: TAB_PAGE_SIZE, sort: DEFAULT_SORT };
  if (isAdmin && type !== 'DEFAULT') {
    return svc.listSellers({ ...paging, type: 'FACILITATOR' }, seller.id, true);
  }
  const openId = account.openId || staff.nickName;
  if (!isAdmin && !openId) return;
  const params = { ...paging, createdTimeGte: dayStart(-DEFAULT_FRIEND_DAYS) };
  if (!isAdmin) params.staffWxUserid = openId;
  return svc.listTabMembers(params, true);
}

module.exports = { TAB_PAGE_SIZE, DEFAULT_SORT_FIELD, DEFAULT_SORT, DEFAULT_FRIEND_DAYS, warmFirstPage };
