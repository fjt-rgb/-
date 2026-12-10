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

/** 视图只用到的字段：企业（id / 名称 / 简称）、活动卡（见 home-activity-card） */
const slimSeller = (s) => s && { id: s.id, name: s.name, description: s.description };
const slimAct = (a) => a && {
  id: a.id, name: a.name, sellerId: a.sellerId,
  metadata: { guideCatalogId: (a.metadata || {}).guideCatalogId, marketShopId: (a.metadata || {}).marketShopId },
};

Component({
  options: { addGlobalClass: true },
  data: {
    state: 'loading', seller: null, staff: null, avatar: '', isAdmin: false,
    connectList: [], partnerList: [], loadingMore: false,
  },
  lifetimes: {
    attached() { this.refresh(); this.checkFirstInit(); },
  },
  methods: {
    async refresh() {
      const [seller, staff] = await Promise.all([getSellerInfo(true).catch(() => null), getStaffInfo().catch(() => null)]);
      if (!seller && !staff) {
        // 旧数据还在就保留（下拉刷新失败不清屏）
        if (this.data.state !== 'ready') this.setData({ state: 'error' });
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
      this.cursor = { connect: 1, joined: 1, connectDone: false, joinedDone: false, fresh: true };
      if (isAdmin) await this.loadMore();
      else this.setData({ connectList: [], partnerList: [] });
    },

    onRetry() { this.setData({ state: 'loading' }); this.refresh(); },

    /** 先分页拉自己发起的活动，拉完再拉参与的活动；刷新后第一页替换旧列表 */
    async loadMore() {
      if (!this.data.isAdmin || this.data.loadingMore || !this.cursor) return;
      const c = this.cursor;
      if (c.connectDone && c.joinedDone) return;
      this.setData({ loadingMore: true });
      const base = (key) => (c.fresh ? [] : this.data[key]);
      try {
        if (!c.connectDone) {
          const res = await home.listConnect(c.connect);
          const list = base('connectList').concat((res.data || []).map(slimAct));
          c.connect += 1;
          c.connectDone = (res.total || 0) <= list.length || !(res.data || []).length;
          const patch = { connectList: list };
          if (c.fresh) patch.partnerList = [];
          c.fresh = false;
          this.setData(patch);
        } else {
          const res = await home.listJoined(c.joined, this.data.seller && this.data.seller.id);
          const rows = (res.data || []).filter((it) => it.activity
            && String((it.activity.metadata && it.activity.metadata.partnerRole) || '').includes(it.metadata && it.metadata.role))
            .map((it) => ({ id: it.id, activity: slimAct(it.activity) }));
          c.joined += 1;
          c.joinedDone = (res.total || 0) <= (c.joined - 1) * 5 || !(res.data || []).length;
          this.setData({ partnerList: this.data.partnerList.concat(rows) });
        }
      } catch (e) {
        // 请求层已提示；停止续拉，避免触底反复报错
        c.connectDone = true; c.joinedDone = true;
      } finally {
        this.setData({ loadingMore: false });
      }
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

    toMe() { go('/pages/me/index'); },
    toSeller() { go(`/subpages/customer/seller-detail/index?id=${this.data.seller.id}`); },
  },
});
