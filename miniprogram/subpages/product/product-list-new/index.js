/**
 * 商品列表（合并 product-list-new · product-list · product-shop-list）
 * ?view=all（默认）&type=&name=&shopId=&catalogId=   企业商品库：分组宫格 + 搜索 + 类型 / 标签筛选 + 卡片操作 + 批量
 * ?view=menu                                          企业全部菜单：搜索 + 门店类型 + 门店标签，20 条一页
 * ?grid=type（原 product-list 入口）                   筛选格改为「商品类型」：天猫 / 京东 / 抖音店铺 + 自定义类型，点选即按 type 过滤
 * 重构：筛选全部进请求；状态按 status 映射；触底只翻一页（加载锁在 paged-list）；上下架成功后只改该卡片；
 *       批量编辑标签只开一次选标签页并按商品追加（C8），回收等全部完成后汇总；文案「设备」改「商品」；价格按分存按元显示（D1）
 * 界面按老版复刻：「筛选类型」分组格（filter-grid）、白卡内搜索 + 类型 / 标签两栏、灰色矩形「下架 / 编辑」按钮、
 *       底栏「⊕ 新增商品 / 批量操作」图标栏，批量时「编辑标签 / 回收 / 取消编辑」；菜单视图整卡列表 + 行箭头
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/product');
const { go, openPage } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

/** 描述去掉富文本标签（原样显示过 <p>…</p>） */
const plain = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
/** 菜单视图售价：老版整数不补 .00 */
const shortYuan = (fen) => String(Number(svc.toYuan(fen)));

/** 批量底栏图标（原 AtTabBar equalizer / trash / 批量操作图） */
const ICONS = {
  tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
  trash: 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%88%A0%E9%99%A4.svg',
  batch: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
};

const TAG_URL = (title) => `/compon/tag-picker/index?mode=flat&categoryCode=PRODUCT_TAG&title=${encodeURIComponent(title)}`;

