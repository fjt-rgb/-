var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/ip/ip-all-list/index') return { error: 'not on list', route: p && p.route };
var rows = (p.rows || []).slice(0, 6).map(function (r) {
  return {
    id: r.id, name: r.name,
    tags: (r.tags || []).map(function (t) { return { n: t.name, code: (t.metadata || {}).code || '' }; }),
    openFilter: !!((r.contactDTO || {}).preFilter || {}).openFilter,
    backups: (((r.contactDTO || {}).preFilter || {}).filterUserIds || []).length
  };
});
return { total: p.data.total, rows: rows };