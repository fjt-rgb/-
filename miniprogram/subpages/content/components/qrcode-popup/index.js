/** 小程序码浮层（原 InfoPage 二维码浮层）：打开时生成，「保存到相册」 */
const svc = require('../../../../services/content');

Component({
  properties: { show: Boolean, kind: { type: String, value: '内容库' }, name: String, path: String },
  data: { url: '', loading: false },
  observers: {
    show(v) { if (v && !this.data.url && this.data.path) this.load(); },
    path() { this.setData({ url: '' }); },
  },
  methods: {
    async load() {
      this.setData({ loading: true });
      try {
        const res = await svc.qrcode(this.data.path);
        this.setData({ url: (res.data && (res.data.url || res.data)) || '' });
      } catch (e) { /* 请求层已提示 */ } finally { this.setData({ loading: false }); }
    },
    async onSave() {
      if (!this.data.url) return;
      try {
        const info = await wx.getImageInfo({ src: this.data.url });
        await wx.saveImageToPhotosAlbum({ filePath: info.path });
        wx.showToast({ title: '保存成功' });
      } catch (e) {
        wx.showModal({ title: '提示', content: '图片保存失败，请检查企业微信的相册和存储权限', showCancel: false, confirmText: '知道了' });
      }
    },
    onClose() { this.triggerEvent('close'); },
  },
});
