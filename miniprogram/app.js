const KEYS = require('./utils/storage-keys');
const { login } = require('./utils/login');
const { isQy } = require('./utils/env');

App({
  onLaunch() {
    // 不跨会话复用 token，防切换企业串号
    KEYS.CLEAR_ON_LAUNCH.forEach((k) => wx.removeStorageSync(k));
    if (isQy()) login().catch(() => { /* 壳页显示重试 */ });
    this.checkUpdate();
    // 开发版调试入口（自动化测试读取内部状态）；体验版 / 正式版不挂
    const env = wx.getAccountInfoSync().miniProgram.envVersion;
    if (env === 'develop') this.$debug = { login: require('./utils/login'), seller: require('./utils/seller'), request: require('./utils/request') };
  },
  checkUpdate() {
    if (!wx.getUpdateManager) return;
    const um = wx.getUpdateManager();
    um.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示', content: '新版本已经准备好，是否重启应用？',
        success: (r) => { if (r.confirm) um.applyUpdate(); },
      });
    });
  },
  globalData: {},
});
