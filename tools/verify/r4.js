/**
 * 功能对齐第四轮（任务 / 上下游，39 个台账键）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r4.js [场景 id 正则]；结果 tools/verify/out/r4.json；截图日志 .shots/r4/
 * 只读：engine 护栏拦写；选择页回传只回到表单内存；不点保存 / 提交 / 删除 / 审核；弹窗按「取消」。
 */
const E = require('./engine');
const T = require('../../miniprogram/subpages/task/utils/types.js');

const { sleep } = E;
const ev = (dataset = {}, detail = {}) => ({ currentTarget: { dataset }, target: { dataset }, detail });
/** 不等返回地调用当前页方法（openPage 类方法会挂起到选择页回传） */
const fire = (t, method, arg) => t.mp.evaluate((m, a) => {
  const p = getCurrentPages().slice(-1)[0];
  try { Promise.resolve(p[m](a === null ? undefined : a)).catch(() => {}); } catch (e) { getApp().__fireErr = String(e); }
}, method, arg === undefined ? null : arg);
async function landed(t, re, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const p = await t.cur(); if (re.test(p.path)) { await t.idle({ max: 8000 }); return p; } await sleep(400); }
  return null;
}
const back = async (t) => { await t.mp.navigateBack().catch(() => {}); await sleep(1500); };

const TYPES = T.TASK_TYPES.reduce((m, x) => { (m[x.form || 'G'] = m[x.form || 'G'] || []).push(x.type); return m; }, {});
/** 按表单类别取一个真实任务 id（列表页带 type 过滤，逐类型试） */
async function taskOf(t, form) {
  const k = `r4:task:${form}`;
  if (t.ids[k]) return t.ids[k];
  for (const type of TYPES[form]) {
    const id = await t.id({ list: `/subpages/task/task-list/index?type=${type}` }, `r4:task:${type}`);
    if (id) { t.ids[k] = id; return id; }
  }
  return null;
}
const anyTask = (t) => t.id({ list: '/subpages/task/task-list/index' });
const anyPlan = (t) => t.id({ list: '/subpages/task/plan-list/index' });
const anyStream = (t) => t.id({ list: '/subpages/stream/stream-list/index' });
const anySeller = (t) => t.id({ list: '/subpages/stream/stream-seller-list/index' });

const S = [];
const sc = (id, keys, title, fn) => S.push({ id, keys: [].concat(keys), title, fn });

/* ============================== 任务 ============================== */
sc('task-index', 'subpages/task/index', '任务首页', async (t) => {
  await t.open('/subpages/task/index/index');
  let d = await t.data();
  t.check('三页签数字 / 动态', !d.denied, JSON.stringify(d.taskStat || d.stat || {}).slice(0, 120));
  for (let i = 1; i < (d.tabs || [0, 1, 2]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
  await t.call('onTab', { detail: { index: 0 } });
  await t.act('类型分段', () => t.call('onTaskTypeTab', ev({ i: 1 })));
  await t.act('展开', () => t.call('toggleTaskExpand'));
  d = await t.data();
  await t.nav('查看全部任务', () => t.call('goTaskList'), /task-list/);
  await t.nav('查看全部动态', () => t.call('goTaskTrends'), /trends-list/);
  for (let i = 0; i < (d.manage || []).length; i += 1) await t.nav(`管理「${d.manage[i].name}」`, () => t.call('onManage', ev({ i })), /subpages|compon|pages/);
  for (const tool of (d.tools || []).slice(0, 4)) await t.nav(`工具「${tool.name}」`, () => t.call('onUrl', ev({ url: tool.url })), /subpages|compon|pages/);
  await t.nav('创建任务 → 选类型', () => t.call('onCreateTask'), /type-list/);
  await t.nav('创建计划 → 选类型', () => t.call('onCreatePlan'), /type-list/);
  t.note('非管理员无权限态', '当前账号为管理员');
  await t.pull();
  t.level('V4');
});

sc('task-list', 'subpages/task/task-list/index', '任务列表', async (t) => {
  await t.open('/subpages/task/task-list/index');
  const d = await t.data();
  t.check('列表 / 计数 / 类型角标', d.list.length > 0, `${d.list.length} 条 total=${d.total}；角标 ${d.list.filter((x) => x.typeName || x._typeName).length}`);
  if ((d.catalogs || d.catalogItems || [])[0]) await t.act('分组筛选', () => t.call('onCatalog', { detail: { value: (d.catalogs || d.catalogItems)[0].id || (d.catalogs || d.catalogItems)[0].value } }));
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '任务' } }), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data)) });
  await t.call('onSearch', { detail: { value: '' } }); await t.idle();
  await t.act('类型筛选', () => t.call('onType', { detail: { value: 1 } }));
  await t.call('onType', { detail: { value: 0 } }); await t.idle();
  await t.nav('标签筛选 → tag-picker', () => fire(t, 'onTags'), /tag-picker/);
  const l = (await t.data()).list;
  if (l[0]) {
    await t.nav('卡片 → 详情', () => t.call('onOpen', { detail: { id: l[0].id } }), /task-detail/);
    await t.nav('卡片「导出」→ 导出页', () => t.call('onExport', { detail: { id: l[0].id } }), /task-export/);
    await t.nav('编辑按类型进表单', () => t.call('onEdit', { detail: { id: l[0].id } }), /task-form|inspection|task-addAndEdit/);
  }
  await t.act('批量模式全选', async () => { await t.call('onBatch'); await t.call('onCheckAll'); }, { ok: async () => Object.keys((await t.data()).checked || {}).length > 0 });
  await t.call('onCancelBatch');
  await t.bottom();
  t.note('开启 / 关闭 / 删除 / 批量标签与回收', 'V5');
  t.level('V4');
});

