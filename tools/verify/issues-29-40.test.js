const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const noop = () => {};
const tick = () => new Promise((resolve) => setImmediate(resolve));

function mount(file, mocks = {}, wx = {}) {
  let definition;
  const register = (value) => { definition = value; };
  const load = (name) => mocks[path.basename(name)] || {};
  const source = fs.readFileSync(path.join(__dirname, '../../miniprogram', file + '.js'), 'utf8');
  new Function('Page', 'Component', 'require', 'wx', 'setTimeout', source)(register, register, load,
    { showLoading: noop, hideLoading: noop, showModal: noop, showToast: noop, stopPullDownRefresh: noop, setNavigationBarTitle: noop, ...wx }, noop);
  return { ...definition, ...definition.methods, triggerEvent: noop, setData(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
      const last = parts.pop();
      parts.reduce((obj, field) => obj[field], this.data)[last] = value;
    }
  } };
}

test('29 标签部分失败后保留输入，重试只新增失败项', async () => {
  const calls = [];
  const catalog = { id: 'group', name: 'group' };
  const tag = {
    addCatalog: async () => ({ data: catalog }), getCatalog: async () => ({ data: catalog }),
    groupTags: async () => ({ data: [{ id: 'first', name: '甲' }] }),
    addTag: async ({ name }) => { calls.push(name); if (calls.length === 2) throw Error('offline'); },
    settle: (tasks) => Promise.all(tasks.map((task) => task.then(() => ({ ok: true }), () => ({ ok: false })))),
  };
  const page = mount('pages/subpackage/tag/tag-group-edit/index', { tag, 'tag-types': { typeName: () => '' }, request: { message: noop } });
  page.setData({ name: 'group', rows: [{ name: '甲' }, { name: '乙' }] });
  await page.onSubmit();
  assert.equal(page.data.rows[1].name, '乙');
  assert.equal(page.dirty, true);
  await page.onSubmit();
  assert.deepEqual(calls, ['甲', '乙', '乙']);
  assert.equal(page.dirty, false);
});

test('30 迟到的普通标签不覆盖企微标签', async () => {
  const old = Promise.withResolvers();
  const page = mount('compon/tag-picker/index', { common: { allTags: ({ source }) => source ? { data: [{ id: 2 }] } : old.promise } });
  const pending = page.loadFlat();
  page.searchParams = { source: 'third' };
  await page.loadFlat();
  old.resolve({ data: [{ id: 1 }] });
  await pending;
  assert.equal(page.data.groups[0].child[0].id, 2);
});

test('31 视频跟随移动，删除后不写到下一条', async () => {
  for (const remove of [false, true]) {
    const upload = Promise.withResolvers();
    const editor = mount('subpages/content/components/block-editor/index', { upload: { upload: () => upload.promise } },
      { chooseMedia: async () => ({ tempFiles: [{ tempFilePath: 'mock' }] }) });
    editor.data.list = [{ type: 'VIDEO' }, { type: 'DOCUMENT' }, { type: 'VIDEO' }];
    const event = { currentTarget: { dataset: { i: 0, dir: 'down' } } };
    const pending = editor.onVideo(event);
    await tick();
    editor.onMove(event);
    if (remove) editor.onDel({ currentTarget: { dataset: { i: 1 } } });
    upload.resolve('video');
    await pending;
    assert.equal(editor.data.list[0].url, undefined);
    assert.deepEqual(editor.data.list[1].url, remove ? undefined : ['video']);
  }
});

test('32 子频道迟到结果不会覆盖上级', async () => {
  const old = Promise.withResolvers();
  const page = mount('subpages/content/channel-node', { content: { listCatalogs: async (type, { parentId }) =>
    parentId === 2 ? old.promise : { data: [{ id: 2, parentId }] } } });
  page.data.path = [{ id: 1 }, { id: 2 }];
  const pending = page.loadChildren();
  page.data.path.pop();
  await page.loadChildren();
  old.resolve({ data: [{ id: 3, parentId: 2 }] });
  await pending;
  assert.equal(page.data.children[0].id, 2);
});

test('33 审批后重新获取首页，原第21条补入', async () => {
  const rows = Array.from({ length: 21 }, (_, index) => ({ id: index + 1 }));
  const page = mount('subpages/connect/connect-apply-list/index', { util: { toast: noop }, connect: {
    setPartnerMetadata: async () => rows.shift(), listPartners: async () => ({ data: rows.slice(0, 20), total: rows.length }),
  } });
  page.reload = async () => { page.data.list = (await page.fetchPage({ pageNum: 1, pageSize: 20 })).data; };
  await page.reload();
  await page.decide(1, 'agreed');
  assert.equal(page.data.list.at(-1).id, 21);
});

