/**
 * 填写巡检（原 subpages/equipment/equipment-Inspection）：逐项 ✓ / ✗、上报状态、备注，提交巡检记录
 * 重构：未完成时按钮置灰且点按提示「还有 n 项未检查」/「请选择设备状态」；有 ✗ 却报「正常」二次确认；备注提交 metadata.remark（D20）
 */
const equip = require('../../../services/equip');
const { toast, confirm } = require('../../../utils/util');
const { login } = require('../../../utils/login');
const { viewDevice } = require('../utils');

Page({
  data: { state: 'loading', d: null, items: [], status: '', remark: '', left: 0, ready: false, saving: false },

  onLoad(q) {
    this.id = q.id || (q.scene ? decodeURIComponent(q.scene) : '');
    this.load();
  },
  async load() {
    // 无 id（直开 / 扫码参数缺失）不发请求，直接显示「设备不存在」
    if (!this.id) { this.setData({ state: 'missing' }); return; }
    this.setData({ state: 'loading' });
    try {
      const { data } = await equip.devices.get(this.id, { silent: true });
      if (!data || !data.id) { this.setData({ state: 'missing' }); return; }
      this.raw = data;
      const d = viewDevice(data);
      const items = d.checkItems.map((item) => ({ ...(item.id != null ? { id: item.id } : {}), name: item.name, status: null }));
      this.setData({ d, items, state: 'ready' }, () => this.sync());
    } catch (e) { this.setData({ state: 'error', err: '加载失败，请稍后重试' }); }
  },
  sync() {
    const left = this.data.items.filter((i) => i.status === null).length;
    this.setData({ left, ready: left === 0 && !!this.data.status });
  },
  onItem(e) {
    const { i, v } = e.currentTarget.dataset;
    this.setData({ [`items[${i}].status`]: v === '1' }, () => this.sync());
  },
  onStatus(e) { this.setData({ status: e.currentTarget.dataset.s }, () => this.sync()); },
  onRemark(e) { this.setData({ remark: e.detail.value }); },

  async onSubmit() {
    const { left, status, items, saving, remark } = this.data;
    if (saving) return;
    if (left) { toast(`还有 ${left} 项未检查`); return; }
    if (!status) { toast('请选择设备状态'); return; }
    this.setData({ saving: true });
    try {
      if (status === 'normal' && items.some((item) => item.status === false)
        && !(await confirm('有检查项未通过，确定上报设备状态为「正常」吗？'))) {
        this.setData({ saving: false });
        return;
      }
      const s = await login();
      const user = (s && s.user) || {};
      const d = this.raw;
      await equip.inspections.create({
        creator: { id: user.id, type: (d.creator && d.creator.type) || 'VINCI_UC_USER', name: user.realName },
        device: { eid: d.id, etype: d.type, metadata: {} },
        metadata: { additionalProp1: JSON.stringify(items.map(({ id, name, status }) => ({ id, name, status }))), remark },
        name: '巡检',
        sellerId: d.sellerId,
        shopId: d.shopId,
        status,
        tags: d.tags,
        type: status,
        catalogs: d.catalogs,
      }, { retryOnTimeout: false });
      wx.showToast({ title: '操作成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1500);
    } catch (e) { this.setData({ saving: false }); }
  },
});
