/** 旧路由兼容（原 pages/subpackage/groupchat/groupchat-detail，已迁到 subpages/customer/groupchat-detail）：带原参数重定向，供外部老链接使用 */
Page({
  onLoad(q) {
    const qs = Object.keys(q || {}).map((k) => `${k}=${q[k]}`).join('&');
    wx.redirectTo({ url: `/subpages/customer/groupchat-detail/index${qs ? `?${qs}` : ''}` });
  },
});
