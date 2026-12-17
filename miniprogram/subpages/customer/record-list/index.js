/**
 * 客户记录列表（合并 user-detail-event-list、user-detail-activity-list 与旧画像四类记录浮层，C9）
 * kind：follow 跟进记录 · track 行为轨迹 · scan 扫码记录 · form 填表记录 · order 成交信息 · activity 参与活动 · coupon 客户卡券
 * 20 条一页；跟进记录显示真实跟进日期；统一空状态
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/customer');
const { getSellerId } = require('../../../utils/seller');
const { formatDate } = require('../../../utils/util');

const TITLES = { follow: '跟进记录', track: '行为轨迹', scan: '扫码记录', form: '填表记录', order: '成交信息', activity: '活动列表', coupon: '卡券列表' };
const fmt = (v) => formatDate(v, 'YYYY-MM-DD HH:mm') || '—';
const EMPTY = { follow: '暂无跟进记录', track: '暂无行为轨迹', scan: '暂无扫码记录', form: '暂无填表记录', order: '暂无成交信息', activity: '暂未参与活动', coupon: '暂无卡券' };
const pickList = (d) => (d && (d.list || d.records)) || (Array.isArray(d) ? d : []);

function eventRow(ev) {
  const ct = svc.parse(ev.content, {}) || {};
  const v = ct.value || {};
  return {
    id: ev.id || ev.createTime, time: fmt(ev.createTime || ev.createdTime), tag: ev.eventTypeName || ct.typeName || '',
    follower: ev.followerName || '', title: ct.typeName || ev.eventTypeName || '',
    plan: ct.type === 'ADD_PLAN', date: v.date || '', text: v.explain || (typeof ct === 'string' ? ct : ''),
    imgs: v.imgList || [],
  };
}

Page({
  behaviors: [pagedList],
  data: { kind: 'follow', emptyText: '暂无记录', sellerId: '', open: {} },
  async onLoad(q) {
    this.pageSize = 20;
    const kind = TITLES[q.kind] ? q.kind : 'follow';
    // 原 user-detail-activity-list 入参为 thirdUnionId，兼容
    this.q = { unionId: q.unionId || q.thirdUnionId || '', externalUserId: q.externalUserId || '' };
    this.buyerId = q.buyerId || '';
    wx.setNavigationBarTitle({ title: TITLES[kind] });
    this.setData({ kind, emptyText: EMPTY[kind], sellerId: await getSellerId().catch(() => '') });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const { kind } = this.data;
    const q = this.q;
    if (kind === 'activity') {
      if (!q.unionId) return { data: [], total: 0 };
      const res = await svc.listParticipants(q.unionId, pageNum, pageSize, { silent: true });
      return { total: res.total, data: (res.data || []).map((p) => ({ id: p.id, img: (p.activity && p.activity.media && p.activity.media[0] && p.activity.media[0].url) || '', name: (p.activity && p.activity.name) || '未命名活动', time: fmt(p.createdTime) })) };
    }
    if (kind === 'coupon') {
      // 原「查看全部卡券」进企业卡券管理列表、不按客户过滤（老版缺陷）→ 本客户卡券
      if (!q.unionId) return { data: [], total: 0 };
      const res = await svc.listCoupons(q.unionId, pageNum, pageSize, { silent: true });
      const now = Date.now();
      return { total: res.total, data: (res.data || []).map((x) => {
        const mold = x.mold || {};
        const end = x.endTime || mold.endTime;
        return { id: x.id, name: mold.name || x.name || '-', time: fmt(x.createdTime), valid: !end || end > now };
      }) };
    }
    if (kind === 'order') {
      if (!this.buyerId) return { data: [], total: 0 };
      const res = await svc.listOrders({ page: pageNum, pageNum, pageSize, buyerId: this.buyerId }, { silent: true });
      return { total: res.total, data: (res.data || []).map((o) => ({ id: o.id, time: fmt(o.createTime || o.createdTime), name: o.title || o.subject || o.name || `订单 ${o.id}`, fee: (Number(o.totalFee || 0) / 100).toFixed(2), status: o.statusName || o.status || '' })) };
    }
    if (!q.unionId && !q.externalUserId) return { data: [], total: 0 };
    if (kind === 'follow' || kind === 'track') {
      const p = { page: pageNum, pageSize, eventType: 'CUSTOM_EVENT', ...q };
      if (kind === 'track') p.eqType = false;
      const { data } = await svc.scrm('/customer/event/c/listV2', p, {}, { silent: true });
      return { total: (data && data.total) || 0, data: pickList(data).map(eventRow) };
    }
    if (kind === 'form') {
      const { data } = await svc.scrm('/customer/c/detailV2', { page: pageNum, pageSize, ...q }, {}, { silent: true });
      return {
        total: (data && data.total) || 0,
        data: pickList(data).map((f, i) => {
          const setting = svc.parse(f.formSetting, {}) || {};
          const content = svc.parse(f.formContent, {}) || {};
          const vals = content.mainFormData || [];
          const items = (setting.mainFormData || []).map((s, j) => {
            let v = vals[j];
            if (v && typeof v === 'object') v = v.value != null ? v.value : JSON.stringify(v);
            if (Array.isArray(v)) v = v.join('、');
            return { label: s.label || s.title || s.name || `字段${j + 1}`, value: v == null || v === '' ? '—' : String(v) };
          });
          return { id: f.id || `${pageNum}-${i}`, name: f.formName || '表单', time: fmt(f.createTime), items };
        }),
      };
    }
    // scan：按天分组（一次返回），展开时再取当天明细
    if (pageNum > 1) return { data: [], total: this.data.list.length };
    const { data } = await svc.scrm('/statistic/h5visitRecord', { page: 1, pageSize: 999, isGroupByDay: true, unionId: q.unionId, externalUserId: q.unionId ? '' : q.externalUserId }, {}, { silent: true });
    const rec = pickList(data)[0] || {};
    this.reachDays = rec.reachDays || 0;
    const days = (rec.groupByDays || []).map((d) => ({ id: String(d.day), day: d.day, date: formatDate(d.day), count: d.dayCount || 0, detail: null }));
    return { data: days, total: days.length };
  },

  /** 扫码：展开某天明细 */
  async onDay(e) {
    const i = e.currentTarget.dataset.i;
    const row = this.data.list[i];
    const key = `open.${row.id}`;
    if (this.data.open[row.id]) { this.setData({ [key]: false }); return; }
    this.setData({ [key]: true });
    if (row.detail || row.detailLoading) return;
    const seq = this._seq;
    this.setData({ [`list[${i}].detailLoading`]: true, [`list[${i}].detailError`]: false });
    const start = new Date(row.day); start.setHours(0, 0, 0, 0);
    const end = new Date(row.day); end.setHours(23, 59, 59, 999);
    try {
      const { data } = await svc.scrm('/statistic/h5visitRecord', { page: 1, pageSize: 999, startDate: start.getTime(), endDate: end.getTime(), ...this.q }, {}, { silent: true });
      if (seq !== this._seq) return;
      this.setData({ [`list[${i}].detail`]: pickList(data).map((x) => ({ t: formatDate(x.statTime, 'HH:mm:ss'), name: x.contactName || '未命名' })) });
    } catch (err) {
      if (seq === this._seq) this.setData({ [`list[${i}].detailError`]: true });
    } finally {
      if (this.data.list[i] === row) this.setData({ [`list[${i}].detailLoading`]: false });
    }
  },
  onFormToggle(e) { const id = e.currentTarget.dataset.id; this.setData({ [`open.${id}`]: !this.data.open[id] }); },
  onPreview(e) { const { urls, current } = e.currentTarget.dataset; wx.previewImage({ urls, current }); },
});
