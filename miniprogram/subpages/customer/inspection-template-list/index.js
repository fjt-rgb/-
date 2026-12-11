/**
 * 客户群群发列表（原 src/subpages/customer/inspection-template-list）：mc/v1 tasks type=GROUP，10 条一页
 * 复刻原版式：白卡内灰底搜索 + 创建时间排序、分隔行（名称 / 创建人 ww-open-data / 日期）；底部「新增群发」
 * 去掉无详情的箭头（choose 时保留）、补空状态；choose=true 时点行经 eventChannel 回传 chooseOver{row}
 */
const pagedList = require('../../../behaviors/paged-list');
const cnet = require('../../../services/cnet');
const { getSellerId } = require('../../../utils/seller');
const { formatDate } = require('../../../utils/util');
const { go } = require('../../../utils/nav');
const { canManage } = require('../lib/me');

Page({
  behaviors: [pagedList],
  data: { denied: false, nameLike: '', sortDir: 'desc', choose: false, sellerId: '' },
  async onLoad(q) {
    this.pageSize = 10;
    this.setData({ choose: q.choose === 'true' });
    if (!(await canManage())) { this.setData({ denied: true }); return; }
    this.sellerId = await getSellerId().catch(() => '');
    this.setData({ sellerId: this.sellerId });
    this.reload();
  },
  onShow() { if (this.shown && !this.data.denied) this.reload(); this.shown = true; },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const p = { pageNum, pageSize, sellerId: this.sellerId, sort: `createdTime,${this.data.sortDir}` };
    if (this.data.nameLike) p.nameLike = this.data.nameLike;
    const res = await cnet.listGroupTasks(p, { silent: true });
    return { total: res.total, data: (res.data || []).map((t) => ({ ...t, _owner: (t.owner && (t.owner.nickName || t.owner.id)) || '', _date: formatDate(t.createdTime, 'YYYY/MM/DD') || '—' })) };
  },
  onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reload(); },
  /** 灰底搜索条：输入防抖 300ms，确认键立即搜 */
  onKwInput(e) {
    const kw = e.detail.value || '';
    clearTimeout(this.kwTimer);
    this.kwTimer = setTimeout(() => this.onSearch({ detail: { value: kw } }), 300);
  },
  onKwConfirm(e) { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: e.detail.value } }); },
  onKwClear() { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: '' } }); },
  onUnload() { clearTimeout(this.kwTimer); },
  onSort() {
    const d = this.data.sortDir;
    wx.showActionSheet({ itemList: [`按创建时间排序 ${d === 'asc' ? '↑' : '↓'}`], success: () => { this.setData({ sortDir: d === 'desc' ? 'asc' : 'desc' }); this.reload(); } });
  },
  onRow(e) {
    if (!this.data.choose) return;
    const row = this.data.list[e.currentTarget.dataset.i];
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('chooseOver', { row });
    wx.navigateBack();
  },
  onAdd() { go('/subpages/customer/customer-edit/index'); },
});
