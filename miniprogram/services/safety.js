/** 安全中心节点接口（docs/design/50-tab-manage/1-security/02-safety/safety-architecture.md 第二节）：管理员列表 + 企业账号数（只读） */
const { createService } = require('../utils/request');
const { SC_API } = require('./api');

const staffs = createService(SC_API.staffs);

module.exports = {
  /** 超级管理员卡：前 3 位 + total */
  /** 「企业全部账号」：在职成员总数（原页面误取任务总数） */
  countAccounts: () => staffs.getList({ status: 'ON', pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0),
  listAdmins: () => staffs.getList({ position: 'ADMIN', status: 'ON', pageNum: 1, pageSize: 3 }, { silent: true }),
};
