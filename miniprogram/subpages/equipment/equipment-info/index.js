/**
 * 设备详情（原 subpages/equipment/equipment-info）：当前状态、最新巡检、标签、巡检项目统计、设备信息浮层、设备码浮层
 * 重构：设备码 scene=id（扫码进入先取 options.id，否则解析 scene，D21）；名称统一读 name；「...」移到头部内容区；
 * G3：info-shell 头卡（名称 › 打开设备信息、二维码图标打开设备码浮层、··· 管理员删除）+ ocard + bottom-bar「填写巡检」
 * 当前状态取最新一条（sort desc，D22），无记录「暂无巡检」；查不到设备给说明页；设备码扫开不判职位，只隐藏管理操作
 */
const equip = require('../../../services/equip');
const { openPage, go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const { formatDate } = require('../../../utils/util');
const { viewDevice, replaceTags, isDeviceTag, TAG_PICKER, statusText, saveImage, json } = require('../utils');

Page({
  data: {
    state: 'loading', d: null, admin: false, latest: null, stats: [],
    heroIcon: 'https://feibingassets.cdn.bcebos.com/common/%E8%AE%BE%E5%A4%87%E7%99%BD%E8%89%B222.svg', heroDesc: '',
    deviceTags: [], infoShow: false, codeShow: false, qr: '', qrLoading: false, qy: isQy(), corpid: '',
  },

  onLoad(q) {
    let id = q.id || '';
    if (!id && q.scene) id = decodeURIComponent(q.scene);
    this.id = id;
    this.setData({ corpid: getSellerIdSync() || '' });
    getStaffPosition().then((p) => this.setData({ admin: p === 'ADMIN' })).catch(() => {});
    this.load();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.loadRecords(); } },
  onPullDownRefresh() { this.load().then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.id) { this.setData({ state: 'missing' }); return; }
    if (!this.data.d) this.setData({ state: 'loading' });
    try {
      const { data } = await equip.devices.get(this.id, { silent: true });
      if (!data || !data.id) { this.setData({ state: 'missing' }); return; }
      this.raw = data;
      const d = viewDevice(data);
      d.controlRows = (d.controls || []).map((c) => ({ name: c.title || c.name || '', value: c.value || '', image: c.type === 'image' || /^https?:.*\.(png|jpe?g|gif|webp)/i.test(c.value || '') }));
      const heroDesc = [d.shop.name, d.typeName].filter(Boolean).join(' · ');
      this.setData({ d, heroDesc, state: 'ready', deviceTags: (data.tags || []) });
      this.loadRecords();
    } catch (e) {
      this.setData({ state: e && (e.statusCode === 404 || e.statusCode === 400) ? 'missing' : 'error', err: '加载失败，请稍后重试' });
    }
  },
  /** 最近 20 次巡检：第一条为当前状态，统计各项异常次数 */
  async loadRecords() {
    const request = this.recordsRequest = {};
    try {
      const res = await equip.inspections.list({ deviceId: this.id, pageNum: 1, pageSize: 20 }, { silent: true });
      if (request !== this.recordsRequest) return;
      const rows = res.data || [];
      const items = (this.data.d && this.data.d.checkItems) || [];
      const counts = items.map(() => 0);
      rows.forEach((r) => {
        const checks = json(r.metadata && r.metadata.additionalProp1, []);
        if (!Array.isArray(checks)) return;
        checks.forEach((check) => {
          if (!check || check.status !== false) return;
          const matches = items.map((item, index) => ({ item, index })).filter(({ item }) =>
            check.id != null && item.id != null ? item.id === check.id : check.name && item.name === check.name);
          if (matches.length === 1) counts[matches[0].index] += 1;
        });
      });
      const top = rows[0];
      this.setData({
        latest: top ? { id: top.id, bad: top.status === 'abnormity', text: statusText(top.status), time: formatDate(top.createdTime, 'YYYY-MM-DD HH:mm'), who: (top.creator && top.creator.name) || '' } : null,
        stats: items.map((it, i) => ({ name: it.name, n: counts[i] })),
      });
    } catch (e) { /* 状态区显示暂无 */ }
  },

  onMore() {
    if (!this.data.admin) return;
    wx.showActionSheet({
      itemList: ['删除'],
      itemColor: '#ff4d4f',
      success: () => wx.showModal({
        title: '确认删除此设备？', content: '删除后相应设备码将会永久失效', confirmText: '确认删除', confirmColor: '#ff7875',
        success: async (r) => {
          if (!r.confirm) return;
          try {
            await equip.devices.remove(this.id);
            toast('删除成功');
            setTimeout(() => wx.navigateBack(), 800);
          } catch (e) { /* 请求层已提示 */ }
        },
      }),
    });
  },
  onInfo() { this.setData({ infoShow: true }); },
  onInfoClose() { this.setData({ infoShow: false }); },
  async onCode() {
    this.setData({ codeShow: true });
    if (this.data.qr) return;
    this.setData({ qrLoading: true });
    const qr = await equip.qrCode(this.id).catch(() => '');
    this.setData({ qr, qrLoading: false });
  },
  onCodeClose() { this.setData({ codeShow: false }); },
  onSave() { saveImage(this.data.qr); },
  onPreview(e) { const u = e.currentTarget.dataset.url; if (u) wx.previewImage({ urls: [u] }); },

  async onTags() {
    if (!this.data.admin) return;
    const selected = (this.raw.tags || []).filter(isDeviceTag);
    const r = await openPage(TAG_PICKER, { selected, searchParams: { categoryCode: 'EQUIPMENT_TAG' } }).catch(() => null);
    if (!r) return;
    const tags = replaceTags(this.raw.tags, r.list || []);
    wx.showLoading({ title: '保存中', mask: true });
    try {
      await equip.devices.update({ ...this.raw, tags });
      this.raw = { ...this.raw, tags };
      this.setData({ deviceTags: tags });
      wx.hideLoading();
      toast('修改成功');
    } catch (e) { wx.hideLoading(); }
  },
  onLatest() { if (this.data.latest) go(`/subpages/equipment/equipment-inspection-info/index?id=${this.data.latest.id}`); },
  onRecords() { this.dirty = true; go(`/subpages/equipment/equipment-inspection-record/index?id=${this.id}`); },
  onInspect() { this.dirty = true; go(`/subpages/equipment/equipment-inspection/index?id=${this.id}`); },
  noop() {},
});
