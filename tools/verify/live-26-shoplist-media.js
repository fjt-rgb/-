var p = getCurrentPages().slice(-1)[0];
var rows = p.rows || p.data.list || [];
var out = [];
for (var i = 0; i < Math.min(rows.length, 20); i++) {
  var r = rows[i];
  var layouts = {};
  (r.media || []).forEach(function (m) { var k = m.layout || 'NONE'; layouts[k] = (layouts[k] || 0) + 1; });
  out.push({ id: r.id, name: r.name, media: (r.media || []).length, layouts: layouts, cover: r._cover || '' });
}
return { route: p.route, total: p.data.total, rows: out.slice(0, 10) };
