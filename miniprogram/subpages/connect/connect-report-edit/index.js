/**
 * 活跃补贴报备（原 subpages/connect/connect-report-edit）
 * 伙伴：用 6 位企业服务码给报备企业提交 / 修改；发起方：开始受理、给出结果（成功 / 驳回 + 原因）。
 * 重构：读接口静默、失败走统一错误态；报备企业默认本企业；结果写入改为顺序执行，失败停在断点可「重试」；活动与回写企业 id 读 config（CONNECTID / CORPID）。
 */
const svc = require('../../../services/connect');
const { REPORT_STATUS, parseJSON } = require('../utils');
const { getSellerId, getSellerInfo } = require('../../../utils/seller');
const { toast } = require('../../../utils/util');
const { CONNECTID, CORPID } = require('../../../config/index');

const STEPS = {
  none: [[{ title: '提交' }, { title: '受理' }, { title: '结果' }], 0],
  apply: [[{ title: '提交', status: 'success' }, { title: '受理' }, { title: '结果' }], 1],
  processing: [[{ title: '提交', status: 'success' }, { title: '受理', status: 'success' }, { title: '结果' }], 2],
  done: [[{ title: '提交', status: 'success' }, { title: '受理', status: 'success' }, { title: '结果', status: 'success' }], 3],
  fail: [[{ title: '提交', status: 'success' }, { title: '受理', status: 'success' }, { title: '结果', status: 'error' }], 3],
};

