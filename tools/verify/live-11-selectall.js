var p = getCurrentPages().slice(-1)[0];
if (!p || p.route !== 'subpages/ip/ip-all-list/index') return { error: 'not on list', route: p && p.route };

function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
async function settle() {
  for (var i = 0; i < 25; i++) {
    await wait(200);
    if (!p.data.loading && p.data.code !== undefined) break;
  }
  await wait(300);
}

async function search(kw) { p.onSearch({ detail: { value: kw } }); await settle(); }

return (async function () {
  var log = {};

  await search('111');
  log.afterSearch1 = { kw: p.data.keyword, rows: (p.rows || []).map(function (r) { return r.name; }) };

  p.onBatch();
  p.onAll();
  log.firstAll = { checkedN: p.data.checkedN, allChecked: p.data.allChecked, rowCount: (p.rows || []).length };

  await search('5');
  log.afterSearch2 = { kw: p.data.keyword, rows: (p.rows || []).map(function (r) { return r.name; }), checkedNBefore: p.data.checkedN, allCheckedBefore: p.data.allChecked };

  p.onAll();
  log.secondAll = { checkedN: p.data.checkedN, allChecked: p.data.allChecked, rowCount: (p.rows || []).length };

  p.onBatchExit();
  return log;
})();