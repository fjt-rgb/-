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

/**
 * 是否运行在开发者工具（含微信 / 企业微信模拟器）
 * 用途：企业微信的开放数据组件 ww-open-data 只在企业微信客户端渲染，
 *      开发者工具里恒为空；判断后可在开发环境改用后端存档的姓名与头像兜底。
 */
function isDevTools() {
  const device = wx.getDeviceInfo ? wx.getDeviceInfo() : (wx.getSystemInfoSync ? wx.getSystemInfoSync() : {});
  return device.platform === 'devtools';
}

/** 开放数据（企微姓名 / 部门名）是否可用：只有企业微信客户端才有 */
function openDataOk() {
  return isQy() && !isDevTools();
}

module.exports = { isQy, isDevTools, openDataOk };
