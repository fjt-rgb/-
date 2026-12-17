/**
 * 模板列表（合并 ip-template-list / ip-poster-list / ip-tableStickers-list）：?type=SHOP_PAGE|POSTER|TABLE_STICKERS&mode=manage|select&selected=
 * 按分组展示；select 模式点行勾选、底部「选择」回传 picked(content)；海报 / 桌贴选择模式含「默认样式」
 * 重构：去掉上方空白卡；50 条一页触底续拉；海报只选不建、管理模式只读（A16）
 */
const pagedList = require('../../../behaviors/paged-list');
const ip = require('../../../services/ip');
const { onInit, emitBack, go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { ICONS } = require('../utils');

const NAMES = { SHOP_PAGE: '门店号模板', POSTER: '海报模板', TABLE_STICKERS: '桌贴模板' };
const DEFAULT_ROW = { id: 'default', title: '默认样式' };

Page({
  behaviors: [pagedList],
  data: { type: 'SHOP_PAGE', select: false, keyword: '', sortDir: 'desc', groups: [], selectedId: '', canAdd: true, withDefault: false },
  onLoad(q) {
    const type = NAMES[q.type] ? q.type : 'SHOP_PAGE';
    const select = q.mode === 'select';
    this.pageSize = 50;
    this.setData({
      type, select, selectedId: q.selected || '',
      canAdd: !select && type !== 'POSTER',
      withDefault: select && type !== 'SHOP_PAGE',
    });
    wx.setNavigationBarTitle({ title: `${NAMES[type]}列表` });
    onInit(this, (init) => { if (init && init.selectedId) this.setData({ selectedId: init.selectedId }); });
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const { type, select, keyword } = this.data;
    const p = { type, pageNum, pageSize, sort: `createdTime,${this.data.sortDir}` };
    if (select) p.status = 'PUBLISHED';
    if (keyword) p.titleLike = keyword;
    const res = await ip.contents.list(p, { silent: true });
    if (seq !== this._seq) return res;
    const rows = res.data || [];
    const selected = rows.find((item) => String(item.id) === String(this.data.selectedId));
    if (selected) this.selectedRow = selected;
    this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
    this.group();
    return res;
  },
  group() {
    const groups = [];
    const byId = {};
    this.rows.forEach((r, idx) => {
      const c = (r.catalogs || [])[0] || { id: 'default', name: '未分类' };
      if (!byId[c.id]) { byId[c.id] = { id: c.id, name: c.name || '未分类', items: [] }; groups.push(byId[c.id]); }
      const m = r.metadata || {};
      byId[c.id].items.push({ idx, id: r.id, title: r.title, icon: m.YipTemplateIconUrl || m.iconUrl || ICONS.template, off: r.status && r.status !== 'PUBLISHED' });
    });
    this.setData({ groups });
  },
  onSearch(e) { this.setData({ keyword: e.detail.value || '' }); this.reload(); },
  /** 排序（原 Filter filterSortOptions「创建时间」，再点切换升降） */
  onSort() {
    wx.showActionSheet({
      itemList: [`创建时间 ${this.data.sortDir === 'desc' ? '↓' : '↑'}`],
      success: () => { this.setData({ sortDir: this.data.sortDir === 'desc' ? 'asc' : 'desc' }); this.reload(); },
    });
  },
  onRow(e) {
    const { idx } = e.currentTarget.dataset;
    const r = idx === -1 ? DEFAULT_ROW : this.rows[idx];
    if (this.data.select) { this.selectedRow = r; this.setData({ selectedId: r.id }); return; }
    const { type } = this.data;
    if (type === 'POSTER') return; // A16：海报由 PC 端维护，管理模式只读
    this.dirty = true;
    go(type === 'SHOP_PAGE' ? `/subpages/ip/ip-template-preview/index?id=${r.id}` : `/subpages/ip/table-sticker-preview/index?id=${r.id}`);
  },
  onConfirm() {
    if (this.data.select) {
      const id = this.data.selectedId;
      const r = id === 'default' ? DEFAULT_ROW : (this.rows || []).concat(this.selectedRow || []).find((item) => String(item.id) === String(id));
      if (!r) { toast('请选择模板'); return; }
      emitBack(this, r);
      return;
    }
    this.dirty = true;
    go(this.data.type === 'SHOP_PAGE' ? '/subpages/ip/ip-template-edit/index' : '/subpages/ip/table-sticker-edit/index');
  },
  onCancel() { wx.navigateBack(); },
});
