/**
 * 门店商品表单（重构原生 workspace/productAdd；productNorm / productAttr / productUnitChoice 三页并为页内弹层）
 * ?mode=create|edit&id=&shopId=&type=&catalogType=&tagCode=&typeName=
 * 重构：标题按类型名（原新建停在「堂食设置」）；规格 / 属性 / 单位用底部弹层，不经 globalData 回写；
 *       选卡券用 eventChannel；成功才返回；价格按元录入、按分存
 */
const svc = require('../../../services/product');
const { openPage } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

const sid = () => `id_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
/** 原 productAdd：封面缺省图（不上传也可保存）、分类首项「未分类」 */
const DEFAULT_PRODUCT_COVER = 'https://feibingassets.cdn.bcebos.com/icon/商品默认.png';
const UNCATALOG = { id: 'default', name: '未分类' };
/** 原 subDescribeDataFormat：文字块 text 存 JSON 字符串；读时兼容未编码的旧数据 */
const decodeText = (t) => { try { const v = JSON.parse(t); return typeof v === 'string' ? v : String(t); } catch (e) { return String(t || ''); } };

function buildMedia(original, form, introDoc, initialDescription) {
  const media = original.slice();
  for (const layout of ['COVER', 'BANNER']) {
    const url = layout === 'COVER' ? form.cover[0] : form.banner[0];
    const index = media.findIndex((item) => item.layout === layout && item.url);
    if (index >= 0) media[index] = { ...media[index], url };
    else media.push({ type: 'IMAGE', layout, url });
  }
  if (form.description === initialDescription) return media;
  const index = media.indexOf(introDoc);
  if (!form.description.trim()) {
    if (index >= 0) media.splice(index, 1);
  } else {
    const text = JSON.stringify(form.description);
    if (index >= 0) media[index] = { ...introDoc, text };
    else media.push({ type: 'DOCUMENT', title: 'DOCUMENT', layout: 'INTRODUCTION', text, url: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/fbscrm/logo-fb.svg', order: 0 });
  }
  return media;
}

Page({
  data: {
    allowed: true,
    state: 'loading',
    isEdit: false,
    tagCode: '',
    f: { name: '', cover: [DEFAULT_PRODUCT_COVER], banner: [], price: '', description: '', catalog: null, order: '', status: 'ON', coupon: null },
    catalogs: [],
    catalogIdx: -1,
    norms: [],
    attrs: [],
    unit: '',
    units: svc.STORE_UNITS,
    sheet: '',
    draftNorms: [],
    draftAttrs: [],
    draftUnit: '',
    saving: false,
  },

  async onLoad(q) {
    this.q = q;
    const isEdit = q.mode === 'edit' && !!q.id;
    const typeName = q.typeName ? decodeURIComponent(q.typeName) : '商品';
    wx.setNavigationBarTitle({ title: isEdit ? `编辑${typeName}` : `新建${typeName}` });
    this.setData({ isEdit, tagCode: q.tagCode || '' });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    try {
      const cats = await svc.catalogs.all({ type: this.q.catalogType, scopeId: this.q.shopId, sort: 'order,desc' }, { silent: true }).then((r) => r.data || []).catch(() => []);
      const catalogs = [UNCATALOG].concat(cats.filter((c) => c.id !== UNCATALOG.id).map((c) => ({ id: c.id, name: c.name })));
      if (!this.data.isEdit) { this.setData({ catalogs, state: 'ready' }); return; }
      const res = await svc.get(this.q.id, { silent: true });
      const p = res.data;
      if (!p) { this.setData({ state: 'missing' }); return; }
      this.raw = p;
      const media = p.media || [];
      const intro = media.filter((m) => m.layout === 'INTRODUCTION');
      const doc = intro.find((m) => m.type === 'DOCUMENT');
      this.introDoc = doc;
      this.initialDescription = doc ? decodeText(String(doc.text || '').split('-DOCUMENT')[0]) : (p.description || '');
      const norms = [];
      (p.goodsList || []).forEach((g) => (g.specs || []).forEach((s) => norms.push({ sid: s.sid, name: s.name, price: svc.toYuan(g.price) })));
      const meta = p.metadata || {};
      let coupon = null;
      try { coupon = meta.couponMold ? (typeof meta.couponMold === 'string' ? JSON.parse(meta.couponMold) : meta.couponMold) : null; } catch (e) { coupon = null; }
      const catalog = (p.catalogs || [])[0] || null;
      this.setData({
        catalogs,
        catalogIdx: catalog ? catalogs.findIndex((c) => c.id === catalog.id) : -1,
        f: {
          name: p.name || '',
          cover: svc.mediaOf(p, 'COVER').length ? svc.mediaOf(p, 'COVER').slice(0, 1) : [DEFAULT_PRODUCT_COVER],
          banner: svc.mediaOf(p, 'BANNER').slice(0, 1),
          price: svc.toYuan(p.price),
          description: this.initialDescription,
          catalog,
          order: p.order != null ? String(p.order) : '',
          status: p.status || 'ON',
          coupon,
        },
        norms,
        attrs: (p.attrs || []).map((a) => ({ name: a.name, type: a.type || 'TASTE', values: a.values || [] })),
        unit: p.unit || '',
        state: 'ready',
      });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  onInput(e) { this.setData({ [`f.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onCover(e) { this.setData({ 'f.cover': e.detail.value.slice(-1) }); },
  onBanner(e) { this.setData({ 'f.banner': e.detail.value.slice(-1) }); },
  onCatalog(e) {
    const i = Number(e.detail.value);
    this.setData({ catalogIdx: i, 'f.catalog': this.data.catalogs[i] });
  },
  async onCoupon() {
    const r = await openPage('/pages/subpackage/coupons/coupon-list/index?pageType=choose&radio=1', { selected: this.data.f.coupon ? [this.data.f.coupon] : [] }).catch(() => null);
    const list = (r && r.list) || [];
    if (list[0]) this.setData({ 'f.coupon': { id: list[0].id, name: list[0].name } });
  },

  /* ---------- 上下架 / 售罄（编辑态即时生效） ---------- */
  async onStatus(e) {
    const action = e.detail.value; // on | off | sold-out
    try {
      await svc.setStatus(this.q.id, action);
      const status = { on: 'ON', off: 'OFF', 'sold-out': 'SOLD_OUT' }[action];
      if (this.raw) this.raw.status = status;
      this.setData({ 'f.status': status });
      toast('操作成功', 'success');
    } catch (err) { this.setData({ 'f.status': this.data.f.status }); }
  },
  async onDelete() {
    if (!(await confirm('确定要删除商品？'))) return;
    try {
      await svc.remove(this.q.id);
      toast('操作成功', 'success');
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) { /* 请求层已提示 */ }
  },

  /* ---------- 规格 / 属性 / 单位弹层 ---------- */
  openSheet(e) {
    const { key } = e.currentTarget.dataset;
    const copy = (v) => JSON.parse(JSON.stringify(v));
    this.setData({ sheet: key, draftNorms: copy(this.data.norms), draftAttrs: copy(this.data.attrs), draftUnit: this.data.unit });
  },
  closeSheet() { this.setData({ sheet: '' }); },
  onNormAdd() { this.setData({ draftNorms: this.data.draftNorms.concat([{ sid: sid(), name: '', price: '' }]) }); },
  onNormDel(e) { const l = this.data.draftNorms.slice(); l.splice(e.currentTarget.dataset.i, 1); this.setData({ draftNorms: l }); },
  onNormInput(e) { const { i, k } = e.currentTarget.dataset; this.setData({ [`draftNorms[${i}].${k}`]: e.detail.value }); },
  onAttrAdd() { this.setData({ draftAttrs: this.data.draftAttrs.concat([{ name: '', type: 'TASTE', values: [], input: '' }]) }); },
  onAttrDel(e) { const l = this.data.draftAttrs.slice(); l.splice(e.currentTarget.dataset.i, 1); this.setData({ draftAttrs: l }); },
  onAttrName(e) { this.setData({ [`draftAttrs[${e.currentTarget.dataset.i}].name`]: e.detail.value }); },
  onAttrInput(e) { this.setData({ [`draftAttrs[${e.currentTarget.dataset.i}].input`]: e.detail.value }); },
  onAttrValue(e) {
    const { i } = e.currentTarget.dataset;
    const a = this.data.draftAttrs[i];
    const v = String(e.detail.value || a.input || '').trim();
    if (!v) return;
    if (a.values.includes(v)) { toast('该取值已存在'); return; }
    this.setData({ [`draftAttrs[${i}].values`]: a.values.concat([v]), [`draftAttrs[${i}].input`]: '' });
  },
  onAttrValueDel(e) {
    const { i, v } = e.currentTarget.dataset;
    const values = this.data.draftAttrs[i].values.slice(); values.splice(v, 1);
    this.setData({ [`draftAttrs[${i}].values`]: values });
  },
  onUnitPick(e) { this.setData({ draftUnit: e.currentTarget.dataset.u }); },
  saveSheet() {
    const { sheet } = this.data;
    if (sheet === 'norm') {
      const bad = this.data.draftNorms.find((n) => !String(n.name).trim() || n.price === '' || Number.isNaN(Number(n.price)) || Number(n.price) < 0);
      if (bad) { toast('请完整填写规格名与价格'); return; }
      this.setData({ norms: this.data.draftNorms.map((n) => ({ sid: n.sid, name: String(n.name).trim(), price: n.price })), sheet: '' });
    } else if (sheet === 'attr') {
      const bad = this.data.draftAttrs.find((a) => !String(a.name).trim() || !a.values.length);
      if (bad) { toast('请填写属性名称并至少添加一个取值'); return; }
      this.setData({ attrs: this.data.draftAttrs.map((a) => ({ name: String(a.name).trim(), type: a.type || 'TASTE', values: a.values })), sheet: '' });
    } else {
      this.setData({ unit: this.data.draftUnit, sheet: '' });
    }
  },

  /* ---------- 提交 ---------- */
  async onSubmit() {
    if (this.data.saving) return;
    const { f, norms, attrs, unit, tagCode } = this.data;
    if (!f.cover.length) { toast('请上传商品封面'); return; }
    if (!f.name.trim()) { toast('请填写商品名称'); return; }
    if (!f.banner.length) { toast('请上传商品横幅'); return; }
    if (!f.price || Number.isNaN(Number(f.price)) || Number(f.price) < 0) { toast('请填写商品价格'); return; }
    if (tagCode === 'coupon_product' && !f.coupon) { toast('请选择卡券'); return; }
    const base = this.raw || {};
    const catalog = f.catalog || { id: 'default', name: '未分类' };
    const media = buildMedia(base.media || [], f, this.introDoc, this.initialDescription);
    const metadata = {};
    Object.keys(base.metadata || {}).forEach((k) => {
      const v = base.metadata[k];
      metadata[k] = typeof v === 'object' ? JSON.stringify(v || {}) : String(v);
    });
    if (f.coupon) { metadata.couponMoldId = f.coupon.id; metadata.couponMold = JSON.stringify(f.coupon); }
    const data = {
      ...base,
      name: f.name.trim(),
      price: svc.toFen(f.price),
      order: f.order === '' ? 0 : Number(f.order) || 0,
      type: this.q.type,
      shopId: this.q.shopId,
      catalogs: [catalog],
      media,
      attrs,
      specs: norms.map((n) => ({ catalogId: catalog.id, catalogName: catalog.name, sid: n.sid, name: n.name })),
      goodsList: norms.map((n) => ({ specIds: n.sid, price: svc.toFen(n.price) })),
      unit,
      metadata,
    };
    delete data.catalog;
    this.setData({ saving: true });
    try {
      if (this.data.isEdit) {
        const { data: latest } = await svc.get(this.q.id);
        if (!latest || latest.id !== this.q.id) {
          toast('无法读取最新商品分组，请重试');
          this.setData({ saving: false });
          return;
        }
        const currentCatalogs = latest.catalogs || [];
        const originalId = ((base.catalogs || [])[0] || {}).id;
        const changed = !!f.catalog && f.catalog.id !== originalId;
        data.catalogs = changed
          ? [catalog, ...currentCatalogs.filter((item, index) => index !== 0 && item.id !== catalog.id)]
          : currentCatalogs;
        const primary = data.catalogs[0] || catalog;
        data.specs = data.specs.map((spec) => ({ ...spec, catalogId: primary.id, catalogName: primary.name }));
        await svc.update({ ...data, id: this.q.id });
      } else await svc.create(data);
      toast('保存成功', 'success');
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
  onCancel() { wx.navigateBack(); },
});
