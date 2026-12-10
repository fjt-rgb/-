/**
 * 铺位节点接口与常量（docs/design/50-tab-manage/3-offline/07-poi/poi-architecture.md）
 * 原 taro-base services/sc/poi · sc/pob · sc/catalogs；常量来自 src/config/let.ts、src/constants/typeList.ts
 * 写法：PUT /pois|/pobs/{id} 一律先取全量再合并变更
 */
const { request, createService } = require('../utils/request');
const { SC_API } = require('./api');

const pois = createService(SC_API.poi);
const pobs = createService(SC_API.pob);
const catalogs = createService(SC_API.catalog);
const contents = createService(SC_API.contents);
const footprints = createService(SC_API.footprints);

const I = 'https://feibingassets.cdn.bcebos.com/icon';

/** 选择类型页的内置分组（原 POI_OPTIONS / POB_OPTIONS） */
const POI_OPTIONS = [
  { name: '主点位', id: 'poi_main_id_12345', sys: true, children: [{ name: 'POI点位', type: 'POI_MAIN', icon: `${I}/%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg` }] },
  { name: 'DTC点位', id: 'poi_dtc_id_67890', sys: true, children: [
    { name: '小程序点位', type: 'POI_MINIPROGRAM', icon: `${I}/%E6%89%93%E5%8D%A1.svg` },
    { name: 'POS点位', type: 'POI_POS', icon: `${I}/%E4%BB%BB%E5%8A%A1.svg` },
    { name: '电商点位', type: 'POI_ECOMMERCE', icon: `${I}/%E4%BC%81%E5%BE%AE%E7%BE%A4%E8%81%8A%E7%BE%A4%E5%8F%91.svg` },
  ] },
  { name: 'O2O点位', id: 'poi_o2o_id_24680', sys: true, children: [
    { name: '美团外卖点位', type: 'POI_MEITUAN', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
    { name: '小红书点位', type: 'POI_REDBOOK', icon: `${I}/%E5%AE%9E%E6%8E%A2.svg` },
  ] },
  { name: '电商点位', id: 'poi_ecommerce_id_13579', sys: true, children: [
    { name: '京东点位', type: 'POI_JD', icon: `${I}/%E7%94%B5%E5%95%86.svg` },
    { name: '抖音点位', type: 'POI_DY', icon: `${I}/%E7%B4%A0%E6%9D%90%E6%8B%8D%E6%91%84.svg` },
    { name: '快手点位', type: 'POI_KS', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
    { name: '淘宝点位', type: 'POI_TAOBAO', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
  ] },
];
const POB_OPTIONS = [
  { name: '全部类型', id: 'pob_main_id_12345', sys: true, children: [
    { name: '商业体', type: 'POB_MAIN', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
    { name: '个体商户', type: 'POB_GTSH', icon: `${I}/%E5%AE%9E%E6%8E%A2.svg` },
  ] },
];

/** 首页「点位类型」分段（原 poiTypeList，lebel → label） */
const POI_TYPE_TABS = [
  { label: '主点位', children: [{ name: 'POI点位', type: 'POI_MAIN', icon: `${I}/%E4%BC%81%E5%BE%AE.svg` }] },
  { label: 'DTC', children: [
    { name: '小程序点位', type: 'POI_MINIPROGRAM', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
    { name: 'POS点位', type: 'POI_POS', icon: `${I}/%E5%AE%9E%E6%8E%A2.svg` },
    { name: '电商点位', type: 'POI_ECOMMERCE', icon: `${I}/%E7%94%B5%E5%95%86.svg` },
  ] },
  { label: 'O2O', children: [
    { name: '美团外卖点位', type: 'POI_MEITUAN', icon: `${I}/%E4%BA%91%E6%8E%A2.svg` },
    { name: '小红书点位', type: 'POI_REDBOOK', icon: `${I}/%E5%AE%9E%E6%8E%A2.svg` },
  ] },
  { label: '电商', children: [
    { name: '京东点位', type: 'POI_JD', icon: `${I}/%E6%B8%85%E6%B4%81.svg` },
    { name: '抖音点位', type: 'POI_DY', icon: `${I}/%E6%95%B4%E7%90%86.svg` },
    { name: '快手点位', type: 'POI_KS', icon: `${I}/%E5%BA%97%E5%8A%A1%E7%9B%98%E7%82%B9.svg` },
    { name: '淘宝点位', type: 'POI_TAOBAO', icon: `${I}/%E8%87%AA%E6%A3%80.svg` },
  ] },
];

const POI_TYPE = [{ type: '', name: '全部类型' }].concat(...POI_OPTIONS.map((g) => g.children.map((c) => ({ type: c.type, name: c.name }))));
const POB_TYPE = [{ type: '', name: '全部类型' }].concat(POB_OPTIONS[0].children.map((c) => ({ type: c.type, name: c.name })));
const POI_CHANNEL = [{ label: '朋友推荐', value: '0' }, { label: '门店广告', value: '1' }, { label: '抖音', value: '2' }, { label: '小红书', value: '3' }, { label: '未知来源', value: '4' }];
const POI_STAGE = [{ label: '新点位', value: '0' }, { label: '审核中', value: '1' }, { label: '转点位', value: '2' }];
const DEFAULT_CATALOG = { id: 'default', name: '默认分组' };

/** kind → 文案、接口、类型、标签分类、动态 targetType */
const KIND = {
  poi: { kind: 'poi', label: '点位', svc: pois, types: POI_TYPE, options: POI_OPTIONS, typeManage: 'POI_TYPE_MANAGE', catalogType: 'POI', tagCode: 'POI_TAG', trends: 'VINCI_SC_POI' },
  pob: { kind: 'pob', label: '商业体', svc: pobs, types: POB_TYPE, options: POB_OPTIONS, typeManage: 'POB_TYPE_MANAGE', catalogType: 'POB', tagCode: 'POB_TAG', trends: 'VINCI_SC_POB' },
};

function parseJSON(v, fallback) {
  if (v == null || v === '') return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return fallback; }
}

/** 地址冗余字段：address / province / city / area / gps 与 location 保持一致（原各表单提交时组装） */
function withGeo(o) {
  const loc = o.location || {};
  return {
    ...o,
    address: loc.address || '',
    province: loc.province || o.province,
    city: loc.city || o.city,
    area: loc.area || o.area,
    gps: loc.longitude && loc.latitude ? `${loc.longitude},${loc.latitude}` : (o.gps || ''),
  };
}

/** 商业体 metadata 中的 JSON 串安全展开（原 JSON.parse 遇脏数据整页报错） */
function normalizePob(o) {
  const md = o.metadata || {};
  const siteImg = parseJSON(md.siteImg, []);
  return { ...o, _siteImg: Array.isArray(siteImg) ? siteImg : (siteImg ? [siteImg] : []), _owner: parseJSON(md.owner, null) };
}

/** 点位现场图：数组或字符串 */
function firstImg(v) { return Array.isArray(v) ? (v[0] || '') : (v || ''); }

const typeCache = {};
/** 写操作版本号：列表 / 首页 onShow 比对后决定是否刷新（不在 onShow 无条件重拉） */
const stamp = { poi: 0, pob: 0 };

module.exports = {
  KIND, POI_OPTIONS, POB_OPTIONS, POI_TYPE_TABS, POI_TYPE, POB_TYPE, POI_CHANNEL, POI_STAGE, DEFAULT_CATALOG,
  parseJSON, withGeo, normalizePob, firstImg,

  list: (kind, params, opt) => KIND[kind].svc.getList(params, opt),
  listAll: (kind, params, opt) => KIND[kind].svc.getAll(params, opt),
  get: (kind, id, opt) => KIND[kind].svc.get({ id }, opt),
  create: (kind, data) => KIND[kind].svc.post(withGeo(data)).then((r) => { stamp[kind] += 1; return r; }),
  remove: (kind, id, opt) => KIND[kind].svc.delete({ id }, opt).then((r) => { stamp[kind] += 1; return r; }),
  /** 取全量 → 合并 → PUT */
  async save(kind, id, patch) {
    const { data } = await KIND[kind].svc.get({ id });
    const next = withGeo(typeof patch === 'function' ? patch(data) : { ...data, ...patch });
    await KIND[kind].svc.put({ ...next, id });
    stamp[kind] += 1;
    return next;
  },
  /** 全量 PUT（表单已持有全量对象） */
  put: (kind, data) => KIND[kind].svc.put(withGeo(data)).then((r) => { stamp[kind] += 1; return r; }),
  /** 总数（pageSize=1 的 total）；range: {createdTimeGte, createdTimeLte} */
  async total(kind, range = {}) {
    const res = await KIND[kind].svc.getList({ pageNum: 1, pageSize: 1, ...range }, { silent: true }).catch(() => ({ total: 0 }));
    return res.total || 0;
  },

  listCatalogs: (kind, opt) => catalogs.getAll({ type: KIND[kind].catalogType }, opt),

  /** 类型（内置 + *_TYPE_MANAGE 自定义），会话内缓存 */
  async types(kind) {
    if (typeCache[kind]) return typeCache[kind];
    const res = await contents.getAll({ type: KIND[kind].typeManage, status: 'PUBLISHED' }, { silent: true }).catch(() => ({ data: [] }));
    typeCache[kind] = KIND[kind].types.concat((res.data || []).map((c) => ({ type: c.id, name: c.title })));
    return typeCache[kind];
  },

  stamp,
  touch(kind) { stamp[kind] += 1; },
  footprints: (targetType, targetId = '', pageSize = 20) => footprints.getList({ type: 'LOG', pageNum: 1, pageSize, targetType, targetId }, { silent: true }),
  request,
};
