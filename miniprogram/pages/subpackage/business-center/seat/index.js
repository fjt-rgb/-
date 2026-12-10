/**
 * 席位管理（原 business-center/seat）
 * 重构：页签按 key 渲染（原裁剪后按下标，非服务商只剩「普通商户」却显示席位）；只有一个页签时隐藏页签条；
 * 页签不再 fixed 压住内容；去掉拷贝遗留的门店类型 / 标签下拉、写死格子与「新增门店 / 批量操作」底栏；
 * 席位按 全部 / 已使用 / 空闲 筛选（D15），卡片显示 已使用 / 空闲（原读不存在的 statusName）。
 */
const pagedList = require('../../../../behaviors/paged-list');
const biz = require('../../../../services/biz');
const { guardAdmin } = require('../../../../services/ent');
const { getSellerInfo } = require('../../../../utils/seller');

const FILTERS = [{ label: '全部', status: '' }, { label: '已使用', status: 'CONSUMED' }, { label: '空闲', status: 'NORMAL' }];

Page({
  behaviors: [pagedList],
  data: {
    tabs: [{ key: 'seat', title: '席位' }], tabIndex: 0, tabKey: 'seat', tabTitles: ['席位'],
    facilitatorId: '', ready: false,
    filterItems: FILTERS.map((f) => f.label), filter: 0, keyword: '',
  },
  pageSize: 20,
  async onLoad() {
    if (!(await guardAdmin())) return;
    const s = await getSellerInfo().catch(() => null);
    const tabs = [{ key: 'seat', title: '席位' }];
    // 同老版 getTopTabListFn：只有普通商户（DEFAULT）裁掉服务商 / 普通商户页签，供应商、个人商户等仍显示
    if (s && s.type !== 'DEFAULT') tabs.push({ key: 'FACILITATOR', title: '服务商' }, { key: 'DEFAULT', title: '普通商户' });
    this.setData({
      tabs, tabTitles: tabs.map((t) => t.title), ready: true,
      facilitatorId: s && !biz.isPlatform(s.id) ? s.id : '',
    });
    this.reload();
  },
  fetchPage({ pageNum, pageSize }) {
    return biz.listSeats({ status: FILTERS[this.data.filter].status, nameLike: this.data.keyword, pageNum, pageSize });
  },
  onTab(e) {
    const tab = this.data.tabs[e.detail.index];
    this.setData({ tabIndex: e.detail.index, tabKey: tab.key });
  },
  onFilter(e) { this.setData({ filter: e.detail.index }); this.reload(); },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },
  sub() { return this.selectComponent(`#list-${this.data.tabKey}`); },
  onPullDownRefresh() {
    if (this.data.tabKey === 'seat') this.reload();
    else { const c = this.sub(); if (c) c.reload(); else wx.stopPullDownRefresh(); }
  },
  onReachBottom() {
    if (this.data.tabKey === 'seat') this.loadMore();
    else { const c = this.sub(); if (c) c.loadMore(); }
  },
});
