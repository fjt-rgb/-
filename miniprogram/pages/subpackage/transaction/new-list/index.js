/**
 * 订单列表（原 pages/subpackage/transaction/new-list）：?shopId=
 * 重构：走统一请求层，失败显示错误态；搜索（订单号 / 商品名）、排序、交易标签 TRANSACTION_TAG 都进请求；
 *       数量显示 quantity、商品图取 goodsPic、金额统一 ¥0.00；批量能力未做前隐藏「批量操作」；
 *       空状态「暂无 X 的订单」+「查看全部状态」；页面内校验管理员
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/trade');
const { go, openPage } = require('../../../../utils/nav');
const { formatDate } = require('../../../../utils/util');
const { getStaffPosition } = require('../../../../utils/seller');

const GOODS_IMG = 'https://fbbc.cdn.bcebos.com/20250208/f1e7aaeb3fd34848abc9c0e34a71fc09.jpg';
const SHOP_IMG = 'https://fbbc.cdn.bcebos.com/20241203/2b136c0303d54a66ad395214ce50d75f.png';

Page({
  behaviors: [pagedList],
  data: {
    allowed: true,
    nameLike: '',
    statusNames: svc.STATUS.map((s) => s.name),
    statusIdx: 0,
    sortAsc: false,
    tagText: '不限标签',
    shopImg: SHOP_IMG,
  },

  async onLoad(q) {
    this.shopId = q.shopId || '';
    this.orderDay = /^\d{4}-\d{2}-\d{2}$/.test(q.day || '') && Number.isFinite(Date.parse(q.day)) ? q.day : '';
    this.tags = [];
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    this.reload();
  },
  /** 从详情返回重拉（原 useDidShow 每次重拉；详情里可改交易标签） */
  onShow() { if (this.backFromDetail) { this.backFromDetail = false; this.reload(); } },
  onPullDownRefresh() { if (this.data.allowed) this.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { if (this.data.allowed && !this.data.error) this.loadMore(); },
  applyFilters(patch) {
    this.setData({ ...patch, list: [], total: 0 });
    wx.setNavigationBarTitle({ title: '订单列表' });
    return this.reload();
  },

  /** G9：总数写进导航标题「订单列表（N）」（不加计数行），随筛选刷新 */
  onListTotal(total) { wx.setNavigationBarTitle({ title: `${this.orderDay ? this.orderDay + ' 订单' : '订单列表'}（${total}）` }); },
  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize, sort: `createdTime,${this.data.sortAsc ? 'asc' : 'desc'}` };
    if (this.orderDay) Object.assign(params, svc.orderDayRange(this.orderDay));
    const status = svc.STATUS[this.data.statusIdx].value;
    if (status !== '') params.status = status;
    if (this.shopId) params.shopId = this.shopId;
    if (this.data.nameLike) params.nameLike = this.data.nameLike;
    if (this.tags.length) {
      if (pageNum === 1 || !this.taggedOrders) {
        const { pageNum: ignoredPage, pageSize: ignoredSize, ...criteria } = params;
        this.taggedOrders = svc.listTagged(criteria, this.tags, { silent: true });
      }
      const matched = await this.taggedOrders;
      const start = (pageNum - 1) * pageSize;
      return { data: matched.slice(start, start + pageSize).map(this.decorate), total: matched.length };
    }
    const res = await svc.list(params, { silent: true });
    return { data: (res.data || []).map(this.decorate), total: res.total || 0 };
  },
  decorate(o) {
    return {
      id: o.id,
      shopName: o.shopName || '-',
      statusName: o.statusName || svc.statusName(o.status),
      items: (o.items || []).map((it, i) => ({
        k: `${it.productId || ''}${i}`, name: it.productName || '--', img: it.goodsPic || GOODS_IMG,
        price: svc.yuan(it.unitPrice), quantity: it.quantity == null ? 1 : it.quantity,
      })),
      tags: svc.orderTags(o).filter(svc.isTradeTag).map((tag) => tag.name).filter(Boolean),
      time: formatDate(o.createdTime, 'YYYY/MM/DD HH:mm'),
      total: o.totalFee == null || String(o.totalFee).trim() === '' || !Number.isSafeInteger(Number(o.totalFee)) ? '—' : '¥' + svc.yuan(o.totalFee),
    };
  },

  onSearch(event) { return this.applyFilters({ nameLike: event.detail.value }); },
  onSort() {
    wx.showActionSheet({
      itemList: [`创建时间${this.data.sortAsc ? '（升序）' : '（降序）'}`, '切换为' + (this.data.sortAsc ? '降序' : '升序')],
      success: ({ tapIndex }) => { if (tapIndex === 1) this.applyFilters({ sortAsc: !this.data.sortAsc }); },
    });
  },
  onStatus(event) { return this.applyFilters({ statusIdx: Number(event.detail.value) }); },
  onAllStatus() { return this.applyFilters({ statusIdx: 0 }); },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=TRANSACTION_TAG&title=${encodeURIComponent('选择交易标签')}`, { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    const n = this.tags.length;
    return this.applyFilters({ tagText: !n ? '不限标签' : (n > 1 ? `${this.tags[0].name} 等${n}个标签` : this.tags[0].name) });
  },
  onOpen(e) { this.backFromDetail = true; go(`/pages/subpackage/transaction/transaction-detail/index?id=${e.currentTarget.dataset.id}`); },
});
