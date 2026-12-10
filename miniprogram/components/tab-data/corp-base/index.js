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
  data: { state: 'loading', tiles: [], range: 0, metric: 0, METRICS, x: [], series: [], chartState: 'loading' },
  observers: { sellerId(v) { if (v) this.refresh(); } },
  methods: {
    async refresh() {
      const sid = this.data.sellerId;
      if (!sid) return;
      ['#rt', '#yd'].forEach((s) => { const c = this.selectComponent(s); if (c && this.loaded) c.refresh(); });
      this.loaded = true;
      if (!this.data.tiles.length) this.setData({ state: 'loading' });
      try {
        const [seller, basic, fbRows] = await Promise.all([
          data.getSeller(sid),
          data.stat(sid, 'common_seller_stat', { startDate: day(-1), endDate: day(0) }),
          data.stat(sid, 'vinci_rpt_custome_login_stat', { startDate: day(-1), endDate: day(-1) }),
        ]);
        const v = (seller && seller.corpStatisticsVo) || {};
        const b = { ...((basic || [])[0] || {}), ...((fbRows || [])[0] || {}) };
        this.setData({
          state: 'ready',
          tiles: [
            ['企微总客户数', v.lxCustomerCount], ['流失总客户数', b.seller_lost_nums],
            ['客户群人数', v.corpGroupCustomerCount], ['客户群总数', v.corpGroupCount],
            ['今日新增', v.todayIncreaseCustomerCount], ['今日新增（飞冰）', NONE], // B1：无接口，显示「—」
            ['昨日新增', b.add_nums], ['昨日新增（飞冰）', b.add_nums_fb],
            ['7日新增', b.add_nums_7_day], ['7日新增（飞冰）', b.add_nums_fb7],
            ['30日新增', b.add_nums_30_day], ['30日新增（飞冰）', b.add_nums_fb30],
          ].map(([name, value]) => ({ name, value: value === NONE ? NONE : num(value) })),
        });
      } catch (e) { this.setData({ state: 'error' }); }
      this.loadChart();
    },
    async loadChart() {
      const sid = this.data.sellerId;
      const from = this.data.range ? -30 : -7;
      this.setData({ chartState: this.rows ? 'ready' : 'loading' });
      try {
        const [rows, visits] = await Promise.all([
          data.stat(sid, 'common_seller_stat', { startDate: day(from), endDate: day(-1) }),
          data.stat(sid, 'h5visit_num', { startDate: day(from), endDate: day(-1) }),
        ]);
        this.rows = Array.isArray(rows) ? rows : [];
        this.visits = Array.isArray(visits) ? visits : [];
        this.setData({ chartState: 'ready' });
        this.draw();
      } catch (e) { this.setData({ chartState: 'error' }); }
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
