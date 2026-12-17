const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const noop = () => {};
const pick = async () => ({ list: [{ id: 'tag' }] });
function mount(file, mocks = {}, runtime = {}) {
  let definition;
  const register = (value) => { definition = value; };
  const modules = { util: { toast: noop, confirm: async () => true }, nav: { openPage: pick }, ...mocks };
  const code = fs.readFileSync(path.resolve(__dirname, '../../miniprogram', file, 'index.js'), 'utf8');
  new Function('Page', 'Component', 'require', 'wx', 'setTimeout', code)(register, register,
    (name) => modules[path.basename(name)] || {}, { showToast: noop, showLoading: noop, hideLoading: noop,
      stopPullDownRefresh: noop, showModal: async () => ({ confirm: true }), ...runtime }, noop);
  return { reload: noop, ...definition, ...definition.methods, setData(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const parts = key.split('.');
      const last = parts.pop();
      parts.reduce((obj, part) => obj[part], this.data)[last] = value;
    }
  } };
}
const customer = 'components/tab-customer/customer-list';
const group = 'pages/subpackage/group/group-list';
const store = 'pages/store-product/list';
const first = { pageNum: 1, pageSize: 20 };
test('69 刷新失败后触底替换第一页', async () => {
  const page = mount(customer);
  page.setData({ ready: true, list: [{ id: 1 }], pageNum: 1 });
  page.reload = () => { page.data.list = [{ id: 2 }]; };
  page.loadMore = () => assert.fail('不应追加');
  await page.more();
  assert.deepEqual(page.data.list, [{ id: 2 }]);
});
test('70 客户失效勾选不报成功', async () => {
  const messages = [];
  const page = mount(customer, {}, { showToast: ({ title }) => messages.push(title) });
  page.setData({ checkedMap: { old: true }, list: [{ id: 'new' }] });
  await page.onBatchTags();
  assert.match(messages[0], /重新选择/);
});
test('71 商品失效勾选不启动加载', async () => {
  const page = mount('subpages/product/product-list-new', { product: { SHOP_TYPES: [] } }, { showLoading: () => assert.fail() });
  page.data.checked = { old: true };
  page.raws = {};
  await page.onBatchTags();
});
function storeList() {
  const calls = [];
  const page = mount(store, { product: { toYuan: String, setStatus: async () => {}, list: async ({ pageNum }) => {
    calls.push(pageNum);
    return { total: 60, data: Array.from({ length: 20 }, (_, index) => ({ id: pageNum * 20 + index, status: 'ON' })) };
  } } });
  page.cur = () => ({ type: 'test' });
  return { page, calls };
}
test('72 触底事件不绕过加载锁和末页', async () => {
  const { page, calls } = storeList();
  await page.reload();
  await Promise.all([page.loadMore({}), page.loadMore({})]);
  await page.loadMore({}); await page.loadMore({});
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(page.items.length, 60);
});
test('73 下架后翻页保持状态', async () => {
  const { page } = storeList();
  await page.reload();
  await page.onAction({ currentTarget: { dataset: { gi: 0, ii: 0, action: 'off' } } });
  await page.loadMore();
  assert.equal(page.data.groups[0].items[0].status, 'OFF');
});
test('74 商品编辑同步保存基准', async () => {
  const page = mount('pages/store-product/form', { product: { setStatus: async () => {} } });
  page.q = { id: 1 }; page.raw = { status: 'ON' };
  await page.onStatus({ detail: { value: 'off' } });
  assert.equal(page.raw.status, 'OFF');
});
for (const issue of [75, 76]) test(`${issue} 迟到的旧查询不覆盖可选对象`, async () => {
  const slow = Promise.withResolvers();
  let calls = 0;
  const list = async () => ++calls === 1 ? slow.promise : { data: [{ id: 'B' }] };
  const page = mount(issue === 75 ? 'pages/subpackage/coupons/coupon-list' : 'pages/subpackage/group/pick-list',
    { coupon: { TYPES: [{}], molds: { list }, decorate: (item) => item } });
  page.tags = []; page.catalog = { id: 1 }; page.k = { list, groupOf: () => ({ id: 1 }), card: (item) => item };
  page._seq = 1;
  const old = page.fetchPage(first);
  page._seq++;
  await page.fetchPage(first);
  slow.resolve({ data: [{ id: 'A' }] }); await old;
  assert.deepEqual(Object.keys(page.raws), ['B']);
  if (issue === 76) assert.equal(page.data.added.B, true);
});
test('77 分组刷新清除跨页勾选', async () => {
  const page = mount(group);
  page.k = { list: async () => ({ data: [] }), card: noop };
  page.setData({ checked: { old: true }, checkedCount: 1 });
  await page.fetchPage(first);
  assert.equal(page.data.checkedCount, 0);
  assert.deepEqual(page.data.checked, {});
});
test('78 大分组迁移完整且回查为空才删除', async () => {
  for (const remaining of [0, 1]) {
    let moved = 0; let deleted = 0;
    const page = mount(group, { product: { catalogs: { remove: async () => { deleted++; } } } },
      { showModal: ({ success }) => success({ confirm: true }) });
    page.k = { move: async () => { moved++; }, list: async ({ pageNum }) => {
      if (moved) return { data: remaining ? [{ id: 1 }] : [], total: remaining };
      return { data: Array.from({ length: pageNum === 100 ? 1 : 100 }, (_, index) => ({ id: pageNum * 100 + index })), total: 9901 };
    } };
    await page.removeGroup();
    assert.equal(moved, 9901);
    assert.equal(deleted, remaining ? 0 : 1);
  }
});
function coupon(create) {
  const page = mount('pages/subpackage/coupons/coupon-edit', { coupon: { day: noop, molds: { create } },
    seller: { getSellerId: async () => 'seller', getSellerInfo: async () => ({}) } });
  page.setData({ f: { name: 'test', quantity: '10', type: 'CASH', threshold: 'FULL', fixedTerm: 1 }, shops: [{ id: 1 }] });
  return page;
}
test('79 金额按分校验并提交', () => {
  const page = coupon();
  for (const [least, value] of [['1', '0.001'], ['1.004', '1.001'], ['1', '1']]) {
    page.data.tiers = [{ least, value }];
    assert.ok(page.validate());
  }
  page.data.tiers = [{ least: '1.01', value: '0.01' }];
  assert.equal(page.validate(), '');
  assert.equal(page.build(page.data.tiers[0], {}).reduceFee, 1);
});
test('80 多档发布不读取提交期间的表单变化', async () => {
  const quantities = [];
  const page = coupon(async (body) => { quantities.push(body.quantity); page.data.f.quantity = ''; });
  page.data.tiers = [{ least: '10', value: '1' }, { least: '20', value: '2' }];
  await page.onSubmit();
  assert.deepEqual(quantities, [10, 10]);
});
