/**
 * 商家列表（原 subpages/stream/stream-seller-list）
 * 搜索 + 5 项排序（原版 type 固定 DEFAULT 分支）；四项统计（服务商显示伙伴数 / 客户数）；批量编辑标签（metadata.tags）。
 * 重构：恢复底栏批量入口；空状态「暂无数据」；支持 parentId（只列该上下游的下游商家）；白名单企业 id 读 config。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/stream');
const { sellerView, batch, batchToast, parse, isAdmin } = require('../utils');
const { go, openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');

// 原版 type 固定 'DEFAULT'，走的是 5 项排序分支（客户数 / 伙伴数两项只在服务商分支，不可达）
const SORTS = [
  { value: 'createdTime', label: '按添加时间排序' },
  { value: 'shopCount', label: '按门店数排序' },
  { value: 'memberCount', label: '按客户总数排序' },
  { value: 'yesterdayIncreaseCustomerCount', label: '按昨日新增排序' },
  { value: 'weekIncreaseCustomerCount', label: '按7日新增排序' },
];

Page({
  behaviors: [pagedList],
  data: { denied: false,
    icons: {
      tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
      exit: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
    },
    sortIdx: 0, sortDir: 'desc', sortLabel: SORTS[0].label, parentId: '', batchMode: false, checked: {}, checkedCount: 0 },
  pageSize: 20, // 原版 pageSize 20

  async onLoad(q) {
    this.kw = '';
    this.raws = {};
    this.setData({ parentId: q.parentId || '' });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (q.parentId) {
      wx.setNavigationBarTitle({ title: '下游商家' });
      try {
        const res = await svc.getSpace(q.parentId);
        this.actorIds = ((res.data || {}).actors || []).map((a) => a.companyId || a.id).filter(Boolean);
      } catch (e) { this.actorIds = []; }
    }
    this.reload();
  },
  onShow() { if (this.shown && !this.data.denied) this.reload(); this.shown = true; },

  async fetchPage({ pageNum, pageSize }) {
    if (this.data.parentId) return this.fetchActors(pageNum, pageSize);
    const s = SORTS[this.data.sortIdx];
    const params = { pageNum, pageSize, sort: `${s.value},${this.data.sortDir}` };
    if (this.kw) params.nameLike = this.kw;
    const res = await svc.listSellers(params, { silent: true });
    return { total: res.total, data: (res.data || []).map((x) => { this.raws[x.id] = x; return sellerView(x); }) };
  },
  /** 某上下游的下游商家：按 actors 逐个取详情（名称搜索在前端过滤） */
  async fetchActors(pageNum, pageSize) {
    const ids = this.actorIds || [];
    const keyword = this.kw;
    if (pageNum === 1 || !this.actorSearch || this.actorSearch.keyword !== keyword) {
      this.actorSearch = { keyword, offset: 0, matches: [] };
    }
    const search = this.actorSearch;
    const end = pageNum * pageSize;
    while (search.offset < ids.length && search.matches.length < end) {
      const batchIds = ids.slice(search.offset, search.offset + Math.min(8, end - search.matches.length));
      const rows = await Promise.all(batchIds.map((id) => svc.getSeller(id, { silent: true }).then((res) => res.data)));
      if (search !== this.actorSearch) return { total: 0, data: [] };
      search.offset += batchIds.length;
      rows.forEach((item) => {
        if (item && (!keyword || (item.name || '').includes(keyword))) {
          this.raws[item.id] = item;
          search.matches.push(sellerView(item));
        }
      });
    }
    return { total: search.matches.length + ids.length - search.offset, data: search.matches.slice(end - pageSize, end) };
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.reload(); },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },

  onSearch(e) { this.kw = e.detail.value; this.reload(); },
  onSort() {
    if (this.data.parentId) return;
    wx.showActionSheet({
      itemList: SORTS.map((s, i) => (i === this.data.sortIdx ? `${s.label} ${this.data.sortDir === 'desc' ? '↓' : '↑'}` : s.label)),
      success: (r) => {
        const same = r.tapIndex === this.data.sortIdx;
        this.setData({ sortIdx: r.tapIndex, sortDir: same && this.data.sortDir === 'desc' ? 'asc' : 'desc', sortLabel: SORTS[r.tapIndex].label });
        this.reload();
      },
    });
  },
  onOpen(e) {
    if (this.data.parentId) go(`/subpages/stream/stream-seller-detail/index?id=${e.detail.id}`);
    else go(`/subpages/customer/seller-detail/index?id=${e.detail.id}&role=DEFAULT`);
  },

  enterBatch() { this.setData({ batchMode: true, checked: {}, checkedCount: 0 }); },
  clearCheck() { this.setData({ checked: {}, checkedCount: 0 }); },
  exitBatch() { this.setData({ batchMode: false, checked: {}, checkedCount: 0 }); },
  onCheck(e) {
    const id = e.detail.id;
    const checked = { ...this.data.checked };
    if (checked[id]) delete checked[id]; else checked[id] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  checkAll() {
    const all = this.data.checkedCount === this.data.list.length && this.data.list.length > 0;
    const checked = {};
    if (!all) this.data.list.forEach((x) => { checked[x.id] = true; });
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  batchTags() {
    const ids = Object.keys(this.data.checked);
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    openPage('/compon/tag-picker/index?mode=flat&categoryCode=MERCHANT_TAG&title=选择商家标签', { selected: [], searchParams: { categoryCode: 'MERCHANT_TAG' } })
      .then(async (p) => {
        const tags = ((p && p.list) || []).map((t) => ({ id: t.id, name: t.name, metadata: { code: 'MERCHANT_TAG' } }));
        wx.showLoading({ title: '处理中', mask: true });
        const res = await batch(ids, (id) => {
          const raw = this.raws[id] || { id };
          const old = (parse((raw.metadata || {}).tags, []) || []).filter((t) => (t.metadata || {}).code !== 'MERCHANT_TAG');
          return svc.updateSeller({ ...raw, id, metadata: { ...(raw.metadata || {}), tags: JSON.stringify(old.concat(tags)) } });
        });
        wx.hideLoading();
        batchToast('编辑标签', res);
        this.exitBatch();
        this.reload();
      }).catch(() => {});
  },
});
