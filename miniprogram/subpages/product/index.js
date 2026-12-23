/**
 * 商品首页（原 subpages/product/index，InfoPage 橙色）：商品 Tab · 菜单 Tab · 管理 Tab
 * 商品 Tab：企业全部商品、商品数据（统计 + 日期范围 / 数据指标 + 折线）、商品类型、商品管理、最新动态
 * 菜单 Tab：企业全部菜单、菜单数据、菜单管理、最新动态
 * 重构：按老版复刻区块与顺序；无统计值时保留图表坐标轴，
 *       有接口的显示真实数（商品总数、菜单商品数）；「门店菜单」走 选门店 → 门店商品（原链到商品标签，死链）；
 *       「菜单模版」「模板绑定」原无地址，点按提示开发中；「创建一个菜单」同门店菜单入口（原误链到创建卡券）；页面内校验管理员
 */
const svc = require('../../services/product');
const { openPage, go } = require('../../utils/nav');
const { toast, lastDays } = require('../../utils/util');
const { getStaffPosition } = require('../../utils/seller');

const A = 'https://feibingassets.cdn.bcebos.com';
const IMG = `${A}/images/connect`;
const TYPE_ICON = `${A}/iconfont/%E6%A0%87%E7%AD%BE.svg`;
const DASH = '—';

