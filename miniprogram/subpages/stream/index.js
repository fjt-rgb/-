/**
 * 上下游中枢（原 subpages/stream/index，InfoPage 三分区：上下游 / 商家 / 管理）
 * 界面复刻原版：公共 info-shell 橙色模块首页头 + 底部图片页签；区块与顺序同原版（全部数 → 类型分段 → 自定义类型「查看全部」
 *   → 数据 → 工具两列 → 最新动态）；写死的 1000 人、伙伴总数、活跃数显示「—」（B1）。
 * 重构：商家分区用自己的说明；
 * 总数 pageSize=1 且排除联盟（D11）；写死的 1000 人、伙伴总数、活跃数隐藏（B1）；两分区动态各存各的；
 * 动态为空显示「暂无动态」；类型选择经 eventChannel（不用全局对象）。
 */
const svc = require('../../services/stream');
const { loadTypeMap, isAdmin } = require('./utils');
const { go, openPage } = require('../../utils/nav');

const A = 'https://feibingassets.cdn.bcebos.com';
const IMG = `${A}/images/connect/`;
/** 类型管理页的系统预置分组（原 setBackInfo("OtherTypeList")） */
const sysGroups = (groups) => groups.map((g) => ({
  name: g.name, sys: true,
  data_list: g.children.map((c) => ({ id: c.id, title: c.name, status: 'PUBLISHED', disabled: true, body: JSON.stringify({ logo: c.icon }) })),
}));
const SELLER_TYPES = [{ name: '商家', children: [['DEFAULT', '普通商户'], ['SUPPLIER', '供应商'], ['FACILITATOR', '服务商'], ['INDIVIDUAL', '个人商户'], ['FRANCHISE', '加盟商'], ['SPACE_SELLER', '上下游商户']].map(([id, name]) => ({ id, name, icon: `${A}/icon/%E6%96%B0%E4%BA%BA%E6%8B%89%E7%BE%A4.svg` })) }];

