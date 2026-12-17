/**
 * 内容块编辑（原 taro-base nativeComponents/describe，hide=ADD_FANS）
 * 条目：DOCUMENT 文字 · BIG_IMG 大图 · VIDEO 视频 · MIN_IMAGE 小图 · ADDRESS 位置；每条可上移 / 下移 / 删除
 */
const { upload } = require('../../../../utils/upload');

const TYPE_TEXT = { BIG_IMG: '大图', DOCUMENT: '文字', VIDEO: '视频', MIN_IMAGE: '小图', ADDRESS: '位置' };
const S = 'https://web-scrm-test.feibing.tech/xcx-static/images';

Component({
  properties: { value: { type: Array, value: [] } },
  data: {
    list: [], typeText: TYPE_TEXT, moreShow: false, uploading: -1,
    types: [
      { type: 'BIG_IMG', icon: `${S}/feihualing_img.png` },
      { type: 'DOCUMENT', icon: `${S}/feihualing_document.png` },
      { type: 'VIDEO', icon: `${S}/feihualing_video.png` },
      { type: 'MORE', icon: `${S}/feihualing_more.png` },
    ],
    ops: { up: `${S}/feihualing_upper.png`, down: `${S}/feihualing_lower.png`, del: `${S}/feihualing_del-address.png` },
  },
  lifetimes: { attached() { this.setData({ list: this.norm(this.data.value) }); } },
  observers: {
    value(v) { if (v !== this._emitted) this.setData({ list: this.norm(v) }); },
  },
  methods: {
    norm: (v) => (Array.isArray(v) ? v : []).map((b) => ({ ...b, type: b.type === 'BIG_IMAGE' ? 'BIG_IMG' : b.type, url: Array.isArray(b.url) ? b.url : (b.url ? String(b.url).split(',') : []) })),
    emit(list) {
      this.setData({ list });
      this._emitted = list;
      this.triggerEvent('change', { value: list });
    },
    onAdd(e) {
      const { type } = e.currentTarget.dataset;
      if (type === 'MORE') { this.setData({ moreShow: true }); return; }
      this.addBlock(type);
    },
    closeMore() { this.setData({ moreShow: false }); },
    addMin() { this.setData({ moreShow: false }); this.addBlock('MIN_IMAGE'); },
    addAddress() {
      this.setData({ moreShow: false });
      wx.chooseLocation({
        success: (res) => {
          if (!res.name) return;
          const { errMsg, ...loc } = res;
          this.emit(this.data.list.concat({ type: 'ADDRESS', url: [], title: res.name, text: loc }));
        },
      });
    },
    addBlock(type) { this.emit(this.data.list.concat({ type, url: [], text: '' })); },
    onText(e) {
      const i = e.currentTarget.dataset.i;
      this.data.list[i].text = e.detail.value; // 输入中不重渲染
      this._emitted = this.data.list;
      this.triggerEvent('change', { value: this.data.list });
    },
    onImg(e) {
      const list = this.data.list.slice();
      list[e.currentTarget.dataset.i] = { ...list[e.currentTarget.dataset.i], url: e.detail.value };
      this.emit(list);
    },
    async onVideo(e) {
      if (this.videoBusy) return;
      this.videoBusy = true;
      this.setData({ uploading: Number(e.currentTarget.dataset.i) });
      try {
        const res = await wx.chooseMedia({ count: 1, mediaType: ['video'], sourceType: ['album', 'camera'] }).catch(() => null);
        if (!res || this.data.uploading < 0) return;
        const url = await upload(res.tempFiles[0].tempFilePath);
        const list = this.data.list.slice();
        const index = this.data.uploading;
        if (!list[index] || list[index].type !== 'VIDEO') return;
        list[index] = { ...list[index], url: [url], videoType: 'video' };
        this.emit(list);
      } catch (err) { wx.showToast({ title: '上传失败', icon: 'none' }); } finally {
        this.videoBusy = false;
        this.setData({ uploading: -1 });
      }
    },
    onMove(e) {
      const { i, dir } = e.currentTarget.dataset;
      const j = dir === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= this.data.list.length) return;
      const list = this.data.list.slice();
      [list[i], list[j]] = [list[j], list[i]];
      if (this.data.uploading === i) this.setData({ uploading: j });
      else if (this.data.uploading === j) this.setData({ uploading: i });
      this.emit(list);
    },
    onDel(e) {
      const list = this.data.list.slice();
      const index = Number(e.currentTarget.dataset.i);
      const { uploading } = this.data;
      if (index <= uploading) this.setData({ uploading: index === uploading ? -1 : uploading - 1 });
      list.splice(index, 1);
      this.emit(list);
    },
  },
});
