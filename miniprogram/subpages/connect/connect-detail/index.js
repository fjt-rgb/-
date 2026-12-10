/**
 * 互联活动详情（原 subpages/connect/connect-detail）
 * 按身份显示功能；发起方改状态 / 编辑 / 删除；意向方页内申请加入；邀请码；演示计划（PLAN_CASE）
 * 重构：parseScene 统一解析，失败「二维码已失效」；申请 loading 防重；计划设置改 ActionSheet、删除确认带后果；
 * 身份提示；活动不存在空状态；申请管理显示待审核数；数据雷达入口按原版恢复（页内数字「—」，B1）；演示计划不带联系人、
 * 案例时间修正（原少一位显示 1975 年）。
 */
const svc = require('../../../services/connect');
const { STATUS_TEXT, STATUS_OPTIONS, parseMetadata, splitRoles, byLayout, parseScene, detectIdentity } = require('../utils');
const { getSellerId } = require('../../../utils/seller');
const { formatDate, toast } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { go } = require('../../../utils/nav');
const KEYS = require('../../../utils/storage-keys');
const { CONNECTID } = require('../../../config/index');

const ICON = 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/';
const ICON2 = 'https://feibingassets.cdn.bcebos.com/icon/';
const PLAN_CASE = {
  id: 'PLAN_CASE', name: '初始化合作计划案例', status: 'CREATED', sellerId: '', createdTime: 1657535340950, metadata: {},
  media: [{ layout: 'COVER', type: 'IMAGE', url: 'https://fdev.cdn.bcebos.com/20220523/337928adaa0f4f1ca1ddb120b5370f2e.png' }],
};

