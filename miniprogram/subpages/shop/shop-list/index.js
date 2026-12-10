/**
 * 门店列表（原 src/subpages/shop/shop-list）?cityCode=&sellerId=&shopId=
 * 界面复刻原页：filter-grid「筛选类型」格子 + 白卡（搜索 / 类型 / 标签 / 现有门店 N 家）+ bottom-bar tool 页脚
 * 下钻：筛选类型 城市 / 战区 / 自定义 + 宫格；页内面包屑逐级（原模块级 levelData 改页面 data），第 3 级胶囊点选即过滤
 * 重构：首屏骨架；空状态区分无门店 / 筛选无结果；批量编辑标签只开一次标签页、merge 保留其它归类并汇总；
 *      「一店一群」打开门店群（C4），无群隐藏
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/shop');
const { openPage, go } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { qy } = require('../../../utils/wx');
const { R, isAdmin, extraGroups, decorate, summary, each } = require('../lib');

const DRILL_TYPES = ['城市', '战区', '自定义'];

Page({
  behaviors: [pagedList],
  data: {
    denied: false,
    drillTypes: DRILL_TYPES,
    drillType: 0,
    path: [], // [{id, name}]
    nodes: [],
    gridItems: [], // filter-grid 用 [{label, sub, value}]：原「名称 / 数量」两行
    nodesState: 'loading',
    chip: '', // 第 3 级选中节点 id
    types: [],
    typeIndex: 0,
    nameLike: '',
    tags: [],
    tagText: '不限标签',
    filtered: false,
    batch: false,
    checked: {},
    checkedCount: 0,
  },

  async onLoad(q) {
    this.fixSellerId = q.sellerId || q.fixSellerId || '';
    this.cityCode = q.cityCode || '';
    this.shopId = q.shopId || '';
    if (q.title) wx.setNavigationBarTitle({ title: decodeURIComponent(q.title) });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    const types = [{ name: '全部类型', type: '' }].concat(await svc.types());
    this.types = types;
    this.setData({ types, filtered: !!(this.cityCode || this.shopId) });
    this.loadNodes();
    this.reload();
  },
  onShow() {
    if (this.dirty) { this.dirty = false; this.reload(); }
  },
  onPullDownRefresh() {
    if (this.data.denied) { wx.stopPullDownRefresh(); return; }
    this.loadNodes();
    this.reload();
  },
  onReachBottom() { this.loadMore(); },

  /** 下钻宫格：shops/count?type=0 城市 / 1 战区 / 2 自定义 */
  async loadNodes() {
    const { drillType, path } = this.data;
    const params = {};
    if (this.fixSellerId) params.sellerId = this.fixSellerId;
    // 自定义第 1 级之后按战区方式下钻（原 getNodeList(…, '1')）
    const t = drillType === 0 ? 0 : (path.length ? 1 : drillType);
    params.type = t;
    if (t === 0) {
      if (path[0]) params.provinceCode = path[0].id;
      if (path[1]) params.cityCode = path[1].id;
    } else if (path.length) {
      params.wxTagId = path[path.length - 1].id;
    }
    this.setData({ nodesState: this.data.nodes.length ? 'ready' : 'loading' });
    try {
      const res = await svc.count(params);
      const nodes = (res.data || []).map((n) => ({ id: n.id, name: n.name, count: (n.metadata && n.metadata.count) || 0 }))
        .sort((a, b) => b.count - a.count);
      const gridItems = nodes.map((n) => ({ label: n.name || '未命名', sub: String(n.count), value: n.id }));
      this.setData({ nodes, gridItems, nodesState: 'ready' });
    } catch (e) { this.setData({ nodes: [], gridItems: [], nodesState: 'error' }); }
  },
  onDrillType(e) {
    const drillType = Number(e.currentTarget.dataset.i);
    if (drillType === this.data.drillType) return;
    this.setData({ drillType, path: [], chip: '', nodes: [], gridItems: [] });
    this.loadNodes();
    this.reload();
  },
  onGridTab(e) { this.onDrillType({ currentTarget: { dataset: { i: e.detail.index } } }); },
  /** 第 1 级格子：点击即下钻（不保留选中态） */
  onGridItem(e) {
    const item = e.detail.item;
    const i = item ? this.data.nodes.findIndex((n) => n.id === item.value) : -1;
    if (i >= 0) this.onNode({ currentTarget: { dataset: { i } } });
  },
  onNode(e) {
    const n = this.data.nodes[e.currentTarget.dataset.i];
    if (!n) return;
    if (this.data.path.length >= 2) {
      // 第 3 级：点选即过滤，再点取消
      this.setData({ chip: this.data.chip === n.id ? '' : n.id });
      this.reload();
      return;
    }
    this.setData({ path: this.data.path.concat([{ id: n.id, name: n.name }]), chip: '', nodes: [] });
    wx.setNavigationBarTitle({ title: n.name });
    this.loadNodes();
    this.reload();
  },
  onCrumb(e) {
    const n = Number(e.currentTarget.dataset.n);
    const path = this.data.path.slice(0, n);
    this.setData({ path, chip: '', nodes: [] });
    wx.setNavigationBarTitle({ title: n ? path[n - 1].name : '门店列表' });
    this.loadNodes();
    this.reload();
  },

  fetchPage({ pageNum, pageSize }) {
    const { drillType, path, chip, nameLike, types, typeIndex, tags } = this.data;
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    if (this.fixSellerId) params.sellerId = this.fixSellerId;
    if (this.cityCode) params.cityCode = this.cityCode;
    if (this.shopId) params.id = this.shopId;
    if (drillType === 0) {
      if (path[0]) params.provinceCode = path[0].id;
      if (path[1]) params.cityCode = path[1].id;
      if (chip) params.areaCode = chip;
    } else if (chip || path.length) {
      params.wxTagIds = chip || path[path.length - 1].id;
    }
    if (nameLike) params.nameLike = nameLike;
    if (types[typeIndex] && types[typeIndex].type) params.type = types[typeIndex].type;
    if (tags.length) params.wxTagIds = [params.wxTagIds].concat(tags.map((t) => t.id)).filter(Boolean).join(',');
    return svc.list(params).then((res) => ({ ...res, data: (res.data || []).map((s) => decorate(s, this.types)) }));
  },

  setFiltered() {
    const { nameLike, typeIndex, tags } = this.data;
    this.setData({ filtered: !!(nameLike || typeIndex || tags.length || this.cityCode || this.shopId) });
    this.reload();
  },
  onSearch(e) { this.setData({ nameLike: e.detail.value }); this.setFiltered(); },
  onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.setFiltered(); },
  async onTags() {
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('选择门店标签')}`, {
      selected: this.data.tags, searchParams: { categoryCode: 'SHOP_TAG', type: 'SHOP_TAG' },
    }).catch(() => null);
    if (!res) return;
    const tags = res.list || [];
    this.setData({ tags, tagText: tags.length ? tags.map((t) => t.name).join('、') : '不限标签' });
    this.setFiltered();
  },
  onClear() {
    this.cityCode = '';
    this.shopId = '';
    this.setData({ nameLike: '', typeIndex: 0, tags: [], tagText: '不限标签', path: [], chip: '', nodes: [] });
    this.loadNodes();
    this.setFiltered();
  },

  item(e) { return (e.detail && e.detail.item) || this.data.list[e.currentTarget.dataset.i]; },
  onCard(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (!it) return;
    if (this.data.batch) {
      const on = !this.data.checked[it.id];
      this.setData({ [`checked.${it.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
      return;
    }
    go(`${R.detail}?id=${it.id}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`);
  },
  onIp(e) { go(`/subpages/ip/ip-all-list/index?shopId=${this.item(e).id}`); },
  onEdit(e) {
    const it = this.item(e);
    this.dirty = true;
    go(`${R.edit}?id=${it.id}${this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''}`);
  },
  onMore(e) {
    const it = this.item(e);
    const chats = it.wxGroupChats || [];
    // C4：一店一群打开门店群，无群隐藏（原拿 metadata.custom.eid 当电话拨打）
    const acts = [];
    if (chats.length) acts.push('group');
    acts.push(it._on ? 'off' : 'on', 'del');
    const names = { group: '一店一群', off: '下架', on: '上架', del: '删除' };
    wx.showActionSheet({
      itemList: acts.map((a) => names[a]),
      success: (r) => this.doAction(acts[r.tapIndex], it),
    });
  },
  async doAction(act, it) {
    if (act === 'group') {
      const g = (it.wxGroupChats || [])[0] || {};
      qy.openEnterpriseChat({ chatId: g.chatId || g.id, groupName: '' }).catch(() => toast('请在企业微信中打开'));
      return;
    }
    if (act === 'off' || act === 'on') {
      const off = act === 'off';
      const ok = await new Promise((resolve) => wx.showModal({
        title: off ? '确认下架此门店？' : '确认上架此门店？', content: off ? '下架此门店将会失效' : '上架后门店恢复正常使用', confirmColor: off ? '#ff4d4f' : '#13c2c2',
        success: (r) => resolve(r.confirm),
      }));
      if (!ok) return;
      wx.showLoading({ title: '处理中', mask: true });
      try {
        await svc.save(it.id, { fields: { status: off ? 'TRASHED' : 'PUBLISHED' } }, this.fixSellerId);
        wx.hideLoading();
        toast('操作成功', 'success');
        this.reload();
      } catch (e) { wx.hideLoading(); }
      return;
    }
    const ok = await new Promise((resolve) => wx.showModal({ title: '确认删除此门店？', content: '删除后门店将会永久失效', confirmColor: '#ff4d4f', success: (r) => resolve(r.confirm) }));
    if (!ok) return;
    wx.showLoading({ title: '删除中...', mask: true });
    try {
      await svc.remove(it.id);
      wx.hideLoading();
      toast('删除成功', 'success');
      this.reload();
    } catch (e) { wx.hideLoading(); }
  },

  onCreate() {
    this.dirty = true;
    openPage(`/compon/type-list/index?mode=pick&type=SHOP_TYPE_MANAGE&headTitle=${encodeURIComponent('选择类型')}`, {
      extraGroups: extraGroups(), gotoUrl: `${R.edit}?from=list`,
    }).catch(() => {});
  },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedCount: 0 }); },
  onBatchCancel() { this.setData({ batch: false, checked: {}, checkedCount: 0 }); },
  checkedIds() { return Object.keys(this.data.checked).filter((k) => this.data.checked[k]); },
  async onBatchTags() {
    const ids = this.checkedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${ids.length}条门店标签吗?`, '编辑标签提示'))) return;
    // 只开一次标签页（原对每家门店各开一次）
    const res = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('编辑门店标签')}`, {
      selected: [], searchParams: { categoryCode: 'SHOP_TAG', type: 'SHOP_TAG' },
    }).catch(() => null);
    if (!res) return;
    const shopTags = res.list || [];
    wx.showLoading({ title: '保存中', mask: true });
    const results = await each(ids, (id) => svc.save(id, { shopTags }, this.fixSellerId));
    wx.hideLoading();
    summary(results, '操作成功');
    this.onBatchCancel();
    this.reload();
  },
  async onBatchRemove() {
    const ids = this.checkedIds();
    if (!ids.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${ids.length}家门店吗?`, '回收提示'))) return;
    wx.showLoading({ title: '删除中...', mask: true });
    const results = await each(ids, (id) => svc.remove(id, { silent: true }));
    wx.hideLoading();
    summary(results, '删除成功');
    this.onBatchCancel();
    this.reload();
  },
});
