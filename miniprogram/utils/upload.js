const { DOMAIN } = require('../config/index');
const KEYS = require('./storage-keys');
const { ensureLogin, getSellerIdSync } = require('./login');
const { isQy } = require('./env');

/** 上传本地文件到 /sc/v1/sellers/{sellerId}/files，返回文件 URL */
async function upload(filePath) {
  await ensureLogin();
  const url = `${DOMAIN}/sc/v1/sellers/${getSellerIdSync()}/files`;
  const token = wx.getStorageSync(isQy() ? KEYS.QW_TOKEN : KEYS.WX_TOKEN);
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url, filePath, name: 'part',
      header: { Authorization: `bearer ${token}` },
      success(res) {
        try {
          const body = JSON.parse(res.data);
          const file = body.data || body;
          resolve(file.url || file.path || file);
        } catch (e) { reject({ message: '上传失败' }); }
      },
      fail: () => reject({ message: '上传失败' }),
    });
  });
}

/**
 * 上传到任意接口（如企业微信临时素材）：url 可含 {sellerId}，相对路径自动加域名
 * @returns {Promise<object>} 响应体
 */
async function uploadTo(url, filePath, name = 'file', formData = {}) {
  await ensureLogin();
  let full = url.replace('{sellerId}', getSellerIdSync());
  if (!/^https?:/.test(full)) full = DOMAIN + full;
  const token = wx.getStorageSync(isQy() ? KEYS.QW_TOKEN : KEYS.WX_TOKEN);
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: full, filePath, name, formData,
      header: { Authorization: `bearer ${token}` },
      success(res) {
        if (res.statusCode < 200 || res.statusCode >= 300) { reject({ statusCode: res.statusCode, message: '上传失败' }); return; }
        try { resolve(JSON.parse(res.data)); } catch (e) { resolve(res.data); }
      },
      fail: () => reject({ message: '上传失败' }),
    });
  });
}

module.exports = { upload, uploadTo };
