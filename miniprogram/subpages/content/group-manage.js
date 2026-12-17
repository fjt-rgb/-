/**
 * 分组管理（合并 content-groupnrk-list · content-groupsc-list · channel-new-list · channel-grouping-list）
 * ?kind=material|space|channel          一级：分组行 + 「添加分组」
 * ?kind=…&id=分组id                      二级：关联内容 +「添加X / 更多管理」（编辑当前分组 · 移除X · 删除该分组）
 * material：content.catalogs 增删；space：PUT catalogs=[分组] / DELETE spaces/{id}/catalogs/{gid}；channel：分组 metadata {频道id: 频道JSON}
 * 重构：「移除」只解除关联不删本体；无内容时「移除」才置灰；内容库卡进内容库详情
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { go } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');

const strip = ({ _type, ...it }) => it;

Page({
  data: {
    denied: false,
    kind: 'material', meta: C.GROUP_KINDS.material, id: '', loading: true, error: '',
    groups: [], group: null, items: [], icon: C.GROUP_ICON, channelIcon: C.CHANNEL_ICON, sellerId: '',
    removing: false, checked: {},
  },

  async onLoad(query) {
    const kind = C.GROUP_KINDS[query.kind] ? query.kind : 'material';
    const meta = C.GROUP_KINDS[kind];
    this.setData({ kind, meta, id: query.id || '' });
    if (!query.id) wx.setNavigationBarTitle({ title: meta.title });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    H.sellerId().then((sellerId) => this.setData({ sellerId }));
    if (kind === 'material') svc.listCustomTypes('FILE_TYPETWO_MANAGE').then((t) => { this.customTypes = t.map((x) => ({ id: x.id, title: x.title })); }).catch(() => {});
    this.load();
  },
  onShow() { if (this._dirty && !this.data.denied) { this._dirty = false; this.load(); } },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load().finally(() => wx.stopPullDownRefresh()); },

  load() { return this.data.id ? this.loadGroup() : this.loadGroups(); },

  /* —— 一级 —— */
  async loadGroups() {
    this.setData({ error: '' });
    try {
      const res = await svc.listCatalogs(this.data.meta.type);
      this.setData({ loading: false, groups: res.data || [] });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },
  onGroup(e) { this._dirty = true; go(`/subpages/content/group-manage?kind=${this.data.kind}&id=${e.currentTarget.dataset.id}`); },
  prompt(title, content) {
    return new Promise((resolve) => wx.showModal({
      title, editable: true, content: content || '', placeholderText: '请输入分组名称',
      success: (r) => resolve(r.confirm ? (r.content || '').trim() : null), fail: () => resolve(null),
    }));
  },
  async onAddGroup() {
    const name = await this.prompt('添加分组');
    if (name === null) return;
    if (!name) { toast('请输入分组名称'); return; }
    await svc.createCatalog({ name, type: this.data.meta.type, ...(this.data.kind === 'channel' ? { metadata: {} } : {}) });
    wx.showToast({ title: '添加成功' });
    this.loadGroups();
  },

  /* —— 二级 —— */
  async loadGroup() {
    this.setData({ error: '' });
    try {
      const { data: g } = await svc.getCatalog(this.data.id);
      wx.setNavigationBarTitle({ title: g.name || this.data.meta.title });
      let items = [];
      if (this.data.kind === 'material' || this.data.kind === 'space') {
        const seen = new Set();
        for (let pageNum = 1; ; pageNum++) {
          const result = this.data.kind === 'material' ? await svc.listByCatalog(g.id, pageNum, 500)
            : await svc.listSpaces({ catalogId: g.id, pageNum, pageSize: 500 });
          const rows = result.data || [];
          for (const item of rows) {
            if (seen.has(item.id)) throw Error('分组数据重复，请刷新');
            seen.add(item.id);
            items.push(item);
          }
          if (result.total != null ? items.length >= Number(result.total) : rows.length < 500) break;
          if (!rows.length) throw Error('分组数据不完整，请刷新');
        }
      } else {
        const md = g.metadata || {};
        items = Object.keys(md).map((k) => C.safeParse(md[k], null)).filter((c) => c && c.id);
      }
      this.raws = items;
      this.setData({
        loading: false, group: g,
        items: items.map((it) => (this.data.kind === 'material'
          ? { ...it, _type: C.typeNameOf(it, this.customTypes || []) }
          : { id: it.id, title: it.title || it.name || '', desc: it.description || '', cover: (it.metadata && it.metadata.cover) || '', type: this.data.kind === 'space' ? C.spaceTypeName(it) : '' })),
      });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  onOpenItem(e) {
    const { id } = e.currentTarget.dataset;
    if (this.data.removing) { this.toggle(id); return; }
    this._dirty = true;
    if (this.data.kind === 'space') go(`/subpages/content/space-detail?id=${id}`);
    else go(`/subpages/content/channel-node?id=${id}`);
  },
  onOpenMaterial(e) { H.openMaterialDetail(e.detail.item); },
  onEditMaterial(e) { H.openMaterialForm(strip(e.detail.item)).then((saved) => saved && this.loadGroup()); },
  onCheck(e) { this.toggle(e.detail.item.id); },
  toggle(id) { this.setData({ [`checked.${id}`]: !this.data.checked[id] }); },

  onMore() {
    const { meta, items } = this.data;
    wx.showActionSheet({
      itemList: ['编辑当前分组', `移除${meta.item}`, '删除该分组'],
      itemColor: '#333333',
      success: ({ tapIndex }) => {
        if (tapIndex === 0) this.onEditGroup();
        else if (tapIndex === 1) {
          if (!items.length) { toast(`该分组暂无${meta.item}`); return; }
          this.setData({ removing: true, checked: {} });
        } else this.onDeleteGroup();
      },
    });
  },
  async onEditGroup() {
    const g = this.data.group;
    const name = await this.prompt('编辑当前分组', g.name);
    if (!name || name === g.name) return;
    await svc.updateCatalog({ ...g, name });
    wx.showToast({ title: '修改成功' });
    this.loadGroup();
  },
  async onDeleteGroup() {
    if (!(await confirm('请确认是否要删除该分组', '提示'))) return;
    await svc.deleteCatalog(this.data.id);
    wx.showToast({ title: '操作成功' });
    setTimeout(() => wx.navigateBack(), 800);
  },

  onCancelRemove() { this.setData({ removing: false, checked: {} }); },
  async onConfirmRemove() {
    const ids = Object.keys(this.data.checked).filter((k) => this.data.checked[k]);
    if (!ids.length) { toast('请选择需要移除的内容'); return; }
    await this.save([], this.raws.filter((r) => ids.includes(r.id)), '移除成功');
    this.onCancelRemove();
  },

  /** 添加：picker 多选，预选当前成员，增删一次写完 */
  async onAddItems() {
    const picked = await H.openPicker(`kind=${this.data.kind}&mode=multi`, { selected: this.raws.map((r) => r.id), items: this.raws });
    if (!picked) return;
    const added = (picked.items || []).filter((it) => (picked.added || []).includes(it.id));
    const removed = this.raws.filter((r) => (picked.removed || []).includes(r.id));
    if (!added.length && !removed.length) return;
    await this.save(added, removed, '保存成功');
  },

  async save(added, removed, tip) {
    const g = this.data.group;
    const ref = { id: g.id, name: g.name, type: g.type };
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      if (this.data.kind === 'material') {
        await Promise.all(added.map((it) => svc.updateContent({ ...strip(it), catalogs: (it.catalogs || []).filter((c) => c && c.id !== g.id).concat(ref) })));
        await Promise.all(removed.map((it) => svc.updateContent({ ...it, catalogs: (it.catalogs || []).filter((c) => c && c.id !== g.id) })));
      } else if (this.data.kind === 'space') {
        await Promise.all(added.map((it) => svc.updateSpace({ ...strip(it), catalogs: [{ id: g.id, name: g.name }] })));
        await Promise.all(removed.map((it) => svc.removeSpaceCatalog(it.id, g.id)));
      } else {
        const { data: fresh } = await svc.getCatalog(g.id);
        const metadata = { ...((fresh && fresh.metadata) || {}) };
        added.forEach((c) => { metadata[c.id] = JSON.stringify(strip(c)); });
        removed.forEach((c) => { delete metadata[c.id]; });
        await svc.updateCatalog({ ...(fresh || g), metadata });
      }
      wx.hideLoading();
      wx.showToast({ title: tip });
      this.loadGroup();
    } catch (e) { wx.hideLoading(); }
  },
});
