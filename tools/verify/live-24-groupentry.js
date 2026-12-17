var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/shop/shop-detail/index') return { error: 'not on detail', route: p && p.route };
var urls = [];
var raw = wx.navigateTo;
wx.navigateTo = function (o) { urls.push(o && o.url); /* 不真正跳转，避免打断 */ };
try {
  p.onGroupChats();   // 「群人数」格子
  p.onChats();        // 「群聊设置」
} finally {
  wx.navigateTo = raw;
}
return { shopId: p.id, urls: urls };
