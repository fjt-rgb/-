/**
 * 达人任务表单（原 src/subpages/task/task-form + basic-information / setting 子组件）：基本信息 / 设置
 * 金额前端用元，提交 ×100；C7：预付余额不足提示联系管理员
 */
const svc = require('../../../services/task');
const openCreated = require('../utils/open-created');
const types = require('../utils/types');
const codec = require('../utils/codec');
const pools = require('../utils/pools');
const C = require('../utils/consts');
const { openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffInfo, getSellerInfo } = require('../../../utils/seller');

const NOTICE = '用户任务发布声明和须知：1、用户在使用飞冰科技任务发布（简称“工具”）时发表上传的文字、图片、视频、软件以及表演等信息，用户的发表、上传行为是对工具的授权，为非独占性、永久性的授权，该授权可转授权。工具可将前述信息在飞冰科技的所有产品上使用，也可以由飞冰科技授权给合作方使用。';
const PREPAID = C.SETTLEMENTS[0].id;

Page({
  data: {
    navTitle: '创建任务', navH: 0,
    // 多行占位（原写 &#10; 在小程序里会原样显示）
    descPh: '商家名称:xxx商家\n时间:4.25~5.6\n拍摄要求:真人出镜+口播，视频30S以上。\n发布要求:三个月内不允许删除作品',
    current: 0,
    tabs: ['基本信息', '设置'],
    isEdit: false,
    typeName: '',
    isLive: false,
    hasShop: false,
    form: {
      name: '', description: '', endTime: 0, startTime: 0, remind: 0, repeat: 0,
      reverse: '0', streaming: '0', share: '0', ip: {}, qr: [], cover: [],
      registration: [], shopAddress: [],
      taskMoney: '', needPeople: '', balance: '',
    },
    regText: '',
    ipText: '',
    regionCols: [[], [], []],
    regionIdx: [0, 0, 0],
    needOptions: C.NEED_OPTIONS,
    streamingOptions: C.STREAMING_OPTIONS,
    shareOptions: C.SHARE_OPTIONS,
    shareShow: false,
    shareTmp: '0',
    otherOpen: false,
    settlements: C.SETTLEMENTS,
    total: '0.00',
    agree: false,
    detailOpen: false,
    prepaidId: PREPAID,
    saving: false,
  },

  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  onLoad(q) {
    this.editId = q.id || '';
    this.setData({ isEdit: !!this.editId, loadState: this.editId ? 'loading' : 'ready' });
    this.type = q.type ? decodeURIComponent(q.type) : '';
    this.from = q.from || '';
    this.task = null;
    this.media = codec.initMedia();
    this.requirements = { fans: 0, offer: '0', interval: '0', grade_option: [], fans_options: [], balance: '', commission_model: '0', fans_info: {} };
    this.applyType(this.type);
    this.loadRegions();
    if (this.editId) this.load();
    else this.setData({ 'form.registration': pools.defaults(this.type), 'form.qr': [], 'form.cover': [codec.DEFAULT_COVER] }, () => this.syncTexts());
  },
  applyType(type) {
    const name = types.taskTypeName(type) || '任务';
    this.setData({ typeName: name, isLive: type === 'TASK_TYPE_DY_DIRECT_SEEDING', hasShop: pools.hasShopAddress(type) });
    this.setData({ navTitle: `${this.data.isEdit || this.task ? '编辑' : '创建'}${name}` });
  },

  async load() {
    if (!this.editId || this.loadingTask) return;
    this.loadingTask = true;
    this.setData({ loadState: 'loading' });
    try {
      const { data: task } = await svc.tasks.get(this.editId, { silent: true });
      if (!task || task.id !== this.editId) {
        this.setData({ loadState: 'error' });
        return;
      }
      this.applyTask(task);
      this.setData({ loadState: 'ready' });
    } catch (error) {
      this.setData({ loadState: 'error' });
    } finally {
      this.loadingTask = false;
    }
  },
  applyTask(t) {
    this.task = t;
    this.type = t.type || this.type;
    this.media = t.media && t.media.length ? t.media : codec.initMedia();
    const d = codec.decode(t);
    const md = t.metadata || {};
    this.requirements = { ...d.requirements };
    const fans = d.requirements.fans_info || {};
    const ip = d.ipAddress || {};
    this.setData({
      isEdit: true,
      form: {
        name: t.name || '', description: codec.mediaDoc(this.media), endTime: t.endTime || 0, startTime: t.startTime || 0,
        remind: Math.max(0, md.remind ? C.REMIND.indexOf(md.remind) : C.REMIND_MIN.indexOf(Number(t.notifyTime))), repeat: t.fixRateType || 0,
        reverse: md.reverse_selection || '0', streaming: md.streaming_type || '0', share: md.setting_share || '0',
        ip: ip && ip.province ? ip : {},
        qr: codec.mediaQr(this.media) ? [codec.mediaQr(this.media)] : [],
        cover: codec.mediaCover(this.media) ? [codec.mediaCover(this.media)] : [],
        registration: d.registrationForm || [], shopAddress: d.shopAddress || [],
        taskMoney: fans.task_money === '' ? '' : String(fans.task_money), needPeople: fans.need_people ? String(fans.need_people) : '',
        balance: d.requirements.balance || '',
      },
    }, () => { this.applyType(this.type); this.syncTexts(); this.calc(); this.syncRegionIdx(); });
    this.setData({ agree: md.agree === 'true' });
  },

  syncTexts() {
    const { form } = this.data;
    this.setData({
      regText: form.registration.map((i) => i.title).join('/'),
      ipText: form.ip.province ? `${form.ip.province.name || ''}-${(form.ip.city || {}).name || ''}-${(form.ip.area || {}).name || ''}` : '',
    });
  },

  /** 切页签前校验名称与截止时间 */
  onTab(e) {
    const i = e.detail.index;
    const { form } = this.data;
    if (!form.name.trim()) { toast('请填写任务名称'); return; }
    if (!form.endTime) { toast('请选择任务截止时间'); return; }
    this.setData({ current: i });
  },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onRadio(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.currentTarget.dataset.v }); },
  onTime(e) { const { endTime, startTime, remind, repeat } = e.detail; this.setData({ 'form.endTime': endTime || 0, 'form.startTime': startTime || 0, 'form.remind': remind || 0, 'form.repeat': repeat || 0 }); },
  onReverseTip() { toast('暂不支持修改'); },
  toggleOther() { this.setData({ otherOpen: !this.data.otherOpen }); },
  onQr(e) { this.setData({ 'form.qr': e.detail.value }); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value }); },
  /* 达人 IP 要求：原 RegionsPicker（pc categories 省市区树，存 {province, city, area} 节点对象，以 code 回显） */
  async loadRegions() {
    const r = await svc.regions().catch(() => null);
    this.tree = (r && r.data) || [];
    this.syncRegionIdx();
  },
  syncRegionIdx() {
    const tree = this.tree || [];
    const ip = this.data.form.ip || {};
    const i0 = Math.max(0, tree.findIndex((n) => ip.province && n.code === ip.province.code));
    const cities = (tree[i0] && tree[i0].childs) || [];
    const i1 = Math.max(0, cities.findIndex((n) => ip.city && n.code === ip.city.code));
    const areas = (cities[i1] && cities[i1].childs) || [];
    const i2 = Math.max(0, areas.findIndex((n) => ip.area && n.code === ip.area.code));
    this.setRegionIdx([i0, i1, i2]);
  },
  setRegionIdx(idx) {
    const tree = this.tree || [];
    const cities = (tree[idx[0]] && tree[idx[0]].childs) || [];
    const areas = (cities[idx[1]] && cities[idx[1]].childs) || [];
    const names = (l) => l.map((n) => n.name);
    this.setData({ regionIdx: idx, regionCols: [names(tree), names(cities), names(areas)] });
  },
  onRegionColumn(e) {
    const { column, value } = e.detail;
    const idx = this.data.regionIdx.slice();
    idx[column] = value;
    for (let c = column + 1; c < 3; c += 1) idx[c] = 0;
    this.setRegionIdx(idx);
  },
  onRegion(e) {
    const [a, b, c] = e.detail.value;
    const strip = (n) => { if (!n) return null; const o = { ...n }; delete o.childs; return o; };
    const p = (this.tree || [])[a];
    const city = p && p.childs && p.childs[b];
    const area = city && city.childs && city.childs[c];
    if (!p || !city || !area) return;
    this.setData({ 'form.ip': { ...this.data.form.ip, province: strip(p), city: strip(city), area: strip(area) } }, () => this.syncTexts());
  },

  openShare() { this.setData({ shareShow: true, shareTmp: this.data.form.share }); },
  onShareTmp(e) { this.setData({ shareTmp: e.currentTarget.dataset.v }); },
  closeShare() { this.setData({ shareShow: false }); }, // 取消：不写回，保持原值
  confirmShare() { this.setData({ shareShow: false, 'form.share': this.data.shareTmp }); },

  async onFields() {
    const r = await openPage('/subpages/task/form-field-setting/index?scene=talent', {
      selected: this.data.form.registration, pool: pools.pool(this.type),
    }, 'fieldsChange').catch(() => null);
    if (r) this.setData({ 'form.registration': r.list || [] }, () => this.syncTexts());
  },
  async onShops() {
    const r = await openPage('/subpages/task/shop-address/index', { list: this.data.form.shopAddress }, 'addressChange').catch(() => null);
    if (r) this.setData({ 'form.shopAddress': r.list || [] });
  },

  /* ---------- 设置 ---------- */
  onMoney(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }, () => this.calc()); },
  calc() {
    const { taskMoney, needPeople } = this.data.form;
    this.setData({ total: (codec.toCent(taskMoney) * Number(needPeople || 0) / 100).toFixed(2) });
  },
  onSettle(e) { this.setData({ 'form.balance': e.currentTarget.dataset.id }); },
  toggleAgree() { this.setData({ agree: !this.data.agree }); },
  showNotice() {
    wx.showModal({
      title: '发布须知', content: NOTICE, cancelText: '不同意', confirmText: '同意',
      success: (r) => this.setData({ agree: !!r.confirm }),
    });
  },
  toggleDetail() { this.setData({ detailOpen: !this.data.detailOpen }); },

  validate() {
    const { form, agree } = this.data;
    if (!form.name.trim()) return '请输入任务名称';
    if (!form.endTime || form.endTime < C.todayStart()) return '任务截止时间不能小于当前时间';
    if (form.endTime < (form.startTime || (this.task && this.task.startTime) || 0)) return '截止时间不能早于开始时间';
    if (!form.needPeople || !form.taskMoney) return '请补全空缺项';
    if (!/^\d+(\.\d{1,2})?$/.test(form.taskMoney)) return '任务金最多两位小数';
    if (!Number.isSafeInteger(Number(form.needPeople)) || Number(form.needPeople) < 1) return '需求人数须为正整数';
    if (!Number.isSafeInteger(codec.toCent(form.taskMoney) * Number(form.needPeople))) return '任务总额超出范围';
    if (!form.balance) return '请选择结算方式';
    if (form.balance === PREPAID && !agree) return '请勾选任务支付创建任务协议';
    return '';
  },

  async onSubmit() {
    if (this.editId && this.data.loadState !== 'ready') return;
    if (this.data.saving) return;
    if (this.retryOpen) return this.retryOpen();
    const msg = this.validate();
    if (msg) {
      toast(msg);
      if (this.data.current === 0 && this.data.form.name.trim() && this.data.form.endTime) this.setData({ current: 1 });
      return;
    }
    const form = { ...this.data.form };
    const totalCents = codec.toCent(form.taskMoney) * Number(form.needPeople);
    this.setData({ saving: true });
    try {
      // C7：预付结算余额不足 → 提示联系管理员（不做充值页）；数值比较
      if (form.balance === PREPAID) {
        const m = await svc.money();
        const balance = Number((m.data && m.data.balance) || 0);
        if (balance < totalCents) {
          this.setData({ saving: false });
          wx.showModal({ title: '提示', content: '预付余额不足，请联系企业管理员充值后再发布', showCancel: false });
          return;
        }
      }
      const requirements = {
        ...this.requirements,
        commission_model: '0',
        offer: '0',
        balance: form.balance,
        fans_info: {
          ...(this.requirements.fans_info || {}),
          task_money: codec.toCent(form.taskMoney),
          need_people: Number(form.needPeople),
          total_amount: totalCents,
        },
      };
      let media = codec.setMedia(this.media, 'doc', form.description);
      media = codec.setMedia(media, 'cover', form.cover[0] || codec.DEFAULT_COVER);
      media = codec.setMedia(media, 'qr', form.qr[0] || '');
      const base = this.task || {};
      const md = {
        ...(base.metadata || {}),
        reverse_selection: form.reverse,
        remind: C.REMIND[form.remind] || '',
        streaming_type: form.streaming,
        registration_form: JSON.stringify(form.registration),
        setting_share: form.share,
        ip_address: JSON.stringify(form.ip || {}),
        agree: this.data.agree ? 'true' : 'false',
        shop_address: JSON.stringify(form.shopAddress),
        requirements: JSON.stringify(requirements),
      };
      const body = codec.pick({
        ...base,
        name: form.name.trim(),
        type: this.type,
        startTime: form.startTime || base.startTime || new Date().setHours(0, 0, 0, 0),
        endTime: form.endTime,
        notifyTime: C.REMIND_MIN[form.remind] || 0,
        fixRateType: form.repeat,
        media,
        metadata: md,
      });
      if (this.editId) {
        await svc.tasks.update({ ...body, id: this.editId });
        toast('编辑成功', 'success');
      } else {
        const [seller, staff] = await Promise.all([getSellerInfo(), getStaffInfo()]);
        body.seller = { id: seller.id, name: seller.name, type: 'VINCI_UC_USER', metadata: {} };
        body.owner = staff;
        const res = await svc.tasks.create(body);
        return openCreated(this, svc.tasks, res && res.data && res.data.id, () => {
          toast('创建成功', 'success');
          setTimeout(() => types.backAfterSave(this.from, this.type), 600);
        });
      }
      setTimeout(() => types.backAfterSave(this.from, this.type), 600);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
  noop() {},
});
