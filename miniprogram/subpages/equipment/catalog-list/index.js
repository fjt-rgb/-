/** 分组管理壳页（逻辑在主包 components/offline-group，与门店号 / 设备共用）：?kind=&pid=&name= */
const { KINDS } = require('../../../components/offline-group/kinds');

Page({
  data: { kind: '', pid: '', name: '' },
  onLoad(q) {
    const kind = q.kind || 'device';
    const name = q.name ? decodeURIComponent(q.name) : '';
    this.setData({ kind, pid: q.pid || '', name });
    wx.setNavigationBarTitle({ title: name || (KINDS[kind] || {}).rootTitle || '分组' });
  },
  onPullDownRefresh() { const c = this.selectComponent('#g'); if (c) c.refresh(); else wx.stopPullDownRefresh(); },
  onReachBottom() { const c = this.selectComponent('#g'); if (c && this.data.pid) c.loadMore(); },
});
