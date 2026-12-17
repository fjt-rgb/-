/**
 * 战区数据看板（原 taro-base page-area：客户数据 / 门店数据 / 门店排行 / 任务数据）
 * 新增群客户数取 group_customers_news_{1,7,30}（修原取 lost），接口不返回显示「—」（D13）
 */
const data = require('../../../services/data');
const { day, days, mmdd, num, dash, DAY, formatDate } = require('../lib');

const SUBS = ['客户数据', '门店数据', '门店排行', '任务数据'];
const IDS = ['', '#shop', '#rank', '#task'];
const METRICS = ['新增数', '流失数', '客户总数', '流失总数'];
const MKEYS = ['lx_add_nums_1', 'user_lost_nums', 'lx_all_nums', 'user_lost_nums_all'];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, area: { type: Object, value: null } },
  data: { SUBS, METRICS, sub: 0, seen: { 0: true }, state: 'loading', tiles: [], range: 0, metric: 0, x: [], series: [], chartState: 'loading' },
  observers: { 'sellerId, area': function (sid, area) { if (sid && area) this.loadCustomer(); } },
  lifetimes: { detached() { this.disposed = true; } },
  methods: {
    onSub(e) { const i = Number(e.currentTarget.dataset.i); this.setData({ sub: i, [`seen.${i}`]: true }); },
    refresh() {
      if (this.data.sub === 0) return this.loadCustomer();
      const c = this.selectComponent(IDS[this.data.sub]);
      return c && c.refresh ? c.refresh() : null;
    },
    loadMore() { const c = IDS[this.data.sub] && this.selectComponent(IDS[this.data.sub]); return c && c.loadMore ? c.loadMore() : null; },
    lvl() { const a = this.data.area; return { [`level_name${a.grade || 1}`]: a.name }; },
    async loadCustomer() {
      await Promise.all([this.loadTiles(), this.loadChart()]);
    },
    async loadTiles() {
      const { sellerId, area } = this.data;
      if (!sellerId || !area) return;
      const seq = this.tilesSeq = (this.tilesSeq || 0) + 1;
      const active = () => !this.disposed && seq === this.tilesSeq;
      this.setData({ state: 'loading' });
      try {
        const rows = await data.stat(sellerId, 'vinci_seller_date_agg_shop_stat', { startDate: day(0), endDate: day(0), ...this.lvl() });
        if (!active()) return;
        const b = (rows || [])[0] || {};
        this.setData({
          state: 'ready',
          tiles: [
            ['战区总客户数', num(b.lx_all_nums)], ['战区群总客户数', num(b.group_customers)],
            ['流失总客户数', num(b.user_lost_nums_all)], ['战区群流失客户数', num(b.group_customers_lost)],
            ['昨日新增', num(b.lx_add_nums_1)], ['昨日新增群客户数', dash(b.group_customers_news_1)],
            ['7日新增', num(b.lx_add_nums_7)], ['7日新增群客户数', dash(b.group_customers_news_7)],
            ['30日新增', num(b.lx_add_nums_30)], ['30日新增群客户数', dash(b.group_customers_news_30)],
          ].map(([name, value]) => ({ name, value })),
        });
      } catch (e) { if (active()) this.setData({ state: 'error' }); }
    },
    async loadChart() {
      const { sellerId, area, range } = this.data;
      if (!sellerId || !area) return;
      const from = range ? -29 : -6;
      const seq = this.chartSeq = (this.chartSeq || 0) + 1;
      const active = () => !this.disposed && seq === this.chartSeq;
      this.setData({ chartState: 'loading' });
      try {
        const rows = await data.stat(sellerId, 'vinci_seller_date_agg_shop_stat', { startDate: day(from), endDate: day(0), ...this.lvl() });
        if (!active()) return;
        this.rows = Array.isArray(rows) ? rows : [];
        this.setData({ chartState: 'ready' });
        this.draw();
      } catch (e) { if (active()) this.setData({ chartState: 'error' }); }
    },
    draw() {
      const ds = days(this.data.range ? -30 : -7, -1);
      const k = MKEYS[this.data.metric];
      // 统计日为次日（stat_date - 1 天 = 数据日）
      const at = (d) => (this.rows || []).find((r) => formatDate(Number(r.stat_date) ? Number(r.stat_date) - DAY : new Date(String(r.stat_date).replace(/-/g, '/')).getTime() - DAY) === d) || {};
      this.setData({ x: ds.map(mmdd), series: [{ name: METRICS[this.data.metric], data: ds.map((d) => Number(at(d)[k] || 0)), color: 3 }] });
    },
    onRange(e) { this.setData({ range: e.detail.index }); this.loadChart(); },
    onMetric(e) { this.setData({ metric: e.detail.index }); this.draw(); },
  },
});
