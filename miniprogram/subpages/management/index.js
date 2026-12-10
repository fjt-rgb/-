/**
 * 企业管理首页（原 subpages/management/index）
 * 重构：版本卡取真实企业名、版本与到期日，点进商务中心；统一提示文案；整行可点。
 * 界面同老版：主色导航栏、通栏卡片、行尾只有箭头。
 */
const MENU = require('./menu');
const { getSellerInfo } = require('../../utils/seller');
const { formatDate } = require('../../utils/util');
const { guardAdmin } = require('../../services/ent');
const { go } = require('../../utils/nav');

/** 到期时间可能是秒级时间戳（之前按毫秒显示成 1970 年） */
function toMs(v) {
  const n = Number(v);
  if (!n) return v;
  return n < 1e12 ? n * 1000 : n;
}

const VERSION = { FACILITATOR: 'VIP服务商', SUPPLIER: '供应商版', INDIVIDUAL: '个人版' };

Page({
  data: { groups: MENU, seller: null, state: 'loading' },
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.loadSeller();
  },
  onPullDownRefresh() { this.loadSeller(true); },
  async loadSeller(force = false) {
    try {
      const s = await getSellerInfo(force);
      const end = s && s.metadata && s.metadata.verified_end_time;
      this.setData({
        state: 'ready',
        seller: {
          name: (s && s.name) || '飞冰商务中心',
          version: VERSION[s && s.type] || '企业版',
          end: end ? formatDate(toMs(end), 'YYYY.MM.DD') : '',
        },
      });
    } catch (e) {
      this.setData({ state: 'error' });
    } finally {
      wx.stopPullDownRefresh();
    }
  },
  toBusiness() { go('/pages/subpackage/business-center/index'); },
});
