/**
 * 通用分组三页的对象配置（product-architecture.md 第一节：商品 / 卡券 / 接龙 三个 template-group-list* 合并）
 * kind：product | coupon | activity
 * 每种对象：分组类型、名词、可用职位、组内列表、改分组、卡片字段、详情路由
 */
const product = require('../../../services/product');
const coupon = require('../../../services/coupon');
const relay = require('../../../services/relay');
const { formatDate } = require('../../../utils/util');

const DEFAULT_GROUP = { id: 'default', name: '默认分组' };

/** 商品类型名：系统 3 类 + 自定义类型（GOODS_TYPE_MANAGE，原 template-group-list-product / product-select-list 的 shopTypeList） */
let productTypeNames = {};
product.SYS_TYPES.forEach((t) => { productTypeNames[t.type] = t.name; });

const KINDS = {
  product: {
    catalogType: 'PRODUCT_GROUP',
    title: '商品分组',
    noun: '商品',
    icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%95%86%E5%93%81%E5%88%86%E7%BB%84.png',
    roles: ['ADMIN'],
    list: (params, opt) => product.listPlatform(params, opt),
    /** 首页前取一次自定义类型名，卡片角标用；失败只认系统类型 */
    prepare: () => product.customTypes({ silent: true }).then((r) => {
      const map = {};
      product.SYS_TYPES.forEach((t) => { map[t.type] = t.name; });
      (r.data || []).forEach((c) => { map[c.id] = c.title; });
      productTypeNames = map;
    }).catch(() => {}),
    groupOf: (it) => (it.catalogs || [])[0] || null,
    /** 改分组：整对象 PUT */
    move: (it, cat) => product.update({ ...it, catalogs: [cat] }),
    detail: (id) => `/subpages/product/product-info/index?id=${id}`,
    card: (it) => ({
      id: it.id,
      img: product.coverOf(it),
      name: it.name,
      badge: productTypeNames[it.type] || '未知类型',
      lines: [
        it.description || '',
        `价格： ¥${product.toYuan(it.price)}`,
        `所属门店：${(it.shop && it.shop.name) || '-'}`,
      ].filter(Boolean),
      time: formatDate(it.createdTime, 'YYYY-MM-DD HH:mm'),
    }),
  },
  coupon: {
    catalogType: 'COUPONS_GROUP',
    title: '卡券分组',
    noun: '卡券',
    icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png',
    roles: ['ADMIN', 'AREA_MANAGER'],
    list: (params, opt) => coupon.molds.list(params, opt),
    groupOf: (it) => (it.catalogs || [])[0] || null,
    move: (it, cat) => coupon.molds.update({ ...it, catalogs: [cat] }),
    detail: (id) => `/pages/subpackage/coupons/coupons-detail/index?id=${id}`,
    card: (it) => {
      const d = coupon.decorate(it);
      return {
        id: it.id,
        img: coupon.DEFAULT_IMG,
        name: it.name,
        badge: d.typeName,
        lines: [d.validity ? `有效期：${d.validity}` : '', `描述：${it.description || '-'}`, `使用门店：${d.shops.join('、') || '-'}`].filter(Boolean),
        time: formatDate(it.createdTime, 'YYYY-MM-DD HH:mm'),
      };
    },
  },
  activity: {
    catalogType: 'ACTIVITYS_GROUP',
    title: '接龙分组',
    noun: '接龙',
    icon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png',
    roles: ['ADMIN', 'AREA_MANAGER'],
    list: (params, opt) => relay.list(params, opt),
    groupOf: (it) => relay.groupOf(it),
    /** 接龙分组同时写 catalogs 与 metadata.catalogs（JSON 串） */
    move: (it, cat) => relay.update({ ...it, catalogs: [cat], metadata: { ...(it.metadata || {}), catalogs: JSON.stringify([cat]) } }),
    detail: (id) => `/subpages/activitys/activitys-detail/index?id=${id}`,
    card: (it) => {
      const d = relay.decorate(it);
      return {
        id: it.id,
        img: d.cover,
        name: it.name,
        badge: d.typeName,
        lines: [`浏览人数(${d.views}) 参与人数(${d.actors})`, `接龙时间：${d.day}`],
        owner: d.owner,
        sellerId: d.sellerId,
        time: d.time,
      };
    },
  },
};

function getKind(kind) { return KINDS[kind] || KINDS.product; }

module.exports = { KINDS, getKind, DEFAULT_GROUP };
