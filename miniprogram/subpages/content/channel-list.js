/**
 * 频道列表（原 src/subpages/channel/channel-list-new）：频道分组（CHANNEL_GROUPING_MANAGE，metadata 为 {频道id: 频道JSON}）+ 未分组频道
 * 重构：首次为空时初始化「飞冰星图」分组与 13 个系统频道——本地锁 + 写入前复查，避免重复初始化（D8）；
 * 系统频道（后端标记优先，名单兜底）禁改禁删
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { go, openPage } = require('../../utils/nav');

let initing = false;

Page({
  data: { denied: false, loading: true, error: '', groups: [], ungrouped: [], fold: {}, icon: C.CHANNEL_ICON, total: 0 },

  async onLoad() {
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },
  onShow() { if (this._dirty && !this.data.denied) { this._dirty = false; this.load(); } },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load().finally(() => wx.stopPullDownRefresh()); },

  async fetchAll() {
    const [g, ch] = await Promise.all([svc.listCatalogs('CHANNEL_GROUPING_MANAGE'), svc.listCatalogs('CONTENT_CHANNEL_MANAGE')]);
    return { groups: g.data || [], channels: (ch.data || []).filter((c) => !c.parentId || Number(c.level || 1) === 1) };
  },

  async load() {
    this.setData({ error: '' });
    try {
      let { groups, channels } = await this.fetchAll();
      if (!groups.length && !channels.length) ({ groups, channels } = await this.initChannels());
      this.apply(groups, channels);
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  /** 初始化系统频道：本地锁 + 写入前复查 */
  async initChannels() {
    if (initing) return { groups: [], channels: [] };
    initing = true;
    try {
      const again = await this.fetchAll();
      if (again.groups.length || again.channels.length) return again;
      const created = [];
      for (const ch of C.INIT_CHANNELS) {
        const res = await svc.createCatalog({ ...ch, level: 1 });
        if (res && res.data) created.push(res.data);
      }
      const map = {};
      created.forEach((c) => { map[c.id] = JSON.stringify(c); });
      await svc.createCatalog({ name: '飞冰星图', type: 'CHANNEL_GROUPING_MANAGE', metadata: map });
      return this.fetchAll();
    } finally {
      initing = false;
    }
  },

  apply(groups, channels) {
    const byId = {};
    channels.forEach((c) => { byId[c.id] = c; });
    const grouped = new Set();
    const decorate = (c) => ({ id: c.id, name: c.name, description: c.description || '', cover: (c.metadata && c.metadata.cover) || '', system: C.isSystemChannel(c) });
    const gs = groups.map((g) => {
      const items = Object.keys(g.metadata || {}).map((id) => {
        grouped.add(id);
        return byId[id] || C.safeParse(g.metadata[id], null);
      }).filter((c) => c && c.id && byId[c.id]).map(decorate);
      return { id: g.id, name: g.name, items };
    });
    const ungrouped = channels.filter((c) => !grouped.has(c.id)).map(decorate);
    this.setData({ loading: false, groups: gs, ungrouped, total: channels.length });
  },

  toggle(e) {
    const { id } = e.currentTarget.dataset;
    this.setData({ [`fold.${id}`]: !this.data.fold[id] });
  },
  onItem(e) { this._dirty = true; go(`/subpages/content/channel-node?id=${e.currentTarget.dataset.id}`); },
  onAdd() { openPage('/subpages/content/channel-form', undefined, 'saved').then(() => this.load()); },
  onGroups() { this._dirty = true; go('/subpages/content/group-manage?kind=channel'); },
});
