/**
 * 管理权限（原 safety-center/author-manage?app=）
 * 界面同老版：主色导航栏、灰底分组标题 + 通栏列表。
 * 重构（A24）：开关只读，页尾说明默认权限暂不支持修改；重复的第二行「导出用户列表」改为「导出客户列表」。
 * 两个应用内容暂相同。
 */
const { AUTHOR_GROUPS, APPS } = require('../config');
const { guardAdmin } = require('../../../../services/ent');

Page({
  data: { groups: AUTHOR_GROUPS },
  onLoad(q) {
    guardAdmin();
    const app = APPS.find((a) => a.key === q.app);
    if (app) wx.setNavigationBarTitle({ title: `${app.title} · 管理权限` });
  },
});
