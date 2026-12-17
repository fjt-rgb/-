/**
 * 设备列表（原 subpages/equipment/equipment-list）：分组宫格、名称搜索、类型 / 标签筛选、卡片、批量编辑标签 / 回收
 * 重构：类型首项「全部类型」且按 type 过滤；从门店进入标题「<门店>的设备」；失败可重试；批量标签只开一次选择页并追加（C8）；结果汇总
 */
const pagedList = require('../../../behaviors/paged-list');
const equip = require('../../../services/equip');
const { openPage, go } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const { viewDevice, appendTags, TAG_PICKER, ICONS, FIXED_DEVICE_TYPES, json } = require('../utils');

const ALL_TYPE = { id: '', name: '全部类型' };
const EXTRA_GROUPS = [{
  id: 'equipment_production_id_123', name: '生产设备', sys: true, disabled: true,
  data_list: FIXED_DEVICE_TYPES.slice(0, 3).map((t) => ({ id: t.id, title: t.title, status: 'PUBLISHED', body: JSON.stringify({ logo: t.icon }) })),
}];

/** 列表卡片视图字段（对应 index.wxml） */
const toCard = (r) => ({
  id: r.id, cover: r.cover, name: r.name, typeName: r.typeName, createdText: r.createdText, bad: r.bad,
  creator: { name: (r.creator && r.creator.name) || '' },
  tags: (r.tags || []).map((t) => ({ id: t.id, name: t.name })),
});

