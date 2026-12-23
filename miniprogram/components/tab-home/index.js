/**
 * 首页 Tab（原 pages/index/index）
 * 青色头（企业简称标题 + 头像行）→ 企业卡（管理员「查看信息」）
 * 管理员：互联活动卡（自己发起的 → 已签约参与的，各 5 条一页）+ 品牌数据卡；全员：员工数据卡。
 * 下拉刷新保留旧数据、并行重取；首次进入：引导创建第一个互联活动（文案修正，见首页原型「重构调整」）。
 */
const home = require('../../services/home');
const { getSellerInfo, getStaffInfo } = require('../../utils/seller');
const { request } = require('../../utils/request');
const { DEFAULT_AVATAR, APPID } = require('../../config/index');
const { go } = require('../../utils/nav');

const PAGE_SIZE = 5;

function isLastPage(page, count, total) {
  if (!count) return true;
  return total == null ? count < PAGE_SIZE : (page - 1) * PAGE_SIZE + count >= total;
}

/** 视图只用到的字段：企业（id / 名称 / 简称）、活动卡（见 home-activity-card） */
const slimSeller = (s) => s && { id: s.id, name: s.name, description: s.description };
const slimAct = (a) => a && {
  id: a.id, name: a.name, sellerId: a.sellerId,
  metadata: {
    guideCatalogId: (a.metadata || {}).guideCatalogId, marketShopId: (a.metadata || {}).marketShopId,
    partnerRole: (a.metadata || {}).partnerRole, customerRole: (a.metadata || {}).customerRole,
  },
};

