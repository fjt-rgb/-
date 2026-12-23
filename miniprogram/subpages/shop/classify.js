/**
 * 归类管理（合并原 shop/defined-tag-list 架构 + 分组、shop/shop-grid-list 网格、poi/template-group-list 点位 / 商业体分组）
 * ?kind=org|group|grid|poiGroup|pobGroup&mode=manage|select
 * 第 1 级：节点行 + 「添加 X」；进节点：绑定成员（架构）、子架构（架构 1–2 级）、关联对象（分页）+ 添加对象 / 添加子架构 / 更多管理
 * 重构：页内面包屑下钻、单级返回（原 navigateBack 多级）；标题用节点名；文案按 kind；
 *      挂 / 摘对象经 classify.merge 只改本类（分组 customTags=[本分组]，只摘本节点）；有对象时才可「移除」；
 *      网格 / 分组删除走各自接口（原点位分组误调标签删除）；重名就地提示；默认分组不可改不可删
 * select 模式（门店详情 / 编辑 › 门店架构管理）：行首单选，确定时回传 [{...node, path}]
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/shop');
const poiSvc = require('../../services/poi');
const { openPage, onInit, emitBack } = require('../../utils/nav');
const { toast } = require('../../utils/util');
const { getSellerIdSync } = require('../../utils/login');
const { isQy } = require('../../utils/env');
const { R, isAdmin, decorate, pickStaffs, summary, each } = require('./lib');

const KINDS = {
  org: { title: '门店管理架构管理', unit: '架构', obj: '门店', picker: 'shop', maxGrade: 3 },
  group: { title: '门店分组管理', unit: '分组', obj: '门店', picker: 'shop', maxGrade: 1 },
  grid: { title: '门店网格列表', unit: '网格', obj: '门店', picker: 'shop', maxGrade: 1 },
  poiGroup: { title: '点位分组', unit: '分组', obj: '点位', picker: 'poi', maxGrade: 1, poi: 'poi' },
  pobGroup: { title: '商业体分组', unit: '分组', obj: '商业体', picker: 'pob', maxGrade: 1, poi: 'pob' },
};

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    kind: 'org',
    cfg: KINDS.org,
    mode: 'manage',
    path: [], // [{id, name, metadata, staffs}]
    nodes: [],
    nodesState: 'loading',
    node: null,
    picked: '',
    removing: false,
    checked: {},
    checkedCount: 0,
    qy: true,
    corp: '',
    defaultAvatar: 'https://feibingassets.cdn.bcebos.com/icon/defaultAvatar.svg',
  },

  async onLoad(q) {
    const kind = KINDS[q.kind] ? q.kind : 'org';
    const mode = q.mode === 'select' ? 'select' : 'manage';
    this.kind = kind;
    this.cfg = KINDS[kind];
    this.setData({ kind, cfg: this.cfg, mode, qy: isQy(), corp: getSellerIdSync() || '' });
    wx.setNavigationBarTitle({ title: mode === 'select' ? `选择${this.cfg.unit}` : this.cfg.title });
    onInit(this, (init = {}) => {
      const cur = (init.selected || [])[0];
      if (cur) this.setData({ picked: cur.id || cur });
    });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.types = this.cfg.poi ? [] : await svc.types();
    await this.loadNodes();
  },
  onPullDownRefresh() {
    if (this.data.denied) { wx.stopPullDownRefresh(); return; }
    this.loadNodes().then(() => wx.stopPullDownRefresh());
    if (this.data.node) this.reload();
  },
  onReachBottom() { if (this.data.node) this.loadMore(); },

  /* ---------- 节点 ---------- */
  current() { const p = this.data.path; return p[p.length - 1] || null; },
  canHaveChildren() {
    const n = this.current();
    if (!n) return true;
    return this.kind === 'org' && Number((n.metadata || {}).grade || 1) < this.cfg.maxGrade;
  },
  async fetchNodes() {
    const n = this.current();
    if (this.kind === 'org') {
      const params = { categoryCode: 'SELLER_DEFINED' };
      if (n) params.parentId = n.id; else params.onlyTop = true;
      return (await svc.listTagsAll(params, { silent: true })).data || [];
    }
    if (n) return [];
    if (this.kind === 'group') return (await svc.listTagsAll({ type: 'CUSTOM_TAG', onlyTop: true }, { silent: true })).data || [];
    if (this.kind === 'grid') return (await svc.listCatalogs('SHOPGRID', { silent: true })).data || [];
    return (await poiSvc.listCatalogs(this.cfg.poi, { silent: true })).data || [];
  },
  async loadNodes() {
    const request = this.nodeRequest = {};
    if (!this.canHaveChildren()) { this.setData({ nodes: [], nodesState: 'ready' }); return; }
    if (!this.data.nodes.length) this.setData({ nodesState: 'loading' });
    try {
      const nodes = await this.fetchNodes();
      if (request !== this.nodeRequest) return;
      this.setData({ nodes: nodes.filter((x) => x.id !== 'default'), nodesState: 'ready' });
    } catch (error) { if (request === this.nodeRequest) this.setData({ nodesState: 'error' }); }
  },

  /** 进节点：标题为节点名 */
  enter(node) {
    const path = this.data.path.concat([node]);
    this.setData({ path, node, nodes: [], removing: false, checked: {}, checkedCount: 0 });
    wx.setNavigationBarTitle({ title: node.name });
    this.loadNodes();
    this.reload();
    this.loadStaffProfiles(node);
  },

  /** 绑定成员：按 userid 取员工档案（企微同步的真实头像与姓名），取不到静默 */
  async loadStaffProfiles(node) {
    const staffs = (node && node.staffs) || [];
    const ids = staffs.map((s) => s.id).filter(Boolean);
    if (!ids.length) return;
    try {
      const map = await svc.staffProfiles(ids);
      if (!map || !Object.keys(map).length) return;
      // 等待期间可能已切走节点，只更新仍在展示的节点
      if (!this.data.node || this.data.node.id !== node.id) return;
      this.setData({
        'node.staffs': staffs.map((s) => {
          const p = map[s.id];
          return p ? { ...s, avatar: p.avatar || '', realName: p.name || '' } : s;
        }),
      });
    } catch (e) { /* 档案取不到不影响列表 */ }
  },
  onNode(e) { this.enter(this.data.nodes[e.currentTarget.dataset.i]); },
  onCrumb(e) {
    const n = Number(e.currentTarget.dataset.n);
    const path = this.data.path.slice(0, n);
    const node = path[n - 1] || null;
    this.setData({ path, node, nodes: [], removing: false, checked: {}, checkedCount: 0, list: [], total: 0 });
    wx.setNavigationBarTitle({ title: node ? node.name : (this.data.mode === 'select' ? `选择${this.cfg.unit}` : this.cfg.title) });
    this.loadNodes();
    if (node) this.reload();
    if (node) this.loadStaffProfiles(node);
    else {
      this._seq = (this._seq || 0) + 1;
      this.setData({ loading: false, error: '' });
    }
  },
  async refreshNode() {
    // 改名 / 改成员后刷新当前节点信息与面包屑
    const n = this.current();
    if (!n) return;
    try {
      let fresh = n;
      if (this.kind === 'org' || this.kind === 'group') fresh = (await svc.getTag(n.id)).data || n;
      else fresh = (await svc.getCatalog(n.id)).data || n;
      const path = this.data.path.slice(0, -1).concat([fresh]);
      this.setData({ path, node: fresh });
      wx.setNavigationBarTitle({ title: fresh.name });
      this.loadStaffProfiles(fresh);
    } catch (e) { /* 保留旧值 */ }
  },

  /* ---------- 节点下的对象 ---------- */
  fetchPage({ pageNum, pageSize }) {
    const n = this.current();
    if (!n) return Promise.resolve({ data: [], total: 0 });
    if (this.cfg.poi) {
      return poiSvc.list(this.cfg.poi, { pageNum, pageSize, catalogId: n.id }).then((res) => ({ ...res, data: (res.data || []).map((o) => ({ id: o.id, name: o.name, _addr: (o.location || {}).address || '' })) }));
    }
    const params = { pageNum, pageSize };
    if (this.kind === 'org') params.wxTagIds = n.id;
    else if (this.kind === 'group') params.customTagIds = n.id;
    else { params.metadataKey = 'shopGridId'; params.metadataValue = n.id; }
    return svc.list(params).then((res) => ({ ...res, data: (res.data || []).map((s) => decorate(s, this.types)) }));
  },
  onObj(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (this.data.removing) {
      const on = !this.data.checked[it.id];
      this.setData({ [`checked.${it.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
      return;
    }
    if (this.cfg.poi) wx.navigateTo({ url: `/subpages/poi/detail?kind=${this.cfg.poi}&id=${it.id}` });
    else wx.navigateTo({ url: `${R.detail}?id=${it.id}` });
  },

  /** 挂到本节点：只改本类归类 */
  attach(id) {
    const n = this.current();
    if (this.cfg.poi) return poiSvc.save(this.cfg.poi, id, { catalogs: [{ ...n, eid: n.id }] });
    if (this.kind === 'org') {
      const chain = this.data.path.map((x) => ({ id: x.id, name: x.name, metadata: x.metadata || {} }));
      return svc.save(id, { orgNodes: chain });
    }
    if (this.kind === 'group') return svc.save(id, { customTag: { id: n.id, name: n.name, metadata: n.metadata || {} } });
    return svc.save(id, { gridId: n.id });
  },
  /** 从本节点摘下：只摘本节点（架构保留祖先） */
  detach(id) {
    const n = this.current();
    if (this.cfg.poi) return poiSvc.save(this.cfg.poi, id, { catalogs: [poiSvc.DEFAULT_CATALOG] });
    if (this.kind === 'org') {
      return svc.save(id, (shop) => {
        const nodes = svc.classify.read(shop).orgNodes;
        const k = nodes.findIndex((x) => x.id === n.id);
        return svc.classify.merge(shop, { orgNodes: k >= 0 ? nodes.slice(0, k) : nodes });
      });
    }
    if (this.kind === 'group') {
      return svc.save(id, (shop) => {
        const cur = svc.classify.read(shop).customTag;
        return cur && cur.id === n.id ? svc.classify.merge(shop, { customTag: null }) : shop;
      });
    }
    return svc.save(id, (shop) => (svc.classify.read(shop).gridId === n.id ? svc.classify.merge(shop, { gridId: '' }) : shop));
  },
  async onAddObj() {
    const list = await openPage(`${R.picker}?kind=${this.cfg.picker}&mode=multi&context=${this.kind === 'grid' ? `grid:${this.current().id}` : ''}`, { selected: [] }).catch(() => null);
    if (!list) return;
    const have = {};
    this.data.list.forEach((x) => { have[x.id] = true; });
    const ids = list.map((x) => x.id).filter((id) => !have[id]);
    if (!ids.length) { toast(`请选择需要添加的${this.cfg.obj}`); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await each(ids, (id) => this.attach(id));
    wx.hideLoading();
    summary(results, '添加成功');
    this.reload();
  },
  onRemoveMode() { this.setData({ removing: true, checked: {}, checkedCount: 0 }); },
  onRemoveCancel() { this.setData({ removing: false, checked: {}, checkedCount: 0 }); },
  async onRemoveConfirm() {
    const ids = Object.keys(this.data.checked).filter((k) => this.data.checked[k]);
    if (!ids.length) { toast(`请选择需要移除的${this.cfg.obj}`); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await each(ids, (id) => this.detach(id));
    wx.hideLoading();
    summary(results, '移除成功');
    this.onRemoveCancel();
    this.reload();
  },

  /* ---------- 增删改节点 ---------- */
  ask(title, value) {
    return new Promise((resolve) => wx.showModal({
      title, editable: true, placeholderText: `请输入${this.cfg.unit}名称`, content: value || '',
      success: (r) => resolve(r.confirm ? (r.content || '').trim() : null), fail: () => resolve(null),
    }));
  },
  /** 同级重名就地提示 */
  dup(name, exceptId) { return this.data.nodes.some((x) => x.name === name && x.id !== exceptId); },
  async onAddNode() {
    const name = await this.ask(`添加${this.data.path.length ? '子' : ''}${this.cfg.unit}`);
    if (name === null) return;
    if (!name) { toast(`请输入${this.cfg.unit}名称`); return; }
    if (this.dup(name)) { toast(`已存在同名${this.cfg.unit}`); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      const n = this.current();
      if (this.kind === 'org') {
        const grade = n ? Number((n.metadata || {}).grade || 1) + 1 : 1;
        const metadata = { grade };
        if (n) metadata.parentId = n.id;
        await svc.createTag({ category: { code: 'SELLER_DEFINED', name: '企业自定义' }, creationMode: 'AUTO_IMPORT', metadata, syncWithCpWx: false, topLevel: grade === 1, sellerId: getSellerIdSync(), name });
      } else if (this.kind === 'group') {
        await svc.createTag({ type: 'CUSTOM_TAG', category: { code: 'DEFAULT', name: '默认' }, creationMode: 'AUTO_IMPORT', metadata: { grade: 1 }, syncWithCpWx: false, topLevel: true, sellerId: getSellerIdSync(), name });
      } else {
        await svc.createCatalog({ type: this.kind === 'grid' ? 'SHOPGRID' : (this.cfg.poi === 'poi' ? 'POI' : 'POB'), name });
      }
      wx.hideLoading();
      toast('创建成功', 'success');
      this.loadNodes();
    } catch (e) { wx.hideLoading(); }
  },

  onMoreManage() {
    const n = this.current();
    const acts = [];
    acts.push({ k: 'rename', t: `编辑当前${this.cfg.unit}` });
    // 原 defined-tag-list 架构与分组（CUSTOM_TAG）都有「编辑成员」
    if (this.kind === 'org' || this.kind === 'group') acts.push({ k: 'staff', t: '编辑成员' });
    // 有对象时才可「移除」（原有门店时反而置灰）
    if (this.data.list.length) acts.push({ k: 'remove', t: `移除${this.cfg.obj}` });
    acts.push({ k: 'delete', t: `删除该${this.cfg.unit}` });
    wx.showActionSheet({
      itemList: acts.map((a) => a.t),
      success: (r) => {
        const k = acts[r.tapIndex].k;
        if (k === 'rename') this.rename(n);
        else if (k === 'staff') this.editStaff(n);
        else if (k === 'remove') this.onRemoveMode();
        else this.removeNode(n);
      },
    });
  },
  async rename(n) {
    const name = await this.ask(`编辑${this.cfg.unit}`, n.name);
    if (name === null || name === n.name) return;
    if (!name) { toast(`请输入${this.cfg.unit}名称`); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      if (this.kind === 'org' || this.kind === 'group') {
        const { data: tag } = await svc.getTag(n.id);
        await svc.updateTag({ ...tag, name, syncWithCpWx: false });
      } else {
        const { data: cat } = await svc.getCatalog(n.id);
        await svc.updateCatalog({ ...cat, name });
      }
      wx.hideLoading();
      toast('编辑成功', 'success');
      this.refreshNode();
    } catch (e) { wx.hideLoading(); }
  },
  async editStaff(n) {
    const users = await pickStaffs((n.staffs || []).map((s) => s.id), true);
    if (!users) return;
    wx.showLoading({ title: '请稍后', mask: true });
    try {
      const { data: tag } = await svc.getTag(n.id);
      await svc.updateTag({ ...tag, syncWithCpWx: false, staffs: users.map((u) => ({ id: u.id, nicknName: u.name })) });
      wx.hideLoading();
      toast('编辑成功', 'success');
      this.refreshNode();
    } catch (e) { wx.hideLoading(); }
  },
  removeNode(n) {
    wx.showModal({
      title: '提示', content: `请确认是否要删除该${this.cfg.unit}`, confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm) return;
        wx.showLoading({ title: '请稍后', mask: true });
        try {
          // D16：删除分组依赖后端级联清理门店上的引用
          if (this.kind === 'org' || this.kind === 'group') await svc.deleteTag(n.id);
          else await svc.deleteCatalog(n.id);
          wx.hideLoading();
          toast('删除成功', 'success');
          this.onCrumb({ currentTarget: { dataset: { n: this.data.path.length - 1 } } });
        } catch (e) { wx.hideLoading(); }
      },
    });
  },

  /* ---------- select ---------- */
  onPick(e) {
    const n = this.data.nodes[e.currentTarget.dataset.i];
    this.pickedNode = { ...n, path: this.data.path.map((x) => ({ id: x.id, name: x.name, metadata: x.metadata })) };
    this.setData({ picked: n.id });
  },
  onPickCurrent() {
    const n = this.current();
    this.pickedNode = { ...n, path: this.data.path.slice(0, -1).map((x) => ({ id: x.id, name: x.name, metadata: x.metadata })) };
    this.setData({ picked: n.id });
  },
  onSelectCancel() { wx.navigateBack(); },
  /** 清空选择（门店不再挂任何架构） */
  onSelectConfirm() {
    if (!this.pickedNode) {
      // 预选项未改动：直接返回（调用方只传了末级节点，回传会丢祖先链）
      if (this.data.picked) { wx.navigateBack(); return; }
      toast(`请选择${this.cfg.unit}`); return;
    }
    emitBack(this, [this.pickedNode]);
  },
  onClearSelect() { emitBack(this, []); },
});
