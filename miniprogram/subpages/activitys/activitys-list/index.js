/** 旧路由兼容（原 subpages/activitys/activitys-list，已合并到 activitys-list-two，D3）：带原参数重定向 */
Page({
  onLoad(q) {
    const qs = Object.keys(q || {}).map((k) => `${k}=${q[k]}`).join('&');
    wx.redirectTo({ url: `/subpages/activitys/activitys-list-two/index${qs ? `?${qs}` : ''}` });
  },
});