test('34 同一运行时的并发计划更新串行合并，拒绝过期删除', async () => {
  let plans = [{ code: 'A' }, { code: 'B' }];
  const page = mount('subpages/connect/connect-plan/index', { utils: { parseJSON: JSON.parse }, connect: {
    getActivity: async () => ({ data: { metadata: { planV: JSON.stringify(plans) } } }),
    setActivityMetadata: async (id, key, value) => { plans = JSON.parse(value); },
  } });
  const editors = plans.map((plan) => ({ ...page, id: 'activity', data: { code: plan.code }, original: JSON.stringify(plan) }));
  await Promise.all(editors.map((editor) => editor.writePlan({ code: editor.data.code, changed: true })));
  assert.deepEqual(plans.map((item) => item.changed), [true, true]);
  await assert.rejects(editors[0].writePlan(), /已变更/);
});

test('35 权限判定前及拒绝后都不查订单、卡券和动态', async () => {
  let calls = 0;
  const read = async () => { calls++; return {}; };
  const service = { get: read, molds: { get: read }, footprints: read };
  for (const name of ['transaction', 'coupons']) {
    const page = mount(`pages/subpackage/${name}/${name}-detail/index`, {
      trade: service, coupon: service, seller: { getStaffPosition: async () => 'WAITER' },
    });
    const pending = page.onLoad({ id: 'id' });
    page.onPullDownRefresh();
    await pending;
    page.onPullDownRefresh();
    assert.equal(page.data.allowed, false);
  }
  assert.equal(calls, 0);
});

test('36 搜索能找到第22位商家', async () => {
  const page = mount('subpages/stream/stream-seller-list/index', { utils: { sellerView: (item) => item },
    stream: { getSeller: async (id) => ({ data: { id, name: String(id) } }) } });
  Object.assign(page, { actorIds: Array.from({ length: 22 }, (_, index) => index + 1), kw: '22', raws: {} });
  assert.deepEqual((await page.fetchActors(1, 20)).data.map((item) => item.id), [22]);
});

test('37 连续改阶段与标签保留两次修改', async () => {
  const writes = [];
  const page = mount('subpages/stream/stream-seller-detail/index', { util: { toast: noop }, stream: {
    updateSeller: async (body) => writes.push(body.metadata), getSeller: () => new Promise(noop),
  } });
  page.raw = { metadata: { stage: 'old' } };
  await Promise.all([page.put({ stage: 'new' }), page.put({ tags: '[]' })]);
  assert.deepEqual(writes[1], { stage: 'new', tags: '[]' });
});

test('38 旧日期请求不覆盖最新趋势', async () => {
  const old = Promise.withResolvers();
  const chart = mount('subpages/stream/components/seller-chart/index', { utils: { dateRange: () => ['day'] },
    stream: { statistics: async (from) => from === 7 ? old.promise : [{ stat_date: 'day', add_nums: 30 }] } });
  chart.range = [7, 0];
  const pending = chart.load();
  chart.range = [30, 0];
  await chart.load();
  old.resolve([]);
  await pending;
  assert.equal(chart.data.series[0].data[0], 30);
});

test('39 分组换序后丢弃旧计数', async () => {
  const old = Promise.withResolvers();
  const groups = [{ id: 1 }, { id: 2 }];
  const page = mount('subpages/stream/group-list/index', { stream: { listCatalogs: async () => ({ data: groups }) } });
  page.cfg = {};
  page.countOf = () => old.promise;
  await page.loadGroups();
  groups.reverse();
  page.countOf = async (id) => id * 10;
  await page.loadGroups();
  old.resolve(99);
  await tick();
  assert.deepEqual(page.data.groups.map((group) => group.count), [20, 10]);
});

test('40 员工全选后取消、重新勾选同步开关', () => {
  const page = mount('pages/subpackage/employee/employee-list/index');
  page.pool = { first: { nickName: 'first' }, second: { nickName: 'second' } };
  page.setData({ type: 'checked', list: Object.values(page.pool) });
  page.onAll({ detail: { value: true } });
  const event = { currentTarget: { dataset: { nick: 'first' } } };
  page.onToggle(event);
  assert.equal(page.data.allOn, false);
  page.onToggle(event);
  assert.equal(page.data.allOn, true);
});
