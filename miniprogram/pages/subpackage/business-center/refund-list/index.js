/**
 * 退款管理（原 business-center/refund-list）：只读列表（A26）
 * 重构：去掉门店类型 / 标签下拉，改按状态筛选；点卡片弹「开发中」（原跳未注册的 refund-detail）；分页游标在实例。
 */
const pagedList = require('../../../../behaviors/paged-list');
const biz = require('../../../../services/biz');
const { guardAdmin, notice } = require('../../../../services/ent');

/**
 * PUBLISHED 同意 · TRASHED 拒绝 · 其它 审核中。审核中按 UNPUBLISHED 筛：老版列表请求不带 status（无状态筛选），
 * 但老版 getTypeFn 的状态表写明 UNPUBLISHED=待审核 / PUBLISHED=同意退款 / TRASHED=拒绝退款（refund-list/index.tsx:178-184），D29 待后端确认
 */
const FILTERS = [{ label: '全部', status: '' }, { label: '审核中', status: 'UNPUBLISHED' }, { label: '同意退款', status: 'PUBLISHED' }, { label: '拒绝退款', status: 'TRASHED' }];

Page({
  behaviors: [pagedList],
  data: { filterItems: FILTERS.map((f) => f.label), filter: 0, keyword: '' },
  pageSize: 20,
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) {
    return biz.listRefunds({ status: FILTERS[this.data.filter].status, nameLike: this.data.keyword, pageNum, pageSize });
  },
  onFilter(e) { this.setData({ filter: e.detail.index }); this.reload(); },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },
  onItem() { notice(); },
});
