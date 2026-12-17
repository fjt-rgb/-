var p = getCurrentPages().slice(-1)[0];
return { route: p.route, state: p.data.state, keys: Object.keys(p.data || {}), total: p.data.total, listLen: ((p.rows||p.data.list||[]).length) };
