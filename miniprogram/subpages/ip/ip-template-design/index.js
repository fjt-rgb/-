/**
 * 前置页热区设计器（原 subpages/ip/ip-template-design，读写分包单例 store）
 * 画布宽 = 屏宽 − 40，高 = 安全区高 + 状态栏 − 96；背景图按宽铺满、纵向居中；热区可拖动、四角缩放
 * 底部：增加热区 · 设置背景图 · 设置二维码；选中后操作条：收起 · 设置 · 替换图片 · 微调 · 左右居中 · 上下居中 · 删除
 * × 保存（写 store，含百分比坐标）并返回；右上切换非好友 / 好友展示页
 */
const store = require('../store');
const { upload } = require('../../../utils/upload');
const { toast } = require('../../../utils/util');
const U = require('../utils');

const TYPES = [
  { value: 'none', label: '不设置' }, { value: 'qrcode', label: '加好友' }, { value: 'quickOrder', label: '快捷点餐' },
  { value: 'mp', label: '小程序' }, { value: 'link', label: '链接' }, { value: 'welcome', label: '欢迎语' }, { value: 'weChatStore', label: '微信小店' },
];
const MIN = 30;

function fitArea(area, cw, ch) {
  area.width = Math.min(cw, Math.max(MIN, Math.round(Number(area.width) || 0)));
  area.height = Math.min(ch, Math.max(MIN, Math.round(Number(area.height) || 0)));
  area.x = Math.min(cw - area.width, Math.max(0, Math.round(Number(area.x) || 0)));
  area.y = Math.min(ch - area.height, Math.max(0, Math.round(Number(area.y) || 0)));
  return area;
}

