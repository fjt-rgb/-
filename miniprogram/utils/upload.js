const { DOMAIN } = require('../config/index');
const KEYS = require('./storage-keys');
const { ensureLogin, getSellerIdSync } = require('./login');
const { isQy } = require('./env');

// Spring 的 @RequestPart 枚举需要 JSON part，wx.uploadFile 的 formData 无法指定 part 的 Content-Type。
function imageMultipart(filePath, file) {
  const boundary = `wx-image-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const extension = ((filePath.match(/\.([a-z0-9]{1,8})$/i) || [])[1] || 'jpg').toLowerCase();
  const mime = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic' };
  const prefix = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="type"',
    'Content-Type: application/json',
    '',
    '"IMAGE"',
    `--${boundary}`,
    `Content-Disposition: form-data; name="part"; filename="image.${extension}"`,
    `Content-Type: ${mime[extension] || 'application/octet-stream'}`,
    '',
    '',
  ].join('\r\n');
  const suffix = `\r\n--${boundary}--\r\n`;
  const data = new Uint8Array(prefix.length + file.byteLength + suffix.length);
  data.set(Uint8Array.from(prefix, (char) => char.charCodeAt(0)));
  data.set(new Uint8Array(file), prefix.length);
  data.set(Uint8Array.from(suffix, (char) => char.charCodeAt(0)), prefix.length + file.byteLength);
  return { boundary, data: data.buffer };
}

/** 上传本地文件到 /sc/v1/sellers/{sellerId}/files，返回文件 URL */
async function upload(filePath) {
  await ensureLogin();
  const url = `${DOMAIN}/sc/v1/sellers/${getSellerIdSync()}/files`;
  const token = wx.getStorageSync(isQy() ? KEYS.QW_TOKEN : KEYS.WX_TOKEN);
  const file = await new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath,
      success: (res) => resolve(res.data),
      fail: () => reject({ message: '无法读取待上传图片' }),
    });
  });
  const { boundary, data } = imageMultipart(filePath, file);
  return new Promise((resolve, reject) => {
    wx.request({
      url, method: 'POST', data,
      header: { Authorization: `bearer ${token}`, 'content-type': `multipart/form-data; boundary=${boundary}` },
      success(res) {
        try {
          const body = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          const code = body && body.code;
          if (res.statusCode < 200 || res.statusCode >= 300 || (code != null && code !== 0 && code !== 200)) {
            reject({ statusCode: res.statusCode, code, message: (body && body.message) || '上传失败' });
            return;
          }
          const file = body && (body.data ?? body);
          const address = typeof file === 'string' ? file : file && [file.url, file.path].find((value) => typeof value === 'string' && value.trim());
          if (typeof address !== 'string' || !address.trim()) {
            reject({ message: '上传失败：未返回文件地址' });
            return;
          }
          resolve(address.trim());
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
