/**
 * 任务内容附件编辑（原 taro-base/pages/task/add/components/attachment）
 * value[0] 固定为文本 {msgtype:'text', text:{content}}；其后为 image{imgUrl} / video{url,mediaid} / link{imgUrl,title,url,desc} / miniprogram{imgUrl,title,page,appid}
 * moments=true（朋友圈）：九宫格，≤9 图 或 1 视频 或 1 网页，不支持小程序
 */
const { upload } = require('../../../../utils/upload');
const { openPage } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');
const { uploadVideo } = require('../../../../services/task');

const ICONS = {
  image: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%9B%BE%E7%89%87.svg',
  video: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%BD%95%E5%83%8F.svg',
  link: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E9%93%BE%E6%8E%A5.svg',
  miniprogram: 'https://fbbc.cdn.bcebos.com/20240809/9a0087af3434420c871ca80f3d4a4265.png',
};
const NAMES = { image: '图片', video: '视频', link: '网页', miniprogram: '小程序' };

Component({
  properties: {
    value: { type: Array, value: [], observer: 'sync' },
    moments: Boolean,
    max: { type: Number, value: 10 },
  },
  data: { text: '', items: [], canAdd: true, icons: ICONS, uploading: false },
  lifetimes: { attached() { this.sync(); } },
  methods: {
    norm() {
      const v = (this.data.value || []).slice();
      if (!v[0] || v[0].msgtype !== 'text') v.unshift({ msgtype: 'text', text: { content: '' } });
      return v;
    },
    sync() {
      const v = this.norm();
      const items = v.slice(1).map((a) => ({
        type: a.msgtype,
        thumb: (a.image && a.image.imgUrl) || (a.link && a.link.imgUrl) || (a.miniprogram && a.miniprogram.imgUrl) || '',
        url: (a.video && a.video.url) || '',
        title: (a.link && a.link.title) || (a.miniprogram && a.miniprogram.title) || '',
      }));
      this.setData({ text: v[0].text.content || '', items, canAdd: this.addable(v).length > 0 });
    },
    /** 可添加的附件类型 */
    addable(v) {
      const rest = v.slice(1);
      if (!this.data.moments) return rest.length < this.data.max - 1 ? ['image', 'video', 'link', 'miniprogram'] : [];
      if (!rest.length) return ['image', 'video', 'link'];
      if (rest[0].msgtype === 'image' && rest.length < 9) return ['image'];
      return [];
    },
    emit(v) { this.triggerEvent('change', { value: v }); },
    onText(e) {
      const v = this.norm();
      v[0] = { msgtype: 'text', text: { content: e.detail.value } };
      this.emit(v);
    },
    onAdd() {
      const kinds = this.addable(this.norm());
      if (!kinds.length) return;
      wx.showActionSheet({ itemList: kinds.map((k) => NAMES[k]), success: (r) => this.add(kinds[r.tapIndex]) });
    },
    async add(kind) {
      const v = this.norm();
      if (kind === 'image') {
        const left = this.data.moments ? 10 - v.length : this.data.max - v.length;
        const res = await wx.chooseMedia({ count: Math.max(1, left), mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
        if (!res) return;
        this.setData({ uploading: true });
        wx.showLoading({ title: '上传中' });
        const added = [];
        for (const f of res.tempFiles) {
          try { added.push({ msgtype: 'image', image: { imgUrl: await upload(f.tempFilePath) } }); } catch (e) { toast('上传失败'); }
        }
        wx.hideLoading();
        this.setData({ uploading: false });
        this.emit(this.norm().concat(added));
      } else if (kind === 'video') {
        const res = await wx.chooseMedia({ count: 1, mediaType: ['video'], maxDuration: 60, camera: 'back' }).catch(() => null);
        if (!res) return;
        wx.showLoading({ title: '上传中' });
        try {
          const video = await uploadVideo(res.tempFiles[0].tempFilePath);
          this.emit(this.norm().concat([{ msgtype: 'video', video }]));
        } catch (e) { toast((e && e.message) || '上传失败'); } finally { wx.hideLoading(); }
      } else {
        const item = await openPage(`/subpages/task/attachment-item/index?type=${kind}`, {}, 'saved').catch(() => null);
        if (item) this.emit(this.norm().concat([item]));
      }
    },
    onItem(e) {
      const i = Number(e.currentTarget.dataset.i) + 1;
      const v = this.norm();
      const a = v[i];
      if (a.msgtype === 'image' || a.msgtype === 'video') {
        wx.showActionSheet({
          itemList: ['预览', '删除'],
          success: (r) => {
            if (r.tapIndex === 0) {
              if (a.msgtype === 'image') wx.previewImage({ urls: [a.image.imgUrl] });
              else wx.previewMedia({ sources: [{ url: a.video.url, type: 'video' }] });
            } else this.remove(i);
          },
        });
        return;
      }
      wx.showActionSheet({
        itemList: ['修改', '删除'],
        success: async (r) => {
          if (r.tapIndex === 1) { this.remove(i); return; }
          const item = await openPage(`/subpages/task/attachment-item/index?type=${a.msgtype}`, a, 'saved').catch(() => null);
          if (!item) return;
          const next = this.norm(); next[i] = item; this.emit(next);
        },
      });
    },
    remove(i) { const v = this.norm(); v.splice(i, 1); this.emit(v); },
  },
});
