var p = getCurrentPages().slice(-1)[0];
var out = [];
var rows = p.rows || p.data.list || [];
for (var i = 0; i < Math.min(rows.length, 20); i++) {
  var s = rows[i].shop;
  if (s && s.id) out.push({ placeId: rows[i].id, shopId: s.id, shopName: s.name });
}
return { route: p.route, shops: out.slice(0, 8) };
