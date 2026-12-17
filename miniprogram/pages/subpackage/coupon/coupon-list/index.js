/**
 * 兑换券中心（原 pages/subpackage/coupon/coupon-list）：未使用 / 已使用
 * 重构：走统一请求层与分页（原一次拉全量）；非管理员只看自己领的券（userId）；券码可复制；失败显示错误态
 * 界面按老版：卡片标题（权益说明，缺省取券名）、券码、状态（未使用绿 / 已使用红）、右侧复制图标
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/coupon');
const { login } = require('../../../../utils/login');
const { isQy } = require('../../../../utils/env');
const { getPublicSellerId } = require('../../../../services/market');

const TABS = [{ name: '未使用', status: 'NORMAL' }, { name: '已使用', status: 'CONSUMED' }];

Page({
  behaviors: [pagedList],
  data: { tabs: TABS.map((t) => t.name), current: 0 },

  onLoad(query = {}) {
    this.pageSize = 20;
    this.activitySellerId = typeof query.sid === 'string' && /^[\w-]+$/.test(query.sid) ? query.sid : '';
    return this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize, status: TABS[this.data.current].status };
    const { user, staff } = await login();
    const personal = this.activitySellerId || !isQy();
    if (personal || !staff || staff.position !== 'ADMIN') {
      if (!user || !user.id || !String(user.id).trim()) throw new Error('未获取到微信用户');
      params.userId = user.id;
    }
    if (personal) params.sellerId = this.activitySellerId || getPublicSellerId();
    const res = await svc.listCoupons(params, { silent: true });
    return {
      data: (res.data || []).map((c) => {
        const m = c.couponMold || c.mold || {};
        const meta = c.metadata || {};
        const valid = (v) => (v && v !== '-' ? v : '');
        const used = c.status === 'CONSUMED';
        return {
          id: c.id,
          code: c.code || c.id,
          name: valid(meta.permissionDetail) || valid(m.name) || valid(c.name) || '兑换券',
          validity: svc.validity(m) || (c.endTime ? `有效期至${svc.day(c.endTime)}` : ''),
          used,
          statusName: c.statusName || (used ? '已使用' : '未使用'),
          usedTime: c.consumedTime ? svc.day(c.consumedTime) : '',
        };
      }),
      total: res.total || 0,
    };
  },
  onTab(e) { this.setData({ current: e.detail.index, list: [] }); return this.reload(); },
  onCopy(e) { wx.setClipboardData({ data: String(e.currentTarget.dataset.code) }); }, // 系统自带「内容已复制」提示
});
