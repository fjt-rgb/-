/**
 * 报备列表（原 subpages/connect/connect-report-list，仅白名单活动 CONNECTID）
 * 重构：role 缺省时按活动归属判定（原首页进入不带 role，发起方被当伙伴过滤）；完成态统一「报备成功」；版式复刻原「报备状态 / 更新时间 / 申请企业」三行，状态按企业微信色板着色；空态「暂无报备」。
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/connect');
const { REPORT_STATUS, parseJSON } = require('../utils');
const { getSellerId } = require('../../../utils/seller');
const { formatDate } = require('../../../utils/util');
const { go } = require('../../../utils/nav');
const { CONNECTID } = require('../../../config/index');

Page({
  behaviors: [pagedList],
  data: { role: '' },
  pageSize: 20,
  async onLoad(q) {
    this.mySellerId = await getSellerId();
    let role = q.role || '';
    if (!role) {
      const res = await svc.getActivity(q.id || CONNECTID, { silent: true }).catch(() => null);
      role = res && res.data && res.data.sellerId === this.mySellerId ? 'owner' : 'partner';
    }
    this.setData({ role });
    this.reload();
    this.loaded = true;
  },
  onShow() { if (this.loaded) this.reload(); },
  async fetchPage({ pageNum, pageSize }) {
    const params = { pageNum, pageSize, targetId: CONNECTID, type: 'SUBSIDY_REPORT', sort: 'modifiedTime,desc' };
    if (this.data.role !== 'owner') params.sellerId = this.mySellerId;
    const res = await svc.listContents(params, { silent: true });
    return {
      total: res.total,
      data: (res.data || []).map((it) => {
        const md = it.metadata || {};
        const status = md.status || 'apply';
        return {
          id: it.id, status, statusText: REPORT_STATUS[status],
          reportName: (parseJSON(md.reportSeller, {}) || {}).name || '-',
          applyName: (parseJSON(md.applySeller, {}) || {}).name || '-',
          time: formatDate(it.modifiedTime, 'YYYY-MM-DD HH:mm:ss'),
        };
      }),
    };
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  onTap(e) { go(`/subpages/connect/connect-report-edit/index?id=${e.currentTarget.dataset.id}&role=${this.data.role}`); },
  onAdd() { go(`/subpages/connect/connect-report-edit/index?role=${this.data.role}`); },
});
