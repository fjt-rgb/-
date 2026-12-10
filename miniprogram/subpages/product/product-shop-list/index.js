/** 旧路由兼容（原 subpages/product/product-shop-list，已合并到 product-list-new?view=menu）：带原参数重定向 */
Page({
  onLoad(q) {
    const qs = Object.keys(q || {}).filter((k) => k !== 'view' && k !== 'redirectUrl').map((k) => `${k}=${q[k]}`);
    qs.unshift('view=menu');
    wx.redirectTo({ url: `/subpages/product/product-list-new/index?${qs.join('&')}` });
  },
});
