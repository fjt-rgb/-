/**
 * 分页列表行为：页面 / 组件混入后实现 fetchPage({pageNum, pageSize}) → {data, total}
 * data: list loading finished empty error
 * 方法：reload() loadMore()
 * 可选钩子：onListTotal(total) —— 第 1 页加载成功后调用（如把总数写进导航标题「素材（12）」）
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
      if (this.data.error && this.data.pageNum === 1) return this.reload();
      return this._load(false, this._seq || 0);
    },
    async _load(reset, seq) {
      const pageSize = this.pageSize || PAGE_SIZE;
      const pageNum = reset ? 1 : this.data.pageNum;
      this.setData({ loading: true, error: '' });
      try {
        const res = (await this.fetchPage({ pageNum, pageSize })) || {};
        if (seq !== this._seq && this._seq) return; // 过期请求丢弃（搜索 / 筛选快速切换）
        const rows = res.data || [];
        const base = reset ? 0 : this.data.list.length;
        const len = base + rows.length;
        const total = res.total != null ? res.total : len;
        const patch = {
          total, pageNum: pageNum + 1, loading: false,
          finished: len >= total || rows.length < pageSize,
          empty: len === 0, error: '',
        };
        // 翻页只传新增的行（list[i] 路径），不把整表重新传给视图层
        if (reset) patch.list = rows;
        else rows.forEach((r, i) => { patch[`list[${base + i}]`] = r; });
        this.setData(patch);
        if (reset && typeof this.onListTotal === 'function') this.onListTotal(total);
      } catch (e) {
        if (seq !== (this._seq || 0)) return;
        this.setData({ loading: false, error: '加载失败，请稍后重试' });
      } finally {
        if (reset && seq === this._seq && wx.stopPullDownRefresh) wx.stopPullDownRefresh();
      }
    },
  },
});
