const { CORPID } = require('../config/index');
const { SC_API } = require('./api');
const { createService } = require('../utils/request');

const MARKET_CATALOG_ID = '676143a9b9fa2b089ef39470';
const sellers = createService(SC_API.sellers);
const contents = createService(SC_API.contents);

function getPublicSellerId() {
  return wx.getStorageSync('sellerId') || CORPID;
}

module.exports = {
  getPublicSellerId,
  getMarketSeller: () => sellers.get({ id: getPublicSellerId(), append: 'wx_cp_statistics' }, { silent: true }),
  listMarketCards: () => contents.getList({ catalogId: MARKET_CATALOG_ID, sellerId: CORPID }, { silent: true }),
  getMarketCard: (id) => contents.get({ id, sellerId: CORPID }, { silent: true }),
};
