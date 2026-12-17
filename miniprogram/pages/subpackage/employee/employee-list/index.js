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

function contactRow(staff) {
  const displayName = staff.realName || staff.name || staff.nickName || '未命名员工';
  return { ...staff, displayName, avatarInitial: String(displayName).slice(0, 1) };
}

Page({
  behaviors: [pagedList],
  data: { type: 'radio', nameLike: '', init: [], checked: {}, checkedCount: 0, sellerId: '', allOn: false },
  async onLoad(q) {
    this.pageSize = 20;
    this.pool = {};
    const nameLike = q.search === 'true' && q.searchValue ? decodeURIComponent(q.searchValue) : '';
    this.setData({ contactView: q.view === 'contacts', type: q.type === 'checked' ? 'checked' : 'radio', nameLike });
    this.setData({ sellerId: await getSellerId().catch(() => '') });
    onInit(this, (list) => {
      const init = Array.isArray(list) ? list.filter(Boolean) : [];
      const checked = {};
      init.forEach((s) => { if (s && s.nickName) { checked[s.nickName] = true; this.pool[s.nickName] = s; } });
      this.setData({ init: this.data.contactView ? init.map(contactRow) : init });
      this.syncChecked(checked);
    });
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const name = this.data.nameLike;
    if (pageNum === 1) this.setData({ partial: false });
    let res;
    if (name) {
      if (pageNum > 1) return { data: [], total: this.data.list.length };
      const ids = await cnet.searchStaffIds(name, this.data.sellerId);
      if (seq !== this._seq) return;
      const results = await Promise.allSettled(ids.map((id) => cnet.listStaffs({ pageNum: 1, pageSize: 10, wxUserids: id })));
      if (seq !== this._seq) return;
      const parts = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
      if (ids.length && !parts.length) throw new Error('员工档案查询失败');
      this.setData({ partial: parts.length !== ids.length });
      const seen = {}; const data = [];
      parts.forEach((p) => (p.data || []).forEach((s) => { if (!seen[s.nickName]) { seen[s.nickName] = 1; data.push(s); } }));
      res = { data, total: data.length };
    } else {
      res = await cnet.listStaffs({ pageNum, pageSize });
    }
    if (seq !== this._seq) return res;
    (res.data || []).forEach((s) => { this.pool[s.nickName] = s; });
    this.syncChecked(this.data.checked, (pageNum === 1 ? [] : this.data.list).concat(res.data || []));
    return this.data.contactView ? { ...res, data: (res.data || []).map(contactRow) } : res;
  },
  syncChecked(checked, visible = this.data.list) {
    const allOn = visible.length > 0 && visible.every((staff) => checked[staff.nickName]);
    this.setData({ checked, checkedCount: Object.keys(checked).length, allOn });
  },
  onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reload(); },
  onToggle(e) {
    const s = this.pool[e.currentTarget.dataset.nick];
    if (!s) return;
    let checked = { ...this.data.checked };
    if (this.data.type === 'radio') checked = checked[s.nickName] ? {} : { [s.nickName]: true };
    else if (checked[s.nickName]) delete checked[s.nickName]; else checked[s.nickName] = true;
    this.syncChecked(checked);
  },
  onAll(e) {
    const on = e.detail.value;
    const checked = { ...this.data.checked };
    this.data.list.forEach((s) => { if (on) checked[s.nickName] = true; else delete checked[s.nickName]; });
    this.syncChecked(checked);
  },
  onCancel() { wx.navigateBack(); },
  onUnload() {
    if (!this.data.contactView || this.didPick) return;
    const channel = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (channel) channel.emit('picked', null);
  },
  onOk() {
    const arr = Object.keys(this.data.checked).map((n) => this.pool[n]).filter(Boolean);
    if (this.data.type === 'radio' && arr.length !== 1) { wx.showToast({ title: '请勾选一条数据哦', icon: 'none' }); return; }
    if (this.data.type === 'checked' && !arr.length) { wx.showToast({ title: '请勾选员工', icon: 'none' }); return; }
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    this.didPick = true;
    if (ch && ch.emit) { ch.emit('staffList', arr); ch.emit('picked', arr); }
    wx.navigateBack();
  },
});