Page({
  behaviors: [pagedList],
  data: {
    allowed: true,
    icons: ICONS,
    view: 'all',
    catalogItems: [],
    catalogId: '',
    gridMode: 'group',
    typeItems: [],
    typeValue: '',
    nameLike: '',
    typeNames: ['全部类型'],
    typeIdx: 0,
    shopTypeNames: svc.SHOP_TYPES.map((t) => t.name),
    shopTypeIdx: 0,
    tagText: '不限标签',
    batch: false,
    checked: {},
    checkedCount: 0,
  },

  async onLoad(q) {
    const view = q.view === 'menu' ? 'menu' : 'all';
    this.pageSize = view === 'menu' ? 20 : 50;
    this.shopId = q.shopId || '';
    this.type = q.type ? decodeURIComponent(q.type) : '';
    this.tags = [];
    this.typeList = [{ name: '全部类型', type: '' }].concat(svc.SYS_TYPES.map((t) => ({ name: t.name, type: t.type })));
    this.setData({ view, catalogId: q.catalogId || '', gridMode: q.grid === 'type' && view === 'all' ? 'type' : 'group' });
    this.titleBase = q.name && view === 'all' ? decodeURIComponent(q.name) : '商品列表';
    wx.setNavigationBarTitle({ title: this.titleBase });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    if (view === 'all') await this.loadMeta();
    this.reload();
  },
  onShow() { if (this.needRefresh) { this.needRefresh = false; this.reload(); } },
  onPullDownRefresh() { if (this.data.allowed) this.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { if (this.data.allowed) this.loadMore(); },

  async loadMeta() {
    const [cats, custom] = await Promise.all([
      svc.catalogs.all({ type: 'PRODUCT_GROUP' }, { silent: true }).then((r) => r.data || []).catch(() => []),
      svc.customTypes({ silent: true }).then((r) => r.data || []).catch(() => []),
    ]);
    this.typeList = this.typeList.concat(custom.map((c) => ({ name: c.title, type: c.id })));
    if (this.data.gridMode === 'type') {
      // 原 product-list：自定义类型在前 + 三个平台店铺类型（typeBase）
      const plat = svc.PLATFORM_TYPES.map((t) => ({ name: t.name, type: t.type }));
      this.typeList = this.typeList.concat(plat);
      this.setData({ typeItems: custom.map((c) => ({ label: c.title, value: c.id })).concat(plat.map((t) => ({ label: t.name, value: t.type }))), typeValue: this.type });
    }
    const typeIdx = Math.max(0, this.typeList.findIndex((t) => t.type === this.type));
    this.setData({
      catalogItems: [svc.DEFAULT_GROUP].concat(cats.filter((c) => c.id !== 'default')).map((c) => ({ label: c.name, value: c.id })),
      typeNames: this.typeList.map((t) => t.name),
      typeIdx,
    });
  },

  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    if (pageNum === 1 && this.data.checkedCount) this.onClearCheck();
    const { view, nameLike, catalogId, shopTypeIdx } = this.data;
    const params = { pageNum, pageSize };
    if (nameLike) params.nameLike = nameLike;
    if (view === 'menu') {
      const st = svc.SHOP_TYPES[shopTypeIdx].value;
      if (st) params.type = st;
      if (this.tags.length) params.wxTagIds = this.tags.map((t) => t.id).join(',');
      if (this.shopId) params.shopId = this.shopId;
      const res = await svc.list(params, { silent: true });
      return { data: (res.data || []).map(this.decorateMenu), total: res.total || 0 };
    }
    if (this.type) params.type = this.type;
    if (catalogId) params.catalogId = catalogId;
    if (this.shopId) params.shopId = this.shopId;
    if (this.tags.length) params.tagIds = this.tags.map((t) => t.id || t.eid).filter(Boolean).join(',');
    const res = await svc.listPlatform(params, { silent: true });
    if (seq !== this._seq) return res;
    if (pageNum === 1 || !this.raws) this.raws = {};
    (res.data || []).forEach((r) => { this.raws[r.id] = r; });
    return { data: (res.data || []).map((p) => this.decorate(p)), total: res.total || 0 };
  },
  typeName(type) {
    const t = this.typeList.find((x) => x.type && x.type === type);
    return t ? t.name : '未知类型';
  },
  decorate(p) {
    return {
      id: p.id,
      name: p.name,
      status: p.status,
      statusName: svc.STATUS[p.status] || p.statusName || '',
      cover: svc.coverOf(p),
      typeName: this.typeName(p.type),
      price: svc.toYuan(p.price),
      description: plain(p.description),
      tags: (p.tags || []).map((t) => t.name).filter(Boolean),
      shopName: (p.shop && p.shop.name) || '-',
      time: formatDate(p.createdTime, 'YYYY-MM-DD HH:mm'),
    };
  },
  decorateMenu(p) {
    return { id: p.id, name: p.name, price: shortYuan(p.price), description: plain(p.description), shopName: (p.shop && p.shop.name) || '-' };
  },

  /* ---------- 筛选 ---------- */
  /** filter-grid：再点一次取消选中（value 为 ''） */
  /** G9：总数写进导航标题「商品列表（36）」（不加计数行），随筛选刷新 */
  onListTotal(total) { wx.setNavigationBarTitle({ title: `${this.titleBase}（${total}）` }); },
  /** G8：清除全部筛选 */
  onClear() {
    this.selectAllComponents('.product-search').forEach((bar) => bar.reset());
    this.type = '';
    this.tags = [];
    this.setData({ catalogId: '', nameLike: '', typeIdx: 0, typeValue: '', shopTypeIdx: 0, tagText: '不限标签' });
    this.reload();
  },
  onCatalog(e) {
    this.setData({ catalogId: e.detail.value || '' });
    this.reload();
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.reload(); },
  onType(e) {
    const typeIdx = Number(e.detail.value);
    this.type = this.typeList[typeIdx].type;
    this.setData({ typeIdx, typeValue: this.type });
    this.reload();
  },
  /** 「商品类型」格子（grid=type）：再点取消回传 ''；与类型下拉保持一致 */
  onTypeGrid(e) {
    this.type = e.detail.value || '';
    this.setData({ typeValue: this.type, typeIdx: Math.max(0, this.typeList.findIndex((t) => t.type === this.type)) });
    this.reload();
  },
  onShopType(e) { this.setData({ shopTypeIdx: Number(e.detail.value) }); this.reload(); },
  async onTags() {
    const menu = this.data.view === 'menu';
    const url = menu
      ? `/compon/tag-picker/index?mode=flat&categoryCode=SHOP_TAG&title=${encodeURIComponent('选择门店标签')}`
      : TAG_URL('选择商品标签');
    const r = await openPage(url, { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    const n = this.tags.length;
    this.setData({ tagText: !n ? '不限标签' : (n > 1 ? `${this.tags[0].name} 等${n}个标签` : this.tags[0].name) });
    this.reload();
  },

  /* ---------- 卡片 ---------- */
  onOpen(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.batch) { this.toggle(id); return; }
    this.needRefresh = true;
    go(`/subpages/product/product-info/index?id=${id}`);
  },
  onEdit(e) {
    this.needRefresh = true;
    go(`/subpages/product/product-edit-new/index?mode=edit&id=${e.currentTarget.dataset.id}`);
  },
  async onToggleStatus(e) {
    const { i } = e.currentTarget.dataset;
    const item = this.data.list[i];
    const on = item.status === 'OFF';
    try {
      await svc.setStatus(item.id, on ? 'on' : 'off');
      const status = on ? 'ON' : 'OFF';
      const index = this.data.list.findIndex((row) => row.id === item.id);
      if (this.raws && this.raws[item.id]) this.raws[item.id].status = status;
      if (index >= 0) this.setData({ [`list[${index}].status`]: status, [`list[${index}].statusName`]: svc.STATUS[status] });
      toast('操作成功', 'success');
    } catch (err) { /* 请求层已提示 */ }
  },
  onMore(e) {
    const { i } = e.currentTarget.dataset;
    const item = this.data.list[i];
    wx.showActionSheet({
      itemList: ['删除'],
      itemColor: '#ff3c32',
      success: () => {
        wx.showModal({
          title: '确认删除此商品？', content: '删除后将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875',
          success: async (r) => {
            if (!r.confirm) return;
            try {
              await svc.remove(item.id);
              toast('操作成功', 'success');
              this.reload();
            } catch (err) { /* 请求层已提示 */ }
          },
        });
      },
    });
  },
  onAdd() {
    this.needRefresh = true;
    openPage('/compon/type-list/index?mode=pick&type=GOODS_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择商品类型'), {
      extraGroups: svc.SYS_TYPE_GROUPS,
      gotoUrl: `/subpages/product/product-edit-new/index?from=list${this.shopId ? `&shopId=${this.shopId}` : ''}`,
    }).catch(() => {});
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onCancelBatch() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  toggle(id) {
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onCheck(e) { this.toggle(e.currentTarget.dataset.id); },
  onCheckAll() {
    const all = this.data.checkedCount === this.data.list.length;
    const checked = {};
    if (!all) this.data.list.forEach((i) => { checked[i.id] = true; });
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onClearCheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  async onBatchTags() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${ids.length}条商品标签吗?`, '编辑标签提示'))) return;
    const r = await openPage(TAG_URL('选择商品标签'), { selected: [] }).catch(() => null);
    if (!r || !(r.list || []).length) return;
    const add = r.list.map((t) => ({ ...t, eid: t.id, metadata: { ...(t.metadata || {}), code: 'PRODUCT_TAG' } }));
    if (ids.some((id) => !this.data.checked[id] || !this.raws || !this.raws[id])) {
      toast('列表已变化，请重新选择');
      return;
    }
    wx.showLoading({ title: '请稍后', mask: true });
    // C8：追加，按 id 去重
    const res = await Promise.allSettled(ids.map(async (id) => {
      const p = this.raws[id];
      const old = p.tags || [];
      const merged = old.concat(add.filter((t) => !old.some((o) => (o.eid || o.id) === t.id || o.id === t.id)));
      return svc.update({ ...p, tags: merged });
    }));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    if (fail) wx.showModal({ title: '提示', content: `成功${ids.length - fail}条，失败${fail}条`, showCancel: false });
    else toast('编辑标签成功', 'success');
    this.onCancelBatch();
    this.reload();
  },
  async onRecycle() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}条商品吗?`, '回收提示'))) return;
    wx.showLoading({ title: '请稍后', mask: true });
    const res = await Promise.allSettled(ids.map((id) => svc.remove(id, { silent: true })));
    wx.hideLoading();
    const fail = res.filter((x) => x.status === 'rejected').length;
    if (fail) wx.showModal({ title: '提示', content: `成功${ids.length - fail}条，失败${fail}条`, showCancel: false });
    else toast('回收成功', 'success');
    this.onCancelBatch();
    this.reload();
  },
});
