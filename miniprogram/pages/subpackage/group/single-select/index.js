/**
 * 通用单选回传（合并 subpages/product/group-select-list、subpages/activitys/group-select-list）
 * ?kind=product|coupon|activity&source=group|shop&checkId=&none=1
 * 回传：openPage(url, undefined, 'choose') → {id,name,...} | null（「不选择」）
 * 重构：始终保留「默认分组」可回到默认；「不选择」回传 null（原回传空串）；门店按门店 id 打勾（原拿分组 id 比对）
 */
const product = require('../../../../services/product');
const { getKind, DEFAULT_GROUP } = require('../kinds');
const { emitBack } = require('../../../../utils/nav');

const SHOP_ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E5%A4%A7%E6%A5%BC.svg';

Page({
  data: { rows: [], state: 'loading', checkId: '', none: false, noneText: '', source: 'group', icon: '', loadingMore: false, finished: true },

  onLoad(q) {
    this.k = getKind(q.kind);
    const source = q.source === 'shop' ? 'shop' : 'group';
    this.setData({
      source,
      checkId: q.checkId || '',
      none: q.none === '1',
      noneText: source === 'shop' ? '不选择关联门店' : '不选择分组',
      icon: source === 'shop' ? SHOP_ICON : this.k.icon,
    });
    wx.setNavigationBarTitle({ title: '选择列表' });
    this.pageNum = 1;
    this.load();
  },
  onPullDownRefresh() { this.pageNum = 1; this.load(); },
  onReachBottom() { if (this.data.source === 'shop' && !this.data.finished && !this.data.loadingMore) this.loadShops(); },

  async load() {
    if (!this.data.rows.length) this.setData({ state: 'loading' });
    try {
      if (this.data.source === 'shop') { this.pageNum = 1; await this.loadShops(true); return; }
      const res = await product.catalogs.all({ type: this.k.catalogType }, { silent: true });
      const rows = [DEFAULT_GROUP].concat((res.data || []).filter((c) => c.id !== 'default').map((c) => ({ id: c.id, name: c.name })));
      this.setData({ rows, state: 'ready' });
    } catch (e) {
      this.setData({ state: this.data.rows.length ? 'ready' : 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  async loadShops(reset) {
    this.setData({ loadingMore: true });
    try {
      const res = await product.listShops({ pageNum: this.pageNum, pageSize: 50, status: 'PUBLISHED' }, { silent: true });
      const got = (res.data || []).map((s) => ({ id: s.id, name: s.name, type: s.type }));
      const rows = reset ? got : this.data.rows.concat(got);
      this.pageNum += 1;
      this.setData({ rows, state: rows.length || this.data.none ? 'ready' : 'empty', finished: rows.length >= (res.total || 0) || got.length < 50 });
    } catch (e) {
      if (reset) this.setData({ state: 'error' });
    } finally { this.setData({ loadingMore: false }); }
  },
  onPick(e) { emitBack(this, this.data.rows[e.currentTarget.dataset.i], 'choose'); },
  onNone() { emitBack(this, null, 'choose'); },
});
