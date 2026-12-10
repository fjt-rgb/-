/**
 * 订单详情（原 pages/subpackage/transaction/transaction-detail，InfoPage 青色）：订单 Tab · 管理 Tab
 * 重构：单条接口（D3）；加载骨架、不存在时「订单不存在或无权查看」；门店名取 shopName、支付时间取支付记录；
 *       汇付单号有字段才显示；交易标签显示并保存 TRANSACTION_TAG（保存接口 D3）；动态按 VINCI_TC_ORDER + 订单 id；
 *       「交易分组管理」未做前隐藏；电话只显示脱敏值；页面内校验管理员
 */
const svc = require('../../../../services/trade');
const { go, openPage } = require('../../../../utils/nav');
const { toast, formatDate } = require('../../../../utils/util');
const { getStaffPosition } = require('../../../../utils/seller');

const ICON_PAID = 'https://feibingassets.cdn.bcebos.com/icon/%E5%B7%B2%E6%94%AF%E4%BB%98.svg';
const ICON_OTHER = 'https://feibingassets.cdn.bcebos.com/icon/%E5%8F%96%E6%B6%88.svg';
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
    this.load();
    this.loadTrends();
  },
  onPullDownRefresh() { Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.get(this.data.id, { silent: true });
      const o = res.data;
      if (!o || !o.id) { this.setData({ state: 'missing' }); return; }
      this.raw = o;
      const meta = svc.parseJSON(o.metadata, {}) || {};
      const custom = svc.parseJSON(meta.customField, {}) || {};
      const pay = (o.payments || []).find((p) => p.paidTime || p.payTime || p.createdTime) || {};
      const payTime = pay.paidTime || pay.payTime || pay.createdTime;
      const hfNo = pay.hfSeqId || pay.outTradeNo || pay.tradeNo || '';
      const tags = (o.tags || []).filter((t) => !t.metadata || !t.metadata.code || t.metadata.code === 'TRANSACTION_TAG');
      const items = (o.items || []).map((it, i) => ({ k: i, name: it.productName || '--', quantity: it.quantity || 1, price: svc.yuan(it.unitPrice) }));
      const statusName = o.statusName || svc.statusName(o.status);
      this.setData({
        state: 'ready',
        d: {
          title: `订单号:${o.id}`,
          statusName,
          icon: Number(o.status) === 21 || Number(o.status) === 20 ? ICON_PAID : ICON_OTHER,
          items,
          count: items.length,
          total: svc.yuan(o.totalFee),
          discount: svc.yuan((Number(o.totalFee) || 0) - (Number(o.realFee) || 0)),
          real: svc.yuan(o.realFee),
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
      const gone = e && (e.statusCode === 404 || e.statusCode === 403 || /404$/.test(String(e.code || '')));
      this.setData({ state: this.raw ? 'ready' : (gone ? 'missing' : 'error') });
    }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints(this.data.id, { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=TRANSACTION_TAG&title=${encodeURIComponent('选择交易标签')}`, { selected: this.tags || [] }).catch(() => null);
    if (!r) return;
    const picked = (r.list || []).map((t) => ({ ...t, eid: t.eid || t.id, metadata: { ...(t.metadata || {}), code: 'TRANSACTION_TAG' } }));
    // 订单上其它类型的标签原样保留（同老版 onClickOrderTag 保留分级 / GROUP_TAG），只替换交易标签
    const others = ((this.raw && this.raw.tags) || []).filter((t) => !this.tags.includes(t));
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
