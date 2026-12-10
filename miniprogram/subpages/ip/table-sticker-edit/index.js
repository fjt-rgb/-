/**
 * 桌贴模板新建 / 编辑（原 subpages/ip/ip-tableStickers-edit?id=）
 * 名称、图标；桌贴展示页：① 背景图（实时叠二维码与「桌台码」）② 二维码宽高 / 左边距 / 上边距 ③ 桌台号字号 / 上边距 / 左边距 / 定位 / 颜色
 * 发布：imgScale = 原图宽 / 320，scale = 二维码宽 / imgScale / 100；body 以 JSON 字符串存
 * 重构：新建标题「新建模板」；未传背景时 ②③ 置灰；有改动时返回确认
 */
const ip = require('../../../services/ip');
const { toast, confirm } = require('../../../utils/util');
const { upload } = require('../../../utils/upload');
const U = require('../utils');

const LAYOUTS = [{ value: 'CENTER', label: '居中定位' }, { value: 'ABSOLUTELY', label: '绝对定位' }];
const FONT_COLORS = [{ value: 'BLACK', label: '黑色' }, { value: 'RED', label: '红色' }, { value: 'WHITE', label: '白色' }];
const blankBody = () => ({ backgroundUrl: '', qrCodeW: '', qrCodeH: '', qrCodeX: '', qrCodeY: '', tableSize: '', tableY: '', tableX: '', tableXelementLayoutType: 'ABSOLUTELY', fontColor: 'BLACK' });

Page({
  data: {
    id: '', state: 'ready', saving: false, title: '', icon: '', iconUrl: '', body: blankBody(),
    natW: 0, natH: 0, w: 300, layouts: LAYOUTS, colors: FONT_COLORS, layoutIdx: 1, colorIdx: 0,
    icons: U.TEMPLATE_ICONS, iconShow: false,
  },
  onLoad(q) {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ id: q.id || '', w: win.windowWidth - (96 * win.windowWidth) / 750 });
    wx.setNavigationBarTitle({ title: q.id ? '编辑模板' : '新建模板' });
    if (q.id) this.load();
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data } = await ip.contents.get(this.data.id);
      this.raw = data;
      const m = data.metadata || {};
      const body = { ...blankBody(), ...(U.json(data.body, {}) || {}) };
      this.setData({
        state: 'ready', title: data.title || '', icon: m.icon || '', iconUrl: m.iconUrl || U.iconUrl(m.icon), body,
        layoutIdx: Math.max(0, LAYOUTS.findIndex((x) => x.value === body.tableXelementLayoutType)),
        colorIdx: Math.max(0, FONT_COLORS.findIndex((x) => x.value === body.fontColor)),
      });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  touch(patch) {
    if (!this.dirty) { this.dirty = true; if (wx.enableAlertBeforeUnload) wx.enableAlertBeforeUnload({ message: '修改尚未保存，确定离开吗？' }); }
    this.setData(patch);
  },
  onTitle(e) { this.touch({ title: e.detail.value }); },
  onIconOpen() { this.setData({ iconShow: true }); },
  onIconClose() { this.setData({ iconShow: false }); },
  onIcon(e) { const it = this.data.icons[e.currentTarget.dataset.i]; this.touch({ icon: it.name, iconUrl: it.url, iconShow: false }); },
  onNat(e) { this.setData({ natW: e.detail.width, natH: e.detail.height }); },

  async onBg() {
    const r = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['original'] }).catch(() => null);
    if (!r) return;
    wx.showLoading({ title: '上传中', mask: true });
    try {
      const url = await upload(r.tempFiles[0].tempFilePath);
      this.touch({ 'body.backgroundUrl': url, 'body.qrCodeW': 150, 'body.qrCodeH': 150 });
    } catch (e) { toast('上传失败'); }
    wx.hideLoading();
  },
  onBgDel() { this.touch({ 'body.backgroundUrl': '', natW: 0, natH: 0 }); },
  onSlide(e) {
    const k = e.currentTarget.dataset.k;
    const v = Math.round(+e.detail.value || 0);
    if (k === 'qrCodeSize') this.touch({ 'body.qrCodeW': v, 'body.qrCodeH': v });
    else this.touch({ [`body.${k}`]: v });
  },
  onLayout(e) { const i = +e.detail.value; this.touch({ layoutIdx: i, 'body.tableXelementLayoutType': LAYOUTS[i].value }); },
  onColor(e) { const i = +e.detail.value; this.touch({ colorIdx: i, 'body.fontColor': FONT_COLORS[i].value }); },

  validate() {
    const { title, body: b } = this.data;
    if (!title.trim()) { toast('请输入模板名称'); return false; }
    if (!b.backgroundUrl) { toast('请上传背景图片'); return false; }
    const need = [['qrCodeW', '宽度/高度'], ['qrCodeX', '二维码左边距'], ['qrCodeY', '二维码上边距'], ['tableSize', '字体大小'], ['tableY', '桌台号上边距']];
    if (b.tableXelementLayoutType !== 'CENTER') need.push(['tableX', '桌台号左边距']);
    const miss = need.find(([k]) => b[k] === '' || b[k] === undefined || b[k] === null);
    if (miss) { toast(`请输入${miss[1]}`); return false; }
    return true;
  },
  async onPublish() {
    if (this.data.saving || !this.validate()) return;
    const { id, title, icon, iconUrl, body: b, natW } = this.data;
    const imgScale = (natW || 320) / 320;
    const body = { ...b, imgScale, scale: +b.qrCodeW / imgScale / 100 };
    const data = {
      ...(this.raw || {}),
      bodyFormat: 'TEXT', status: 'PUBLISHED', type: 'TABLE_STICKERS', title: title.trim(),
      metadata: { ...((this.raw && this.raw.metadata) || {}), icon, iconUrl },
      body: JSON.stringify(body),
    };
    this.setData({ saving: true });
    wx.showLoading({ title: '发布中', mask: true });
    try {
      if (id) await ip.contents.update(data, { silent: true }); else await ip.contents.create(data, { silent: true });
      wx.hideLoading();
      toast('操作成功');
      this.dirty = false;
      if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) { wx.hideLoading(); toast('发布失败，请稍后重试'); }
    this.setData({ saving: false });
  },
  async onCancel() {
    if (this.dirty && !(await confirm('修改尚未保存，确定离开吗？'))) return;
    if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
    wx.navigateBack();
  },
});
