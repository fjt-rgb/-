/** 内容块预览（原 taro-base nativeComponents/previewDescribe） */
Component({
  properties: { blocks: { type: Array, value: [] } },
  data: { list: [] },
  observers: {
    blocks(v) {
      this.setData({
        list: (v || []).map((b) => ({
          ...b,
          type: b.type === 'BIG_IMAGE' ? 'BIG_IMG' : b.type,
          url: Array.isArray(b.url) ? b.url : (b.url ? String(b.url).split(',') : []),
          text: typeof b.text === 'string' ? b.text : (b.type === 'ADDRESS' ? b.text : JSON.stringify(b.text || '')),
        })),
      });
    },
  },
  methods: {
    onImg(e) {
      const { url, i } = e.currentTarget.dataset;
      wx.previewImage({ current: url, urls: this.data.list[i].url });
    },
    onAddr(e) {
      const t = this.data.list[e.currentTarget.dataset.i].text || {};
      if (t.latitude) wx.openLocation({ latitude: Number(t.latitude), longitude: Number(t.longitude), name: t.name, address: t.address });
    },
  },
});
