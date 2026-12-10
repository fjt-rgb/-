/**
 * 检查记录（原 subpages/equipment/equipment-inspection-record）：月 → 日时间轴
 * 重构：触底分页，取尽「没有更多了」；无记录空状态「还没有巡检记录」+「填写巡检」
 */
const pagedList = require('../../../behaviors/paged-list');
const equip = require('../../../services/equip');
const { go } = require('../../../utils/nav');
const { pad } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const { statusText, isBad } = require('../utils');

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const toDate = (v) => new Date(typeof v === 'string' ? v.replace(/-/g, '/') : v);

/** [{key, year, month, days:[{day, week, items}]}] */
function timeline(rows) {
  const now = new Date();
  const out = [];
  rows.forEach((r) => {
    const d = toDate(r.createdTime);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    let M = out[out.length - 1];
    if (!M || M.key !== key) { M = { key, year: d.getFullYear(), month: d.getMonth() + 1, days: [] }; out.push(M); }
    let D = M.days[M.days.length - 1];
    if (!D || D.dn !== d.getDate()) {
      const today = d.toDateString() === now.toDateString();
      D = { dn: d.getDate(), day: pad(d.getDate()), week: today ? '今天' : WEEK[d.getDay()], items: [] };
      M.days.push(D);
    }
    D.items.push({ id: r.id, title: `${r.name || '巡检'}·${statusText(r.status)}`, bad: isBad(r.status), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, who: (r.creator && r.creator.name) || '' });
  });
  return out;
}

Page({
  behaviors: [pagedList],
  data: { months: [], qy: isQy(), corpid: '', thisYear: new Date().getFullYear() },
  onLoad(q) {
    this.id = q.id || '';
    this.pageSize = 20;
    this.setData({ corpid: getSellerIdSync() || '' });
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const res = await equip.inspections.list({ deviceId: this.id, pageNum, pageSize }, { silent: true });
    const rows = res.data || [];
    this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
    this.setData({ months: timeline(this.rows) });
    return res;
  },
  onItem(e) { go(`/subpages/equipment/equipment-inspection-info/index?id=${e.currentTarget.dataset.id}`); },
  onInspect() { this.dirty = true; go(`/subpages/equipment/equipment-inspection/index?id=${this.id}`); },
});
