/**
 * 订单详情（原 pages/subpackage/transaction/transaction-detail，InfoPage 青色）：订单 Tab · 管理 Tab
 * 重构：单条接口（D3）；加载骨架、不存在时「订单不存在或无权查看」；门店名取 shopName、支付时间取支付记录；
 *       汇付单号有字段才显示；交易标签显示并保存 TRANSACTION_TAG（保存接口 D3）；动态按 VINCI_TC_ORDER + 订单 id；
 *       「交易分组管理」未做前隐藏；电话只显示脱敏值；页面内校验管理员
 */
const svc = require('../../../../services/trade');
const { go, openPage } = require('../../../../utils/nav');
const { toast, formatDate, toDate } = require('../../../../utils/util');

function paymentOf(order) {
  if (![20, 21].includes(Number(order.status)) || !Array.isArray(order.payments)) return {};
  let latest = 0;
  let selected = {};
  for (const payment of order.payments) {
    if (!payment || /^(failed?|cancelled|canceled|closed|pending|unpaid)$/i.test(payment.status)) continue;
    const time = payment.paidTime || payment.payTime;
    if (!time) continue;
    const timestamp = toDate(time).getTime();
    if (timestamp > latest) {
      latest = timestamp;
      selected = payment;
    }
  }
  return selected;
}

function amount(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  return Number.isSafeInteger(Number(value)) ? Number(value) : null;
}
const { getStaffPosition } = require('../../../../utils/seller');

const ICON_PAID = 'https://feibingassets.cdn.bcebos.com/icon/%E5%B7%B2%E6%94%AF%E4%BB%98.svg';
const ICON_OTHER = 'https://feibingassets.cdn.bcebos.com/icon/%E5%8F%96%E6%B6%88.svg';
const ICON_PENDING = '/assets/icons/manage/trade.svg';
const mask = (p) => (p && String(p).length >= 7 ? `${String(p).slice(0, 3)}****${String(p).slice(-4)}` : (p || '-'));

Page({
  data: {
    allowed: true,
    state: 'loading',
    id: '',
    tab: 0,
    tabs: [
      { title: '订单', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    d: {},
    trends: [], trendsLoading: true, trendsError: false,
  },

  async onLoad(q) {
    this.setData({ id: q.id || '' });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.authorized = true;
    this.load();
    this.loadTrends();
  },
  onPullDownRefresh() { Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh()); },

  showMissing() {
    this.raw = null;
    this.tags = [];
    this.trendsRequest = null;
    this.setData({ state: 'missing', d: {}, trends: [], trendsLoading: false, trendsError: false });
  },
  async load() {
    if (!this.authorized) return;
    const request = this.detailRequest = {};
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.get(this.data.id, { silent: true });
      if (request !== this.detailRequest) return;
      const o = res.data;
      if (!o || !o.id) { this.showMissing(); return; }
      this.raw = o;
      const meta = svc.parseJSON(o.metadata, {}) || {};
      const custom = svc.parseJSON(meta.customField, {}) || {};
      const pay = paymentOf(o);
      const payTime = pay.paidTime || pay.payTime;
      const hfNo = pay.hfSeqId || pay.outTradeNo || pay.tradeNo || '';
      const tags = svc.orderTags(o).filter(svc.isTradeTag);
      const total = amount(o.totalFee);
      const real = amount(o.realFee);
      const items = (o.items || []).map((it, i) => ({ k: i, name: it.productName || '--', quantity: it.quantity == null ? 1 : it.quantity, price: svc.yuan(it.unitPrice) }));
      const statusName = o.statusName || svc.statusName(o.status);
      this.setData({
        state: 'ready',
        d: {
          title: `订单号:${o.id}`,
          statusName,
          icon: Number(o.status) === 21 || Number(o.status) === 20 ? ICON_PAID : (Number(o.status) === 10 ? ICON_PENDING : ICON_OTHER),
          items,
          count: items.length,
          total: total === null ? '—' : svc.yuan(total),
          discount: total === null || real === null ? '—' : svc.yuan(total - real),
          real: real === null ? '—' : svc.yuan(real),
          buyerName: o.buyerName || '-',
          remark: custom['姓名'] || '-',
          phone: custom['电话'] ? mask(custom['电话']) : '-',
          buyerId: o.buyerId || '-',
          hfNo,
          shopName: o.shopName || '-',
          created: formatDate(o.createdTime, 'YYYY-MM-DD HH:mm:ss') || '-',
          payTime: formatDate(payTime, 'YYYY-MM-DD HH:mm:ss') || '-',
          source: o.sourceName || '-',
          tags: tags.map((t) => t.name),
        },
      });
      this.tags = tags;
    } catch (e) {
      // 订单不存在：后端回 HTTP 200 + code 20801404（「订单不存在」），也可能是 404 / 403
      if (request !== this.detailRequest) return;
      const gone = e && (e.statusCode === 404 || e.statusCode === 403 || String(e.code) === '20801404');
      if (gone) this.showMissing();
      else if (this.raw) toast('刷新失败，显示上次订单信息');
      else this.setData({ state: 'error' });
    }
  },
  async loadTrends() {
    if (!this.authorized) return;
    const request = this.trendsRequest = {};
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints(this.data.id, { silent: true });
      if (request !== this.trendsRequest) return;
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (error) { if (request === this.trendsRequest) this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  async onTags() {
    if (!this.raw || this.data.state !== 'ready') return;
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=TRANSACTION_TAG&title=${encodeURIComponent('选择交易标签')}`, { selected: this.tags || [] }).catch(() => null);
    if (!r || !this.raw || this.data.state !== 'ready') return;
    const picked = (r.list || []).map((t) => ({ ...t, eid: t.eid || t.id, metadata: { ...(t.metadata || {}), code: 'TRANSACTION_TAG' } }));
    // 订单上其它类型的标签原样保留（同老版 onClickOrderTag 保留分级 / GROUP_TAG），只替换交易标签
    const others = svc.orderTags(this.raw).filter((tag) => !svc.isTradeTag(tag));
    const tags = [...others, ...picked];
    try {
      await svc.saveTags(this.raw, tags); // D3：保存接口待确认
      toast('修改标签成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  onTagManage() { go('/pages/subpackage/tag/tag-list/index?type=TRANSACTION_TAG'); },
  onAllTrends() { go(`/compon/trends-list/index?targetType=VINCI_TC_ORDER&id=${this.data.id}`); },
});
