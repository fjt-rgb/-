/**
 * 本节点通用选择页（合并 source-select-list · source-content-select · 各分组「选择」弹层）
 * ?kind=material|space|channel|group &mode=single|multi &catalogType=（group 用）
 * init {selected: [id], items?: [完整对象]} → emit picked {added: [id], removed: [id], items: [已选对象]}
 * 重构：一个页面支撑素材 / 内容库 / 频道 / 分组选择；已选回显；移除已有项二次确认
 * G5：nav-header 青色头、行首勾选（原行右「加X / 已添加」胶囊）；移除确认挪到「确定」时统一弹一次
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { onInit, emitBack } = require('../../utils/nav');

const KINDS = {
  material: { title: '选择素材', paged: true, search: '请输入素材名称', noun: '素材', rmText: '移除后，该素材将不会展示' },
  space: { title: '选择内容库', paged: true, search: '请输入内容库名称', noun: '内容库', rmText: '移除后，该内容库将不会展示' },
  channel: { title: '选择频道', paged: false, search: '请输入频道名称', noun: '频道', rmText: '移除后，该频道将不会展示' },
  group: { title: '选择分组', paged: false, search: '' },
};

Page({
  behaviors: [pagedList],
  data: { denied: false, kind: 'material', mode: 'multi', meta: KINDS.material, keyword: '', checked: {}, count: 0, customTypes: [], icon: C.GROUP_ICON },

  async onLoad(query) {
    const kind = KINDS[query.kind] ? query.kind : 'material';
    this.catalogType = query.catalogType || 'FILE_GROUP_MANAGE';
    this.initial = [];
    this.pool = {};
    this.setData({ kind, mode: query.mode === 'single' ? 'single' : 'multi', meta: KINDS[kind] });
    onInit(this, (init) => {
      const selected = (init && init.selected) || [];
      (init && init.items || []).forEach((it) => { if (it && it.id) this.pool[it.id] = it; });
      this.initial = selected.slice();
      const checked = {};
      selected.forEach((id) => { checked[id] = true; });
      this.setData({ checked, count: selected.length });
    });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    if (kind === 'material') {
      const custom = await svc.listCustomTypes('FILE_TYPETWO_MANAGE').catch(() => []);
      this.setData({ customTypes: custom.map((t) => ({ id: t.id, title: t.title })) });
    }
    this.reload();
  },
  onReachBottom() { if (!this.data.denied) this.loadMore(); },

  fetchPage({ pageNum, pageSize }) {
    const { kind, keyword } = this.data;
    const done = (rows, total) => {
      rows.forEach((r) => { this.pool[r.id] = r; });
      return { total, data: rows.map((r) => this.view(r)) };
    };
    if (kind === 'material') {
      return svc.listMaterials({ pageNum, pageSize, ...(keyword ? { titleLike: keyword } : {}) }).then((r) => done(r.data || [], r.total));
    }
    if (kind === 'space') {
      return svc.listSpaces({ pageNum, pageSize, ...(keyword ? { titleLike: keyword } : {}) }).then((r) => done(r.data || [], r.total));
    }
    const type = kind === 'channel' ? 'CONTENT_CHANNEL_MANAGE' : this.catalogType;
    return svc.listCatalogs(type, kind === 'channel' && keyword ? { nameLike: keyword } : {}).then((r) => {
      const rows = (r.data || []).filter((c) => kind !== 'channel' || !c.parentId || Number(c.level || 1) === 1);
      return done(rows, rows.length);
    });
  },

  view(r) {
    const md = r.metadata || {};
    return {
      id: r.id, title: r.title || r.name || '', desc: r.description || '',
      cover: this.data.kind === 'group' ? C.GROUP_ICON : (this.data.kind === 'material' ? C.coverOf(r) : (md.cover || C.CHANNEL_ICON)),
      tag: this.data.kind === 'material' ? C.typeNameOf(r, this.data.customTypes) : (this.data.kind === 'space' ? C.spaceTypeName(r) : ''),
    };
  },

  onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },

  onTap(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.mode === 'single') {
      this.setData({ checked: { [id]: true } }, () => this.finish());
      return;
    }
    const on = !this.data.checked[id];
    this.setData({ [`checked.${id}`]: on, count: this.data.count + (on ? 1 : -1) });
  },

  /** 确定：取消勾选了已有项时统一确认一次「移除 N 个X？」，再一次回传 */
  onConfirm() {
    const { checked, meta } = this.data;
    const removed = this.initial.filter((id) => !checked[id]);
    if (removed.length && meta.noun) {
      wx.showModal({ title: `移除 ${removed.length} 个${meta.noun}？`, content: meta.rmText, success: (r) => { if (r.confirm) this.finish(); } });
      return;
    }
    this.finish();
  },

  finish() {
    const { checked } = this.data;
    const ids = Object.keys(checked).filter((k) => checked[k]);
    const items = ids.map((id) => this.pool[id] || { id });
    emitBack(this, {
      added: ids.filter((id) => !this.initial.includes(id)),
      removed: this.initial.filter((id) => !checked[id]),
      items,
    });
  },
  onCancel() { wx.navigateBack(); },
});
