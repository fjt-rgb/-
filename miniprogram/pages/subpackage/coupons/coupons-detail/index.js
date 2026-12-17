/**
 * 券模板详情（原 pages/subpackage/coupons/coupons-detail，InfoPage 青色）：卡券 Tab（卡券数据、卡券标签、最新动态）· 设置 Tab
 * 界面按老版：头卡「类型 创建时间」，卡券数据三个大号数字，点标题进修改库存
 * 重构：数据卡改「卡券总数 / 已领用 / 剩余」（D2，原「已核销 / 未核销」取值颠倒）；标签存 metadata.tagList（COUPON_TAG），读写一致；
 *       「…」→ 修改库存（进表单编辑态）；分组可改；动态按 sellerCouponMold + 券 id；页面内校验管理员 / 区域经理
 */
const svc = require('../../../../services/coupon');
const { go, openPage } = require('../../../../utils/nav');
const { toast, formatDate } = require('../../../../utils/util');
const { getStaffPosition } = require('../../../../utils/seller');

const DEFAULT_GROUP = { id: 'default', name: '默认分组' };

Page({
  data: {
    allowed: true,
    state: 'loading',
    id: '',
    tab: 0,
    tabs: [
      { title: '卡券', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%A4%A7%E6%A5%BC.svg',
    d: {},
    trends: [], trendsLoading: true, trendsError: false,
  },

  async onLoad(q) {
    this.setData({ id: q.id || '' });
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.authorized = true;
    this.load();
    this.loadTrends();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.load(); } },
  onPullDownRefresh() { Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.authorized) return;
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.molds.get(this.data.id, { silent: true });
      const m = res.data;
      if (!m || !m.id) { this.setData({ state: 'missing' }); return; }
      this.raw = m;
      const c = svc.decorate(m);
      const meta = m.metadata || {};
      const tags = svc.parseJSON(meta.tagList, []);
      this.tags = Array.isArray(tags) ? tags : [];
      const used = Number(m.usedQuantity) || 0;
      this.setData({
        state: 'ready',
        d: {
          name: m.name,
          // 原头卡描述：类型名 + 创建时间
          desc: [c.typeName || '—', formatDate(m.createdTime, 'YYYY-MM-DD HH:mm') || '—'].join(' '),
          quantity: c.quantity, used, left: Math.max(0, c.left),
          tags: this.tags.map((t) => t && t.name).filter(Boolean),
          group: ((m.catalogs || [])[0] || DEFAULT_GROUP).name,
        },
      });
    } catch (e) {
      this.setData({ state: this.raw ? 'ready' : 'error' });
    }
  },
  async loadTrends() {
    if (!this.authorized) return;
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints(this.data.id, { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  onStock() { this.dirty = true; go(`/pages/subpackage/coupons/coupon-edit/index?id=${this.data.id}`); },
  onMore() {
    wx.showActionSheet({
      itemList: ['修改库存'],
      success: () => { this.dirty = true; go(`/pages/subpackage/coupons/coupon-edit/index?id=${this.data.id}`); },
    });
  },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=COUPON_TAG&title=${encodeURIComponent('选择卡券标签')}`, { selected: this.tags || [] }).catch(() => null);
    if (!r) return;
    const tagList = (r.list || []).map((t) => ({ id: t.id, name: t.name, code: t.code }));
    try {
      await svc.molds.update({ ...this.raw, metadata: { ...(this.raw.metadata || {}), tagList: JSON.stringify(tagList) } });
      toast('修改标签成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  async onGroup() {
    const cur = (this.raw.catalogs || [])[0];
    const item = await openPage(`/pages/subpackage/group/single-select/index?kind=coupon&source=group&checkId=${(cur && cur.id) || 'default'}`, undefined, 'choose').catch(() => undefined);
    if (item === undefined) return;
    try {
      await svc.molds.update({ ...this.raw, catalogs: [item ? { id: item.id, name: item.name } : DEFAULT_GROUP] });
      toast('修改分组成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  onAllTrends() { go(`/compon/trends-list/index?targetType=sellerCouponMold&id=${this.data.id}`); },
});
