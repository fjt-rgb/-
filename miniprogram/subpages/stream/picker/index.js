/**
 * 选择页（合并原 group-select-list + template-select-list）
 * kind=streamGroup（单选分组，末行「不选择分组」）| stream（选上下游）| seller（选商家）；mode=single|multi
 * init: { selected: [对象或 id] }；确定一次回传 picked{items, added, removed}（原点「加」立即回传、事件名不一）。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/stream');
const { loadTypeMap, streamView, sellerView, isAdmin } = require('../utils');
const { onInit, emitBack } = require('../../../utils/nav');

const TITLES = { streamGroup: '选择分组', stream: '选择上下游', seller: '选择商家' };

Page({
  behaviors: [pagedList],
  data: { denied: false, title: '选择上下游', kind: 'stream', mode: 'multi', checked: {}, count: 0, groups: [], groupState: 'loading' },
  pageSize: 20,

  onLoad(q) {
    const kind = TITLES[q.kind] ? q.kind : 'stream';
    const mode = q.mode === 'single' || kind === 'streamGroup' ? 'single' : 'multi';
    this.setData({ kind, mode, title: TITLES[kind] });
    this.gate = isAdmin().then((ok) => { if (!ok) this.setData({ denied: true }); return ok; });
    this.kw = '';
    this.picked = {};
    this.initialIds = [];
    let gotInit = false;
    onInit(this, (init) => {
      gotInit = true;
      const sel = (init && init.selected) || [];
      const checked = {};
      sel.forEach((s) => {
        const id = typeof s === 'string' ? s : s && s.id;
        if (!id) return;
        checked[id] = true;
        this.picked[id] = typeof s === 'string' ? { id } : s;
      });
      this.initialIds = Object.keys(checked);
      this.setData({ checked, count: this.initialIds.length });
      this.start();
    });
    // 无 init（直接打开）也能用
    setTimeout(() => { if (!gotInit) this.start(); }, 50);
  },

  async start() {
    if (this.started) return;
    this.started = true;
    if (!(await this.gate)) return;
    if (this.data.kind === 'streamGroup') { this.loadGroups(); return; }
    if (this.data.kind === 'stream') this.typeMap = (await loadTypeMap().catch(() => ({ map: {} }))).map;
    this.reload();
  },

  async loadGroups() {
    try {
      const res = await svc.listCatalogs('STREAM');
      this.setData({ groups: res.data || [], groupState: 'ready' });
    } catch (e) { this.setData({ groupState: 'error' }); }
  },

  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize };
    if (this.kw) params.nameLike = this.kw;
    if (this.data.kind === 'stream') {
      const res = await svc.listSpaces(params, { silent: true });
      return { total: res.total, data: (res.data || []).map((s) => { this.cache(s); return streamView(s, this.typeMap); }) };
    }
    // 原 template-select-list?type=SELLER 只列普通商户（type=DEFAULT）
    const res = await svc.listSellers({ ...params, sort: 'createdTime,desc', type: 'DEFAULT' }, { silent: true });
    return { total: res.total, data: (res.data || []).map((s) => { this.cache(s); return sellerView(s); }) };
  },
  cache(s) { this.raws = this.raws || {}; this.raws[s.id] = s; },

  onSearch(e) { this.kw = e.detail.value; this.reload(); },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } if (this.data.kind === 'streamGroup') this.loadGroups().finally(() => wx.stopPullDownRefresh()); else this.reload(); },
  onReachBottom() { if (this.data.kind !== 'streamGroup' && !this.data.denied) this.loadMore(); },

  toggle(id, obj) {
    const checked = { ...this.data.checked };
    if (this.data.mode === 'single') {
      const on = !checked[id];
      Object.keys(checked).forEach((k) => { delete checked[k]; });
      this.picked = {};
      if (on && id) { checked[id] = true; this.picked[id] = obj; }
    } else if (checked[id]) {
      delete checked[id]; delete this.picked[id];
    } else {
      checked[id] = true; this.picked[id] = obj;
    }
    this.setData({ checked, count: Object.keys(checked).length });
  },
  onCheck(e) { const id = e.detail.id; this.toggle(id, (this.raws && this.raws[id]) || { id }); },
  onGroupTap(e) { const g = this.data.groups[e.currentTarget.dataset.i]; this.toggle(g.id, g); },
  onNoGroup() { this.setData({ checked: {}, count: 0 }); this.picked = {}; this.onConfirm(); },

  onCancel() { wx.navigateBack(); },
  onConfirm() {
    const ids = Object.keys(this.data.checked);
    const items = ids.map((id) => this.picked[id] || { id });
    const added = items.filter((it) => !this.initialIds.includes(it.id));
    const removed = this.initialIds.filter((id) => !ids.includes(id));
    emitBack(this, { items, added, removed });
  },
});
