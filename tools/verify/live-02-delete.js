var page = getCurrentPages().slice(-1)[0];
if (!page || page.route !== 'subpages/task/plan-group/index') return { error: 'not on group page', route: page && page.route };

var rawRequest = wx.request;
var rawSheet = wx.showActionSheet;
var rawModal = wx.showModal;
var rawToast = wx.showToast;
var log = [];
var toasts = [];
var n = 0;

// 第 1 条移出放行(真实)，第 2 条强制失败
wx.request = function (o) {
  var m = (o.method || 'GET').toUpperCase();
  var u = String(o.url || '');
  if (m !== 'GET') log.push({ m: m, u: u });
  if (m === 'PUT' && /\/tasks\/[^\/?]+$/.test(u)) {
    n += 1;
    if (n === 2) {
      log.push({ m: 'PUT', u: u, action: 'forced-fail' });
      return setTimeout(function () { o.fail && o.fail({ errMsg: 'request:fail mock' }); }, 0);
    }
  }
  return rawRequest(o);
};
// 自动选「删除该分组」并确认
wx.showActionSheet = function (o) { setTimeout(function () { o.success && o.success({ tapIndex: 1 }); }, 0); };
wx.showModal = function (o) { setTimeout(function () { o.success && o.success({ confirm: true, cancel: false }); }, 0); };
wx.showToast = function (o) { toasts.push(o && o.title); return rawToast && rawToast.call(wx, o); };

var before = { total: page.data.total, ids: (page.data.list || []).map(function (i) { return i.id; }) };
page.onManage();

return new Promise(function (resolve) {
  setTimeout(function () {
    wx.request = rawRequest;
    wx.showActionSheet = rawSheet;
    wx.showModal = rawModal;
    wx.showToast = rawToast;
    var now = getCurrentPages().slice(-1)[0];
    resolve({
      before: before,
      requests: log,
      toasts: toasts,
      after: {
        route: now.route,
        name: now.data && now.data.name,
        total: now.data && now.data.total,
        ids: ((now.data && now.data.list) || []).map(function (i) { return i.id; })
      },
      groupRetained: now.route === 'subpages/task/plan-group/index' && now.data && now.data.name === '测试001',
      removeGroupSent: log.some(function (x) { return x.m === 'DELETE'; })
    });
  }, 9000);
});