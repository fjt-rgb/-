const { formatDate } = require('../../../../utils/util');

function parse(value, fallback) {
  if (value == null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch (error) { return fallback; }
}

const array = (value) => Array.isArray(value) ? value : [];
const enabled = (value) => value === true || value === 'true';

function decode(value) {
  try { return decodeURIComponent(value); } catch (error) { return value; }
}

function queryFromScene(config) {
  const query = {};
  const value = config && (config.value || config.key);
  if (typeof value !== 'string') return query;
  for (const pair of value.slice(value.indexOf('?') + 1).split('&')) {
    const separator = pair.indexOf('=');
    if (separator < 0) continue;
    const key = decode(pair.slice(0, separator));
    if (['id', 'uid', 'shopId'].includes(key)) query[key] = decode(pair.slice(separator + 1));
  }
  return query;
}

function couponView(coupon, index) {
  const fen = (value) => (Number(value) / 100).toFixed(2);
  let validity = '';
  if (coupon.expireType === 'PERMANENT') validity = '永久有效';
  if (coupon.expireType === 'FIX_DAYS') {
    validity = `领取${coupon.fixedBeginTerm ? `${coupon.fixedBeginTerm}天后` : '立即'}生效，有效期${coupon.fixedTerm}天`;
  }
  if (coupon.expireType === 'FIX_TIME_RANGE') {
    validity = `${formatDate(Number(coupon.startTime))}至${formatDate(Number(coupon.endTime))}有效`;
  }
  const discount = coupon.type === 'DISCOUNT';
  const cash = coupon.type === 'CASH';
  return {
    key: index, name: coupon.name || '', type: coupon.type, validity, count: coupon.count || 1,
    image: coupon.metadata && coupon.metadata.image || '',
    value: cash ? fen(coupon.reduceFee || 0) : discount ? ((100 - Number(coupon.discount)) / 10).toFixed(1) : '',
    unit: cash ? '元' : discount ? '折' : '',
    threshold: coupon.leastFee ? `满${fen(coupon.leastFee)}元` : '无门槛',
  };
}

function mediaBlocks(media) {
  const detail = media.filter((item) => item.layout === 'DETAIL');
  return (detail.length ? detail : media.filter((item) => item.layout === 'INTRODUCTION')).map((item, index) => {
    const urls = Array.isArray(item.url) ? item.url : String(item.url || '').split(',').filter(Boolean);
    if (item.type === 'DOCUMENT') return { key: index, kind: 'text', text: String(item.text || '').split('-DOCUMENT')[0] };
    if (item.type === 'VIDEO') return { key: index, kind: 'video', url: urls[0] || '' };
    if (item.type === 'IMAGE') {
      const big = item.title === 'BIG_IMAGE' || (item.title !== 'MIN_IMAGE' && /BIG/.test(String(item.text || '').split('-')[1] || ''));
      return { key: index, kind: big ? 'big' : 'grid', url: urls[0] || '', urls };
    }
    if (item.title === 'ADDRESS') {
      const address = parse(item.text, {}) || {};
      return { key: index, kind: 'address', text: address.name || address.address || '' };
    }
    return null;
  }).filter(Boolean);
}

function activityView(activity) {
  const metadata = activity.metadata || {};
  const item = array(activity.items)[0];
  const form = parse(item && item.metadata && item.metadata.itemInfo, {}) || {};
  const media = array(activity.media).filter(Boolean);
  const cover = media.find((entry) => entry.layout === 'COVER');
  const color = metadata.primaryColor || metadata.backgroundColor || '';
  const coupons = array(parse(metadata.question_reward_rule, [])).filter(Boolean)
    .flatMap((rule) => array(rule.couponList)).filter(Boolean);
  return {
    questions: array(form.addForm).filter(Boolean),
    cover: cover && cover.url || '',
    head: metadata.headImage || 'https://fdev.cdn.bcebos.com/20220825/10d9e176764642ab9318cbc5c10f14af.png',
    color: /^(?:#[\da-f]{3,8}|rgba?\([\d.,% ]+\))$/i.test(color) ? color : '#13c2c2',
    blocks: mediaBlocks(media), prizes: coupons.map(couponView),
  };
}

function questionView(question, answer) {
  if (!question) return null;
  const selected = question.type === 'checkbox' ? array(answer).map(String) : [String(answer)];
  return {
    type: question.type, name: question.name,
    value: typeof answer === 'string' || typeof answer === 'number' ? String(answer) : '',
    options: array(question.items).map((label, index) => ({ index, label, selected: selected.includes(String(index)) })),
  };
}

function activityStatus(activity, now = Date.now()) {
  if (activity.endTime && now >= Number(activity.endTime)) return 'ended';
  if (activity.startTime && now < Number(activity.startTime)) return 'pending';
  return 'active';
}

module.exports = { parse, array, enabled, decode, queryFromScene, couponView, activityView, questionView, activityStatus };
