/**
 * 飞冰平台数据（原 taro-base page-platform）：页签 总览 / 使用统计 / 收入统计 / 合作统计
 * 总览：昨日客户数据、昨日商户数据（日 / 周 / 月环比）+ 实时访问数据
 * 扫码人数环比取 uv_nums_*_ratio（修原取 pv）；企微好友删除人数原写死，显示「—」
 * 使用 / 收入 / 合作统计原请求均已注释（图表恒空）：保留页签，显示「暂未开放」（B1）
 */
const data = require('../../../services/data');
const { ratios, ratio, num } = require('../lib');

const CUSTOMER = [['扫码人数', 'uv_nums_1', 'uv_nums'], ['新扫码数', 'uv_nums_new_1', 'uv_nums_new'], ['新增客户', 'add_nums_1', 'add_nums'], ['流失客户', 'lost_nums_1', 'lost_nums']];
const SELLER = [['新商户数', 'seller_nums_1', 'seller_nums'], ['新门店数', 'shop_nums_1', 'shop_nums'], ['新桌台数', 'contact_nums_1', 'contact_nums'], ['企微好友删除人数', '', '']];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String },
  data: { state: 'loading', cards: [], tab: 0, tabs: ['总览', '使用统计', '收入统计', '合作统计'] },
  observers: { sellerId(v) { if (v) this.refresh(); } },
  methods: {
    async refresh() {
      const rt = this.selectComponent('#rt');
      if (rt && this.loaded) rt.refresh();
      this.loaded = true;
      if (!this.data.cards.length) this.setData({ state: 'loading' });
      try {
        const rows = await data.stat(this.data.sellerId, 'connect_platform_data');
        const o = (Array.isArray(rows) ? rows[0] : rows) || {};
        const mk = (list) => list.map(([name, k, rk]) => (k
          ? { name, value: num(o[k]), r: ratios(o, rk) }
          : { name, value: '—', r: [ratio(), ratio(), ratio()] }));
        this.setData({ state: 'ready', cards: [{ title: '昨日客户数据', items: mk(CUSTOMER) }, { title: '昨日商户数据', items: mk(SELLER) }] });
      } catch (e) { this.setData({ state: 'error' }); }
    },
    onTab(e) { this.setData({ tab: e.detail.index }); },
    loadMore() {},
  },
});
