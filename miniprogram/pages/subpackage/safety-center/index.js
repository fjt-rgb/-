/**
 * 安全中心（原 pages/subpackage/safety-center/index，InfoPage：安全 | 管理）
 * 界面同老版：橙色头 + 头卡 +「创建一个账户」+「企业全部账号」大数字卡 +「账号数据」统计格与日期 / 指标选项。
 * 重构：企业全部账号改取在职成员总数（原误取任务总数）；活跃 / 授权 / 异常账号与趋势无接口，显示「—」与说明（B1），
 * 不再发任务计数 / footprints 请求；原「账号数据」卡标题误为「任务数据」已改。
 * 「创建一个账户」原跳任务类型选择（错链），现提示到企业微信通讯录添加成员。
 * 管理页签：超级管理员卡读真实管理员（前 3 位 + 人数），点进企业管理 › 设置管理员；无地址菜单点按提示「开发中」。
 * C14：仍默认打开「安全」页签。
 */
const { SAFETY_MENU } = require('./config');
const { guardAdmin } = require('../../../services/ent');
const safety = require('../../../services/safety');
const { getSellerId } = require('../../../utils/seller');
const { go } = require('../../../utils/nav');

const TAB_ICON = 'https://feibingassets.cdn.bcebos.com/common/%E4%BB%BB%E5%8A%A1.svg';

Page({
  data: {
    tabs: [
      { title: '安全', icon: TAB_ICON, selectedIcon: TAB_ICON },
      { title: '管理', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    // 原 InfoPage 默认头卡图标
    heroIcon: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E7%AE%A1%E7%90%86%E8%82%A1%E4%B8%9C.svg',
    createIcon: 'https://feibingassets.cdn.bcebos.com/common/%E4%BB%BB%E5%8A%A1act.svg',
    current: 0,
    menu: SAFETY_MENU,
    accountTotal: '—',
    accountStats: ['活跃账号', '授权账号', '异常账号'],
    dateItems: ['近7天', '近30天', '自定义'],
    dateCurrent: 0,
    targetItems: ['新增账号', '账号总数'],
    targetCurrent: 0,
    admins: [], adminTotal: '', corpid: '',
  },
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.setData({ corpid: await getSellerId() });
    this.loadAll();
  },
  onPullDownRefresh() { this.loadAll(); },
  loadAll() {
    Promise.all([this.loadAccounts(), this.loadAdmins()]).then(() => wx.stopPullDownRefresh());
  },
  async loadAccounts() {
    try {
      this.setData({ accountTotal: await safety.countAccounts() });
    } catch (e) {
      this.setData({ accountTotal: '—' });
    }
  },
  async loadAdmins() {
    try {
      const res = await safety.listAdmins();
      this.setData({ admins: (res.data || []).map((s) => ({ id: s.id, nickName: s.nickName })), adminTotal: res.total || 0 });
    } catch (e) {
      this.setData({ adminTotal: '—' });
    }
  },
  onTab(e) { this.setData({ current: e.detail.index }); },
  onDate(e) { this.setData({ dateCurrent: e.detail.index }); },
  onTarget(e) { this.setData({ targetCurrent: e.detail.index }); },
  onShow() {
    // 去设置管理员改过人员后回来刷新人数
    if (this.leftForAdmins) { this.leftForAdmins = false; this.loadAdmins(); }
  },
  onCreate() {
    wx.showModal({ title: '提示', content: '成员账号由企业微信通讯录同步，请前往企业微信管理后台添加成员', showCancel: false, confirmText: '知道了' });
  },
  // 原标题行跳空地址；现进组织架构浏览部门与成员
  toAccounts() { go('/subpages/management/manage-rule/index'); },
  toAdmins() {
    this.leftForAdmins = true;
    go('/subpages/management/manage-role/index');
  },
});
