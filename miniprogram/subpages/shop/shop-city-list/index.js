/**
 * 门店城市区域（原 src/subpages/shop/shop-city-list，AtIndexes）
 * 按拼音首字母分组「城市（门店数）」；右侧字母索引；点城市进该城市门店列表
 */
const svc = require('../../../services/shop');
const { go } = require('../../../utils/nav');
const { R, isAdmin } = require('../lib');

Page({
  data: { denied: false, state: 'loading', groups: [], letters: [], into: '', kw: '' },
  async onLoad() {
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load().then(() => wx.stopPullDownRefresh()); },
  async load() {
    if (!this.rows) this.setData({ state: 'loading' });
    try {
      const res = await svc.countByLocation();
      this.rows = (res.data || []).filter((r) => r.city && r.city.code);
      this.build();
    } catch (e) { this.setData({ state: this.rows ? 'ready' : 'error' }); }
  },
  build() {
    const kw = this.data.kw;
    const map = {};
    this.rows.filter((r) => !kw || (r.city.name || '').includes(kw)).forEach((r) => {
      const k = ((r.pinyin || '#')[0] || '#').toUpperCase();
      const key = /[A-Z]/.test(k) ? k : '#';
      (map[key] = map[key] || []).push({ code: r.city.code, name: r.city.name, count: r.count || 0 });
    });
    const letters = Object.keys(map).sort((a, b) => (a === '#') - (b === '#') || a.localeCompare(b));
    this.setData({ groups: letters.map((k) => ({ k, items: map[k] })), letters, state: letters.length ? 'ready' : 'empty' });
  },
  onSearch(e) { this.setData({ kw: e.detail.value }); if (this.rows) this.build(); },
  onLetter(e) { this.setData({ into: `L-${e.currentTarget.dataset.k}` }); },
  onCity(e) {
    const { code, name } = e.currentTarget.dataset;
    go(`${R.list}?cityCode=${code}&title=${encodeURIComponent(name)}`);
  },
});