Page({
  data: {
    id: '', role: '', state: 'loading',
    code: '', reportSeller: null, applySeller: null, status: '', description: '',
    disabled: false, steps: STEPS.none[0], current: 0,
    result: '', reason: '', resultText: REPORT_STATUS, submitting: false, pending: false,
    sellerShow: false, sellers: [], sellerLoading: false, sellerDone: false, sellerError: false, kw: '',
  },

  async onLoad(q) {
    this.setData({ id: q.id || '', role: q.role || '' });
    this.mySellerId = await getSellerId();
    this.load();
  },
  onPullDownRefresh() {
    if (this.data.submitting || this.data.pending) return wx.stopPullDownRefresh();
    return this.load();
  },

  async load() {
    try {
      if (this.data.id) {
        const res = await svc.getContent(this.data.id, { silent: true });
        const c = res.data || {};
        const md = c.metadata || {};
        const status = md.status || 'apply';
        this.raw = c;
        this.setData({
          state: 'ready', disabled: true, code: c.body || '', status, description: c.description || '',
          reportSeller: parseJSON(md.reportSeller, null), applySeller: parseJSON(md.applySeller, null),
          steps: (STEPS[status] || STEPS.apply)[0], current: (STEPS[status] || STEPS.apply)[1],
          result: '', reason: '',
        });
      } else {
        const applySeller = await this.loadApplySeller();
        this.setData({
          state: 'ready', applySeller,
          // 默认本企业（未报备时）
          reportSeller: applySeller && applySeller.sellerId !== CORPID && applySeller.status === 'none' ? applySeller : null,
        });
      }
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },

  /** 本企业在白名单活动里的加入记录（发起企业自身取企业信息） */
  async loadApplySeller() {
    if (this.mySellerId === CORPID) {
      const s = await getSellerInfo();
      return { name: s.name, logo: s.logo, sellerId: s.id };
    }
    const res = await svc.listPartnersV3({ activityId: CONNECTID, state: 'agreed', append: 'ACTIVITY', partnerSellerId: this.mySellerId }, { silent: true });
    const p = (res.data || [])[0];
    if (!p) return null;
    return { partnerId: p.id, name: (p.seller || {}).name, logo: ((p.seller || {}).metadata || {}).logo, sellerId: (p.seller || {}).id, status: (p.metadata || {}).reportStatus || 'none' };
  },

  onCode(e) { this.setData({ code: e.detail.value }); },
  onEditInfo() { this.setData({ disabled: false }); },

  /* ---------- 选择报备企业 ---------- */
  openSellers() {
    if (this.data.submitting || this.data.disabled) return;
    if (this.data.id) { toast('不可修改报备企业'); return; }
    this.setData({ sellerShow: true, kw: '' });
    this.loadSellers(true);
  },
  closeSellers() { this.setData({ sellerShow: false }); },
  onSellerSearch(e) { this.setData({ kw: e.detail.value }); this.loadSellers(true); },
  onSellerMore() { this.loadSellers(false); },
  async loadSellers(reset) {
    if (!reset && (this.data.sellerLoading || this.data.sellerDone)) return;
    this.sellerPage = reset ? 1 : (this.sellerPage || 1);
    const seq = (this.sellerSeq = (this.sellerSeq || 0) + (reset ? 1 : 0));
    this.setData({ sellerLoading: true, sellerError: false, ...(reset ? { sellers: [], sellerDone: false } : {}) });
    try {
      const params = { pageNum: this.sellerPage, pageSize: 20, activityId: CONNECTID, state: 'agreed', append: 'ACTIVITY' };
      if (this.mySellerId !== CORPID) params.inviterSellerId = this.mySellerId;
      if (this.data.kw) params.sellerNameLike = this.data.kw;
      const res = await svc.listPartners(params, { silent: true });
      if (seq !== this.sellerSeq) return;
      const rows = (res.data || []).map((it) => {
        const status = (it.metadata || {}).reportStatus || 'none';
        return { partnerId: it.id, name: (it.seller || {}).name, logo: ((it.seller || {}).metadata || {}).logo, sellerId: (it.seller || {}).id, status, statusText: REPORT_STATUS[status] };
      });
      const sellers = reset ? rows : this.data.sellers.concat(rows);
      this.sellerPage += 1;
      this.setData({ sellers, sellerLoading: false, sellerDone: rows.length < 20 || sellers.length >= (res.total || 0) });
    } catch (e) {
      if (seq === this.sellerSeq) this.setData({ sellerLoading: false, sellerError: true });
    }
  },
  pickSeller(e) {
    const { i, self } = e.currentTarget.dataset;
    const s = self ? this.data.applySeller : this.data.sellers[i];
    if (!s || s.status !== 'none') return;
    this.setData({ reportSeller: s, sellerShow: false });
  },

  /* ---------- 提交 / 修改报备 ---------- */
  async onSubmit() {
    const { reportSeller, applySeller, code, id, submitting } = this.data;
    if (submitting || this.data.disabled || this.data.pending) return;
    if (!reportSeller) { toast('请选择报备企业'); return; }
    if (!/^[0-9A-Z]{6}$/.test(code)) { toast('请输入 6 位企业服务码'); return; }
    const data = {
      ...(this.raw || {}),
      type: 'SUBSIDY_REPORT', body: code, bodyFormat: 'TEXT',
      target: { id: CONNECTID, type: 'VINCI_SC_ACTIVITY', name: '' },
      metadata: { ...((this.raw && this.raw.metadata) || {}), applySeller: JSON.stringify(applySeller || {}), reportSeller: JSON.stringify(reportSeller), status: 'apply' },
    };
    this.setData({ submitting: true });
    try {
      const res = id ? await svc.updateReport({ ...data, id }) : await svc.createReport(data);
      const newId = id || (res && res.data && res.data.id);
      this.setData({ id: newId || '', disabled: true });
      this.queue = reportSeller.partnerId ? [() => svc.setPartnerMetadataOf(CORPID, reportSeller.partnerId, 'reportStatus', 'apply')] : [];
      this.queueIdx = 0;
      this.successText = id ? '修改成功' : '提交成功';
      await this.continueSteps();
    } catch (e) {
      this.setData({ submitting: false });
    }
  },

  /* ---------- 发起方受理与结果（顺序执行，断点续做） ---------- */
  onStartProcess() {
    this.runSteps([
      () => svc.setContentMetadata(this.data.id, 'status', 'processing'),
      () => this.writePartnerStatus('processing'),
    ]);
  },
  onResult(e) { this.setData({ result: Number(e.detail.value) === 0 ? 'done' : 'fail' }); },
  onReason(e) { this.setData({ reason: e.detail.value }); },
  onSubmitResult() {
    const { result, reason } = this.data;
    if (!result) { toast('请选择结果状态'); return; }
    if (result === 'fail' && !reason.trim()) { toast('请输入驳回原因'); return; }
    const steps = [];
    if (result === 'fail') steps.push(() => svc.putContent({ ...this.raw, id: this.data.id, description: reason.trim() }));
    steps.push(() => svc.setContentMetadata(this.data.id, 'status', result));
    steps.push(() => this.writePartnerStatus(result));
    this.runSteps(steps);
  },
  writePartnerStatus(status) {
    const rs = this.data.reportSeller || {};
    return rs.partnerId ? svc.setPartnerMetadataOf(CORPID, rs.partnerId, 'reportStatus', status) : Promise.resolve();
  },
  async runSteps(steps) {
    if (this.data.submitting || this.data.pending) return;
    this.queue = steps;
    this.queueIdx = 0;
    this.successText = '修改成功';
    await this.continueSteps();
  },
  async continueSteps() {
    this.setData({ submitting: true, pending: false });
    try {
      while (this.queueIdx < this.queue.length) {
        await this.queue[this.queueIdx]();
        this.queueIdx += 1;
      }
      this.queue = null;
      toast(this.successText, 'success');
      this.setData({ submitting: false });
      if (this.data.id) this.load();
    } catch (e) {
      // 停在断点，可重试剩余步骤
      this.setData({ submitting: false, pending: true });
    }
  },
  onRetrySteps() { if (this.queue && !this.data.submitting) return this.continueSteps(); },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
