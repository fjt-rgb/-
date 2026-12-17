var ids = [
  ['6b0fead191d74f5d837162d3', '三点点奶茶店'],
  ['6adc1465117c061a0ed1d72b', '空白码承接测试'],
  ['6acb6edf55a9aa0431c3f5a0', '桌台选择bug'],
  ['6aa611d2c3242c2a0dc0ab9c', '一店一码模版'],
  ['6aa620392505645af7b9322f', '飞冰科技店']
];
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function nav(url) { return new Promise(function (res, rej) { wx.navigateTo({ url: url, success: res, fail: rej }); }); }
function back() { return new Promise(function (r) { wx.navigateBack({ complete: r }); }); }

return (async function () {
  var out = [];
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i][0];
    try { await nav('/subpages/shop/shop-detail/index?id=' + id + '&tab=main'); } catch (e) { out.push({ id: id, navFail: true }); continue; }
    await wait(1500);
    var pg = getCurrentPages().slice(-1)[0];
    var raw = (pg && pg.raw) || {};
    var layouts = {};
    (raw.media || []).forEach(function (m) { var k = m.layout || 'NONE'; layouts[k] = (layouts[k] || 0) + 1; });
    out.push({
      shopId: id, name: ids[i][1],
      media: (raw.media || []).length,
      layouts: layouts,
      chats: (raw.wxGroupChats || []).length
    });
    await back();
    await wait(400);
  }
  return out;
})();