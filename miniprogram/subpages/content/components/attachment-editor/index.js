/**
 * 附件编辑（原 taro-base pages/task/add/components/attachment + star-maps/pages/task/addItem）
 * 第 0 条固定为文本（≤500 字）；其后最多 9 个附件：图片 / 视频（≤60 秒，传企业微信临时素材）/ 网页 / 小程序
 * 网页、小程序改为浮层内录入（重构调整：不再跳任务模块的附件项页）
 */
const { upload } = require('../../../../utils/upload');
const svc = require('../../../../services/content');

const MAX = 10;
const ICON = {
  image: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%9B%BE%E7%89%87.svg',
  video: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%BD%95%E5%83%8F.svg',
  link: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E9%93%BE%E6%8E%A5.svg',
  miniprogram: 'https://fbbc.cdn.bcebos.com/20240809/9a0087af3434420c871ca80f3d4a4265.png',
};
const LINK_RE = /^(https?|ftp|file):\/\/[-A-Za-z0-9+&@#/%?=~_|!:,.;]+[-A-Za-z0-9+&@#/%=~_|]$/;

const normalize = (v) => {
  const list = Array.isArray(v) ? v.slice() : [];
  if (!list.length || list[0].msgtype !== 'text') list.unshift({ msgtype: 'text', text: { content: '' } });
  return list;
};

Component({
  properties: { value: { type: Array, value: [] }, disabled: Boolean },
  data: {
    list: [], max: MAX, icon: ICON,
    addShow: false, uploading: false,
    entryShow: false, entryType: 'link', entry: {}, entryImg: [], editIndex: -1,
  },
  observers: {
    value(v) { this.setData({ list: normalize(v) }); },
  },
  methods: {
    emit(list) { this.setData({ list }); this.triggerEvent('change', { value: list }); },
    onText(e) {
      const list = this.data.list.slice();
      list[0] = { msgtype: 'text', text: { content: e.detail.value } };
      this.data.list = list; // 输入中不重渲染
      this.triggerEvent('change', { value: list });
    },
    openAdd() { if (this.data.list.length < MAX) this.setData({ addShow: true }); },
    closeAdd() { this.setData({ addShow: false }); },

    async addImage() {
      this.closeAdd();
      const left = MAX - this.data.list.length;
      const res = await wx.chooseMedia({ count: left, mediaType: ['image'], sourceType: ['album', 'camera'] }).catch(() => null);
      if (!res) return;
      this.setData({ uploading: true });
      const added = [];
      for (const f of res.tempFiles) {
        try { added.push({ msgtype: 'image', image: { imgUrl: await upload(f.tempFilePath) } }); } catch (e) { wx.showToast({ title: '上传失败', icon: 'none' }); }
      }
      this.setData({ uploading: false });
      this.emit(this.data.list.concat(added).slice(0, MAX));
    },
    async addVideo() {
      this.closeAdd();
      const res = await wx.chooseMedia({ count: 1, mediaType: ['video'], sourceType: ['album', 'camera'], maxDuration: 60, camera: 'back' }).catch(() => null);
      if (!res) return;
      const f = res.tempFiles[0];
      if (f.duration && f.duration > 60) { wx.showToast({ title: '视频不能超过60秒', icon: 'none' }); return; }
      this.setData({ uploading: true });
      try {
        const video = await svc.uploadVideo(f.tempFilePath);
        this.emit(this.data.list.concat({ msgtype: 'video', video }));
      } catch (e) {
        wx.showToast({ title: '视频上传失败', icon: 'none' });
      } finally { this.setData({ uploading: false }); }
    },
    addLink() { this.openEntry('link', -1); },
    addMini() { this.openEntry('miniprogram', -1); },
    openEntry(type, index) {
      const item = index > -1 ? (this.data.list[index][type] || {}) : {};
      this.setData({ addShow: false, entryShow: true, entryType: type, editIndex: index, entry: { ...item }, entryImg: item.imgUrl ? [item.imgUrl] : [] });
    },
    closeEntry() { this.setData({ entryShow: false }); },
    onEntryImg(e) { this.setData({ entryImg: e.detail.value }); },
    onEntryInput(e) { this.setData({ [`entry.${e.currentTarget.dataset.k}`]: e.detail.value }); },
    saveEntry() {
      const { entryType: type, entryImg } = this.data;
      const entry = { ...this.data.entry, imgUrl: entryImg[0] || '' };
      if (!entry.imgUrl) return wx.showToast({ title: '请上传图片', icon: 'none' });
      if (!entry.title) return wx.showToast({ title: '请填写名称', icon: 'none' });
      if (type === 'link' && !LINK_RE.test(entry.url || '')) return wx.showToast({ title: '请填写正确链接', icon: 'none' });
      if (type === 'miniprogram' && !entry.page) return wx.showToast({ title: '请填写链接', icon: 'none' });
      if (type === 'miniprogram' && !entry.appid) return wx.showToast({ title: '请填写APPID', icon: 'none' });
      const list = this.data.list.slice();
      const item = { msgtype: type, [type]: entry };
      if (this.data.editIndex > -1) list[this.data.editIndex] = item; else list.push(item);
      this.setData({ entryShow: false });
      this.emit(list);
      return null;
    },

    /** 点附件：图片 / 视频 → 预览 · 删除；网页 / 小程序 → 修改 · 删除 */
    onItem(e) {
      if (this.data.disabled) return;
      const i = Number(e.currentTarget.dataset.i);
      const it = this.data.list[i];
      const media = it.msgtype === 'image' || it.msgtype === 'video';
      wx.showActionSheet({
        itemList: [media ? '预览' : '修改', '删除'],
        success: ({ tapIndex }) => {
          if (tapIndex === 1) { const list = this.data.list.slice(); list.splice(i, 1); this.emit(list); return; }
          if (!media) { this.openEntry(it.msgtype, i); return; }
          const url = it.msgtype === 'image' ? it.image.imgUrl : it.video.url;
          wx.previewMedia({ sources: [{ url, type: it.msgtype }] });
        },
      });
    },
  },
});
