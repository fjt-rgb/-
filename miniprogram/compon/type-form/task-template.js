const icons = require('../../utils/task-icons');
const { parseJSON } = require('../_lib/util');

// 旧版 task-choose-list 按 metadata.type 精确匹配 taskTypeList。
const types = [
  { title: '门店SOP任务', type: 'BASICS_SOP' },
  { title: '内容推广任务', type: 'MARKETING_SOP' },
  { title: '企微朋友圈任务', type: 'WECHAT_MOMENTS' },
  { title: '新人拉群任务', type: 'CROWD' },
  { title: '企微私聊群发任务', type: 'PRIVATE_CHAT_MASS_SENDING' },
  { title: '企微群聊群发任务', type: 'GROUP_CHAT_MASS_SENDING' },
  { title: '抖音直播任务', type: 'TIKTOK_LIVING' },
  { title: '抖音视频任务', type: 'TIKTOK_VIDEO' },
  { title: '巡检任务', type: 'INSPECT_TASK' },
  { title: '老客拉人任务', type: 'JOIN_CHAT_CROWD' },
];
const reminders = ['立即提醒', '任务截止时', '截止前5分钟', '截止前15分钟', '截止前30分钟', '截止前1小时', '截止前2小时', '截止前1天', '截止前2天', '截止前1周'];
const repeats = ['不重复', '每天重复', '每周重复', '每月重复', '每年重复', '每周工作日重复'];
const uncategorized = { id: '6263bee42a6df638d17f030c', name: '未分类' };

function prepare(form) {
  const meta = form.metadata;
  const legacy = parseJSON(meta.formData || '{}', null);
  if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy)) throw new Error('任务模板规则格式异常');
  if (!form.id) form.body = { control_list: [] };
  const icon = icons.find((item) => item.name === (meta.icon || legacy.icon)) || icons[0];
  form.body.logo = form.body.logo || meta.iconUrl || icon.url;
  form.title = form.title || legacy.title || '';
  if (!form.id || !form.catalogs?.length) form.catalogs = [legacy.catalog || uncategorized];
  const type = meta.type || legacy.type || '';
  const taskTypes = types.slice();
  if (type && !types.some((item) => item.type === type)) taskTypes.push({ type, title: type });
  return {
    taskTypes, taskIndex: taskTypes.findIndex((item) => item.type === type),
    taskRules: legacy, reminders, repeats, icons: icons.map((item) => item.url),
  };
}

function sync(form, { taskTypes, taskIndex, taskRules }) {
  const selected = taskTypes[taskIndex];
  if (!selected) return '请选择任务子类型';
  if (taskRules.startTime && taskRules.endTime && taskRules.startTime > taskRules.endTime) return '截止日期不能早于开始日期';
  const icon = icons.find((item) => item.url === form.body.logo)?.name || form.metadata.icon || taskRules.icon;
  const type = selected.type;
  const rules = { status: form.status, ...taskRules, type, title: form.title, catalog: form.catalogs[0], icon };
  form.metadata = { ...form.metadata, type, icon, iconUrl: form.body.logo, formData: JSON.stringify(rules) };
  return '';
}

module.exports = { prepare, sync, uncategorized };
