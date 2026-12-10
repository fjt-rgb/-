/** 选择成员加入分组壳页（逻辑在主包 components/offline-member-picker）：?kind=&pid=&name=；每次变更经 eventChannel 发 memberChange */
const { KINDS } = require('../../../components/offline-group/kinds');

Page({
  data: { kind: '', pid: '', name: '' },
  onLoad(q) {
    const kind = q.kind || 'device';
    this.setData({ kind, pid: q.pid || '', name: q.name ? decodeURIComponent(q.name) : '' });
    wx.setNavigationBarTitle({ title: `选择${(KINDS[kind] || {}).label || ''}` });
  },
  onChange(e) {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('memberChange', e.detail);
  },
  onPullDownRefresh() { const c = this.selectComponent('#m'); if (c) c.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { const c = this.selectComponent('#m'); if (c) c.loadMore(); },
});
