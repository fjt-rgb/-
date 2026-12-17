/**
 * 门店首页（原 src/subpages/shop/index）页签：门店 / 门店网格 / 管理
 * 重构：统一品牌色；网格数按网格目录 SHOPGRID 计数、本月新增按创建时间；两个 Tab 各取各的动态；
 *      两 Tab 同一套日期 + 指标控件，切换重请求（自定义区间暂隐藏）；B1：活跃门店 / 网格数无接口，格子保留显示「—」；动态卡标题「最新动态」
 */
const svc = require('../../services/shop');
const { openPage, go } = require('../../utils/nav');
const { lastDays } = require('../../utils/util');
const { R, isAdmin, extraGroups } = require('./lib');

const F = 'https://fbbc.cdn.bcebos.com';
const M = 'https://feibingassets.cdn.bcebos.com/images/connect';
const TABS = [
  { key: 'shop', title: '门店', icon: `${F}/20250408/d15157789f3b4cb2a27f24f0e73df901.png`, selectedIcon: `${F}/20250408/2e43b016db1c4c9399845a17ff8d523b.png`, heroIcon: `${F}/20250408/90d8fa59cd2e4b4fb452165a1088d904.png`, createIcon: `${F}/20250408/9b1df3e3f16942efbf6971ab24f77f83.png`, desc: '门店是线下连锁企业最基础的经营单元，在这里从加盟到开店到经营一站式管理门店全生命周期', create: '门店' },
  { key: 'grid', title: '门店网格', icon: `${F}/20250408/1ee6ed4dce9c478685c68bec6b9223ae.png`, selectedIcon: `${F}/20250408/fab358abf10e4094b1c353e71899cc61.png`, heroIcon: `${F}/20250408/bbdabacc9b2a4ef6a23e097fc77b705e.png`, createIcon: `${F}/20250408/fab358abf10e4094b1c353e71899cc61.png`, desc: '门店网格针对不同区域，不同类型的门店进行网格化精细化管理，提升门店的精细化运营程度', create: '网格' },
  { key: 'manage', title: '管理', icon: `${F}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${F}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];
const MANAGE = [
  { act: 'type', title: '门店类型管理', icon: `${M}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, desc: '通过定义不同的门店类型，我们可以根据场景使用对应类型的门店进行业务管理' },
  { act: 'group', title: '门店分组管理', icon: `${M}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, desc: '通过定义不同的场景分组，我们可以结合门店的场景对门店进行分组' },
  { act: 'tag', title: '门店标签管理', icon: `${M}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, desc: '企业门店标签由管理员或一级管理规则的负责人配置。配置后，企业成员可以对门店打企业门店标签' },
  { act: 'org', title: '门店架构管理', icon: `${M}/%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86%E6%9E%B6%E6%9E%84.png`, desc: '企业门店架构管理由管理员或一级管理规则的负责人配置的门店管理组织层级' },
  { act: 'city', title: '门店城市区域管理', icon: `${M}/%E9%97%A8%E5%BA%97%E5%9F%8E%E5%B8%82%E6%9E%B6%E6%9E%84.png`, desc: '企业门店城市区域根据中国省市区层级对门店进行管理' },
  { act: 'joinWay', title: '门店裂变群管理', icon: `${M}/%E5%AE%A2%E6%88%B7%E7%BE%A4%E6%A8%A1%E7%89%88.png`, desc: '企业门店裂变群配置管理' },
];
const CHART = {
  shop: { api: 'vinci_seller_shop_count_stat', keys: ['shopcount', 'totalshopcount'], names: ['新增门店', '门店总数'], trends: 'sellerShop' },
  grid: { api: 'vinci_date_shop_group_data_stat', keys: ['gridcount', 'totalgridcount'], names: ['新增网格', '网格总数'], trends: 'VINCI_SC_SHOP' },
};
const DATES = ['近7天', '近30天'];

function monthStart() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }

function gridCount(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const count = Number(value);
  return Number.isFinite(count) ? count : null;
}

