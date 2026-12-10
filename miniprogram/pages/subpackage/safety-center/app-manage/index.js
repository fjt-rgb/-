/**
 * 应用管理（原 safety-center/app-manage）
 * 重构：两行各自点击（原绑在整张卡上），带 app 参数进管理权限；不再发统计请求。
 */
const { APPS } = require('../config');
const { guardAdmin } = require('../../../../services/ent');
const { go } = require('../../../../utils/nav');

Page({
  data: { apps: APPS },
  onLoad() { guardAdmin(); },
  onApp(e) {
    const a = this.data.apps[Number(e.currentTarget.dataset.i)];
    go(`/pages/subpackage/safety-center/author-manage/index?app=${a.key}`);
  },
});
