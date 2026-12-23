/**
 * 标签组列表（原 tag-list + tag-group-list 合并）
 * - 不带 type：搜索 + 类型页签（默认客户标签）；带 type：隐藏页签、标题为类型名（onLoad 设）
 * - 标签组 getAll 全量（去掉永不出现的「查看更多」），组内标签并行 getAll
 * - 标签行左滑删除；组内无标签显示「组内暂无标签」
 * - 新建 / 编辑后回传 saved 再刷新，不在 onShow 重拉
 */
const { TAG_TYPES, typeName } = require('../tag-types');
const { guardAdmin } = require('../../../../services/ent');
const tag = require('../../../../services/tag');
const { go } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');

function equipmentIcon(name) {
  const label = (name || '').trim().replace(/\s+/g, '').toUpperCase();
  const referenceIcons = { 显示器: 'monitor', KT板: 'board', 电视机: 'screen' };
  if (Object.prototype.hasOwnProperty.call(referenceIcons, label)) return referenceIcons[label];
  if (/扫描|扫码|scanner|barcode/i.test(label)) return 'scanner';
  if (/收银|^pos(?:$|机|\b)/i.test(label)) return 'terminal';
  if (/^kt\s*板/i.test(label)) return 'board';
  if (/显示器|屏幕/.test(label)) return 'monitor';
  if (/电视|^tv(?:$|机|\b)/i.test(label)) return 'screen';
  if (/智能机|手机|平板|phone|tablet/i.test(label)) return 'mobile';
  if (/仓库|库房/.test(label)) return 'warehouse';
  if (/门店|店铺/.test(label)) return 'store';
  return 'tag';
}

function shopIcon(name, groupName) {
  const label = (name || '').trim();
  if (/旗舰/.test(label)) return 'flagship';
  if (/服务商/.test(label)) return 'partner';
  if (/等级/.test(groupName || '') || /^等级/i.test(label)) return 'grade';
  if (/规模/.test(groupName || '') || /^(大店|小店)$/.test(label)) return 'size';
  if (/种类|类型/.test(groupName || '') || /社区|校园|商场/.test(label)) return 'store';
  return 'tag';
}

function streamIcon(name) {
  const label = (name || '').trim();
  if (/关键词/.test(label)) return 'keyword';
  if (/区域/.test(label)) return 'region';
  if (/加盟/.test(label)) return 'store';
  if (/供应/.test(label)) return 'supplier';
  return 'tag';
}

const tagIcons = { EQUIPMENT_TAG: equipmentIcon, SHOP_TAG: shopIcon, STREAM_TAG: streamIcon };

Page({
  data: {
    fixed: false, styledTags: false, couponNative: false, activityNative: false, type: 'CUSTOMER_TAG', typeLabel: '客户标签', tabItems: TAG_TYPES.map((t) => t.name), tabIndex: 0,
    keyword: '', kw: '', groups: [], state: 'loading', closeKey: 0,
  },
  async onLoad(q) {
    if (!(await guardAdmin())) return;
    // 同原 tag-group-list：带任意 type 即固定该类型（未登记的类型标题用原默认「标签管理」）
    const fixed = !!q.type;
    const type = fixed ? q.type : 'CUSTOMER_TAG';
    const styledTags = fixed && Object.prototype.hasOwnProperty.call(tagIcons, type);
    const couponNative = fixed && type === 'COUPON_TAG';
    const activityNative = fixed && type === 'ACTIVITY_TAG';
    if (fixed) wx.setNavigationBarTitle({ title: typeName(type) || '标签管理' });
    this.setData({ fixed, styledTags, couponNative, activityNative, type, typeLabel: typeName(type) || '标签', tabIndex: Math.max(0, TAG_TYPES.findIndex((t) => t.type === type)) });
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
    const iconFor = this.data.styledTags ? tagIcons[type] : null;
    this.setData({ state: 'loading' });
    try {
      const cats = (await tag.allCatalogs({ type, nameLike: keyword })).data || [];
      const tagRes = await Promise.all(cats.map((c) => tag.groupTags({ type, catalogId: c.id }, { silent: true }).catch(() => null)));
      if (seq !== this.seq) return;
      const groups = cats.map((c, i) => ({
        id: c.id, name: c.name,
        failed: !tagRes[i],
        tags: ((tagRes[i] && tagRes[i].data) || []).map((t) => ({
          id: t.id, name: t.name,
          icon: iconFor ? iconFor(t.name, c.name) : '',
        })),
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
  onTagTap(e) { if (this.data.styledTags) this.onGroup(e); },
  onDelTag(e) {
    const { gi, ti } = e.currentTarget.dataset;
    const group = this.data.groups[gi];
    const t = group && group.tags[ti];
    const close = () => this.setData({ closeKey: this.data.closeKey + 1 });
    if (!t || this.deletingTag) { close(); return; }
    if (group.tags.length <= 1) { close(); toast('至少需要一个标签'); return; }
    const type = this.data.type;
    this.deletingTag = true;
    wx.showModal({
      title: '删除标签？', content: `删除「${t.name}」后，已打上该标签的对象将不再显示该标签`, confirmText: '删除', confirmColor: '#ff4d4f',
      success: async (r) => {
        close();
        try {
          if (!r.confirm) return;
          const { data: latest } = await tag.groupTags({ type, catalogId: group.id });
          if (!Array.isArray(latest) || !latest.some((item) => item.id === t.id)) {
            toast('标签已变化，请刷新后重试');
            return;
          }
          if (latest.length <= 1) { toast('至少需要一个标签'); return; }
          await tag.deleteTag(t.id);
          await this.load();
          toast('已删除', 'success');
        } catch (err) { /* 请求层已提示 */ } finally { this.deletingTag = false; }
      },
      fail: () => { this.deletingTag = false; close(); },
    });
  },
});
