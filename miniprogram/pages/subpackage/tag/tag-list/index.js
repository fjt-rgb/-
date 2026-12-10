/**
 * 标签组列表（原 tag-list + tag-group-list 合并）
 * - 不带 type：搜索 + 类型页签（默认客户标签）；带 type：隐藏页签、标题为类型名（onLoad 设）
 * - 标签组 getAll 全量（去掉永不出现的「查看更多」），组内标签并行 getAll
 * - 标签行可进详情，左滑删除；组内无标签显示「组内暂无标签」
 * - 新建 / 编辑后回传 saved 再刷新，不在 onShow 重拉
 */
const { TAG_TYPES, typeName } = require('../tag-types');
const { guardAdmin } = require('../../../../services/ent');
const tag = require('../../../../services/tag');
const { go } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');

Page({
  data: {
    fixed: false, type: 'CUSTOMER_TAG', typeLabel: '客户标签', tabItems: TAG_TYPES.map((t) => t.name), tabIndex: 0,
    keyword: '', kw: '', groups: [], state: 'loading', closeKey: 0,
  },
  async onLoad(q) {
    if (!(await guardAdmin())) return;
    // 同原 tag-group-list：带任意 type 即固定该类型（未登记的类型标题用原默认「标签管理」）
    const fixed = !!q.type;
    const type = fixed ? q.type : 'CUSTOMER_TAG';
    if (fixed) wx.setNavigationBarTitle({ title: typeName(type) || '标签管理' });
    this.setData({ fixed, type, typeLabel: typeName(type) || '标签', tabIndex: Math.max(0, TAG_TYPES.findIndex((t) => t.type === type)) });
    this.load();
  },
  onPullDownRefresh() { this.load(); },
  // 搜索（原 taro-base Filter）：输入防抖 300ms，确认键立即搜，清空即搜全部
  onKwInput(e) {
    this.setData({ kw: e.detail.value });
    clearTimeout(this.kwTimer);
    this.kwTimer = setTimeout(() => this.onSearch(this.data.kw), 300);
  },
  onKwConfirm() { clearTimeout(this.kwTimer); this.onSearch(this.data.kw); },
  onKwClear() { clearTimeout(this.kwTimer); this.setData({ kw: '' }); this.onSearch(''); },
  onSearch(v) {
    const keyword = (v || '').trim();
    if (keyword === this.data.keyword) return;
    this.setData({ keyword });
    this.load();
  },
  onUnload() { clearTimeout(this.kwTimer); },
  onTabTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    if (index === this.data.tabIndex) return;
    const t = TAG_TYPES[index];
    this.setData({ tabIndex: index, type: t.type, typeLabel: t.name });
    this.load();
  },
  async load() {
    this.seq = (this.seq || 0) + 1;
    const seq = this.seq;
    const { type, keyword } = this.data;
    this.setData({ state: 'loading' });
    try {
      const cats = (await tag.allCatalogs({ type, nameLike: keyword })).data || [];
      const tagRes = await Promise.all(cats.map((c) => tag.groupTags({ type, catalogId: c.id }, { silent: true }).catch(() => null)));
      if (seq !== this.seq) return;
      const groups = cats.map((c, i) => ({
        id: c.id, name: c.name,
        failed: !tagRes[i],
        tags: ((tagRes[i] && tagRes[i].data) || []).map((t) => ({ id: t.id, name: t.name })),
      }));
      this.setData({ groups, state: groups.length ? 'ready' : 'empty' });
    } catch (e) {
      if (seq === this.seq) this.setData({ state: 'error' });
    } finally {
      wx.stopPullDownRefresh();
    }
  },
  openEdit(url) {
    const pages = getCurrentPages();
    (pages.length >= 9 ? wx.redirectTo : wx.navigateTo)({ url, events: { saved: () => this.load() } });
  },
  onAdd() { this.openEdit(`/pages/subpackage/tag/tag-group-edit/index?type=${this.data.type}`); },
  onGroup(e) { this.openEdit(`/pages/subpackage/tag/tag-group-edit/index?type=${this.data.type}&catalogId=${e.currentTarget.dataset.id}`); },
  onTag(e) { go(`/pages/subpackage/tag/tag-info/index?id=${e.currentTarget.dataset.id}`); },
  onDelTag(e) {
    const { gi, ti } = e.currentTarget.dataset;
    const t = this.data.groups[gi].tags[ti];
    const close = () => this.setData({ closeKey: this.data.closeKey + 1 });
    wx.showModal({
      title: '删除标签？', content: `删除「${t.name}」后，已打上该标签的对象将不再显示该标签`, confirmText: '删除', confirmColor: '#ff4d4f',
      success: async (r) => {
        close();
        if (!r.confirm) return;
        try {
          await tag.deleteTag(t.id);
          const tags = this.data.groups[gi].tags.filter((x) => x.id !== t.id);
          this.setData({ [`groups[${gi}].tags`]: tags });
          toast('已删除', 'success');
        } catch (err) { /* 请求层已提示 */ }
      },
    });
  },
});
