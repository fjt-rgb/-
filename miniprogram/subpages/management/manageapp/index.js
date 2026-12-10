/**
 * 飞冰应用管理（原 subpages/management/manageapp，原导航标题误为「安全管理」）
 * 界面同老版：主色导航栏、通栏一张卡四行（图标 + 名称 + 箭头）；点击提示去企业微信后台配置小程序；不再拉标签。
 */
const { guardAdmin } = require('../../../services/ent');

const C = 'https://fbbc.cdn.bcebos.com/20241106';
const M = '请前往企业微信管理后台配置小程序';
const app = (title, icon) => ({ title, icon, modal: M });

Page({
  data: {
    apps: [
      app('飞冰互联', `${C}/0937e89f8a09450bb63372db4415ad3c.png`),
      app('飞冰星图', `${C}/71a20b6f86c84df0a4bff786b253e3cc.png`),
      app('飞冰接龙', `${C}/4957004ed1fa432b9c2330303423b943.png`),
      app('飞冰小店', `${C}/9b55990b22254c7ba13f5dc1c03f0937.png`),
    ],
  },
  onLoad() { guardAdmin(); },
});
