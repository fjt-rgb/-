const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const noop = () => {};
const fail = async () => { throw Error('offline'); };
const first = { pageNum: 1, pageSize: 20 };
function mount(file, mocks = {}, runtime = {}) {
  let page;
  const modules = { env: { isQy: () => false }, nav: { go: noop }, login: { getSellerIdSync: noop },
    util: { ...require('../../miniprogram/utils/util'), toast: noop }, ...mocks };
  const code = fs.readFileSync(path.resolve(__dirname, '../../miniprogram', file, 'index.js'), 'utf8');
  new Function('Page', 'require', 'wx', 'setTimeout', code)((definition) => { page = definition; },
    (name) => modules[path.basename(name)] || {}, { showToast: noop, showLoading: noop, hideLoading: noop, showModal: noop, ...runtime }, noop);
  return { ...page, setData(patch) {
    for (const [key, value] of Object.entries(patch)) {
      const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
      const last = parts.pop();
      parts.reduce((obj, part) => obj[part], this.data)[last] = value;
    }
  } };
}
function devices(list) {
  const page = mount('subpages/equipment/equipment-list', { equip: { devices: { list } }, utils: { FIXED_DEVICE_TYPES: [], viewDevice: (item) => item } });
  page.params = () => ({});
  return page;
}
test('97 设备卡片和操作数据忽略旧查询', async () => {
  const old = Promise.withResolvers();
  let calls = 0;
  const page = devices(async () => ++calls === 1 ? old.promise : { data: [{ id: 'B' }] });
  page._seq = 1;
  const pending = page.fetchPage(first);
  page._seq++;
  await page.fetchPage(first);
  old.resolve({ data: [{ id: 'A' }] }); await pending;
  assert.equal(page.rows[0].id, 'B'); assert.equal(page.data.cards[0].id, 'B');
});
test('98 设备翻页重算全选', async () => {
  const page = devices(async ({ pageNum }) => ({ data: [{ id: pageNum }] }));
  await page.fetchPage(first); page.onAll();
  assert.equal(page.data.allChecked, true);
  await page.fetchPage({ ...first, pageNum: 2 });
  assert.equal(page.data.allChecked, false);
});
test('99 第二页失败设备可重试', async () => {
  const page = devices(async () => ({ data: [{ id: 1 }] }));
  page.reload = () => page.fetchPage(first);
  await page.runBatch([{ id: 21 }], fail, '测试');
  assert.deepEqual(page.selectedRows(), [{ id: 21 }]);
});
test('100 ISO 时间巡检进入时间轴', async () => {
  const page = mount('subpages/equipment/equipment-inspection-record', { utils: { statusText: noop, isBad: noop },
    equip: { inspections: { list: async () => ({ data: [{ createdTime: '2026-12-01T12:00:00+08:00' }] }) } } });
  await page.fetchPage(first); assert.equal(page.data.months.length, 1);
});
test('101 员工档案全部失败和部分失败', async () => {
  const cnet = { searchStaffIds: async () => [1, 2], listStaffs: fail };
  const page = mount('pages/subpackage/employee/employee-list', { cnet });
  page.pool = {}; page.data.nameLike = 'test';
  await assert.rejects(page.fetchPage(first));
  cnet.listStaffs = async ({ wxUserids }) => wxUserids === 1 ? fail() : { data: [{ nickName: 'ok' }] };
  assert.equal((await page.fetchPage(first)).data.length, 1); assert.equal(page.data.partial, true);
});
test('102 换群后不能提交旧门店，旧响应不能覆盖新群', async () => {
  const old = Promise.withResolvers(); let writes = 0; let group = 0;
  const page = mount('subpages/shop/shop-group-setup', { nav: { openPage: async () => [{ id: ++group }] },
    shop: { getActivity: async (id) => id === 1 ? old.promise : { data: { shop: { id: 2 } } }, createJoinWay: async () => { writes++; } } });
  Object.assign(page.data.form, { shopId: 'old', roomBaseName: 'test', roomBaseId: '1' });
  const pending = page.onGroup(); await new Promise((resolve) => setImmediate(resolve));
  await page.onSubmit(); assert.equal(writes, 0); assert.equal(page.data.form.shopId, '');
  await page.onGroup(); old.resolve({ data: { shop: { id: 1 } } }); await pending;
  assert.equal(page.data.form.shopId, 2);
});
test('103 客户群缺少勾选项时不执行部分移除', async () => {
  const page = mount('subpages/customer/clientele-group-list');
  page.setData({ checked: { 1: true, 21: true }, checkedCount: 2, list: [{ id: 1 }] });
  page.moveChats = () => assert.fail(); await page.onRemoveOk(); assert.equal(page.data.checkedCount, 0);
});
function editor(get = fail, runtime = {}, places = {}) {
  const page = mount('subpages/ip/ip-edit', { ip: { contents: { get }, places }, utils: {
    PUSH_APP: [{}], newWelcome: () => ({}), ICONS: {}, json: JSON.parse, formatAttachments: () => [],
  } }, runtime);
  page.validate = () => true;
  Object.assign(page.data.form, { name: 'test', staff: {}, shop: {}, backups: [] });
  return page;
}
test('104 查询失败保留模板 ID', async () => {
  const page = editor(); page.data.form.template = { id: 'T' };
  await page.checkTemplates(); assert.equal(page.data.form.template.id, 'T');
});
test('105 旧海报 404 不影响新海报', async () => {
  const old = Promise.withResolvers(); const page = editor(() => old.promise);
  page.data.form.poster = { id: 'A' }; const pending = page.checkTemplates();
  page.data.form.poster = { id: 'B' }; old.reject({ statusCode: 404 }); await pending;
  assert.ok(!page.posterGone);
});
test('106 自定义海报读取失败不使用默认模板', async () => {
  const page = editor(); page.raw = { metadata: { poster: '{"id":"A"}' } };
  await assert.rejects(page.posterOf('changed'), /offline/);
});
test('107 欢迎语首次修改注册离开提醒', () => {
  let alerts = 0; const page = editor(fail, { enableAlertBeforeUnload: () => { alerts++; } });
  page.onWelcome({ detail: { value: {} } }); page.onName({ detail: { value: 'new' } }); assert.equal(alerts, 1);
});
test('108 门店号成功后保持锁定', async () => {
  let writes = 0; const page = editor(fail, {}, { create: async () => { writes++; } });
  page.posterOf = async () => ({}); page.stickerOf = () => ({});
  await page.onSave(); await page.onSave(); assert.equal(writes, 1);
});
test('109 标签规则成功后保持锁定', async () => {
  let writes = 0; const page = mount('pages/subpackage/tag/tag-rule', { tag: { saveRule: async () => { writes++; } } });
  page.setData({ tagList: [{ id: 1 }], clueIndex: 0 });
  await page.onSubmit(); await page.onSubmit(); assert.equal(writes, 1);
});
