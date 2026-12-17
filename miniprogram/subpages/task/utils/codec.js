/**
 * taskCodec：任务 metadata JSON 串统一编解码（架构第六节「编解码」）+ 列表卡片展示字段
 * 金额：前端元，提交 ×100 存分，回显 ÷100
 */
const { formatDate } = require('../../../utils/util');
const types = require('./types');

const DEFAULT_COVER = 'https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg';
const DEFAULT_AVATAR = 'https://feibingassets.cdn.bcebos.com/icon/defaultAvatar.svg';
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function parse(s, fallback) {
  if (s == null || s === '') return fallback;
  if (typeof s !== 'string') return s;
  try { const v = JSON.parse(s); return v == null ? fallback : v; } catch (e) { return fallback; }
}

/** 默认 media：COVER 封面、DOCUMENT 描述、BIG_IMAGE 联系二维码 */
function initMedia() {
  return [
    { type: 'IMAGE', url: DEFAULT_COVER, layout: 'COVER', title: '', text: '', order: 0 },
    { type: 'DOCUMENT', url: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/fbscrm/logo-fb.svg', layout: 'INTRODUCTION', title: 'DOCUMENT', text: '', order: 0 },
    { type: 'IMAGE', url: '', layout: 'INTRODUCTION', title: 'BIG_IMAGE', text: '', order: 0 },
  ];
}
const mediaDoc = (media) => ((media || []).find((m) => m.type === 'DOCUMENT' && m.title === 'DOCUMENT') || {}).text || '';
const mediaCover = (media) => ((media || []).find((m) => m.type === 'IMAGE' && m.layout === 'COVER') || {}).url || '';
const mediaQr = (media) => ((media || []).find((m) => m.type === 'IMAGE' && m.title === 'BIG_IMAGE') || {}).url || '';
/** 写回 media（不原地改） */
function setMedia(media, kind, value) {
  const list = (media && media.length ? media : initMedia()).map((m) => ({ ...m }));
  let idx = list.findIndex((m) => (kind === 'doc' ? m.type === 'DOCUMENT' && m.title === 'DOCUMENT'
    : kind === 'cover' ? m.type === 'IMAGE' && m.layout === 'COVER' : m.type === 'IMAGE' && m.title === 'BIG_IMAGE'));
  if (idx < 0 && value) {
    const defaults = initMedia();
    idx = list.push(defaults[{ cover: 0, doc: 1, qr: 2 }[kind]]) - 1;
  }
  if (idx > -1) { if (kind === 'doc') list[idx].text = value; else list[idx].url = value; }
  return list;
}

/** 列表 / 卡片封面：metadata.cover(JSON 数组) → media COVER → 默认 */
function coverOf(item) {
  const c = parse(item && item.metadata && item.metadata.cover, null);
  const first = Array.isArray(c) ? c[0] : (typeof c === 'string' ? c : '');
  return first || ((item && item.media) || []).find((m) => m.layout === 'COVER' && m.url)?.url || DEFAULT_COVER;
}

/** 解码任务：返回扁平表单对象（attachments / requirements 等展开） */
function decode(task) {
  const md = task.metadata || {};
  const req = parse(md.requirements, {}) || {};
  const fans = req.fans_info || {};
  return {
    ...task,
    attachments: parse(md.attachments, [{ msgtype: 'text', text: { content: '' } }]),
    requirements: {
      fans: 0, offer: '0', interval: '0', grade_option: [], fans_options: [], balance: '', commission_model: '0',
      ...req,
      fans_info: {
        ...fans,
        task_money: fans.task_money != null && fans.task_money !== '' ? Number(fans.task_money) / 100 : '',
        total_amount: fans.total_amount != null && fans.total_amount !== '' ? Number(fans.total_amount) / 100 : '',
      },
    },
    registrationForm: parse(md.registration_form, []),
    shopAddress: parse(md.shop_address, []),
    ipAddress: parse(md.ip_address, {}),
    controlList: parse(md.control_list, []),
    groupTagList: parse(md.groupTagList, []),
    sellerDefinedTagList: parse(md.sellerDefinedTagList, []),
    cover: parse(md.cover, []),
  };
}

/** 提交只带业务字段白名单（去掉 copy_*、endDate 等临时字段） */
const TASK_FIELDS = ['id', 'name', 'type', 'status', 'startTime', 'endTime', 'owner', 'seller', 'catalogs', 'tags', 'plans', 'priority', 'media',
  'execStaffs', 'departments', 'shops', 'targetType', 'notifyTime', 'fixRateType', 'staffPosition', 'scoreRule', 'metadata', 'sellerId'];
function pick(obj, fields = TASK_FIELDS) {
  const out = {};
  fields.forEach((k) => { if (obj[k] !== undefined) out[k] = obj[k]; });
  return out;
}

/** 金额：元 → 分（数值） */
const toCent = (v) => Math.round(Number(v || 0) * 100);
const yuan = (cent) => (Number(cent || 0) / 100).toFixed(2);

/** 截止时间展示：mm月dd日 HH:MM:SS 周X（修正星期） */
function endText(ts) {
  if (!ts) return '-';
  const d = new Date(Number(ts));
  return `${formatDate(d, 'MM月DD日 HH:mm:ss')} ${WEEK[d.getDay()]}`;
}

/** 阶段（D9：只区分开启 / 关闭，阶段按时间计算） */
function stageOf(item) {
  if (!types.isB(item.type)) return { text: '报名', color: '' };
  const now = Date.now();
  if (item.startTime && now < item.startTime) return { text: '未发布', color: '' };
  if (item.endTime && now > item.endTime) return { text: '已结束', color: '' };
  return { text: '进行中', color: '#13c2c2' };
}

const SUB_STATUS = {
  SIGN: { text: '已报名', color: '#13c2c2' },
  PROGRESS: { text: '进行中', color: '#ff7007' },
  FINISH: { text: '已完成', color: 'green' },
  FAIL: { text: '未通过', color: 'red' },
};

/** 任务卡片展示字段 */
function decorateTask(item) {
  const md = item.metadata || {};
  const stage = stageOf(item);
  const sub = SUB_STATUS[item.subStatus];
  return {
    id: item.id,
    raw: item,
    name: item.name,
    type: item.type,
    cover: coverOf(item),
    typeName: types.taskTypeName(item.type),
    startText: item.startTime ? formatDate(item.startTime, 'YYYY.MM.DD HH:mm') : '-',
    endText: item.endTime ? formatDate(item.endTime, 'YYYY.MM.DD HH:mm') : '-',
    createdText: item.createdTime ? formatDate(item.createdTime, 'YYYY-MM-DD HH:mm:ss') : '',
    statusText: item.status === 'OPEN' ? '开启' : '关闭',
    open: item.status === 'OPEN',
    done: md.DONE || 0,
    total: md.TASKS || 0,
    stageText: stage.text,
    stageColor: stage.color,
    // 子任务 / 选择 / 分组卡右上状态：B 类按完成，A 类按子状态（无子状态不显示）
    doneText: types.isB(item.type) ? (item.status === 'OPEN' ? '未完成' : '已完成') : (sub ? sub.text : ''),
    doneColor: types.isB(item.type) ? (item.status === 'OPEN' ? 'red' : 'green') : (sub ? sub.color : ''),
    tags: (item.tags || []).map((t) => t.name),
    ownerId: (item.owner && item.owner.nickName) || '',
    execId: (item.execStaffs && item.execStaffs[0] && (item.execStaffs[0].nickName || item.execStaffs[0].id)) || '',
    corpId: (item.seller && item.seller.id) || item.sellerId || '',
    childCount: (item.childTasks || []).length,
  };
}

/** 计划卡片展示字段 */
function decoratePlan(item) {
  return {
    id: item.id,
    raw: item,
    name: item.name,
    cover: (item.metadata && item.metadata.cover) || DEFAULT_COVER,
    typeName: types.planTypeName(item.type),
    description: item.description || '',
    timeText: item.modifiedTime ? formatDate(item.modifiedTime, 'YYYY.MM.DD HH:mm') : '',
    tags: (item.tags || []).map((t) => t.name),
    ownerId: (item.owner && (item.owner.login || item.owner.nickName)) || '',
    corpId: item.sellerId || (item.seller && item.seller.id) || '',
  };
}

module.exports = {
  DEFAULT_COVER, DEFAULT_AVATAR, WEEK, SUB_STATUS,
  parse, initMedia, mediaDoc, mediaCover, mediaQr, setMedia, coverOf, decode, pick, toCent, yuan, endText,
  decorateTask, decoratePlan,
};
