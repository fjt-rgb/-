/**
 * 门店商品（合并原生 commonpage/navigator?navigatorType=product 与 workspace/product/product）
 * ?shopId=&shopType=&shopName=&type=   顶部按门店类型分段（堂食 / 外卖 / 商城…），左分类右商品
 * 重构：20 条一页分页加载（原 100 条递归拉全）；上下架 / 售罄 / 置满只改该商品；标题按类型名；页面内校验管理员
 */
const svc = require('../../../services/product');
const { go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

const STATUS_FILTER = [
  { name: '全部商品', value: '' }, { name: '上架商品', value: 'ON' }, { name: '售罄商品', value: 'SOLD_OUT' }, { name: '下架商品', value: 'OFF' },
];
const PAGE_SIZE = 20;

Page({
  data: {
    allowed: true,
    types: [],
    typeNames: [],
    typeIdx: 0,
    statusIdx: 0,
    statusName: '全部商品',
    groups: [],
    active: '',
    intoView: '',
    loading: false,
    finished: false,
    error: '',
  },

  async onLoad(q) {
    this.shopId = q.shopId || '';
    this.shopType = q.shopType || '';
    const types = svc.STORE_PRODUCT_TYPES.filter((t) => !this.shopType || t.shopTypes.includes(this.shopType));
    let typeIdx = Math.max(0, types.findIndex((t) => t.type === q.type));
    if (q.type && !types.some((t) => t.type === q.type)) {
      const t = svc.STORE_PRODUCT_TYPES.find((x) => x.type === q.type);
      if (t) { types.unshift(t); typeIdx = 0; }
    }
    this.setData({ types, typeNames: types.map((t) => t.name), typeIdx });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.ready = true;
    this.setTitle();
    if (types.length && this.shopId) this.reload();
  },
  onShow() { if (this.ready && this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { if (this.ready) this.reload(); else wx.stopPullDownRefresh(); },

  cur() { return this.data.types[this.data.typeIdx]; },
  setTitle() { const t = this.cur(); wx.setNavigationBarTitle({ title: t ? t.name : '商品管理' }); },

  reload() {
    this.seq = (this.seq || 0) + 1;
    this.pageNum = 1;
    this.items = [];
    this.setData({ groups: [], finished: false, error: '' });
    return this.loadMore(true);
  },
  async loadMore(reset) {
    if (reset !== true && (this.data.loading || this.data.finished)) return;
    const seq = this.seq;
    const t = this.cur();
    this.setData({ loading: true });
    try {
      const params = { pageNum: this.pageNum, pageSize: PAGE_SIZE, shopId: this.shopId, type: t.type, sort: 'order,desc' };
      const status = STATUS_FILTER[this.data.statusIdx].value;
      if (status) params.status = status;
      const res = await svc.list(params, { silent: true });
      if (seq !== this.seq) return;
      const rows = res.data || [];
      this.items = this.items.concat(rows);
      this.pageNum += 1;
      const groups = this.group(this.items);
      this.setData({
        groups, loading: false, active: this.data.active && groups.some((g) => g.key === this.data.active) ? this.data.active : (groups[0] && groups[0].key) || '',
        finished: this.items.length >= (res.total || 0) || rows.length < PAGE_SIZE,
      });
    } catch (e) {
      if (seq === this.seq) this.setData({ loading: false, error: (e && e.message) || '加载失败' });
    } finally { if (seq === this.seq) wx.stopPullDownRefresh(); }
  },
  /** 按商品首个分类分组，分类按 order 倒序 */
  group(items) {
    const map = {};
    const groups = [];
    items.forEach((p) => {
      const c = (p.catalogs || [])[0] || { id: 'default', name: '未分类', order: -1 };
      let g = map[c.id];
      if (!g) { g = { key: `c${c.id}`, id: c.id, name: c.name || '未分类', order: Number(c.order) || 0, items: [] }; map[c.id] = g; groups.push(g); }
      g.items.push({
        id: p.id, name: p.name, status: p.status,
        img: ((p.media || []).find((m) => m.layout === 'COVER') || (p.media || [])[0] || {}).url || svc.DEFAULT_COVER,
        price: svc.toYuan(p.price),
      });
    });
    return groups.sort((a, b) => b.order - a.order);
  },

  onType(e) { this.setData({ typeIdx: e.detail.index }); this.setTitle(); this.reload(); },
  onCatalog(e) { const { key } = e.currentTarget.dataset; this.setData({ active: key, intoView: key }); },
  onStatus() {
    wx.showActionSheet({
      itemList: STATUS_FILTER.map((s) => s.name),
      success: ({ tapIndex }) => { this.setData({ statusIdx: tapIndex, statusName: STATUS_FILTER[tapIndex].name }); this.reload(); },
    });
  },
  /** action：on 上架 / 置满 · off 下架 · sold-out 售罄 */
  async onAction(e) {
    const { gi, ii, action } = e.currentTarget.dataset;
    const item = this.data.groups[gi].items[ii];
    try {
      await svc.setStatus(item.id, action);
      const status = { on: 'ON', off: 'OFF', 'sold-out': 'SOLD_OUT' }[action];
      const filter = STATUS_FILTER[this.data.statusIdx].value;
      const current = this.items.find((product) => product.id === item.id);
      if (current) {
        current.status = status;
        if (filter && filter !== status) this.reload();
        else this.setData({ groups: this.group(this.items) });
      }
      toast('操作成功', 'success');
    } catch (err) { /* 请求层已提示 */ }
  },
  formUrl(extra) {
    const t = this.cur();
    return `/pages/store-product/form/index?shopId=${this.shopId}&type=${t.type}&catalogType=${t.catalogType}&tagCode=${t.tagCode}&typeName=${encodeURIComponent(t.name)}${extra}`;
  },
  onEdit(e) { this.dirty = true; go(this.formUrl(`&mode=edit&id=${e.currentTarget.dataset.id}`)); },
  onAdd() { this.dirty = true; go(this.formUrl('&mode=create')); },
  onCatalogManage() {
    const t = this.cur();
    this.dirty = true;
    go(`/pages/store-product/catalog/index?shopId=${this.shopId}&catalogType=${t.catalogType}&typeName=${encodeURIComponent(t.name)}`);
  },
});
