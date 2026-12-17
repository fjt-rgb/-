var p = getCurrentPages().slice(-1)[0];
var raw = p.raw || {};
return {
  route: p.route,
  state: p.data.state,
  id: p.id,
  name: p.data.v && p.data.v.name,
  tags: (raw.tags || []).map(function (t) { return { name: t.name, code: (t.metadata || {}).code || '' }; }),
  tagText: p.data.v && p.data.v.tagText,
  openFilter: p.data.v && p.data.v.openFilter,
  backups: p.data.v && p.data.v.backups,
  templateId: p.data.v && p.data.v.templateId,
  templateTitle: p.data.v && p.data.v.templateTitle
};