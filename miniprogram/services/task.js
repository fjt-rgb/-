/**
 * 任务节点接口（docs/design/50-tab-manage/2-collab/06-task/task-architecture.md 第三节）
 * 原 taro-base/services/mc/task_v2.ts、mc/plan.ts、sc/catalogs、sc/contents、sc/footprints、sc/seller.countExpectSend、sc/money、sc/fb、xc/miniapps、xc/cp.materialUpload
 */
const { request, createService } = require('../utils/request');
const { MC_API, SC_API, XC_API, PC_API, SC_BASE } = require('./api');
const { DOMAIN, APPID, SUITEID } = require('../config/index');
const KEYS = require('../utils/storage-keys');
const { ensureLogin, getSellerIdSync } = require('../utils/login');
const { isQy } = require('../utils/env');

const taskSvc = createService(MC_API.task_v2);
const planSvc = createService(MC_API.plan);
const catalogSvc = createService(SC_API.catalog);
const contentSvc = createService(SC_API.contents);

/**
 * 人数预估接口的 suiteId：原代码写死 wwea4c678c8ab6e780（与 config SUITEID 不同），按原值保留，待确认。
 * 公开标识，非密钥。
 */
const COUNT_SUITE_ID = require('../config/whitelist').countSuiteId;

const enc = (s) => encodeURIComponent(s);

const tasks = {
  /** 列表与计数：pageNum pageSize type catalogId status planId execShopId parentId nameLike tagIds createdTimeGte metadataKey metadataValue */
  list: (params, opt) => taskSvc.getList(params, opt),
  get: (id, opt) => taskSvc.get({ id }, opt),
  create: (data) => taskSvc.post(data, { retryOnTimeout: false }),
  update: (data) => taskSvc.put(data),
  moveToCatalog: (id, catalogId) => request({ url: `${MC_API.task_v2}/${enc(id)}/updateCatalog/${enc(catalogId)}`, method: 'PUT' }),
  remove: (id) => taskSvc.delete({ id }),
  open: (id) => request({ url: `${MC_API.task_v2}/open/${id}`, method: 'PUT' }),
  close: (id) => request({ url: `${MC_API.task_v2}/close/${id}`, method: 'PUT' }),
  /** 结束（审核通过时先 done 再改子状态） */
  done: (id) => request({ url: `${MC_API.task_v2}/done/${id}`, method: 'PUT' }),
  subTasks: (id, params, opt) => taskSvc.at(`/${id}/subTasks`, params, opt),
  createSub: (parentId, data) => request({ url: `${MC_API.task_v2}/${parentId}/subTasks`, method: 'POST', data, retryOnTimeout: false }),
  /** 改标签：tags 带 metadata.code=TASK_TAG */
  putTags: (id, tags) => request({ url: `${MC_API.task_v2}/${id}/tags`, method: 'PUT', data: { tags } }),
  addMembers: (id, members) => request({ url: `${MC_API.task_v2}/${id}/members`, method: 'POST', data: members }),
  removeMember: (id, memberId) => request({ url: `${MC_API.task_v2}/${id}/members/${memberId}`, method: 'DELETE' }),
  /** 挂到计划 */
  addPlan: (id, planId) => request({ url: `${MC_API.task_v2}/${id}/plan/${planId}`, method: 'PUT' }),
  /** 归入计划内分组 */
  setPlanGroup: (id, planId, name) => request({ url: `${MC_API.task_v2}/${id}/plannedcatalogs/${planId}/${enc(name)}`, method: 'PUT' }),
  /** 子任务审核 */
  updateSubStatus: (taskId, subStatus) => request({ url: `${MC_API.task_v2}/updateSubStatus`, method: 'POST', data: { taskId, subStatus } }),
  /** 按门店执行的人数预估 */
  userStat: (data) => request({ url: `${MC_API.task_v2}_user_stat`, method: 'POST', data, silent: true }),
};

