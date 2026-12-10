/**
 * 客户画像（合并 taro-base pages/customer/user-detail 旧画像 + src/subpages/customer/user-detail-new 新画像）
 * 入参：id / uid / eid / externalUserId / unionId / userId / side（聊天侧边栏，C10）/ quick / scene（客户码，scene=id）
 * 版式复刻原 user-detail-new：info-shell 主色头 + 底部图片 Tab「客户 / 设置」
 * 客户：信息头（头像、名称（备注）›、加入时间、客户码、「…」）、所属客服（可切换）、客户全部客服数（跟进客服 N 人 + 近 30 天订单金额）、
 *       客户标签、群聊 / 活动 / 卡券 / 跟进记录前 3、客户动态入口（C9）
 * 设置（原 ManageList）：跟进计划、跟进记录、客户信息、前往聊天、服务群聊
 * 「…」：写跟进计划、客户信息、前往聊天、服务群聊、客户码、删除客户
 */
const svc = require('../../../services/customer');
const { getMe } = require('../lib/me');
const { openChat, curExternal } = require('../lib/qy');
const { formatDate } = require('../../../utils/util');
const { openPage, go } = require('../../../utils/nav');
const { APPID } = require('../../../config/index');
const { ADD_WAY, ICON, AVATAR_NONE } = require('../lib/consts');

