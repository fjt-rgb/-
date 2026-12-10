/**
 * 安全管理（原 subpages/management/safty-list）：七组静态项
 * 界面同老版：主色导航栏、分组标题 + 白卡行（无图标）。
 * 重构：任一项提示去企业微信后台（原无事件）；「通信录」改「通讯录」；不再 showLoading 拉标签。
 */
const { guardAdmin } = require('../../../services/ent');

const QW = '请前往企业微信管理后台进行配置';

Page({
  data: {
    groups: [
      { title: '账号', items: ['成员加入', '登录管理'] },
      { title: '通讯', items: ['外部沟通管理'] },
      { title: '信息防泄露', items: ['文件防泄露', '通讯录信息防泄露', '水印设置', '截屏/录屏管理', '分享到外部管理'] },
      { title: '设备与网络', items: ['设备管理', 'IP访问限制'] },
      { title: '预警', items: ['文件敏感行为预警'] },
      { title: '自主加密', items: ['企业自主加密'] },
      { title: '数据资产', items: ['数据资产交换'] },
    ],
  },
  onLoad() { guardAdmin(); },
  onTip() { wx.showModal({ title: '提示', content: QW, showCancel: false, confirmText: '知道了' }); },
});
