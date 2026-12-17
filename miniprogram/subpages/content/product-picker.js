/**
 * 选品（原 src/subpages/content/content-select-listsp-two）：推广选品 / 联盟选品 / 小店选品（指定企业）
 * ?mode=bind：素材绑定商品，单选回传 picked {items: [商品], removed}
 * ?mode=channel&catalogId=&catalogName=：商品频道，添加即建（或复用）SHOP_WX_TYPE 素材并挂到频道，移除即摘除
 * 重构：appid / 小店企业走白名单配置；nextKey 分页；按 productId 判断已添加
 */
const svc = require('../../services/content');
const H = require('./utils/helper');
const { onInit, emitBack } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');

const PAGE_SIZE = 8;
const fen = (v) => (Number(v) / 100);
const parseProduct = (c) => { try { return JSON.parse((c.metadata && c.metadata.product) || '{}') || {}; } catch (e) { return {}; } };

/** 小店商品 → 推广商品结构（原 handleData） */
function normalize(item) {
  if (item.shopAppid !== undefined && item.product) return item;
  return {
    productId: item.productId, shopAppid: '',
    product: {
      shopAppid: '', productId: item.productId,
      productInfo: { title: item.title, subTitle: item.subTitle, headImgs: item.headImgs, descInfo: item.descInfo, skus: item.skus && item.skus[0] ? [item.skus[0]] : [], attrs: item.attrs || [] },
      commissionInfo: {},
    },
  };
}

function view(item, tab) {
  const n = normalize(item);
  const info = n.product.productInfo || {};
  const sku = (info.skus && info.skus[0]) || {};
  const ratio = Number((n.product.commissionInfo || {}).serviceRatio || 0) / 1000000;
  const price = sku.salePrice != null ? fen(sku.salePrice) : null;
  return {
    id: String(n.productId), title: info.title || '-', img: (info.headImgs && info.headImgs[0]) || '',
    stock: sku.stockNum != null ? sku.stockNum : '-', shop: item.shopName || '',
    price: price != null ? price.toFixed(2) : '-',
    earn: tab !== 2 && price != null ? (price * ratio).toFixed(2) : '',
    rate: tab !== 2 ? `${(ratio * 100).toFixed(0)}%` : '',
  };
}

