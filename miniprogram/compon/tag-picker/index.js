/**
 * 选择标签（合并 taro-base compon/tag-select 树形递归、src/compon/tag/tag-select-list 平铺、标签中心 tag-select-list）
 * mode=tree：分页 + 搜索排序；战区（SELLER_DEFINED）页内逐级下钻 + 面包屑，单级返回
 * mode=flat：按分类分组平铺，全量
 * 打开方：openPage('/compon/tag-picker/index?mode=tree&categoryCode=', {selected, searchParams}) → picked({list, kind})
 */
const pagedList = require('../../behaviors/paged-list');
const { onInit, emitBack } = require('../../utils/nav');
const svc = require('../../services/common');

const DRILL = ['SELLER_DEFINED'];
const TAG_ICON = 'https://fbbc.cdn.bcebos.com/20240731/56b1d313f9854f9bb35854cb0c09d380.png';

Page({
  behaviors: [pagedList],
  data: {
    mode: 'tree',
    categoryCode: 'SELLER_DEFINED',
    drillable: true,
    path: [], // 面包屑 [{id, name}]
    nameLike: '',
    sort: 'createdTime,desc',
    selected: [],
    selectedMap: {},
    // flat
    groups: [],
    state: 'loading', // flat：loading | ready | empty | error
    icon: TAG_ICON,
  },

  onLoad(q) {
    this.pageSize = 20;
    const mode = q.mode === 'flat' ? 'flat' : 'tree';
    const categoryCode = q.categoryCode || (mode === 'tree' ? 'SELLER_DEFINED' : '');
    const title = q.title ? decodeURIComponent(q.title) : '选择标签';
    wx.setNavigationBarTitle({ title });
    this.title = title;
    this.searchParams = q.source === 'third' ? { status: 'ON', source: 'third' } : {};
    this.setData({ mode, categoryCode, drillable: DRILL.includes(categoryCode) });
    let inited = false;
    onInit(this, (init = {}) => {
      const params = init.searchParams || this.searchParams;
      const changed = JSON.stringify(params) !== JSON.stringify(this.searchParams);
      this.searchParams = params;
      this.setSelected(init.selected || []);
      // 平铺模式依赖 searchParams：初值晚到时重拉一次
      if (inited && changed && mode === 'flat') {
        this.setData({ groups: [] });
        this.loadFlat();
      }
    });
    inited = true;
    this.load();
  },

  load() { return this.data.mode === 'flat' ? this.loadFlat() : this.reload(); },
  onPullDownRefresh() { this.load(); },
  onReachBottom() { if (this.data.mode === 'tree') this.loadMore(); },

  /* ---------- tree ---------- */
  fetchPage({ pageNum, pageSize }) {
    const { categoryCode, path, nameLike, sort } = this.data;
    const parent = path[path.length - 1];
    const params = { pageNum, pageSize, categoryCode, sort };
    if (parent) params.parentId = parent.id; else params.onlyTop = true;
    if (nameLike) params.nameLike = nameLike;
    return svc.listTags(params);
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.reload(); },
  onSort() {
    const [field, dir] = this.data.sort.split(',');
    wx.showActionSheet({
      itemList: [`按添加时间排序${field === 'createdTime' ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}`],
      success: () => {
        // 再点同项切换升降序
        const next = field === 'createdTime' && dir === 'desc' ? 'createdTime,asc' : 'createdTime,desc';
        this.setData({ sort: next });
        this.reload();
      },
    });
  },
  onRow(e) {
    const item = this.data.list[e.currentTarget.dataset.i];
    if (this.data.drillable) {
      this.setData({ path: this.data.path.concat([{ id: item.id, name: item.name }]), nameLike: '' });
      wx.setNavigationBarTitle({ title: item.name });
      this.reload();
    } else {
      this.toggle(item);
    }
  },
  onCheck(e) { this.toggle(this.data.list[e.currentTarget.dataset.i]); },
  onCrumb(e) {
    const n = Number(e.currentTarget.dataset.n);
    if (n === this.data.path.length) return;
    const path = this.data.path.slice(0, n);
    this.setData({ path, nameLike: '' });
    wx.setNavigationBarTitle({ title: n ? path[n - 1].name : this.title });
    this.reload();
  },

  /* ---------- flat ---------- */
  async loadFlat() {
    const request = this.flatRequest = {};
    this.setData({ state: this.data.groups.length ? 'ready' : 'loading' });
    try {
      const params = { ...this.searchParams };
      // 业务标签类型（CUSTOMER_TAG / SHOP_TAG …）接口按 type 过滤；传 categoryCode 恒返回 0 条
      // （V3 实测 2026-12-10），同原页面改名 type。树形模式的 SELLER_DEFINED / GROUP_TAG 才是 categoryCode
      const code = this.data.categoryCode || params.categoryCode;
      delete params.categoryCode;
      if (code) params.type = code;
      const third = params.source === 'third';
      const res = await svc.allTags(params);
      if (request !== this.flatRequest) return;
      const groups = [];
      (res.data || []).forEach((tag) => {
        const cat = third ? (tag.category && { id: tag.category.code, name: tag.category.name }) : (tag.catalogs || [])[0];
        const id = (cat && cat.id) || '__none';
        let g = groups.find((x) => x.id === id);
        if (!g) { g = { id, name: (cat && cat.name) || '未分组', child: [] }; groups.push(g); }
        g.child.push(tag);
      });
      // 无分类的「未分组」放最后
      groups.sort((a, b) => (a.id === '__none') - (b.id === '__none'));
      this.setData({ groups, state: groups.length ? 'ready' : 'empty' });
    } catch (e) {
      if (request === this.flatRequest) this.setData({ state: 'error' });
    } finally { if (request === this.flatRequest) wx.stopPullDownRefresh(); }
  },
  onChip(e) {
    const { g, i } = e.currentTarget.dataset;
    this.toggle(this.data.groups[g].child[i]);
  },

  /* ---------- 已选 ---------- */
  toggle(item) {
    if (!item) return;
    const has = this.data.selectedMap[item.id];
    this.setSelected(has ? this.data.selected.filter((x) => x.id !== item.id) : [item].concat(this.data.selected));
  },
  onUnpick(e) { this.toggle(this.data.selected[e.currentTarget.dataset.i]); },
  setSelected(list) {
    const selectedMap = {};
    list.forEach((x) => { selectedMap[x.id] = true; });
    this.setData({ selected: list, selectedMap });
  },
  onConfirm() {
    const { mode, categoryCode, selected } = this.data;
    let kind = 'tags';
    if (mode === 'tree') kind = categoryCode === 'SELLER_DEFINED' ? 'sellerDefinedTagList' : 'groupTagList';
    emitBack(this, { list: selected, kind });
  },
});
