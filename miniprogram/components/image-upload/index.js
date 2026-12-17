/** 图片上传：value 为 URL 数组；max 张数；选图后逐张上传，change 回传 URL 数组 */
const { upload } = require('../../utils/upload');

Component({
  properties: { value: { type: Array, value: [] }, max: { type: Number, value: 9 }, disabled: Boolean },
  data: { uploading: 0 },
  methods: {
    async onAdd() {
      const left = this.data.max - this.data.value.length;
      if (left <= 0 || this.data.disabled || this.data.uploading) return;
      this.setData({ uploading: 1 });
      try {
        const res = await wx.chooseMedia({ count: Math.min(9, left), mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
        if (!res) return;
        const urls = [];
        for (const file of res.tempFiles.slice(0, left)) {
          try { urls.push(await upload(file.tempFilePath)); } catch (error) { wx.showToast({ title: '上传失败', icon: 'none' }); }
        }
        const { disabled, value, max } = this.data;
        if (!disabled && urls.length && value.length < max) {
          this.triggerEvent('change', { value: value.concat(urls).slice(0, max) });
        }
      } finally { this.setData({ uploading: 0 }); }
    },
    onDel(e) {
      const i = e.currentTarget.dataset.i;
      const v = this.data.value.slice(); v.splice(i, 1);
      this.triggerEvent('change', { value: v });
    },
    onPreview(e) { wx.previewImage({ urls: this.data.value, current: this.data.value[e.currentTarget.dataset.i] }); },
  },
});
