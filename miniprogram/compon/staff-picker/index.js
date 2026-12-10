/**
 * 选择员工（合并原 compon/staff-select 与 compon/staff-selectTwo → src/compon/staff-select-list）
 * variant=exec：任务执行人员 / 门店；variant=dispatch：门店派发任务的执行配置
 * 打开方：openPage('/compon/staff-picker/index?variant=exec', {value, range, task}) → picked(formData)
 */
const { onInit, emitBack, openPage } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');
const { isQy } = require('../../utils/env');
const { qy } = require('../../utils/wx');
const { getSellerInfo, getStaffInfo } = require('../../utils/seller');
const svc = require('../../services/common');
const { pickedItems } = require('../_lib/util');

const MODES = [
  { label: '人员执行方式', targetType: 'STAFF' },
  { label: '门店执行方式', targetType: 'SHOP' },
];
const TASK_MODES = [{ value: 'DISTRIBUTE', label: '是' }, { value: 'APPLICATION', label: '否' }];
const PRICINGS = [
  { value: 'EXPERIENCE', label: '体验价' }, { value: 'DISCOUNTED', label: '优惠价' },
  { value: 'GROUPPURCHASE', label: '团购价' }, { value: 'REGULAR', label: '常规价' },
];
const EMPTY = { staffList: [], groupTagList: [], departments: [], execStaffs: [], sellerDefinedTagList: [], shops: [] };
const DEFAULT_AVATAR = 'https://fbbc.cdn.bcebos.com/20240407/93c59d2c92b5449e9d138c9c0d259ecd.png';
const ALL_RANGE = ['all', 'departments', 'definedTag', 'groupTag', 'shop'];
/** WXML 不能调用 indexOf：range 转成 {key: true} 供模板判断 */
const toHas = (range) => range.reduce((m, k) => ({ ...m, [k]: true }), {});

