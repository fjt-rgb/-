var p = getCurrentPages().slice(-1)[0];
return {
  route: p.route,
  listLen: (p.data.list || []).length,
  total: p.data.total,
  first: (p.data.list || []).slice(0, 3).map(function (i) { return { id: i.id, name: i.name, code: i.code, phone: i.phone }; })
};