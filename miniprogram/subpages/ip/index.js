/**
 * 门店号首页（原 subpages/ip/index）：门店号 Tab（总数、数据趋势、动态）· 渠道码 Tab · 管理 Tab（总开关 + 菜单）
 * 重构：头部橙色（info-shell 默认，同原版）；扫码次数原版写死 0，改显示「—」（B1）；两个 Tab 动态分开存；总开关关闭前确认、失败回弹；
 * 无动作项隐藏，三项未实现标「开发中」（A15）；渠道码检查标题改「渠道码检查」；非管理员显示无权限
 */
const ip = require('../../services/ip');
const { go, openPage } = require('../../utils/nav');
const { toast, confirm, formatDate } = require('../../utils/util');
const { getStaffPosition, getSellerInfo } = require('../../utils/seller');
const { ICONS } = require('./utils');

const CDN = 'https://fbbc.cdn.bcebos.com';
const DAY = 864e5;
const day = (offset) => formatDate(Date.now() + offset * DAY);
const range = (a, b) => { const out = []; for (let i = a; i <= b; i += 1) out.push(day(i)); return out; };

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '门店号', icon: `${CDN}/20240222/cc69bbf246474167b70dafd70ebe219e.png`, selectedIcon: `${CDN}/20240222/d6af4283064f4759a43a315496501191.png` },
      { title: '渠道码', icon: `${CDN}/20240222/16b4760d072f4413bc684069123f9ca0.png`, selectedIcon: `${CDN}/20240222/ededd8a625d04415ad4ea718f39f8d52.png` },
      { title: '管理', icon: `${CDN}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
    ],
    heroes: [
      { icon: `${CDN}/20250512/9b67bad72be241698347d2dd4265bd12.png`, title: '门店号', desc: '门店号是商家为区分不同分店、柜台或销售点而设置的唯一标识符，可以用于内部管理、库存跟踪、财务核算或顾客服务' },
      { icon: `${CDN}/20240222/4882264df2104b72b9144a7ee2a9a6d6.png`, title: '渠道码', desc: '渠道码指在商业、营销或技术场景中用于标识或区分不同来源、渠道的特定编码。' },
    ],
    createIcon: `${CDN}/20240222/d6af4283064f4759a43a315496501191.png`,
    placeCount: '—', channelCount: '—', customerCount: '—',
    toolIcon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png',
    dateItems: ['近7天', '近30天', '自定义'], dateIdx: 0, metricItems: ['新增门店', '门店总数'], metricIdx: 0,
    chartX: [], chartSeries: [], chartState: 'loading',
    rangeShow: false, rangeStart: '', rangeEnd: '', today: '',
    placeTrends: [], placeTrendsLoading: true, placeTrendsError: false,
    channelTrends: [], channelTrendsLoading: true, channelTrendsError: false,
    switchOn: false, switchBusy: false,
    menus: [
      { key: 'group', title: '门店号分组管理', desc: '通过定义不同的场景分组，我们可以结合门店号的场景对门店号进行分组管理', icon: ICONS.group },
      { key: 'tag', title: '门店号标签管理', desc: '通过定义门店号标签，我们可以更细分的管理门店号。', icon: ICONS.label },
      { key: 'template', title: '门店号模板管理', desc: '通过定义门店号模板，我们可以更好的管理门店号。', icon: ICONS.template },
      { key: 'sticker', title: '桌贴模板管理', desc: '通过定义桌贴模板，我们可以更好的管理门店号。', icon: ICONS.template },
      { key: 'risk', title: '门店号异常扫描', desc: '设置门店号问题扫码和提醒规则', icon: ICONS.risk, todo: true },
      { key: 'scan', title: '门店号扫码查询', desc: '查询门店号扫码日志记录', icon: ICONS.qrcode, todo: true },
      { key: 'log', title: '门店号管理日志', desc: '门店号管理操作日志查询和追踪', icon: ICONS.log, todo: true },
    ],
  },

  async onLoad() {
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.setData({ today: day(0), rangeStart: day(-7), rangeEnd: day(-1) });
    this.loaded = true;
    this.loadAll();
    this.loadSwitch();
  },
  onShow() { if (this.loaded && this.hidden) { this.hidden = false; this.loadCounts(); this.loadTrends(); } },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { Promise.all([this.loadAll(), this.loadSwitch()]).then(() => wx.stopPullDownRefresh()); },

  loadAll() { return Promise.all([this.loadCounts(), this.loadChart(), this.loadTrends()]); },
  async loadCounts() {
    const [p, c, s] = await Promise.all([
      ip.places.count(ip.PLACE_TYPES.preQrCode, { silent: true }).catch(() => '—'),
      ip.places.count(ip.PLACE_TYPES.qrCode, { silent: true }).catch(() => '—'),
      getSellerInfo(true).catch(() => null),
    ]);
    const cc = s && s.corpStatisticsVo && s.corpStatisticsVo.customerCount;
    this.setData({ placeCount: p, channelCount: c, customerCount: cc == null ? '—' : Number(cc) || 0 });
  },
  /** 新增门店趋势：近 7 / 30 天或自定义 */
  async loadChart() {
    const { dateIdx, rangeStart, rangeEnd } = this.data;
    let dates;
    if (dateIdx === 2) {
      const s = new Date(rangeStart.replace(/-/g, '/')).getTime();
      const e = new Date(rangeEnd.replace(/-/g, '/')).getTime();
      const today0 = new Date(day(0).replace(/-/g, '/')).getTime();
      dates = range(Math.round((s - today0) / DAY), Math.round((e - today0) / DAY));
    } else dates = dateIdx ? range(-30, -1) : range(-7, -1);
    // 原版把自定义区间写在第三个选项里（MM.DD-MM.DD）
    const md = (d) => d.slice(5).replace('-', '.');
    this.setData({ chartState: 'loading', 'dateItems[2]': dateIdx === 2 ? `${md(rangeStart)}-${md(rangeEnd)}` : '自定义' });
    try {
      const seller = await getSellerInfo();
      const rows = await ip.shopStat(seller.id, { startDate: dates[0], endDate: dates[dates.length - 1], dateType: 7, corpId: seller.id });
      this.stat = { dates, rows };
      this.paintChart();
    } catch (e) { this.setData({ chartState: 'error' }); }
  },
  paintChart() {
    const { dates, rows } = this.stat || { dates: [], rows: [] };
    const key = this.data.metricIdx ? 'totalshopcount' : 'shopcount';
    const data = dates.map((d) => { const r = rows.find((x) => x.month === d); return (r && +r[key]) || 0; });
    this.setData({
      chartX: dates.map((d) => d.slice(5)),
      chartSeries: [{ name: this.data.metricItems[this.data.metricIdx], data, color: 0 }],
      chartState: 'ready',
    });
  },
  onDate(e) {
    const i = e.detail.index;
    if (i === 2) { this.setData({ rangeShow: true }); return; }
    this.setData({ dateIdx: i });
    this.loadChart();
  },
  onMetric(e) { this.setData({ metricIdx: e.detail.index }); if (this.stat) this.paintChart(); },
  onRangeStart(e) { this.setData({ rangeStart: e.detail.value }); },
  onRangeEnd(e) { this.setData({ rangeEnd: e.detail.value }); },
  onRangeClose() { this.setData({ rangeShow: false }); },
  onRangeOk() {
    const { rangeStart, rangeEnd } = this.data;
    if (!rangeStart || !rangeEnd) { toast('请选择时间范围'); return; }
    if (rangeEnd < rangeStart) { toast('请至少选择1天'); return; }
    this.setData({ rangeShow: false, dateIdx: 2 });
    this.loadChart();
  },

  loadTrends() { return Promise.all([this.loadPlaceTrends(), this.loadChannelTrends()]); },
  async loadPlaceTrends() {
    this.setData({ placeTrendsLoading: true, placeTrendsError: false });
    try {
      const r = await ip.footprints({ targetType: 'VINCI_SC_PLACE' }, { silent: true });
      this.setData({ placeTrends: r.data || [], placeTrendsLoading: false });
    } catch (e) { this.setData({ placeTrendsLoading: false, placeTrendsError: true }); }
  },
  async loadChannelTrends() {
    this.setData({ channelTrendsLoading: true, channelTrendsError: false });
    try {
      const r = await ip.footprints({ targetType: 'rpt_shop_contact_data_stat' }, { silent: true });
      this.setData({ channelTrends: r.data || [], channelTrendsLoading: false });
    } catch (e) { this.setData({ channelTrendsLoading: false, channelTrendsError: true }); }
  },

  async loadSwitch() {
    try { this.setData({ switchOn: await ip.getSwitch() }); } catch (e) { /* 保持当前 */ }
  },
  /** 总开关：关闭前确认；失败回弹 */
  async onSwitch(e) {
    const on = e.detail.value;
    if (this.data.switchBusy) { this.setData({ switchOn: !on }); return; }
    if (!on && !(await confirm('关闭后本企业所有门店号的加好友功能都将关闭，确定关闭吗？'))) {
      this.setData({ switchOn: true });
      return;
    }
    this.setData({ switchOn: on, switchBusy: true });
    try {
      await ip.setSwitch(on);
      toast(on ? '已开启' : '已关闭');
    } catch (err) {
      this.setData({ switchOn: !on });
      toast('操作失败，请重试');
    }
    this.setData({ switchBusy: false });
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onCreate() { go('/subpages/ip/ip-edit/index?from=index'); },
  onAllPlace() { go('/subpages/ip/ip-all-list/index?code=preQrCode'); },
  onAllChannel() { go('/subpages/ip/ip-all-list/index?code=qrCode'); },
  onPlaceTrendsAll() { go('/compon/trends-list/index?targetType=VINCI_SC_PLACE'); },
  onChannelTrendsAll() { go('/compon/trends-list/index?targetType=sellerMember'); },
  onPlaceTrend(e) { const t = (e.detail.item || {}).target; if (t && t.id) go(`/subpages/ip/ip-detail/index?id=${t.id}&code=preQrCode`); },
  /** 渠道码检查：同原版走公共二级菜单（原 secondList(subMenuList[0])）；标题改「渠道码检查」 */
  onCheck() {
    openPage('/pages/subpackage/secondMenu/index', {
      title: '渠道码检查',
      secondMenu: [
        // 待确认 A38：原版 account/account-list 在老 app.config 里已注释（死链），新版无此页 → 保留项、不跳转
        { title: '检查员工接口付费', desc: '', children: [] },
        { title: '检查员工好友扩容', desc: '', url: '/subpages/customer/customer-limit/index', children: [] },
      ],
    }).catch(() => {});
  },
  onMenu(e) {
    const m = this.data.menus[e.currentTarget.dataset.i];
    if (m.todo) { toast('功能开发中'); return; }
    const url = {
      group: '/subpages/ip/catalog-list/index?kind=place',
      // 原 tag-group-list?type=IP_TAG 已并入 tag-list（标签中心架构）
      tag: '/pages/subpackage/tag/tag-list/index?type=IP_TAG',
      template: '/subpages/ip/template-list/index?type=SHOP_PAGE&mode=manage',
      sticker: '/subpages/ip/template-list/index?type=TABLE_STICKERS&mode=manage',
    }[m.key];
    go(url);
  },
  noop() {},
});
