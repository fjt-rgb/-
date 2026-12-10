/**
 * 企业员工列表（原 src/pages/subpackage/employee/employee-list）
 * 入参：type=radio|checked、search=true&searchValue（同原：只有 search=true 才预填搜索；门店号「切换客服」只带 searchValue，进来是全员列表）
 * eventChannel 收 staffList（调用方传入的「当前员工」，默认勾选）；确定时发 staffList(arr) 与 picked(arr)
 * 搜索：企微通讯录 /xc/v1/cps/token/contact/search → wxUserids 换员工；否则 staffs nameLike 分页
 */
const pagedList = require('../../../../behaviors/paged-list');
const cnet = require('../../../../services/cnet');
const { getSellerId } = require('../../../../utils/seller');
const { onInit } = require('../../../../utils/nav');

Page({
  behaviors: [pagedList],
  data: { type: 'radio', nameLike: '', init: [], checked: {}, checkedCount: 0, sellerId: '', allOn: false },
  async onLoad(q) {
    this.pageSize = 20;
    this.pool = {};
    const nameLike = q.search === 'true' && q.searchValue ? decodeURIComponent(q.searchValue) : '';
    this.setData({ type: q.type === 'checked' ? 'checked' : 'radio', nameLike, sellerId: await getSellerId().catch(() => '') });
    onInit(this, (list) => {
      const init = Array.isArray(list) ? list : [];
      const checked = {};
      init.forEach((s) => { if (s && s.nickName) { checked[s.nickName] = true; this.pool[s.nickName] = s; } });
      this.setData({ init, checked, checkedCount: Object.keys(checked).length });
    });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const name = this.data.nameLike;
    let res;
    if (name) {
      if (pageNum > 1) return { data: [], total: this.data.list.length };
      const ids = await cnet.searchStaffIds(name, this.data.sellerId);
      if (!ids.length) return { data: [], total: 0 };
      const parts = await Promise.all(ids.map((id) => cnet.listStaffs({ pageNum: 1, pageSize: 10, wxUserids: id }).catch(() => ({ data: [] }))));
      const seen = {}; const data = [];
      parts.forEach((p) => (p.data || []).forEach((s) => { if (!seen[s.nickName]) { seen[s.nickName] = 1; data.push(s); } }));
      res = { data, total: data.length };
    } else {
      res = await cnet.listStaffs({ pageNum, pageSize });
    }
    (res.data || []).forEach((s) => { this.pool[s.nickName] = s; });
    return res;
  },
  onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reload(); },
  onToggle(e) {
    const s = this.pool[e.currentTarget.dataset.nick];
    if (!s) return;
    let checked = { ...this.data.checked };
    if (this.data.type === 'radio') checked = checked[s.nickName] ? {} : { [s.nickName]: true };
    else if (checked[s.nickName]) delete checked[s.nickName]; else checked[s.nickName] = true;
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onAll(e) {
    const on = e.detail.value;
    const checked = { ...this.data.checked };
    this.data.list.forEach((s) => { if (on) checked[s.nickName] = true; else delete checked[s.nickName]; });
    this.setData({ checked, checkedCount: Object.keys(checked).length, allOn: on });
  },
  onCancel() { wx.navigateBack(); },
  onOk() {
    const arr = Object.keys(this.data.checked).map((n) => this.pool[n]).filter(Boolean);
    if (this.data.type === 'radio' && arr.length !== 1) { wx.showToast({ title: '请勾选一条数据哦', icon: 'none' }); return; }
    if (this.data.type === 'checked' && !arr.length) { wx.showToast({ title: '请勾选员工', icon: 'none' }); return; }
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) { ch.emit('staffList', arr); ch.emit('picked', arr); }
    wx.navigateBack();
  },
});
