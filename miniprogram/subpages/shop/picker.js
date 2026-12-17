/**
 * 统一选择页（合并原 shop-select-list · shop-grid-select-list · shop-checked · group-select-list · shop-select-configuration
 *   与铺位 radio-list · template-select-list）
 * ?kind=shop|poi|pob|shopGroup|joinWay&mode=single|multi&context=grid:<id>&filter=area
 *   filter=area（仅 kind=shop，原 compon/shop-select）：筛选类型 城市 / 战区 宫格三级下钻（第 3 级点选过滤）、「XX 现有门店 N 家」、
 *   多选「全选」；区域经理只看本人战区门店、不显示宫格（原 role=AREA_MANAGER → wxTagIds=本人战区）
 * 打开：openPage('/subpages/shop/picker?kind=shop&mode=multi', {selected}) → picked(list)，list 为对象数组（接口原对象 + _addr 等展示字段，同原 selectedShopList）
 * selected 可为对象数组或 id 数组
 * 重构：确定时一次回传（原点一次回传一次）；空状态；标题统一「选择门店」等；不判职位（由调用方负责）
 */
const pagedList = require('../../behaviors/paged-list');
const svc = require('../../services/shop');
const poiSvc = require('../../services/poi');
const { onInit, emitBack, go } = require('../../utils/nav');
const { toast } = require('../../utils/util');
const { login } = require('../../utils/login');
const { R } = require('./lib');

const TITLES = { shop: '选择门店', poi: '选择点位', pob: '选择商业体', shopGroup: '选择门店分组', joinWay: '选择裂变群链接' };
const PLACEHOLDER = { shop: '请输入门店名称', poi: '请输入点位名称', pob: '请输入商业体名称', shopGroup: '请输入分组名称', joinWay: '请输入群名称' };
const DRILL_TYPES = ['城市', '战区'];