sc('task-sublist', 'subpages/task/task-sublist/index', '子任务列表', async (t) => {
  const id = await anyTask(t);
  await t.open(`/subpages/task/task-sublist/index?parentId=${id}`, { allowEmpty: true });
  const d = await t.data();
  t.note('子任务', `${d.list.length} 条`);
  if (d.list[0]) await t.nav('点卡进详情', () => t.call('onOpen', { detail: { id: d.list[0].id } }), /task-detail/);
  await t.bottom(); await t.pull();
  t.level('V4');
});

sc('task-detail-talent', 'subpages/task/task-detail/index', '任务详情（达人）', async (t) => {
  const id = await taskOf(t, 'A');
  if (!id) { t.note('达人任务', '本企业无达人类任务'); const g = await anyTask(t); await t.open(`/subpages/task/task-detail/index?id=${g}`); t.level('V3'); return; }
  await t.open(`/subpages/task/task-detail/index?id=${id}`);
  const d = await t.data();
  for (let i = 1; i < (d.tabs || [0, 1, 2, 3]).length; i += 1) { await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } })); await t.v3(`页签 ${i}`); }
  const d2 = await t.data();
  t.note('报名列表', `${(d2.rows || []).length} 条；execTabs ${(d2.execTabs || []).join('/')}`);
  for (let i = 1; i < (d2.execTabs || []).length; i += 1) await t.act(`执行页签 ${i}`, () => t.call('onExecTab', { detail: { index: i } }));
  await t.act('状态筛选', () => t.call('onStatus', { detail: { value: 1 } }));
  const rows = (await t.data()).rows || [];
  if (rows[0]) { await t.act('报名 / 笔记详情抽屉', () => t.call('onDetail', ev({ i: 0, mode: 'apply' }))); await t.call('closeDetail'); }
  await t.nav('查看全部子任务', () => t.call('onAllSubs'), /task-sublist/);
  await t.nav('查看全部动态', () => t.call('onTrends'), /trends-list/);
  await t.nav('分组选择页', () => fire(t, 'onCatalog'), /group-select-list/);
  t.note('通过 / 驳回 / 审核、改标签、删除', 'V5');
  t.level('V4');
});

sc('task-detail-wx', 'subpages/task/task-detail-b/index', '任务详情（企微）', async (t) => {
  const id = await taskOf(t, 'G');
  await t.open(`/subpages/task/task-detail/index?id=${id}`);
  await t.act('执行人抽屉', () => t.call('openExec'));
  await t.call('closeExec');
  await t.nav('关联计划 → 计划选择页', () => fire(t, 'onAddPlan'), /task-select-list/);
  await t.nav('查看全部计划', () => t.call('onAllPlans'), /plan-task-list/);
  await t.act('「…」菜单（取消）', () => t.call('onMore'), { ok: async ({ ui }) => ui.some((u) => u.k === 'sheet') });
  t.note('开启 / 关闭 / 删除 / 关联移除计划', 'V5');
  t.level('V4');
});

sc('task-export', 'subpages/task/task-export/index', '导出任务', async (t) => {
  const id = await anyTask(t);
  await t.open(`/subpages/task/task-export/index?id=${id}`);
  await t.act('提交提示未开放（不写）', () => t.call('onExport'), { ok: async ({ ui, reqs }) => ui.some((u) => u.k === 'toast' || u.k === 'modal') && !reqs.some((r) => r.blocked) });
  t.note('入口：列表卡片 / 详情「…」', '见 task-list、task-detail 场景');
  t.level('V4');
});

