var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/ip/ip-all-list/index') return { error: 'not on list', route: p && p.route };

return (async function () {
  var res = await p.fetchPage({ pageNum: 1, pageSize: 100 });
  var rows = p.rows || [];
  var withTags = [];
  var withBackups = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var tags = (r.tags || []).map(function (t) { return { n: t.name, code: (t.metadata || {}).code || '' }; });
    if (tags.length) withTags.push({ id: r.id, name: r.name, tags: tags });
    var pf = (r.contactDTO || {}).preFilter || {};
    if (pf.openFilter && (pf.filterUserIds || []).length) withBackups.push({ id: r.id, name: r.name, n: (pf.filterUserIds || []).length });
  }
  p.reload();
  return {
    scanned: rows.length,
    tagSamples: withTags.slice(0, 5),
    tagCount: withTags.length,
    uncodedTagSamples: withTags.filter(function (x) { return x.tags.some(function (t) { return !t.code; }); }).slice(0, 5),
    backupSamples: withBackups.slice(0, 5),
    backupCount: withBackups.length
  };
})();