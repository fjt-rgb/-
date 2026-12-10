/**
 * 伙伴学堂（原 subpages/connect/connect-partners-school，标题统一 C12）
 * 搜索 titleLike + 排序（按添加时间 / 按权重，再点同项切升降序）；重构：开下拉刷新；占位沿用原「请输入名称」，筛选图标复刻原 Filter。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/connect');
const { go } = require('../../../utils/nav');

const SORTS = [{ value: 'createdTime', label: '按添加时间排序' }, { value: 'order', label: '按权重排序' }];

Page({
  behaviors: [pagedList],
  data: { sortField: 'order', sortDir: 'desc', sortLabel: '按权重排序' },
  pageSize: 10,
  onLoad(q) { this.catalogId = q.id; this.kw = ''; this.reload(); },
  async fetchPage({ pageNum, pageSize }) {
    const params = {
      pageNum, pageSize, catalogId: this.catalogId, type: 'SHOUTING', status: 'PUBLISHED',
      sort: `${this.data.sortField},${this.data.sortDir}`,
    };
    if (this.kw) params.titleLike = this.kw;
    const res = await svc.listContents(params, { silent: true });
    return { total: res.total, data: res.data || [] };
  },
  onSearch(e) { this.kw = e.detail.value; this.reload(); },
  onSort() {
    wx.showActionSheet({
      itemList: SORTS.map((s) => (s.value === this.data.sortField ? `${s.label}${this.data.sortDir === 'desc' ? ' ↓' : ' ↑'}` : s.label)),
      success: (r) => {
        const s = SORTS[r.tapIndex];
        const sortDir = s.value === this.data.sortField && this.data.sortDir === 'desc' ? 'asc' : 'desc';
        this.setData({ sortField: s.value, sortDir, sortLabel: s.label });
        this.reload();
      },
    });
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  onTap(e) { go(`/pages/guide/index?id=${e.currentTarget.dataset.id}`); },
});