sc('plan-staff-list', 'subpages/task/plan-staff-list/index', '计划成员', async (t) => {
  const pid = await anyPlan(t);
  await t.open(`/subpages/task/plan-staff-list/index?planId=${pid}&type=PLAN`, { allowEmpty: true });
  await t.open(`/subpages/task/plan-staff-list/index?planId=${pid}&type=PLAN&deleteStaff=true`, { label: '「−」进入勾选态', allowEmpty: true });
  const d = await t.data();
  t.check('勾选态', JSON.stringify(d).includes('true'), '');
  t.note('新增 / 移除成员', 'V5；企微选人真机核');
  t.level('V3');
});

sc('task-template-group', 'subpages/task/template-group-list/index', '任务 / 计划分组', async (t) => {
  for (const type of ['TASK', 'PLAN']) {
    await t.open(`/subpages/task/template-group-list/index?type=${type}`, { label: `${type} 一级`, allowEmpty: true });
    const d = await t.data();
    t.note(`${type} 分组`, `${(d.groups || []).length} 组`);
    if ((d.groups || [])[0]) {
      await t.nav(`${type} 进组`, () => t.call('onGroup', ev({ i: 0 })), /template-group-list/, { back: false });
      await t.idle();
      const d2 = await t.data();
      await t.bottom();
      if (d2.list[0]) await t.nav('点卡进详情', () => t.call('onOpen', { detail: { id: d2.list[0].id } }), /task-detail|plan-detail/);
      await t.nav('添加 → 选择页回显', () => fire(t, 'onAdd'), /task-select-list/, { check: async () => `预选 ${((await t.data()).selectedIds || (await t.data()).selected || []).length}` });
    }
  }
  t.note('加入 / 移除 / 编辑 / 删除分组', 'V5');
  t.level('V4');
});

