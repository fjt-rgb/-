var p = getCurrentPages().slice(-1)[0];
return {
  route: p.route,
  dataKeys: Object.keys(p.data || {}).slice(0, 20),
  listLen: (p.data.list || []).length,
  sample: (p.data.list || []).slice(0, 3).map(function (x) { return { id: x.id, name: x.name }; })
};