Page({
  data: {
    denied: false,
    sections: [
      { title: '上下游', icon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '商家', icon: `${A}/common/%E5%95%86%E5%AE%B6%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E5%95%86%E5%AE%B6%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    section: 0,
    heads: [
      { icon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E7%BA%AF%E7%99%BD%E8%89%B2.svg`, title: '上下游', desc: '品牌商业关系组成的上下游，比如加盟商，供应链。' },
      { icon: `${A}/common/%E5%95%86%E5%AE%B6%E7%99%BD%E8%89%B2.svg`, title: '商家', desc: '挂在上下游里的合作商家，统一查看经营数据与标签' },
    ],
    ready: false, spaceCount: 0, sellerCount: 0, monthNew: 0,
    builtin: svc.BUILTIN_GROUPS, builtinIdx: 0, fold: true,
    customTypes: [], customState: 'loading',
    spaceTrends: [], sellerTrends: [],
    tools: [
      { key: 'type', title: '上下游类型', img: `${IMG}%E8%8C%83%E5%9B%B4%E8%A7%84%E5%88%99.png` },
      { key: 'group', title: '上下游分组', img: `${IMG}%E4%B8%8A%E4%B8%8B%E6%B8%B8%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '上下游标签', img: `${IMG}%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
    ],
    menus: [
      { key: 'type', title: '上下游类型管理', desc: '通过定义不同上下游的类型，我们可以根据使用场景使用对应类型的上下游', icon: `${IMG}%E4%B8%8A%E4%B8%8B%E6%B8%B8%E7%B1%BB%E5%9E%8B.png` },
      { key: 'group', title: '上下游分组管理', desc: '通过定义不同的场景分组，我们可以结合上下游的场景对上下游进行分组管理', icon: `${IMG}%E4%B8%8A%E4%B8%8B%E6%B8%B8%E5%88%86%E7%BB%84.png` },
      { key: 'tag', title: '上下游标签管理', desc: '通过定义上下游标签，我们可以更细分的管理上下游。', icon: `${IMG}%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png` },
      { key: 'sellerType', title: '商家类型管理', desc: '通过定义不同商家的类型，我们可以根据使用场景使用对应类型的商家。', icon: `${IMG}%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
      { key: 'sellerGroup', title: '商家分组管理', desc: '通过定义不同的场景分组，我们可以结合商家的场景对商家进行分组管理。', icon: `${IMG}%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
      { key: 'sellerTag', title: '商家标签管理', desc: '通过定义商家标签，我们可以更加细分的管理商家。', icon: `${IMG}%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png` },
    ],
  },

  async onLoad() {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.loadTypes(); this.loadAll(); this.loaded = true;
  },
  onShow() { if (this.loaded && this.stale) { this.stale = false; this.loadAll(); } },
  onHide() { this.stale = true; },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } Promise.all([this.loadAll(), this.loadTypes(true)]).finally(() => wx.stopPullDownRefresh()); },

  async loadAll() {
    const [spaceCount, sellerCount, monthNew, st, sl] = await Promise.all([
      svc.countSpaces().catch(() => 0),
      svc.countSellers().catch(() => 0),
      svc.monthNewSellers().catch(() => 0),
      svc.listFootprints('VINCI_SC_SPACE').catch(() => ({ data: [] })),
      svc.listFootprints('VINCI_SC_SELLER').catch(() => ({ data: [] })),
    ]);
    this.setData({ ready: true, spaceCount, sellerCount, monthNew, spaceTrends: st.data || [], sellerTrends: sl.data || [] });
  },

  async loadTypes(force) {
    try {
      const t = await loadTypeMap(force);
      this.setData({ customTypes: t.custom, customState: 'ready' });
    } catch (e) { this.setData({ customState: 'error' }); }
  },

  onRetryTypes() { this.setData({ customState: 'loading' }); this.loadTypes(true); },
  /** 动态条目：上下游 / 商家进各自详情 */
  onTrendTap(e) {
    const { item } = e.detail;
    const id = item && item.target && item.target.id;
    if (!id) return;
    if (e.currentTarget.dataset.type === 'VINCI_SC_SPACE') go(`/subpages/stream/stream-detail/index?id=${id}`);
    else go(`/subpages/stream/stream-seller-detail/index?id=${id}`);
  },
  onSection(e) { this.setData({ section: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },
  onBuiltin(e) { this.setData({ builtinIdx: Number(e.currentTarget.dataset.i), fold: true }); },
  toggleFold() { this.setData({ fold: !this.data.fold }); },

  /** 创建一个上下游：公共类型选择页（pick）→ 表单 */
  onCreate() {
    openPage('/compon/type-list/index?mode=pick&type=STREAM_TYPE_MANAGE&headTitle=选择上下游类型', { extraGroups: sysGroups(svc.BUILTIN_GROUPS) })
      .then((t) => {
        if (!t) return;
        const type = t.id || t.type;
        const name = t.title || t.name || '';
        go(`/subpages/stream/space-form/index?kind=stream&type=${type}&typeName=${encodeURIComponent(name)}&from=index`);
      }).catch(() => {});
  },
  toStreamList() { go('/subpages/stream/stream-list/index'); },
  toType(e) { const { id, name } = e.currentTarget.dataset; go(`/subpages/stream/stream-list/index?type=${id}&name=${encodeURIComponent(name)}`); },
  toSellerList() { go('/subpages/stream/stream-seller-list/index'); },
  toTrends(e) { go(`/compon/trends-list/index?targetType=${e.currentTarget.dataset.type}`); },

  onTool(e) {
    const key = e.currentTarget.dataset.key;
    switch (key) {
      case 'type': openPage('/compon/type-list/index?mode=manage&type=STREAM_TYPE_MANAGE', { extraGroups: sysGroups(svc.BUILTIN_GROUPS) }, 'saved').then(() => this.loadTypes(true)).catch(() => {}); break;
      case 'group': go('/subpages/stream/group-list/index?kind=stream&level=1'); break;
      case 'tag': go('/pages/subpackage/tag/tag-list/index?type=STREAM_TAG'); break;
      case 'sellerType': openPage('/compon/type-list/index?mode=manage&type=STREAM_SELLER_TYPE_MANAGE', { extraGroups: sysGroups(SELLER_TYPES) }, 'saved').catch(() => {}); break;
      case 'sellerGroup': go('/subpages/stream/group-list/index?kind=merchant&level=1'); break;
      case 'sellerTag': go('/pages/subpackage/tag/tag-list/index?type=MERCHANT_TAG'); break;
      default:
    }
  },
  /** 共享内容频道（D5：本期入口保留，落点待企业管理节点结论） */
  onShare() {
    wx.showModal({ title: '共享内容频道', content: '该功能的接口待后端确认后开放（D5）', showCancel: false, confirmText: '知道了' });
  },
});
