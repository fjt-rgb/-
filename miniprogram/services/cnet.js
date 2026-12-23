/**
 * 管理 › 客户 节点接口（docs/design/50-tab-manage/4-online/13-customer/cnet-architecture.md 第二节）
 * 源：taro-base/services/sc/{seller,contents,footprints,activity,catalogs,shop,configs,staffs}.ts、mc/{activity,tasks}.ts、xc/cps.ts
 */
const { request, createService } = require('../utils/request');
const { SC_API, MC_API, XC_API } = require('./api');
const { stat, parse } = require('./customer');

const contents = createService(SC_API.contents);
const footprints = createService(SC_API.footprints);
const activities = createService(SC_API.activity); // sc/v2
const mcActivities = createService(MC_API.activity); // 分组写入暂留 mc/v1（D6）
const catalogs = createService(SC_API.catalog);
const shops = createService(SC_API.shop);
const configs = createService(SC_API.configs);
const staffs = createService(SC_API.staffs);
const tasks = createService(MC_API.tasks);

module.exports = {
  stat, parse,

  /* 客户类型（内容 CUSTOMET_TYPE_PATTERN） */
  listCustomerTypes: (pageSize = 0) => (pageSize
    ? contents.getList({ type: 'CUSTOMET_TYPE_PATTERN', status: 'PUBLISHED', pageNum: 1, pageSize })
    : contents.getAll({ type: 'CUSTOMET_TYPE_PATTERN', status: 'PUBLISHED' })),

  /* 动态（footprints type=LOG） */
  listFootprints: (params) => footprints.getList({ type: 'LOG', pageNum: 1, pageSize: 20, ...params }),

  /* 客户群（统一 sc/v2，D6） */
  listGroupChats: (params, opt) => activities.getList({ type: 'GROUP_CHAT', ...params }, opt),
  getGroupChat: (id, sellerId) => activities.get(sellerId ? { id, sellerId } : { id }),
  /** 写分组：入组 catalogs:[分组]，出组 catalogs:[默认分组]（mc/v1，D6） */
  setGroupCatalog: (chat, catalog) => mcActivities.put({ ...chat, catalogs: [catalog || { id: 'default', name: '默认分组' }] }),
  /** 批量追加客户群标签（C8 追加） */
  putGroupChat: (chat) => activities.put(chat),

  /* 客户群分组 */
  listCatalogs: () => catalogs.getAll({ type: 'GROUP_CHAT', sort: 'order,desc' }),
  getCatalog: (id) => catalogs.get({ id }),
  createCatalog: (name) => catalogs.post({ name, order: '', icon: '', type: 'GROUP_CHAT' }),
  updateCatalog: (catalog) => catalogs.put(catalog),
  deleteCatalog: (id) => catalogs.delete({ id }),

  /* 门店 */
  getShop: (id) => shops.get({ id }),
  putShop: (data) => shops.put(data),
  async moveGroupToShop(chat, targetId) {
    const sourceIds = [...new Set((chat.shops || [])
      .map((shop) => typeof shop === 'string' ? shop : shop && shop.id)
      .filter((id) => id && id !== targetId))];
    const read = async (id) => {
      const { data } = await shops.get({ id }, { silent: true });
      if (!data || data.id !== id) throw new Error('门店详情读取失败');
      return data;
    };
    const [target, ...sources] = await Promise.all([targetId, ...sourceIds].map(read));
    const write = (shop, chats) => shops.put({
      id: shop.id, name: shop.name, wxGroupChatIds: chats.map((item) => item.id), wxGroupChats: chats,
    }, { silent: true });
    const targetChats = (target.wxGroupChats || []).filter(Boolean);
    if (!targetChats.some((item) => item.id === chat.id)) {
      await write(target, targetChats.concat({ id: chat.id, name: chat.name }));
    }
    for (const source of sources) {
      const chats = (source.wxGroupChats || []).filter(Boolean);
      if (chats.some((item) => item.id === chat.id)) await write(source, chats.filter((item) => item.id !== chat.id));
    }
  },
  listJoinWays: () => configs.getAll({ type: 'GROUP_CHAT_JOIN_WAY' }),

  /* 群发（mc/v1 tasks type=GROUP） */
  listGroupTasks: (params, opt) => tasks.getList({ type: 'GROUP', ...params }, opt),

  /* 客户群模板 */
  listTemplates: (params) => configs.getList({ type: 'GROUP_CHAT_TEMPLATE', ...params }),
  getTemplate: (id) => configs.get({ id }),
  saveTemplate: (data) => (data.id ? configs.put(data) : configs.post(data)),
  deleteTemplate: (id) => configs.delete({ id }),

  /* 员工 */
  listStaffs: (params) => staffs.getList({ status: 'ON', wxCpStatus: 1, sort: 'createdTime,desc', ...params }),
  /** 企微通讯录按姓名搜索 → userid 数组 */
  async searchStaffIds(queryWord, sellerId) {
    const res = await request({ url: `${XC_API.cps}/token/contact/search`, method: 'POST', data: { queryWord, sellerId } });
    const user = res && res.data && res.data.user;
    return (user && user.userid) || [];
  },
};
