/**
 * 商品详情（原 subpages/product/product-info，InfoPage 青色）：商品 Tab（商品数据、标签、常用工具、动态）· 设置 Tab（分组、标签）
 * 重构：「...」在头卡内容区；「常用工具 › 更多」原无动作，改为打开与「...」相同的操作菜单；动态按商品 id 查（原 task_v2）；
 *       上下架 / 删除等结果再返回；价格按分存、按元显示（D1，老版样式：整数不补 .00）；页面内校验管理员
 */
const svc = require('../../../services/product');
const { go, openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

const A = 'https://feibingassets.cdn.bcebos.com';

Page({
  data: {
    allowed: true,
    state: 'loading',
    id: '',
    tab: 0,
    tabs: [
      { title: '商品', icon: `${A}/common/%E5%95%86%E5%93%81%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E5%95%86%E5%93%81%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: `${A}/common/%E5%95%86%E5%93%81%E7%99%BD%E8%89%B2.svg`,
    d: {},
    trends: [], trendsLoading: true, trendsError: false, missingText: '',
  },

  async onLoad(q) {
    this.setData({ id: q.id || '' });
    const pos = await getStaffPosition().catch(() => '');
    if (pos !== 'ADMIN') { this.setData({ allowed: false }); return; }
    // 没有 id 不请求：否则 footprints 不带 targetId 会拉出全企业（其他商品 / 门店）的动态
    if (!this.data.id) { this.setData({ state: 'missing', missingText: '参数缺失，商品不存在' }); return; }
    this.load();
    this.loadTrends();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.load(); } },
  onPullDownRefresh() {
    if (!this.data.id) { wx.stopPullDownRefresh(); return; }
    Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh());
  },

  async load() {
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.get(this.data.id, { silent: true });
      if (!res.data) { this.setData({ state: 'missing' }); return; }
      this.raw = res.data;
      const p = res.data;
      this.setData({
        state: 'ready',
        d: {
          name: p.name,
          desc: p.description || '暂无简介',
          price: String(Number(svc.toYuan(p.price))),
          shopName: (p.shop && p.shop.name) || '-',
          status: p.status,
          statusName: svc.STATUS[p.status] || '',
          group: ((p.catalogs || [])[0] || svc.DEFAULT_GROUP).name || '默认分组',
          tags: (p.tags || []).map((t) => t.name).filter(Boolean),
        },
      });
    } catch (e) {
      this.setData({ state: this.raw ? 'ready' : (e && e.statusCode === 404 ? 'missing' : 'error') });
    }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints(this.data.id, { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onMore() {
    const off = this.raw.status === 'OFF';
    const items = [off ? '上架' : '下架', '编辑', '删除'];
    wx.showActionSheet({
      itemList: items,
      success: ({ tapIndex }) => {
        if (tapIndex === 0) this.toggleStatus(off);
        if (tapIndex === 1) { this.dirty = true; go(`/subpages/product/product-edit-new/index?mode=edit&id=${this.data.id}`); }
        if (tapIndex === 2) this.remove();
      },
    });
  },
  async toggleStatus(on) {
    try {
      await svc.setStatus(this.data.id, on ? 'on' : 'off');
      toast('操作成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  remove() {
    wx.showModal({
      title: '确认删除此商品？', content: '删除后将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875',
      success: async (r) => {
        if (!r.confirm) return;
        try {
          await svc.remove(this.data.id);
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=PRODUCT_TAG&title=${encodeURIComponent('选择商品标签')}`, { selected: this.raw.tags || [] }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, eid: t.eid || t.id, metadata: { ...(t.metadata || {}), code: 'PRODUCT_TAG' } }));
    try {
      await svc.update({ ...this.raw, tags });
      toast('修改标签成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  async onGroup() {
    const cur = (this.raw.catalogs || [])[0];
    const item = await openPage(`/pages/subpackage/group/single-select/index?kind=product&source=group&checkId=${(cur && cur.id) || 'default'}`, undefined, 'choose').catch(() => undefined);
    if (item === undefined) return;
    try {
      await svc.update({ ...this.raw, catalogs: [item ? { id: item.id, name: item.name } : svc.DEFAULT_GROUP] });
      toast('修改分组成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  onAllTrends() { go(`/compon/trends-list/index?targetType=VINCI_SC_PRODUCT&id=${this.data.id}`); },
});
