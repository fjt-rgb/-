/**
 * 点位 / 商业体详情（合并原 src/subpages/poi/poi-detail 与 pob-detail）kind=poi|pob&id=&tab=
 * 页签：点位 / 数据 / 设置（商业体无「数据」）
 * 重构：头部「…」菜单（编辑 / 删除，原动作面板打不开）；位置卡替代经纬度数字；
 *      「点位数据 ›」进关联门店详情数据页签；动态按 VINCI_SC_POI / VINCI_SC_POB + id；
 *      删除失败提示原因留在详情；数据页签只保留租赁、业绩预估与关联门店客户 / 群指标
 */
const svc = require('../../services/poi');
const shopSvc = require('../../services/shop');
const { openPage, go } = require('../../utils/nav');
const { toast, formatDate } = require('../../utils/util');
const { isAdmin, replaceTags } = require('./lib');

const C = 'https://feibingassets.cdn.bcebos.com/common';
const T = 'https://fbbc.cdn.bcebos.com/20240219';
const ICON = {
  poi: [`${C}/%E7%82%B9%E4%BD%8D%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, `${C}/%E7%82%B9%E4%BD%8D%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`],
  pob: [`${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, `${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E5%B7%B2%E6%BF%80%E6%B4%BB.svg`],
  data: ['https://fbbc.cdn.bcebos.com/20240812/3dc72298fb4846258803cc6cb9c9fe7e.png', 'https://fbbc.cdn.bcebos.com/20240812/f94ffa3a11534bf59a6cf055623830e9.png'],
  white: { poi: `${C}/%E7%82%B9%E4%BD%8D%E7%99%BD%E8%89%B2.svg`, pob: `${C}/%E5%95%86%E4%B8%9A%E4%BD%93%E7%99%BD%E8%89%B2.svg` },
  set: [`${T}/05668abea31142059e3b0d86fcb4960e.png`, `${T}/3dbf55597cb4425cb7b0f609cfe6008b.png`],
};

Page({
  data: {
    denied: false,
    kind: 'poi',
    label: '点位',
    id: '',
    state: 'loading',
    obj: {},
    region: '-',
    loc: {},
    tags: [],
    tabs: [],
    keys: [],
    current: 0,
    catalogs: [],
    catalogIndex: 0,
    catalogName: '默认分组',
    shop: null,
    shopStat: null,
    staffCount: 0,
    trends: [],
    trendsState: 'loading',
    rent: [],
    heroIcon: '',
    qrcode: '',
    removing: false,
  },

  async onLoad(q) {
    // 小程序码进入只带 scene：经 bc configs 换回「kind=…&id=…」（同门店详情；原 poi-detail 此段被注释，扫码打不开）
    if (q.scene && !q.id) q = { ...q, ...(await this.parseScene(q.scene)) };
    const kind = q.kind === 'pob' ? 'pob' : 'poi';
    const label = svc.KIND[kind].label;
    const keys = kind === 'poi' ? ['main', 'data', 'set'] : ['main', 'set'];
    const tabs = keys.map((k) => {
      const ic = k === 'main' ? ICON[kind] : ICON[k];
      return { title: k === 'main' ? label : k === 'data' ? '数据' : '设置', icon: ic[0], selectedIcon: ic[1] };
    });
    const tabIdx = Math.max(0, keys.indexOf(q.tab === 'data' ? 'data' : q.tab === 'set' ? 'set' : 'main'));
    this.kind = kind;
    this.id = q.id;
    this.setData({ kind, label, id: q.id, keys, tabs, heroIcon: ICON.white[kind], current: tabIdx, qrcode: `subpages/poi/detail?kind=${kind}&id=${q.id}` });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (!q.id) { this.setData({ state: 'gone' }); return; }
    this.load();
    this.loadTrends();
    this.loadCatalogs();
  },
  async parseScene(scene) {
    try {
      const res = await shopSvc.sceneQuery(decodeURIComponent(scene));
      const kv = {};
      String((res.data && res.data.value) || '').split('&').forEach((p) => { const [k, v] = p.split('='); if (k) kv[k] = v; });
      return kv;
    } catch (e) { return {}; }
  },
  onPullDownRefresh() {
    if (this.data.denied || !this.id) { wx.stopPullDownRefresh(); return; }
    Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh());
  },

  async load() {
    if (!this.data.obj.id) this.setData({ state: 'loading' });
    try {
      const { data } = await svc.get(this.kind, this.id, { silent: true });
      const obj = this.kind === 'pob' ? svc.normalizePob(data || {}) : (data || {});
      const loc = obj.location || {};
      const code = svc.KIND[this.kind].tagCode;
      const tags = (obj.tags || []).filter((t) => !t.metadata || !t.metadata.code || t.metadata.code === code);
      const cat = (obj.catalogs || [])[0];
      // 省市区可能是 {code,name} 对象：统一取 name，防「[object Object]」
      const nm = (v) => (v && typeof v === 'object' ? (v.code === '-1' ? '' : v.name) : v) || ''; // 原过滤 code === '-1'
      const province = nm(loc.province); const city = nm(loc.city); const area = nm(loc.area);
      this.setData({
        obj, state: 'ready', tags,
        region: [province, city, area].filter(Boolean).join('/') || '-', // 原 InfoPage description 以「/」连接
        loc: { address: loc.address || '', province, city, area, longitude: loc.longitude, latitude: loc.latitude },
        catalogName: (cat && cat.name) || '默认分组',
        staffCount: (obj.wxStaffs || []).length + (obj.wxEmployees || []).length,
        rent: this.kind === 'poi' ? this.rentRows(obj) : [],
        createdText: formatDate(obj.createdTime, 'YYYY-MM-DD HH:mm'),
      });
      this.syncCatalogIndex();
      if (this.kind === 'poi') this.loadShop(obj.shopId);
    } catch (e) {
      this.setData({ state: this.data.obj.id ? 'ready' : 'error' });
      if (e && e.statusCode === 404) this.setData({ state: 'gone' });
    }
  },

  /** 租赁信息与业绩预估行 */
  rentRows(o) {
    return [
      { k: '租金', v: o.rent }, { k: '租期', v: o.leaseTerm }, { k: '扣点', v: o.commonssionRate },
      { k: '管理费', v: o.adminFee }, { k: '递增', v: o.increment }, { k: '楼层', v: o.floor },
      { k: '使用面积（m²）', v: o.usableArea }, { k: '是否建议直营', v: o.reportIssued === true || o.reportIssued === 'true' ? '是' : '否' },
      { k: '堂食业绩预估', v: o.dinelnPE }, { k: '外卖业绩预估', v: o.takeawayPE },
    ].map((r) => ({ ...r, v: r.v === undefined || r.v === null || r.v === '' ? '-' : r.v }));
  },

  /** 关联门店与其客户 / 群统计（点位能力一律经 shopId） */
  async loadShop(shopId) {
    const seq = this.shopSeq = (this.shopSeq || 0) + 1;
    this.setData({ shop: null, shopStat: null });
    if (!shopId) return;
    try {
      const { data: shop } = await shopSvc.get(shopId, '', { silent: true });
      if (seq !== this.shopSeq) return;
      this.setData({ shop: { id: shop.id, name: shop.name } });
      const list = await shopSvc.statRows('rpt_daily_shop_data_stat', { shopId }).catch(() => []);
      if (seq !== this.shopSeq) return;
      const match = list.find((row) => String(row.shop_eid || row.shopId || row.shop_id) === String(shopId));
      const single = list.length === 1 && !list[0].shop_eid && !list[0].shopId && !list[0].shop_id;
      this.setData({ shopStat: match || (single ? list[0] : null) });
    } catch (e) {
      if (seq === this.shopSeq) this.setData({ shop: { id: shopId, name: '门店已不存在' }, shopStat: null });
    }
  },

  async loadTrends() {
    if (!this.data.trends.length) this.setData({ trendsState: 'loading' });
    try {
      const res = await svc.footprints(svc.KIND[this.kind].trends, this.id, 10);
      this.setData({ trends: res.data || [], trendsState: 'ready' });
    } catch (e) { this.setData({ trendsState: 'error' }); }
  },

  async loadCatalogs() {
    const res = await svc.listCatalogs(this.kind, { silent: true }).catch(() => ({ data: [] }));
    this.setData({ catalogs: [svc.DEFAULT_CATALOG].concat(res.data || []) });
    this.syncCatalogIndex();
  },
  syncCatalogIndex() {
    const cat = (this.data.obj.catalogs || [])[0];
    const idx = cat ? this.data.catalogs.findIndex((c) => c.id === cat.id || c.id === cat.eid) : 0;
    this.setData({ catalogIndex: Math.max(0, idx) });
  },

  onTab(e) { this.setData({ current: e.detail.index }); },

  /** 「…」：编辑 / 删除 */
  onMore() {
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (r) => { if (r.tapIndex === 0) this.onEdit(); else this.onRemove(); },
    });
  },
  onEdit() {
    openPage(`/subpages/poi/form?kind=${this.kind}&id=${this.id}`, undefined, 'saved').then(() => {
      this.load();
    }).catch(() => {});
  },
  onRemove() {
    if (this.data.removing) return;
    const { label } = this.data;
    wx.showModal({
      title: `确认删除此${label}吗？`,
      content: `回收后相应${label}将会永久丢失`,
      confirmText: '确认回收',
      confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm) return;
        this.setData({ removing: true });
        wx.showLoading({ title: '删除中...', mask: true });
        try {
          await svc.remove(this.kind, this.id, { silent: true });
          wx.hideLoading();
          toast('删除成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) {
          wx.hideLoading();
          // 失败留在详情（原无论成败都提示成功并返回）；不弹后端原话
          wx.showModal({ title: '删除失败', content: '可能仍有关联数据或网络异常，请稍后重试', showCancel: false });
        } finally { this.setData({ removing: false }); }
      },
    });
  },

  /** 「点位数据 ›」→ 关联门店详情的数据页签 */
  onData() {
    const shopId = this.data.obj.shopId;
    if (!shopId) { toast('该点位未关联门店'); return; }
    go(`/subpages/shop/shop-detail/index?id=${shopId}&tab=data`);
  },
  onShop() {
    if (this.data.shop) go(`/subpages/shop/shop-detail/index?id=${this.data.shop.id}`);
  },

  /** 标签：选标签 → 只替换本类标签 → PUT */
  async onTags() {
    const cfg = svc.KIND[this.kind];
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent(`选择${cfg.label}标签`)}`, {
      selected: this.data.tags, searchParams: { categoryCode: cfg.tagCode, type: cfg.tagCode },
    }).catch(() => null);
    if (!res) return;
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await svc.save(this.kind, this.id, (o) => replaceTags(o, res.list || [], cfg.tagCode));
      wx.hideLoading();
      toast('操作成功', 'success');
      this.load();
      this.loadTrends();
    } catch (e) { wx.hideLoading(); }
  },

  /** 分组：选完即保存 */
  async onCatalog(e) {
    const idx = Number(e.detail.value);
    const c = this.data.catalogs[idx];
    if (!c || idx === this.data.catalogIndex) return;
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const catalogs = c.id === 'default' ? [svc.DEFAULT_CATALOG] : [{ ...c, eid: c.id }];
      await svc.save(this.kind, this.id, { catalogs });
      wx.hideLoading();
      toast('修改分组成功', 'success');
      this.load();
    } catch (err) { wx.hideLoading(); }
  },

  /** 关联门店（点位）：统一门店选择页单选 */
  async onPickShop() {
    const cur = this.data.shop ? [{ id: this.data.shop.id, name: this.data.shop.name }] : [];
    const list = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: cur }).catch(() => null);
    if (!list) return;
    const shop = list[0];
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await svc.save('poi', this.id, { shopId: shop ? shop.id : '' });
      wx.hideLoading();
      toast('操作成功', 'success');
      this.load();
    } catch (e) { wx.hideLoading(); }
  },

  onAllTrends() { go(`/compon/trends-list/index?targetType=${svc.KIND[this.kind].trends}&id=${this.id}`); },
});