Page({
  data: {
    state: 'loading', errorText: '', demo: false,
    info: null, cover: '', created: '', statusText: '', statusOptions: [],
    role: '', stage: '', myRole: '', inviterName: '',
    menus: [], roleList: [], codeRole: '',
    form: { role: '', contactName: '', contactPhone: '' }, submitting: false,
    inviteVisible: false,
  },

  onLoad(q) {
    this.query = { ...q };
    if (!isQy()) {
      // 企业微信外：提示后回到壳（壳页对非企微显示打开提示；应用商城去向待 A1）
      toast('请使用企业微信打开');
      setTimeout(() => wx.reLaunch({ url: '/pages/page-tabBar/index' }), 1200);
      return;
    }
    this.load();
  },

  onShow() {
    // 从编辑 / 招商计划等返回时刷新（首次由 onLoad 加载）
    if (this.loaded && !this.data.demo) this.load(true);
  },

  onPullDownRefresh() { this.load(true); },

  async load(silentReload) {
    if (!silentReload) this.setData({ state: 'loading' });
    try {
      const q = this.query;
      if (q.scene && !q.id) Object.assign(q, await parseScene(q.scene));
      if (!q.id || q.id === 'PLAN_CASE') { this.applyActivity(PLAN_CASE, true); return; }
      const [res, mySellerId] = await Promise.all([svc.getActivity(q.id, { silent: true }), getSellerId()]);
      const a = res && res.data;
      if (!a) throw new Error('互联活动不存在或已删除');
      this.mySellerId = mySellerId;
      this.raw = a;
      this.applyActivity(a, false);
      const ident = await detectIdentity({ ...a, metadata: a.metadata || {} }, mySellerId);
      this.setData({ role: ident.role, stage: ident.stage, myRole: ident.myRole || '' });
      this.buildMenus();
      if (ident.role === 'owner') this.loadApplyCount();
      if (ident.role === 'intender' && q.sid) this.loadInviter(q.sid);
      this.loaded = true;
    } catch (e) {
      const msg = (e && e.message) || '';
      this.setData({ state: 'error', errorText: msg === '二维码已失效' ? msg : '互联活动不存在或已删除' });
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  applyActivity(a, demo) {
    const md = parseMetadata(a.metadata);
    const layout = byLayout(a.media);
    const roleList = splitRoles(md.partnerRole).concat(splitRoles(md.customerRole));
    const codeRole = this.query.role && roleList.includes(decodeURIComponent(this.query.role)) ? decodeURIComponent(this.query.role) : '';
    const others = STATUS_OPTIONS.filter((o) => o.value !== a.status);
    this.setData({
      state: 'ready', demo,
      info: { ...a, metadata: md },
      cover: ((layout.COVER || [])[0] || {}).url || '',
      created: formatDate(a.createdTime, 'YYYY-MM-DD HH:mm:ss'),
      statusText: STATUS_TEXT[a.status] || '',
      statusOptions: others,
      roleList, codeRole,
      'form.role': codeRole || this.data.form.role,
    });
    if (demo) {
      this.setData({ role: 'intender', stage: 'nojoin' });
      this.buildMenus();
    }
  },

  /** 功能列表按身份显隐（原型 4.1） */
  buildMenus() {
    const { info, role, demo } = this.data;
    const id = info.id;
    const md = info.metadata || {};
    const inner = role === 'owner' || role === 'partner';
    const roleParam = role;
    const m = [
      { key: 'intro', title: '基本信息', icon: `${ICON2}%E5%85%AC%E5%91%8A.svg`, show: true },
      { key: 'invest', title: '招商计划', icon: `${ICON}%E6%95%B0%E6%8D%AE.svg`, show: role === 'owner' },
      { key: 'invite', title: '邀请二维码', icon: `${ICON2}%E4%BA%8C%E7%BB%B4%E7%A0%81.svg`, show: true },
      // 恢复原版入口（B1：统计接口未定，页内数字显示「—」）
      { key: 'radar', title: '数据雷达', icon: `${ICON}%E9%9B%B7%E8%BE%BE.svg`, show: role === 'owner' },
      { key: 'partner', title: '伙伴管理', icon: `${ICON}%E6%8B%BC%E5%9B%A2%281%29.svg`, show: inner },
      { key: 'customer', title: '客户管理', icon: `${ICON}%E5%AE%A2%E6%88%B72.svg`, show: inner },
      { key: 'report', title: '报备列表', icon: `${ICON}%E5%88%97%E8%A1%A8.svg`, show: inner && id === CONNECTID },
      { key: 'school', title: '伙伴学堂', icon: `${ICON}%E6%A5%BC%E6%88%BF.svg`, show: inner && !!md.guideCatalogId },
      { key: 'market', title: '互联商城', icon: `${ICON}%E5%BA%97%E9%93%BA2.svg`, show: inner && !!md.marketShopId },
      { key: 'apply', title: '申请管理', icon: `${ICON}%E5%88%97%E8%A1%A8.svg`, show: role === 'owner' },
      { key: 'setting', title: '活动设置', icon: `${ICON2}%E8%AE%BE%E7%BD%AE.svg`, show: role === 'owner' },
    ].filter((x) => x.show);
    this.roleParam = roleParam;
    this.setData({ menus: demo ? m.filter((x) => x.key === 'intro' || x.key === 'invite') : m });
  },

  async loadApplyCount() {
    try {
      const res = await svc.listPartners({ pageNum: 1, pageSize: 1, activityId: this.data.info.id, state: 'apply' }, { silent: true });
      const n = res.total || 0;
      const idx = this.data.menus.findIndex((x) => x.key === 'apply');
      if (idx > -1) this.setData({ [`menus[${idx}].badge`]: n > 0 ? String(n) : '' });
    } catch (e) { /* 数量失败不影响页面 */ }
  },

  async loadInviter(sid) {
    try {
      const res = await svc.getSeller(sid, { silent: true });
      const s = res.data || {};
      this.setData({ inviterName: s.description || s.name || '' });
    } catch (e) { /* 无邀请企业名时不显示 */ }
  },

  onCoverTap() { const u = this.data.cover; if (u) wx.previewImage({ current: u, urls: [u] }); },
  onMenu(e) {
    const key = e.currentTarget.dataset.key;
    const { info, demo } = this.data;
    if (demo && (key === 'intro' || key === 'invite')) { toast('合作计划案例不允许操作'); return; }
    const id = info.id;
    const md = info.metadata || {};
    const role = this.roleParam;
    const enc = encodeURIComponent;
    switch (key) {
      case 'intro': go(`/subpages/connect/connect-introduce/index?id=${id}`); break;
      case 'invest': go(`/subpages/connect/connect-investment/index?id=${id}`); break;
      case 'invite': this.setData({ inviteVisible: true }); break;
      case 'partner': go(`/subpages/connect/member-list/index?kind=partner&id=${id}&roles=${enc(md.partnerRole || '')}&role=${role}`); break;
      case 'customer': go(`/subpages/connect/member-list/index?kind=customer&id=${id}&roles=${enc(md.customerRole || '')}&role=${role}`); break;
      case 'report': go(`/subpages/connect/connect-report-list/index?id=${id}&role=${role}`); break;
      case 'school': go(`/subpages/connect/connect-partners-school/index?id=${md.guideCatalogId}`); break;
      case 'market': go(`/subpages/connect/connect-market/index?sellerId=${info.sellerId}&shopId=${md.marketShopId}`); break;
      case 'radar': go(`/subpages/connect/connect-data-radar/index?id=${id}`); break;
      case 'apply': go(`/subpages/connect/connect-apply-list/index?id=${id}`); break;
      case 'setting': this.onSetting(); break;
      default:
    }
  },

  /** 发起方改状态 */
  async onStatus(e) {
    const opt = this.data.statusOptions[Number(e.detail.value)];
    if (!opt) return;
    wx.showLoading({ title: '提交中', mask: true });
    try {
      await svc.changeActivityStatus(this.raw, opt.value);
      wx.hideLoading();
      toast('状态更新成功');
      this.load(true);
    } catch (err) { wx.hideLoading(); }
  },

  onSetting() {
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (r) => {
        if (r.tapIndex === 0) go(`/subpages/connect/connect-edit/index?id=${this.data.info.id}`);
        else this.onDelete();
      },
    });
  },

  onDelete() {
    wx.showModal({
      title: '删除互联活动',
      content: '删除后伙伴与客户将无法再进入该活动，已有的加入记录与报备不再展示，且不可恢复。',
      confirmText: '删除', confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '删除中', mask: true });
        try {
          const res = await svc.deleteActivity(this.data.info.id);
          wx.hideLoading();
          toast((res && res.message) || '删除成功');
          setTimeout(() => wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }), 800);
        } catch (e) { wx.hideLoading(); }
      },
    });
  },

  closeInvite() { this.setData({ inviteVisible: false }); },

  /** 生成邀请小程序码（scene 带 id、角色、邀请企业、邀请人） */
  async onInviteRole(e) {
    const role = e.currentTarget.dataset.role;
    this.setData({ inviteVisible: false });
    const account = wx.getStorageSync(KEYS.ACCOUNT) || {};
    const uid = (account.user && account.user.id) || '';
    wx.showLoading({ title: '生成中', mask: true });
    try {
      const url = await svc.createInviteCode(`id=${this.data.info.id}&role=${encodeURIComponent(role)}&sid=${this.mySellerId}&uid=${uid}`);
      wx.hideLoading();
      if (!url) { toast('图片加载失败'); return; }
      wx.previewImage({ current: url, urls: [url], fail: () => toast('图片加载失败') });
    } catch (err) { wx.hideLoading(); }
  },

  onPickRole(e) { this.setData({ 'form.role': this.data.roleList[Number(e.detail.value)] }); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },

  /** 申请加入 */
  async onApply() {
    const { form, info, demo, submitting, stage } = this.data;
    if (demo) { toast('合作计划案例不允许操作'); return; }
    if (submitting || stage !== 'nojoin') return;
    if (!form.role) { toast('请选择角色'); return; }
    if (!/\S/.test(form.contactName)) { toast('联系人不能为空'); return; }
    if (!/^1[0-9]{10}$/.test(form.contactPhone)) { toast('请输入正确的联系电话'); return; }
    const account = wx.getStorageSync(KEYS.ACCOUNT) || {};
    this.setData({ submitting: true });
    try {
      await svc.applyJoin(info.sellerId, {
        activityId: info.id,
        sellerId: this.mySellerId,
        userid: account.user && account.user.id,
        metadata: { ...form, state: 'apply' },
        inviterSellerId: this.query.sid || null,
        inviterUserid: this.query.uid || null,
      });
      toast('申请已提交', 'success');
      this.setData({ stage: 'applying', submitting: false });
    } catch (e) {
      this.setData({ submitting: false });
    }
  },

  onBackHome() { wx.reLaunch({ url: '/pages/page-tabBar/index' }); },
  onRetry() { this.load(); },
});
