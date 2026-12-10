/** 微信 / 企业微信 API 的 Promise 封装 */
function promisify(fn, ctx) {
  return (opts = {}) => new Promise((resolve, reject) => {
    if (typeof fn !== 'function') { reject(new Error('api unavailable')); return; }
    fn.call(ctx, { ...opts, success: resolve, fail: reject });
  });
}

const qyApi = (name) => (opts) => promisify(wx.qy && wx.qy[name], wx.qy)(opts);

module.exports = {
  wxLogin: promisify(wx.login, wx),
  qy: {
    login: qyApi('login'),
    checkSession: qyApi('checkSession'),
    getAvatar: qyApi('getAvatar'),
    selectEnterpriseContact: qyApi('selectEnterpriseContact'),
    selectExternalContact: qyApi('selectExternalContact'),
    openEnterpriseChat: qyApi('openEnterpriseChat'),
    openUserProfile: qyApi('openUserProfile'),
    shareToExternalContact: qyApi('shareToExternalContact'),
    shareToExternalChat: qyApi('shareToExternalChat'),
    shareToExternalMoments: qyApi('shareToExternalMoments'),
    getCurExternalContact: qyApi('getCurExternalContact'),
    getCurExternalChat: qyApi('getCurExternalChat'),
    getContext: qyApi('getContext'),
    getQrCode: qyApi('getQrCode'),
  },
  /** 群入口信息（请求头 X-Group-*）；拿不到返回 null */
  getGroupEnterInfo() {
    return new Promise((resolve) => {
      if (!wx.getGroupEnterInfo) { resolve(null); return; }
      wx.getGroupEnterInfo({ success: resolve, fail: () => resolve(null) });
    });
  },
};
