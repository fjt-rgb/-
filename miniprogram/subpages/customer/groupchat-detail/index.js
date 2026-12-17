/**
 * 客户群详情（复刻 src/subpages/customer/groupchat-detail；合并 customer-base 群人数列表）
 * 外壳 info-shell（主色）：底部 Tab「客户群 / 设置」
 *   客户群：头卡（群图标 + 群名 + 客户群码 + 「…」）→ 群成员头像卡（前 8 人）+「查看全部群成员 N人 ›」→ 群公告 → 最新动态
 *   设置：群成员头像卡 +「查看全部客户群成员 N人 ›」
 * 「查看全部」打开成员弹层（原 customer-base）：@企业微信 / @微信、流失、入退群时间；@微信 成员进客户画像
 * 「…」：关联门店（跨企业只读时不显示）
 * 入参：id（群 id / chatId）、fixSellerId（跨企业查看时只读）
 */
const cnet = require('../../../services/cnet');
const svc = require('../../../services/customer');
const { sceneQuery } = require('../../../services/shop');
const { getSellerId } = require('../../../utils/seller');
const { formatDate } = require('../../../utils/util');
const { go, openPage } = require('../../../utils/nav');

const CDN = 'https://fbbc.cdn.bcebos.com';
const TABS = [
  { title: '客户群', icon: `${CDN}/20240219/3a8baa2e794b4fa4b47817810c63befd.png`, selectedIcon: `${CDN}/20240219/ab41618222884d6dba64423498e179d7.png` },
  { title: '设置', icon: `${CDN}/20240219/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png` },
];

Page({
  data: {
    state: 'loading', tabs: TABS, current: 0,
    heroIcon: `${CDN}/20240218/aa0c0c1c88744829b028c140c0d92ee9.png`,
    // 原成员默认头像
    avatar: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E6%88%91%E7%9A%84%283%29.svg',
    chat: null, head: {}, members: [], trends: [], trendState: 'loading',
    sellerId: '', readonly: false, qrcode: '', allShow: false,
  },
  async onLoad(q) {
    this.entry = q;
    return this.load();
  },
  async resolveEntry() {
    const query = { ...this.entry };
    if (!query.id && query.scene) {
      const res = await sceneQuery(decodeURIComponent(query.scene));
      String((res.data && res.data.value) || '').split('&').forEach((pair) => {
        const [key, value] = pair.split('=');
        if (key === 'id' || key === 'fixSellerId') query[key] = decodeURIComponent(value || '');
      });
    }
    const own = await getSellerId().catch(() => '');
    this.id = query.id;
    this.fix = query.fixSellerId && query.fixSellerId !== own ? query.fixSellerId : '';
    const sellerId = this.fix || own;
    const scope = sellerId ? `&fixSellerId=${encodeURIComponent(sellerId)}` : '';
    const qrcode = this.id ? `subpages/customer/groupchat-detail/index?id=${encodeURIComponent(this.id)}${scope}` : '';
    this.setData({ sellerId, readonly: !!this.fix, qrcode });
  },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    if (!this.data.chat) this.setData({ state: 'loading' });
    try {
      if (!this.id) await this.resolveEntry();
      if (!this.id) { this.setData({ state: 'none' }); return; }
      const res = await cnet.getGroupChat(this.id, this.fix);
      const g = res.data;
      if (!g || !g.id) { this.setData({ state: 'none' }); return; }
      const actors = g.actors || [];
      const members = actors.map((a, i) => {
        const m = a.metadata || {};
        return {
          id: a.id || i, name: m.name || a.nickName || '未知成员', type: String(m.type || ''), userId: m.userId || '',
          lost: !!m.exitTime, join: m.joinTime ? formatDate(Number(m.joinTime), 'YYYY-MM-DD HH:mm') : '—', exit: m.exitTime ? formatDate(Number(m.exitTime), 'YYYY-MM-DD HH:mm') : '',
        };
      });
      // 原群画像（taro-base groupchat/groupchat-detail）：今日入群 / 今日退群、群标签（tags[].tagName）
      const today = new Date().toDateString();
      const isToday = (t) => !!t && new Date(Number(t)).toDateString() === today;
      this.setData({
        state: 'ready', chat: g, members,
        head: {
          todayIn: actors.filter((a) => isToday(a.metadata && a.metadata.joinTime)).length,
          todayOut: actors.filter((a) => isToday(a.metadata && a.metadata.exitTime)).length,
          tags: (g.tags || []).map((t) => t && (t.tagName || t.name)).filter(Boolean).join('、'),
          name: g.name || '未命名群聊',
          num: g.realNum != null ? g.realNum : actors.length,
          time: formatDate(g.startTime || g.createdTime, 'YYYY-MM-DD HH:mm') || '—',
          owner: (g.owner && (g.owner.login || g.owner.id || g.owner.nickName)) || '',
          brief: g.brief || '',
        },
      });
      this.loadTrends();
    } catch (e) { this.setData({ state: this.data.chat ? 'ready' : 'error' }); }
  },
  async loadTrends() {
    this.setData({ trendState: this.data.trends.length ? 'ready' : 'loading' });
    try {
      const res = await cnet.listFootprints({ targetType: 'task_v2', targetId: this.id, pageSize: 20 });
      this.setData({ trends: res.data || [], trendState: 'ready' });
    } catch (e) { this.setData({ trendState: 'error' }); }
  },
  onTab(e) { this.setData({ current: e.detail.index }); },
  onAllTrends() { go(`/compon/trends-list/index?targetType=task_v2&id=${this.id}`); },
  onAllMembers() { this.setData({ allShow: true }); },
  onAllClose() { this.setData({ allShow: false }); },
  /** @微信 成员进客户画像（跨企业只读时不跳） */
  async onMember(e) {
    const m = this.data.members[e.currentTarget.dataset.i];
    if (!m || m.type !== '2' || !m.userId || this.data.readonly) return;
    try {
      const res = await svc.listMembers({ pageNum: 1, pageSize: 1, externalUserId: m.userId });
      const mem = res.data && res.data[0];
      if (mem) { this.setData({ allShow: false }); go(`/subpages/customer/user-detail/index?id=${mem.id}`); } else wx.showToast({ title: '未找到该客户档案', icon: 'none' });
    } catch (err) { /* 已提示 */ }
  },
  /** 原 AtActionSheet：仅「关联门店」 */
  onMore() {
    if (this.data.readonly) { wx.showToast({ title: '跨企业查看，不可操作', icon: 'none' }); return; }
    wx.showActionSheet({ itemList: ['关联门店'], success: () => this.onLinkShop() });
  },
  async onLinkShop() {
    const chat = this.data.chat;
    const sel = (chat.shops || []).map((s) => s && s.id).filter(Boolean);
    const res = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: sel }).catch(() => null);
    const list = Array.isArray(res) ? res : ((res && (res.items || res.list || res.added)) || []);
    if (!list[0]) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      const shop = (await cnet.getShop(list[0].id)).data || list[0];
      const chats = (shop.wxGroupChats || []).filter((c) => c && c.id !== chat.id).concat([{ id: chat.id, name: chat.name }]);
      await cnet.putShop({ id: shop.id, name: shop.name, wxGroupChatIds: chats.map((c) => c.id), wxGroupChats: chats });
      wx.hideLoading();
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.load();
    } catch (err) { wx.hideLoading(); }
  },
  onBack() { wx.navigateBack(); },
});