Component({
  options: { addGlobalClass: true },
  data: {
    state: 'loading', seller: null, staff: null, avatar: '', isAdmin: false,
    connectList: [], partnerList: [], loadingMore: false,
    toolActivity: null,
  },
  lifetimes: {
    attached() { this.refresh(); this.checkFirstInit(); },
    detached() { this.cursor = null; },
  },
  methods: {
    async refresh() {
      const cursor = { connect: 1, joined: 1, loading: true };
      this.cursor = cursor;
      const [seller, staff] = await Promise.all([getSellerInfo(true).catch(() => null), getStaffInfo().catch(() => null)]);
      if (this.cursor !== cursor) return;
      if (!seller && !staff) {
        // 旧数据还在就保留（下拉刷新失败不清屏）
        this.cursor = null;
        this.setData({ state: this.data.state === 'ready' ? 'ready' : 'error', loadingMore: false });
        return;
      }
      const isAdmin = !!staff && staff.position === 'ADMIN';
      this.setData({ state: 'ready', seller: slimSeller(seller), staff, isAdmin, avatar: (staff && staff.avatar) || this.data.avatar || DEFAULT_AVATAR });
      this.syncAvatar(staff);
      // 子卡片重取（首次挂载时它们自己会取）
      if (this.mounted) {
        this.selectAllComponents('.act').forEach((c) => c.load && c.load());
        const brand = this.selectComponent('#brand');
        const staffCard = this.selectComponent('#staff');
        if (brand) brand.refresh();
        if (staffCard) staffCard.refresh();
      }
      this.mounted = true;
      cursor.loading = false;
      if (isAdmin) await this.loadMore();
      else this.setData({ connectList: [], partnerList: [], loadingMore: false });
    },

    onRetry() { this.setData({ state: 'loading' }); this.refresh(); },

    /** 先分页拉自己发起的活动，拉完再拉参与的活动；刷新后第一页替换旧列表 */
    async loadMore() {
      const cursor = this.cursor;
      if (!this.data.isAdmin || !cursor || cursor.loading || cursor.joinedDone) return;
      cursor.loading = true;
      this.setData({ loadingMore: true });
      try {
        if (!cursor.connectDone) {
          const page = cursor.connect;
          const { data, total } = await home.listConnect(page, PAGE_SIZE);
          if (this.cursor !== cursor) return;
          const activities = (data || []).map(slimAct);
          cursor.connectDone = isLastPage(page, activities.length, total);
          cursor.connect += 1;
          if (page === 1) this.setData({ connectList: activities, partnerList: [] });
          else this.setData({ connectList: this.data.connectList.concat(activities) });
          if (!cursor.connectDone) return;
        }
        const sellerId = this.data.seller && this.data.seller.id;
        if (!sellerId) return;
        while (!cursor.joinedDone) {
          const page = cursor.joined;
          const { data, total } = await home.listJoined(page, sellerId, PAGE_SIZE);
          if (this.cursor !== cursor) return;
          const entries = data || [];
          cursor.joinedDone = isLastPage(page, entries.length, total);
          cursor.joined += 1;
          const rows = entries.filter((it) => it.activity && it.metadata?.role
            && String(it.activity.metadata?.partnerRole || '').split(',').some((role) => role.trim() === it.metadata.role))
            .map((it) => ({ id: it.id, activity: slimAct(it.activity) }));
          if (rows.length) {
            this.setData({ partnerList: this.data.partnerList.concat(rows) });
            break;
          }
        }
      } catch (e) {
        // 请求层已提示；停止续拉，避免触底反复报错
        cursor.joinedDone = true;
      } finally {
        cursor.loading = false;
        if (this.cursor === cursor) this.setData({ loadingMore: false });
      }
      if (this.cursor === cursor) this.updateToolActivity();
    },

    /** 常用工具卡（原首页底部独立 ConnectTools 卡）：取第一个带商城门店的活动，「商品采购」入口 */
    updateToolActivity() {
      const { connectList, partnerList } = this.data;
      const hit = connectList.find((a) => a.metadata && a.metadata.marketShopId)
        || partnerList.map((p) => p.activity).find((a) => a && a.metadata && a.metadata.marketShopId)
        || null;
      this.setData({ toolActivity: hit });
    },
    toMarket() {
      const a = this.data.toolActivity;
      if (a) go(`/subpages/connect/connect-market/index?sellerId=${a.sellerId}&shopId=${a.metadata.marketShopId}`);
    },

    /** 企业微信头像：取到后与档案不同则回写 */
    syncAvatar(staff) {
      if (!staff || !wx.qy || !wx.qy.getAvatar) return;
      wx.qy.getAvatar({
        success: (res) => {
          const avatar = (res && res.avatar) || DEFAULT_AVATAR;
          this.setData({ avatar });
          if (avatar !== staff.avatar) home.updateStaff({ ...staff, avatar }).catch(() => {});
        },
      });
    },

    /** 首次进入：本小程序不在企业 metadata.initApp 里 → 引导创建第一个互联活动 */
    async checkFirstInit() {
      const seller = await getSellerInfo().catch(() => null);
      if (!seller) return;
      let initApp = [];
      try { initApp = JSON.parse((seller.metadata && seller.metadata.initApp) || '[]'); } catch (e) { initApp = []; }
      if (initApp.some((a) => a.appId === APPID)) return;
      const mark = () => request({
        url: `/sc/v1/sellers/${seller.id}/metadata/initApp`, method: 'PUT',
        data: initApp.concat({ appId: APPID, createTime: Date.now(), account: wx.getStorageSync('account') }), silent: true,
      }).catch(() => {});
      wx.showModal({
        content: '创建第一个互联活动', cancelText: '跳过', confirmText: '去创建',
        success: (r) => {
          mark();
          if (r.confirm) go('/subpages/connect/connect-edit/index?type=WECHAT_MOMENTS&init=true');
        },
      });
    },

    // 同原版首页 .userInfo：进「我」（白卡列表，pages/index-me）；底部 TabBar 的「我的」仍是 pages/me
    toMe() { go('/pages/index-me/index'); },
    toSeller() { go(`/subpages/customer/seller-detail/index?id=${this.data.seller.id}`); },
  },
});