Page({
  data: { denied: false, mode: 'bind', tabs: ['推广选品', '联盟选品'], tab: 0, keyword: '', list: [], loading: false, finished: false, error: '', added: {}, busy: '' },

  async onLoad(query) {
    this.mode = query.mode === 'channel' ? 'channel' : 'bind';
    this.catalog = { id: query.catalogId || '', name: query.catalogName ? decodeURIComponent(query.catalogName) : '' };
    this.raw = [];
    this.nextKey = 1;
    this.selected = [];
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    const sellerId = await H.sellerId();
    this.appid = H.PROMOTE_APPID[sellerId] || H.PROMOTE_APPID.default;
    const tabs = ['推广选品', '联盟选品'].concat(H.SHOP_PRODUCT_SELLERS.includes(sellerId) ? ['小店选品'] : []);
    this.setData({ mode: this.mode, tabs });
    onInit(this, (init) => {
      this.selected = ((init && init.selected) || []).map(String);
      if (this.mode === 'bind') this.markAdded(this.selected);
    });
    if (this.mode === 'channel') this.loadLinked();
    this.reload();
  },
  onReachBottom() { if (!this.data.denied) this.load(false); },

  markAdded(ids) { const added = {}; ids.forEach((id) => { added[id] = true; }); this.setData({ added }); },

  /** 频道已挂的商品素材 */
  async loadLinked() {
    const res = await svc.listByCatalog(this.catalog.id, 1, 500).catch(() => null);
    this.linked = ((res && res.data) || []).filter((c) => c.metadata && c.metadata.product);
    this.markAdded(this.linked.map((c) => String(parseProduct(c).productId)));
  },

  reload() { this.nextKey = 1; this.raw = []; this.setData({ list: [], finished: false, error: '' }); return this.load(true); },
  async load(reset) {
    if (!reset && (this.data.loading || this.data.finished)) return;
    const { tab, keyword } = this.data;
    const seq = (this.seq = (this.seq || 0) + 1);
    this.setData({ loading: true, error: '' });
    try {
      let rows;
      let next;
      if (tab === 2) {
        const res = await svc.shopProducts(H.SHOP_APPID, { pageSize: PAGE_SIZE, nextKey: this.nextKey });
        rows = (res.data && res.data.products) || [];
        next = res.data && res.data.nextKey;
      } else {
        const res = await svc.promoteProducts(this.appid, { pageSize: PAGE_SIZE, nextKey: this.nextKey, keyword, planType: tab === 0 ? 2 : 1 });
        rows = (res.data && res.data.productList) || [];
        next = res.data && res.data.nextKey;
      }
      if (seq !== this.seq) return;
      this.raw = this.raw.concat(rows);
      this.nextKey = next;
      this.setData({ loading: false, finished: !next || !rows.length, list: this.data.list.concat(rows.map((r) => view(r, tab))) });
    } catch (e) {
      if (seq === this.seq) this.setData({ loading: false, error: '加载失败' });
    }
  },

  onTab(e) { this.setData({ tab: e.detail.index }); this.reload(); },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },

  async onTap(e) {
    const i = Number(e.currentTarget.dataset.i);
    if (!this.raw[i]) return;
    const item = normalize(this.raw[i]);
    const id = String(item.productId);
    if (this.mode === 'bind') {
      if (this.data.added[id]) {
        if (!(await confirm('确定取消绑定该商品吗？', '提示'))) return;
        emitBack(this, { items: [], added: [], removed: [id] });
        return;
      }
      emitBack(this, { items: [item], added: [id], removed: this.selected.filter((x) => x !== id) });
      return;
    }
    if (this.data.busy) return;
    if (this.data.added[id]) this.unlink(id); else this.link(item);
  },

  /** 加入频道：已有同 productId 素材则复用，否则新建 */
  async link(item) {
    const id = String(item.productId);
    const ref = { id: this.catalog.id, name: this.catalog.name, type: 'FILE_TYPE_MANAGE' };
    const info = item.product.productInfo || {};
    const cover = (info.headImgs && info.headImgs[0]) || '';
    this.setData({ busy: id });
    try {
      const all = (await svc.allProductMaterials()).data || [];
      const exist = all.find((c) => String(parseProduct(c).productId) === id);
      if (exist) {
        await svc.updateContent({
          ...exist, catalogs: (exist.catalogs || []).filter((c) => c && c.id !== ref.id).concat(ref),
          metadata: { ...exist.metadata, product: JSON.stringify(item), cover },
        });
      } else {
        const res = await svc.createContent({
          title: info.title, description: (info.descInfo && info.descInfo.desc) || info.title, body: 'string', bodyFormat: 'TEXT', type: svc.MATERIAL,
          catalogs: [ref], metadata: { cover, product: JSON.stringify(item), isWxProduct: '1', typee: 'SHOP_WX_TYPE' },
        });
        const created = res && res.data;
        if (created && !(created.catalogs || []).some((c) => c && c.id === ref.id)) {
          await svc.updateContent({ ...created, catalogs: (created.catalogs || []).concat(ref) });
        }
      }
      wx.showToast({ title: '添加成功' });
      await this.loadLinked();
    } catch (e) {
      toast('添加失败');
    } finally { this.setData({ busy: '' }); }
  },

  async unlink(id) {
    if (!(await confirm('移除后，该商品将不会在此频道展示', '移除商品'))) return;
    const c = (this.linked || []).find((x) => String(parseProduct(x).productId) === id);
    if (!c) { toast('未找到相关内容'); return; }
    this.setData({ busy: id });
    try {
      await svc.updateContent({ ...c, catalogs: (c.catalogs || []).filter((x) => x && x.id !== this.catalog.id) });
      wx.showToast({ title: '移除成功' });
      await this.loadLinked();
    } catch (e) {
      toast('移除失败');
    } finally { this.setData({ busy: '' }); }
  },

  onDone() { emitBack(this, { items: [], added: [], removed: [] }); },
});
