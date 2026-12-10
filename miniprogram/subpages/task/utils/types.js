/**
 * 类型路由表（架构第二节，唯一一张）：原 src/constants/typeList.ts taskTypeListDefault / planTypeListDefault
 * 与 taro-base/config/let.ts taskTypeAll 合一。form：A=task-form 达人表单 · I=inspection · G=task-addAndEdit 通用
 */
const I = 'https://feibingassets.cdn.bcebos.com/icon/';
const FB = 'https://fbbc.cdn.bcebos.com/';

const TASK_GROUPS = [
  {
    name: '企微', key: 'QY', children: [
      { name: '企微朋友圈', type: 'TASK_TYPE_WX_MOMENTS', form: 'G', icon: `${I}%E4%BC%81%E5%BE%AE%E6%9C%8B%E5%8F%8B%E5%9C%88.svg` },
      { name: '企微私聊群发', type: 'TASK_TYPE_WX_1V1BATCH', form: 'G', icon: `${I}%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg` },
      { name: '企微群聊群发', type: 'TASK_TYPE_WX_GROUPBATCH', form: 'G', icon: `${I}%E4%BC%81%E5%BE%AE%E7%BE%A4%E8%81%8A%E7%BE%A4%E5%8F%91.svg` },
      { name: '企微巡检', type: 'TASK_TYPE_WX_INSPECTION', form: 'I', icon: `${I}%E4%BC%81%E5%BE%AE%E7%BE%A4%E8%81%8A%E7%BE%A4%E5%8F%91.svg` },
      // 规划：企微加好友 / 新人拉群在原类型表中注释，产品重新开放时实现
    ],
  },
  {
    name: '抖音', key: 'DY', children: [
      { name: '抖音云剪', type: 'TASK_TYPE_DY_CLOUD_SCISSORS', form: 'A', icon: `${I}%E4%BA%91%E6%8E%A2.svg` },
      { name: '抖音实探', type: 'TASK_TYPE_DY_EXPLORE', form: 'A', icon: `${I}%E5%AE%9E%E6%8E%A2.svg` },
      { name: '抖音直播', type: 'TASK_TYPE_DY_DIRECT_SEEDING', form: 'A', icon: `${I}%E7%94%B5%E5%95%86.svg` },
      { name: '抖音品宣', type: 'TASK_TYPE_DY_PIN_XUAN', form: 'A', icon: `${I}%E7%B4%A0%E6%9D%90%E6%8B%8D%E6%91%84.svg` },
    ],
  },
  {
    name: '媒体', key: 'MEDIA', children: [
      { name: '小红书品宣', type: 'TASK_TYPE_XHS_PIN_XUAN', form: 'A', icon: `${I}%E4%BA%91%E6%8E%A2.svg` },
      { name: '视频号品宣', type: 'TASK_TYPE_SPH_PIN_XUAN', form: 'A', icon: `${I}%E5%AE%9E%E6%8E%A2.svg` },
      { name: '大众点评品宣', type: 'TASK_TYPE_DZDP_PIN_XUAN', form: 'A', icon: `${I}%E7%94%B5%E5%95%86.svg` },
    ],
  },
  {
    name: '项目', key: 'PD', children: [
      { name: '任务', type: 'TASK_TYPE_PDRW', form: 'G', icon: `${FB}20250704/9e62b4de103047b69d0cd448a201b446.png` },
      { name: '工单', type: 'TASK_TYPE_PDGD', form: 'G', icon: `${FB}20250704/addbc122df94485fa004408dffaf653d.png` },
      { name: '客服', type: 'TASK_TYPE_PDKF', form: 'G', icon: `${FB}20250704/358227455078453a9b4b5733bdabfd5d.png` },
    ],
  },
];

const PLAN_GROUPS = [
  { name: '招商', key: 'investment', children: [
    { name: '品牌招商计划', type: 'PLAN_VESTMENT', icon: `${I}%E6%8B%9B%E5%95%86.svg` },
  ] },
  { name: '营销', key: 'market', children: [
    { name: '企微T35计划', type: 'PLAN_T35', icon: `${I}T35.svg` },
    { name: '朋友圈运营计划', type: 'PLAN_FRIENDS_CIRCLE', icon: `${I}%E4%BC%81%E5%BE%AE%E6%9C%8B%E5%8F%8B%E5%9C%88.svg` },
    { name: '社群运营计划', type: 'PLAN_GROUPCHAT', icon: `${I}%E8%BF%90%E8%90%A5.svg` },
  ] },
  { name: '店务', key: 'store', children: [
    { name: '门店管理计划', type: 'PLAN_QSCV', icon: `${I}%E9%97%A8%E5%BA%97%E7%AE%A1%E7%90%86.svg` },
    { name: '门店营建计划', type: 'PLAN_CONSTRUCTION', icon: `${I}%E9%97%A8%E5%BA%97%E8%90%A5%E5%BB%BA.svg` },
    { name: '门店巡检计划', type: 'PLAN_INSPECT', icon: `${I}%E5%B7%A1%E6%A3%80%E8%AE%A1%E5%88%92.svg` },
  ] },
  { name: '培训', key: 'train', children: [
    { name: '直播培训计划', type: 'PLAN_LIVE_BROADCAST', icon: `${I}%E7%9B%B4%E6%92%AD%E5%9F%B9%E8%AE%AD.svg` },
    { name: 'OKR培训计划', type: 'PLAN_OKR_TRAIN', icon: `${I}OKR.svg` },
  ] },
  { name: 'OKR', key: 'OKR', children: [
    { name: 'OKR执行计划', type: 'PLAN_OKR', icon: `${I}%E6%89%A7%E8%A1%8C.svg` },
  ] },
];

