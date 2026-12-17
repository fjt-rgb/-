var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/shop/shop-edit/index') return { error: 'not on edit', route: p && p.route, state: p && p.data.state };
var raw = p.shop || {};
var before = {};
(raw.media || []).forEach(function (m) { var k = m.layout || 'NONE'; before[k] = (before[k] || 0) + 1; });
var patch = p.fields();
var after = {};
((patch.fields || {}).media || []).forEach(function (m) { after[m.layout] = (after[m.layout] || 0) + 1; });
return { id: p.id, state: p.data.state, mediaBefore: before, mediaSubmitted: after, cover: p.data.cover.length, banner: p.data.banner.length };
