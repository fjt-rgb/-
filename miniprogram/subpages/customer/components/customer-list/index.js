/**
 * 客户列表（合并 taro-base pages/customer/customer-list 的 UserList 与 src/subpages/customer/customer-list）
 * scope=tab：搜索、时间段（近30日 / 近90日 / 自定义）、排序、标签筛选、多选（A14）、僵尸粉
 * scope=manage：复刻原版式 —— 筛选类型宫格卡（客户类型 / 添加渠道，filter-grid）、灰底搜索 + 排序、渠道 / 标签下拉、
 *   白卡列表、页脚「批量操作」→「编辑标签 / 取消编辑」（批量追加标签，C8）
 * 方法：reload() loadMore()（宿主转发下拉 / 触底）
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/customer');
const cnet = require('../../../../services/cnet');
const { getMe } = require('../../lib/me');
const { ADD_WAY_GRID, CHANNELS, BUILTIN_TYPES, ICON } = require('../../lib/consts');
const { dayStart, toTime, short } = require('../../lib/date');
const { openPage, go } = require('../../../../utils/nav');

const MANAGE_SORTS = [
  { label: '按添加人排序', value: 'wxCpCustomerFollower.userId' },
  { label: '按添加时间排序', value: 'createdTime' },
  { label: '按姓名排序', value: 'wxCpCustomer.name' },
];

Component({
  behaviors: [pagedList],
  options: { addGlobalClass: true },
  properties: {
    scope: { type: String, value: 'tab' },
    /** manage 入参：{memberType, shopId} */
    query: { type: Object, value: {} },
  },
  data: {
    ICON, ADD_WAY_GRID, me: '', sellerId: '', ready: false,
    nameLike: '',
    // tab
    range: 0, customStart: '', customEnd: '', rangeLabel: '自定义', showRange: false,
    sortField: 'createdTime', sortDir: 'desc', lost: false, tags: [],
    // 多选
    selecting: false, checkedMap: {}, checkedCount: 0,
    // manage
    gridTab: 0, gridTabs: ['客户类型', '添加渠道'], typeItems: BUILTIN_TYPES, memberType: '', addWay: '',
    channelIndex: 0, channels: CHANNELS, saving: false,
    emptyText: '暂无数据',
    // 原 Table 页脚「批量操作」图标
    BATCH_ICON: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png',
  },
  lifetimes: {
    detached() { clearTimeout(this.kwTimer); },
    async attached() {
      this.pageSize = 20;
      const q = this.data.query || {};
      this.setData({ memberType: q.memberType || '', sortField: 'createdTime' });
      try {
        const me = await getMe();
        this.me = me;
        this.setData({ me: me.openId, sellerId: me.sellerId, ready: true });
      } catch (e) { this.me = {}; this.setData({ ready: true }); }
      if (this.data.scope === 'manage') this.loadTypes();
      this.reload();
    },
  },
  methods: {
    /* ---------- 请求 ---------- */
    fetchPage({ pageNum, pageSize }) {
      const d = this.data;
      const p = { pageNum, pageSize, sort: `${d.sortField},${d.sortDir}` };
      if (d.nameLike) p.realNameLike = d.nameLike;
      if (d.tags.length) p.tagIds = d.tags.map((t) => t.id).join(',');
      const me = this.me || {};
      if (d.scope === 'tab') {
        if (d.range === 2 && d.customStart) {
          p.createdTimeGte = toTime(d.customStart);
          p.createdTimeLte = toTime(d.customEnd) + 864e5 - 1;
        } else {
          p.createdTimeGte = dayStart(d.range === 1 ? -90 : -30);
        }
        // 非管理员只看自己添加的；僵尸粉同样只看自己名下
        if (!me.isAdmin || d.lost) p.staffWxUserid = me.openId;
        if (d.lost) p.lost = 1;
      } else {
        p.status = 'ON';
        if (d.memberType) p.memberType = d.memberType;
        if (d.addWay !== '') p.addWay = d.addWay;
        if (d.query && d.query.shopId) p.shopIds = d.query.shopId;
        if (!me.isAdmin && me.openId) p.staffWxUserid = me.openId;
      }
      this.setData({ emptyText: this.emptyText() });
      return svc.listMembers(p, { silent: true });
    },
    /** 空状态按条件给文案 */
    emptyText() {
      const d = this.data;
      if (d.nameLike) return `没有找到「${d.nameLike}」相关的客户`;
      if (d.scope === 'tab') {
        const span = d.range === 2 && d.customStart ? '所选时间段' : (d.range === 1 ? '近 90 日' : '近 30 日');
        if (d.lost) return `${span}没有流失的好友`;
        if (d.tags.length) return `${span}没有带所选标签的好友`;
        return `${span}没有新增好友`;
      }
      return '暂无客户';
    },
    async _loadSafe(fn) {
      await fn.call(this);
      if (this.data.error) {
        wx.showToast({ title: '加载失败，下拉重试', icon: 'none' });
        if (this.data.list.length) this.setData({ error: '' }); // 保留已有数据
      }
    },
    refresh() { return this._loadSafe(this.reload); },
    more() { return this._loadSafe(this.loadMore); },
    async loadTypes() {
      try {
        const res = await cnet.listCustomerTypes();
        // 客户类型是 contents，名称字段为 title（原 typeList 取 item.title）
        const types = (res.data || []).filter((c) => c && (c.title || c.name)).map((c) => ({ label: c.title || c.name, value: c.id }));
        this.setData({ typeItems: types.concat(BUILTIN_TYPES) });
      } catch (e) { /* 保留内置 */ }
    },

    /* ---------- 公共筛选 ---------- */
    onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.refresh(); },
    /** manage 灰底搜索条：输入防抖 300ms，确认键立即搜 */
    onKwInput(e) {
      const kw = e.detail.value || '';
      clearTimeout(this.kwTimer);
      this.kwTimer = setTimeout(() => this.onSearch({ detail: { value: kw } }), 300);
    },
    onKwConfirm(e) { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: e.detail.value } }); },
    onKwClear() { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: '' } }); },
    async onTagFilter() {
      const picked = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=CUSTOMER_TAG&title=客户标签',
        { selected: this.data.tags, searchParams: { categoryCode: 'CUSTOMER_TAG' } }).catch(() => null);
      if (!picked) return;
      this.setData({ tags: picked.list || [] });
      this.refresh();
    },

    /* ---------- tab ---------- */
    onRange(e) {
      const i = Number(e.currentTarget.dataset.i);
      if (i === 2) { this.setData({ showRange: true }); return; }
      if (i === this.data.range) return;
      this.setData({ range: i, rangeLabel: '自定义' });
      this.refresh();
    },
    onRangeClose() { this.setData({ showRange: false }); },
    onRangeOk(e) {
      const { start, end } = e.detail;
      this.setData({ showRange: false, range: 2, customStart: start, customEnd: end, rangeLabel: `${short(start)}-${short(end)}` });
      this.refresh();
    },
    onSort() {
      const d = this.data;
      if (d.scope === 'manage') {
        wx.showActionSheet({
          itemList: MANAGE_SORTS.map((s) => `${s.label}${s.value === d.sortField ? (d.sortDir === 'asc' ? ' ↑' : ' ↓') : ''}`),
          success: ({ tapIndex }) => this.toggleSort(MANAGE_SORTS[tapIndex].value),
        });
        return;
      }
      const opts = [{ label: '添加时间', value: 'createdTime' }, { label: '修改时间', value: 'modifiedTime' }];
      wx.showActionSheet({
        itemList: opts.map((s) => `${s.label}${s.value === d.sortField ? (d.sortDir === 'asc' ? ' ↑' : ' ↓') : ''}`),
        success: ({ tapIndex }) => this.toggleSort(opts[tapIndex].value),
      });
    },
    /** 同项再点切升降 */
    toggleSort(field) {
      const d = this.data;
      const dir = field === d.sortField ? (d.sortDir === 'desc' ? 'asc' : 'desc') : 'desc';
      this.setData({ sortField: field, sortDir: dir });
      this.refresh();
    },
    onLost() {
      const lost = !this.data.lost;
      this.setData({ lost, sortField: lost ? 'modifiedTime' : 'createdTime', sortDir: 'desc' });
      this.refresh();
    },
    onSelectMode() { this.setData({ selecting: !this.data.selecting, checkedMap: {}, checkedCount: 0 }); },
    onCheck(e) {
      const id = e.detail.item.id;
      const map = { ...this.data.checkedMap };
      if (map[id]) delete map[id]; else map[id] = true;
      this.setData({ checkedMap: map, checkedCount: Object.keys(map).length });
    },
    onCheckAll() {
      const all = this.data.checkedCount === this.data.list.length && this.data.list.length > 0;
      const map = {};
      if (!all) this.data.list.forEach((m) => { map[m.id] = true; });
      this.setData({ checkedMap: map, checkedCount: Object.keys(map).length });
    },
    // A14：删除 / 转让本期提示「功能开发中」
    onTodo() { wx.showToast({ title: '功能开发中', icon: 'none' }); },
    onOpen(e) {
      const m = e.detail.item;
      const c = m.wxCpCustomer || {};
      go(`/subpages/customer/user-detail/index?id=${m.id}&externalUserId=${c.externalUserId || ''}&unionId=${m.thirdUnionId || c.unionId || ''}&userId=${(m.user && m.user.id) || ''}`);
    },

    /* ---------- manage ---------- */
    onGridTab(e) { this.setData({ gridTab: e.detail.index }); },
    /** filter-grid change {value, item}：按当前维度分发 */
    onGrid(e) { if (this.data.gridTab === 0) this.onType(e); else this.onWay(e); },
    onType(e) {
      const item = e.detail.item;
      this.setData({ memberType: item ? String(item.value) : '' });
      this.refresh();
    },
    onWay(e) {
      const item = e.detail.item;
      this.setData({ addWay: item ? String(item.value) : '', channelIndex: item ? CHANNELS.findIndex((c) => c.value === String(item.value)) : 0 });
      this.refresh();
    },
    onChannel(e) {
      const i = Number(e.detail.value);
      this.setData({ channelIndex: i, addWay: CHANNELS[i].value });
      this.refresh();
    },
    /** C8：批量编辑标签只开一次标签页，结果追加到全部选中客户 */
    async onBatchTags() {
      const ids = Object.keys(this.data.checkedMap);
      if (!ids.length) { wx.showToast({ title: '请勾选要批量操作的数据', icon: 'none' }); return; }
      const { confirm } = await wx.showModal({ title: '编辑标签提示', content: `确定要编辑${ids.length}条客户标签吗?` });
      if (!confirm) return;
      const picked = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=CUSTOMER_TAG&title=客户标签',
        { selected: [], searchParams: { categoryCode: 'CUSTOMER_TAG' } }).catch(() => null);
      const add = (picked && picked.list) || [];
      if (!add.length) return;
      this.setData({ saving: true });
      const rows = this.data.list.filter((m) => this.data.checkedMap[m.id]);
      let fail = 0;
      for (const m of rows) {
        const tags = (m.tags || []).slice();
        add.forEach((t) => { if (!tags.some((x) => x.id === t.id)) tags.push({ ...t, eid: t.id }); });
        try { await svc.putMember({ ...m, tags }, { silent: true }); } catch (e) { fail += 1; }
      }
      this.setData({ saving: false, selecting: false, checkedMap: {}, checkedCount: 0 });
      wx.showToast({ title: fail ? `${fail}条保存失败` : '编辑成功', icon: fail ? 'none' : 'success' });
      this.refresh();
    },
  },
});
