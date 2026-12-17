/**
 * 门店列表组件（原 src/subpages/shop/shop-list 与 taro-base pages/shop/shop-list_1 的 ShopRanking）
 * 门店列表页 shop-list 与商户详情「门店」页签（subpages/customer/seller-detail，分包异步化引用）共用
 * 界面复刻原页：filter-grid「筛选类型」格子 + 白卡（搜索 / 类型 / 标签 / 现有门店 N 家）+ 门店卡 + bottom-bar tool 页脚
 * 下钻：筛选类型 城市 / 战区 / 自定义 + 宫格；组件内面包屑逐级（原模块级 levelData 改组件 data），第 3 级胶囊点选即过滤
 * properties：fixSellerId（跨企业，空 = 当前企业）· cityCode · shopId · readonly（嵌入只读：不改导航标题，不显示卡片操作 / 新增 / 批量）
 * 方法：refresh()（下拉）、loadMore()（触底），由宿主页转发
 * 重构：首屏骨架；空状态区分无门店 / 筛选无结果；批量编辑标签只开一次标签页、merge 保留其它归类并汇总；
 *      「一店一群」打开门店群（C4），无群隐藏
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/shop');
const common = require('../../../../services/common');
const { openPage, go } = require('../../../../utils/nav');
const { toast, confirm } = require('../../../../utils/util');
const { qy } = require('../../../../utils/wx');
const { R, extraGroups, decorate, summary, each } = require('../../lib');

const DRILL_TYPES = ['城市', '战区', '自定义'];

Component({
  behaviors: [pagedList],
  properties: {
    fixSellerId: { type: String, value: '' },
    cityCode: { type: String, value: '' },
    shopId: { type: String, value: '' },
    readonly: Boolean,
  },
  data: {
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

  lifetimes: {
    async attached() {
      const d = this.data;
      this.fixSellerId = d.fixSellerId && d.fixSellerId !== 'undefined' ? d.fixSellerId : '';
      this.cityCode = d.cityCode || '';
      this.shopId = d.shopId || '';
      const types = [{ name: '全部类型', type: '' }].concat(await this.loadTypes());
      this.types = types;
      this.setData({ types, filtered: !!(this.cityCode || this.shopId) });
      this.loadNodes();
      this.reload();
    },
  },
  pageLifetimes: {
    show() {
      if (this.detailChanged) {
        this.detailChanged = false;
        this.dirty = false;
        this.refresh();
      } else if (this.dirty) {
        this.dirty = false;
        this.reload();
      }
    },
  },

  methods: {
    /** 门店类型：内置 + 自定义（原 contents.getAll SHOP_TYPE_MANAGE，即 SC contents；跨企业取该企业的自定义类型） */
    async loadTypes() {
      const p = { type: 'SHOP_TYPE_MANAGE' };
      if (this.fixSellerId) p.sellerId = this.fixSellerId;
      const res = await common.allContents(p, { silent: true }).catch(() => ({ data: [] }));
      return svc.BUILTIN_TYPES.concat((res.data || []).map((c) => ({ name: c.title, type: c.id, custom: true })));
    },
    /** 下拉刷新：宫格 + 列表 */
    refresh() {
      this.loadNodes();
      return this.reload();
    },
    setTitle(title) { if (!this.data.readonly) wx.setNavigationBarTitle({ title }); },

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
      this.reloadFiltered();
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
        this.reloadFiltered();
        return;
      }
      this.setData({ path: this.data.path.concat([{ id: n.id, name: n.name }]), chip: '', nodes: [] });
      this.setTitle(n.name);
      this.loadNodes();
      this.reloadFiltered();
    },
    onCrumb(e) {
      const n = Number(e.currentTarget.dataset.n);
      const path = this.data.path.slice(0, n);
      this.setData({ path, chip: '', nodes: [] });
      this.setTitle(n ? path[n - 1].name : '门店列表');
      this.loadNodes();
      this.reloadFiltered();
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
      this.reloadFiltered();
    },
    reloadFiltered() {
      if (this.data.batch) this.setData({ checked: {}, checkedCount: 0, list: [], total: 0 });
      return this.reload();
    },
    onSearch(e) {
      if (e.detail.value === this.data.nameLike) return;
      this.setData({ nameLike: e.detail.value });
      this.setFiltered();
    },
    onType(e) {
      const typeIndex = Number(e.detail.value);
      if (typeIndex === this.data.typeIndex) return;
      this.setData({ typeIndex });
      this.setFiltered();
    },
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
    sidQuery() { return this.fixSellerId ? `&fixSellerId=${this.fixSellerId}` : ''; },
    onCard(e) {
      const it = this.data.list[e.currentTarget.dataset.i];
      if (!it) return;
      if (this.data.batch) {
        const on = !this.data.checked[it.id];
        this.setData({ [`checked.${it.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
        return;
      }
      wx.navigateTo({
        url: `${R.detail}?id=${it.id}${this.sidQuery()}`,
        events: { saved: () => { this.detailChanged = true; } },
      });
    },
    onIp(e) { go(`/subpages/ip/ip-all-list/index?shopId=${this.item(e).id}`); },
    onEdit(e) {
      const it = this.item(e);
      this.dirty = true;
      go(`${R.edit}?id=${it.id}${this.sidQuery()}`);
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
  },
});