/** 每个 Tab 的头卡（原 tabList showHeader / icon / description / functionTitle） */
const HEROES = [
  {
    icon: `${A}/common/%E5%95%86%E5%93%81%E7%99%BD%E8%89%B2.svg`,
    title: '商品',
    desc: '建立一站式标准化从物料、BOM、产品、商品的全体系管理能力。',
    create: '商品',
    createIcon: `${A}/common/%E5%95%86%E5%93%81%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`,
  },
  {
    icon: `${A}/common/%E7%82%B9%E8%8F%9C%E5%8D%95icon%E7%99%BD%E8%89%B2.svg`,
    title: '菜单',
    desc: '菜单是商品铺货的分发载体，我们通过菜单快速将商品在渠道门店上下架。',
    create: '菜单',
    createIcon: `${A}/common/%E7%82%B9%E8%8F%9C%E5%8D%95%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`,
  },
];

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '商品', icon: `${A}/common/%E5%95%86%E5%93%81%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E5%95%86%E5%93%81%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '菜单', icon: `${A}/common/%E7%82%B9%E8%8F%9C%E5%8D%95icon%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E7%82%B9%E8%8F%9C%E5%8D%95%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    hero: HEROES[0],
    dash: DASH,
    count: DASH,
    menuCount: DASH,
    dates: ['近7天', '近30天', '自定义'],
    chartDates: [],
    chart: {
      product: { date: 0, target: 0, names: ['新增商品', '商品总数'] },
      menu: { date: 0, target: 0, names: ['新增菜单', '菜单总数'] },
    },
    types: svc.SYS_TYPES.map((t) => ({ name: t.name, type: t.type, icon: t.icon })),
    trends: [], trendsLoading: true, trendsError: false,
    tools: [
      { key: 'tag', title: '商品标签', icon: `${IMG}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png` },
    ],
    menuTools: [
      { key: 'menuTpl', title: '菜单模版', icon: `${A}/iconfont/H.svg` },
      { key: 'menuBind', title: '模板绑定', icon: `${A}/iconfont/%E6%9F%A5%E7%9C%8B.svg` },
      { key: 'menu', title: '门店菜单', icon: `${A}/iconfont/%E6%9F%A5%E7%9C%8B-2.svg` },
    ],
    menus: [
      { key: 'type', title: '商品类型管理', desc: '通过定义不同商品的类型，我们可以根据使用场景找到对应类型的商品', icon: `${IMG}/%E5%95%86%E5%93%81%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '商品分组管理', desc: '通过定义不同的场景分组，我们可以结合需要的场景对商品进行分组管理', icon: `${IMG}/%E5%95%86%E5%93%81%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '商品标签管理', desc: '通过自定义定商品标签，我们可以更细分的管理商品。', icon: `${IMG}/%E5%95%86%E5%93%81%E6%A0%87%E7%AD%BE.png` },
    ],
  },

  async onLoad() {
    this.setData({ chartDates: [lastDays(7), lastDays(30), ['']] });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.loaded = true;
    this.load();
  },
  onShow() { if (this.loaded && this.hidden) { this.hidden = false; this.loadCount(); this.loadTrends(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() {
    if (!this.loaded) { wx.stopPullDownRefresh(); return; }
    this.load().then(() => wx.stopPullDownRefresh());
  },

  load() { return Promise.all([this.loadCount(), this.loadTypes(), this.loadTrends()]); },
  async loadCount() {
    const [all, menu] = await Promise.all([
      svc.listPlatform({ pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0).catch(() => null),
      svc.list({ pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0).catch(() => null),
    ]);
    const patch = {};
    if (all !== null) patch.count = all;
    if (menu !== null) patch.menuCount = menu;
    this.setData(patch);
  },
  async loadTypes() {
    try {
      const res = await svc.customTypes({ silent: true });
      const custom = (res.data || []).map((c) => {
        let logo = '';
        try { logo = (JSON.parse(c.body || '{}') || {}).logo; } catch (e) { logo = ''; }
        return { name: c.title, type: c.id, icon: logo || TYPE_ICON };
      });
      this.setData({ types: svc.SYS_TYPES.map((t) => ({ name: t.name, type: t.type, icon: t.icon })).concat(custom) });
    } catch (e) { /* 只显示系统类型 */ }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints('', { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },

  onTab(e) {
    const tab = e.detail.index;
    this.setData({ tab, hero: HEROES[tab] || HEROES[0] });
  },
  /** 日期范围 / 数据指标 */
  onDate(e) { this.setData({ [`chart.${e.currentTarget.dataset.k}.date`]: e.detail.index }); },
  onTarget(e) { this.setData({ [`chart.${e.currentTarget.dataset.k}.target`]: e.detail.index }); },

  onCreate() {
    if (this.data.tab === 1) { this.open('menu'); return; }
    openPage('/compon/type-list/index?mode=pick&type=GOODS_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择商品类型'), {
      extraGroups: svc.SYS_TYPE_GROUPS, gotoUrl: '/subpages/product/product-edit-new/index?from=index',
    }).catch(() => {});
  },
  onAll() { go('/subpages/product/product-list-new/index'); },
  /** 商品类型「查看全部」：原进旧 product-list（筛选格为「商品类型」），即 grid=type 视图 */
  onAllTypes() { go('/subpages/product/product-list-new/index?view=all&grid=type'); },
  onAllMenu() { go('/subpages/product/product-list-new/index?view=menu'); },
  onType(e) {
    const t = this.data.types[e.currentTarget.dataset.i];
    go(`/subpages/product/product-list-new/index?type=${encodeURIComponent(t.type)}&name=${encodeURIComponent(t.name)}`);
  },
  onTool(e) { this.open(e.currentTarget.dataset.key); },
  async open(key) {
    if (key === 'tag') go('/pages/subpackage/tag/tag-list/index?type=PRODUCT_TAG');
    else if (key === 'group') go('/pages/subpackage/group/group-list/index?kind=product');
    else if (key === 'type') {
      openPage('/compon/type-list/index?mode=manage&type=GOODS_TYPE_MANAGE', { extraGroups: svc.SYS_TYPE_GROUPS }).catch(() => {});
    } else if (key === 'menu') {
      // A6：门店菜单 → 选门店 → 门店商品
      const picked = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: [] }).catch(() => null);
      const list = Array.isArray(picked) ? picked : ((picked && (picked.items || picked.list)) || []);
      const shop = list[0];
      if (shop) go(`/pages/store-product/list/index?shopId=${shop.id}&shopType=${shop.type || ''}&shopName=${encodeURIComponent(shop.name || '')}`);
    } else {
      // 菜单模版 / 模板绑定：原版无跳转地址
      toast('功能开发中，敬请期待');
    }
  },
  onAllTrends() { go('/compon/trends-list/index?targetType=VINCI_SC_PRODUCT'); },
  onTrend(e) {
    const t = (e.detail.item && e.detail.item.target) || {};
    if (t.id) go(`/subpages/product/product-info/index?id=${t.id}`);
  },
});
