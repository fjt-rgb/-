/**
 * 标签中心节点接口（docs/design/50-tab-manage/1-security/03-tag/tag-architecture.md 第二节）
 * 标签组 sc/catalogs；标签 sc/tags（读、建）+ bc/tags（详情、改、删）；规则 sc/contents；创建人 uc/users。
 */
const { createService } = require('../utils/request');
const { SC_API, BC_API, UC_API } = require('./api');

const catalogs = createService(SC_API.catalog);
const scTags = createService(SC_API.tags);
const bcTags = createService(BC_API.tag);
const users = createService(UC_API.users);
const contents = createService(SC_API.contents);

const RULE_TYPE = 'CONTENTS_TYPE_TAG_RULE';

module.exports = {
  /** 企业标签总数 */
  countTags: () => scTags.getList({ pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0),

  /** 标签组（全量） */
  allCatalogs: ({ type, nameLike }) => catalogs.getAll(nameLike ? { type, nameLike } : { type }),
  getCatalog: (id) => catalogs.get({ id }),
  addCatalog: ({ name, type }, opt) => catalogs.post({ name, type }, opt),
  renameCatalog: ({ id, name }, opt) => catalogs.put({ id, name }, opt),
  deleteCatalog: (id, opt) => catalogs.delete({ id }, opt),

  /** 组内标签（全量，按创建时间升序） */
  groupTags: ({ type, catalogId }, opt) => scTags.getAll({ type, catalogId, sort: 'createdTime,asc' }, opt),
  /** 新建标签：本模块固定不同步企业微信 */
  addTag: ({ name, type, catalog, sellerId }, opt) => scTags.post({
    name, type, catalogs: [{ id: catalog.id, name: catalog.name }], category: {},
    creationMode: 'AUTO_IMPORT', syncWithCpWx: false, metadata: {}, sellerId,
  }, opt),
  getTag: (id) => bcTags.get({ id }),
  updateTag: ({ id, name, type, catalog, sellerId }, opt) => bcTags.put({
    id, name, type, catalogs: [{ id: catalog.id, name: catalog.name }], category: {},
    creationMode: 'AUTO_IMPORT', syncWithCpWx: false, metadata: {}, sellerId,
  }, opt),
  deleteTag: (id, opt) => bcTags.delete({ id }, opt),

  /** 创建人 */
  getUser: (id) => users.get({ id }, { silent: true }),

  /** 标签使用规则（取第一条） */
  getRule: async () => {
    const res = await contents.getList({ type: RULE_TYPE, pageNum: 1, pageSize: 1 });
    return (res.data || [])[0] || null;
  },
  saveRule: (data) => (data.id ? contents.put(data) : contents.post(data, { retryOnTimeout: false })),
  RULE_TYPE,

  /** 并发执行，收集失败（不逐个弹提示） */
  settle: (tasks) => Promise.all(tasks.map((p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, e })))),
};
