/**
 * 设备首页（原 subpages/equipment/index）：设备 Tab（总数、类型、工具、动态）· 管理 Tab
 * 重构：类型数取真实值；类型行按 type 过滤列表；「设备巡检」改名「巡检模板」；动态跳设备 / 巡检记录；无类型给「去添加设备类型」
 */
const equip = require('../../services/equip');
const { openPage, go } = require('../../utils/nav');
const { getStaffPosition } = require('../../utils/seller');
const { FIXED_DEVICE_TYPES, json, ICONS } = require('./utils');

const A = 'https://feibingassets.cdn.bcebos.com';
const IMG = `${A}/images/connect`;
const ACTIVE_FIXED = FIXED_DEVICE_TYPES.slice(0, 3);
/** 预置分组（原 EQUIPMENT_OPTIONS），系统类型只读 */
const EXTRA_GROUPS = [{
  id: 'equipment_production_id_123', name: '生产设备', sys: true, disabled: true,
  data_list: ACTIVE_FIXED.map((t) => ({ id: t.id, title: t.title, status: 'PUBLISHED', body: JSON.stringify({ logo: t.icon }) })),
}];
const BASIC_FORM = [
  { cardTitle: '基本信息', control_list: [
    { type: 'text', title: '设备名称', required: true },
    { type: 'select', title: '设备类型', required: true, placeholder: '请选择' },
    { type: 'select', title: '所属门店', required: true, placeholder: '请选择' },
  ] },
  { cardTitle: '责任人', control_list: [{ type: 'select', title: '添加责任人', required: true, placeholder: '请选择' }] },
];
const TYPE_LIST_URL = '/compon/type-list/index?type=EQUIPMENT_TEMPLATE_TYPE';

Page({
  data: {
    allowed: true,
    tab: 0,
    tabs: [
      { title: '设备', icon: `${A}/common/%E8%AE%BE%E5%A4%87%E6%9C%AA%E6%BF%80%E6%B4%BB22.svg`, selectedIcon: `${A}/common/%E8%AE%BE%E5%A4%87%E5%B7%B2%E6%BF%80%E6%B4%BB22.svg` },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: `${A}/common/%E8%AE%BE%E5%A4%87%E7%99%BD%E8%89%B222.svg`,
    createIcon: `${A}/common/%E8%AE%BE%E5%A4%87%E5%B7%B2%E6%BF%80%E6%B4%BB22.svg`,
    count: '—', typeCount: '—', types: [], typeState: 'loading',
    trends: [], trendsLoading: true, trendsError: false,
    tools: [
      { key: 'type', title: '设备类型', icon: `${IMG}/%E8%AE%BE%E5%A4%87%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '设备分组', icon: `${IMG}/%E8%AE%BE%E5%A4%87%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '设备标签', icon: `${IMG}/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
      { key: 'template', title: '巡检模板', icon: `${IMG}/%E8%AE%BE%E5%A4%87%E5%B7%A1%E6%A3%80%E6%A8%A1%E7%89%88.png` },
    ],
    menus: [
      { key: 'type', title: '设备类型管理', desc: '通过定义不同设备类型，我们可以根据使用场景使用对应类型的设备', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '设备分组管理', desc: '通过定义不同的设备分组，我们可以结合设备的使用场景对设备进行分组管理', icon: `${IMG}/%E8%AE%BE%E5%A4%87%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '设备标签管理', desc: '通过定义设备标签，我们可以更细分的管理设备。', icon: `${IMG}/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
      { key: 'template', title: '巡检模板管理', desc: '通过定义不同的巡检模板，我们可以更细分的管理。', icon: `${IMG}/%E8%AE%BE%E5%A4%87%E5%B7%A1%E6%A3%80%E6%A8%A1%E7%89%88.png` },
    ],
  },

  async onLoad() {
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.loaded = true;
    this.load();
  },
  onShow() {
    // 从创建 / 类型管理回来刷新统计与动态
    if (this.loaded && this.hidden) this.load();
  },
  onHide() { this.hidden = true; },
  onPullDownRefresh() { this.load().then(() => wx.stopPullDownRefresh()); },

  load() {
    return Promise.all([this.loadCount(), this.loadTypes(), this.loadTrends()]);
  },
  async loadCount() {
    try { this.setData({ count: await equip.devices.count({}, { silent: true }) }); } catch (e) { /* 保留占位 */ }
  },
  async loadTypes() {
    try {
      const res = await equip.contents.list({ type: 'EQUIPMENT_TEMPLATE_TYPE', status: 'PUBLISHED', pageNum: 1, pageSize: 5 }, { silent: true });
      const types = (res.data || []).map((t) => ({ id: t.id, title: t.title, icon: json(t.body, {}).logo || ICONS.tag }));
      this.setData({ types, typeCount: ACTIVE_FIXED.length + (res.total || 0), typeState: types.length ? 'ready' : 'empty' });
    } catch (e) { this.setData({ typeState: this.data.types.length ? 'ready' : 'error' }); }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await equip.footprints({}, { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onCreate() {
    openPage('/compon/type-list/index?mode=pick&type=EQUIPMENT_TEMPLATE_TYPE&headTitle=%E9%80%89%E6%8B%A9%E8%AE%BE%E5%A4%87%E7%B1%BB%E5%9E%8B', {
      extraGroups: EXTRA_GROUPS, gotoUrl: '/subpages/equipment/equipment-edit/index?from=index',
    }).catch(() => {});
  },
  onAll() { go('/subpages/equipment/equipment-list/index'); },
  onType(e) { go(`/subpages/equipment/equipment-list/index?type=${this.data.types[e.currentTarget.dataset.i].id}`); },
  onTool(e) { this.open(e.currentTarget.dataset.key); },
  open(key) {
    if (key === 'type') {
      openPage(`${TYPE_LIST_URL}&mode=manage`, { extraGroups: EXTRA_GROUPS, basicForm: BASIC_FORM }).catch(() => {});
    } else if (key === 'group') go('/subpages/equipment/catalog-list/index?kind=device');
    else if (key === 'tag') go('/pages/subpackage/tag/tag-list/index?type=EQUIPMENT_TAG'); // 原 tag-group-list 已并入 tag-list?type=
    else if (key === 'template') go('/subpages/equipment/inspection-template-list/index');
  },
  onAllTrends() { go('/compon/trends-list/index?targetType=VINCI_CC_DEVICE'); },
  /** 动态：巡检记录跳记录详情，其余跳设备详情（原写死跳任务计划详情） */
  onTrend(e) {
    const it = e.detail.item || {};
    const t = it.target || {};
    if (!t.id) return;
    const type = `${it.targetType || t.type || ''}`.toUpperCase();
    if (type.includes('SCANNER')) go(`/subpages/equipment/equipment-inspection-info/index?id=${t.id}`);
    else go(`/subpages/equipment/equipment-info/index?id=${t.id}`);
  },
  onBack() { wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }); },
});
