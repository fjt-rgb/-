/**
 * 二级菜单（原 pages/subpackage/secondMenu）：卡片行列表，有子项再下一级
 * 打开方：openPage('/pages/subpackage/secondMenu/index', {title, secondMenu})
 * 重构：事件名 acceptDataFromFirstMenu → init；无 url 的叶子不显示箭头、点击无动作；
 *       页面栈将满（≥ 9 层）时改为页内下钻（eventChannel 无法随 redirectTo 传递）
 */
const { onInit, go } = require('../../../utils/nav');

const MAX_STACK = 9;

Page({
  data: { title: '', list: [], depth: 0, ready: false },

  onLoad(q = {}) {
    this.stack = [];
    this.got = false;
    if (q.title) wx.setNavigationBarTitle({ title: decodeURIComponent(q.title) });
    onInit(this, (data = {}) => { this.got = true; this.show(data.title, data.secondMenu || data.list || []); });
    // 直接打开（无上级菜单传数据）时不留白：稍等 init 事件，没有就显示空态
    this.timer = setTimeout(() => { if (!this.got) this.setData({ ready: true }); }, 600);
  },
  onUnload() { clearTimeout(this.timer); },

  show(title, menu) {
    if (title) wx.setNavigationBarTitle({ title });
    const list = (menu || []).map((it) => ({
      ...it,
      hasChildren: !!(it.children && it.children.length),
      tappable: !!((it.children && it.children.length) || it.url),
    }));
    this.setData({ title: title || '', list, depth: this.stack.length, ready: true });
  },

  onItem(e) {
    const item = this.data.list[e.currentTarget.dataset.i];
    if (item.hasChildren) {
      const next = { title: item.title, secondMenu: item.children };
      if (getCurrentPages().length >= MAX_STACK) {
        // 页内下钻，「返回上级」回退
        this.stack.push({ title: this.data.title, list: this.data.list });
        this.show(next.title, next.secondMenu);
        return;
      }
      wx.navigateTo({
        url: '/pages/subpackage/secondMenu/index',
        success: (res) => res.eventChannel.emit('init', next),
      });
      return;
    }
    if (item.url) go(item.url);
  },

  onUp() {
    const prev = this.stack.pop();
    if (!prev) return;
    if (prev.title) wx.setNavigationBarTitle({ title: prev.title });
    this.setData({ title: prev.title, list: prev.list, depth: this.stack.length });
  },
});
