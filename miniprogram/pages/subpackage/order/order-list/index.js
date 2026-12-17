/**
 * 我的订单 / 订单中心（原 pages/subpackage/order/order-list）：?type=corp 本企业已支付采购单（bizCode=803,status=21）；
 * 无 type 时走 tc/v1/me/orders，从普通微信「我的」或支付成功页进入。
 * 重构：正确 await，失败显示错误态（原 loading 不关、列表恒空）；写死参数集中到 services/trade；标题按老版「订单中心」
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/trade');
const { formatDate } = require('../../../../utils/util');

Page({
  behaviors: [pagedList],
  data: {},

  onLoad(q) {
    this.pageSize = 20;
    this.corp = q.type === 'corp';
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const res = await svc.purchaseOrders({ pageNum, pageSize }, this.corp, { silent: true });
    return {
      data: (res.data || []).map((o) => ({
        id: o.id,
        time: formatDate(o.createdTime, 'YYYY-MM-DD HH:mm'),
        items: (o.items || []).map((p, i) => ({ k: `${p.productId || ''}${i}`, name: p.productName || '--', img: p.goodsPic || '', price: svc.yuan(p.unitPrice), quantity: p.quantity || 1 })),
        address: o.address && o.address.address ? { text: o.address.address, who: `${o.address.receiverName || ''} ${o.address.phone || ''}` } : null,
        total: svc.yuan(o.totalFee),
      })),
      total: res.total || 0,
    };
  },
  onCopy(e) { wx.setClipboardData({ data: String(e.currentTarget.dataset.id) }); },
});
