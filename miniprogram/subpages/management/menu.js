/** 企业管理首页菜单（原 subpages/management/index.tsx listData）；无 url 的项点按弹 modal 说明去向（同老版，行尾不加标注） */
const C = 'https://fbbc.cdn.bcebos.com';
const PC = '请前往PC端开通互通账户';
const QW = '请前往企业微信管理后台进行配置';
const DEV = '此功能正在开发中，敬请期待';

module.exports = [
  {
    title: '组织管理',
    items: [
      { title: '设置管理架构', icon: `${C}/20241223/bf6a3fdc7dee4ffbbe2c0fda7e772713.png`, url: '/subpages/management/manage-rule/index' },
      { title: '设置管理员', icon: `${C}/20241223/ba225f51da3640eb94fd6c2be0d9e81f.png`, url: '/subpages/management/manage-role/index' },
      { title: '成员使用分析', icon: `${C}/20241223/4cc2a09ac90940308c5a43cc93505c06.png`, modal: DEV },
      { title: '通讯录同步', icon: `${C}/20241223/c2161aadf7564611a3214a7859cc39aa.png`, url: '/subpages/management/addressbook/index' },
    ],
  },
  {
    title: '企业微信接口付费',
    items: [
      { title: '开通企微互通账户', icon: `${C}/20241224/9677e3097c204e38bb816529388fb737.png`, modal: PC },
    ],
  },
  {
    title: '企业设置',
    items: [
      { title: '企业信息', icon: `${C}/20241224/434ff341f891438a80b77edd30852d5a.png`, modal: QW },
      { title: '消息管理', icon: `${C}/20241224/894d56a0386b4a2dabe62623d25ba827.png`, modal: QW },
      { title: '开放平台密钥Secret', icon: `${C}/20241227/cd426734b8ba491294b13720e1adb0d4.png`, modal: QW },
      { title: '企业权益', icon: `${C}/20241227/81fbcc41b58348f0af6185d772f520e7.png`, modal: QW },
      { title: '一周小结', icon: `${C}/20241227/1b0109cffd164b8e84b61c81ef3562fc.png`, modal: QW },
    ],
  },
  {
    title: '企业安全',
    items: [
      { title: '安全管理', icon: `${C}/20241227/ef129dd1d40f45eb87dffee30333ed86.png`, url: '/subpages/management/safty-list/index' },
    ],
  },
  {
    title: '专属服务',
    items: [
      { title: '我的客服', modal: DEV },
      { title: '专属服务', modal: DEV },
      { title: '使用手册', url: '/subpages/management/usenode/index' },
    ],
  },
  {
    title: '应用管理',
    items: [
      { title: '飞冰应用管理', url: '/subpages/management/manageapp/index' },
    ],
  },
  {
    title: '',
    items: [
      { title: '登录web管理后台', icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png', modal: '请前往PC端进入后台' },
      { title: '打开服务商助手', icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%86%85%E5%AE%B9%E6%A0%87%E7%AD%BE.png', modal: DEV },
    ],
  },
];
