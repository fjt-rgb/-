/**
 * 互联活动分包工具：状态枚举、小程序码 scene 解析、身份判定、media ↔ 图文介绍转换
 * 来源：connect-detail/index.tsx、taro-base/utils/index.ts（getMediaDataFormatByLayout / getDescribeEnclosure / setDescribeEnclosure / getDescribeDataFormat）
 */
const svc = require('../../services/connect');

const STATUS_TEXT = { REVIEW: '审核中', PUBLISHED: '进行中', CREATED: '未公开', FINISHED: '已结束' };
const STATUS_OPTIONS = [
  { name: '不公开', value: 'CREATED' },
  { name: '公开', value: 'PUBLISHED' },
  { name: '结束', value: 'FINISHED' },
];
const REPORT_STATUS = { none: '未报备', apply: '提交申请', processing: '受理中', done: '报备成功', fail: '报备驳回' };
const PLACEHOLDER_LOGO = 'https://feibingassets.oss-cn-beijing.aliyuncs.com/fbscrm/logo-fb.svg';

function parseJSON(v, fallback) {
  if (v == null || v === '') return fallback;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return fallback === undefined ? v : fallback; }
}

/** metadata 各值尝试 JSON 解析（原 getMetaDataFormat） */
function parseMetadata(md) {
  const out = {};
  Object.keys(md || {}).forEach((k) => { out[k] = parseJSON(md[k], md[k]); });
  return out;
}

function splitRoles(s) {
  return String(s || '').split(',').map((r) => r.trim()).filter(Boolean);
}

/** media 按 layout 分组 */
function byLayout(media) {
  const res = {};
  (media || []).forEach((m) => { (res[m.layout] = res[m.layout] || []).push(m); });
  return res;
}

/**
 * 小程序码 scene → {id, role, sid, uid}（统一 parseScene，失败抛「二维码已失效」）
 * 参数串形如 id=xx&role=yy&sid=zz&uid=ww
 */
async function parseScene(scene) {
  let key = '';
  try {
    const res = await svc.getSceneConfig(decodeURIComponent(scene));
    key = (res && res.data && res.data.key) || '';
  } catch (e) { key = ''; }
  const out = {};
  key.replace(/^[^?]*\?/, '').split('&').forEach((pair) => {
    const i = pair.indexOf('=');
    if (i > 0) out[pair.slice(0, i)] = decodeURIComponent(pair.slice(i + 1));
  });
  if (!out.id) throw new Error('二维码已失效');
  return out;
}

/**
 * 身份判定（connect-architecture 第三节）
 * 返回 { role: owner|partner|customer|intender, stage: joined|applying|nojoin, myRole }
 */
async function detectIdentity(activity, mySellerId) {
  if (!activity || !mySellerId) return { role: 'intender', stage: 'nojoin' };
  if (activity.sellerId === mySellerId) return { role: 'owner', stage: 'joined' };
  let rows = [];
  try {
    const res = await svc.listPartnersOf(activity.sellerId, { pageNum: 1, pageSize: 999, activityId: activity.id }, { silent: true });
    rows = res.data || [];
  } catch (e) { rows = []; }
  const mine = rows.find((r) => r.seller && r.seller.id === mySellerId);
  if (!mine) return { role: 'intender', stage: 'nojoin' };
  const md = mine.metadata || {};
  const amd = activity.metadata || {};
  const state = md.state;
  let role = 'intender';
  if (state === 'agreed') {
    if (splitRoles(amd.partnerRole).includes(md.role)) role = 'partner';
    else if (splitRoles(amd.customerRole).includes(md.role)) role = 'customer';
  }
  const stage = state === 'agreed' ? 'joined' : state === 'reject' ? 'nojoin' : 'applying';
  return { role, stage, myRole: md.role };
}

/* ---------- 图文介绍 ---------- */

/** 展示用：原始 media → [{kind, text, urls, name}]（原 getDescribeDataFormat + exhibition） */
function toDisplayBlocks(media) {
  return (media || []).map((m) => {
    const title = m.title || '';
    if (m.type === 'DOCUMENT') {
      let text = parseJSON(m.text, m.text);
      if (typeof text !== 'string') text = '';
      return { kind: 'text', text: text.split('-DOCUMENT')[0] };
    }
    if (m.type === 'IMAGE') {
      const big = title === 'BIG_IMAGE' || (title !== 'MIN_IMAGE' && /BIG/.test(String(m.text || '').split('-')[1] || ''));
      return { kind: big ? 'big' : 'grid', urls: String(m.url || '').split(',').filter(Boolean) };
    }
    if (m.type === 'VIDEO') return { kind: 'video', urls: [m.url] };
    if (m.type === 'OTHER' && title === 'ADDRESS') {
      const t = parseJSON(m.text, {}) || {};
      return { kind: 'address', name: t.name || t.address || '', loc: t };
    }
    return null;
  }).filter(Boolean);
}

/** 编辑用：原始 media → 编辑块（原 getDescribeEnclosure） */
function toEditBlocks(media) {
  return (media || []).map((m) => {
    if (m.type === 'DOCUMENT') {
      const t = parseJSON(m.text, m.text);
      return { type: 'DOCUMENT', text: typeof t === 'string' ? t : '', url: [] };
    }
    if (m.type === 'IMAGE') {
      return { type: m.title === 'MIN_IMAGE' ? 'MIN_IMAGE' : 'BIG_IMG', text: '', url: String(m.url || '').split(',').filter(Boolean) };
    }
    if (m.type === 'VIDEO') return { type: 'VIDEO', text: '', url: m.url ? [m.url] : [] };
    if (m.type === 'OTHER' && m.title === 'ADDRESS') {
      const t = parseJSON(m.text, {}) || {};
      return { type: 'ADDRESS', title: t.name, text: t, url: [] };
    }
    return null;
  }).filter(Boolean);
}

/** 保存用：编辑块 → media（原 setDescribeEnclosure；小图多张以逗号拼接，修复原只存第一张） */
function toMedia(blocks) {
  return (blocks || []).map((b) => {
    const base = { layout: 'INTRODUCTION' };
    if (b.type === 'DOCUMENT') return { ...base, text: JSON.stringify(b.text || ''), title: 'DOCUMENT', type: 'DOCUMENT', url: PLACEHOLDER_LOGO };
    if (b.type === 'BIG_IMG') return (b.url && b.url[0]) ? { ...base, text: "''", title: 'BIG_IMAGE', type: 'IMAGE', url: b.url[0] } : null;
    if (b.type === 'MIN_IMAGE') return (b.url && b.url.length) ? { ...base, text: "''", title: 'MIN_IMAGE', type: 'IMAGE', url: b.url.join(',') } : null;
    if (b.type === 'VIDEO') return (b.url && b.url[0]) ? { ...base, text: "''", title: 'VIDEO', type: 'VIDEO', url: b.url[0] } : null;
    if (b.type === 'ADDRESS') return { ...base, text: JSON.stringify(b.text || {}), title: 'ADDRESS', type: 'OTHER', url: PLACEHOLDER_LOGO };
    return null;
  }).filter(Boolean);
}

/** 简易唯一 code（原 generateTempId） */
function tempId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = {
  STATUS_TEXT, STATUS_OPTIONS, REPORT_STATUS, parseJSON, parseMetadata, splitRoles, byLayout,
  parseScene, detectIdentity, toDisplayBlocks, toEditBlocks, toMedia, tempId,
};
