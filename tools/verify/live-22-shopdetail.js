var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/shop/shop-detail/index') return { error: 'not on shop detail', route: p && p.route };
var raw = p.raw || {};
var layouts = {};
(raw.media || []).forEach(function (m) { layouts[m.layout || 'NONE'] = (layouts[m.layout || 'NONE'] || 0) + 1; });
return {
  id: p.id,
  name: (p.data.v && p.data.v.name) || raw.name,
  mediaCount: (raw.media || []).length,
  layouts: layouts,
  wxGroupChats: (raw.wxGroupChats || []).length
};