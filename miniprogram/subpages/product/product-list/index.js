/** 旧路由兼容（原 subpages/product/product-list，已合并到 product-list-new?view=all）：带原参数重定向 */
Page({
  onLoad(q) {
    const qs = Object.keys(q || {}).filter((k) => k !== 'view' && k !== 'grid' && k !== 'redirectUrl').map((k) => `${k}=${q[k]}`);
    // 原 product-list 的筛选格是「商品类型」（天猫 / 京东 / 抖音店铺 + 自定义类型），不是分组：grid=type
    qs.unshift('view=all', 'grid=type');
    wx.redirectTo({ url: `/subpages/product/product-list-new/index?${qs.join('&')}` });
  },
});
