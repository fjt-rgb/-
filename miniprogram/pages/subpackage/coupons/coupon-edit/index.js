/**
 * 券模板表单（重构原生 couponActivity/createCoupon；Taro coupons-edit 下线，A31 多余字段本期不并入）
 * ?id=（修改：仅可改发放总量）&shopId=（门店固定，隐藏可用门店）
 * 重构：门槛与使用规则两组单选各自处理；多档（主档 + 附加档 ≤ 5）串行提交并汇总成败，成功的档移出表单便于重试失败档；
 *       修改回填保留两位小数；适用业务读所选门店的点餐 / 外卖配置（原读本地缓存）；门店经 eventChannel 回填；
 *       金额存分；折扣 0–100；maxReduceFee 改存分（D2）；getLimit=1、dailyLimit=-1 固定
 */
const svc = require('../../../../services/coupon');
const { getSellerInfo, getSellerId, getStaffPosition } = require('../../../../utils/seller');
const { openPage, emitBack } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');

const MAX_TIERS = 5;
const num = (v) => Number(v);
const yuanStr = (fen) => (fen == null || fen === '' ? '' : String(Number(((Number(fen) || 0) / 100).toFixed(2))));
const today = () => svc.day(Date.now());

Page({
  data: {
    allowed: true,
    state: 'loading',
    isEdit: false,
    fixedShop: false,
    f: {
      name: '', description: '', type: 'CASH', threshold: 'FULL', maxReduceFee: '', quantity: '',
      expireType: 'FIX_TIME_RANGE', startTime: '', endTime: '', fixedBeginTerm: '0', fixedTerm: '7', useRule: 'NONE',
    },
    tiers: [{ k: 0, least: '100', value: '10' }],
    shops: [],
    business: [{ name: '买单', value: 'CONSUME', checked: true }],
    minDate: today(),
    saving: false,
  },

  async onLoad(q) {
    this.q = q;
    this.k = 1;
    const isEdit = !!q.id;
    wx.setNavigationBarTitle({ title: isEdit ? '修改优惠券' : '新建优惠券' });
    this.setData({ isEdit, fixedShop: !!q.shopId });
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    try {
      if (this.data.isEdit) {
        const res = await svc.molds.get(this.q.id, { silent: true });
        const m = res.data;
        if (!m) { this.setData({ state: 'missing' }); return; }
        this.raw = m;
        const meta = m.metadata || {};
        const scenes = svc.parseJSON(meta.scene, []) || [];
        this.setData({
          f: {
            name: m.name || '', description: m.description || '', type: m.type || 'CASH',
            threshold: Number(m.leastFee) ? 'FULL' : 'NONE',
            maxReduceFee: meta.maxReduceFee != null && meta.maxReduceFee !== '' ? yuanStr(meta.maxReduceFee) : '',
            quantity: String(m.quantity || ''),
            expireType: m.expireType || 'FIX_TIME_RANGE',
            startTime: svc.day(m.startTime), endTime: svc.day(m.endTime),
            fixedBeginTerm: String(m.fixedBeginTerm || 0), fixedTerm: String(m.fixedTerm || ''),
            useRule: m.shareable ? 'SHARE' : 'NONE',
          },
          tiers: [{ k: 0, least: yuanStr(m.leastFee), value: m.type === 'DISCOUNT' ? String(m.discount || '') : yuanStr(m.reduceFee) }],
          shops: (m.shops || []).map((s) => ({ id: s.id, name: s.name, branchName: s.branchName })),
          business: scenes.map((s) => ({ name: svc.SCENES[s] || s, value: s, checked: true })),
          state: 'ready',
        });
        return;
      }
      if (this.q.shopId) {
        const shop = await svc.getShop(this.q.shopId, { silent: true }).then((r) => r.data).catch(() => null);
        this.setData({ shops: shop ? [shop] : [{ id: this.q.shopId, name: '' }] });
        if (shop) this.applyBusiness([shop]);
      }
      this.setData({ state: 'ready' });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  /** 适用业务：买单 + 所选门店开启的点餐 / 外卖（原读本地缓存 index_dineConfig / index_takeOutConfig） */
  applyBusiness(shops) {
    const old = {};
    this.data.business.forEach((b) => { old[b.value] = b.checked; });
    const list = [{ name: '买单', value: 'CONSUME' }];
    if (shops.some((s) => s.dineConfig && s.dineConfig.enabled)) list.push({ name: '点餐', value: 'DINE' });
    if (shops.some((s) => s.takeoutConfig && s.takeoutConfig.enabled)) list.push({ name: '外卖', value: 'TAKEOUT' });
    this.setData({ business: list.map((b) => ({ ...b, checked: old[b.value] !== undefined ? old[b.value] : true })) });
  },

  onInput(e) { this.setData({ [`f.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onRadio(e) { this.setData({ [`f.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onDate(e) { this.setData({ [`f.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onTier(e) { const { i, k } = e.currentTarget.dataset; this.setData({ [`tiers[${i}].${k}`]: e.detail.value }); },
  onTierAdd() {
    if (this.data.tiers.length >= MAX_TIERS) { toast(`最多创建${MAX_TIERS}张`); return; }
    this.k += 1;
    this.setData({ tiers: this.data.tiers.concat([{ k: this.k, least: '100', value: '10' }]) });
  },
  onTierDel(e) { const t = this.data.tiers.slice(); t.splice(e.currentTarget.dataset.i, 1); this.setData({ tiers: t }); },
  onBusiness(e) {
    const vals = e.detail.value;
    this.setData({ business: this.data.business.map((b) => ({ ...b, checked: vals.includes(b.value) })) });
  },
  async onShops() {
    const picked = await openPage('/subpages/shop/picker?kind=shop&mode=multi', { selected: this.data.shops }).catch(() => null);
    if (!picked) return;
    const list = Array.isArray(picked) ? picked : (picked.items || picked.list || []);
    this.setData({ shops: list.map((s) => ({ id: s.id, name: s.name, branchName: s.branchName })) });
    // 选中门店详情含 dineConfig / takeoutConfig
    const details = await Promise.all(list.slice(0, 20).map((s) => svc.getShop(s.id, { silent: true }).then((r) => r.data).catch(() => null)));
    this.applyBusiness(details.filter(Boolean));
  },
  onShopDel(e) { const s = this.data.shops.slice(); s.splice(e.currentTarget.dataset.i, 1); this.setData({ shops: s }); },

  validate() {
    const { f, tiers, shops } = this.data;
    if (!f.quantity || num(f.quantity) <= 0) return '发放总量需大于0';
    if (this.data.isEdit) return num(f.quantity) < (Number(this.raw.usedQuantity) || 0) ? '发放总量不能小于已领用数量' : '';
    if (!f.name.trim()) return '请输入优惠券名称';
    for (let i = 0; i < tiers.length; i += 1) {
      const t = tiers[i];
      if (!t.value || num(t.value) <= 0 || Number.isNaN(num(t.value))) return '优惠金额需大于0';
      if (f.type === 'DISCOUNT' && num(t.value) >= 100) return '折扣需在0-100之间';
      if (f.threshold === 'FULL') {
        if (!t.least || num(t.least) <= 0) return i ? '满减额度与优惠金额均需大于0' : '满减金额需大于0';
        if (f.type === 'CASH' && num(t.least) <= num(t.value)) return '优惠金额要小于满减额度';
      }
    }
    if (f.type === 'DISCOUNT' && (!f.maxReduceFee || num(f.maxReduceFee) <= 0)) return '请输入最高优惠金额!';
    if (f.expireType === 'FIX_TIME_RANGE') {
      if (!f.startTime || !f.endTime) return '请选择有效时间';
      if (f.endTime < f.startTime) return '结束时间不能早于开始时间';
    } else if (!f.fixedTerm || num(f.fixedTerm) <= 0) return '有效天数需大于0';
    if (!shops.length) return '请选择门店';
    return '';
  },
  build(tier, seller) {
    const { f, shops, business } = this.data;
    const data = {
      sellerId: seller.id, sellerName: seller.name,
      type: f.type, name: f.name.trim(), description: f.description, quantity: num(f.quantity),
      expireType: f.expireType, dailyLimit: -1, getLimit: 1,
      leastFee: f.threshold === 'FULL' ? Math.round(num(tier.least) * 100) : 0,
      shops, shareable: f.useRule === 'SHARE',
      metadata: { scene: JSON.stringify(business.filter((b) => b.checked).map((b) => b.value)) },
    };
    if (f.type === 'CASH') data.reduceFee = Math.round(num(tier.value) * 100);
    else { data.discount = num(tier.value); data.metadata.maxReduceFee = String(Math.round(num(f.maxReduceFee) * 100)); }
    if (f.expireType === 'FIX_TIME_RANGE') {
      data.startTime = new Date(`${f.startTime.replace(/-/g, '/')} 00:00:00`).getTime();
      data.endTime = new Date(`${f.endTime.replace(/-/g, '/')} 23:59:59`).getTime();
    } else {
      data.fixedTerm = num(f.fixedTerm);
      data.fixedBeginTerm = num(f.fixedBeginTerm) || 0;
    }
    return data;
  },
  async onSubmit() {
    const msg = this.validate();
    if (msg) { toast(msg); return; }
    this.setData({ saving: true });
    if (this.data.isEdit) {
      try {
        // 原版修改态描述框未禁用、随表单一并 PUT：发放总量 + 描述可改
        await svc.molds.update({ ...this.raw, quantity: num(this.data.f.quantity), description: this.data.f.description });
        toast('保存成功', 'success');
        setTimeout(() => emitBack(this, true, 'saved'), 600);
      } catch (e) { this.setData({ saving: false }); }
      return;
    }
    const [info, sellerId] = await Promise.all([getSellerInfo().catch(() => null), getSellerId()]);
    const seller = { id: sellerId, name: (info && (info.corp_name || info.name)) || '' };
    const failed = [];
    let ok = 0;
    let lastErr = '';
    for (const t of this.data.tiers) {
      try { await svc.molds.create(this.build(t, seller), { silent: true }); ok += 1; } catch (e) { failed.push(t); lastErr = (e && e.message) || ''; }
    }
    this.setData({ saving: false });
    if (!failed.length) {
      toast('发布成功', 'success');
      setTimeout(() => emitBack(this, true, 'saved'), 600);
      return;
    }
    this.setData({ tiers: failed });
    wx.showModal({ title: '提示', content: `成功${ok}张，失败${failed.length}张${lastErr ? `（${lastErr}）` : ''}。失败的档位已保留，可修改后重新发布`, showCancel: false });
  },
  onCancel() { wx.navigateBack(); },
});
