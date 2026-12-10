/**
 * 裂变群链接列表（原 src/subpages/shop/shop-group-configuration）
 * 搜索 + 排序（按添加时间）；卡片：二维码、群名（群链接）+ 复制、状态、群链接、种子群、关联门店、时间、… · 编辑；批量回收
 * 重构：种子群名 / 门店名按 id 补查（原拉全量匹配）；「关闭」灰色；汇总批量结果
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/shop');
const { go } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');
const { R, isAdmin, summary, each } = require('../lib');

Page({
  behaviors: [pagedList],
  data: { denied: false, nameLike: '', sort: 'createdTime,desc', names: {}, batch: false, checked: {}, checkedCount: 0 },

  async onLoad() {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.cache = {};
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize, sort: this.data.sort };
    if (this.data.nameLike) params.nameLike = this.data.nameLike;
    const res = await svc.listJoinWays(params);
    const data = (res.data || []).map((it) => ({ ...svc.parseJoinWay(it), _time: formatDate(it.createdTime, 'YYYY-MM-DD HH:mm') }));
    this.fillNames(data);
    return { ...res, data };
  },
  /** 按 id 补查种子群名与门店名（会话内缓存） */
  fillNames(rows) {
    const want = [];
    rows.forEach((r) => {
      if (r.chatId && !(`g${r.chatId}` in this.cache)) want.push(['g', r.chatId]);
      if (r.shopId && !(`s${r.shopId}` in this.cache)) want.push(['s', r.shopId]);
    });
    want.forEach(([t, id]) => {
      this.cache[`${t}${id}`] = '';
      const p = t === 'g' ? svc.getActivity(id) : svc.get(id, '', { silent: true });
      p.then((r) => { this.setData({ [`names.${t}${id}`]: (r.data && (r.data.name || r.data.title)) || '-' }); })
        .catch(() => this.setData({ [`names.${t}${id}`]: '-' }));
    });
  },

  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.reload(); },
  onSort() {
    const asc = this.data.sort === 'createdTime,asc';
    wx.showActionSheet({
      itemList: [`按添加时间排序${asc ? ' ↑' : ' ↓'}`],
      success: () => { this.setData({ sort: asc ? 'createdTime,desc' : 'createdTime,asc' }); this.reload(); },
    });
  },
  onCopy(e) {
    const link = e.currentTarget.dataset.link;
    if (!link) { toast('暂无链接'); return; }
    wx.setClipboardData({ data: link, success: () => toast('链接已复制', 'success') });
  },
  onPreview(e) { const u = e.currentTarget.dataset.url; if (u) wx.previewImage({ urls: [u] }); },
  onCard(e) {
    if (!this.data.batch) return;
    const it = this.data.list[e.currentTarget.dataset.i];
    const on = !this.data.checked[it.id];
    this.setData({ [`checked.${it.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
  },
  onEdit(e) { this.dirty = true; go(`${R.joinWayForm}?id=${this.data.list[e.currentTarget.dataset.i].id}`); },
  onAdd() { this.dirty = true; go(R.joinWayForm); },
  onMore(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    wx.showActionSheet({
      itemList: ['删除'],
      success: async () => {
        if (!(await confirm('确定要删除该群链接吗?', '删除提示'))) return;
        wx.showLoading({ title: '删除中...', mask: true });
        try { await svc.deleteJoinWay(it.id); wx.hideLoading(); toast('删除成功', 'success'); this.reload(); } catch (err) { wx.hideLoading(); }
      },
    });
  },
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onBatchCancel() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  async onBatchRemove() {
    const ids = Object.keys(this.data.checked).filter((k) => this.data.checked[k]);
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}个裂变群链接吗?`, '回收提示'))) return;
    wx.showLoading({ title: '删除中...', mask: true });
    const results = await each(ids, (id) => svc.deleteJoinWay(id, { silent: true }));
    wx.hideLoading();
    summary(results, '删除成功');
    this.onBatchCancel();
    this.reload();
  },
});
