/**
 * 创建设备（原 subpages/equipment/equipment-edit，仅新建分支）：设备 Tab（名称、类型、门店、封面、责任人、其他配置）· 设置 Tab（分组、标签）
 * 类型由公共选类型页经 init 交来（原 setBackInfo("typeDetail")）；巡检模板取类型的 metadata.inspectionTemplate
 * 版式复刻原版：品牌色头；卡内标题通栏分隔线；必填星号在标签后；封面在行右侧；「责任人 ›」标题行选择
 * 重构：缺项标红并滚动到位；保存失败统一提示（不弹后端原话）
 */
const equip = require('../../../services/equip');
const { openPage, onInit } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { login, getSellerIdSync } = require('../../../utils/login');
const { pickStaff, json, markTags, FIXED_DEVICE_TYPES } = require('../utils');

const TAG_PICKER = '/compon/tag-picker/index?mode=flat&categoryCode=EQUIPMENT_TAG&title=%E9%80%89%E6%8B%A9%E8%AE%BE%E5%A4%87%E6%A0%87%E7%AD%BE';

Page({
  data: {
    tab: 0, fixedShop: false,
    form: { name: '', type: null, shop: null, cover: [], executor: null, controls: [], catalog: null, tags: [] },
    tagText: '', errKey: '', saving: false,
  },

  onLoad(q) {
    this.from = q.from || '';
    this.typeId = q.type || '';
    this.shopId = q.shopId || '';
    this.setData({ fixedShop: !!this.shopId });
    let got = false;
    onInit(this, (it) => { got = true; if (it && it.id) this.applyType(it); });
    // 直接打开（无 init）时按 id 补取类型
    setTimeout(() => { if (!got && this.typeId) this.loadType(this.typeId); }, 0);
  },

  async loadType(id) {
    const fixed = FIXED_DEVICE_TYPES.find((t) => t.id === id);
    if (fixed) { this.applyType(fixed); return; }
    try { const { data } = await equip.contents.get(id, { silent: true }); if (data) this.applyType(data); } catch (e) { /* 留空待选 */ }
  },
  /** 类型 → 其他配置控件与巡检模板 */
  applyType(t) {
    const body = json(t.body, {});
    const controls = (body.control_list || []).map((c) => ({ ...c, value: c.value || '' }));
    this.inspectionTemplate = json(t.metadata && t.metadata.inspectionTemplate, {});
    this.typeRaw = { id: t.id, title: t.title || t.name, type: t.type };
    this.setData({ 'form.type': { id: t.id, title: t.title || t.name }, 'form.controls': controls });
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onName(e) { this.setData({ 'form.name': e.detail.value, errKey: this.data.errKey === 'name' ? '' : this.data.errKey }); },
  async onType() {
    const cur = this.data.form.type;
    const r = await openPage(`/subpages/equipment/pick-list/index?kind=deviceType&selected=${(cur && cur.id) || ''}`).catch(() => null);
    if (r && r.id) this.applyType(r.raw || { id: r.id, title: r.name });
  },
  async onShop() {
    const cur = this.data.form.shop;
    const r = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: cur ? [cur] : [] }).catch(() => null);
    const s = Array.isArray(r) ? r[0] : r;
    if (s && s.id) this.setData({ 'form.shop': { id: s.id, name: s.name }, errKey: this.data.errKey === 'shop' ? '' : this.data.errKey });
  },
  onCover(e) { this.setData({ 'form.cover': e.detail.value, errKey: this.data.errKey === 'cover' ? '' : this.data.errKey }); },
  async onExecutor() {
    try {
      const s = await pickStaff(this.data.form.executor && this.data.form.executor.nickName);
      if (s) this.setData({ 'form.executor': s });
    } catch (e) { if (!/cancel/.test((e && e.errMsg) || '')) toast('请在企业微信中选择'); }
  },
  onCtrl(e) { this.setData({ [`form.controls[${e.currentTarget.dataset.i}].value`]: e.detail.value }); },
  onCtrlImg(e) { this.setData({ [`form.controls[${e.currentTarget.dataset.i}].value`]: e.detail.value[0] || '' }); },
  async onGroup() {
    const cur = this.data.form.catalog;
    const r = await openPage(`/subpages/equipment/pick-list/index?kind=deviceGroup&selected=${(cur && cur.id) || ''}`).catch(() => null);
    if (r) this.setData({ 'form.catalog': r.clear ? null : { id: r.id, name: r.name } });
  },
  async onTags() {
    const r = await openPage(TAG_PICKER, { selected: this.data.form.tags, searchParams: { categoryCode: 'EQUIPMENT_TAG' } }).catch(() => null);
    if (!r) return;
    const tags = r.list || [];
    this.setData({ 'form.tags': tags, tagText: tags.map((t) => t.name).join('-') });
  },

  /** 校验：标红并滚到第一处 */
  fail(key, msg) {
    toast(msg);
    this.setData({ tab: 0, errKey: key }, () => wx.pageScrollTo({ selector: `#f-${key}`, duration: 200, offsetTop: -80 }));
    return false;
  },
  validate() {
    const f = this.data.form;
    if (!f.name.trim()) return this.fail('name', '请输入设备名称');
    if (!f.type) return this.fail('type', '请选择设备类型');
    if (!this.shopId && !f.shop) return this.fail('shop', '请选择所属门店');
    if (!f.cover.length) return this.fail('cover', '请上传设备图片');
    return true;
  },
  async onSave() {
    if (this.data.saving || !this.validate()) return;
    this.setData({ saving: true });
    const f = this.data.form;
    try {
      const { data: shop } = await equip.getShop(this.shopId || f.shop.id);
      const s = await login();
      const user = (s && s.user) || {};
      const body = {
        catalogs: [{ id: (f.catalog && f.catalog.id) || 'default', name: (f.catalog && f.catalog.name) || '未分类' }],
        creator: { id: user.id, type: 'VINCI_UC_USER', name: user.realName, metadata: {} },
        metadata: {
          equipmentTemplate: JSON.stringify({}),
          inspectionTemplate: JSON.stringify(this.inspectionTemplate || {}),
          control_list: JSON.stringify(f.controls || []),
          inspectionList: JSON.stringify([]),
          executor: JSON.stringify(f.executor || null),
          cover: f.cover[0],
          type: JSON.stringify(this.typeRaw || {}),
          shopInfoTemplate: JSON.stringify(shop || {}),
        },
        name: f.name.trim(),
        sellerId: getSellerIdSync(),
        shopId: shop && shop.id,
        status: shop && shop.status,
        type: (f.type && f.type.id) || this.typeId,
        tags: markTags(f.tags), // 同原版带 metadata.code=EQUIPMENT_TAG
      };
      await equip.devices.create(body, { silent: true });
      toast('操作成功');
      setTimeout(() => {
        if (this.from === 'index') wx.redirectTo({ url: '/subpages/equipment/equipment-list/index?from=index' });
        else wx.navigateBack();
      }, 800);
    } catch (e) {
      toast('保存失败，请稍后重试');
      this.setData({ saving: false });
    }
  },
  onCancel() {
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.reLaunch({ url: '/pages/page-tabBar/index' });
  },
});
