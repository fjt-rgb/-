/**
 * 卡券首页（原 pages/subpackage/coupons/index，InfoPage 橙色）：卡券 · 卡券包 · 管理 三个页签（2026-12-22 按老版恢复卡券包 Tab）
 * 卡券 Tab：企业全部卡券数、卡券数据（统计灰框 + 日期范围 / 数据指标 + 折线）、卡券类型、卡券基础、最新动态
 * 卡券包 Tab：企业全部卡券包数、卡券包类型、卡券包基础（模板管理）、最新动态；「创建卡券包」→ 模板管理（原编辑器按 A31 未迁移）
 * 重构：按老版复刻区块；老版写死的「共有卡券客户 1000 人」、本月新增、活跃数与假折线改显示「—」/「暂无数据」（B1），
 *       卡券总数与类型数量用真实接口；动态只拉券模板（原两次拉取后者覆盖）；
 *       类型格传 CASH｜DISCOUNT；页面内校验管理员 / 区域经理
 */
const svc = require('../../../services/coupon');
const { go, openPage } = require('../../../utils/nav');
const { getStaffPosition } = require('../../../utils/seller');
const { lastDays } = require('../../../utils/util');

const IMG = 'https://feibingassets.cdn.bcebos.com/images/connect';
const A = 'https://feibingassets.cdn.bcebos.com';
const DASH = '—';
// 原 couponTypeList（constants/typeList）经 setBackInfo("OtherTypeList") 交给类型管理页：预置分组「卡券」含现金券 / 折扣券（只读）
// 原子项 type 误抄为 RESTAURANT / VILLAGE，这里用真实券类型 CASH / DISCOUNT
const SYS_GROUPS = [{
  id: 'm9yhq39orwuuhq9zi5q9ib00', name: '卡券', sys: true, disabled: true,
  data_list: [
    { id: 'CASH', title: '现金券', status: 'PUBLISHED', disabled: true, body: JSON.stringify({ logo: `${A}/icon/%E4%BC%81%E5%BE%AE%E6%9C%8B%E5%8F%8B%E5%9C%88.svg` }) },
    { id: 'DISCOUNT', title: '折扣券', status: 'PUBLISHED', disabled: true, body: JSON.stringify({ logo: `${A}/icon/%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg` }) },
  ],
}];

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '卡券', icon: 'https://fbbc.cdn.bcebos.com/20250609/7c12efb2548d4e37985074fc486ca4b7.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20250609/a5249a25c1424724ac13e5bc29d24cb6.png' },
      { title: '卡券包', icon: 'https://fbbc.cdn.bcebos.com/20250616/cbfb4512af894760a50324c333e5ad60.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20250616/3b3696dff04b46b980f2b1f4ea7d68e6.png' },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: 'https://fbbc.cdn.bcebos.com/20250609/1b47aa112bf44b8a9ef44856e5c7eb78.png',
    createIcon: 'https://fbbc.cdn.bcebos.com/20250609/eb13f54d323c46fe8cf396e21b033ff0.png',
    packIcon: 'https://fbbc.cdn.bcebos.com/20250616/de3c2efb26c342108f66098054059b77.png',
    packCreateIcon: 'https://fbbc.cdn.bcebos.com/20250616/3b3696dff04b46b980f2b1f4ea7d68e6.png',
    dash: DASH,
    total: DASH,
    dates: ['近7天', '近30天', '自定义'],
    targets: ['新增卡券', '卡券总数'],
    dateIdx: 0,
    targetIdx: 0,
    chart: { x: lastDays(7), series: [{ name: '新增卡券', data: [], color: 0 }] },
    // 原 taskTypeList 图标
    types: [
      { type: 'CASH', name: '现金券', count: '', icon: `${A}/icon/%E4%BC%81%E5%BE%AE%E6%9C%8B%E5%8F%8B%E5%9C%88.svg` },
      { type: 'DISCOUNT', name: '折扣券', count: '', icon: `${A}/icon/%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg` },
    ],
    tools: [
      { key: 'tag', title: '卡券标签', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
      { key: 'group', title: '卡券分组', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
    ],
    menus: [
      { key: 'type', title: '卡券类型管理', desc: '通过定义不同卡券的类型，我们可以根据使用场景使用对应类型的卡券。', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '卡券分组管理', desc: '通过定义不同的场景分组，我们可以结合卡券的场景对卡券进行分组管理。', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '卡券标签管理', desc: '通过定义卡券标签，我们可以更加细分的管理卡券。', icon: `${IMG}/%E5%8D%A1%E5%88%B8%E6%A0%87%E7%AD%BE.png` },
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
      const [total, cash, discount] = await Promise.all([
        svc.molds.count({}, { silent: true }),
        svc.molds.count({ type: 'CASH' }, { silent: true }),
        svc.molds.count({ type: 'DISCOUNT' }, { silent: true }),
      ]);
      this.setData({ total, 'types[0].count': cash, 'types[1].count': discount });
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
  onDate(e) {
    this.setData({ dateIdx: e.detail.index, 'chart.x': lastDays(e.detail.index === 0 ? 7 : 30) });
  },
  onTarget(e) {
    this.setData({ targetIdx: e.detail.index, 'chart.series[0].name': this.data.targets[e.detail.index] });
  },
  /** 创建：卡券 Tab → 创建卡券；卡券包 Tab → 卡券包模板管理（原 template-manage-list，编辑器按 A31 未迁移） */
  onCreate() {
    if (this.data.tab === 1) go('/pages/subpackage/template/index?mode=manage&type=SHOP_TEMPLATE');
    else go('/pages/subpackage/coupons/coupon-edit/index');
  },
  onAll() { go('/pages/subpackage/coupons/coupon-list/index'); },
  onPackAll() { go('/pages/subpackage/coupons/coupon-list/index'); },
  onPackTemplate() { go('/pages/subpackage/template/index?mode=manage'); },
  onType(e) { go(`/pages/subpackage/coupons/coupon-list/index?type=${e.currentTarget.dataset.type}`); },
  onTool(e) {
    const { key } = e.currentTarget.dataset;
    if (key === 'tag') go('/pages/subpackage/tag/tag-list/index?type=COUPON_TAG');
    else if (key === 'group') go('/pages/subpackage/group/group-list/index?kind=coupon');
    else openPage('/compon/type-list/index?mode=manage&type=COUPONS_TYPE_MANAGE', { extraGroups: SYS_GROUPS }).catch(() => {});
  },
  onAllTrends() { go('/compon/trends-list/index?targetType=sellerCouponMold'); },
  onTrend(e) {
    const t = (e.detail.item && e.detail.item.target) || {};
    if (t.id) go(`/pages/subpackage/coupons/coupons-detail/index?id=${t.id}`);
  },
});
