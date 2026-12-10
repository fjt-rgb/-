/**
 * 设备节点接口（docs/design/50-tab-manage/3-offline/10-equipment/equip-architecture.md 第二节）
 * 原 taro-base/services/cc/device.ts、cc/devices.ts、cc/scannerDevice.ts、xc/miniapps.ts、sc/contents、sc/catalogs、sc/shops、sc/footprints
 */
const { request, createService } = require('../utils/request');
const { CC_API, SC_API, XC_API } = require('./api');
const { APPID } = require('../config/index');
const { getSellerIdSync } = require('../utils/login');

const deviceSvc = createService(CC_API.device);
const devicesSvc = createService(CC_API.devices);
const scanSvc = createService(CC_API.scannerdevice);
const contentSvc = createService(SC_API.contents);
const catalogSvc = createService(SC_API.catalog);
const shopSvc = createService(SC_API.shop);
const footprintSvc = createService(SC_API.footprints);

/** cc 接口要显式带 sellerId */
const withSeller = (p = {}) => ({ sellerId: getSellerIdSync(), ...p });

const devices = {
  /** shopId type catalogId tagIds name pageNum pageSize（D22：type 过滤待后端确认） */
  list: (params, opt) => deviceSvc.getList(withSeller(params), opt),
  count: (params, opt) => deviceSvc.getList(withSeller({ ...params, pageNum: 1, pageSize: 1 }), opt).then((r) => r.total || 0),
  get: (id, opt) => devicesSvc.get({ id }, opt),
  create: (data, opt) => deviceSvc.post(data, opt),
  /** 整对象 PUT（改标签、改分组） */
  update: (data, opt) => devicesSvc.put(data, opt),
  remove: (id, opt) => deviceSvc.delete({ id }, opt),
};

const inspections = {
  /** deviceId pageNum pageSize；D22：sort=createdTime,desc 待后端确认 */
  list: (params, opt) => scanSvc.getList(withSeller({ sort: 'createdTime,desc', ...params }), opt),
  get: (id, opt) => scanSvc.get({ id }, opt),
  create: (data, opt) => scanSvc.post(data, opt),
};

const contents = {
  list: (params, opt) => contentSvc.getList(params, opt),
  all: (params, opt) => contentSvc.getAll(params, opt),
  get: (id, opt) => contentSvc.get({ id }, opt),
  create: (data, opt) => contentSvc.post(data, opt),
  update: (data, opt) => contentSvc.put(data, opt),
  remove: (id, opt) => contentSvc.delete({ id }, opt),
};

/** 设备分组 type=EQUIPMENT_GROU_MANAGE（原拼写如此，后端已存） */
const GROUP_TYPE = 'EQUIPMENT_GROU_MANAGE';
const catalogs = {
  all: (opt) => catalogSvc.getAll({ type: GROUP_TYPE }, opt),
  get: (id, opt) => catalogSvc.get({ id }, opt),
  create: (data, opt) => catalogSvc.post(data, opt),
  update: (data, opt) => catalogSvc.put(data, opt),
  remove: (id, opt) => catalogSvc.delete({ id }, opt),
};

module.exports = {
  GROUP_TYPE,
  devices,
  inspections,
  contents,
  catalogs,
  /** 自定义设备类型 */
  allTypes: () => contentSvc.getAll({ type: 'EQUIPMENT_TEMPLATE_TYPE', status: 'PUBLISHED' }),
  getShop: (id, opt) => shopSvc.get({ id }, opt),
  footprints: (params, opt) => footprintSvc.getList({ type: 'LOG', targetType: 'VINCI_CC_DEVICE', pageNum: 1, pageSize: 20, ...params }, opt),
  /** 设备小程序码：scene=id（D21：超 32 字符需后端短码） */
  qrCode: (id) => request({
    url: `${XC_API.miniapps}/${APPID}/qr-codes/unlimit`,
    method: 'POST',
    data: { page: 'subpages/equipment/equipment-info/index', scene: id, thirdAppId: APPID, check_path: false },
    silent: true,
  }).then((r) => (r && r.data && (r.data.url || r.data)) || ''),
};
