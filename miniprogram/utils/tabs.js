/** 底栏 Tab 定义与过滤（app-architecture「Tab 过滤」） */
const KEYS = require('./storage-keys');

const CDN = 'https://fbbc.cdn.bcebos.com';
const TABS = [
  { key: 'index', title: '首页', url: '/pages/index/index', icon: `${CDN}/20240220/fe72af6974444cc7a57ef790afd9041c.png`, selectedIcon: `${CDN}/20240220/27392c76986f4dbbb6b71f4ecbc99643.png` },
  { key: 'space', title: '互联', url: '/pages/space/index', root: ['ADMIN'], icon: `${CDN}/20240320/a9dde6cac74644e0b6c4d3d08ea4faaf.png`, selectedIcon: `${CDN}/20240320/ca0ab61af408467a8b15b2f4220b0ccf.png` },
  { key: 'customer', title: '客户', url: '/pages/customer/customer-list/index', icon: `${CDN}/20240320/be1138ef6c2540f9a7e74902323f9a09.png`, selectedIcon: `${CDN}/20240320/9ce7d749a3a043d6bf277e05d303daab.png` },
  { key: 'data', title: '数据', url: '/pages/data/index', icon: `${CDN}/20240320/6869e247efb44f36a955e1df3e9a098c.png`, selectedIcon: `${CDN}/20240320/23a829e785e1463a86bb72804131935a.png` },
  { key: 'manager', title: '管理', url: '/pages/tool/index', icon: `${CDN}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];

/**
 * 先按 root 过滤（无 root 或含当前职位）；职位配置（appletCustom.custom）为真时再只保留
 * conectCheck 命中 customRole‖url‖key 的项，结果为空则退回 root 过滤结果。
 * 同原 page-tabBar：getCustomList 作用在已按 root 过滤后的列表上（互联 Tab 仍只给 ADMIN）。
 */
function filterTabs(position) {
  const base = TABS.filter((t) => !t.root || t.root.includes(position));
  const custom = wx.getStorageSync(KEYS.APPLET_CUSTOM);
  if (custom && custom.custom && Array.isArray(custom.conectCheck)) {
    const list = base.filter((t) => custom.conectCheck.includes(t.customRole || t.url || t.key));
    if (list.length) return list;
  }
  return base;
}

/** 通用：按职位配置与 root 过滤菜单（管理 Tab 分组 / 入口共用） */
function filterByCustom(items, position) {
  const custom = wx.getStorageSync(KEYS.APPLET_CUSTOM);
  const useCustom = custom && custom.custom;
  return items
    .filter((it) => (useCustom ? custom.conectCheck.includes(it.customRole || it.url || it.title) : (!it.root || it.root.includes(position))))
    .map((it) => (it.children ? { ...it, children: filterByCustom(it.children, position) } : it));
}

module.exports = { TABS, filterTabs, filterByCustom };
