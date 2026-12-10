/**
 * 点位 / 商业体表单（合并原 src/subpages/poi/poi-edit 与 pob-from；cert-from 按 A7 不做）kind=poi|pob&id=&type=
 * 重构：地址写 location.address（原写进 name）；关联门店只存 shopId，走统一门店选择页；
 *      校验滚到首个错误项并标红；新建成功进详情、编辑返回并通知详情刷新；owner / createdTime 只在新建时写
 */
const svc = require('../../services/poi');
const shopSvc = require('../../services/shop');
const { openPage, onInit, emitBack } = require('../../utils/nav');
const { toast } = require('../../utils/util');
const { getStaffInfo } = require('../../utils/seller');
const { isAdmin, replaceTags } = require('./lib');

const YES_NO = [{ label: '是', value: true }, { label: '否', value: false }];

Page({
  data: {
    denied: false,
    kind: 'poi',
    label: '点位',
    id: '',
    state: 'loading',
    title: '',
    tabIndex: 0,
    form: { location: {} },
    siteImgs: [],
    tags: [],
    shopName: '',
    types: [],
    typeIndex: -1,
    catalogs: [],
    catalogIndex: 0,
    channels: svc.POI_CHANNEL,
    channelIndex: -1,
    stages: svc.POI_STAGE,
    stageIndex: -1,
    yesNo: YES_NO,
    reportIndex: -1,
    error: '',
    saving: false,
  },

  async onLoad(q) {
    const kind = q.kind === 'pob' ? 'pob' : 'poi';
    const label = svc.KIND[kind].label;
    this.kind = kind;
    this.id = q.id || '';
    this.presetType = q.type || '';
    const title = q.title ? decodeURIComponent(q.title) : `${this.id ? '编辑' : '创建'}${label}`;
    this.setData({ kind, label, id: this.id, title });
    onInit(this, () => {}); // 选择类型页交来的类型详情：内置类型字段固定，暂无需使用
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    try {
      const [types, cats, detail] = await Promise.all([
        svc.types(this.kind),
        svc.listCatalogs(this.kind, { silent: true }).catch(() => ({ data: [] })),
        this.id ? svc.get(this.kind, this.id, { silent: true }) : Promise.resolve({ data: null }),
      ]);
      const realTypes = types.filter((t) => t.type);
      const catalogs = [svc.DEFAULT_CATALOG].concat(cats.data || []);
      const form = detail.data ? { ...detail.data, location: { ...(detail.data.location || {}) } } : { type: this.presetType, location: {}, catalogs: [svc.DEFAULT_CATALOG] };
      const code = svc.KIND[this.kind].tagCode;
      const tags = (form.tags || []).filter((t) => t.metadata && t.metadata.code === code);
      const cat = (form.catalogs || [])[0];
      const siteImgs = this.kind === 'pob'
        ? svc.normalizePob(form)._siteImg
        : [].concat(form.siteImg || []).filter(Boolean);
      const idxOf = (arr, v, k = 'value') => arr.findIndex((x) => String(x[k]) === String(v));
      this.setData({
        form, tags, siteImgs, catalogs,
        types: realTypes,
        typeIndex: idxOf(realTypes, form.type, 'type'),
        catalogIndex: Math.max(0, cat ? catalogs.findIndex((c) => c.id === cat.id || c.id === cat.eid) : 0),
        channelIndex: idxOf(svc.POI_CHANNEL, form.channel),
        stageIndex: idxOf(svc.POI_STAGE, form.stage),
        reportIndex: form.reportIssued === undefined || form.reportIssued === null || form.reportIssued === '' ? -1 : (form.reportIssued === true || form.reportIssued === 'true' ? 0 : 1),
        state: 'ready',
      });
      if (this.kind === 'poi' && form.shopId) {
        shopSvc.get(form.shopId, '', { silent: true }).then((r) => this.setData({ shopName: r.data.name })).catch(() => this.setData({ shopName: '门店已不存在' }));
      }
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  onTab(e) { this.setData({ tabIndex: e.detail.index }); },
  onInput(e) {
    const { k } = e.currentTarget.dataset;
    this.setData({ [`form.${k}`]: e.detail.value, error: this.data.error === k ? '' : this.data.error });
  },
  onLocation(e) {
    this.setData({ 'form.location': e.detail.value, error: ['address', 'longitude', 'latitude'].includes(this.data.error) ? '' : this.data.error });
  },
  onImgs(e) { this.setData({ siteImgs: e.detail.value, error: this.data.error === 'siteImg' ? '' : this.data.error }); },
  onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); },
  onCatalog(e) { this.setData({ catalogIndex: Number(e.detail.value) }); },
  onChannel(e) { this.setData({ channelIndex: Number(e.detail.value) }); },
  onStage(e) { this.setData({ stageIndex: Number(e.detail.value) }); },
  onReport(e) { this.setData({ reportIndex: Number(e.detail.value) }); },

  async onTags() {
    const cfg = svc.KIND[this.kind];
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent(`选择${cfg.label}标签`)}`, {
      selected: this.data.tags, searchParams: { categoryCode: cfg.tagCode, type: cfg.tagCode },
    }).catch(() => null);
    if (res) this.setData({ tags: res.list || [] });
  },
  async onShop() {
    const cur = this.data.form.shopId ? [{ id: this.data.form.shopId, name: this.data.shopName }] : [];
    const list = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: cur }).catch(() => null);
    if (!list) return;
    const s = list[0];
    this.setData({ 'form.shopId': s ? s.id : '', shopName: s ? s.name : '', error: this.data.error === 'shopId' ? '' : this.data.error });
  },

  /** 按原顺序校验；返回 [字段, 提示] 或 null */
  validate() {
    const { form, siteImgs, kind, label } = this.data;
    const loc = form.location || {};
    if (!form.name) return ['name', `请输入${label}名称`];
    if (!loc.address) return ['address', '请查询地址信息'];
    if (!loc.longitude) return ['longitude', '请输入经度'];
    if (!loc.latitude) return ['latitude', '请输入纬度'];
    if (!siteImgs.length) return ['siteImg', kind === 'poi' ? '请上传现场图片' : '请上传商业体图片'];
    if (kind === 'poi' && !form.shopId) return ['shopId', '请选择关联门店'];
    return null;
  },

  async onSubmit() {
    if (this.data.saving) return;
    const err = this.validate();
    if (err) {
      const [field, msg] = err;
      const tabIndex = field === 'shopId' ? 1 : 0;
      this.setData({ error: field, tabIndex });
      toast(msg);
      const anchor = ['address', 'longitude', 'latitude'].includes(field) ? 'loc' : field;
      wx.nextTick(() => wx.pageScrollTo({ selector: `#f-${anchor}`, offsetTop: -120, duration: 200 }));
      return;
    }
    this.setData({ saving: true });
    const { form, siteImgs, tags, types, typeIndex, catalogs, catalogIndex, kind } = this.data;
    const cat = catalogs[catalogIndex];
    let data = {
      ...form,
      type: types[typeIndex] ? types[typeIndex].type : (form.type || (kind === 'poi' ? 'POI_MAIN' : 'POB_MAIN')),
      catalogs: !cat || cat.id === 'default' ? [svc.DEFAULT_CATALOG] : [{ ...cat, eid: cat.id }],
    };
    data = replaceTags(data, tags, svc.KIND[kind].tagCode);
    if (kind === 'poi') {
      const { channelIndex, stageIndex, reportIndex } = this.data;
      data.siteImg = siteImgs.slice(0, 1);
      if (channelIndex >= 0) data.channel = svc.POI_CHANNEL[channelIndex].value;
      if (stageIndex >= 0) data.stage = svc.POI_STAGE[stageIndex].value;
      if (reportIndex >= 0) data.reportIssued = YES_NO[reportIndex].value;
      delete data.shop; // 原整门店 JSON 停写，只写 shopId
    } else {
      const metadata = { ...(data.metadata || {}), siteImg: JSON.stringify(siteImgs) };
      if (!this.id) {
        const staff = await getStaffInfo().catch(() => null);
        metadata.owner = JSON.stringify(staff || {});
        metadata.createdTime = Date.now();
        data.customTags = [];
      }
      data.metadata = metadata;
      delete data._siteImg; delete data._owner;
    }
    try {
      if (this.id) {
        await svc.put(kind, { ...data, id: this.id });
        toast('操作成功', 'success');
        setTimeout(() => emitBack(this, true, 'saved'), 600);
      } else {
        const res = await svc.create(kind, data);
        const newId = (res.data && res.data.id) || '';
        toast('操作成功', 'success');
        setTimeout(() => this.toDetail(newId), 600);
      }
    } catch (e) {
      this.setData({ saving: false });
    }
  },

  /** 新建成功：越过选择类型页回到入口页，再打开新详情 */
  toDetail(newId) {
    const pages = getCurrentPages();
    let delta = 1;
    while (delta < pages.length - 1 && /compon\/type-list/.test(pages[pages.length - 1 - delta].route)) delta += 1;
    const url = `/subpages/poi/detail?kind=${this.kind}&id=${newId}`;
    if (!newId) { wx.navigateBack({ delta }); return; }
    if (delta === 1) { wx.redirectTo({ url }); return; }
    wx.navigateBack({ delta: delta - 1, success: () => wx.redirectTo({ url }) });
  },
  onCancel() { wx.navigateBack(); },
});