Page({
  data: {
    variant: 'exec',
    qy: true,
    modeIdx: 0,
    modes: MODES,
    taskModes: TASK_MODES,
    pricings: PRICINGS,
    range: ALL_RANGE,
    has: toHas(ALL_RANGE),
    form: { ...EMPTY },
    // 展示用派生字段
    staffShow: [],
    shopShow: [],
    shopName: '',
    taskModeIdx: -1,
    pricingIdx: -1,
    userCount: null,
    counting: false,
    drawer: '', // '' | 'staffs' | 'shops'
    drawerList: [],
    saving: false,
    defaultAvatar: DEFAULT_AVATAR,
  },

  onLoad(q) {
    const variant = q.variant === 'dispatch' ? 'dispatch' : 'exec';
    this.task = {};
    const patch = { variant, qy: isQy() };
    if (variant === 'dispatch' && q.shopId) {
      const shop = { id: q.shopId, name: decodeURIComponent(q.shopName || '') };
      patch.form = { ...EMPTY, shops: [shop], metadata: { shopListItem: JSON.stringify(shop) } };
    }
    this.setData(patch, () => this.refresh());
    onInit(this, (init = {}) => {
      const value = init.value || {};
      this.task = init.task || {};
      const range = (init.range && init.range.length) ? init.range : ALL_RANGE;
      const form = { ...this.data.form, ...value };
      // 原页面始终从「人员执行方式」开始；这里按传入值回显
      const modeIdx = variant === 'exec' && value.targetType === 'SHOP' && range.includes('shop') ? 1 : 0;
      this.setData({ form, range, has: toHas(range), modeIdx }, () => this.refresh());
    });
  },

  /** 表单变化后：刷新派生展示字段 + 统计人数 */
  refresh() {
    const { form } = this.data;
    const shop = (form.shops || [])[0];
    this.setData({
      staffShow: (form.staffList || []).slice(0, 5),
      shopShow: (form.shops || []).slice(0, 5).map((s) => ({ ...s, cover: coverOf(s) })),
      shopName: (shop && shop.name) || '',
      taskModeIdx: TASK_MODES.findIndex((i) => i.value === form.task_mode),
      pricingIdx: PRICINGS.findIndex((i) => i.value === form.pricingType),
    });
    clearTimeout(this.statTimer);
    this.statTimer = setTimeout(() => { this.statPromise = this.countUsers(); }, 300);
  },

  setForm(patch) {
    this.setData({ form: { ...this.data.form, ...patch } }, () => this.refresh());
  },

  /** 执行人数统计（原 task_v2.userStat；owner / 名称 / 时间用当前员工与调用方任务的实际值） */
  async countUsers() {
    const { form, variant } = this.data;
    if (variant === 'dispatch' && form.task_mode !== 'DISTRIBUTE') { this.setData({ userCount: null }); return null; }
    const seq = (this.statSeq || 0) + 1;
    this.statSeq = seq;
    this.setData({ counting: true });
    try {
      const [seller, staff] = await Promise.all([getSellerInfo(), getStaffInfo()]);
      const shopIds = (form.shops || []).map((i) => i.id);
      const wxTagIds = [...(form.groupTagList || []), ...(form.sellerDefinedTagList || [])].map((i) => i.id);
      const shopQo = { ids: shopIds, wxTagIds, execQuery: !!(shopIds.length || wxTagIds.length) };
      if (variant === 'exec') shopQo.execStaffs = form.execStaffs;
      const owner = staff ? { id: staff.nickName, nickName: staff.nickName } : undefined;
      const now = Date.now();
      const res = await svc.userStat({
        ...form,
        name: this.task.name || '执行人员统计',
        startTime: this.task.startTime || now,
        endTime: this.task.endTime || now,
        owner,
        seller: seller ? { id: seller.id, name: seller.name } : undefined,
        metadata: { ...(form.metadata || {}), shopQo: JSON.stringify(shopQo) },
      });
      if (seq !== this.statSeq) return null;
      const n = Number(res && res.data) || 0;
      this.setData({ userCount: n, counting: false });
      return n;
    } catch (e) {
      if (seq === this.statSeq) this.setData({ userCount: null, counting: false });
      return null;
    }
  },

  /** 任务执行方式：切换且已有选择时先提示 */
  onMode() {
    const items = MODES.filter((m, i) => i === 0 || this.data.range.includes('shop'));
    wx.showActionSheet({
      itemList: items.map((m, i) => (i === this.data.modeIdx ? `${m.label} ✓` : m.label)),
      success: async ({ tapIndex }) => {
        if (tapIndex === this.data.modeIdx) return;
        if (hasPicked(this.data.form) && !(await confirm('切换后将清空已选'))) return;
        this.setData({ modeIdx: tapIndex });
        this.setForm({ ...EMPTY });
      },
    });
  },

  /** 通讯录（仅企业微信） */
  async onContact() {
    if (!this.data.qy) { toast('仅企业微信可用'); return; }
    const { form, variant } = this.data;
    let result;
    try {
      await qy.checkSession().catch(() => qy.login());
      const res = await qy.selectEnterpriseContact({
        fromDepartmentId: 0,
        mode: 'multi',
        type: ['user', 'department'],
        selectedUserIds: (form.execStaffs || []).map((i) => i.id).filter(Boolean),
        selectedDepartmentIds: (form.departments || []).map((i) => i.eid),
      });
      result = res.result || res;
    } catch (e) { return; }
    wx.showLoading({ title: '加载中', mask: true });
    try {
      const users = result.userList || [];
      const depts = result.departmentList || [];
      const list = [];
      const push = (rows) => (rows || []).forEach((s) => { if (!list.find((u) => u.nickName === s.nickName)) list.push(s); });
      if (users.length) push((await svc.staffsByWxUserIds(users.map((u) => u.id).join(','))).data);
      const byDept = await Promise.all(depts.map((d) => svc.staffsByDepartment(d.id)));
      byDept.forEach((r) => push(r.data));
      const patch = {
        staffList: list, execStaffs: users, departments: depts.map((d) => ({ eid: d.id })),
        sellerDefinedTagList: [], groupTagList: [],
      };
      if (variant === 'exec') patch.shops = [];
      this.setForm(patch);
    } catch (e) { /* 请求层已提示 */ } finally { wx.hideLoading(); }
  },

  onDefinedTag() { this.pickTag('SELLER_DEFINED', 'sellerDefinedTagList', '选择战区标签'); },
  onGroupTag() { this.pickTag('GROUP_TAG', 'groupTagList', '选择分组标签'); },
  async pickTag(categoryCode, key, title) {
    const picked = await openPage(`/compon/tag-picker/index?mode=tree&categoryCode=${categoryCode}&title=${encodeURIComponent(title)}`,
      { selected: this.data.form[key] || [] }).catch(() => null);
    if (!picked) return;
    const list = picked.list || [];
    if (this.data.variant === 'exec') {
      // 原行为：战区 / 分组 / 通讯录互斥
      this.setForm({ ...EMPTY, [key]: list });
    } else {
      this.setForm({ [key]: list });
    }
  },

  async onAll() {
    wx.showLoading({ title: '加载中', mask: true });
    try {
      const { data } = await svc.allStaffs();
      const patch = { execStaffs: data, staffList: data };
      if (this.data.variant === 'exec') Object.assign(patch, { sellerDefinedTagList: [], groupTagList: [], departments: [] });
      this.setForm(patch);
    } catch (e) { /* 请求层已提示 */ } finally { wx.hideLoading(); }
  },

  /** 门店执行配置：多选门店（门店节点 picker） */
  async onShops() {
    const picked = await openPage('/subpages/shop/picker?kind=shop&mode=multi&filter=area', { selected: this.data.form.shops || [] }).catch(() => null);
    if (!picked) return;
    this.setForm({ ...EMPTY, shops: pickedItems(picked) });
  },

  /** 派发版：单选门店（原 search-city + 全局变量回填） */
  async onShop() {
    const picked = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: this.data.form.shops || [] }).catch(() => null);
    const shop = pickedItems(picked)[0];
    if (!shop) return;
    this.setForm({ shops: [shop], metadata: { ...(this.data.form.metadata || {}), shopListItem: JSON.stringify(shop) } });
  },

  // 派发版字段：原 Picker 绑错 priority，这里绑 task_mode / pricingType
  onTaskMode(e) { this.setForm({ task_mode: TASK_MODES[Number(e.detail.value)].value }); },
  onPricing(e) { this.setForm({ pricingType: PRICINGS[Number(e.detail.value)].value }); },
  onInput(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({ [`form.${key}`]: e.detail.value });
  },

  /** 删除员工 / 门店（点头像或抽屉里的减号） */
  async onDelStaff(e) {
    const item = this.findBy('staffList', e.currentTarget.dataset.id);
    if (!item || !(await confirm(`确定要删除员工${item.name || item.nickName}吗？`, ''))) return;
    const rest = this.data.form.staffList.filter((i) => i.id !== item.id);
    this.setForm({ staffList: rest, execStaffs: rest });
    if (this.data.drawer) this.setData({ drawerList: rest });
  },
  async onDelShop(e) {
    const item = this.findBy('shops', e.currentTarget.dataset.id);
    if (!item || !(await confirm(`确定要删除门店${item.name}吗？`, ''))) return;
    const rest = this.data.form.shops.filter((i) => i.id !== item.id);
    this.setForm({ shops: rest });
    if (this.data.drawer) this.setData({ drawerList: rest.map((s) => ({ ...s, cover: coverOf(s) })) });
  },
  findBy(key, id) { return (this.data.form[key] || []).find((i) => String(i.id) === String(id)); },

  onMore(e) {
    const kind = e.currentTarget.dataset.kind;
    const list = kind === 'shops' ? this.data.form.shops.map((s) => ({ ...s, cover: coverOf(s) })) : this.data.form.staffList;
    this.setData({ drawer: kind, drawerList: list });
  },
  onDrawerDel(e) { return this.data.drawer === 'shops' ? this.onDelShop(e) : this.onDelStaff(e); },
  onCloseDrawer() { this.setData({ drawer: '', drawerList: [] }); },
  noop() {},

  onCancel() { wx.navigateBack(); },

  async onSave() {
    if (this.data.saving) return;
    const form = { ...this.data.form };
    if (this.data.variant === 'dispatch') {
      if (!(form.shops || []).length) { toast('请选择门店'); return; }
      if (!form.task_mode) { toast('请选择是否企业内派发'); return; }
      if (form.task_mode === 'APPLICATION') {
        if (!String(form.storeSize || '').trim()) { toast('请选择门店大小'); return; }
        if (!form.pricingType) { toast('请选择价格方式'); return; }
        const price = parseFloat(form.priceSd);
        if (Number.isNaN(price) || price <= 0) { toast('请输入有效价格'); return; }
        form.priceSd = price.toFixed(2);
      }
      if (form.task_mode === 'DISTRIBUTE') {
        this.setData({ saving: true });
        clearTimeout(this.statTimer);
        const n = await this.countUsers();
        this.setData({ saving: false });
        if (!n) { toast('员工查询失败请重新尝试'); return; }
      }
      form.targetType = 'STAFF';
    } else {
      form.targetType = MODES[this.data.modeIdx].targetType;
    }
    if ((form.staffList || []).length) form.execStaffs = form.staffList;
    emitBack(this, form);
  },
});

function coverOf(shop) {
  const m = (shop.media || []).find((i) => i.layout === 'COVER');
  return (m && m.url) || '';
}

function hasPicked(f) {
  return ['staffList', 'groupTagList', 'departments', 'execStaffs', 'sellerDefinedTagList', 'shops'].some((k) => (f[k] || []).length);
}