Page({
  behaviors: [pagedList],
  // 分页行为的 list 与 cards 同为设备行：视图只渲染 cards，list 不传视图层
  options: { pureDataPattern: /^list$/ },
  data: {
    shopId: '', groupItems: [], groupId: '', keyword: '',
    types: [ALL_TYPE], typeIdx: 0, tags: [], tagText: '不限标签',
    cards: [], batch: false, checked: {}, checkedN: 0, allChecked: false, busy: false,
    icons: ICONS, qy: isQy(), corpid: '', hasFilter: false,
  },

  onLoad(q) {
    this.pageSize = 20;
    this.from = q.from || '';
    this.typeId = q.type || '';
    this.setData({ shopId: q.shopId || '', corpid: getSellerIdSync() || '' });
    if (q.shopId) this.loadShop(q.shopId);
    this.loadGroups();
    this.loadTypes();
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async loadShop(id) {
    try {
      const { data } = await equip.getShop(id, { silent: true });
      if (data && data.name) wx.setNavigationBarTitle({ title: `${data.name}的设备` });
    } catch (e) { /* 保留默认标题 */ }
  },
  async loadGroups() {
    try { const { data } = await equip.catalogs.all({ silent: true }); this.setData({ groupItems: (data || []).map((g) => ({ label: g.name, value: g.id })) }); } catch (e) { /* 宫格可缺省 */ }
  },
  async loadTypes() {
    let custom = [];
    try { custom = ((await equip.allTypes()).data || []).map((t) => ({ id: t.id, name: t.title })); } catch (e) { /* 只用固定类型 */ }
    const types = [ALL_TYPE].concat(FIXED_DEVICE_TYPES.map((t) => ({ id: t.id, name: t.title })), custom);
    const typeIdx = Math.max(0, types.findIndex((t) => t.id === this.typeId));
    this.setData({ types, typeIdx });
  },

  params() {
    const { groupId, keyword, tags, shopId } = this.data;
    const p = { type: this.typeId || undefined, catalogId: groupId || undefined, name: keyword || undefined, shopId: shopId || undefined };
    if (tags.length === 1) p.tagId = tags[0].id;
    else if (tags.length > 1) p.tagIds = tags.map((t) => t.id).join();
    Object.keys(p).forEach((k) => p[k] === undefined && delete p[k]);
    return p;
  },
  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const res = await equip.devices.list({ ...this.params(), pageNum, pageSize }, { silent: true });
    if (seq !== this._seq) return res;
    const rows = (res.data || []).map(viewDevice);
    const base = pageNum === 1 ? 0 : (this.rows || []).length;
    this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
    const patch = { hasFilter: !!(this.data.groupId || this.data.keyword || this.typeId || this.data.tags.length) };
    if (pageNum === 1) {
      this.retryRows = [];
      Object.assign(patch, { checked: {}, checkedN: 0 });
    }
    patch.allChecked = pageNum !== 1 && this.rows.length > 0 && this.rows.every((item) => this.data.checked[item.id]);
    // 翻页只传新增卡片（cards[i] 路径）
    // 视图只拿卡片用到的字段（完整设备记录留在 this.rows 供操作用）
    const cards = rows.map(toCard);
    if (pageNum === 1) patch.cards = cards;
    else cards.forEach((r, i) => { patch[`cards[${base + i}]`] = r; });
    this.setData(patch);
    return { data: rows, total: res.total };
  },

  onGroup(e) {
    this.setData({ groupId: e.detail.value || '' });
    this.reload();
  },
  onSearch(e) { this.setData({ keyword: e.detail.value || '' }); this.reload(); },
  onType(e) {
    const typeIdx = Number(e.detail.value);
    this.typeId = this.data.types[typeIdx].id;
    this.setData({ typeIdx });
    this.reload();
  },
  async onTags() {
    const r = await openPage(TAG_PICKER, { selected: this.data.tags, searchParams: { categoryCode: 'EQUIPMENT_TAG' } }).catch(() => null);
    if (!r) return;
    const tags = r.list || [];
    this.setData({ tags, tagText: !tags.length ? '不限标签' : tags.length === 1 ? tags[0].name : `${tags[0].name}等${tags.length}个标签` });
    this.reload();
  },
  onClear() {
    this.typeId = '';
    this.setData({ groupId: '', keyword: '', typeIdx: 0, tags: [], tagText: '不限标签' });
    this.reload();
  },

  onCard(e) {
    const i = e.currentTarget.dataset.i;
    const d = this.rows[i];
    if (this.data.batch) { this.toggle(d.id); return; }
    this.dirty = true;
    go(`/subpages/equipment/equipment-info/index?id=${d.id}`);
  },
  onInspect(e) {
    this.dirty = true;
    go(`/subpages/equipment/equipment-inspection/index?id=${this.rows[e.currentTarget.dataset.i].id}`);
  },
  onMore(e) {
    const d = this.rows[e.currentTarget.dataset.i];
    wx.showActionSheet({
      itemList: ['删除'],
      itemColor: '#ff4d4f',
      success: async () => {
        const ok = await new Promise((resolve) => wx.showModal({
          title: '确认删除此设备？', content: '删除后相应设备码将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875',
          success: (r) => resolve(!!r.confirm),
        }));
        if (!ok) return;
        try {
          await equip.devices.remove(d.id);
          toast('删除成功');
          this.reload();
        } catch (err) { /* 请求层已提示 */ }
      },
    });
  },
  onAdd() {
    const q = `shopId=${this.data.shopId}&from=list`;
    openPage('/compon/type-list/index?mode=pick&type=EQUIPMENT_TEMPLATE_TYPE&headTitle=%E9%80%89%E6%8B%A9%E8%AE%BE%E5%A4%87%E7%B1%BB%E5%9E%8B', {
      extraGroups: EXTRA_GROUPS, gotoUrl: `/subpages/equipment/equipment-edit/index?${q}`,
    }).catch(() => {});
    this.dirty = true;
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedN: 0, allChecked: false }); },
  onBatchExit() { this.setData({ batch: false, checked: {}, checkedN: 0, allChecked: false }); },
  toggle(id) {
    const checked = { ...this.data.checked, [id]: !this.data.checked[id] };
    this.syncChecked(checked);
  },
  onCheck(e) { this.toggle(e.currentTarget.dataset.id); },
  syncChecked(checked) {
    const n = Object.keys(checked).filter((k) => checked[k]).length;
    this.setData({ checked, checkedN: n, allChecked: this.rows.length > 0 && this.rows.every((item) => checked[item.id]) });
  },
  onAll() {
    const all = !this.data.allChecked;
    const checked = {};
    if (all) this.rows.forEach((r) => { checked[r.id] = true; });
    this.syncChecked(checked);
  },
  onUncheck() { this.syncChecked({}); },
  selectedRows() {
    const available = new Map([...(this.retryRows || []), ...(this.rows || [])].map((item) => [item.id, item]));
    return Array.from(available.values()).filter((item) => this.data.checked[item.id]);
  },
  /** 逐条执行，汇总结果，失败项保持勾选 */
  async runBatch(rows, fn, name) {
    this.setData({ busy: true });
    wx.showLoading({ title: '处理中', mask: true });
    const res = await Promise.allSettled(rows.map(async (item) => fn(item)));
    wx.hideLoading();
    const failed = rows.filter((item, index) => res[index].status === 'rejected');
    const checked = {};
    failed.forEach((item) => { checked[item.id] = true; });
    wx.showModal({ title: `${name}结果`, content: `成功 ${rows.length - failed.length} 条，失败 ${failed.length} 条`, showCancel: false });
    await this.reload();
    this.retryRows = failed;
    this.syncChecked(checked);
    this.setData({ busy: false });
  },
  async onBatchTags() {
    const rows = this.selectedRows();
    if (!rows.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${rows.length}条设备标签吗?`, '编辑标签提示'))) return;
    const r = await openPage(TAG_PICKER, { selected: [], searchParams: { categoryCode: 'EQUIPMENT_TAG' } }).catch(() => null);
    if (!r || !(r.list || []).length) return;
    await this.runBatch(rows, (d) => equip.devices.get(d.id, { silent: true })
      .then(({ data }) => equip.devices.update({ ...data, tags: appendTags(data.tags, r.list) }, { silent: true })), '编辑标签');
  },
  async onBatchRemove() {
    const rows = this.selectedRows();
    if (!rows.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${rows.length}条设备吗?`, '回收提示'))) return;
    await this.runBatch(rows, (d) => equip.devices.remove(d.id, { silent: true }), '回收');
  },
});
