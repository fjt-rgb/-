/**
 * 门店群配置（原 src/pages/subpackage/groupchat/groupchat-list，标题改「门店群配置」）
 * 入参：id / name（门店）；eventChannel 收 openChatList{shopInfo, selectedList, metadata}
 * 门店裂变群链接：configs GROUP_CHAT_JOIN_WAY 的 metadata.configRes.join_way{config_id, room_base_name}，写 shop.metadata.groupLink（JSON 串）
 * 门店关联社群：clientele?mode=pick → 写 shop wxGroupChatIds / wxGroupChats
 * 无门店 id（新建门店时）：结果经 eventChannel 发 finishChatSelectList 回传，不写接口
 */
const cnet = require('../../../../services/cnet');
const { onInit, openPage, go } = require('../../../../utils/nav');

Page({
  data: { id: '', name: '', ways: [], wayIndex: -1, chats: [], metadata: {}, state: 'loading', saving: false },
  onLoad(q) {
    this.setData({ id: q.id || '', name: q.name ? decodeURIComponent(q.name) : '' });
    onInit(this, (init = {}) => {
      const shop = init.shopInfo || {};
      const md = { ...(shop.metadata || {}), ...(init.metadata || {}) };
      this.setData({ chats: init.selectedList || shop.wxGroupChats || [], metadata: md, name: this.data.name || shop.name || '' });
      if (!this.data.id && shop.id) this.setData({ id: shop.id });
      this.syncWay();
    });
    this.loadWays();
    if (q.id) this.loadShop();
  },
  onPullDownRefresh() { Promise.all([this.loadWays(), this.data.id ? this.loadShop() : null]).finally(() => wx.stopPullDownRefresh()); },
  async loadShop() {
    try {
      const shop = (await cnet.getShop(this.data.id)).data || {};
      this.setData({ name: shop.name || this.data.name, chats: shop.wxGroupChats || [], metadata: shop.metadata || {} });
      this.syncWay();
    } catch (e) { /* 已提示 */ }
  },
  async loadWays() {
    try {
      const res = await cnet.listJoinWays();
      const ways = (res.data || []).map((c) => {
        const r = cnet.parse(c.metadata && c.metadata.configRes, {}) || {};
        const jw = r.join_way || {};
        return { config_id: jw.config_id || (c.metadata && c.metadata.configId) || c.id, room_base_name: jw.room_base_name || c.key || c.name || '未命名', join_way: jw };
      });
      this.setData({ ways, state: 'ready' });
      this.syncWay();
    } catch (e) { this.setData({ state: 'ready' }); }
  },
  syncWay() {
    const link = cnet.parse(this.data.metadata.groupLink, {}) || {};
    this.setData({ wayIndex: this.data.ways.findIndex((w) => w.config_id && w.config_id === link.config_id) });
  },
  async onWay(e) {
    const w = this.data.ways[Number(e.detail.value)];
    if (!w) return;
    const metadata = { ...this.data.metadata, groupLink: JSON.stringify(w.join_way && w.join_way.config_id ? w.join_way : { config_id: w.config_id, room_base_name: w.room_base_name }) };
    if (!this.data.id) {
      this.setData({ metadata }); this.syncWay();
      this.emit({ metadata });
      return;
    }
    await this.save({ metadata }, () => { this.setData({ metadata }); this.syncWay(); });
  },
  async onLinkChats() {
    const res = await openPage('/subpages/customer/clientele/index?mode=pick', { selectedIds: this.data.chats.map((c) => c.id) }).catch(() => null);
    if (!res) return;
    const list = (res.list || []).map((g) => ({ id: g.id, name: g.name }));
    if (!this.data.id) { this.setData({ chats: list }); this.emit({ wxGroupChats: list, wxGroupChatIds: list.map((c) => c.id) }); return; }
    await this.save({ wxGroupChatIds: list.map((c) => c.id), wxGroupChats: list }, () => this.setData({ chats: list }));
  },
  async save(patch, done) {
    this.setData({ saving: true });
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      await cnet.putShop({ id: this.data.id, name: this.data.name, ...patch });
      done();
      wx.hideLoading();
      wx.showToast({ title: '操作成功', icon: 'success' });
    } catch (e) { wx.hideLoading(); } finally { this.setData({ saving: false }); }
  },
  emit(data) {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('finishChatSelectList', { ...data });
  },
  onChat(e) { go(`/subpages/customer/groupchat-detail/index?id=${e.currentTarget.dataset.id}`); },
  onBack() { wx.navigateBack(); },
});
