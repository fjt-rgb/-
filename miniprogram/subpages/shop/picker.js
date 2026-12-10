/**
 * 统一选择页（合并原 shop-select-list · shop-grid-select-list · shop-checked · group-select-list · shop-select-configuration
 *   与铺位 radio-list · template-select-list）
 * ?kind=shop|poi|pob|shopGroup|joinWay&mode=single|multi&context=grid:<id>
 * 打开：openPage('/subpages/shop/picker?kind=shop&mode=multi', {selected}) → picked(list)，list 为对象数组 [{id, name, …}]
 * selected 可为对象数组或 id 数组
 * 重构：确定时一次回传（原点一次回传一次）；空状态；标题统一「选择门店」等；不判职位（由调用方负责）
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/shop');
const poiSvc = require('../../services/poi');
const { onInit, emitBack, go } = require('../../utils/nav');
const { toast } = require('../../utils/util');
const { R } = require('./lib');

const TITLES = { shop: '选择门店', poi: '选择点位', pob: '选择商业体', shopGroup: '选择门店分组', joinWay: '选择裂变群链接' };
const PLACEHOLDER = { shop: '请输入门店名称', poi: '请输入点位名称', pob: '请输入商业体名称', shopGroup: '请输入分组名称', joinWay: '请输入群名称' };

Page({
  behaviors: [pagedList],
  data: { kind: 'shop', mode: 'single', title: '选择门店', placeholder: '', nameLike: '', selected: [], selectedMap: {}, gridId: '' },

  onLoad(q) {
    const kind = TITLES[q.kind] ? q.kind : 'shop';
    const mode = q.mode === 'multi' ? 'multi' : 'single';
    const ctx = decodeURIComponent(q.context || '');
    this.kind = kind;
    this.pageSize = kind === 'shopGroup' ? 200 : 20;
    this.setData({ kind, mode, title: q.title ? decodeURIComponent(q.title) : TITLES[kind], placeholder: PLACEHOLDER[kind], gridId: ctx.indexOf('grid:') === 0 ? ctx.slice(5) : '' });
    onInit(this, (init = {}) => {
      const sel = (init.selected || []).filter(Boolean).map((x) => (typeof x === 'object' ? x : { id: x, name: '' }));
      this.setSelected(sel);
    });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { if (this.kind !== 'shopGroup') this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const { nameLike } = this.data;
    if (this.kind === 'shopGroup') {
      const res = await svc.listCustomGroups();
      const data = (res.data || []).filter((t) => !nameLike || (t.name || '').includes(nameLike)).map((t) => ({ id: t.id, name: t.name, metadata: t.metadata || {} }));
      return { data, total: data.length };
    }
    if (this.kind === 'joinWay') {
      const res = await svc.listJoinWays({ pageNum, pageSize, sort: 'createdTime,desc' });
      const data = (res.data || []).map((it) => ({ ...svc.parseJoinWay(it), name: svc.parseJoinWay(it).roomBaseName })).filter((x) => !nameLike || x.name.includes(nameLike));
      return { data, total: res.total };
    }
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    if (nameLike) params.nameLike = nameLike;
    if (this.kind === 'poi' || this.kind === 'pob') {
      const res = await poiSvc.list(this.kind, params);
      return { ...res, data: (res.data || []).map((o) => ({ id: o.id, name: o.name, _addr: (o.location || {}).address || '' })) };
    }
    const res = await svc.list(params);
    const gid = this.data.gridId;
    return {
      ...res,
      data: (res.data || []).map((s) => {
        const g = (s.metadata && s.metadata.shopGridId) || '';
        // 原静默改归属：标注「已属其他网格」
        return { id: s.id, name: s.name, _addr: (s.location && s.location.address) || s.address || '', _note: gid && g && g !== gid ? '已属其他网格' : '', type: s.type, status: s.status };
      }),
    };
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.reload(); },

  setSelected(list) {
    const selectedMap = {};
    list.forEach((x) => { selectedMap[x.id] = true; });
    this.setData({ selected: list, selectedMap });
  },
  onItem(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (!it) return;
    const { mode, selected, selectedMap } = this.data;
    if (mode === 'single') { this.setSelected(selectedMap[it.id] ? [] : [it]); return; }
    this.setSelected(selectedMap[it.id] ? selected.filter((x) => x.id !== it.id) : selected.concat([it]));
  },
  onUnpick(e) {
    const id = this.data.selected[e.currentTarget.dataset.i].id;
    this.setSelected(this.data.selected.filter((x) => x.id !== id));
  },
  onCancel() { wx.navigateBack(); },
  onConfirm() {
    const { selected, mode } = this.data;
    if (mode === 'multi' && !selected.length && this.kind !== 'shopGroup') { toast('请至少选择一项'); return; }
    // 补全只传了 id 的初值名称
    const byId = {};
    this.data.list.forEach((x) => { byId[x.id] = x; });
    emitBack(this, selected.map((x) => (x.name ? x : (byId[x.id] || x))));
  },
  onNewJoinWay() { go(R.joinWayForm); },
  noop() {},
});
