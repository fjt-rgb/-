/**
 * 标签中心（原 pages/subpackage/tag/index，InfoPage：标签 | 管理）
 * 界面同老版：橙色头（info-shell 默认）+ 默认头卡图标、大数字卡、标签类型列表。
 * 重构：类型统一一份常量（16 类，A33）；点类型进 tag-list?type=，目标页自己设标题。
 */
const { TAG_TYPES } = require('./tag-types');
const { guardAdmin } = require('../../../services/ent');
const tag = require('../../../services/tag');
const { go } = require('../../../utils/nav');

Page({
  data: {
    tabs: [
      { title: '标签', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    // 原 InfoPage 默认头卡图标
    heroIcon: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E7%AE%A1%E7%90%86%E8%82%A1%E4%B8%9C.svg',
    current: 0,
    types: TAG_TYPES,
    count: '',
    menu: [{ title: '配置标签使用规则', desc: '配置标签使用规则，招商加盟、团餐', url: '/pages/subpackage/tag/tag-rule/index', icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E6%A0%87%E7%AD%BE%E8%A7%84%E5%88%99.png' }],
  },
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.loadCount();
  },
  onShow() {
    // 从列表 / 编辑页回来时总数可能变化
    if (this.loaded) this.loadCount();
  },
  onPullDownRefresh() { this.loadCount(); },
  async loadCount() {
    try {
      const count = await tag.countTags();
      this.loaded = true;
      this.setData({ count });
    } catch (e) {
      this.setData({ count: '—' });
    } finally {
      wx.stopPullDownRefresh();
    }
  },
  onTab(e) { this.setData({ current: e.detail.index }); },
  toAll() { go('/pages/subpackage/tag/tag-list/index'); },
  onType(e) { go(`/pages/subpackage/tag/tag-list/index?type=${e.currentTarget.dataset.type}`); },
});
