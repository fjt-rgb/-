/**
 * 商品表单（合并 product-edit-new · product-edit「我要上架」）
 * ?mode=create|edit|copy&id=&type=&from=index|list&shopId=
 *   create：类型来自选类型公共页；copy：读平台商品预填后按新建提交
 * 重构：「商品分类」显示所选类型名；门店选择按门店 id 打勾；编辑回显保留原门店与分组；图片字段统一为 URL 数组，
 *       已有图片直接通过校验；成功才跳转，失败留页；价格按元录入、按分存（D1）；销售单位独立字段存中文（C15）
 */
const svc = require('../../../services/product');
const { openPage, emitBack } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

/** 旧数据借用状态码存的单位（C15 前的存量） */
const LEGACY_UNIT = { STASH: '斤', UNAUDITED: '个', PUBLISHED: '颗', CLOSED: '头', DELETED: '包' };

Page({
  data: {
    allowed: true,
    state: 'loading',
    mode: 'create',
    title: '创建商品',
    tab: 0,
    tabs: ['商品', '设置'],
    units: svc.UNITS,
    unitIdx: -1,
    form: {
      name: '', type: '', typeName: '', shop: null, catalog: svc.DEFAULT_GROUP, description: '',
      cover: [], banner: [], price: '', quantity: '', unit: '', tags: [],
    },
    saving: false,
  },

  async onLoad(q) {
    const mode = q.mode === 'copy' ? 'copy' : (q.mode === 'edit' || (q.id && q.mode !== 'copy') ? 'edit' : 'create');
    this.q = q;
    this.raw = null;
    this.setData({ mode, title: mode === 'edit' ? '编辑商品' : '创建商品' });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.load();
  },

  async load() {
    const { q } = this;
    const { mode } = this.data;
    this.setData({ state: 'loading' });
    try {
      const custom = await svc.customTypes({ silent: true }).then((r) => r.data || []).catch(() => []);
      this.typeList = svc.SYS_TYPES.map((t) => ({ name: t.name, type: t.type })).concat(custom.map((c) => ({ name: c.title, type: c.id })));
      if (mode === 'create') {
        const type = q.type ? decodeURIComponent(q.type) : '';
        const patch = { 'form.type': type, 'form.typeName': this.typeName(type) };
        if (q.shopId) {
          const shop = await svc.getShop(q.shopId, { silent: true }).then((r) => r.data).catch(() => null);
          patch['form.shop'] = { id: q.shopId, name: (shop && shop.name) || '' };
        }
        this.setData({ ...patch, state: 'ready' });
        return;
      }
      const res = mode === 'copy' ? await svc.getPlatform(q.id, { silent: true }) : await svc.get(q.id, { silent: true });
      const p = res.data;
      if (!p) { this.setData({ state: 'missing' }); return; }
      if (mode === 'edit') this.raw = p;
      const meta = p.metadata || {};
      let quantity = meta.quantity;
      try { quantity = typeof quantity === 'string' ? JSON.parse(quantity) : quantity; } catch (e) { /* 原样 */ }
      const unit = LEGACY_UNIT[p.unit] || p.unit || '';
      const form = {
        name: p.name || '',
        type: p.type || '',
        typeName: this.typeName(p.type),
        shop: mode === 'edit' && (p.shop || p.shopId) ? { id: (p.shop && p.shop.id) || p.shopId, name: (p.shop && p.shop.name) || '' } : null,
        catalog: mode === 'edit' && p.catalogs && p.catalogs[0] ? p.catalogs[0] : svc.DEFAULT_GROUP,
        description: p.description || '',
        cover: svc.mediaOf(p, 'COVER').slice(0, 1),
        banner: svc.mediaOf(p, 'BANNER').slice(0, 1),
        price: p.price != null && p.price !== '' ? svc.toYuan(p.price) : '',
        quantity: quantity != null ? String(quantity) : '',
        unit,
        tags: mode === 'edit' ? (p.tags || []) : [],
      };
      this.setData({ form, unitIdx: svc.UNITS.indexOf(unit), state: 'ready' });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },
  typeName(type) {
    const t = (this.typeList || []).find((x) => x.type === type);
    return t ? t.name : '';
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value.slice(-1) }); },
  onBanner(e) { this.setData({ 'form.banner': e.detail.value.slice(-1) }); },
  onUnit(e) { const i = Number(e.detail.value); this.setData({ unitIdx: i, 'form.unit': svc.UNITS[i] }); },
  async onShop() {
    if (this.data.mode === 'edit') return; // 编辑态关联门店不可改
    const { shop } = this.data.form;
    const picked = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: shop ? [shop] : [] }).catch(() => null);
    if (!picked) return;
    const list = Array.isArray(picked) ? picked : (picked.items || picked.list || []);
    this.setData({ 'form.shop': list[0] ? { id: list[0].id, name: list[0].name } : null });
  },
  async onGroup() {
    const { catalog } = this.data.form;
    const item = await openPage(`/pages/subpackage/group/single-select/index?kind=product&source=group&none=1&checkId=${(catalog && catalog.id) || ''}`, undefined, 'choose').catch(() => undefined);
    if (item === undefined) return;
    this.setData({ 'form.catalog': item ? { id: item.id, name: item.name } : svc.DEFAULT_GROUP });
  },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=PRODUCT_TAG&title=${encodeURIComponent('选择商品标签')}`, { selected: this.data.form.tags }).catch(() => null);
    if (!r) return;
    this.setData({ 'form.tags': (r.list || []).map((t) => ({ ...t, eid: t.eid || t.id, metadata: { ...(t.metadata || {}), code: 'PRODUCT_TAG' } })) });
  },

  validate(f) {
    if (!f.name.trim()) return '请输入商品名称';
    if (!f.shop || !f.shop.id) return '请选择关联门店';
    if (!f.cover.length) return '请上传商品图片';
    if (!f.banner.length) return '请上传商品横幅';
    const price = Number(f.price);
    if (!f.price || Number.isNaN(price) || price <= 0) return '请输入正确的商品价格';
    if (f.quantity !== '' && (Number.isNaN(Number(f.quantity)) || Number(f.quantity) < 0)) return '请输入正确的商品库存';
    return '';
  },
  async onSubmit() {
    if (this.data.saving) return;
    const f = this.data.form;
    const msg = this.validate(f);
    if (msg) { toast(msg); return; }
    const base = this.raw || {};
    const keepMedia = (base.media || []).filter((m) => m.layout !== 'COVER' && m.layout !== 'BANNER');
    const metadata = { ...(base.metadata || {}) };
    if (f.quantity !== '') metadata.quantity = String(f.quantity); else delete metadata.quantity;
    const data = {
      ...base,
      name: f.name.trim(),
      type: f.type,
      shopId: f.shop.id,
      catalogs: [f.catalog || svc.DEFAULT_GROUP],
      description: f.description,
      price: svc.toFen(f.price), // D1：存分
      unit: f.unit, // C15：存中文
      tags: f.tags,
      metadata,
      isPackage: !!base.isPackage,
      media: [
        { layout: 'COVER', type: 'IMAGE', order: 0, url: f.cover[0] },
        { layout: 'BANNER', type: 'IMAGE', order: 0, url: f.banner[0] },
      ].concat(keepMedia),
    };
    this.setData({ saving: true });
    try {
      if (this.data.mode === 'edit') {
        const { data: latest } = await svc.get(this.raw.id);
        if (!latest || latest.id !== this.raw.id) {
          toast('商品详情加载失败，请重试');
          this.setData({ saving: false });
          return;
        }
        const catalogs = latest.catalogs || [];
        const originalId = (base.catalogs || [])[0]?.id || svc.DEFAULT_GROUP.id;
        const selected = f.catalog || svc.DEFAULT_GROUP;
        data.catalogs = selected.id === originalId
          ? catalogs
          : [selected, ...catalogs.slice(1).filter((item) => item.id !== selected.id)];
        await svc.update({ ...data, id: latest.id });
      }
      else { delete data.id; await svc.create(data); }
      toast('操作成功', 'success');
      setTimeout(() => this.leave(), 600);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
  /** 新建自首页 → 回到选类型前一页并打开商品列表；编辑 → 回传 saved 返回 */
  leave() {
    if (this.data.mode === 'edit') { emitBack(this, true, 'saved'); return; }
    const pages = getCurrentPages();
    const prev = pages[pages.length - 2];
    const delta = prev && /compon\/type-list/.test(prev.route) ? 2 : 1;
    if (this.q.from === 'index') {
      wx.navigateBack({ delta, success: () => wx.navigateTo({ url: '/subpages/product/product-list-new/index' }) });
    } else {
      wx.navigateBack({ delta });
    }
  },
  onCancel() { wx.navigateBack(); },
});
