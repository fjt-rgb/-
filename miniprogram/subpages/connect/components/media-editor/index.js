/**
 * 图文介绍编辑（原 src/native/component/describe，快捷加粉按原调用 hide=['ADD_FANS'] 不提供）
 * value：编辑块数组 [{type: DOCUMENT|BIG_IMG|MIN_IMAGE|VIDEO|ADDRESS, text, url[], title}]；change 回传整数组
 */
const { upload } = require('../../../../utils/upload');

const TYPE_TEXT = { DOCUMENT: '文字', BIG_IMG: '大图', MIN_IMAGE: '小图', VIDEO: '视频', ADDRESS: '位置' };

Component({
  properties: { value: { type: Array, value: [] } },
  data: {
    typeText: TYPE_TEXT,
    typeList: [
      { type: 'BIG_IMG', glyph: '图' },
      { type: 'DOCUMENT', glyph: '文' },
      { type: 'VIDEO', glyph: '▶' },
      { type: 'MORE', glyph: '···' },
    ],
    uploadingVideo: -1,
  },
  methods: {
    emit(list) { this.triggerEvent('change', { value: list }); },
    clone() { return this.data.value.map((b) => ({ ...b, url: (b.url || []).slice() })); },

    onAdd(e) {
      const type = e.currentTarget.dataset.type;
      if (type === 'MORE') {
        wx.showActionSheet({
          itemList: ['小图（一次添加多张图片）', '位置（顾客可方便查看地址）'],
          success: (r) => (r.tapIndex === 0 ? this.push({ type: 'MIN_IMAGE', text: '', url: [] }) : this.addAddress()),
        });
        return;
      }
      this.push({ type, text: '', url: [] });
    },
    push(block) { const list = this.clone(); list.push(block); this.emit(list); },
    addAddress() {
      wx.chooseLocation({
        success: (res) => {
          if (!res.name) return;
          const { name, address, latitude, longitude } = res;
          this.push({ type: 'ADDRESS', title: name, text: { name, address, latitude, longitude }, url: [] });
        },
      });
    },
    onMove(e) {
      const { i, dir } = e.currentTarget.dataset;
      const list = this.clone();
      const j = dir === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      this.emit(list);
    },
    onDel(e) {
      const list = this.clone();
      list.splice(e.currentTarget.dataset.i, 1);
      this.emit(list);
    },
    onText(e) {
      const list = this.clone();
      list[e.currentTarget.dataset.i].text = e.detail.value;
      this.emit(list);
    },
    onImages(e) {
      const list = this.clone();
      list[e.currentTarget.dataset.i].url = e.detail.value;
      this.emit(list);
    },
    async onVideo(e) {
      const i = e.currentTarget.dataset.i;
      const res = await wx.chooseMedia({ count: 1, mediaType: ['video'] }).catch(() => null);
      if (!res || !res.tempFiles.length) return;
      this.setData({ uploadingVideo: i });
      try {
        const url = await upload(res.tempFiles[0].tempFilePath);
        const list = this.clone();
        list[i].url = [url];
        this.emit(list);
      } catch (err) {
        wx.showToast({ title: '上传失败', icon: 'none' });
      } finally {
        this.setData({ uploadingVideo: -1 });
      }
    },
    onVideoDel(e) {
      const list = this.clone();
      list[e.currentTarget.dataset.i].url = [];
      this.emit(list);
    },
  },
});