const TASK_TYPES = TASK_GROUPS.flatMap((g) => g.children.map((c) => ({ ...c, group: g.name })));
const PLAN_TYPES = PLAN_GROUPS.flatMap((g) => g.children.map((c) => ({ ...c, group: g.name })));

/** 企微四类 + 项目三类：详情显示开关操作与执行人（B），其余显示报名（A） */
const B_TYPES = ['TASK_TYPE_WX_MOMENTS', 'TASK_TYPE_WX_1V1BATCH', 'TASK_TYPE_WX_GROUPBATCH', 'TASK_TYPE_WX_INSPECTION', 'TASK_TYPE_PDRW', 'TASK_TYPE_PDGD', 'TASK_TYPE_PDKF'];
const isB = (type) => B_TYPES.includes(type);
/** 通用表单显示「任务内容」附件的类型 */
const CONTENT_TYPES = B_TYPES;

let customTask = []; // [{type:id, name}]
let customPlan = [];

/** 自定义类型（contents.id 即 type）：由页面拉取后注入，会话内缓存 */
function setCustom(kind, list) {
  const mapped = (list || []).map((c) => {
    let logo = '';
    try { logo = JSON.parse(c.body || '{}').logo || ''; } catch (e) { /* 旧数据 */ }
    let controlList = [];
    try { controlList = JSON.parse(c.body || '{}').control_list || []; } catch (e) { /* 旧数据 */ }
    return { type: c.id, name: c.title, icon: logo || 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg', form: 'G', custom: true, controlList };
  });
  if (kind === 'PLAN') customPlan = mapped; else customTask = mapped;
  return mapped;
}
const getCustom = (kind) => (kind === 'PLAN' ? customPlan : customTask);

function taskType(type) {
  return TASK_TYPES.find((t) => t.type === type) || customTask.find((t) => t.type === type) || null;
}
function planType(type) {
  return PLAN_TYPES.find((t) => t.type === type) || customPlan.find((t) => t.type === type) || null;
}
const taskTypeName = (type) => (taskType(type) || {}).name || '';
const planTypeName = (type) => (planType(type) || {}).name || '';

const FORM_PAGE = { A: '/subpages/task/task-form/index', I: '/subpages/task/inspection/index', G: '/subpages/task/task-addAndEdit/index' };
/** 按类型进对应表单（列表 / 详情编辑以任务 type 为准） */
function formUrl(type, query = '') {
  const t = taskType(type);
  const base = FORM_PAGE[(t && t.form) || 'G'];
  return `${base}?type=${encodeURIComponent(type || '')}${query ? `&${query}` : ''}`;
}

/**
 * 保存后回跳：from=index（任务首页创建）转到任务列表；否则返回，上一页是类型选择页时连它一起退（原达人表单 delta 2）
 */
function backAfterSave(from, type) {
  if (from === 'index') { wx.redirectTo({ url: `/subpages/task/task-list/index?type=${encodeURIComponent(type || '')}` }); return; }
  const pages = getCurrentPages();
  const prev = pages[pages.length - 2];
  wx.navigateBack({ delta: prev && prev.route === 'compon/type-list/index' ? 2 : 1 });
}

/** 给类型选择页（compon/type-list）的预置分组；from=index 时表单保存后转到列表 */
function typeGroups(kind, from = '') {
  const groups = kind === 'PLAN' ? PLAN_GROUPS : TASK_GROUPS;
  return groups.map((g) => ({
    name: g.name, id: g.key, sys: true,
    data_list: g.children.map((c) => ({
      id: c.type, title: c.name, type: c.type, body: JSON.stringify({ logo: c.icon }),
      url: `${kind === 'PLAN' ? '/subpages/task/plan-addAndEdit/index' : FORM_PAGE[c.form]}${from ? `?from=${from}` : ''}`,
    })),
  }));
}

/** 计划选择列表（plan-addAndEdit 计划类型 picker） */
const PLAN_PICK = PLAN_TYPES.map((t) => ({ name: t.name, type: t.type }));

module.exports = {
  TASK_GROUPS, PLAN_GROUPS, TASK_TYPES, PLAN_TYPES, B_TYPES, CONTENT_TYPES, PLAN_PICK,
  isB, taskType, planType, taskTypeName, planTypeName, formUrl, backAfterSave, typeGroups, setCustom, getCustom,
};
