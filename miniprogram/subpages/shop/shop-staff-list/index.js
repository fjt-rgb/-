/**
 * 门店成员（原 src/subpages/shop/shop-staff-list）?shopId=&fixSellerId=&mode=remove
 * 「…」：新增成员 / 删除成员；删除态勾选后「确认移除」；「设为管理」开关
 * 重构：GET 带 sellerId（原调不存在的 getWithSellerId）；写回取全量 → merge（管理员 ⊆ 成员）；选人传 id 数组
 * 头像：成员 id 即企微 userid，按 userid 取员工档案头像（企微同步的真实头像），无则默认图
 */
const svc = require('../../../services/shop');
const { toast } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { isAdmin, pickStaffs } = require('../lib');

const DEFAULT_AVATAR = 'https://feibingassets.cdn.bcebos.com/icon/defaultAvatar.svg';

Page({
  data: { denied: false, state: 'loading', members: [], adminMap: {}, removing: false, checked: {}, checkedCount: 0, corp: '', qy: true, saving: false, defaultAvatar: DEFAULT_AVATAR },

  async onLoad(q) {
    this.shopId = q.shopId || q.id || '';
    this.fixSellerId = q.fixSellerId && q.fixSellerId !== 'undefined' ? q.fixSellerId : '';
    this.fromRemove = q.mode === 'remove' || q.deleteStaff === 'true';
    this.setData({ qy: isQy(), removing: this.fromRemove });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load().then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.data.members.length) this.setData({ state: 'loading' });
    try {
      const { data: shop } = await svc.get(this.shopId, this.fixSellerId, { silent: true });
      const admins = shop.wxStaffs || [];
      const adminMap = {};
      admins.forEach((a) => { adminMap[a.id] = true; });
      const seen = {};
      const members = admins.concat(shop.wxEmployees || []).filter((m) => (seen[m.id] ? false : (seen[m.id] = true)));
      // ww-open-data 的 corpid 取企微企业 id（同门店模块 _corp：seller.eid 优先，回落 seller.id）
      this.setData({ members, adminMap, corp: (shop.seller && (shop.seller.eid || shop.seller.id)) || '', state: members.length ? 'ready' : 'empty' });
      this.loadProfiles(members);
    } catch (e) { this.setData({ state: this.data.members.length ? 'ready' : 'error' }); }
  },

  /** 企微真实头像与姓名：按成员 userid 取员工档案；取不到静默，保留默认图 */
  async loadProfiles(members) {
    const ids = members.map((m) => m.id).filter(Boolean);
    if (!ids.length) return;
    try {
      const map = await svc.staffProfiles(ids);
      if (!map || !Object.keys(map).length) return;
      this.setData({
        members: this.data.members.map((m) => {
          const p = map[m.id];
          if (!p) return m;
          return { ...m, avatar: p.avatar || m.avatar || '', realName: p.name || m.realName || '' };
        }),
      });
    } catch (e) { /* 头像缺失不影响列表 */ }
  },

  /** 写回：成员与管理员（emit saved 让详情刷新） */
  async save(patch, okText) {
    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await svc.save(this.shopId, patch, this.fixSellerId);
      wx.hideLoading();
      toast(okText || '操作成功', 'success');
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', true);
      await this.load();
      return true;
    } catch (e) { wx.hideLoading(); return false; } finally { this.setData({ saving: false }); }
  },

  onMore() {
    wx.showActionSheet({
      itemList: ['新增成员', '删除成员'],
      success: (r) => { if (r.tapIndex === 0) this.onAdd(); else this.setData({ removing: true, checked: {}, checkedCount: 0 }); },
    });
  },
  async onAdd() {
    const users = await pickStaffs(this.data.members.map((m) => m.id), true);
    if (!users) return;
    // 选人结果即新成员全集；管理员取交集
    const ids = {};
    users.forEach((u) => { ids[u.id] = true; });
    this.save({ members: users, admins: this.data.members.filter((m) => this.data.adminMap[m.id] && ids[m.id]) });
  },
  async onSwitch(e) {
    const m = this.data.members[e.currentTarget.dataset.i];
    if (!m || this.data.saving) return;
    const enabled = e.detail.value;
    const previous = !!this.data.adminMap[m.id];
    this.setData({ [`adminMap.${m.id}`]: enabled });
    const ok = await this.save((shop) => {
      const admins = shop.wxStaffs || [];
      const member = (shop.wxEmployees || []).find((item) => item.id === m.id) || admins.find((item) => item.id === m.id);
      if (!member) {
        toast('该成员已被移除，正在刷新名单');
        throw new Error('门店成员已移除');
      }
      const otherAdmins = admins.filter((item) => item.id !== m.id);
      return { ...shop, wxStaffs: enabled ? otherAdmins.concat(member) : otherAdmins };
    });
    if (!ok) {
      this.setData({ [`adminMap.${m.id}`]: previous });
      await this.load();
    }
  },
  onCheck(e) {
    if (!this.data.removing) return;
    const m = this.data.members[e.currentTarget.dataset.i];
    const on = !this.data.checked[m.id];
    this.setData({ [`checked.${m.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
  },
  noop() {},
  onCancelRemove() { this.setData({ removing: false, checked: {}, checkedCount: 0 }); },
  onConfirmRemove() {
    if (this.data.saving) return;
    const { checked, checkedCount } = this.data;
    if (!checkedCount) { toast('请勾选要移除的成员'); return; }
    wx.showModal({
      title: '提示', content: `确定要移除${checkedCount}名成员吗？`, confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm) return;
        const rest = this.data.members.filter((m) => !checked[m.id]);
        const ok = await this.save({ members: rest, admins: rest.filter((m) => this.data.adminMap[m.id]) }, '移除成功');
        if (!ok) return;
        // 原 deleteStaff=true（详情 ⊖ 进入）移除后返回详情；页内「删除成员」进入则退出删除态
        if (this.fromRemove) { setTimeout(() => wx.navigateBack(), 800); return; }
        this.onCancelRemove();
      },
    });
  },
});
