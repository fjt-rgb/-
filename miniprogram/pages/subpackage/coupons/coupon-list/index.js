/**
 * 券模板列表（合并原生 workspace/couponActivity/couponList 与 coupons/coupons-list）
 * ?type=CASH|DISCOUNT&shopId=&pageType=choose&radio=1    init { selected }（选择模式）
 * 重构：类型传枚举、统一叫「现金券」；筛选变化回第 1 页；分页 concat 并按 id 跳详情；标签接 COUPON_TAG；
 *       选择模式可勾选，确定回传 picked{list}（原券对象，不改写折扣值）；新建带 shopId；页面内校验管理员 / 区域经理
 */
const pagedList = require('../../../../behaviors/paged-list');
const svc = require('../../../../services/coupon');
const { go, openPage, onInit, emitBack } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');
const { getStaffPosition } = require('../../../../utils/seller');

Page({
  behaviors: [pagedList],
  data: {
    allowed: true,
    choose: false,
    radio: false,
    name: '',
    typeNames: svc.TYPES.map((t) => t.name),
    typeIdx: 0,
    tagText: '不限标签',
    checked: {},
    checkedCount: 0,
  },

  async onLoad(q) {
    this.pageSize = 20;
    this.shopId = q.shopId || '';
    this.tags = [];
    this.picked = {};
    const typeIdx = Math.max(0, svc.TYPES.findIndex((t) => t.value && t.value === q.type));
    const choose = q.pageType === 'choose';
    this.setData({ typeIdx, choose, radio: q.radio === '1' || q.radio === 'true' });
    this.setTitle();
    onInit(this, (init = {}) => {
      const checked = {};
      (init.selected || []).forEach((c) => { if (c && c.id) { checked[c.id] = true; this.picked[c.id] = c; } });
      this.setData({ checked, checkedCount: Object.keys(checked).length });
    });
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.reload();
  },
  onShow() { if (this.needRefresh) { this.needRefresh = false; this.reload(); } },
  onPullDownRefresh() { if (this.data.allowed) this.reload(); else wx.stopPullDownRefresh(); },
  onReachBottom() { if (this.data.allowed) this.loadMore(); },

  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const params = { pageNum, pageSize, sort: 'createdTime,desc' };
    const type = svc.TYPES[this.data.typeIdx].value;
    if (type) params.type = type;
    if (this.data.name) params.name = this.data.name;
    if (this.shopId) params.shopId = this.shopId;
    if (this.tags.length) params.tagCode = this.tags.map((t) => t.code).filter(Boolean).join(',');
    const res = await svc.molds.list(params, { silent: true });
    if (seq !== this._seq) return res;
    if (pageNum === 1 || !this.raws) this.raws = {};
    (res.data || []).forEach((m) => { this.raws[m.id] = m; });
    return { data: (res.data || []).map(svc.decorate).map((d) => ({ ...d, raw: undefined })), total: res.total || 0 };
  },
  onSearch(e) { this.setData({ name: e.detail.value }); this.reload(); },
  onType(e) {
    const typeIdx = Number(e.detail.value);
    this.setData({ typeIdx });
    this.setTitle();
    this.reload();
  },
  /** 导航标题：管理模式带总数「优惠券（4）」（G2，替代「现有X N」计数行）；选择模式「选择卡券」 */
  setTitle(total) {
    const { choose, typeIdx } = this.data;
    if (choose) { wx.setNavigationBarTitle({ title: '选择卡券' }); return; }
    const base = typeIdx ? svc.TYPES[typeIdx].name : '优惠券';
    wx.setNavigationBarTitle({ title: total == null ? base : `${base}（${total}）` });
  },
  onListTotal(total) { this.setTitle(total); },
  onClear() {
    this.tags = [];
    this.setData({ name: '', typeIdx: 0, tagText: '不限标签' });
    this.setTitle();
    this.reload();
  },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=COUPON_TAG&title=${encodeURIComponent('选择卡券标签')}`, { selected: this.tags }).catch(() => null);
    if (!r) return;
    this.tags = r.list || [];
    const n = this.tags.length;
    this.setData({ tagText: !n ? '不限标签' : (n > 1 ? `${this.tags[0].name} 等${n}个标签` : this.tags[0].name) });
    this.reload();
  },
  onOpen(e) { go(`/pages/subpackage/coupons/coupons-detail/index?id=${e.detail.id}`); },
  onCheck(e) {
    const { id } = e.detail;
    let checked = { ...this.data.checked };
    if (checked[id]) { delete checked[id]; delete this.picked[id]; } else {
      if (this.data.radio) { checked = {}; this.picked = {}; }
      checked[id] = true;
      this.picked[id] = this.raws[id];
    }
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onConfirm() {
    const list = Object.keys(this.data.checked).map((id) => this.picked[id]).filter(Boolean);
    if (!list.length) { toast('请选择卡券'); return; }
    emitBack(this, { list });
  },
  onAdd() {
    this.needRefresh = true;
    go(`/pages/subpackage/coupons/coupon-edit/index${this.shopId ? `?shopId=${this.shopId}` : ''}`);
  },
});
