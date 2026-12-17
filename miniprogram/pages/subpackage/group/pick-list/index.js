/**
 * 通用挑选对象（合并 product-select-list、coupons-select-list、activitys-select-list）
 * ?kind=&catalogId=   init { catalog:{id,name} }
 * 点「加X」即把该对象改到当前分组，并向打开方回传 add{item}；点「已添加」可移回默认分组，回传 remove{item}
 * 重构：只回传变化的对象（原每次回传全部已选，上一页逐个重写）；统一系统导航栏
 */
const pagedList = require('../../../../behaviors/paged-list');
const { getKind, DEFAULT_GROUP } = require('../kinds');
const { onInit } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { noun: '商品', kind: 'product', nameLike: '', added: {}, busy: '' },

  onLoad(q) {
    this.pageSize = 20;
    this.k = getKind(q.kind);
    this.catalog = { id: q.catalogId, name: '' };
    this.setData({ noun: this.k.noun, kind: q.kind || 'product' });
    wx.setNavigationBarTitle({ title: `选择${this.k.noun}` });
    onInit(this, (init = {}) => { if (init.catalog) this.catalog = init.catalog; });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    if (pageNum === 1 && this.k.prepare) await this.k.prepare();
    const params = { pageNum, pageSize };
    if (this.data.nameLike) {
      params.nameLike = this.data.nameLike;
      if (this.data.kind === 'coupon') params.name = this.data.nameLike; // 券模板按 name 搜
    }
    const res = await this.k.list(params, { silent: true });
    if (seq !== this._seq) return res;
    const rows = res.data || [];
    if (pageNum === 1 || !this.raws) this.raws = {};
    const added = pageNum === 1 ? {} : { ...this.data.added };
    rows.forEach((r) => {
      this.raws[r.id] = r;
      const g = this.k.groupOf(r);
      if (g && g.id === this.catalog.id) added[r.id] = true;
    });
    this.setData({ added });
    return { data: rows.map(this.k.card), total: res.total || 0 };
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.reload(); },

  async onAdd(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.busy) return;
    const item = this.raws[id];
    if (!item) return;
    this.setData({ busy: id });
    try {
      await this.k.move(item, { id: this.catalog.id, name: this.catalog.name });
      this.raws[id] = { ...item, catalogs: [{ id: this.catalog.id, name: this.catalog.name }] };
      this.setData({ [`added.${id}`]: true });
      this.emit('add', this.raws[id]);
      toast('添加成功', 'success');
    } catch (err) { /* 请求层已提示 */ } finally { this.setData({ busy: '' }); }
  },
  onAdded(e) {
    const { id } = e.currentTarget.dataset;
    const { noun } = this.data;
    wx.showActionSheet({
      alertText: `移除后，该${noun}将不会展示`,
      itemList: [`移除${noun}`],
      itemColor: '#ff4d4f',
      success: async () => {
        const item = this.raws[id];
        this.setData({ busy: id });
        try {
          await this.k.move(item, DEFAULT_GROUP);
          this.raws[id] = { ...item, catalogs: [DEFAULT_GROUP] };
          this.setData({ [`added.${id}`]: false });
          this.emit('remove', this.raws[id]);
          toast('移除成功', 'success');
        } catch (err) { /* 请求层已提示 */ } finally { this.setData({ busy: '' }); }
      },
    });
  },
  emit(name, item) {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit(name, { item });
  },
});
