/** 安全中心说明性常量（A24：不写后端、不参与权限判定） */
const IMG = 'https://feibingassets.cdn.bcebos.com/images/connect';
const DEV = '此功能正在开发中，敬请期待';

/** 管理页签菜单（原 menuList）；无地址项点按弹「开发中」说明（行尾同老版只有箭头） */
const SAFETY_MENU = [
  { title: '成员权限管理', desc: '配置成员的角色和数据权限', url: '/pages/subpackage/safety-center/role-rule/index', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png` },
  { title: '角色权限管理', desc: '创建和管理角色的功能权限', url: '/pages/subpackage/safety-center/role-list/index', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png` },
  { title: '数据权限管理', desc: '创建和管理数据管理架构', icon: `${IMG}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, modal: DEV },
  { title: '应用管理', desc: '定义和管理应用功能', url: '/pages/subpackage/safety-center/app-manage/index', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E4%BC%98%E5%85%88%E7%BA%A7.png` },
  { title: '管理行为日志', desc: '查看管理员操作行为日志', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E9%A3%8E%E9%99%A9.png`, modal: DEV },
  { title: '操作行为日志', desc: '查看成员的操作行为日志', icon: `${IMG}/%E4%BB%BB%E5%8A%A1%E7%B1%BB%E5%9E%8B.png`, modal: DEV },
  { title: '成员使用统计', desc: '成员使用情况数据分析和统计', icon: `${IMG}/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`, modal: DEV },
  { title: '设置报警规则', desc: '设置安全敏感行为的报警规则', icon: `${IMG}/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`, modal: DEV },
];

/** 系统角色（说明性，不对应 position 写入） */
const SYSTEM_ROLES = ['管理员', '加盟商', '店长', '店员'];

/** 角色规则 */
const ROLE_RULES = [
  { title: '店长', desc: '定义店长角色成员和能力' },
  { title: '加盟商', desc: '定义加盟商角色成员和能力' },
];

/** 应用 */
const APPS = [
  { key: 'connect', title: '飞冰互联', desc: '配置飞冰互联应用的功能' },
  { key: 'engine', title: '飞冰引擎', desc: '配置飞冰引擎页面的功能' },
];

/** 权限组默认值（原 author-manage；on=true 显示「已开启」） */
const AUTHOR_GROUPS = [
  { title: '客户模块权限', items: [
    { name: '查看客户列表', on: true }, { name: '导出用户列表', on: false }, { name: '查看客户统计数据', on: true },
    { name: '导出成员客户统计', on: false }, { name: '导出客户列表', on: false },
  ] },
  { title: '客户群模块权限', items: [{ name: '客户群模板权限', on: true }, { name: '导出客户群列表', on: false }] },
  { title: '活动模块权限', items: [{ name: '管理账户', on: false }, { name: '查看员工收款记录', on: false }, { name: '替员工发起退款', on: false }] },
  { title: '内容模块权限', items: [{ name: '联系我', on: true }, { name: '加入群聊', on: true }, { name: '配置欢迎语', on: false }, { name: '配置企业客户标签', on: false }] },
];

module.exports = { SAFETY_MENU, SYSTEM_ROLES, ROLE_RULES, APPS, AUTHOR_GROUPS, DEV };
