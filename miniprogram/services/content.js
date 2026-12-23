/**
 * 素材节点接口（管理 › 线上客户网络 › 素材）
 * 素材 sc/contents（type=FILE_TYPE_MANAGE）· 内容库 cc/spaces · 分组 / 频道 / 类型目录 sc/catalogs
 * 来源：taro-base/services/sc/contents · sc/catalogs · cc/spaces · cc/spaces_batch_delete · sc/footprints · sc/league · sc/ec · xc/cp · xc/miniapps
 */
const { request, createService } = require('../utils/request');
const { ensureLogin, getSellerIdSync } = require('../utils/login');
const { SC_API, CC_API, CC_BASE, XC_API } = require('./api');
const { DOMAIN, SUITEID } = require('../config/index');
const KEYS = require('../utils/storage-keys');
const { isQy } = require('../utils/env');

const contents = createService(SC_API.contents);
const catalogs = createService(SC_API.catalog);
const spaces = createService(CC_API.spaces);
const footprints = createService(SC_API.footprints);

const MATERIAL = 'FILE_TYPE_MANAGE';

module.exports = {
  MATERIAL,

  /* —— 素材 —— */
  /** 素材分页：pageNum pageSize catalogId titleLike tagCode metadataKey metadataValue */
  listMaterials: (params) => contents.getList({ type: MATERIAL, ...params }),
  /** 素材总数（门户：取 total，不拉全量） */
  countMaterials: () => contents.getList({ type: MATERIAL, pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0),
  /** 选品素材全量（选择商品页查重用） */
  allProductMaterials: () => contents.getAll({ type: MATERIAL, metadataKey: 'typee', metadataValue: 'SHOP_WX_TYPE' }),
  getContent: (id) => contents.get({ id }),
  createContent: (data) => contents.post(data),
  updateContent: (data) => contents.put(data),
  /** 回收素材（原 contents.delete） */
  removeContent: (id) => contents.delete({ id }),
  /** 某个分组 / 频道下的内容 */
  listByCatalog: (catalogId, pageNum = 1, pageSize = 20) => contents.getList({ catalogId, pageNum, pageSize }),
  /** 自定义类型（FILE_TYPETWO_MANAGE 素材类型 / CONTENT_TYPE_MANAGE 内容库类型） */
  listCustomTypes: (type) => contents.getAll({ type, status: 'PUBLISHED' }, { silent: true }).then((r) => r.data || []),

  /* —— 分组 / 频道 / 类型目录 —— */
  listCatalogs: (type, params = {}) => catalogs.getList({ type, pageNum: 1, pageSize: 999, ...params }),
  getCatalog: (id) => catalogs.get({ id }),
  createCatalog: (data) => catalogs.post(data),
  updateCatalog: (data) => catalogs.put(data),
  deleteCatalog: (id) => catalogs.delete({ id }),

  /* —— 内容库 —— */
  listSpaces: (params) => spaces.getList(params),
  countSpaces: () => spaces.getList({ pageNum: 1, pageSize: 1 }, { silent: true }).then((r) => r.total || 0),
  getSpace: (id) => spaces.get({ id }),
  createSpace: (data) => spaces.post(data),
  updateSpace: (data) => spaces.put(data),
  deleteSpace: (id) => spaces.delete({ id }),
  batchDeleteSpaces: (ids) => request({ url: `${CC_BASE}/spaces_batch_delete?ids=${ids.join(',')}`, method: 'DELETE' }),
  removeSpaceCatalog: (id, catalogId) => request({ url: `${CC_API.spaces}/${id}/catalogs/${catalogId}`, method: 'DELETE' }),

  /* —— 动态 —— */
  listFootprints: (targetType, pageSize = 5, targetId) => footprints.getList({ type: 'LOG', targetType, pageNum: 1, pageSize, ...(targetId ? { targetId } : {}) }, { silent: true }),

  /** 小程序码（appId 取当前小程序） */
  qrcode(path) {
    const [page, query = ''] = path.split('?');
    const appId = wx.getAccountInfoSync().miniProgram.appId;
    return request({ url: `${XC_API.miniapps}/${appId}/qr-codes/unlimit`, method: 'POST', data: { page, query, thirdAppId: appId } });
  },

  /* —— 商品（选品）—— */
  /** 推广 / 联盟选品：planType 2 推广 · 1 联盟；nextKey 分页 */
  promoteProducts: (appid, data) => request({ url: `${SC_API.league}/${appid}/promotion/get_promote_product_list`, method: 'POST', data }),
  /** 小店选品（入参与返回待联调核对，D8） */
  shopProducts: (appid, data) => request({ url: `${SC_API.ec}/${appid}/product/list`, data }),

  /**
   * 附件视频上传到企业微信临时素材（原 xc/cp materialUpload）→ {url, mediaid}
   * 请求层只封装了 JSON 请求，这里与 utils/upload.js 同样直接取登录态做 uploadFile。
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
          let body = {};
          try { body = JSON.parse(res.data || '{}'); } catch (e) { body = {}; }
          if (res.statusCode === 200 && body.data) resolve({ url: body.data.url, mediaid: body.data.wxMediaId });
          else reject({ message: body.message || '视频上传失败' });
        },
        fail: () => reject({ message: '视频上传失败' }),
      });
    });
  },
};
