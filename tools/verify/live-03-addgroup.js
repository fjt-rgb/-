var pages = getCurrentPages();
var cur = pages.slice(-1)[0];
var target = (cur.data && cur.data.list || [])[0];
if (!target || !target.raw) return { error: 'no task on current group page', route: cur.route, name: cur.data && cur.data.name };
globalThis.__target = target.raw;

var pd = null;
for (var i = pages.length - 1; i >= 0; i--) {
  if (pages[i].route === 'subpages/task/plan-detail/index') { pd = pages[i]; break; }
}
if (!pd) return { error: 'plan-detail not found', routes: pages.map(function (p) { return p.route; }) };

var rawModal = wx.showModal;
wx.showModal = function (o) { setTimeout(function () { o.success && o.success({ confirm: true, cancel: false, content: '验证组B' }); }, 0); };
pd.onAddGroup();

return new Promise(function (resolve) {
  setTimeout(function () {
    wx.showModal = rawModal;
    resolve({
      captured: { id: globalThis.__target.id, name: globalThis.__target.name, plans: (globalThis.__target.plans || []).map(function (p) { return p.id; }) },
      groups: (pd.data.groups || []).map(function (g) { return g.name; })
    });
  }, 4500);
});