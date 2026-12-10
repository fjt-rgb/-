/**
 * 附件项编辑（原 taro-base/pages/task/addItem，迁入任务分包）：type=link｜miniprogram｜text
 * 回传 saved {msgtype:type, [type]: item}
 */
const { onInit, emitBack } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');

const TITLES = { link: '网页附件', miniprogram: '小程序附件', text: '文本' };
const URL_RE = /(https?|ftp|file):\/\/[-A-Za-z0-9+&@#/%?=~_|!:,.;]+[-A-Za-z0-9+&@#/%=~_|]/;

Page({
  data: { type: 'link', item: {} },
  onLoad(q) {
    const type = TITLES[q.type] ? q.type : 'link';
    this.setData({ type });
    wx.setNavigationBarTitle({ title: `添加${TITLES[type]}` });
    onInit(this, (data) => {
      if (!data || !data[type]) return;
      this.setData({ item: { ...data[type] } });
      wx.setNavigationBarTitle({ title: `编辑${TITLES[type]}` });
    });
  },
  onImg(e) { this.setData({ 'item.imgUrl': e.detail.value[0] || '' }); },
  onInput(e) { this.setData({ [`item.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onSave() {
    const { type, item } = this.data;
    if (type !== 'text') {
      if (!item.imgUrl) { toast('请上传图片'); return; }
      if (!item.title) { toast('请填写名称'); return; }
    }
    if (type === 'link' && !(item.url && URL_RE.test(item.url))) { toast('请填写正确链接'); return; }
    if (type === 'miniprogram') {
      if (!item.page) { toast('请填写链接'); return; }
      if (!item.appid) { toast('请填写APPID'); return; }
    }
    if (type === 'text' && !item.content) { toast('请填写文本'); return; }
    emitBack(this, { msgtype: type, [type]: item }, 'saved');
  },
});
