/**
 * 创建 / 编辑门店（原 src/subpages/shop/shop-edit）?id=&type=&from=&fixSellerId=
 * 页签：门店 / 设置
 * 重构：地址写 location.address；「自定义分组」与「门店分组管理」合并为一项（CUSTOM_TAG 单选）；
 *      激活码改为可搜索分页选择；提交全程 loading、失败给出可操作提示（不弹后端原话）；编辑走「取全量 → merge → PUT」保留 GROUP_TAG 等归类；
 *      A8：自定义类型模板字段（control_list）渲染并保存；D18：先核销激活码再建店，建店失败提示联系管理员
 */
const svc = require('../../../services/shop');
const { openPage, onInit, emitBack } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { R, isAdmin, pickStaffs } = require('../lib');

function changedFields(current, initial) {
  return Object.fromEntries(Object.entries(current).filter(([key, value]) =>
    JSON.stringify(value) !== JSON.stringify(initial[key])));
}

Page({
  data: {
    denied: false,
    id: '',
    title: '创建门店',
    state: 'loading',
    tabIndex: 0,
    form: { location: {}, metadata: {} },
    typeName: '',
    cover: [],
    banner: [],
    controls: [],
    shopTags: [],
    orgNodes: [],
    customTag: null,
    members: [],
    adminMap: {},
    platforms: [],
    error: '',
    saving: false,
    qy: true,
    // 激活码选择
    codeShow: false,
    codes: [],
    codeKw: '',
    codeState: 'idle',
    codeFinished: false,
  },

  async onLoad(q) {
    this.id = q.id || '';
    this.fixSellerId = q.fixSellerId && q.fixSellerId !== 'undefined' ? q.fixSellerId : '';
    this.type = q.type || '';
    this.from = q.from || '';
    this.setData({ id: this.id, title: this.id ? '编辑门店' : '创建门店', qy: isQy() });
    onInit(this, () => {}); // 类型详情由下方按 type 自取（自定义类型的字段模板）
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    try {
      const types = await svc.types();
      let shop = { type: this.type, location: {}, metadata: {} };
      if (this.id) shop = (await svc.get(this.id, this.fixSellerId, { silent: true })).data || shop;
      this.shop = shop;
      const r = svc.classify.read(shop);
      const media = shop.media || [];
      let controls = shop.control_list || [];
      const t = types.find((x) => x.type === shop.type);
      if (!this.id && t && t.custom) {
        // A8：自定义类型模板字段
        const body = svc.parseJSON(t.content.body, {}) || {};
        controls = (body.control_list || []).map((c) => ({ ...c, value: c.type === 'image' ? [] : '' }));
      }
      const admins = shop.wxStaffs || [];
      const adminMap = {};
      admins.forEach((a) => { adminMap[a.id] = true; });
      const seen = {};
      const members = admins.concat(shop.wxEmployees || []).filter((m) => (seen[m.id] ? false : (seen[m.id] = true)));
      this.setData({
        form: { ...shop, location: { ...(shop.location || {}) }, metadata: { ...(shop.metadata || {}) } },
        typeName: svc.typeName(types, shop.type),
        cover: media.filter((m) => m.layout === 'COVER').map((m) => m.url).slice(0, 1),
        banner: media.filter((m) => m.layout === 'BANNER').sort((a, b) => (a.order || 0) - (b.order || 0)).map((m) => m.url).slice(0, 3),
        controls: controls.map((c) => ({ ...c, value: c.type === 'image' ? [].concat(c.value || []) : (c.value || '') })),
        shopTags: r.shopTags, orgNodes: r.orgNodes, customTag: r.customTag,
        members, adminMap,
        platforms: (svc.parseJSON(shop.metadata && shop.metadata.thirdBinding, []) || []).map((b) => ({ ...b, ...(svc.PLATFORMS.find((p) => p.code === String(b.code)) || {}) })),
        state: 'ready',
      });
      if (this.id) this.initialEdit = JSON.parse(JSON.stringify(this.editValues()));
    } catch (e) { this.setData({ state: 'error' }); }
  },

  onTab(e) { this.setData({ tabIndex: e.detail.index }); },
  clearErr(k) { return this.data.error === k ? '' : this.data.error; },
  onInput(e) { const { k } = e.currentTarget.dataset; this.setData({ [`form.${k}`]: e.detail.value, error: this.clearErr(k) }); },
  onMeta(e) { const { k } = e.currentTarget.dataset; this.setData({ [`form.metadata.${k}`]: e.detail.value }); },
  onLocation(e) { this.setData({ 'form.location': e.detail.value, error: ['address', 'longitude', 'latitude'].includes(this.data.error) ? '' : this.data.error }); },
  onCover(e) { this.setData({ cover: e.detail.value, error: this.clearErr('cover') }); },
  onBanner(e) { this.setData({ banner: e.detail.value }); },
  onControl(e) { this.setData({ [`controls[${e.currentTarget.dataset.i}].value`]: e.detail.value }); },

  /* ---------- 激活码：可搜索分页 ---------- */
  onCodeOpen() {
    if (this.data.saving) return;
    this.setData({ codeShow: true });
    if (!this.data.codes.length) this.loadCodes(true);
  },
  onCodeClose() { this.setData({ codeShow: false }); },
  onCodeSearch(e) { this.setData({ codeKw: e.detail.value }); this.loadCodes(true); },
  async loadCodes(reset) {
    if (this.data.codeState === 'loading' || (!reset && this.data.codeFinished)) return;
    const pageNum = reset ? 1 : (this.codePage || 1) + 1;
    const seq = (this.codeSeq || 0) + 1;
    this.codeSeq = seq;
    this.setData({ codeState: 'loading' });
    try {
      const params = { pageNum, pageSize: 20 };
      if (this.data.codeKw) params.codeLike = this.data.codeKw;
      const res = await svc.listCoupons(params);
      if (seq !== this.codeSeq) return;
      const codes = (reset ? [] : this.data.codes).concat(res.data || []);
      this.codePage = pageNum;
      this.setData({ codes, codeState: codes.length ? 'ready' : 'empty', codeFinished: codes.length >= (res.total || 0) || (res.data || []).length < 20 });
    } catch (e) { this.setData({ codeState: 'error' }); }
  },
  onCodeMore() { this.loadCodes(false); },
  onCodePick(e) {
    if (this.data.saving) return;
    const c = this.data.codes[e.currentTarget.dataset.i];
    this.setData({ 'form.couponCode': c.code, codeShow: false, error: this.clearErr('couponCode') });
  },

  /* ---------- 设置 ---------- */
  async onStaffAdd() {
    const users = await pickStaffs(this.data.members.map((m) => m.id), true);
    if (!users) return;
    const adminMap = {};
    users.forEach((u) => { if (this.data.adminMap[u.id]) adminMap[u.id] = true; });
    this.setData({ members: users, adminMap });
  },
  onToggleAdmin(e) {
    const id = this.data.members[e.currentTarget.dataset.i].id;
    this.setData({ [`adminMap.${id}`]: !this.data.adminMap[id] });
  },
  async onTags() {
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('选择门店标签')}`, {
      selected: this.data.shopTags, searchParams: { categoryCode: 'SHOP_TAG', type: 'SHOP_TAG' },
    }).catch(() => null);
    if (res) this.setData({ shopTags: res.list || [] });
  },
  async onGroup() {
    const list = await openPage(`${R.picker}?kind=shopGroup&mode=single`, { selected: this.data.customTag ? [this.data.customTag] : [] }).catch(() => null);
    if (list) this.setData({ customTag: list[0] || null });
  },
  async onOrg() {
    const list = await openPage(`${R.classify}?kind=org&mode=select`, { selected: this.data.orgNodes.slice(-1) }).catch(() => null);
    if (!list) return;
    const n = list[0];
    this.setData({ orgNodes: n ? (n.path || []).concat([n]).map((x) => ({ id: x.id, name: x.name, metadata: x.metadata || {} })) : [] });
  },
  /** 第三方平台：编辑态由绑定页直接写回；新建态本地模式（原无 id 时经事件回传、随提交写入 metadata.thirdBinding） */
  onMoney() {
    const thirdBinding = (this.data.form.metadata || {}).thirdBinding || '';
    wx.navigateTo({
      url: `${R.money}?name=${encodeURIComponent(this.data.form.name || '')}${this.id ? `&id=${this.id}` : ''}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`,
      events: { saved: (tb) => this.setData({ 'form.metadata.thirdBinding': tb, platforms: (svc.parseJSON(tb, []) || []).map((b) => ({ ...b, ...(svc.PLATFORMS.find((p) => p.code === String(b.code)) || {}) })) }) },
      success: (res) => { if (!this.id && res.eventChannel) res.eventChannel.emit('init', { thirdBinding }); },
    });
  },

  /** 校验顺序：名称 → 电话 → 头图 → 地址 → 经度 → 纬度 → 激活码（新建） */
  validate() {
    const { form, cover, id } = this.data;
    const loc = form.location || {};
    if (!form.name) return ['name', '请输入店铺名称'];
    if (!form.phone) return ['phone', '请输入联系电话'];
    if (typeof cover[0] !== 'string' || !cover[0].trim()) return ['cover', '请上传门店头图'];
    if (this.data.banner.some((url) => typeof url !== 'string' || !url.trim())) return ['banner', '请重新上传门店横幅'];
    if (!loc.address) return ['address', '请查询地址信息'];
    if (!loc.longitude) return ['longitude', '请输入经度'];
    if (!loc.latitude) return ['latitude', '请输入纬度'];
    if (!id && !form.couponCode) return ['couponCode', '请选择激活码'];
    const miss = this.data.controls.findIndex((c) => c.required && (Array.isArray(c.value) ? !c.value.length : !c.value));
    if (miss >= 0) return [`c${miss}`, `请填写${this.data.controls[miss].name}`];
    return null;
  },

  /** 表单 → 门店字段（不含归类，归类由 classify.merge 写） */
  fields() {
    const { form, cover, banner, controls, members, adminMap } = this.data;
    const loc = form.location || {};
    const media = [{ layout: 'COVER', type: 'IMAGE', order: 0, url: cover[0] }]
      .concat(banner.map((url, i) => ({ layout: 'BANNER', type: 'IMAGE', order: i + 1, url })));
    return {
      fields: {
        name: form.name, description: form.description || '', contactName: form.contactName || '', phone: form.phone,
        location: loc, address: loc.address, province: loc.province, city: loc.city, area: loc.area,
        gps: `${loc.longitude},${loc.latitude}`, media,
        control_list: controls,
        statusName: svc.STATUS_NAME[form.status] || undefined,
      },
      metadata: {
        thirdShopCode: (form.metadata || {}).thirdShopCode || '', groupLink: (form.metadata || {}).groupLink || '',
        ...((form.metadata || {}).thirdBinding ? { thirdBinding: form.metadata.thirdBinding } : {}),
      },
      members,
      admins: members.filter((m) => adminMap[m.id]),
    };
  },

  editValues() {
    return {
      ...this.fields(),
      shopTags: this.data.shopTags,
      orgNodes: this.data.orgNodes,
      customTag: this.data.customTag,
    };
  },

  async onSubmit() {
    if (this.data.saving) return;
    const err = this.validate();
    if (err) {
      const [field, msg] = err;
      this.setData({ error: field, tabIndex: 0 });
      toast(msg);
      const anchor = ['address', 'longitude', 'latitude'].includes(field) ? 'loc' : field;
      wx.nextTick(() => wx.pageScrollTo({ selector: `#f-${anchor}`, offsetTop: -120, duration: 200 }));
      return;
    }
    const couponCode = this.data.form.couponCode;
    if (!this.id && this.redeemedCodes && this.redeemedCodes.has(couponCode)) {
      wx.showModal({ title: '请核实上次提交结果', content: '该激活码已提交核销，请联系管理员确认门店创建结果。', showCancel: false });
      return;
    }
    this.setData({ saving: true, codeShow: false });
    const { fields, metadata, ...classifications } = this.editValues();
    const initial = this.initialEdit;
    const fieldPatch = this.id ? changedFields(fields, initial.fields) : fields;
    const changedLayouts = this.id && fieldPatch.media
      ? ['COVER', 'BANNER'].filter((layout) => JSON.stringify(fields.media.filter((item) => item.layout === layout))
        !== JSON.stringify(initial.fields.media.filter((item) => item.layout === layout)))
      : [];
    const metadataPatch = this.id ? changedFields(metadata, initial.metadata) : metadata;
    const patch = this.id ? changedFields(classifications, initial) : classifications;
    const withMeta = (shop) => {
      const next = svc.classify.merge(shop, { ...patch, fields: fieldPatch });
      if (changedLayouts.length) {
        next.media = (shop.media || []).filter((item) => !changedLayouts.includes(item.layout))
          .concat(fields.media.filter((item) => changedLayouts.includes(item.layout)));
      }
      if (this.id && !('shopTags' in patch) && !('orgNodes' in patch)) next.tags = shop.tags;
      if (!this.id || Object.keys(metadataPatch).length) next.metadata = { ...(shop.metadata || {}), ...metadataPatch };
      return next;
    };
    try {
      if (this.id) {
        await svc.save(this.id, withMeta, this.fixSellerId);
        toast('操作成功', 'success');
        setTimeout(() => emitBack(this, undefined, 'saved'), 600);
        return;
      }
      // D18：先核销激活码得 certId 再建店
      let cert;
      try { cert = await svc.activateCode(couponCode); } catch (e) {
        this.setData({ saving: false });
        if (e && e.redemptionUncertain) {
          this.redeemedCodes = this.redeemedCodes || new Set();
          this.redeemedCodes.add(couponCode);
          wx.showModal({ title: '核销结果待确认', content: '核销请求超时，请联系管理员确认该激活码是否已核销。', showCancel: false });
          return;
        }
        wx.showModal({ title: '激活码核销失败', content: '请确认激活码可用，或更换激活码后重试', showCancel: false });
        return;
      }
      this.redeemedCodes = this.redeemedCodes || new Set();
      this.redeemedCodes.add(couponCode);
      if (!cert || typeof cert.id !== 'string' || !cert.id.trim()) {
        this.setData({ saving: false });
        wx.showModal({ title: '未获取到核销凭证', content: '请联系管理员核实激活码核销结果。', showCancel: false });
        return;
      }
      const data = withMeta({ type: this.shop.type || this.type, couponCode, metadata: { certId: cert.id } });
      data.metadata.certId = cert.id;
      let res;
      try { res = await svc.create(data); } catch (e) {
        this.setData({ saving: false });
        const timedOut = e && e.message === 'timeout';
        wx.showModal({
          title: timedOut ? '建店结果待确认' : '建店失败',
          content: timedOut ? '建店请求超时，请先到门店列表核实创建结果。' : '激活码已核销，门店未创建成功，请联系管理员处理',
          showCancel: false,
        });
        return;
      }
      toast('操作成功', 'success');
      setTimeout(() => this.afterCreate(), 600);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
  /** 新建成功（同原版）：from=index 换成门店列表，否则返回列表；越过中间的选择类型页 */
  afterCreate() {
    const pages = getCurrentPages();
    let delta = 1;
    while (delta < pages.length - 1 && /compon\/type-list/.test(pages[pages.length - 1 - delta].route)) delta += 1;
    if (this.from !== 'index') { wx.navigateBack({ delta }); return; }
    const url = `${R.list}?from=index`;
    if (delta === 1) { wx.redirectTo({ url }); return; }
    wx.navigateBack({ delta: delta - 1, success: () => wx.redirectTo({ url }) });
  },
  onCancel() { wx.navigateBack(); },
});
