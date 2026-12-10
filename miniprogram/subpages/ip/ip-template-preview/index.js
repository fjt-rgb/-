/**
 * 门店号模板预览（原 subpages/ip/ip-template-preview?id=）：图标 + 名称 + 状态 / 创建人；模板 Tab 扫码演示；规则 Tab 只读图标与分组；「...」停用 / 启用
 * 重构：二维码叠层取模板二维码热区坐标，取不到不画；规则 Tab 只读；停用 / 启用后留在本页刷新
 */
const ip = require('../../../services/ip');
const { go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const U = require('../utils');

Page({
  data: { state: 'loading', tab: 0, v: null, overlay: null, colW: 150, demoBg: U.DEMO_BG, qrSample: U.QR_SAMPLE, qy: isQy(), corpid: '' },
  onLoad(q) {
    this.id = q.id;
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ corpid: getSellerIdSync() || '', colW: Math.floor((win.windowWidth - (168 * win.windowWidth) / 750) / 2) });
    this.load();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.load(); } },
  async load() {
    try {
      const { data } = await ip.contents.get(this.id, { silent: true });
      if (!data || !data.id) { this.setData({ state: 'missing' }); return; }
      this.raw = data;
      const m = data.metadata || {};
      const cfg = U.json(m.YipDesignConfig, {}) || {};
      this.setData({
        state: 'ready',
        v: {
          title: data.title || '',
          icon: m.YipTemplateIconUrl || U.iconUrl(m.YipTemplateIcon) || U.ICONS.template,
          on: data.status === 'PUBLISHED',
          creator: (data.creator && data.creator.nickName) || '',
          catalog: ((data.catalogs || [])[0] || {}).name || '未分组',
          stranger: (cfg.strangerConfig && cfg.strangerConfig.backgroundImage) || '',
          friend: (cfg.friendConfig && cfg.friendConfig.backgroundImage) || '',
        },
        overlay: U.qrOverlay(cfg.strangerConfig, this.data.colW),
      });
    } catch (e) { this.setData({ state: this.data.v ? 'ready' : 'error' }); }
  },
  onTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.i) }); },
  onMore() {
    const on = this.data.v.on;
    wx.showActionSheet({
      itemList: [on ? '停用' : '启用'],
      success: () => wx.showModal({
        title: '提示',
        content: on ? '停用后，将隐藏模板申请入口，但会保留历史记录，请确认是否停用？' : '启用后，将显示模板申请入口，请确认是否启用？',
        confirmColor: '#ff7875',
        success: async (r) => {
          if (!r.confirm) return;
          wx.showLoading({ title: '处理中', mask: true });
          try {
            await ip.contents.update({ ...this.raw, status: on ? 'UNPUBLISHED' : 'PUBLISHED' });
            wx.hideLoading();
            toast('操作成功');
            this.load();
          } catch (e) { wx.hideLoading(); }
        },
      }),
    });
  },
  onEdit() { this.dirty = true; go(`/subpages/ip/ip-template-edit/index?id=${this.id}`); },
  onCancel() { wx.navigateBack(); },
});
