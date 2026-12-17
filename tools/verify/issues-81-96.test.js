const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const codec = require('../../miniprogram/subpages/task/utils/codec');
const consts = require('../../miniprogram/subpages/task/utils/consts');
const noop = () => {};
const fail = async () => { throw Error('offline'); };
function mount(file, task = {}, mocks = {}) {
  let definition;
  const modules = { task, codec, consts, 'open-created': require('../../miniprogram/subpages/task/utils/open-created'),
    util: { toast: noop, stripHtml: String }, types: { PLAN_PICK: [], TASK_TYPES: [], planTypeName: noop },
    env: { isQy: noop }, login: { login: async () => ({}) }, seller: { getSellerInfo: async () => ({}), getStaffInfo: async () => ({}) },
    const: { GROUP_KINDS: {}, typeNameOf: noop, spaceTypeName: noop, safeParse: (value, fallback) => value ? JSON.parse(value) : fallback },
    helper: { toTagPayload: noop, PRODUCT_CLASSIFY: [] }, ...mocks };
  const register = (value) => { definition = value; };
  const code = fs.readFileSync(path.resolve(__dirname, '../../miniprogram/subpages', file + '.js'), 'utf8');
  new Function('Page', 'Component', 'require', 'wx', 'setTimeout', code)(register, register,
    (name) => modules[path.basename(name)] || {}, { showLoading: noop, hideLoading: noop, showToast: noop, setNavigationBarTitle: noop }, noop);
  return { ...definition, ...definition.methods, reload: noop, setData(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
      const last = parts.pop();
      parts.reduce((obj, field) => obj[field], this.data)[last] = value;
    }
  } };
}
const page = (name, service) => mount(`task/${name}/index`, service);
test('81 分组查询失败保留原组', async () => {
  const editor = page('plan-addAndEdit', { catalogs: { all: fail }, customTypes: fail,
    plans: { get: async () => ({ data: { catalogs: [{ id: 'original' }] } }) } });
  await editor.load(1); await editor.loadOptions();
  assert.equal(editor.data.catalogs[editor.data.catalogIdx].id, 'original');
});
test('82 两处移除均保留失败项', async () => {
  for (const name of ['plan-group', 'template-group-list']) {
    const group = page(name, { tasks: { update: fail } });
    group.setData({ type: 'TASK', list: [1, 2].map((id) => ({ id, raw: { id } })), removeMap: { 1: true, 2: true } });
    await group.onRemove(); assert.equal(group.data.removeCount, 2);
  }
});
test('83 全组读取失败不移除也不删除', async () => {
  let writes = 0;
  const group = page('plan-group', { tasks: { list: fail, update: () => writes++ }, plans: { removeGroup: () => writes++ } });
  await assert.rejects(group.deleteVerifiedGroup()); assert.equal(writes, 0);
});
test('84 旧计数不覆盖新分组', async () => {
  const old = Promise.withResolvers(); let id = 0;
  const group = page('template-group-list', { catalogs: { all: async () => ({ data: [{ id: ++id }] }) },
    tasks: { list: ({ catalogId }) => catalogId === 1 ? old.promise : Promise.resolve({ total: 2 }) } });
  group.data.type = 'TASK'; await group.loadGroups(); await group.loadGroups(); old.resolve({ total: 9 }); await old.promise;
  assert.equal(group.data.groups[0].count, 2);
});
test('85 刷新成功清除旧错误', async () => {
  const detail = page('plan-detail', { plans: { get: async () => ({ data: { id: 1 } }) }, footprints: async () => ({}) });
  detail.id = 1; detail.data.error = 'offline'; detail.loadGroups = noop;
  await detail.load(true); assert.equal(detail.data.error, '');
});
test('86 失败组单独重试', async () => {
  let offline = true;
  const detail = page('plan-detail', { customTypes: fail, tasks: { list: async ({ metadataValue }) => offline && metadataValue === 'A' ? fail() : { total: 0 } } });
  await detail.loadGroups(['A', 'B']); assert.ok(detail.data.groups[0].error); assert.equal(detail.data.groups[1].total, 0);
  offline = false; await detail.retryGroup({ currentTarget: { dataset: { index: 0 } } }); assert.equal(detail.data.groups[0].total, 0);
});
test('87 创建任务失败不重复创建动作', async () => {
  let actions = 0; let tasks = 0;
  const editor = page('action-edit', { fb: async () => ++actions, tasks: { create: async () => ++tasks === 1 ? fail() : { data: { id: 1 } } } });
  editor.validate = noop; await editor.onSubmit(); await editor.onSubmit(); assert.deepEqual([actions, tasks], [1, 2]);
});
function talent(tasks = {}) {
  const editor = page('task-form', { tasks });
  editor.requirements = {};
  Object.assign(editor.data.form, { name: 'test', endTime: Date.now() + 86400000, taskMoney: '1.01', needPeople: '3', balance: 'local', remind: 5, repeat: 2 });
  return editor;
}
test('88 提醒重复提交和回填', async () => {
  let body;
  const editor = talent({ update: async (value) => { body = value; }, get: async () => ({ data: body }) });
  editor.task = { id: 1 }; await editor.onSubmit();
  assert.equal(body.notifyTime, 60); assert.equal(body.fixRateType, 2);
  await editor.load(1); assert.equal(editor.data.form.remind, 5); assert.equal(editor.data.form.repeat, 2);
});
test('89 金额按分校验和合计', () => {
  const editor = talent(); editor.calc(); assert.equal(editor.data.total, '3.03');
  editor.data.form.taskMoney = '1.006'; assert.match(editor.validate(), /小数/);
});
test('90 旧媒体补充描述及二维码', () => {
  const media = codec.setMedia(codec.setMedia([{ layout: 'COVER' }], 'doc', 'text'), 'qr', 'image');
  assert.equal(codec.mediaDoc(media), 'text'); assert.equal(codec.mediaQr(media), 'image'); assert.equal(media.length, 3);
});
test('91 快捷和提交均拒绝倒置日期', () => {
  const editor = talent(); editor.data.form.startTime = Date.now() + 3 * 86400000;
  assert.match(editor.validate(), /开始时间/);
  const field = page('components/deadline-field'); field.data.startTime = editor.data.form.startTime;
  field.triggerEvent = () => assert.fail(); field.onToday();
});
test('92 忽略旧路径响应', async () => {
  const tree = mount('shop/classify'); const old = Promise.withResolvers(); tree.canHaveChildren = () => true;
  tree.fetchNodes = () => old.promise; const pending = tree.loadNodes(); tree.fetchNodes = async () => [{ id: 'root' }];
  await tree.loadNodes(); old.resolve([]); await pending; assert.equal(tree.data.nodes[0].id, 'root');
});
test('93 素材和内容库加载第501条', async () => {
  const list = (number) => ({ total: 501, data: Array.from({ length: number === 1 ? 500 : 1 }, (_, index) => ({ id: (number - 1) * 500 + index + 1 })) });
  for (const kind of ['material', 'space']) {
    const group = mount('content/group-manage', {}, { content: { getCatalog: async () => ({ data: { id: 1, name: 'test' } }),
      listByCatalog: async (id, number) => list(number), listSpaces: async ({ pageNum }) => list(pageNum) } });
    group.data.kind = kind; await group.loadGroup(); assert.equal(group.data.items[500].id, 501);
  }
});
function material(titles) {
  const editor = mount('content/material-form'); editor.blocks = [];
  editor.setData({ form: 'block', cover: [], shopId: 'shop', blockList: titles.map((title) => ({ title })) });
  return editor;
}
test('94 清理旧名称且保留无关字段', () => {
  const editor = material(['new']); editor.raw = { metadata: { old: '[]', extra: 1, blockList: '[{"title":"old"}]' } };
  const result = editor.buildPayload().metadata; assert.equal(result.old, undefined); assert.equal(result.extra, 1); assert.equal(result.new, '[]');
});
test('95 拒绝保留字段和重复标题', () => {
  for (const names of [['shopId'], ['title', 'title']]) assert.throws(() => material(names).buildPayload(), /冲突/);
});
test('96 开启失败只重试已有任务', async (context) => {
  global.wx = { showToast: noop };
  context.after(() => { delete global.wx; });
  let created = 0; const opened = [];
  const editor = talent({ create: async () => ({ data: { id: ++created } }), open: async (id) => { opened.push(id); if (opened.length === 1) throw Error(); } });
  await editor.onSubmit(); assert.equal(editor.data.pendingOpen, true); await editor.onSubmit();
  assert.equal(created, 1); assert.deepEqual(opened, [1, 1]);
});