sc('task-add-edit', 'subpages/task/task-addAndEdit/index', '任务表单（企微 / 项目）', async (t) => {
  const id = await taskOf(t, 'G');
  await t.open(`/subpages/task/task-addAndEdit/index?id=${id}`, { label: '编辑回显' });
  const d = await t.data();
  t.check('编辑回显', d.form && d.form.name, `名称 ${d.form && d.form.name ? '有' : '无'}`);
  await t.act('今天 / 明天', async () => { await t.call('onTime', ev({ v: 'today', k: 'today', i: 0 })); });
  await t.act('更多设置展开', () => t.call('toggleMore'));
  await t.act('分类 picker', () => t.call('onCatalog', { detail: { value: 0 } }));
  await t.act('优先级 picker', () => t.call('onPriority', { detail: { value: 0 } }));
  await t.act('风险 picker', () => t.call('onRisk', { detail: { value: 0 } }));
  await t.nav('标签选择', () => fire(t, 'onTags'), /tag-picker/);
  await t.open(`/subpages/task/task-addAndEdit/index?type=${TYPES.G[0]}`, { label: '新建空表单', shot: false });
  await t.act('空提交 → 校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('执行方式选人与人数预估', '企微真机核；新建 / 编辑保存 V5');
  t.level('V4');
});

sc('plan-add-edit', 'subpages/task/plan-addAndEdit/index', '计划表单', async (t) => {
  const id = await anyPlan(t);
  await t.open(`/subpages/task/plan-addAndEdit/index?id=${id}`, { label: '编辑回显' });
  await t.act('图标浮层', async () => { await t.call('openIcons'); await t.call('closeIcons'); });
  await t.act('页签', () => t.call('onTab', { detail: { index: 1 } }));
  await t.open('/subpages/task/plan-addAndEdit/index?from=index', { label: '新建', shot: false });
  await t.act('空提交 → 校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('保存体 departments+members / 人数预估 / from=index 去向', 'V5；选部门企微真机核');
  t.level('V4');
});

sc('task-select-list', 'subpages/task/task-select-list/index', '任务 / 计划选择页', async (t) => {
  const tid = await anyTask(t);
  for (const type of ['TASK', 'PLAN']) {
    await t.open('/subpages/task/index/index', { shot: false, label: '起点' });
    await t.navInit(`/subpages/task/task-select-list/index?type=${type}`, { selected: type === 'TASK' && tid ? [{ id: tid }] : [] }, ['selectChange', 'selectRemove']);
    await t.idle();
    await t.v3(`${type} 选择页`);
    const d = await t.data();
    t.note(`${type} 列表`, `${d.list.length} 条`);
    await t.act('搜索', async () => { await t.call('onInput', { detail: { value: '测' } }); await t.call('onConfirm', { detail: { value: '测' } }); });
    await t.act('清空', () => t.call('onClear'));
    await t.bottom();
    // G5：行首勾选，「确定」时按差异一次发 selectChange / selectRemove 后返回（不即点即写）
    const d2 = await t.data();
    const row = d2.list.find((r) => !d2.selectedMap[r.id]);
    if (row) {
      await t.act('勾选一行（不发事件）', () => t.call('onCheck', { detail: { id: row.id } }), { ok: async () => { const x = await t.data(); return !!x.selectedMap[row.id] && x.count === d2.count + 1; } });
      t.check('勾选时未回传', !Object.keys(await t.takeBack()).length, '');
      await t.call('onOk'); await sleep(1500);
      const b = await t.takeBack();
      t.check('确定一次回传 selectChange', !!(b.selectChange && b.selectChange.item && b.selectChange.item.id === row.id && b.selectChange.list.length === d2.count + 1), JSON.stringify({ keys: Object.keys(b), n: b.selectChange && b.selectChange.list.length }));
    }
  }
  t.note('确定后的写入（关联计划 / 归组）', '写操作随调用方 V5');
  t.level('V4');
});

sc('plan-list', 'subpages/task/plan-list/index', '计划列表', async (t) => {
  await t.open('/subpages/task/plan-list/index');
  const d = await t.data();
  t.note('列表', `${d.list.length} 条 total=${d.total}`);
  await t.act('分组筛选页签', () => t.call('onFilterTab', { detail: { index: 1 } }));
  await t.act('状态筛选', () => t.call('onFilter', { detail: { value: 'PUBLISHED' } }));
  await t.call('onFilter', { detail: { value: '' } }); await t.idle();
  await t.act('类型', () => t.call('onType', { detail: { value: 1 } }));
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '计划' } }));
  await t.nav('标签筛选', () => fire(t, 'onTags'), /tag-picker/);
  await t.act('批量全选', async () => { await t.call('onBatch'); await t.call('onCheckAll'); await t.call('onCancelBatch'); });
  if (d.list[0]) await t.nav('点卡 → 计划详情', () => t.call('onOpen', { detail: { id: d.list[0].id } }), /plan-detail/);
  await t.bottom();
  t.note('批量回收计数', 'V5');
  t.level('V4');
});

