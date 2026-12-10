/** 行单选壳页（逻辑在主包 components/offline-pick-list）：?kind=&selected=；点行 emitBack picked(row) */
const { PICKS } = require('../../../components/offline-group/kinds');
const { emitBack } = require('../../../utils/nav');

Page({
  data: { kind: '', selected: '' },
  onLoad(q) {
    const kind = q.kind || '';
    this.setData({ kind, selected: q.selected ? decodeURIComponent(q.selected) : '' });
    wx.setNavigationBarTitle({ title: (PICKS[kind] || {}).title || '请选择' });
  },
  onPick(e) { emitBack(this, e.detail.row); },
});