Page({
  data: {
    page: 'strangerConfig', statusH: 20, capR: 110, cw: 335, ch: 500, bgTop: 0, bgH: 0, bg: '', bgColor: '',
    areas: [], sel: -1, qrSample: U.QR_SAMPLE, types: TYPES,
    setShow: false, setForm: null, typeIdx: 0, tuneShow: false, tune: null,
  },
  onLoad() {
    const m = U.canvasMetrics();
    const s = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.m = m;
    // 「当前展示页」右侧让开胶囊：胶囊左缘到屏幕右缘的距离 + 12px
    let capR = 110;
    try { const mb = wx.getMenuButtonBoundingClientRect(); if (mb && mb.left) capR = s.windowWidth - mb.left + 12; } catch (e) { /* 取不到按默认 */ }
    this.setData({ statusH: s.statusBarHeight || 20, capR, cw: m.canvasWidth, ch: m.containerHeight });
    this.open(store.get().currentPage || 'strangerConfig');
  },
  /** 载入某页；非好友页没有二维码热区时自动加一个 */
  open(page) {
    const cfg = store.get()[page] || {};
    this.page = page;
    this.areas = (cfg.hotAreas || []).map((area) => fitArea({ ...area }, this.data.cw, this.data.ch));
    if (page === 'strangerConfig' && !this.areas.some((a) => a.type === 'qrcode')) this.areas.push(this.newArea('qrcode'));
    const w = +cfg.backgroundImageWidth || 0;
    const h = +cfg.backgroundImageHeight || 0;
    const bgH = w ? (h / w) * this.m.canvasWidth : 0;
    this.setData({ page, bg: cfg.backgroundImage || '', bgColor: cfg.backgroundColor || '', bgH, bgTop: (this.m.containerHeight - bgH) / 2, sel: -1 });
    this.paint();
  },
  newArea(type) {
    const n = this.areas.length + 1;
    const { safe } = this.m;
    return fitArea({
      key: `${Date.now()}${Math.floor(Math.random() * 1000)}`, type, imageUrl: '', name: type === 'qrcode' ? '加好友' : `热区${n}`,
      width: 150, height: 150, x: Math.max(0, (safe.width - 40 - 150) / 2), y: Math.max(0, (safe.height - 150) / 2),
      mpPath: '', mpOriginalId: '', linkAddress: '',
    }, this.data.cw, this.data.ch);
  },
  pct(a) {
    const cw = this.m.canvasWidth;
    return { ...a, widthPercent: U.toPercent(a.width, cw), heightPercent: U.toPercent(a.height, cw), xPercent: U.toPercent(a.x, cw), yPercent: U.toPercent(a.y, cw) };
  },
  paint() { this.setData({ areas: this.areas.map((a) => ({ ...a, label: (TYPES.find((t) => t.value === a.type) || TYPES[0]).label })) }); },
  commit() { store.patch(this.page, { hotAreas: this.areas.map((a) => this.pct(a)) }); },

  onClose() { this.commit(); wx.navigateBack(); },
  onSwitchPage() {
    this.commit();
    const next = this.page === 'strangerConfig' ? 'friendConfig' : 'strangerConfig';
    store.setPage(next);
    this.open(next);
  },

  /* ---------- 拖动 / 缩放 ---------- */
  onTouchStart(e) {
    const i = +e.currentTarget.dataset.i;
    const t = e.touches[0];
    this.drag = { i, mode: e.currentTarget.dataset.h || 'move', sx: t.clientX, sy: t.clientY, a: { ...this.areas[i] } };
    if (this.data.sel !== i) this.setData({ sel: i });
  },
  onTouchMove(e) {
    const d = this.drag;
    if (!d) return;
    const t = e.touches[0];
    const dx = t.clientX - d.sx;
    const dy = t.clientY - d.sy;
    const a = { ...d.a };
    const { cw, ch } = this.data;
    if (d.mode === 'move') {
      a.x += dx;
      a.y += dy;
    } else {
      if (d.mode.includes('l')) {
        const right = a.x + a.width;
        a.width = Math.min(right, Math.max(MIN, a.width - dx));
        a.x = right - a.width;
      } else a.width = Math.min(cw - a.x, a.width + dx);
      if (d.mode.includes('t')) {
        const bottom = a.y + a.height;
        a.height = Math.min(bottom, Math.max(MIN, a.height - dy));
        a.y = bottom - a.height;
      } else a.height = Math.min(ch - a.y, a.height + dy);
    }
    this.areas[d.i] = fitArea(a, cw, ch);
    const now = Date.now();
    if (now - (this.lastPaint || 0) > 32) {
      this.lastPaint = now;
      this.setData({ [`areas[${d.i}].x`]: a.x, [`areas[${d.i}].y`]: a.y, [`areas[${d.i}].width`]: a.width, [`areas[${d.i}].height`]: a.height });
    }
  },
  onTouchEnd() { if (this.drag) { this.drag = null; this.paint(); } },
  onCanvasTap() { if (this.data.sel >= 0) this.setData({ sel: -1 }); },

  /* ---------- 底部工具 ---------- */
  onAdd() { this.areas.push(this.newArea('none')); this.paint(); this.setData({ sel: this.areas.length - 1 }); },
  onAddQr() {
    const i = this.areas.findIndex((a) => a.type === 'qrcode');
    if (i >= 0) { this.setData({ sel: i }); toast('已有二维码热区'); return; }
    this.areas.push(this.newArea('qrcode')); this.paint(); this.setData({ sel: this.areas.length - 1 });
  },
  async chooseUpload() {
    const r = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
    if (!r) return null;
    const path = r.tempFiles[0].tempFilePath;
    wx.showLoading({ title: '上传中', mask: true });
    try {
      const info = await wx.getImageInfo({ src: path });
      const url = await upload(path);
      wx.hideLoading();
      return { url, width: info.width, height: info.height };
    } catch (e) { wx.hideLoading(); toast('上传失败'); return null; }
  },
  async onBg() {
    const r = await this.chooseUpload();
    if (!r) return;
    this.commit();
    store.patch(this.page, { backgroundImage: r.url, backgroundImageWidth: r.width, backgroundImageHeight: r.height });
    this.open(this.page);
  },

  /* ---------- 选中操作条 ---------- */
  onCollapse() { this.setData({ sel: -1 }); },
  onSetting() {
    const a = this.areas[this.data.sel];
    this.setData({ setShow: true, setForm: { name: a.name, type: a.type, mpOriginalId: a.mpOriginalId || '', mpPath: a.mpPath || '', linkAddress: a.linkAddress || '' }, typeIdx: Math.max(0, TYPES.findIndex((t) => t.value === a.type)) });
  },
  onSetInput(e) { this.setData({ [`setForm.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onSetType(e) { const i = +e.detail.value; this.setData({ typeIdx: i, 'setForm.type': TYPES[i].value }); },
  onSetClose() { this.setData({ setShow: false }); },
  onSetOk() {
    const f = this.data.setForm;
    if (f.type === 'qrcode' && this.areas.some((a, i) => a.type === 'qrcode' && i !== this.data.sel)) { toast('每页只能有一个二维码热区'); return; }
    if (f.type === 'mp' && (!f.mpOriginalId || !f.mpPath)) { toast('请填写小程序原始Id和路径'); return; }
    if (f.type === 'link' && !/^https?:\/\//.test(f.linkAddress)) { toast('请填写包括http://等协议头的链接'); return; }
    this.areas[this.data.sel] = { ...this.areas[this.data.sel], ...f };
    this.paint();
    this.setData({ setShow: false });
  },
  async onReplace() {
    const r = await this.chooseUpload();
    if (!r) return;
    this.areas[this.data.sel].imageUrl = r.url;
    this.paint();
  },
  onTune() { const a = this.areas[this.data.sel]; this.setData({ tuneShow: true, tune: { width: a.width, height: a.height, x: a.x, y: a.y } }); },
  onTuneVal(e) {
    const k = e.currentTarget.dataset.k;
    const v = Math.max(0, Math.round(+e.detail.value || 0));
    const area = this.areas[this.data.sel];
    area[k] = v;
    const { width, height, x, y } = fitArea(area, this.data.cw, this.data.ch);
    this.setData({ tune: { width, height, x, y } });
    this.paint();
  },
  onTuneClose() { this.setData({ tuneShow: false }); },
  onCenterX() { const a = this.areas[this.data.sel]; a.x = Math.round((this.data.cw - a.width) / 2); this.paint(); },
  onCenterY() { const a = this.areas[this.data.sel]; a.y = Math.round((this.data.ch - a.height) / 2); this.paint(); },
  onDel() { this.areas.splice(this.data.sel, 1); this.setData({ sel: -1 }); this.paint(); },
  noop() {},
});
