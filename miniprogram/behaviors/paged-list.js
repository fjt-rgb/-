/**
 * 分页列表行为：页面 / 组件混入后实现 fetchPage({pageNum, pageSize}) → {data, total}
 * data: list loading finished empty error
 * 方法：reload() loadMore()
 */
const { PAGE_SIZE } = require('../config/index');

module.exports = Behavior({
  data: { list: [], loading: false, finished: false, empty: false, error: '', pageNum: 1, total: 0 },
  methods: {
    async reload() {
      this._seq = (this._seq || 0) + 1;
      this.setData({ pageNum: 1, finished: false, empty: false, error: '' });
      await this._load(true, this._seq);
    },
    loadMore() {
      if (this.data.loading || this.data.finished) return Promise.resolve();
      return this._load(false, this._seq || 0);
    },
    async _load(reset, seq) {
      const pageSize = this.pageSize || PAGE_SIZE;
      const pageNum = reset ? 1 : this.data.pageNum;
      this.setData({ loading: true });
      try {
        const res = (await this.fetchPage({ pageNum, pageSize })) || {};
        if (seq !== this._seq && this._seq) return; // 过期请求丢弃（搜索 / 筛选快速切换）
        const rows = res.data || [];
        const list = reset ? rows : this.data.list.concat(rows);
        const total = res.total != null ? res.total : list.length;
        this.setData({
          list, total, pageNum: pageNum + 1, loading: false,
          finished: list.length >= total || rows.length < pageSize,
          empty: list.length === 0, error: '',
        });
      } catch (e) {
        this.setData({ loading: false, error: '加载失败，请稍后重试' });
      } finally {
        if (reset && wx.stopPullDownRefresh) wx.stopPullDownRefresh();
      }
    },
  },
});
