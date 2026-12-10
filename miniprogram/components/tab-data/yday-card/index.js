/**
 * 昨日数据（vinci_connect_operate_data）：扫码人数、新扫码数、新增客户、流失客户、扫码次数、新增群客户、流失群客户
 * 两行四列，日 / 周 / 月环比；流失群客户取 group_customers_lost_*_ratio（修原取 news）
 * 老客户数原写死「-」、无接口：保留格子显示「—」（B1）；plain 时为白底块内分节
 */
const data = require('../../../services/data');
const { ratios, ratio, num } = require('../lib');

const ITEMS = [
  ['扫码人数', 'h5visit_nums', 'h5visit_nums'],
  ['新扫码数', 'h5visit_nums_new', 'h5visit_nums_new'],
  ['新增客户', 'add_nums', 'add_nums'],
  ['流失客户', 'lost_nums', 'lost_nums'],
  ['扫码次数', 'h5visit_times', 'h5visit_times'],
  ['老客户数', '', ''],
  ['新增群客户', 'group_customers_news_1', 'group_customers_news'],
  ['流失群客户', 'group_customers_lost_1', 'group_customers_lost'],
];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, plain: Boolean },
  data: { state: 'loading', items: [] },
  observers: { sellerId(v) { if (v) this.refresh(); } },
  methods: {
    async refresh() {
      if (!this.data.sellerId) return;
      if (!this.data.items.length) this.setData({ state: 'loading' });
      try {
        const rows = await data.stat(this.data.sellerId, 'vinci_connect_operate_data');
        const o = (Array.isArray(rows) ? rows[0] : rows) || {};
        this.setData({ state: 'ready', items: ITEMS.map(([name, k, rk]) => (k
          ? { name, value: num(o[k]), r: ratios(o, rk) }
          : { name, value: '—', r: [ratio(), ratio(), ratio()] })) });
      } catch (e) { this.setData({ state: 'error' }); }
    },
  },
});
