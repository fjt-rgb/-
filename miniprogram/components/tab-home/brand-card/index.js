/**
 * 品牌数据卡（原 pages/index/components/activity-card-two · ItemCardTwo，仅管理员）
 * 统计条取 common_seller_stat 当天：门店数 / 客户数 / 客户群数 / 群客户数，取不到显示「—」；
 * 两组图老版指标全是「(开发中)」且恒为 0（无接口）→ 空坐标 +「暂无数据」。
 */
const home = require('../../../services/home');
const { formatDate } = require('../../../utils/util');

const show = (v) => (v === undefined || v === null || v === '' ? '—' : v);

Component({
  data: {
    stats: ['—', '—', '—', '—'],
    newNames: ['新门店数', '新客户数', '新群数', '新群客户数'],
    allNames: ['总门店数', '总客户数', '总群数', '总群客户数'],
    newDate: 0, allDate: 0,
  },
  lifetimes: {
    attached() { this.refresh(); },
  },
  methods: {
    async refresh() {
      const row = await home.brandStat(formatDate(Date.now())).catch(() => null);
      if (!row) return;
      this.setData({ stats: [show(row.shop_nums), show(row.seller_add_nums), show(row.group_nums), show(row.group_custome_nums)] });
    },
    onNewDate(e) { this.setData({ newDate: e.detail.index }); },
    onAllDate(e) { this.setData({ allDate: e.detail.index }); },
  },
});