Page({
  behaviors: [pagedList],
  data: {
    kind: 'shop', mode: 'single', title: '选择门店', placeholder: '', nameLike: '', selected: [], selectedMap: {}, gridId: '',
    // filter=area
    drill: false, drillTypes: DRILL_TYPES, drillType: 0, path: [], nodes: [], gridItems: [], nodesState: '', chip: '', areaText: '全国', allOn: false, denyText: '',
  },

  onLoad(q) {
    const kind = TITLES[q.kind] ? q.kind : 'shop';
    const mode = q.mode === 'multi' ? 'multi' : 'single';
    const ctx = decodeURIComponent(q.context || '');
    this.kind = kind;
    this.pageSize = kind === 'shopGroup' ? 200 : 20;
    this.setData({ kind, mode, title: q.title ? decodeURIComponent(q.title) : TITLES[kind], placeholder: PLACEHOLDER[kind], gridId: ctx.indexOf('grid:') === 0 ? ctx.slice(5) : '' });
    onInit(this, (init = {}) => {
      const sel = (init.selected || []).filter(Boolean).map((x) => (typeof x === 'object' ? x : { id: x, name: '' }));
      this.setSelected(sel);
    });
    if (kind === 'joinWay') this.seedNames = {};
    if (kind === 'shop' && q.filter === 'area') this.initArea().then(() => this.reload());
    else this.reload();
  },
  onPullDownRefresh() {
    if (this.data.drill) this.loadNodes();
    this.reload();
  },
  onReachBottom() { if (this.kind !== 'shopGroup') this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const { nameLike } = this.data;
    if (this.kind === 'shopGroup') {
      const res = await svc.listCustomGroups();
      const data = (res.data || []).filter((t) => !nameLike || (t.name || '').includes(nameLike)).map((t) => ({ id: t.id, name: t.name, metadata: t.metadata || {} }));
      return { data, total: data.length };
    }
    if (this.kind === 'joinWay') {
      // 原 configs.getList nameLike 服务端搜索（原新版只筛本页）
      const jp = { pageNum, pageSize, sort: 'createdTime,desc' };
      if (nameLike) jp.nameLike = nameLike;
      const res = await svc.listJoinWays(jp);
      const data = (res.data || []).map((it) => { const j = svc.parseJoinWay(it); return { ...j, name: j.roomBaseName, _seed: this.seedNames[j.chatId] || '' }; });
      this.loadSeedNames(data);
      return { data, total: res.total };
    }
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    if (nameLike) params.nameLike = nameLike;
    if (this.kind === 'poi' || this.kind === 'pob') {
      const res = await poiSvc.list(this.kind, params);
      return { ...res, data: (res.data || []).map((o) => ({ ...o, _addr: (o.location || {}).address || '' })) };
    }
    if (this.data.denyText) return { data: [], total: 0 };
    this.areaParams(params);
    const [res, types] = await Promise.all([svc.list(params), this.types || (this.types = svc.types())]);
    const gid = this.data.gridId;
    return {
      ...res,
      data: (res.data || []).map((s) => {
        const g = (s.metadata && s.metadata.shopGridId) || '';
        // 原静默改归属：标注「已属其他网格」；回传接口原对象（原 selectedShopList 为整条门店，调用方取 branchName / type 等）
        return { ...s, _addr: (s.location && s.location.address) || s.address || '', _type: svc.typeName(types, s.type) || '未知类型', _note: gid && g && g !== gid ? '已属其他网格' : '' };
      }),
    };
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value, allOn: false }); this.reload(); },

  /* ---------- 裂变群：种子群名称（原 activities type=GROUP_CHAT 全量匹配 → 按 id 补查） ---------- */
  loadSeedNames(rows) {
    rows.forEach((r) => {
      const id = r.chatId;
      if (!id || id in this.seedNames) return;
      this.seedNames[id] = '';
      svc.getActivity(id).then((res) => {
        const name = (res && res.data && res.data.name) || '';
        this.seedNames[id] = name;
        if (!name) return;
        const patch = {};
        this.data.list.forEach((x, i) => { if (x.chatId === id) patch[`list[${i}]._seed`] = name; });
        if (Object.keys(patch).length) this.setData(patch);
      }).catch(() => {});
    });
  },

  /* ---------- filter=area：城市 / 战区下钻（原 compon/shop-select，逻辑同门店列表） ---------- */
  async initArea() {
    let pos = '';
    let uid = '';
    try {
      const s = await login();
      pos = (s.staff && s.staff.position) || '';
      uid = (s.staff && s.staff.nickName) || (s.account && s.account.openId) || '';
    } catch (e) { /* 按非区域经理处理 */ }
    if (pos === 'AREA_MANAGER') {
      // 区域经理：只看本人战区门店，不显示宫格与门店数（原 tagsSc.getList staffUserId）
      const res = await svc.listTags({ pageNum: 1, pageSize: 1, staffUserId: uid }, { silent: true }).catch(() => ({ data: [] }));
      const tag = (res.data || [])[0];
      this.areaTagId = (tag && tag.id) || '';
      // 原 search-city：未绑定战区提示（原 shop-select 会退化为全部门店）
      if (!this.areaTagId) this.setData({ denyText: '您未绑定战区无法查询' });
      return;
    }
    this.setData({ drill: true });
    this.loadNodes();
  },
  areaParams(params) {
    if (this.areaTagId) { params.wxTagIds = this.areaTagId; return; }
    if (!this.data.drill) return;
    const { drillType, path, chip } = this.data;
    if (drillType === 0) {
      if (path[0]) params.provinceCode = path[0].id;
      if (path[1]) params.cityCode = path[1].id;
      if (chip) params.areaCode = chip;
    } else if (chip || path.length) {
      params.wxTagIds = chip || path[path.length - 1].id;
    }
  },
  async loadNodes() {
    const request = this.nodesRequest = {};
    const { drillType, path } = this.data;
    const params = { type: drillType };
    if (drillType === 0) {
      if (path[0]) params.provinceCode = path[0].id;
      if (path[1]) params.cityCode = path[1].id;
    } else if (path.length) {
      params.wxTagId = path[path.length - 1].id;
    }
    this.setData({ nodesState: this.data.nodes.length ? 'ready' : 'loading' });
    try {
      const res = await svc.count(params);
      if (request !== this.nodesRequest) return;
      const nodes = (res.data || []).map((n) => ({ id: n.id, name: n.name, count: (n.metadata && n.metadata.count) || 0 })).sort((a, b) => b.count - a.count);
      this.setData({ nodes, gridItems: nodes.map((n) => ({ label: n.name || '未命名', sub: String(n.count), value: n.id })), nodesState: 'ready' });
    } catch (error) {
      if (request === this.nodesRequest) this.setData({ nodes: [], gridItems: [], nodesState: 'error' });
    }
  },
  setPath(path, chip) {
    const names = path.map((x) => x.name);
    const c = chip ? this.data.nodes.find((n) => n.id === chip) : null;
    if (c) names.push(c.name);
    this.setData({ path, chip: chip || '', areaText: names.length ? names.join('-') : '全国', allOn: false });
  },
  onGridTab(e) {
    const drillType = Number(e.detail.index);
    if (drillType === this.data.drillType) return;
    this.setData({ drillType, nodes: [], gridItems: [] });
    this.setPath([], '');
    this.loadNodes();
    this.reload();
  },
  onGridItem(e) {
    const item = e.detail.item;
    const i = item ? this.data.nodes.findIndex((n) => n.id === item.value) : -1;
    if (i >= 0) this.onNode({ currentTarget: { dataset: { i } } });
  },
  onNode(e) {
    const n = this.data.nodes[e.currentTarget.dataset.i];
    if (!n) return;
    const { path, chip } = this.data;
    if (path.length >= 2) {
      // 第 3 级：点选即过滤，再点取消
      this.setPath(path, chip === n.id ? '' : n.id);
      this.reload();
      return;
    }
    this.setData({ nodes: [] });
    this.setPath(path.concat([{ id: n.id, name: n.name }]), '');
    this.loadNodes();
    this.reload();
  },
  onCrumb(e) {
    this.setData({ nodes: [] });
    this.setPath(this.data.path.slice(0, Number(e.currentTarget.dataset.n)), '');
    this.loadNodes();
    this.reload();
  },
  /** 全选：当前已加载的门店全部选中 / 全部取消（原 AtSwitch「全选」） */
  onAll() {
    const on = !this.data.allOn;
    const { list, selected } = this.data;
    const ids = {};
    list.forEach((x) => { ids[x.id] = true; });
    const rest = selected.filter((x) => !ids[x.id]);
    this.setSelected(on ? rest.concat(list) : rest);
    this.setData({ allOn: on });
  },

  setSelected(list) {
    const selectedMap = {};
    list.forEach((x) => { selectedMap[x.id] = true; });
    this.setData({ selected: list, selectedMap });
  },
  onItem(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (!it) return;
    const { mode, selected, selectedMap } = this.data;
    if (mode === 'single') { this.setSelected(selectedMap[it.id] ? [] : [it]); return; }
    this.setSelected(selectedMap[it.id] ? selected.filter((x) => x.id !== it.id) : selected.concat([it]));
  },
  onUnpick(e) {
    const id = this.data.selected[e.currentTarget.dataset.i].id;
    this.setSelected(this.data.selected.filter((x) => x.id !== id));
  },
  onCancel() { wx.navigateBack(); },
  onConfirm() {
    const { selected, mode } = this.data;
    if (mode === 'multi' && !selected.length && this.kind !== 'shopGroup') { toast('请至少选择一项'); return; }
    // 补全只传了 id 的初值名称
    const byId = {};
    this.data.list.forEach((x) => { byId[x.id] = x; });
    emitBack(this, selected.map((x) => (x.name ? x : (byId[x.id] || x))));
  },
  onNewJoinWay() { this.refreshJoinWays = true; go(R.joinWayForm); },
  onShow() {
    if (!this.refreshJoinWays) return;
    this.refreshJoinWays = false;
    this.reload();
  },
  onQr(e) { const u = e.currentTarget.dataset.u; if (u) wx.previewImage({ current: u, urls: [u] }); },
  noop() {},
});
