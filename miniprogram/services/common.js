/** 公共选择页（60-common，compon 分包）用到的接口；见 docs/design/60-common/comp-architecture.md 第二节 */
const { request, createService } = require('../utils/request');
const { SC_API, MC_API } = require('./api');

const staffs = createService(SC_API.staffs);
const tags = createService(SC_API.tags);
const catalogs = createService(SC_API.catalog);
const contents = createService(SC_API.contents);
const footprints = createService(SC_API.footprints);

const ON = { status: 'ON', wxCpStatus: 1 };

module.exports = {
  /** 企业全部在职员工 */
  allStaffs: () => staffs.getAll({ ...ON, sort: 'createdTime,desc' }),
  /** 通讯录选中的成员（wxUserids 逗号分隔） */
  staffsByWxUserIds: (wxUserids) => staffs.getList({ ...ON, wxUserids, pageSize: 500 }),
  /** 通讯录选中的部门下员工 */
  staffsByDepartment: (departmentWxId) => staffs.getList({ ...ON, departmentWxId, pageSize: 500 }),
  /** 执行人数统计（POST /mc/v2/tasks_user_stat），返回人数 */
  userStat: (data) => request({ url: `${MC_API.task_v2}_user_stat`, method: 'POST', data, silent: true }),

  /** 标签：树形逐级 / 分页 */
  listTags: (params) => tags.getList(params),
  /** 标签：平铺全量 */
  allTags: (params) => tags.getAll(params),

  /** 分类 */
  listCatalogs: (params) => catalogs.getList(params),
  allCatalogs: (type) => catalogs.getAll({ type }),
  addCatalog: (data) => catalogs.post(data),
  updateCatalog: (data) => catalogs.put(data),
  deleteCatalog: (id) => catalogs.delete({ id }),

  /** 类型（contents） */
  allContents: (params, opt) => contents.getAll(params, opt),
  getContent: (id) => contents.get({ id }),
  addContent: (data) => contents.post(data, data.type === 'TASK_TEMPLATE' ? { retryOnTimeout: false } : {}),
  updateContent: (data) => contents.put(data),

  /** 动态（操作日志） */
  listFootprints: (params) => footprints.getList(params),
};
