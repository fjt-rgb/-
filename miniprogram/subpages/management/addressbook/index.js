/**
 * 通讯录同步（原 subpages/management/addressbook）：静态说明页
 * 界面同老版：主色导航栏、虚线「+」顶卡、两组通栏菜单。
 * 重构：标题由「通信录」改「通讯录同步」；顶卡下行原误写「配置超级管理员」，改为同步说明；
 * 各项原无事件，现统一提示去企业微信后台；不再发任务计数等请求。
 */
const { guardAdmin } = require('../../../services/ent');

const QW = '请前往企业微信管理后台进行配置';

Page({
  data: {
    groups: [
      { key: 'sync', items: ['同步方式', '权限'] },
      { key: 'net', items: ['接收事件服务器URL', '企业可信IP'] },
    ],
  },
  onLoad() { guardAdmin(); },
  onTip() { wx.showModal({ title: '提示', content: QW, showCancel: false, confirmText: '知道了' }); },
});
