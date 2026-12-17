const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const noop = () => {};
const tick = () => new Promise((resolve) => setImmediate(resolve));
const first = { currentTarget: { dataset: { i: 0 } } };
function mount(file, mocks = {}, wx = {}) {
  let definition;
  const register = (value) => { definition = value; };
  const modules = { env: { isQy: () => false }, util: { toast: noop, formatDate: String }, nav: { go: noop }, ...mocks };
  const code = fs.readFileSync(path.resolve(__dirname, '../../miniprogram', file + '.js'), 'utf8');
  new Function('Page', 'Component', 'require', 'wx', 'setTimeout', code)(register, register,
    (name) => modules[path.basename(name)] || {}, { showToast: noop, setNavigationBarTitle: noop, ...wx }, noop);
  return { data: {}, ...definition, ...definition.methods, setData(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
      const last = parts.pop();
      parts.reduce((obj, field) => obj[field], this.data)[last] = value;
    }
  } };
}

test('15 执行页签独立加载，忽略迟到的报名结果', async () => {
  const slow = Promise.withResolvers();
  const page = mount('subpages/task/task-detail/index', { task: { tasks: { subTasks: async (id, params) =>
    params.metadataValue === 'APPLICATION' ? slow.promise : { data: [] } } } });
  page.setData({ execTabs: ['报名', '执行'], execIdx: 0, statusIdx: 0, isB: false });
  const old = page.resetRows();
  page.onExecTab({ detail: { index: 1 } });
  await tick();
  assert.equal(page.data.rowsFinished, true);
  slow.resolve({ data: [{ id: 'old' }] });
  await old;
  assert.equal(page.data.rowsError, false);
  assert.equal(page.rowsPage, 2);
  assert.deepEqual(page.data.rows, []);
});

test('16 商品下架按 ID 更新', async () => {
  const page = mount('subpages/product/product-list-new/index', { product: { SHOP_TYPES: [], STATUS: {}, setStatus: async () => {} } });
  page.data.list = [{ id: 1, status: 'ON' }];
  const update = page.onToggleStatus(first);
  page.data.list = [{ id: 2, status: 'ON' }, { id: 1, status: 'ON' }];
  await update;
  assert.deepEqual(page.data.list.map((row) => row.status), ['ON', 'OFF']);
});

test('17 城市晚返回不覆盖战区', async () => {
  const city = Promise.withResolvers();
  const page = mount('subpages/shop/picker', { shop: { count: async ({ type }) => type ? { data: [{ id: 2 }] } : city.promise } });
  const old = page.loadNodes();
  page.data.drillType = 1;
  await page.loadNodes();
  city.resolve({ data: [{ id: 1 }] });
  await old;
  assert.equal(page.data.nodes[0].id, 2);
});

test('18 返回后写入完成再刷新', async () => {
  let events;
  const write = Promise.withResolvers();
  const page = mount('subpages/task/plan-group/index', { task: { tasks: { setPlanGroup: () => write.promise } } },
    { navigateTo: (options) => { events = options.events; } });
  page.planId = 1;
  let saved = false;
  let visible = false;
  page.reload = () => { visible = saved; };
  page.onAdd(); page.onHide();
  const pending = events.selectChange({ item: { plans: [{ id: 1 }] } });
  page.onShow(); saved = true; write.resolve();
  await pending;
  assert.equal(visible, true);
});

test('19 从新建群链接返回刷新一次', () => {
  const page = mount('subpages/shop/picker', { lib: { R: {} } });
  let calls = 0;
  page.reload = () => { calls++; };
  page.onShow(); page.onNewJoinWay(); page.onShow(); page.onShow();
  assert.equal(calls, 1);
});

test('20 重新选址清空旧编码', async () => {
  const field = mount('components/location-field/index', {}, { chooseLocation: ({ success }) => success({ address: '北京市朝阳区', latitude: 1, longitude: 2 }) });
  field.data.value = { provinceCode: '1', cityCode: '2', areaCode: '3' };
  let result;
  field.triggerEvent = (name, detail) => { result = detail.value; };
  await field.onMap();
  assert.deepEqual([result.provinceCode, result.cityCode, result.areaCode], ['', '', '']);
});