Page({
  data: {
    denied: false,
    tabs: TABS.map(({ title, icon, selectedIcon }) => ({ title, icon, selectedIcon })),
    current: 0,
    tab: TABS[0],
    manage: MANAGE,
    ready: false,
    stat: { shops: 0, shopsMonth: 0, staffs: 0, grids: 0, gridsMonth: 0 },
    dates: DATES,
    chart: {
      shop: { date: 0, target: 0, x: [], series: [], state: 'loading', names: CHART.shop.names },
      grid: { date: 0, target: 0, x: [], series: [], state: 'loading', names: CHART.grid.names },
    },
    trends: { shop: [], grid: [] },
    trendsState: { shop: 'loading', grid: 'loading' },
  },

  async onLoad() {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.loaded = true;
    this.refresh();
  },
  onShow() {
    // 子页回传 saved 时置 dirty，回到页面静默刷新
    if (this.loaded && this.dirty) { this.dirty = false; this.refresh(); }
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.refresh().then(() => wx.stopPullDownRefresh()); },

  refresh() {
    ['shop', 'grid'].forEach((k) => { this.loadChart(k); this.loadTrends(k); });
    return this.loadStat();
  },

  async loadStat() {
    const total = (p) => p.then((r) => r.total || 0, () => 0);
    const [shops, shopsMonth, staffs, grids] = await Promise.all([
      total(svc.list({ pageNum: 1, pageSize: 1 }, { silent: true })),
      total(svc.list({ pageNum: 1, pageSize: 1, status: 'PUBLISHED', createdTimeGte: monthStart(), createdTimeLte: Date.now() }, { silent: true })),
      total(svc.staffCount()),
      svc.listCatalogs('SHOPGRID', { silent: true }).then((r) => r.data || [], () => []),
    ]);
    const ms = monthStart();
    const gridsMonth = grids.filter((g) => new Date(typeof g.createdTime === 'string' ? g.createdTime.replace(/-/g, '/') : g.createdTime).getTime() >= ms).length;
    this.setData({ stat: { shops, shopsMonth, staffs, grids: grids.length, gridsMonth }, ready: true });
  },

  async loadChart(k) {
    const dateType = this.data.chart[k].date === 0 ? 7 : 30;
    this.chartRequests = this.chartRequests || {};
    const request = this.chartRequests[k] = {};
    this.setData({ [`chart.${k}.state`]: 'loading' });
    try {
      const rows = await svc.statRows(CHART[k].api, { dateType });
      if (request !== this.chartRequests[k]) return;
      this.rows = this.rows || {};
      this.rows[k] = rows;
      this.paint(k);
    } catch (error) {
      if (request === this.chartRequests[k]) this.setData({ [`chart.${k}.state`]: 'error' });
    }
  },
  paint(chartKey) {
    const rows = ((this.rows && this.rows[chartKey]) || []).filter(Boolean);
    const { target, date } = this.data.chart[chartKey];
    const { keys, names } = CHART[chartKey];
    const field = keys[target];
    const isGrid = chartKey === 'grid';
    let labels = rows.map((row) => row.month || row.date || row.stat_date || '');
    if (isGrid && !labels.length) labels = lastDays(date === 0 ? 7 : 30);
    const values = rows.map((row) => isGrid ? gridCount(row[field]) : Number(row[field]) || 0);
    this.setData({
      [`chart.${chartKey}.x`]: labels,
      [`chart.${chartKey}.series`]: [{ name: names[target], data: values, color: 0 }],
      [`chart.${chartKey}.state`]: isGrid || rows.length ? 'ready' : 'empty',
    });
  },
  onDate(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [`chart.${k}.date`]: e.detail.index });
    return this.loadChart(k);
  },
  onTarget(e) {
    const k = e.currentTarget.dataset.k;
    this.setData({ [`chart.${k}.target`]: e.detail.index });
    if (this.data.chart[k].state === 'ready') this.paint(k);
  },
  onRetryChart(e) { this.loadChart(e.currentTarget.dataset.k); },

  async loadTrends(k) {
    if (!this.data.trends[k].length) this.setData({ [`trendsState.${k}`]: 'loading' });
    try {
      const res = await svc.footprints(CHART[k].trends, '', 10);
      this.setData({ [`trends.${k}`]: res.data || [], [`trendsState.${k}`]: 'ready' });
    } catch (e) { this.setData({ [`trendsState.${k}`]: 'error' }); }
  },
  onRetryTrends(e) { this.loadTrends(e.currentTarget.dataset.k); },
  onAllTrends(e) { go(`/compon/trends-list/index?targetType=${CHART[e.currentTarget.dataset.k].trends}`); },

  onTab(e) { this.setData({ current: e.detail.index, tab: TABS[e.detail.index] }); },

  onCreate() {
    if (this.data.current === 1) { this.onGrids(); return; }
    openPage(`/compon/type-list/index?mode=pick&type=SHOP_TYPE_MANAGE&headTitle=${encodeURIComponent('选择类型')}`, {
      extraGroups: extraGroups(), gotoUrl: `${R.edit}?from=index`,
    }).catch(() => {});
    this.dirty = true;
  },
  onShops() { go(R.list); },
  onGrids() { this.openDirty(`${R.classify}?kind=grid`); },
  openDirty(url) { this.dirty = true; go(url); },

  onManage(e) {
    const it = MANAGE[e.currentTarget.dataset.i];
    const urls = {
      group: `${R.classify}?kind=group`,
      tag: '/pages/subpackage/tag/tag-list/index?type=SHOP_TAG',
      org: `${R.classify}?kind=org`,
      city: R.city,
      joinWay: R.joinWays,
    };
    if (it.act === 'type') {
      openPage('/compon/type-list/index?mode=manage&type=SHOP_TYPE_MANAGE', { extraGroups: extraGroups(true) }).catch(() => {});
      return;
    }
    go(urls[it.act]);
  },
});
