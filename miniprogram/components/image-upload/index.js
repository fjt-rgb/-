/** 图片上传：value 为 URL 数组；max 张数；选图后逐张上传，change 回传 URL 数组 */
const { upload } = require('../../utils/upload');

Component({
  properties: { value: { type: Array, value: [] }, max: { type: Number, value: 9 }, disabled: Boolean },
  data: { uploading: 0 },
  methods: {
    async onAdd() {
      const left = this.data.max - this.data.value.length;
      if (left <= 0) return;
      const res = await wx.chooseMedia({ count: left, mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
      if (!res) return;
      this.setData({ uploading: res.tempFiles.length });
      const urls = [];
      for (const f of res.tempFiles) {
        try { urls.push(await upload(f.tempFilePath)); } catch (e) { wx.showToast({ title: '上传失败', icon: 'none' }); }
      }
      this.setData({ uploading: 0 });
      this.triggerEvent('change', { value: this.data.value.concat(urls) });
    },
    onDel(e) {
      const i = e.currentTarget.dataset.i;
      const v = this.data.value.slice(); v.splice(i, 1);
      this.triggerEvent('change', { value: v });
    },
    onPreview(e) { wx.previewImage({ urls: this.data.value, current: this.data.value[e.currentTarget.dataset.i] }); },
  },
});
