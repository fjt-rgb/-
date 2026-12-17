var p = getCurrentPages().slice(-1)[0];
var r = (p.rows || [])[0];
return { keys: r ? Object.keys(r).slice(0, 30) : [], hasTags: r ? Array.isArray(r.tags) : null, hasContact: r ? !!r.contactDTO : null };
