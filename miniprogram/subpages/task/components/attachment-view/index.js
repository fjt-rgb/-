/**
 * 任务内容只读展示（原 subpages/task/task-detail 任务内容卡）：朋友圈版式 / 附件卡片版式
 */
Component({
  properties: { value: { type: Array, value: [], observer: 'sync' }, moments: Boolean },
  data: { text: '', images: [], others: [] },
  lifetimes: { attached() { this.sync(this.data.value); } },
  methods: {
    sync(v) {
      const list = v || [];
      const first = list[0] && list[0].msgtype === 'text' ? list[0] : null;
      const rest = first ? list.slice(1) : list;
      this.setData({
        text: (first && first.text && first.text.content) || '',
        images: rest.filter((a) => a.msgtype === 'image').map((a) => a.image.imgUrl),
        others: rest.filter((a) => a.msgtype !== 'image').map((a) => ({
          type: a.msgtype,
          url: (a.video && a.video.url) || (a.link && a.link.url) || '',
          thumb: (a.link && a.link.imgUrl) || (a.miniprogram && a.miniprogram.imgUrl) || '',
          title: (a.link && a.link.title) || (a.miniprogram && a.miniprogram.title) || (a.text && a.text.content) || '',
          desc: (a.link && a.link.desc) || '',
        })),
      });
    },
    onImg(e) { wx.previewImage({ urls: this.data.images, current: this.data.images[e.currentTarget.dataset.i] }); },
    onLink(e) {
      const it = this.data.others[e.currentTarget.dataset.i];
      if (it.type === 'link' && it.url) wx.setClipboardData({ data: it.url });
    },
  },
});
