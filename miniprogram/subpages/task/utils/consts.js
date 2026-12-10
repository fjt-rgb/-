/** 任务节点常量（原 taro-base/constants/index.ts、config/let.ts 中任务相关项） */
const REMIND = ['立即提醒', '任务截止时', '截止前5分钟', '截止前15分钟', '截止前30分钟', '截止前1小时', '截止前2小时', '截止前1天', '截止前2天', '截止前1周'];
const REMIND_MIN = [0, 1, 5, 15, 30, 60, 120, 1440, 2880, 10080];
const REPEAT = ['不重复', '每天重复', '每周重复', '每月重复', '每年重复', '每周工作日重复'];
/** C6：优先级 / 风险等级取自定义分级，接口无数据时用以下固定项 */
const PRIORITY = [{ id: 'Low', name: '滞后' }, { id: 'Middle', name: '中等' }, { id: 'High', name: '优先' }];
const RISK = [{ id: 'Low', name: '无风险' }, { id: 'Middle', name: '低风险' }, { id: 'High', name: '高风险' }];
const SHARE_OPTIONS = [
  { value: '0', label: '所有人', desc: '分享人数越多，招募速度越快' },
  { value: '1', label: '仅允许创建者/管理员分享', desc: '' },
];
const NEED_OPTIONS = [{ value: '0', label: '需要' }, { value: '1', label: '不需要' }];
const STREAMING_OPTIONS = [{ value: '0', label: '直播' }, { value: '1', label: '代播' }];
const FORM_TYPES = [{ value: 'text', label: '文本' }, { value: 'image', label: '图片' }, { value: 'radio', label: '单选' }, { value: 'checkbox', label: '多选' }];
/** 结算方式（原 task-form 设置页） */
const SETTLEMENTS = [
  { id: 'qaDuvqrzz8e7Av4SAbjnp95jgs4p7qVi', name: '线上预付结算', desc: '招募员加速招募', leader: '高效·省心·保障', prepaid: true,
    banner: 'https://bosbwcj.feibing.tech/20240514/4a035525c2464afa9e04a182bd8a556d.png',
    note: '预付商单款项，任务执行后平台自动分账结算，未使用金额可退款(可开发票)' },
  { id: 'IOoERpB6PamLqoUnKMebnPGFXMTwnuwn', name: '线上后付结算', desc: '平台协助招募', leader: '快捷·安全',
    banner: 'https://bosbwcj.feibing.tech/20240514/4d2e3d2c759a4ad8af72b9c396833392.png',
    note: '任务执行后，发单者通过平台批量为达人结算（可开发票）' },
  { id: 'FD6whUNU97bvKlqwIDYLzmdJvL07TZVo', name: '线下自行结算', desc: '自行分享招募', leader: '',
    banner: 'https://bosbwcj.feibing.tech/20240514/e6f6640452ab4b66a631540e755aff72.png',
    note: '使用平台发布商单任务结束后，发单者自行用微信/支付宝逐一为达人结算' },
];
const CALENDAR_ICON = 'https://web-scrm-test.feibing.tech/xcx-static/images/calendar.png';
const DEFAULT_PLAN_ICON = 'https://feibingassets.cdn.bcebos.com/images/connect/%E9%A3%9E%E6%9C%BA.svg';
const GROUP_ICON = 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%BE%E5%A4%87%E5%B7%A1%E6%A3%80%E6%A8%A1%E7%89%88.png';
const CHECK_ICON = 'https://fbbc.cdn.bcebos.com/20250613/968fc90cadb3409db07eca9b8a245160.png';

/** 随机 id（自定义报名项） */
function randomId(n = 30) {
  const s = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < n; i += 1) out += s[Math.floor(Math.random() * s.length)];
  return out;
}

/** 今天 / 明天 23:59:59 */
function dayEnd(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(23, 59, 59, 0);
  return d.getTime();
}
const todayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

module.exports = {
  REMIND, REMIND_MIN, REPEAT, PRIORITY, RISK, SHARE_OPTIONS, NEED_OPTIONS, STREAMING_OPTIONS, FORM_TYPES, SETTLEMENTS,
  CALENDAR_ICON, DEFAULT_PLAN_ICON, GROUP_ICON, CHECK_ICON, randomId, dayEnd, todayStart,
};
