/**
 * 桌贴预览画布：背景图按宽铺满，按 渲染宽 / 原图宽 等比叠二维码与「桌台码」文字（居中定位时水平居中）
 * load 事件回传原图宽高（编辑页用作滑杆上限）
 */
const { COLORS, QR_SAMPLE } = require('../../utils');

Component({
  properties: { vo: { type: Object, value: {} }, width: { type: Number, value: 300 }, text: { type: String, value: '桌台码' } },
  data: { s: 0, qr: null, txt: null, h: 0, qrSample: QR_SAMPLE },
  observers: { 'vo, width': function () { this.calc(); } },
  methods: {
    onLoad(e) {
      this.nat = { w: e.detail.width, h: e.detail.height };
      this.triggerEvent('load', { width: e.detail.width, height: e.detail.height });
      this.calc();
    },
    calc() {
      const v = this.data.vo || {};
      if (!this.nat || !this.nat.w || !v.backgroundUrl) { this.setData({ qr: null, txt: null }); return; }
      const s = this.data.width / this.nat.w;
      const fs = Math.round((+v.tableSize || 0) / 1.2) * s;
      this.setData({
        h: this.nat.h * s,
        qr: +v.qrCodeW ? { left: (+v.qrCodeX || 0) * s, top: (+v.qrCodeY || 0) * s, width: (+v.qrCodeW) * s, height: (+v.qrCodeH || +v.qrCodeW) * s } : null,
        txt: +v.tableSize ? { center: v.tableXelementLayoutType === 'CENTER', left: (+v.tableX || 0) * s, top: (+v.tableY || 0) * s, size: fs, color: (COLORS[v.fontColor] || COLORS.BLACK).hex } : null,
      });
    },
  },
});
