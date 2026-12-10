/**
 * 使用手册（原 subpages/management/usenode）：三个帮助入口
 * A23：内容地址确定前弹「开发中」（原 navigateTo 空地址静默失败）；不再发统计请求。
 */
const { guardAdmin, DEV_TEXT } = require('../../../services/ent');

const QR = 'https://feibingassets.cdn.bcebos.com/icon/%E4%BA%8C%E7%BB%B4%E7%A0%81.svg';
const item = (title, desc) => ({ title, desc, icon: QR, modal: DEV_TEXT });

Page({
  data: {
    items: [
      item('飞冰帮助中心', '飞冰常见问题'),
      item('企业微信常见问题讲解', '企业微信常见问题'),
      item('飞冰SCRM常见问题讲解', '常见问题在线解答'),
    ],
  },
  onLoad() { guardAdmin(); },
});
