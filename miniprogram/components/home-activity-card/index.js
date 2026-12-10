/**
 * 互联活动卡（原 pages/index/components/activity-card-one · ItemCardOne）
 * 标题行「活动名 · 已签约 ›」；灰底统计条 4 格（伙伴数 / 商户数实时统计，门店数 / 采购业绩老版写死 0 → 显示「—」）；
 * 增量 / 全量两组图（老版恒为 0，无接口 → 空坐标 +「暂无数据」）；服务指引前 5 条；常用工具。
 */
const home = require('../../services/home');
const { CONNECTID } = require('../../config/index');
const { go } = require('../../utils/nav');

const NEW_NAMES = ['新伙伴数', '新采购业绩', '新商户数', '新门店数', '新桌台数', '新客户数', '新群客户数'];
const ALL_NAMES = ['总伙伴数', '总采购业绩', '总商户数', '总门店数', '总桌台数', '总客户数', '总群客户数'];
const TOOL_ICON = 'https://fbbc.cdn.bcebos.com/20240220/fe72af6974444cc7a57ef790afd9041c.png';

Component({
  properties: { activity: { type: Object, value: null }, sellerId: String },
  data: {
    partners: '—', customers: '—', guide: [], guideMore: false, role: '', showReport: false,
    newNames: NEW_NAMES, allNames: ALL_NAMES, newDate: 0, allDate: 0, toolIcon: TOOL_ICON,
  },
  lifetimes: {
    attached() { this.load(); },
  },
  methods: {
    async load() {
      const a = this.data.activity;
      if (!a) return;
      const md = a.metadata || {};
      const role = this.data.sellerId === a.sellerId ? 'owner' : 'partner';
      this.setData({ role, showReport: a.id === CONNECTID });
      const params = { activityId: a.id };
      if (role === 'partner') params.inviterSellerId = this.data.sellerId;
      const [ps, gs] = await Promise.all([
        home.listActivityPartners(params).catch(() => null),
        md.guideCatalogId ? home.listGuide(md.guideCatalogId).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      ]);
      const patch = {};
      if (ps) {
        let partners = 0; let customers = 0;
        (ps.data || []).forEach((it) => {
          const r = it.metadata && it.metadata.role;
          const am = (it.activity && it.activity.metadata) || {};
          if (r && String(am.partnerRole || '').includes(r)) partners += 1;
          if (r && String(am.customerRole || '').includes(r)) customers += 1;
        });
        Object.assign(patch, { partners, customers });
      }
      const guide = (gs.data || []).filter((g) => g && g.id);
      Object.assign(patch, { guide: guide.slice(0, 5), guideMore: guide.length > 5 });
      this.setData(patch);
    },
    /** 老版两组图只切标签，图不变 */
    onNewDate(e) { this.setData({ newDate: e.detail.index }); },
    onAllDate(e) { this.setData({ allDate: e.detail.index }); },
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
