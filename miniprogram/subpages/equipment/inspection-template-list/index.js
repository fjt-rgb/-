/**
 * 巡检模板列表（原 subpages/equipment/inspection-template-list）
 * 管理模式：点行编辑、底部「新增模板」；选择模式（mode=select 或 choose=true，checkItemId 当前）：点行回传，末行「不选择巡检模板」
 * 回传 picked(row)，兼容公共 type-form 监听的 pick / chooseOver（{row}）
 */
const pagedList = require('../../../behaviors/paged-list');
const equip = require('../../../services/equip');
const { go, emitBack } = require('../../../utils/nav');
const { ICONS } = require('../utils');

Page({
  behaviors: [pagedList],
  data: { select: false, checkId: '', keyword: '', sortDir: 'desc', icon: ICONS.template, check: ICONS.check },
  onLoad(q) {
    const select = q.mode === 'select' || q.choose === 'true';
    this.pageSize = 20;
    this.setData({ select, checkId: q.checkItemId || '' });
    wx.setNavigationBarTitle({ title: select ? '请选择巡检模板' : '巡检模板列表' });
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) {
    const p = { type: 'INSPECTION_TEMPLATE', sort: `createdTime,${this.data.sortDir}`, pageNum, pageSize };
    if (this.data.keyword) p.titleLike = this.data.keyword;
    return equip.contents.list(p, { silent: true });
  },
  onSearch(e) { this.setData({ keyword: e.detail.value || '' }); this.reload(); },
  /** 排序（原 Filter filterSortOptions 创建时间，再点切换升降） */
  onSort() {
    wx.showActionSheet({
      itemList: [`创建时间 ${this.data.sortDir === 'desc' ? '↓' : '↑'}`],
      success: () => { this.setData({ sortDir: this.data.sortDir === 'desc' ? 'asc' : 'desc' }); this.reload(); },
    });
  },
  onRow(e) {
    const row = this.data.list[e.currentTarget.dataset.i];
    if (this.data.select) { this.back(row); return; }
    this.dirty = true;
    go(`/subpages/equipment/inspection-template-edit/index?id=${row.id}`);
  },
  onNone() { this.back({}); },
  back(row) {
    emitBack(this, row);
  },
  onAdd() { this.dirty = true; go('/subpages/equipment/inspection-template-edit/index'); },
});
