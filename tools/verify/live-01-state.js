var p = getCurrentPages().slice(-1)[0];
return {
  route: p && p.route,
  name: p && p.data && p.data.name,
  total: p && p.data && p.data.total,
  ids: ((p && p.data && p.data.list) || []).map(function (i) { return i.id; })
};