/**
 * 铺位首页（原 src/subpages/poi/index）
 * 页签：点位 / 商业体 / 管理（A7：「授权」页签隐藏，连带 cert-from）
 * 重构：本月 / 年度新增按 createdTimeGte 的 total；每个页签按自身 targetType 取动态；
 *      创建经 eventChannel 交给 compon/type-list；首屏骨架，回到页面静默刷新
 */
const svc = require('../../services/poi');
const { openPage, go } = require('../../utils/nav');
const { isAdmin, extraGroups, monthStart, yearStart } = require('./lib');

const C = 'https://feibingassets.cdn.bcebos.com/common';
const M = 'https://feibingassets.cdn.bcebos.com/images/connect';
const TABS = [
  { key: 'poi', title: '点位', icon: `${C}/%E7%82%B9%E4%BD%8D%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${C}/%E7%82%B9%E4%BD%8D%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`, heroIcon: `${C}/%E7%82%B9%E4%BD%8D%E7%99%BD%E8%89%B2.svg`, desc: '点位是开店的重要资源，在这里统一维护公司点位开发信息。' },
  { key: 'pob', title: '商业体', icon: `${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`, heroIcon: `${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E7%99%BD%E8%89%B2.svg`, desc: '商业体是点位基础主数据之一，在这里统一维护公司商业体开发信息。' },
  { key: 'manage', title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
];
const ICON_TYPE = `${M}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`;
const ICON_GROUP = `${M}/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E5%88%86%E7%BB%84.png`;
const ICON_TAG = `${M}/%E5%AA%92%E4%BD%93%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png`;

/** 基础工具 / 管理入口：act 决定点按行为 */
const BASE = {
  poi: [{ name: '点位类型', icon: ICON_TYPE, act: 'type' }, { name: '点位分组', icon: ICON_GROUP, act: 'group' }, { name: '点位标签', icon: ICON_TAG, act: 'tag' }],
  pob: [{ name: '商业体类型', icon: ICON_TYPE, act: 'type' }, { name: '商业体分组', icon: ICON_GROUP, act: 'group' }, { name: '商业体标签', icon: ICON_TAG, act: 'tag' }],
};
const MANAGE = [
  { kind: 'poi', act: 'type', icon: ICON_TYPE, title: '点位类型管理', desc: '通过定义不同点位的类型，我们可以根据使用场景使用对应类型的点位。' },
  { kind: 'poi', act: 'group', icon: ICON_GROUP, title: '点位分组管理', desc: '通过定义不同的场景分组，我们可以结合点位的场景对点位进行分组管理' },
  { kind: 'poi', act: 'tag', icon: ICON_TAG, title: '点位标签管理', desc: '通过定义点位标签，我们可以更加细分的管理点位。' },
  { kind: 'pob', act: 'type', icon: ICON_TYPE, title: '商业体类型管理', desc: '通过定义不同商业体的类型，我们可以根据使用场景使用对应类型的商业体。' },
  { kind: 'pob', act: 'group', icon: ICON_GROUP, title: '商业体分组管理', desc: '通过定义不同的场景分组，我们可以结合商业体的场景对商业体进行分组管理' },
  { kind: 'pob', act: 'tag', icon: ICON_TAG, title: '商业体标签管理', desc: '通过定义商业体标签，我们可以更加细分的管理商业体。' },
];

Page({
  data: {
    denied: false,
    tabs: TABS.map(({ title, icon, selectedIcon }) => ({ title, icon, selectedIcon })),
    current: 0,
    tab: TABS[0],
    ready: false,
    stat: { poi: { total: 0, month: 0, year: 0 }, pob: { total: 0, month: 0, year: 0 } },
    typeTabs: svc.POI_TYPE_TABS.map((t) => t.label),
    typeIndex: 0,
    typeRows: [],
    typeMore: false,
    typeOpen: false,
    base: BASE,
    manage: MANAGE,
    trends: { poi: [], pob: [] },
    trendsState: { poi: 'loading', pob: 'loading' },
  },

  async onLoad() {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.setTypeRows(0, false);
    this.loaded = true;
    this.refresh();
  },
  onShow() {
    // 回到页面：有写操作才静默刷新，保留旧数据（首次由 onLoad 拉）
    const v = svc.stamp.poi + svc.stamp.pob;
    if (this.loaded && this.seen !== undefined && this.seen !== v) this.refresh();
    this.seen = v;
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.refresh().then(() => wx.stopPullDownRefresh()); },

  async refresh() {
    const kinds = ['poi', 'pob'];
    const stats = await Promise.all(kinds.map((k) => Promise.all([
      svc.total(k), svc.total(k, { createdTimeGte: monthStart() }), svc.total(k, { createdTimeGte: yearStart() }),
    ])));
    const stat = {};
    kinds.forEach((k, i) => { stat[k] = { total: stats[i][0], month: stats[i][1], year: stats[i][2] }; });
    this.setData({ stat, ready: true });
    kinds.forEach((k) => this.loadTrends(k));
  },

  /** 动态：各页签按自身 targetType 各取一次（原三次请求后到者覆盖） */
  async loadTrends(kind) {
    if (!this.data.trends[kind].length) this.setData({ [`trendsState.${kind}`]: 'loading' });
    try {
      const res = await svc.footprints(svc.KIND[kind].trends, '', 10);
      this.setData({ [`trends.${kind}`]: res.data || [], [`trendsState.${kind}`]: 'ready' });
    } catch (e) {
      this.setData({ [`trendsState.${kind}`]: 'error' });
    }
  },
  onRetryTrends(e) { this.loadTrends(e.currentTarget.dataset.kind); },

  onTab(e) {
    const current = e.detail.index;
    this.setData({ current, tab: TABS[current] });
  },

  /** 点位类型分段：每组超过 5 个显示「展开更多」 */
  setTypeRows(typeIndex, typeOpen) {
    const all = svc.POI_TYPE_TABS[typeIndex].children;
    this.setData({ typeIndex, typeOpen, typeMore: all.length > 5, typeRows: typeOpen ? all : all.slice(0, 5) });
  },
  onTypeTab(e) { this.setTypeRows(Number(e.currentTarget.dataset.i), false); },
  onTypeMore() { this.setTypeRows(this.data.typeIndex, !this.data.typeOpen); },
  onTypeRow(e) {
    const it = this.data.typeRows[e.currentTarget.dataset.i];
    go(`/subpages/poi/list?kind=poi&type=${it.type}`);
  },

  kind() { return TABS[this.data.current].key; },

  /** 创建一个点位 / 商业体：公共选择类型页 → 表单（type 经 query + init） */
  onCreate() {
    const kind = this.kind();
    const cfg = svc.KIND[kind];
    openPage(`/compon/type-list/index?mode=pick&type=${cfg.typeManage}&headTitle=${encodeURIComponent('选择类型')}`, {
      extraGroups: extraGroups(cfg.options), gotoUrl: `/subpages/poi/form?kind=${kind}`,
    }).catch(() => {});
  },
  onAll(e) { go(`/subpages/poi/list?kind=${e.currentTarget.dataset.kind}`); },
  onAllTrends(e) { go(`/compon/trends-list/index?targetType=${svc.KIND[e.currentTarget.dataset.kind].trends}`); },

  onBase(e) { const { kind, act } = e.currentTarget.dataset; this.open(kind, act); },
  onManage(e) { const it = MANAGE[e.currentTarget.dataset.i]; this.open(it.kind, it.act); },
  open(kind, act) {
    const cfg = svc.KIND[kind];
    if (act === 'type') {
      openPage(`/compon/type-list/index?mode=manage&type=${cfg.typeManage}`, { extraGroups: extraGroups(cfg.options, true) }).catch(() => {});
    } else if (act === 'group') {
      go(`/subpages/shop/classify?kind=${kind}Group`);
    } else {
      go(`/pages/subpackage/tag/tag-list/index?type=${cfg.tagCode}`);
    }
  },
});
