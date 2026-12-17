var ip = require('../../../services/ip');
return ip.places.get('6b0feb59eea88b0437dc83f9', { silent: true }).then(function (r) {
  var p = r.data || {};
  return {
    id: p.id, name: p.name,
    tags: (p.tags || []).map(function (t) { return { id: t.id, name: t.name, code: (t.metadata || {}).code || '' }; }),
    preFilter: (p.contactDTO || {}).preFilter || null,
    templateId: (p.metadata || {}).wx_table_content_id || ''
  };
});