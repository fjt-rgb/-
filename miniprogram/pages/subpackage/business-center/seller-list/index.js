/**
 * 服务商 / 商户（原 serviceshop + shoplist 合并为 seller-list?type=FACILITATOR｜DEFAULT）
 * 重构：正常分页（原服务商页 pageNum 写死 1）；去掉拷贝遗留的筛选卡与门店下拉；卡片不显示空状态字段、不跳转（A27）。
 */
const biz = require('../../../../services/biz');
const { guardAdmin } = require('../../../../services/ent');
const { getSellerInfo } = require('../../../../utils/seller');

Page({
  data: { type: 'FACILITATOR', facilitatorId: '', ready: false },
  async onLoad(q) {
    if (!(await guardAdmin())) return;
    const type = q.type === 'DEFAULT' ? 'DEFAULT' : 'FACILITATOR';
    wx.setNavigationBarTitle({ title: type === 'DEFAULT' ? '商户' : '服务商' });
    const s = await getSellerInfo().catch(() => null);
    this.setData({ type, facilitatorId: s && !biz.isPlatform(s.id) ? s.id : '', ready: true });
  },
  onPullDownRefresh() { const c = this.selectComponent('#list'); if (c) c.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { const c = this.selectComponent('#list'); if (c) c.loadMore(); },
});