const DAY = 864e5;
const CDN = 'https://fbbc.cdn.bcebos.com/20240219';
const TABS = [
  { title: '客户', icon: `${CDN}/74f62308f18c4b8ab48a2b3772072abe.png`, selectedIcon: `${CDN}/5070be7d9cbe4f4a82df4dfd03a1b431.png` },
  { title: '设置', icon: `${CDN}/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];
/** 原 ManageList 菜单（原图标同为二维码小图标） */
const MENUS = [
  { key: 'plan', title: '跟进计划' },
  { key: 'events', title: '跟进记录' },
  { key: 'field', title: '客户信息' },
  { key: 'chat', title: '前往聊天' },
  { key: 'service', title: '服务群聊' },
];
const MENU_ICON = 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E4%BA%8C%E7%BB%B4%E7%A0%81.svg';
const RECORDS = [
  { kind: 'track', name: '行为轨迹' },
  { kind: 'scan', name: '扫码记录' },
  { kind: 'order', name: '成交信息' },
  { kind: 'form', name: '填表记录' },
];

Page({
  data: {
    state: 'loading', ICON, AVATAR_NONE, RECORDS, MENUS, MENU_ICON, tabs: TABS, current: 0,
    member: null, info: {}, head: {},
    me: '', sellerId: '', isAdmin: false,
    followers: [], staff: '', staffIndex: 0, showStaff: false,
    orderAmount: '0.00', tags: [], isMine: false,
    groups: [], groupTotal: 0, acts: [], actTotal: 0, coupons: [], couponTotal: 0, events: [], eventTotal: 0,
    qrShow: false, qrUrl: '', qrLoading: false,
    eid: '', unionId: '', quick: false,
  },

  async onLoad(q) {
    this.q = q || {};
    if (q.scene) this.q.id = decodeURIComponent(q.scene);
    this.setData({ quick: q.quick === 'true' || q.quick === '1' });
    const me = await getMe().catch(() => ({}));
    this.me = me;
    this.setData({ me: me.openId || '', sellerId: me.sellerId || '', isAdmin: !!me.isAdmin });
    // C10：侧边栏入口，当前会话是群 → 去群详情
    if (q.side) {
      const chatId = await curExternal('chat');
      if (chatId) { wx.redirectTo({ url: `/subpages/customer/groupchat-detail/index?id=${chatId}` }); return; }
      const eid = await curExternal('contact');
      if (eid) this.q.externalUserId = eid;
    }
    this.load();
  },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },

  /* ---------- 加载 ---------- */
  async findMember() {
    const q = this.q;
    if (q.id) return (await svc.getMember(q.id, { silent: true })).data;
    const uid = q.uid || q.unionId;
    const eid = q.eid || q.externalUserId;
    if (uid) {
      const r = await svc.listMembers({ pageNum: 1, pageSize: 1, thirdUnionId: uid }, { silent: true });
      if (r.data && r.data[0]) return r.data[0];
    }
    if (eid) {
      const r = await svc.listMembers({ pageNum: 1, pageSize: 1, externalUserId: eid }, { silent: true });
      if (r.data && r.data[0]) return r.data[0];
      const r2 = await svc.listMembers({ pageNum: 1, pageSize: 1, metadataKey: 'new_eid', metadataValue: eid }, { silent: true });
      return r2.data && r2.data[0];
    }
    return null;
  },
  async load() {
    if (!this.data.member) this.setData({ state: 'loading' });
    let m = null;
    try { m = await this.findMember(); } catch (e) {
      if (e && e.statusCode !== 404) { this.setData({ state: 'error' }); return; }
    }
    if (!m || !m.id) { this.setData({ state: 'none' }); return; }
    const c = m.wxCpCustomer || {};
    const f = m.wxCpCustomerFollower || {};
    const eid = (m.metadata && m.metadata.new_eid) || c.externalUserId || this.q.eid || this.q.externalUserId || '';
    const unionId = m.thirdUnionId || c.unionId || this.q.unionId || '';
    this.eid = eid; this.unionId = unionId; this.member = m;
    this.setData({
      state: 'ready', member: m, eid, unionId,
      head: {
        avatar: c.avatar || (m.user && m.user.avater) || '',
        name: m.realName || c.name || '未命名',
        remark: f.remark || '',
        isCorp: c.type == 2,
        corp: c.type == 2 ? `@${c.corpName || '企业'}` : '@微信',
        joined: formatDate(m.createdTime, 'YYYY-MM-DD'),
      },
    });
    this.loadFollowers(m, f);
    this.loadOrders(unionId);
    this.loadGroups(m);
    this.loadActs(unionId);
    this.loadEvents();
    // quick（如投诉单「快速回访」）：原版进页即弹建群浮层（群名「客户回访@企业」、第 2 个模板），只打开浮层不写数据
    if (this.data.quick && !this.quickOpened) {
      this.quickOpened = true;
      const sc = this.selectComponent('#serviceChat');
      if (sc) sc.openCreate();
    }
  },
  /** 跟进客服；选中客服：自己在其中 → 自己，否则主跟进人 */
  async loadFollowers(m, f) {
    let list = [];
    try {
      const { data } = await svc.scrm('/customer/c/get_follower_list', { unionId: this.unionId, externalUserId: this.eid }, [], { silent: true });
      list = Array.isArray(data) ? data : [];
    } catch (e) { /* 留空 */ }
    const me = this.data.me;
    const staff = list.some((x) => x.followerUserId === me) ? me : (f.userId || (list[0] && list[0].followerUserId) || '');
    this.setData({
      followers: list.map((x) => ({ id: x.followerUserId, name: x.name, avatar: x.avatar, lost: !!x.lost, way: ADD_WAY[x.addWay] || '' })),
      staff, staffIndex: Math.max(0, list.findIndex((x) => x.followerUserId === staff)),
    });
    this.applyTags();
  },
  /** 客户标签：取选中客服打的标签（自己 → 画像上的跟进人标签；他人 → get_tag） */
  async applyTags() {
    const { staff, me } = this.data;
    const f = (this.member && this.member.wxCpCustomerFollower) || {};
    const isMine = !!staff && staff === me;
    if (staff && staff === f.userId) {
      this.setData({ isMine, tags: (f.tags || []).map((t) => t.tag_name).filter(Boolean) });
      return;
    }
    this.setData({ isMine, tags: [] });
    if (!staff) return;
    try {
      const { data } = await svc.scrm('/customer/c/get_tag', { unionId: this.unionId, externalUserId: this.eid, userId: staff, tagType: 1 }, [], { silent: true });
      const arr = Array.isArray(data) ? data : [];
      this.setData({ tags: arr.map((t) => t.tagName || t.tag_name || t.name).filter(Boolean) });
    } catch (e) { /* 留空 */ }
  },
  /** 近 30 天订单金额：限定当前客户（D6：按 thirdUnionId），窗口 30×24h，用本次返回值计算 */
  async loadOrders(unionId) {
    if (!unionId) return;
    try {
      const res = await svc.listOrders({
        pageNum: 1, pageSize: 100, bizCode: '701,501', source: 206, sellerId: this.data.sellerId,
        createdTimeGe: Date.now() - 30 * DAY, thirdUnionId: unionId,
      }, { silent: true });
      const sum = (res.data || []).reduce((s, o) => s + Number(o.totalFee || 0), 0);
      this.setData({ orderAmount: (sum / 100).toFixed(2) });
    } catch (e) { this.setData({ orderAmount: '—' }); }
  },
  async loadGroups(m) {
    const actorId = (m.user && m.user.id) || this.q.userId;
    this.actorId = actorId || '';
    if (!actorId) return;
    try {
      const res = await svc.listGroupChats({ pageNum: 1, pageSize: 3, actorId }, { silent: true });
      this.setData({
        groups: (res.data || []).map((g) => ({ id: g.id, name: g.name || '未命名群聊', num: g.realNum || (g.actors || []).length || 0, time: formatDate(g.startTime || g.createdTime, 'YYYY-MM-DD HH:mm') })),
        groupTotal: res.total || 0,
      });
    } catch (e) { /* 留空 */ }
  },
  async loadActs(unionId) {
    if (!unionId) return;
    const [a, c] = await Promise.all([
      svc.listParticipants(unionId, 1, 3, { silent: true }).catch(() => ({})),
      svc.listCoupons(unionId, 1, 3, { silent: true }).catch(() => ({})),
    ]);
    const now = Date.now();
    this.setData({
      acts: (a.data || []).map((p) => ({ id: p.id, img: (p.activity && p.activity.media && p.activity.media[0] && p.activity.media[0].url) || '', name: (p.activity && p.activity.name) || '-', time: formatDate(p.createdTime, 'YYYY-MM-DD HH:mm') })),
      actTotal: a.total || 0,
      coupons: (c.data || []).map((x) => {
        const mold = x.mold || {};
        const end = x.endTime || mold.endTime;
        return { id: x.id, name: mold.name || x.name || '-', time: formatDate(x.createdTime, 'YYYY-MM-DD HH:mm'), valid: !end || end > now };
      }),
      couponTotal: c.total || 0,
    });
  },
  async loadEvents() {
    if (!this.unionId && !this.eid) return;
    try {
      const { data } = await svc.scrm('/customer/event/c/listV2', { page: 1, pageSize: 3, eventType: 'CUSTOM_EVENT', unionId: this.unionId, externalUserId: this.eid }, {}, { silent: true });
      const rows = (data && (data.list || data.records)) || (Array.isArray(data) ? data : []);
      this.setData({
        events: rows.slice(0, 3).map((ev) => {
          const ct = svc.parse(ev.content, {}) || {};
          const v = ct.value || {};
          return { id: ev.id, type: ct.type === 'ADD_PLAN' ? '计划' : '记录', text: v.explain || ct.typeName || '-', date: v.date || formatDate(ev.createTime || ev.createdTime, 'YYYY-MM-DD') };
        }),
        eventTotal: (data && data.total) || rows.length,
      });
    } catch (e) { /* 留空 */ }
  },

  /* ---------- 交互 ---------- */
  onTab(e) { this.setData({ current: e.detail.index }); },
  /** 设置页签菜单（跟进计划 type=1；原版传 type=0 是缺陷） */
  onMenu(e) {
    const key = e.currentTarget.dataset.key;
    if (key === 'plan') this.onFollow({ currentTarget: { dataset: { type: '1' } } });
    else if (key === 'events') this.onAllEvents();
    else if (key === 'field') this.onField();
    else if (key === 'chat') this.onChat();
    else if (key === 'service') this.onServiceChat();
  },
  q2() { return `unionId=${this.unionId || ''}&externalUserId=${this.eid || ''}`; },
  onField() { go(`/subpages/customer/customer-field/index?${this.q2()}`); },
  onFollowers() { go(`/subpages/customer/follower-list/index?${this.q2()}`); },
  onStaff() { if (this.data.followers.length) this.setData({ showStaff: true }); else wx.showToast({ title: '无相关绑定客服人员', icon: 'none' }); },
  onStaffClose() { this.setData({ showStaff: false }); },
  onStaffPick(e) {
    const i = e.currentTarget.dataset.i;
    this.setData({ staff: this.data.followers[i].id, staffIndex: i, showStaff: false });
    this.applyTags();
  },
  /** 改标签：只能改自己给的；以原 member 为底只替换跟进人标签（保留等级标签与非 CUSTOMER_TAG 标签） */
  async onTags() {
    if (!this.data.isMine) { wx.showToast({ title: '非好友不可编辑', icon: 'none' }); return; }
    const m = this.member;
    const f = m.wxCpCustomerFollower || {};
    const old = f.tags || [];
    const picked = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=CUSTOMER_TAG&title=客户标签', {
      selected: old.filter((t) => !(t.metadata && t.metadata.grade)).map((t) => ({ id: t.tag_id, name: t.tag_name })),
      searchParams: { categoryCode: 'CUSTOMER_TAG' },
    }).catch(() => null);
    if (!picked) return;
    const grade = old.filter((t) => t.metadata && t.metadata.grade).sort((a, b) => a.metadata.grade - b.metadata.grade).pop();
    const keep = old.filter((t) => !(t.metadata && t.metadata.grade) && t.metadata && t.metadata.code && t.metadata.code !== 'CUSTOMER_TAG');
    const next = (grade ? [grade] : []).concat(keep).concat((picked.list || []).map((t) => ({
      group_name: (t.catalogs && t.catalogs[0] && t.catalogs[0].name) || '',
      tag_id: t.id, tag_name: t.name, type: 1, metadata: { code: 'CUSTOMER_TAG' },
    })));
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await svc.putMember({ ...m, wxCpCustomerFollower: { ...f, tags: next } });
      wx.hideLoading();
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.load();
    } catch (e) { wx.hideLoading(); }
  },
  onFollow(e) {
    const type = (e && e.currentTarget && e.currentTarget.dataset.type) || '0';
    openPage(`/subpages/customer/customer-followup/index?${this.q2()}&type=${type}`, undefined, 'saved')
      .then(() => this.loadEvents()).catch(() => {});
  },
  onChat() {
    const c = (this.member && this.member.wxCpCustomer) || {};
    const eid = c.externalUserId || this.eid;
    if (!eid) { wx.showToast({ title: '无客户externalUserId', icon: 'none' }); return; }
    openChat({ externalUserIds: eid }).catch(() => {});
  },
  onServiceChat() { this.selectComponent('#serviceChat').start(); },
  onAllGroups() { go(`/subpages/customer/clientele/index?actorId=${this.actorId}`); },
  onGroup(e) { go(`/subpages/customer/groupchat-detail/index?id=${e.currentTarget.dataset.id}`); },
  onAllActs() { go(`/subpages/customer/record-list/index?kind=activity&${this.q2()}`); },
  /** 原版进企业卡券管理列表（不按客户过滤，老版缺陷）→ 本客户卡券列表 */
  onAllCoupons() { go(`/subpages/customer/record-list/index?kind=coupon&${this.q2()}`); },
  onAllEvents() { go(`/subpages/customer/record-list/index?kind=follow&${this.q2()}`); },
  onRecord(e) { go(`/subpages/customer/record-list/index?kind=${e.currentTarget.dataset.kind}&${this.q2()}&buyerId=${(this.member.user && this.member.user.id) || ''}`); },
  onMore() {
    const acts = [
      ['写跟进计划', () => this.onFollow({ currentTarget: { dataset: { type: '1' } } })],
      ['客户信息', () => this.onField()],
      ['前往聊天', () => this.onChat()],
      ['服务群聊', () => this.onServiceChat()],
      ['客户码', () => this.onQr()],
      ['删除客户', () => this.onDelete()],
    ];
    wx.showActionSheet({ itemList: acts.map((a) => a[0]), success: ({ tapIndex }) => acts[tapIndex][1]() });
  },
  async onDelete() {
    const { confirm } = await wx.showModal({ title: '确认删除此客户？', content: '删除后相应客户将会永久失效', confirmText: '确认删除', confirmColor: '#ff4d4f' });
    if (!confirm) return;
    try {
      await svc.deleteMember(this.member.id);
      wx.showToast({ title: '删除成功', icon: 'success' });
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', { deleted: this.member.id });
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) { /* 请求层已提示 */ }
  },
  onBack() { wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index?key=customer' }) }); },

  /* ---------- 客户码 ---------- */
  async onQr() {
    this.setData({ qrShow: true });
    if (this.data.qrUrl) return;
    this.setData({ qrLoading: true });
    try {
      const res = await svc.qrcode('subpages/customer/user-detail/index', this.member.id);
      const d = res && res.data;
      this.setData({ qrUrl: (d && (d.url || d.qrCodeUrl)) || (typeof d === 'string' ? d : '') });
    } catch (e) { /* 已提示 */ } finally { this.setData({ qrLoading: false }); }
  },
  onQrClose() { this.setData({ qrShow: false }); },
  async onQrSave() {
    if (!this.data.qrUrl) return;
    try {
      const tempFilePath = await new Promise((resolve, reject) => {
        wx.downloadFile({ url: this.data.qrUrl, success: (r) => resolve(r.tempFilePath), fail: reject });
      });
      await wx.saveImageToPhotosAlbum({ filePath: tempFilePath });
      wx.showToast({ title: '已保存', icon: 'success' });
    } catch (e) { wx.showToast({ title: '保存失败，请检查相册权限', icon: 'none' }); }
  },
  onQrPreview() { if (this.data.qrUrl) wx.previewImage({ urls: [this.data.qrUrl] }); },
  onShareAppMessage() {
    return { title: `客户：${this.data.head.name || ''}`, path: `/subpages/customer/user-detail/index?id=${this.member ? this.member.id : ''}`, imageUrl: this.data.qrUrl || undefined };
  },
  noop() {},
});
