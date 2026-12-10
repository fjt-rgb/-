/**
 * 角色列表 / 角色权限管理（原 safety-center/role-list）
 * 界面同老版：系统角色白卡带内容分组图标、自定义角色通栏行、底部三按钮。
 * 重构：系统角色始终显示（原依赖无关的内容分组接口）；原写死的自定义「管理员」不照搬，无数据显示「暂无自定义角色」；
 * 底部「添加角色 / 添加数据范围 / 更多管理」不再写内容分组，统一弹「开发中」（A24）。
 */
const { SYSTEM_ROLES } = require('../config');
const { guardAdmin, notice } = require('../../../../services/ent');

Page({
  data: {
    roles: SYSTEM_ROLES,
    custom: [],
    roleIcon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png',
    customIcon: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/iconfont/%E5%88%86%E7%B1%BB.svg',
  },
  onLoad() { guardAdmin(); },
  onDev() { notice(); },
});