sc('plan-detail', 'subpages/task/plan-detail/index', '计划详情', async (t) => {
  const id = await anyPlan(t);
  await t.open(`/subpages/task/plan-detail/index?id=${id}`);
  const d = await t.data();
  for (let i = 1; i < (d.tabs || [0, 1, 2]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
  await t.nav('全部成员', () => t.call('onAllStaff'), /plan-staff-list/);
  await t.nav('动态', () => t.call('onTrends'), /trends-list/);
  await t.nav('修改分组 → group-select-list', () => fire(t, 'onCatalog'), /group-select-list/);
  await t.nav('新增动作', () => t.call('onAction'), /action-edit/);
  const g = (await t.data()).groups || [];
  if (g[0]) await t.nav('进组', () => t.call('onGroup', ev({ name: g[0].name, i: 0 })), /plan-group/);
  await t.act('「…」菜单（取消）', () => t.call('onMore'));
  t.note('添加任务组 / 加减成员 / 改分组 / 删除计划', 'V5');
  t.level('V4');
});

sc('plan-task-list', 'subpages/task/plan-task-list/index', '计划任务', async (t) => {
  const id = await anyTask(t);
  await t.open(`/subpages/task/plan-task-list/index?taskId=${id}`, { allowEmpty: true });
  const d = await t.data();
  t.note('计划数', `${(d.list || []).length}`);
  await t.pull();
  t.level('V4');
});

sc('plan-group', 'subpages/task/plan-group/index', '计划内分组', async (t) => {
  const id = await anyPlan(t);
  await t.open(`/subpages/task/plan-detail/index?id=${id}`, { shot: false, label: '取组' });
  const g = ((await t.data()).groups || [])[0];
  await t.open(`/subpages/task/plan-group/index?id=${id}&name=${encodeURIComponent(g ? g.name : '分组')}`, { allowEmpty: true });
  await t.bottom();
  await t.nav('添加 → 任务选择页', () => fire(t, 'onAdd'), /task-select-list/);
  t.note('添加 / 移除 / 删除分组', 'V5');
  t.level('V4');
});

sc('task-form', 'subpages/task/task-form/index', '达人任务表单', async (t) => {
  const id = await taskOf(t, 'A');
  await t.open(`/subpages/task/task-form/index?${id ? `id=${id}` : `type=${TYPES.A[0]}`}`, { label: id ? '编辑回显' : '新建' });
  const d = await t.data();
  for (let i = 1; i < (d.tabs || [0, 1, 2]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onTab', { detail: { index: i } }));
  await t.act('分享浮层取消不写回', async () => { await t.call('openShare'); await t.call('closeShare'); });
  await t.act('预付明细展开', () => t.call('toggleDetail'));
  await t.act('省市区列联动', () => t.call('onRegionColumn', { detail: { column: 0, value: 1 } }));
  await t.nav('报名项设置', () => fire(t, 'onFields'), /form-field-setting/);
  await t.nav('门店地址', () => fire(t, 'onShops'), /shop-address/);
  await t.open(`/subpages/task/task-form/index?type=${TYPES.A[0]}`, { label: '新建空表单', shot: false });
  await t.act('空提交 → 页签校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('新建（预付余额不足 C7）/ 编辑保存', 'V5');
  t.level(id ? 'V4' : 'V3');
});

async function fieldSetting(t, parent, label) {
  await t.open(parent, { shot: false, label: `${label}起点` });
  await fire(t, 'onFields');
  if (!(await landed(t, /form-field-setting/))) { t.check(`${label}：打开报名项设置`, false, (await t.cur()).path); return false; }
  await t.v3(label);
  await t.shot(label);
  let d = await t.data();
  t.note('池 / 已选', `池 ${(d.pool || []).length} 已选 ${(d.list || []).length}`);
  const free = (d.pool || []).findIndex((p) => !p.locked && !p.checked);
  if (free >= 0) await t.act('池选择 / 取消', async () => { await t.call('onPool', ev({ i: free })); await t.call('onPool', ev({ i: free })); });
  if ((d.list || [])[0]) {
    await t.act('必填切换', () => t.call('onRequired', ev({ i: 0 })));
    await t.act('上下移', () => t.call('onOp', ev({ i: 0, op: 'down' })));
  }
  await t.act('自定义项弹层', async () => { await t.call('onAdd'); await t.call('closeEdit'); });
  await t.call('onConfirm'); await sleep(2000);
  const p = await t.cur();
  t.check(`${label}：确定回传回到表单`, !/form-field-setting/.test(p.path), p.path);
  return true;
}
sc('field-talent', 'subpages/task/task-form/registration-form-setting/index', '达人报名信息', async (t) => {
  if (await fieldSetting(t, `/subpages/task/task-form/index?type=${TYPES.A[1]}`, '达人报名项')) t.level('V4');
});
sc('field-inspection', 'subpages/task/inspection/registration-form-setting/index', '巡检任务项', async (t) => {
  if (await fieldSetting(t, `/subpages/task/inspection/index?type=${TYPES.I[0]}`, '巡检项')) t.level('V4');
});

sc('shop-address', 'subpages/task/task-form/shop-address/index', '门店地址', async (t) => {
  await t.open(`/subpages/task/task-form/index?type=${TYPES.A[1]}`, { shot: false, label: '起点' });
  await fire(t, 'onShops');
  if (!(await landed(t, /shop-address/))) { t.check('打开门店地址', false, (await t.cur()).path); return; }
  await t.v3('门店地址');
  await t.act('新增弹层并关闭', async () => { await t.call('onAdd'); await t.call('close'); });
  await t.call('onSave'); await sleep(2000);
  t.check('保存回到表单（本地，不落库）', /task-form/.test((await t.cur()).path), (await t.cur()).path);
  t.level('V4');
});

sc('task-risk-list', 'subpages/task/task-risk-list/index', '风险级 / 优先级', async (t) => {
  for (const type of ['Task_Risk_MANAGE', 'Task_PROIO_MANAGE']) await t.open(`/subpages/task/task-risk-list/index?type=${type}`, { label: type, allowEmpty: true });
  await t.act('新增弹层关闭（不写）', async () => { await t.call('onAdd'); await t.call('close'); });
  t.note('添加 / 编辑 / 删除分级', 'V5');
  t.level('V3');
});

sc('inspection', 'subpages/task/inspection/index', '巡检任务表单', async (t) => {
  const id = await taskOf(t, 'I');
  await t.open(`/subpages/task/inspection/index?${id ? `id=${id}` : `type=${TYPES.I[0]}`}`, { label: id ? '编辑回显' : '新建' });
  const d = await t.data();
  t.note('回显', `负责人 ${d.staffCount || (d.form && d.form.staffCount) || '?'}；巡检项 ${((d.form && d.form.fields) || []).length}`);
  await t.nav('巡检项池选择', () => fire(t, 'onFields'), /form-field-setting/);
  t.note('选人四种范围与人数预估', '企微真机核；新建 / 编辑 V5');
  t.level(id ? 'V4' : 'V3');
});

sc('group-select-list', 'subpages/task/group-select-list/index', '分组单选', async (t) => {
  for (const type of ['TASK', 'PLAN']) {
    await t.open('/subpages/task/index/index', { shot: false, label: '起点' });
    await t.navInit(`/subpages/task/group-select-list/index?type=${type}&checkId=`, {}, ['groupChoose']);
    await t.idle();
    await t.v3(`${type} 分组单选`);
    const d = await t.data();
    if ((d.list || d.groups || [])[0]) {
      await t.call('onPick', ev({ i: 0, id: (d.list || d.groups)[0].id }));
      await sleep(1500);
      const b = await t.takeBack();
      t.check(`${type} 选组回传`, !!b.groupChoose, JSON.stringify(Object.keys(b)));
    }
  }
  t.note('toast「修改分组成功」', '回写为写操作 V5');
  t.level('V4');
});

sc('attachment-item', 'star-maps/pages/task/addItem/index', '任务内容附件', async (t) => {
  for (const type of ['link', 'miniprogram']) {
    await t.open('/subpages/task/index/index', { shot: false, label: '起点' });
    await t.navInit(`/subpages/task/attachment-item/index?type=${type}`, {}, ['saved']);
    await t.idle();
    await t.v3(`附件 ${type}`);
    await t.act(`${type} 空保存校验`, () => t.call('onSave'), { ok: async ({ ui }) => ui.some((u) => u.k === 'toast') });
  }
  t.note('修改回显 / 回传后缩略图', '随 attachment-editor 调用方核');
  t.level('V4');
});

sc('add-time', 'subpages/task/addTime/index', '时间设置', async (t) => {
  await t.open('/subpages/task/index/index', { shot: false, label: '起点' });
  await t.navInit('/subpages/task/addTime/index', { endTime: Date.now() + 864e5, remind: 0, repeat: 0 }, ['timeChange']);
  await t.idle();
  await t.v3('时间设置');
  await t.act('翻月', async () => { await t.call('next'); await t.call('prev'); });
  await t.act('选日', () => t.call('onDay', ev({ i: 15, d: 15 })));
  await t.act('重复弹层取消还原', async () => { await t.call('openRepeat'); await t.call('closeRepeat'); });
  await t.call('onConfirm'); await sleep(1500);
  const b = await t.takeBack();
  t.check('确定回填', !!b.timeChange, JSON.stringify(b.timeChange || {}).slice(0, 80));
  t.level('V4');
});

sc('action-edit', 'pages/subpackage/calendar/action-edit/index', '新增动作', async (t) => {
  const pid = await anyPlan(t);
  await t.open(`/subpages/task/action-edit/index?planId=${pid}&planName=${encodeURIComponent('计划')}`);
  const d = await t.data();
  t.note('人群列表', `${(d.crowds || d.crowdList || []).length} 项`);
  await t.act('重复配置联动', () => t.call('onRepeat', { detail: { value: true } }));
  await t.act('空提交 → 校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('附件增改移删 / 发布', '发布 V5');
  t.level('V4');
});

/* ============================== 上下游 ============================== */
sc('stream-index', 'subpages/stream/index', '上下游中枢', async (t) => {
  await t.open('/subpages/stream/index');
  const d = await t.data();
  for (let i = 1; i < (d.sections || [0, 1, 2]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onSection', { detail: { index: i } }));
  await t.call('onSection', { detail: { index: 0 } });
  await t.nav('上下游列表', () => t.call('toStreamList'), /stream-list/);
  await t.nav('商家列表', () => t.call('toSellerList'), /stream-seller-list/);
  for (const key of ['group', 'tag', 'sellerGroup', 'sellerTag', 'type']) await t.nav(`工具 ${key}`, () => t.call('onTool', ev({ key })), /group-list|tag-list|type-list/);
  await t.nav('创建 → 选类型', () => fire(t, 'onCreate'), /type-list/);
  t.note('类型管理保存后回中枢刷新 / 自定义日期不足 1 天提示', '保存 V5；日期提示在 date-range 组件');
  await t.pull();
  t.level('V4');
});

sc('stream-invite', 'subpages/team/team-invite-member/index', '邀请成员（D5 有意不做）', async (t) => {
  await t.open('/subpages/stream/index', { label: '中枢' });
  await t.act('共享内容频道 → 提示弹窗', () => t.call('onShare'), { ok: async ({ ui }) => ui.some((u) => u.k === 'modal') });
  t.level('V4');
});

sc('stream-list', 'subpages/stream/stream-list/index', '上下游列表', async (t) => {
  await t.open('/subpages/stream/stream-list/index', { allowEmpty: true });
  const d = await t.data();
  t.note('列表', `${d.list.length} 条 total=${d.total}`);
  if ((d.groupItems || d.groups || [])[0]) await t.act('分组筛选', () => t.call('onGroup', { detail: { value: (d.groupItems || d.groups)[0].value || (d.groupItems || d.groups)[0].id } }));
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '上' } }));
  await t.act('类型', () => t.call('onType', { detail: { value: 1 } }));
  await t.act('批量模式全选', async () => { await t.call('enterBatch'); await t.call('checkAll'); await t.call('exitBatch'); });
  if (d.list[0]) await t.nav('点卡 → 详情', () => t.call('onOpen', { detail: { id: d.list[0].id } }), /stream-detail/);
  await t.bottom();
  t.note('批量编辑标签 / 回收 / 删除', 'V5');
  t.level('V4');
});

sc('stream-detail', 'subpages/stream/stream-detail/index', '上下游详情', async (t) => {
  const id = await anyStream(t);
  if (!id) { t.note('上下游', '本企业无上下游'); return; }
  await t.open(`/subpages/stream/stream-detail/index?id=${id}`);
  const d = await t.data();
  for (let i = 1; i < (d.sections || [0, 1, 2]).length; i += 1) await t.act(`页签 ${i}`, () => t.call('onSection', { detail: { index: i } }));
  t.note('动态 / 员工数', `动态 ${(d.trends || []).length}；成员 ${(d.members || []).length}`);
  await t.answerSheet(1);
  await t.nav('选择已有商家（动作面板第 2 项）', () => fire(t, 'onAddSeller'), /stream\/picker/, { check: async () => `预选 ${(await t.data()).count}` });
  await t.nav('分组选择', () => fire(t, 'onGroup'), /stream\/picker/);
  await t.act('「…」菜单（取消）', () => t.call('onMore'));
  t.note('加 / 移商家、分组 / 标签回写、解散', 'V5');
  t.level('V4');
});

sc('stream-staff', 'subpages/team/team-staff-list/index', '团队成员（并入上下游详情）', async (t) => {
  const id = await anyStream(t);
  if (!id) { t.note('上下游', '无'); return; }
  await t.open(`/subpages/stream/stream-detail/index?id=${id}`);
  t.note('管理员增删', 'V5；企微选人真机核');
  t.level('V3');
});

sc('stream-seller-list', 'subpages/stream/stream-seller-list/index', '商家列表', async (t) => {
  await t.open('/subpages/stream/stream-seller-list/index', { allowEmpty: true });
  const d = await t.data();
  t.note('列表', `${d.list.length} 条 total=${d.total}`);
  await t.act('搜索', () => t.call('onSearch', { detail: { value: '店' } }));
  await t.answerSheet(1);
  await t.act('排序', () => t.call('onSort'));
  await t.act('批量全选', async () => { await t.call('enterBatch'); await t.call('checkAll'); await t.call('exitBatch'); });
  if (d.list[0]) await t.nav('点行 → 商户详情', () => t.call('onOpen', { detail: { id: d.list[0].id } }), /seller-detail/);
  const sid = await anyStream(t);
  if (sid) await t.open(`/subpages/stream/stream-seller-list/index?parentId=${sid}`, { label: 'parentId 入口', allowEmpty: true });
  await t.bottom();
  t.level('V4');
});

sc('stream-seller-detail', 'subpages/stream/stream-seller-detail/index', '商家详情', async (t) => {
  const id = await anySeller(t);
  if (!id) { t.note('商家', '无'); return; }
  await t.open(`/subpages/stream/stream-seller-detail/index?id=${id}`);
  for (const i of [1, 2]) await t.act(`页签 ${i}`, () => t.call('onSection', { detail: { index: i } }));
  await t.act('关联子页', () => t.call('onSub', ev({ i: 1 })));
  await t.act('二维码', () => t.call('onQr'));
  t.note('切换管理员 / 阶段 / 标签写库', 'V5');
  t.level('V4');
});

sc('space-form-stream', 'subpages/stream/stream-add/index', '上下游表单', async (t) => {
  const id = await anyStream(t);
  if (id) await t.open(`/subpages/stream/space-form/index?kind=stream&id=${id}`, { label: '编辑回显' });
  await t.open('/subpages/stream/space-form/index?kind=stream&from=index', { label: '新建' });
  await t.act('缺项提交 → 切 Tab 提示（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('新建 / 编辑保存 / 解散', 'V5');
  t.level('V4');
});

sc('space-form-union', 'subpages/union/union-add/index', '联盟表单', async (t) => {
  await t.open('/subpages/stream/space-form/index?kind=union&type=UNION_STORE&typeName=%E8%81%94%E7%9B%9F', { label: '新建联盟' });
  await t.act('页签切换', () => t.call('onTab', { detail: { index: 1 } }));
  await t.act('缺项提交 → 切 Tab 提示（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('五种联盟各新建一次', 'V5');
  t.level('V4');
});

sc('stream-picker', 'subpages/stream/template-select-list/index', '上下游 / 商家选择', async (t) => {
  for (const kind of ['stream', 'seller']) {
    await t.open('/subpages/stream/index', { shot: false, label: '起点' });
    await t.navInit(`/subpages/stream/picker/index?kind=${kind}&mode=multi`, { selected: [] }, ['picked']);
    await t.idle();
    await t.v3(`${kind} 选择`);
    const d = await t.data();
    t.note(kind, `${d.list.length} 条`);
    if (d.list[0]) await t.call('onCheck', { detail: { id: d.list[0].id } });
    await t.call('onConfirm'); await sleep(1500);
    const b = await t.takeBack();
    t.check(`${kind} 回传 added`, b.picked && Array.isArray(b.picked.added), JSON.stringify(b.picked ? { items: b.picked.items.length, added: b.picked.added.length } : {}));
  }
  t.level('V4');
});

sc('stream-group-picker', 'subpages/stream/group-select-list/index', '上下游分组单选', async (t) => {
  await t.open('/subpages/stream/index', { shot: false, label: '起点' });
  await t.navInit('/subpages/stream/picker/index?kind=streamGroup', { selected: [] }, ['picked']);
  await t.idle();
  await t.v3('分组单选');
  await t.call('onNoGroup'); await sleep(1500);
  const b = await t.takeBack();
  t.check('不选择分组回传', b.picked && b.picked.items.length === 0, '');
  t.level('V4');
});

sc('pos-add', 'subpages/stream/pos-add/index', '添加下游商家', async (t) => {
  const id = await anyStream(t);
  await t.open(`/subpages/stream/pos-add/index?parentId=${id || ''}`);
  await t.act('页签', () => t.call('onTab', { detail: { index: 1 } }));
  await t.act('分组 picker 选择', () => t.call('onGroup', { detail: { value: 0 } }), { ok: async () => (await t.data()).groupIdx === 0 });
  await t.act('空提交校验（不写）', () => t.call('onSubmit'), { ok: async ({ reqs }) => !reqs.some((r) => r.blocked) });
  t.note('add/company 写库', 'V5');
  t.level('V4');
});

async function groupList(t, kind) {
  await t.open(`/subpages/stream/group-list/index?kind=${kind}&level=1`, { allowEmpty: true });
  const d = await t.data();
  t.note(`${kind} 一级`, `${(d.groups || []).length} 组`);
  if ((d.groups || [])[0]) {
    await t.nav('进二级', () => t.call('onGroupTap', ev({ i: 0 })), /group-list/, { back: false });
    await t.idle();
    const d2 = await t.data();
    await t.v3('二级');
    await t.bottom();
    if (d2.list && d2.list[0]) await t.nav('点卡进详情', () => t.call('onOpen', { detail: { id: d2.list[0].id } }), /detail/);
    await t.nav('添加 → 选择页', () => fire(t, 'onAddItems'), /stream\/picker/);
  }
  t.note('添加 / 移除 / 改名 / 删组', 'V5');
}
sc('stream-group-list', 'subpages/stream/stream-group-list/index', '上下游分组', async (t) => { await groupList(t, 'stream'); t.level('V4'); });
sc('merchant-group-list', 'subpages/stream/template-group-list-merchant/index', '商家分组', async (t) => { await groupList(t, 'merchant'); t.level('V4'); });

E.main('r4', S);