const plans = {
  list: (params, opt) => planSvc.getList(params, opt),
  get: (id, opt) => planSvc.get({ id }, opt),
  create: (data) => planSvc.post(data),
  update: (data) => planSvc.put(data),
  remove: (id) => planSvc.delete({ id }),
  putTags: (id, tags) => request({ url: `${MC_API.plan}/${id}/tags`, method: 'PUT', data: { tags } }),
  /** 成员：原计划详情以数组提交（plan-staff-list 另有 {members} 写法，见报告待确认） */
  addMembers: (id, members) => request({ url: `${MC_API.plan}/${id}/members`, method: 'POST', data: members }),
  removeMember: (id, memberId) => request({ url: `${MC_API.plan}/${id}/members/${memberId}`, method: 'DELETE' }),
  addGroup: (id, name) => request({ url: `${MC_API.plan}/${id}/create/plannedCatalog/${enc(name)}` }),
  renameGroup: (id, beforeName, laterName) => request({ url: `${MC_API.plan}/${id}/update/plannedCatalog`, method: 'POST', data: { beforeName, laterName } }),
  removeGroup: (id, name) => request({ url: `${MC_API.plan}/${id}/remove/plannedCatalog/${enc(name)}`, method: 'DELETE' }),
};

/** 分组 TASK / PLAN；分级 Task_Risk_MANAGE / Task_PROIO_MANAGE */
const catalogs = {
  list: (params, opt) => catalogSvc.getList(params, opt),
  all: (type, opt) => catalogSvc.getAll({ type }, opt),
  get: (id) => catalogSvc.get({ id }),
  create: (data) => catalogSvc.post(data),
  update: (data) => catalogSvc.put(data),
  remove: (id) => catalogSvc.delete({ id }),
};

module.exports = {
  tasks,
  plans,
  catalogs,
  /** 自定义类型 TASK_TYPE_MANAGE / PLAN_TYPE_MANAGE */
  customTypes: (type, opt) => contentSvc.getAll({ type, status: 'PUBLISHED' }, opt),
  /** 动态 targetType=task_v2｜plan */
  footprints: (params, opt) => request({ url: SC_API.footprints, data: { type: 'LOG', pageNum: 1, pageSize: 20, ...params }, ...opt }),
  /** 执行范围人数预估（企微） */
  countExpectSend: (data) => request({ url: `${SC_BASE}/sellers/{sellerId}/count_expect_send`, data: { suiteId: COUNT_SUITE_ID, ...data }, silent: true }),
  /** 预付余额（分） */
  money: () => request({ url: SC_API.money }),
  /** 省市区树（达人 IP 要求，原 pc/categories.getRegionsApi；节点 {code,name,childs}） */
  regions: () => request({ url: `${PC_API.categories}/regions`, data: { scope: 'PROVINCE_CITY_AREA' }, silent: true }),
  /** 小程序码 */
  qrcode: (path) => {
    const [page, query = ''] = path.split('?');
    return request({ url: `${XC_API.miniapps}/${APPID}/qr-codes/unlimit`, method: 'POST', data: { page, query, thirdAppId: APPID } });
  },
  /** fb 代理（新增动作：/crowd/c/list、/plan/c/info、/plan/c/addOrUpdate） */
  fb: async (data) => {
    const res = await request({ url: SC_API.fb, method: 'POST', data, retryOnTimeout: data.api !== '/plan/c/addOrUpdate' });
    try { return typeof res.data === 'string' ? JSON.parse(res.data) : res.data; } catch (e) { return null; }
  },
  /**
   * 附件视频上传到企微临时素材（原 CpService.materialUpload），返回 {mediaid, url}
   * 请求层不支持 uploadFile，令牌读取方式同 utils/upload.js。
   */
  async uploadVideo(filePath) {
    await ensureLogin();
    const url = `${DOMAIN}${XC_API.cp}/${getSellerIdSync()}/material/temp/${SUITEID}/upload/video`;
    const token = wx.getStorageSync(isQy() ? KEYS.QW_TOKEN : KEYS.WX_TOKEN);
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url, filePath, name: 'file', formData: { type: 'video' },
        header: { Authorization: `Bearer ${token}` },
        success(res) {
          try {
            const body = JSON.parse(res.data || '{}');
            if (res.statusCode !== 200) { reject({ message: body.message || '上传失败' }); return; }
            const d = body.data || {};
            resolve({ mediaid: d.wxMediaId, url: d.url });
          } catch (e) { reject({ message: '上传失败' }); }
        },
        fail: () => reject({ message: '上传失败' }),
      });
    });
  },
};
