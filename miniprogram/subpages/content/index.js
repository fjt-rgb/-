/**
 * 素材门户（原 src/subpages/source/index）：内容库 / 素材 / 频道 三个看板 + 管理入口
 * 重构：总数取列表 total 不拉全量；「共有内容素材」取全部素材 total；素材页签单层卡片；
 * B1：本月新增、活跃客户数无统计接口，按原版位置显示「—」；折线保留日期坐标轴。
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { go, openPage } = require('../../utils/nav');
const { lastDays } = require('../../utils/util');

const CDN = C.CDN;
const IMG = C.IMG;
const TABS = [
  { title: '内容库', image: `${CDN}/common/%E5%86%85%E5%AE%B9%E5%BA%93.svg`, selectedImage: `${CDN}/common/%E5%86%85%E5%AE%B9%E5%BA%93act.svg`,
    icon: `${CDN}/common/%E5%86%85%E5%AE%B9%E5%BA%93m.svg`, desc: '通过内容库把内容素材更好的组织起来。', createX: '内容库' },
  { title: '素材', image: `${CDN}/common/%E7%B4%A0%E6%9D%9011.svg`, selectedImage: `${CDN}/common/%E7%B4%A0%E6%9D%90111act.svg`,
    icon: `${CDN}/common/%E7%B4%A0%E6%9D%9011m.svg`, desc: '一站式创建和管理不同类型的内容素材。', createX: '素材' },
  { title: '频道', image: `${CDN}/common/%E9%A2%91%E9%81%9312.svg`, selectedImage: `${CDN}/common/%E9%A2%91%E9%81%93%201act.svg`,
    icon: `${CDN}/common/%E9%A2%91%E9%81%93%20m.svg`, desc: '通过频道作为内容的输出窗口', createX: '频道' },
  { title: '管理', image: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedImage: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
];

const ICON_TYPE = `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`;
const ICON_GROUP = `${IMG}/%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png`;
const ICON_TAG = `${IMG}/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png`;
const MENU = [
  { key: 'spaceType', title: '内容库类型管理', desc: '通过定义不同的内容库的类型，我们可以根据使用场景使用对应类型的内容库。', icon: ICON_TYPE },
  { key: 'spaceGroup', title: '内容库分组管理', desc: '通过定义不同的内容库场景分组，我们可以结合内容的使用场景对内容库进行分组管理。', icon: ICON_GROUP },
  { key: 'spaceTag', title: '内容库标签管理', desc: '通过定义内容库标签，我们可以更细分的管理内容库。', icon: ICON_TAG },
  { key: 'materialType', title: '素材类型管理', desc: '通过定义不同的素材的类型，我们可以根据使用场景使用对应类型的素材。', icon: ICON_TYPE },
  { key: 'materialGroup', title: '素材分组管理', desc: '通过定义不同的素材场景分组，我们可以结合内容的使用场景对素材进行分组管理。', icon: ICON_GROUP },
  { key: 'materialTag', title: '素材标签管理', desc: '通过定义素材标签，我们可以更细分的管理素材。', icon: ICON_TAG },
  { key: 'channelGroup', title: '频道分组管理', desc: '通过定义不同的频道场景分组，我们可以结合内容的使用场景对频道进行分组管理。', icon: ICON_TYPE },
];

const DEFAULT_TYPE_LOGO = 'https://dldir1.qq.com/foxmail/icon/oa/10040_100000005_in.svg';

Page({
  data: {
    denied: false,
    tabs: TABS, current: 0, menu: MENU,
    // G7：info-shell 底部图标 Tab 形状 {title, icon, selectedIcon}
    shellTabs: TABS.map((t) => ({ title: t.title, icon: t.image, selectedIcon: t.selectedImage })),
    chartRanges: ['近7天', '近30天'], chartRange: 0, chartDates: [],
    spaceTotal: '—', materialTotal: '—', channelTotal: '—',
    spaceTypes: [], spaceTypesLoading: true, spaceFold: true,
    materialGroups: C.SOURCE_TYPES.map((g) => ({ type: g.type, short: g.name.slice(0, 2), children: g.children })),
    groupCurrent: 0, materialFold: true,
    trends: [], trendState: 'loading', error: '',
  },

  async onLoad() {
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.loaded = true;
    this.setData({ chartDates: [lastDays(7), lastDays(30)] });
    this.loadCounts();
    this.loadSpaceTypes();
    this.loadTrends();
  },
  onShow() {
    if (this._shown && this.loaded) { this.loadCounts(); this.loadTrends(); }
    this._shown = true;
  },
  onPullDownRefresh() {
    if (this.data.denied) { wx.stopPullDownRefresh(); return; } 
    Promise.all([this.loadCounts(), this.loadSpaceTypes(), this.loadTrends()]).finally(() => wx.stopPullDownRefresh());
  },

  async loadCounts() {
    const [spaceTotal, materialTotal, channel] = await Promise.all([
      svc.countSpaces().catch(() => '—'),
      svc.countMaterials().catch(() => '—'),
      svc.listCatalogs('CONTENT_CHANNEL_MANAGE', { pageSize: 1 }).then((r) => r.total || 0).catch(() => '—'),
    ]);
    this.setData({ spaceTotal, materialTotal, channelTotal: channel });
  },

  /** 内容库类型：系统（图片库 / 知识库）+ 企业自定义 */
  async loadSpaceTypes() {
    const sys = C.SPACE_TYPES.flatMap((g) => g.children.map((c) => ({ id: c.type, title: c.name, logo: c.icon })));
    const custom = await svc.listCustomTypes('CONTENT_TYPE_MANAGE').catch(() => []);
    const list = sys.concat(custom.map((t) => ({ id: t.id, title: t.title, logo: (C.safeParse(t.body, {}) || {}).logo || DEFAULT_TYPE_LOGO })));
    this.setData({ spaceTypes: list, spaceTypesLoading: false });
  },

  async loadTrends() {
    if (!this.data.trends.length) this.setData({ trendState: 'loading' });
    const res = await svc.listFootprints('VINCI_CC_SPACE', 20).catch(() => null);
    if (!res) { this.setData({ trendState: this.data.trends.length ? 'ready' : 'error' }); return; }
    this.setData({ trends: res.data || [], trendState: 'ready' });
  },

  onChartRange(e) { this.setData({ chartRange: e.detail.index }); },

  onTab(e) { this.setData({ current: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },

  /** 「创建一个X」 */
  async onCreate() {
    const { current } = this.data;
    if (current === 0) {
      const saved = await H.createSpace();
      if (saved) go('/subpages/content/space-list');
    } else if (current === 1) {
      const saved = await H.createMaterial();
      if (saved) go('/subpages/content/material-list');
    } else if (current === 2) {
      const saved = await openPage('/subpages/content/channel-form', undefined, 'saved');
      if (saved) go('/subpages/content/channel-list');
    }
  },

  toSpaceList() { go('/subpages/content/space-list'); },
  toSpaceType(e) {
    const { id, title } = e.currentTarget.dataset;
    go(`/subpages/content/space-list?type=${id}&title=${encodeURIComponent(title)}`);
  },
  toggleSpaceFold() { this.setData({ spaceFold: !this.data.spaceFold }); },

  toMaterialList() { go('/subpages/content/material-list'); },
  onGroupTab(e) { this.setData({ groupCurrent: Number(e.currentTarget.dataset.i), materialFold: true }); },
  toMaterialType(e) {
    const { type, name } = e.currentTarget.dataset;
    go(`/subpages/content/material-list?type=${type}&name=${encodeURIComponent(name)}`);
  },
  toggleMaterialFold() { this.setData({ materialFold: !this.data.materialFold }); },

  toChannelList() { go('/subpages/content/channel-list'); },
  toTrends() { go(`${H.ROUTES.trends}?targetType=VINCI_CC_SPACE`); },

  onMenu(e) {
    const { key } = e.currentTarget.dataset;
    const typeList = (type, groups, title) => openPage(`${H.ROUTES.typeList}?mode=manage&type=${type}&headTitle=${encodeURIComponent(title)}`, { extraGroups: C.extraGroupsOf(groups) });
    const map = {
      spaceType: () => typeList('CONTENT_TYPE_MANAGE', C.SPACE_TYPES, '内容库类型'),
      spaceGroup: () => go('/subpages/content/group-manage?kind=space'),
      spaceTag: () => go(`${H.ROUTES.tagManage}?type=CONTENT_TAG`),
      materialType: () => typeList('FILE_TYPETWO_MANAGE', C.SOURCE_TYPES, '素材类型'),
      materialGroup: () => go('/subpages/content/group-manage?kind=material'),
      materialTag: () => go(`${H.ROUTES.tagManage}?type=MATERIALG_TAG`),
      channelGroup: () => go('/subpages/content/group-manage?kind=channel'),
    };
    const fn = map[key];
    if (fn) Promise.resolve(fn()).catch(() => {});
  },
});
