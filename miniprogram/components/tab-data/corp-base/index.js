/**
 * 企业数据 › 基础（原 taro-base page-corp/corp-tab-base）
 * 一个白底块：十二个指标块（今日新增（飞冰）原写死「-」，无接口显示「—」）+ 实时访问 + 昨日数据 + 客户数据折线
 * 「扫码人数」改取 h5visit_num.h5visit_nums 按日期对齐（修原取 lost_nums）
 */
const data = require('../../../services/data');
const { day, days, mmdd, num } = require('../lib');

const NONE = '—';

const METRICS = ['新增数', '流失数', '客户总数', '流失总数', '扫码人数'];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String },
  data: { state: 'loading', tiles: [], tilesError: false, range: 0, metric: 0, METRICS, x: [], series: [], chartState: 'loading' },
  observers: { sellerId(v) { if (v) this.refresh(); } },
  lifetimes: { detached() { this.disposed = true; } },
  methods: {
    async refresh() {
      const sid = this.data.sellerId;
      if (!sid) return;
      const children = this.loadedSeller === sid ? ['#rt', '#yd'].map((selector) => {
        const child = this.selectComponent(selector);
        return child && child.refresh();
      }) : [];
      this.loadedSeller = sid;
      await Promise.all([this.loadTiles(sid), this.loadChart(), ...children]);
    },
    async loadTiles(sid) {
      const seq = this.tilesSeq = (this.tilesSeq || 0) + 1;
      const sources = {};
      let finished = 0;
      let failed = 0;
      this.setData({ state: 'loading', tilesError: false });
      const update = async (name, promise) => {
        try { sources[name] = (await promise) || {}; } catch (e) { failed += 1; }
        finished += 1;
        if (this.disposed || this.tilesSeq !== seq || this.data.sellerId !== sid) return;
        if (finished === failed) {
          if (finished === 3) this.setData({ state: 'error' });
          return;
        }
        const value = (source, field) => sources[source] ? num(sources[source][field]) : NONE;
        this.setData({
          state: 'ready', tilesError: failed > 0,
          tiles: [
            ['企微总客户数', value('corp', 'lxCustomerCount')], ['流失总客户数', value('basic', 'seller_lost_nums')],
            ['客户群人数', value('corp', 'corpGroupCustomerCount')], ['客户群总数', value('corp', 'corpGroupCount')],
            ['今日新增', value('corp', 'todayIncreaseCustomerCount')], ['今日新增（飞冰）', NONE],
            ['昨日新增', value('basic', 'add_nums')], ['昨日新增（飞冰）', value('fb', 'add_nums_fb')],
            ['7日新增', value('basic', 'add_nums_7_day')], ['7日新增（飞冰）', value('fb', 'add_nums_fb7')],
            ['30日新增', value('basic', 'add_nums_30_day')], ['30日新增（飞冰）', value('fb', 'add_nums_fb30')],
          ].map(([label, count]) => ({ name: label, value: count })),
        });
      };
      const yesterday = day(-1);
      const daily = (rows) => (rows || []).find((row) => String(row.stat_date || row.date || yesterday).slice(0, 10) === yesterday);
      await Promise.all([
        update('corp', data.getSeller(sid).then((seller) => seller && seller.corpStatisticsVo)),
        update('basic', data.stat(sid, 'common_seller_stat', { startDate: yesterday, endDate: yesterday }).then(daily)),
        update('fb', data.stat(sid, 'vinci_rpt_custome_login_stat', { startDate: yesterday, endDate: yesterday }).then(daily)),
      ]);
    },
    retryTiles() {
      return this.loadTiles(this.data.sellerId);
    },
    async loadChart() {
      const sid = this.data.sellerId;
      if (!sid) return;
      const range = this.data.range;
      const from = range ? -30 : -7;
      const seq = this.chartSeq = (this.chartSeq || 0) + 1;
      this.setData({ chartState: 'loading' });
      try {
        const [rows, visits] = await Promise.all([
          data.stat(sid, 'common_seller_stat', { startDate: day(from), endDate: day(-1) }),
          data.stat(sid, 'h5visit_num', { startDate: day(from), endDate: day(-1) }),
        ]);
        if (this.disposed || seq !== this.chartSeq || this.data.sellerId !== sid) return;
        this.rows = Array.isArray(rows) ? rows : [];
        this.visits = Array.isArray(visits) ? visits : [];
        this.setData({ chartState: 'ready' });
        this.draw();
      } catch (e) {
        if (!this.disposed && seq === this.chartSeq && this.data.sellerId === sid) this.setData({ chartState: 'error' });
      }
    },
    draw() {
      const dates = days(this.data.range ? -30 : -7, -1);
      const m = this.data.metric;
      const key = ['add_nums', 'lost_nums', 'seller_add_nums', 'seller_lost_nums', 'h5visit_nums'][m];
      const src = m === 4 ? this.visits : this.rows;
      const at = (d) => (src || []).find((r) => String(r.stat_date).slice(0, 10) === d || r.date === d);
      this.setData({
        x: dates.map(mmdd),
        series: [{ name: METRICS[m], data: dates.map((d) => Number((at(d) || {})[key] || 0)), color: 3 }],
      });
    },
    onRange(e) { this.setData({ range: e.detail.index }); this.loadChart(); },
    onMetric(e) { this.setData({ metric: e.detail.index }); this.draw(); },
  },
});
