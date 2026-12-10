/** 应用壳工具页（00-app）用到的接口；见 docs/design/00-app/app-architecture.md 第三节 */
const { createService } = require('../utils/request');
const { SC_API } = require('./api');

const contents = createService(SC_API.contents);

module.exports = {
  /** 模板管理：企业已有模板（分页） */
  listTemplates: (params) => contents.getList(params),
};
