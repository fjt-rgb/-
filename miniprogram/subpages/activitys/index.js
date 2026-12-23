/**
 * 接龙首页（原 subpages/activitys/index，InfoPage 默认橙色头）：接龙 Tab · 管理 Tab
 * 版式复刻原版：「企业全部接龙活动数」大数字卡 →「接龙数据」三格 + 日期范围 / 数据指标 + 图表位 →「接龙活动类型」列表 →「接龙活动工具」→「最新动态」
 * 重构：原写死的「参与人员 100 万」、本月新增（实为门店数）与全 0 折线不照搬，显示「—」/「暂无数据」（B1）；第三格「接龙活动数」恒 0 改为真实「进行中」；
 *       类型 14 项去重、叫法统一；首页入口统一进合并后的列表（D3）；无创建入口（接龙在 C 端创建）；页面内校验管理员 / 区域经理
 */
const svc = require('../../services/relay');
const { go, openPage } = require('../../utils/nav');
const { getStaffPosition } = require('../../utils/seller');
const { lastDays } = require('../../utils/util');

const A = 'https://feibingassets.cdn.bcebos.com';
const IMG = `${A}/images/connect`;
// 原 activitysDefault 预置分组「接龙」（id 固定）；带 id 才能列出企业在该分组下自建的类型
const SYS_GROUPS = [{
  id: 'm6k990mjrwuuh876ghq9iby0', name: '接龙', sys: true, disabled: true,
  data_list: svc.TYPES.map((t) => ({ id: t.type, title: t.name, status: 'PUBLISHED', body: JSON.stringify({ logo: t.icon }) })),
}];

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '接龙', icon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E7%99%BD%E8%89%B2.svg`,
    total: '—',
    published: '—',
    ranges: ['近7天', '近30天'], range: 0,
    targets: ['新增营销', '营销总数'], target: 0,
    chart: { x: lastDays(7), series: [{ name: '新增营销', data: [], color: 0 }] },
    types: svc.TYPES,
    tools: [
      { key: 'tag', title: '活动标签', icon: `${IMG}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png` },
      { key: 'group', title: '接龙分组', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
    ],
    menus: [
      { key: 'type', title: '接龙类型管理', desc: '通过定义不同接龙的类型，我们可以根据使用场景找到对应类型的接龙。', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '接龙分组管理', desc: '通过定义不同的场景分组，我们可以结合接龙的场景对接龙进行分组管理。', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '接龙标签管理', desc: '通过定义接龙标签，我们可以更加细分的管理接龙。', icon: `${IMG}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png` },
    ],
    trends: [], trendsLoading: true, trendsError: false,
  },

  async onLoad() {
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.loaded = true;
    this.load();
  },
  onShow() { if (this.loaded && this.hidden) { this.hidden = false; this.loadCount(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() {
    if (!this.loaded) { wx.stopPullDownRefresh(); return; }
    this.load().then(() => wx.stopPullDownRefresh());
  },
  load() { return Promise.all([this.loadCount(), this.loadTrends()]); },
  async loadCount() {
    try {
      const [total, published] = await Promise.all([svc.count({}, { silent: true }), svc.count({ status: 'PUBLISHED' }, { silent: true })]);
      this.setData({ total, published });
    } catch (e) { /* 保留占位 */ }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints('', { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  /** 日期范围 / 数据指标：统计接口未提供，图表画空坐标轴（同门店网格页），选项仍可切换 */
  onRange(e) { this.setData({ range: e.detail.index, 'chart.x': lastDays(e.detail.index === 0 ? 7 : 30) }); },
  onTarget(e) { this.setData({ target: e.detail.index, 'chart.series[0].name': this.data.targets[e.detail.index] }); },
  onAll() { go('/subpages/activitys/activitys-list-two/index'); },
  onPublished() { go('/subpages/activitys/activitys-list-two/index?status=PUBLISHED'); },
  onType(e) { go(`/subpages/activitys/activitys-list-two/index?type=${e.currentTarget.dataset.type}`); },
  onTool(e) {
    const { key } = e.currentTarget.dataset;
    if (key === 'tag') go('/pages/subpackage/tag/tag-list/index?type=ACTIVITY_TAG');
    else if (key === 'group') go('/pages/subpackage/group/group-list/index?kind=activity');
    // 原 setBackInfo("OtherTypeList") → init.extraGroups；系统 14 类只读，另列该预置分组下的自建类型
    else openPage('/compon/type-list/index?mode=manage&type=ACTIVITYS_TYPE_MANAGE', { extraGroups: SYS_GROUPS }).catch(() => {});
  },
  onAllTrends() { go('/compon/trends-list/index?targetType=VINCI_SC_ACTIVITY'); },
  onTrend(e) {
    const t = (e.detail.item && e.detail.item.target) || {};
    if (t.id) go(`/subpages/activitys/activitys-detail/index?id=${t.id}`);
  },
});
