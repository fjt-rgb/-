const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../miniprogram');
const read = (file) => fs.readFileSync(path.join(root, file + '.js'), 'utf8');
const service = { exports: {} };
new Function('module', 'require', read('services/trade'))(service, () => ({ createService: () => ({}), TC_API: {}, SC_API: {} }));
const noop = () => {};
const fail = async () => { throw Error('offline'); };
function mount(file, overrides = {}, nav = {}) {
  let page;
  const wx = { setNavigationBarTitle: noop, stopPullDownRefresh: noop };
  const paged = new Function('Behavior', 'require', 'wx', 'const module = {};\n' + read('behaviors/paged-list') + '\nreturn module.exports;')(
    (value) => value, () => ({ PAGE_SIZE: 20 }), wx);
  const deps = { trade: { ...service.exports, ...overrides }, nav, util: { ...require('../../miniprogram/utils/util'), toast: noop } };
  new Function('Page', 'require', 'wx', read('pages/subpackage/transaction/' + file))(
    (value) => { page = value; }, (name) => deps[path.basename(name)] || {}, wx);
  return { ...paged.methods, ...page, data: { ...paged.data, ...page.data }, authorized: true, tags: [],
    setData(patch) { Object.assign(this.data, patch); } };
}
const detail = (order) => mount('transaction-detail/index', { get: async () => ({ data: { id: 1, ...order } }) });

test('115 已支付查询失败保留总数，单独重试可返回零', async () => {
  let calls = 0;
  const home = mount('index', { count: async ({ status }) => status ? (++calls === 1 ? fail() : 0) : 326 });
  await home.loadCount();
  assert.equal(home.data.total, 326);
  assert.equal(home.data.paidError, true);
  await home.retryCount({ currentTarget: { dataset: { key: 'paid' } } });
  assert.equal(home.data.paid, 0);
  assert.equal(home.data.paidError, false);
});
test('116 筛选失败清空旧单并按已支付重查第一页', async () => {
  const calls = [];
  const list = mount('new-list/index', { list: async ({ status, pageNum }) => {
    calls.push([status, pageNum]);
    return calls.length === 1 ? fail() : { data: [{ id: 2 }], total: 1 };
  } });
  list.data.list = [{ id: 1 }];
  await list.onStatus({ detail: { value: '5' } });
  assert.ok(list.data.error);
  assert.deepEqual(list.data.list, []);
  await list.reload();
  assert.deepEqual(calls, [[21, 1], [21, 1]]);
  assert.equal(list.data.list[0].id, 2);
});
test('117 支付时间和单号来自同笔记录，待支付不显示', async () => {
  const order = { status: 21, payments: [{ createdTime: 1000, tradeNo: 'old' }, { paidTime: 2000, hfSeqId: 'ok' }] };
  const page = detail(order);
  await page.load();
  assert.equal(page.data.d.hfNo, 'ok');
  assert.equal(page.data.d.payTime, require('../../miniprogram/utils/util').formatDate(2000, 'YYYY-MM-DD HH:mm:ss'));
  order.status = 10;
  await page.load();
  assert.equal(page.data.d.payTime, '-');
  assert.equal(page.data.d.hfNo, '');
});
test('118 缺失实付不推算优惠，明确零元保留', async () => {
  const order = { totalFee: 10000 };
  const page = detail(order);
  await page.load();
  assert.equal(page.data.d.real, '—');
  assert.equal(page.data.d.discount, '—');
  order.realFee = 0;
  await page.load();
  assert.equal(page.data.d.real, '0.00');
  assert.equal(page.data.d.discount, '100.00');
});
test('119 临时失败保留旧单，404 清除详情及迟到动态', async () => {
  const pending = Promise.withResolvers();
  let calls = 0;
  const page = mount('transaction-detail/index', { footprints: () => pending.promise, get: async () => {
    if (++calls === 1) return { data: { id: 1 } };
    if (calls === 2) return fail();
    throw { statusCode: 404 };
  } });
  await page.load(); await page.load();
  assert.equal(page.data.state, 'ready');
  const trends = page.loadTrends();
  await page.load(); pending.resolve({ data: [{ id: 2 }] }); await trends;
  assert.equal(page.data.state, 'missing');
  assert.equal(page.raw, null);
  assert.deepEqual(page.data.trends, []);
  assert.deepEqual(page.data.d, {});
});
test('120 列表、详情、编辑预选兼容旧标签，显式空数组优先', async () => {
  const order = { id: 1, metadata: { tagList: '[{"name":"旧标签"}]' } };
  let selected;
  const page = mount('transaction-detail/index', { get: async () => ({ data: order }) },
    { openPage: async (url, init) => { selected = init.selected; } });
  await page.load(); await page.onTags();
  assert.deepEqual(mount('new-list/index').decorate(order).tags, ['旧标签']);
  assert.deepEqual(page.data.d.tags, ['旧标签']);
  assert.equal(selected[0].name, '旧标签');
  order.tags = []; await page.load();
  assert.deepEqual(page.data.d.tags, []);
});
