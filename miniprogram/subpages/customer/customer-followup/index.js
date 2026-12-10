/**
 * 添加跟进（原 src/subpages/customer/customer-followup）
 * type=0 跟进记录「跟进完成日期」；type=1 跟进计划「计划跟进日期」
 * 图片追加（最多 9 张）；成功经 eventChannel 发 saved 通知画像 / 列表刷新
 */
const svc = require('../../../services/customer');
const { getMe } = require('../lib/me');
const { formatDate } = require('../../../utils/util');

Page({
  data: { type: '0', explain: '', date: '', today: '', imgs: [], saving: false },
  onLoad(q) {
    this.q = { unionId: q.unionId || '', externalUserId: q.externalUserId || '' };
    const type = q.type === '1' ? '1' : '0';
    const today = formatDate(Date.now());
    this.setData({ type, today, date: type === '0' ? today : '' });
    wx.setNavigationBarTitle({ title: type === '0' ? '添加跟进记录' : '添加跟进计划' });
  },
  onInput(e) { this.setData({ explain: e.detail.value }); },
  onDate(e) { this.setData({ date: e.detail.value }); },
  onImgs(e) { this.setData({ imgs: e.detail.value }); },
  onCancel() { wx.navigateBack(); },
  async onSave() {
    if (this.data.saving) return;
    const { type, date, imgs } = this.data;
    // 原版无客户标识时不提交
    if (!this.q.unionId && !this.q.externalUserId) { wx.showToast({ title: '缺少客户信息', icon: 'none' }); return; }
    const explain = (this.data.explain || '').trim();
    if (!explain) { wx.showToast({ title: '内容不能为空', icon: 'none' }); return; }
    if (!date) { wx.showToast({ title: '日期不能为空', icon: 'none' }); return; }
    this.setData({ saving: true });
    try {
      const me = await getMe();
      const plan = type === '1';
      await svc.scrm('/customer/event/c/addEvent', {
        ...this.q,
        userId: me.openId,
        eventType: 'CUSTOM_EVENT',
        content: JSON.stringify({ value: { date, explain, imgList: imgs }, type: plan ? 'ADD_PLAN' : 'ADD_FOLLOW', typeName: plan ? '添加计划' : '添加跟进信息' }),
      }, null, { silent: true });
      wx.showToast({ title: '保存成功', icon: 'success' });
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', { type });
      setTimeout(() => wx.navigateBack(), 500);
    } catch (e) {
      wx.showToast({ title: '提交失败', icon: 'none' });
      this.setData({ saving: false });
    }
  },
});