test('21 巡检重排按名称匹配历史项', async () => {
  const record = { metadata: { additionalProp1: '[{"name":"供电","status":false}]' } };
  const page = mount('subpages/equipment/equipment-info/index', { utils: { json: JSON.parse, statusText: noop },
    equip: { inspections: { list: async () => ({ data: [record] }) } } });
  page.data.d = { checkItems: [{ name: '外观' }, { name: '供电' }] };
  await page.loadRecords();
  assert.deepEqual(page.data.stats.map((item) => item.n), [0, 1]);
});

test('22 巡检连点只确认和提交一次', async () => {
  let dialogs = 0;
  let writes = 0;
  const page = mount('subpages/equipment/equipment-inspection/index', { util: { confirm: async () => { dialogs++; return true; } },
    login: { login: async () => ({}) }, equip: { inspections: { create: async () => { writes++; } } } });
  page.raw = {};
  page.setData({ status: 'normal', items: [{ status: false }] });
  await Promise.all([page.onSubmit(), page.onSubmit()]);
  assert.deepEqual([dialogs, writes], [1, 1]);
});

test('23 巡检记录返回刷新设备统计', () => {
  const page = mount('subpages/equipment/equipment-info/index');
  let calls = 0;
  page.loadRecords = () => { calls++; };
  page.onRecords(); page.onShow(); page.onShow();
  assert.equal(calls, 1);
});

test('24 扫码失败后重新展开可重试', async () => {
  let calls = 0;
  const page = mount('subpages/customer/record-list/index', { customer: { scrm: async () => {
    if (++calls === 1) throw Error('offline');
    return { data: [{ contactName: 'ok' }] };
  } } });
  page.data.list = [{ id: 'day', day: 1000 }];
  await page.onDay(first);
  assert.equal(page.data.list[0].detailError, true);
  await page.onDay(first); await page.onDay(first);
  assert.equal(page.data.list[0].detail[0].name, 'ok');
});

test('25 客户自定义字段区分零、假和缺失', async () => {
  const replies = [{}, ['zero', 'flag', 'missing'], [{ name: 'zero', value: 0 }, { name: 'flag', value: false }]];
  const page = mount('subpages/customer/customer-field/index', { consts: { ADD_WAY: {} }, customer: { scrm: async () => ({ data: replies.shift() }) } });
  page.q = { externalUserId: 'test' };
  await page.load();
  assert.deepEqual(page.data.fields.map((field) => field.value), ['0', 'false', '']);
});

const coupon = (service, mocks = {}) => mount('pages/subpackage/coupons/coupon-edit/index', { coupon: { day: noop, ...service }, ...mocks });
test('26 第21家门店支持外卖', async () => {
  const page = coupon({ getShop: async (id) => ({ data: { takeoutConfig: { enabled: id === 21 } } }) });
  page.data.shops = Array.from({ length: 21 }, (_, index) => ({ id: index + 1 }));
  await page.loadBusiness();
  assert.ok(page.data.business.some((item) => item.value === 'TAKEOUT'));
});

test('27 优惠券门店业务忽略过期请求', async () => {
  const old = Promise.withResolvers();
  const page = coupon({ getShop: async (id) => id === 1 ? old.promise : { data: {} } });
  page.data.shops = [{ id: 1 }];
  const pending = page.loadBusiness();
  page.data.shops = [{ id: 2 }];
  await page.loadBusiness();
  old.resolve({ data: { dineConfig: { enabled: true } } });
  await pending;
  assert.deepEqual(page.data.business.map((item) => item.value), ['CONSUME']);
});

test('28 发布中及成功返回前不重复创建优惠券', async () => {
  let writes = 0;
  const page = coupon({ molds: { create: async () => { writes++; } } }, { seller: { getSellerInfo: async () => ({}), getSellerId: async () => 'test' } });
  page.validate = noop; page.build = () => ({});
  await Promise.all([page.onSubmit(), page.onSubmit()]);
  await page.onSubmit();
  assert.equal(writes, 1);
});
