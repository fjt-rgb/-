/**
 * 页面传值约定：打开方传 init，被打开页 emit picked / saved 后 navigateBack。
 * openPage('/subpages/shop/picker?mode=single', { selected: [...] }).then(picked => …)
 */
function openPage(url, init, eventName = 'picked') {
  return new Promise((resolve, reject) => {
    // eventChannel 只对 navigateTo 有效：选择页 / 表单一律 navigateTo；栈满（10 层）时明确提示
    if (getCurrentPages().length >= 10) {
      wx.showToast({ title: '页面层级过深，请返回后再试', icon: 'none' });
      reject(new Error('page stack full'));
      return;
    }
    wx.navigateTo({
      url,
      events: {
        [eventName]: resolve,
      },
      success(res) { if (res.eventChannel && init !== undefined) res.eventChannel.emit('init', init); },
      fail: reject,
    });
  });
}

/** 被打开页：收初值 */
function onInit(page, cb) {
  const ch = page.getOpenerEventChannel && page.getOpenerEventChannel();
  if (ch && ch.on) ch.on('init', cb);
}

/** 被打开页：回传并返回 */
function emitBack(page, data, eventName = 'picked') {
  const ch = page.getOpenerEventChannel && page.getOpenerEventChannel();
  if (ch && ch.emit) ch.emit(eventName, data);
  wx.navigateBack();
}

function go(url) {
  const pages = getCurrentPages();
  return (pages.length >= 9 ? wx.redirectTo : wx.navigateTo)({ url });
}

module.exports = { openPage, onInit, emitBack, go };
