/**
 * 企业管理节点接口（docs/design/50-tab-manage/1-security/01-enterprise/ent-architecture.md 第二节）
 * 另含「管理和安全」四个节点共用的管理员校验 guardAdmin 与统一提示 notice。
 */
const { request, createService } = require('../utils/request');
const { getStaffPosition } = require('../utils/seller');
const { SC_API } = require('./api');

const staffs = createService(SC_API.staffs);
const departments = createService(SC_API.departments);

/** 职位（全站权限来源）；店员为默认值，移除职位时回写 */
const POSITIONS = [
  { type: 'ADMIN', title: '管理员', desc: '全部 Tab 与管理入口，含管理和安全', color: '#13c2c2', icon: 'https://feibingassets.cdn.bcebos.com/icon/ADMIN.png' },
  { type: 'AREA_MANAGER', title: '区域经理', desc: '所辖门店的客户、任务、卡券与接龙', color: '#4a90e2', icon: 'https://feibingassets.cdn.bcebos.com/icon/MANAGER.png' },
  { type: 'MANAGER', title: '店长', desc: '本店客户、任务、门店与商品', color: '#ff7007', icon: 'https://feibingassets.cdn.bcebos.com/icon/MANAGER.png' },
];

const DEV_TEXT = '此功能正在开发中，敬请期待';

/** 统一提示弹窗（原只有标题的 showModal） */
function notice(content = DEV_TEXT) {
  wx.showModal({ title: '提示', content, showCancel: false, confirmText: '知道了' });
}

/** 仅管理员可用的页面 onLoad 再校验一次；非管理员提示后返回 */
async function guardAdmin() {
  const position = await getStaffPosition().catch(() => '');
  if (position === 'ADMIN') return true;
  wx.showModal({
    title: '提示', content: '仅管理员可使用该功能', showCancel: false, confirmText: '知道了',
    complete: () => wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }),
  });
  return false;
}

module.exports = {
  POSITIONS,
  DEV_TEXT,
  notice,
  guardAdmin,
  /** 子部门（企业微信同步）：name 为企微部门 id，显示用 ww-open-data departmentName */
  listDepartments: (pid) => departments.at('/page', {
    pageNum: 1, pageSize: 100, status: 'ON', metadataKey: 'wx_dept_parentid', metadataValue: pid,
  }),
  /** 部门成员（departmentId = 部门记录 id） */
  listDepartmentStaffs: ({ departmentId, pageNum, pageSize }) => staffs.getList({
    departmentId, status: 'ON', wxCpStatus: 1, pageNum, pageSize,
  }),
  /** 某职位成员 */
  listPositionStaffs: ({ position, pageNum, pageSize }) => staffs.getList({ position, status: 'ON', pageNum, pageSize }),
  /** 某职位人数 */
  countPosition: (position) => staffs.getList({ position, status: 'ON', pageNum: 1, pageSize: 1 }, { silent: true })
    .then((r) => r.total || 0),
  /** 批量设为某职位（userid 为企微 userid） */
  setPosition: (userid, position) => request({ url: `${SC_API.staffs}/wx`, method: 'PUT', data: { userid, position } }),
  /** 移除职位：回写为店员 */
  removePosition: (staff) => staffs.put({ ...staff, position: 'WAITER', positionName: '店员' }),
};
