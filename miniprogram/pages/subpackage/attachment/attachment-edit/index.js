/**
 * 添加附件（原 pages/subpackage/attachment/attachment-edit）：图片 / 链接 / 小程序 三种附件
 * 打开方：openPage('/pages/subpackage/attachment/attachment-edit/index', 已有附件, 'addItem') → addItem
 * 重构：事件名 updata → init；上传中有加载态；缺项就地提示（界面复刻原版）
 */
const { onInit, emitBack } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');
const { upload } = require('../../../../utils/upload');

const TYPES = [{ name: '图片', value: 'image' }, { name: '链接', value: 'link' }, { name: '小程序', value: 'miniprogram' }];
const RULES = {
  image: [['imageUrl', '封面不能为空']],
  link: [['link', '链接不能为空'], ['urlTitle', '链接标题不能为空'], ['urlDesc', '链接摘要不能为空'], ['linkExpire', '有效期不能为空']],
  miniprogram: [['title', '小程序标题不能为空'], ['appId', 'appId不能为空'], ['page', '路径不能为空'], ['imageUrl', '封面不能为空']],
};

Page({
  data: {
    types: TYPES,
    form: { type: 'image', linkExpire: 15, noticeType: 0 },
    errors: {},
    uploading: false,
  },

  onLoad() {
    onInit(this, (data) => {
      if (!data) return;
      const d = data;
      this.setData({
        form: {
          ...this.data.form,
          ...d,
          ...(d.linkTrackConfig || {}),
          ...(d.miniprogram || {}),
          noticeType: d.noticeType === 1 ? 1 : 0,
          imageUrl: (d.linkTrackConfig && d.linkTrackConfig.urlPic) || (d.miniprogram && d.miniprogram.picUrl) || d.imageUrl || '',
        },
      });
    });
  },

  onType(e) { this.setData({ 'form.type': e.currentTarget.dataset.v, errors: {} }); },
  onInput(e) {
    const { key } = e.currentTarget.dataset;
    this.setData({ [`form.${key}`]: e.detail.value, [`errors.${key}`]: '' });
  },
  onNotice(e) { this.setData({ 'form.noticeType': e.detail.value ? 0 : 1 }); },

  async onUpload() {
    if (this.data.uploading) return;
    const res = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
    if (!res) return;
    this.setData({ uploading: true });
    try {
      const url = await upload(res.tempFiles[0].tempFilePath);
      this.setData({ 'form.imageUrl': url, 'errors.imageUrl': '' });
    } catch (e) {
      toast('上传失败');
    } finally { this.setData({ uploading: false }); }
  },
  onPreview() { wx.previewImage({ urls: [this.data.form.imageUrl] }); },
  onDelImage() { this.setData({ 'form.imageUrl': '' }); },

  onSubmit() {
    const f = this.data.form;
    const errors = {};
    (RULES[f.type] || []).forEach(([k, msg]) => { if (!/\S/.test(String(f[k] == null ? '' : f[k]))) errors[k] = msg; });
    if (f.type === 'link' && !errors.linkExpire && !(Number(f.linkExpire) > 0)) errors.linkExpire = '有效期需大于0';
    const keys = Object.keys(errors);
    if (keys.length) {
      this.setData({ errors });
      toast(errors[keys[0]]);
      return;
    }
    const out = { type: f.type, noticeType: f.noticeType };
    if (f.type === 'image') out.imageUrl = f.imageUrl;
    if (f.type === 'link') {
      out.link = f.link;
      out.linkExpire = +f.linkExpire;
      out.linkTrackConfig = {
        ...(f.linkTrackConfig || {}),
        urlTitle: f.urlTitle, urlDesc: f.urlDesc, urlPic: f.imageUrl, saveAsRadarLink: !!f.saveAsRadarLink,
        advance: !!(f.urlDesc && f.urlTitle && f.imageUrl),
      };
    }
    if (f.type === 'miniprogram') {
      out.originalId = f.originalId;
      out.miniprogram = { appId: f.appId, page: f.page, picUrl: f.imageUrl, title: f.title };
    }
    emitBack(this, out, 'addItem');
  },
});
