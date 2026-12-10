/** 图文介绍展示（原 components/Describe/exhibition）：blocks 为 utils.toDisplayBlocks 结果 */
Component({
  properties: { blocks: { type: Array, value: [] } },
  methods: {
    onPreview(e) {
      const { urls, cur } = e.currentTarget.dataset;
      wx.previewImage({ urls, current: cur });
    },
    onLocation(e) {
      const loc = e.currentTarget.dataset.loc || {};
      if (loc.latitude && loc.longitude) wx.openLocation({ latitude: Number(loc.latitude), longitude: Number(loc.longitude), name: loc.name || '', address: loc.address || '' });
    },
  },
});
