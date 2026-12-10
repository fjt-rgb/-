const KEYS = require('./storage-keys');

let cached;
/** 是否运行在企业微信（wx.qy 存在）；结果缓存 */
function isQy() {
  if (cached === undefined) {
    cached = typeof wx !== 'undefined' && !!wx.qy;
    wx.setStorageSync(KEYS.ENVIRONMENT, cached ? 'wxwork' : '');
  }
  return cached;
}

module.exports = { isQy };
