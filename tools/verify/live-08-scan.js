var p = getCurrentPages().slice(-1)[0];
var list = p.data.list || [];
return list.map(function (i) {
  return { id: i.id, name: i.name, tagCount: (i.raw && i.raw.tags || []).length,
           codes: ((i.raw && i.raw.tags) || []).map(function (t) { return (t.metadata || {}).code || 'NONE'; }) };
});