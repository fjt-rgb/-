var cur = getCurrentPages().slice(-1)[0];
var list = (cur.data && cur.data.list) || [];
return {
  route: cur.route,
  name: cur.data && cur.data.name,
  total: cur.data && cur.data.total,
  count: list.length,
  keys: list.length ? Object.keys(list[0]) : [],
  first: list.length ? JSON.parse(JSON.stringify(list[0])) : null
};