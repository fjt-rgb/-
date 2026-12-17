var p = getCurrentPages().slice(-1)[0];
var info = { route: p.route, hasSelectAll: typeof p.selectAllComponents };
try {
  var comps = p.selectAllComponents ? p.selectAllComponents('*') : [];
  info.comps = (comps || []).slice(0, 6).map(function (c) {
    return { keys: Object.keys(c.data || {}).slice(0, 8), rowCount: ((c.data && c.data.list) || c.rows || []).length };
  });
} catch (e) { info.err = String(e && e.message); }
return info;
