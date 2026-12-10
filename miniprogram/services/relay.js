/**
 * 接龙节点接口（docs/design/50-tab-manage/4-online/16-relay/relay-architecture.md 第二节）
 * D3：统一用 mc/v1/activities（带 tagCode、catalogId 筛选与 /info）；原 sc/v2 版列表并入
 * metadata.tagList / metadata.catalogs 为 JSON 串，读写统一 parse / stringify
 */
const { request, createService } = require('../utils/request');
const { MC_API, SC_API } = require('./api');
const { getSellerIdSync } = require('../utils/login');

const actSvc = createService(MC_API.activity);
const shopSvc = createService(SC_API.shop);
const footprintSvc = createService(SC_API.footprints);

const ICON = 'https://feibingassets.cdn.bcebos.com/icon/%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg';
/** 14 类接龙（去重、全站一套叫法） */
const TYPES = [
  { name: '抽奖接龙', type: 'SELLER_LUCKY_DRAW' }, { name: '领券接龙', type: 'NEWCOMER_GIFT' },
  { name: '阅读接龙', type: 'PLATFORM_READ' }, { name: '填表接龙', type: 'PLATFORM_FORM' },
  { name: '秒杀接龙', type: 'PLATFORM_SECKILL' }, { name: '交友接龙', type: 'SOCIAL_FORM' },
  { name: '购券接龙', type: 'PAID_FOR_COUPON' }, { name: '转盘接龙', type: 'BLIND_BOX_COUPON' },
  { name: '集五福', type: 'WU_FU' }, { name: '邀请有礼', type: 'SHARED_GIFT' },
  { name: '群打卡', type: 'TASK_CHECKIN' }, { name: '团购', type: 'GROUP_BUYING' },
  { name: '吃货节', type: 'PLATFORM_COUPON' }, { name: '答题奖励', type: 'QUESTION_REWARD' },
].map((t) => ({ ...t, icon: ICON }));
const ALL_TYPES = TYPES.map((t) => t.type).join(',');
const typeName = (t) => { const f = TYPES.find((x) => x.type === t); return f ? f.name : ''; };
const DEFAULT_COVER = 'https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg';
const DEFAULT_GROUP = { id: 'default', name: '默认分组' };

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
function fmt(t, withTime) {
  if (!t) return '';
  const d = new Date(typeof t === 'string' ? t.replace(/-/g, '/') : t);
  if (Number.isNaN(d.getTime())) return '';
  const s = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  return withTime ? `${s} ${pad(d.getHours())}:${pad(d.getMinutes())}` : s;
}
function parseJSON(v, def) {
  if (v == null || v === '') return def;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return def; }
}
/** 标签统一读 metadata.tagList */
const tagsOf = (a) => (parseJSON(a && a.metadata && a.metadata.tagList, []) || []);
/** 分组：优先 catalogs，其次 metadata.catalogs */
const groupOf = (a) => {
  const c = (a && a.catalogs && a.catalogs[0]) || (parseJSON(a && a.metadata && a.metadata.catalogs, []) || [])[0];
  return c || null;
};

/** 接龙 → 卡片展示字段 */
function decorate(a) {
  const cover = ((a.media || []).find((i) => i.layout === 'COVER' && i.url) || {}).url || DEFAULT_COVER;
  return {
    id: a.id,
    raw: a,
    name: a.name,
    cover,
    typeName: typeName(a.type) || a.typeName || '',
    published: a.status === 'PUBLISHED',
    tags: tagsOf(a),
    views: Number(a.metadata && a.metadata.view_num) || 0,
    actors: (a.actors || []).length,
    day: fmt(a.createdTime),
    time: fmt(a.createdTime, true),
    owner: (a.owner && a.owner.nickName) || '',
    sellerId: a.sellerId || '',
  };
}

module.exports = {
  TYPES, ALL_TYPES, typeName, DEFAULT_COVER, DEFAULT_GROUP, fmt, parseJSON, tagsOf, groupOf, decorate,

  /** type(逗号串) pageNum pageSize nameLike shopId tagCode catalogId status */
  list: (params, opt) => actSvc.getList({ sellerId: getSellerIdSync(), type: ALL_TYPES, ...params }, opt),
  count: (params = {}, opt) => actSvc.getList({ sellerId: getSellerIdSync(), type: ALL_TYPES, ...params, pageNum: 1, pageSize: 1 }, opt).then((r) => r.total || 0),
  info: (id, opt) => request({ url: `${MC_API.activity}/${id}/info`, ...opt }),
  /** 整对象 PUT：改分组（catalogs + metadata.catalogs）/ 改标签（metadata.tagList） */
  update: (data, opt) => actSvc.put(data, opt),
  remove: (id, opt) => actSvc.delete({ id }, opt),
  getShop: (id, opt) => shopSvc.get({ id }, opt),
  /** 动态：VINCI_SC_ACTIVITY */
  footprints: (targetId = '', opt) => footprintSvc.getList({ type: 'LOG', pageNum: 1, pageSize: 50, targetType: 'VINCI_SC_ACTIVITY', targetId }, opt),
};
