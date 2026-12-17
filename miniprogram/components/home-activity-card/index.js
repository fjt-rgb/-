/**
 * 互联活动卡（原 pages/index/components/activity-card-one · ItemCardOne）
 * 标题行「活动名 · 已签约 ›」；灰底统计条 4 格（伙伴数 / 商户数实时统计，门店数 / 采购业绩老版写死 0 → 显示「—」）；
 * 伙伴与商户按已通过合作记录的申请日统计；服务指引前 5 条；常用工具。
 */
const home = require('../../services/home');
const { CONNECTID } = require('../../config/index');
const { go } = require('../../utils/nav');

const { statisticsDate, trendDates } = require('../tab-home/statistics');

const NEW_NAMES = ['新增伙伴数', '新增商户数'];
const ALL_NAMES = ['累计伙伴数', '累计商户数'];
const TOOL_ICON = 'https://fbbc.cdn.bcebos.com/20240220/fe72af6974444cc7a57ef790afd9041c.png';

function summarize(records, metadata) {
  const dates = trendDates();
  return ['partnerRole', 'customerRole'].map((key) => {
    const counts = new Map();
    let total = 0;
    let running = 0;
    let missingDate = false;
    for (const record of records) {
      const role = record.metadata?.role;
      const roles = metadata[key] ?? record.activity?.metadata?.[key];
      if (!role || !String(roles || '').split(',').some((item) => item.trim() === role)) continue;
      total += 1;
      const date = statisticsDate(record.createdTime);
      if (!date) missingDate = true;
      else if (date < dates[0]) running += 1;
      else counts.set(date, (counts.get(date) || 0) + 1);
    }
    const daily = dates.map((date) => counts.get(date) || 0);
    const cumulative = daily.map((count) => {
      running += count;
      return running;
    });
    return { dates, total, daily, cumulative, missingDate };
  });
}

function chart(summary, kind, range, metric) {
  const start = range === 1 ? -30 : -7;
  const names = kind === 'daily' ? NEW_NAMES : ALL_NAMES;
  const data = summary[kind].slice(start);
  const series = summary.missingDate ? [] : [{ name: names[metric], data, color: metric ? 1 : 3 }];
  return { x: summary.dates.slice(start), series };
}

Component({
  properties: { activity: { type: Object, value: null }, sellerId: String },
  data: {
    partners: '—', customers: '—', guide: [], guideMore: false, role: '', showReport: false,
    newNames: NEW_NAMES, allNames: ALL_NAMES, newDate: 0, allDate: 0, toolIcon: TOOL_ICON,
    newMetric: 0, allMetric: 0, partnerState: 'loading',
    newChart: { x: [], series: [] }, allChart: { x: [], series: [] },
  },
  lifetimes: {
    attached() { this.load(); },
    detached() { this.loadRequest = null; },
  },
  methods: {
    async load() {
      const { activity, sellerId } = this.data;
      if (!activity || !activity.id) return;
      const request = this.loadRequest = {};
      const role = sellerId && sellerId === activity.sellerId ? 'owner' : 'partner';
      this.setData({ role, showReport: activity.id === CONNECTID, partnerState: 'loading' });
      const params = { activityId: activity.id };
      if (role === 'partner') params.inviterSellerId = sellerId;
      const metadata = activity.metadata || {};
      await Promise.all([this.loadPartners(params, metadata, request), this.loadGuide(metadata.guideCatalogId, request)]);
    },
    async loadPartners(params, metadata, request) {
      try {
        if (!this.data.sellerId) throw new Error('未获取到企业信息');
        const { data } = await home.listActivityPartners(params);
        if (this.loadRequest !== request) return;
        this.summary = summarize(data, metadata);
        this.draw({ partners: this.summary[0].total, customers: this.summary[1].total, partnerState: 'ready' });
      } catch (error) {
        if (this.loadRequest === request) this.setData({ partnerState: 'error' });
      }
    },
    async loadGuide(catalogId, request) {
      const result = catalogId ? await home.listGuide(catalogId).catch(() => null) : null;
      if (this.loadRequest !== request) return;
      const guide = (result?.data || []).filter((item) => item && item.id);
      this.setData({ guide: guide.slice(0, 5), guideMore: guide.length > 5 });
    },
    draw(patch) {
      if (!this.summary) return this.setData(patch);
      const { newMetric, allMetric, newDate, allDate } = { ...this.data, ...patch };
      this.setData({
        ...patch,
        newChart: chart(this.summary[newMetric], 'daily', newDate, newMetric),
        allChart: chart(this.summary[allMetric], 'cumulative', allDate, allMetric),
      });
    },
    onNewDate(event) { this.draw({ newDate: event.detail.index }); },
    onAllDate(event) { this.draw({ allDate: event.detail.index }); },
    onNewMetric(event) { this.draw({ newMetric: event.detail.index }); },
    onAllMetric(event) { this.draw({ allMetric: event.detail.index }); },
    toDetail() { go(`/subpages/connect/connect-detail/index?id=${this.data.activity.id}`); },
    toGuideAll() { go(`/subpages/connect/connect-partners-school/index?id=${this.data.activity.metadata.guideCatalogId}`); },
    toGuide(e) { go(`/pages/guide/index?id=${e.currentTarget.dataset.id}`); },
    toMarket() {
      const a = this.data.activity;
      go(`/subpages/connect/connect-market/index?sellerId=${a.sellerId}&shopId=${a.metadata.marketShopId}`);
    },
    toReport() { go(`/subpages/connect/connect-report-list/index?role=${this.data.role}`); },
  },
});
