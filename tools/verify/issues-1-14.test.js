const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { trendDates, statisticsDate } = require('../../miniprogram/components/tab-home/statistics');

const yesterday = trendDates().at(-1);
const instant = Date.parse(`${yesterday}T00:00:00+08:00`);
const select = (index) => ({ detail: { index, value: String(index) } });

function load(file, mocks = {}, wx = {}) {
  const filename = path.resolve(__dirname, '../../miniprogram', `${file}.js`);
  const local = createRequire(filename);
  const module = { exports: {} };
  let definition;
  const register = (value) => { definition = value; return value; };
  const scope = {
    module, wx, Page: register, Component: register, Behavior: register,
    require: (name) => mocks[name] || mocks[path.basename(name)] || local(name),
  };
  new Function(...Object.keys(scope), fs.readFileSync(filename, 'utf8'))(...Object.values(scope));
  if (!definition) return module.exports;
  const behavior = definition.behaviors?.[0] || {};
  return {
    ...behavior.methods, ...definition, ...definition.methods,
    data: { ...behavior.data, ...definition.data },
    setData(patch) {
      for (const [key, value] of Object.entries(patch)) {
        const parts = key.replace(/\[(\d+)\]/g, '.$1').split('.');
        const field = parts.pop();
        parts.reduce((obj, k) => obj[k], this.data)[field] = value;
      }
    },
  };
}

test('1 账户列表只允许管理员拉取，失败后可重试', async () => {
  let position = 'WAITER';
  let calls = 0;
  const page = load('pages/subpackage/account/account-list/index', {
    seller: { getStaffPosition: async () => position, getSellerId: async () => 'corp' },
    ip: { licenseAccounts: async () => {
      if (++calls === 1) throw Error();
      return { data: { account_list: [{ userid: 'u', type: 2 }] } };
    } },
  });
  await page.onLoad();
  assert.equal(page.data.state, 'denied');
  assert.equal(calls, 0);
  position = 'ADMIN';
  await page.load();
  assert.equal(page.data.state, 'error');
  await Promise.all([page.load(), page.load()]);
  assert.equal(calls, 2);
  assert.equal(page.data.list[0].typeLabel, '互通账户');
});

test('2 发起为空时跳过不匹配的参与页，保留活动角色', async () => {
  const activity = { id: 'a', metadata: { partnerRole: 'AA,B', customerRole: 'C' } };
  const page = load('components/tab-home/index', {
    seller: {}, nav: {}, request: {}, index: {},
    home: {
      listConnect: async () => ({ data: [] }),
      listJoined: async (n) => ({ total: 6, data: n === 1
        ? Array(5).fill({ activity, metadata: { role: 'A' } })
        : [{ id: 'match', activity, metadata: { role: 'B' } }] }),
    },
  });
  page.cursor = { connect: 1, joined: 1 };
  page.setData({ seller: { id: 's' }, isAdmin: true });
  await page.loadMore();
  assert.deepEqual(page.data.partnerList.map((item) => item.id), ['match']);
  assert.equal(page.data.partnerList[0].activity.metadata.customerRole, 'C');
});

test('3 统计日期跨 UTC 午夜、零值、独立切换与失败重试', async () => {
  for (const date of [instant, instant / 1000, new Date(instant).toISOString()]) assert.equal(statisticsDate(date), yesterday);
  let fail = true;
  const home = load('services/home', { request: {
    createService: () => ({}), request: async () => {
      if (fail) throw Error();
      return { data: JSON.stringify({ result: [{ stat_date: instant, add_nums: 0, shop_nums: 9 }] }) };
    },
  } });
  const card = load('components/tab-home/brand-card/index', { home });
  await card.loadCharts();
  assert.equal(card.data.chartState, 'error');
  fail = false;
  await card.refresh();
  card.onNewDate(select(1));
  card.onMetric(select(1));
  assert.equal(card.data.newChart.series[0].data.at(-1), 0);
  assert.equal(card.data.allChart.series[0].data.at(-1), 9);
  assert.equal(card.data.newChart.x.length, 30);
  assert.equal(card.data.allChart.x.length, 7);
  assert.equal(card.data.stats[0], 9);
});

test('4 合作统计跨页去重，累计包含窗口之前，缺少日期仅影响对应角色', async () => {
  const record = (id, role, createdTime) => ({ id, metadata: { role }, createdTime });
  const old = record('1', 'PARTNER', '2020-01-01');
  const service = load('services/home', { request: { createService: () => ({
    async getList(params) {
      assert.equal(params.inviterSellerId, 'guest');
      assert.equal(params.state, 'agreed');
      return { total: 4, data: params.pageNum === 1 ? [old, record('2', 'PARTNER', instant)] : [old, record('3', 'SHOP')] };
    },
  }) } });
  const card = load('components/home-activity-card/index', { home: service, nav: {}, index: {} });
  card.setData({ sellerId: 'guest', activity: { id: 'a', sellerId: 's', metadata: { partnerRole: 'PARTNER', customerRole: 'SHOP' } } });
  await card.load();
  assert.equal(card.data.partners, 2);
  assert.equal(card.data.customers, 1);
  assert.equal(card.data.newChart.series[0].data.at(-1), 1);
  card.onAllDate(select(1));
  card.onNewMetric(select(1));
  assert.equal(card.data.newChart.series.length, 0);
  assert.equal(card.data.allChart.x.length, 30);
  assert.equal(card.data.allChart.series[0].data.at(-1), 2);
});

test('5 身份缺失时不联网，恢复后两图共享请求', async () => {
  const account = { openId: ' ' };
  let calls = 0;
  const card = load('components/home-staff-card/index', {
    login: { login: async () => ({ account }) },
    home: { staffCustomerStats: async () => { calls++; return [{ date: yesterday, total: 0 }]; } },
  });
  await card.refresh();
  assert.ok(card.data.newError && card.data.allError);
  assert.equal(calls, 0);
  account.openId = 'u';
  await card.refresh();
  assert.equal(calls, 1);
  assert.equal(card.data.total, 0);
});

test('6、14 旧刷新失败不影响新结果，翻页和刷新失败分别重试原页', async () => {
  let stops = 0;
  const page = load('behaviors/paged-list', { index: { PAGE_SIZE: 1 } }, { stopPullDownRefresh() { stops++; } });
  let reject;
  page.fetchPage = () => new Promise((_, fail) => { reject = fail; });
  const old = page.reload();
  const success = async ({ pageNum }) => ({ data: [pageNum], total: 2 });
  page.fetchPage = success;
  await page.reload();
  reject(Error());
  await old;
  assert.equal(stops, 1);
  assert.equal(page.data.error, '');
  for (const method of ['loadMore', 'reload']) {
    page.fetchPage = async () => { throw Error(); };
    await page[method]();
    assert.ok(page.data.error);
    page.fetchPage = success;
    await page.loadMore();
    assert.deepEqual(page.data.list, method === 'loadMore' ? [1, 2] : [1]);
  }
});

test('8、9 模板新增、回读、编辑，保留未知规则和原 ID', async () => {
  const type = 'TASK_TEMPLATE';
  let saved;
  const form = () => load('compon/type-form/index', {
    nav: { onInit() {} }, '../../utils/util': { toast() {} },
    common: {
      allCatalogs: async () => ({ data: [] }),
      addContent: async (data) => { saved = { ...data, id: '1' }; },
      getContent: async () => ({ data: structuredClone(saved) }),
      updateContent: async (data) => { saved = data; },
    },
  }, { stopPullDownRefresh() {}, navigateBack() {} });
  const page = form();
  await page.onLoad({ mode: 'edit', type });
  page.onTitle({ detail: { value: '每月巡检' } });
  page.onTaskType(select(8));
  const rules = { startTime: '2026-11-01', endTime: '2026-12-01', triggerTime: '10:00', eTime: '19:00', remind: '0', repeat: '3' };
  for (const [key, value] of Object.entries(rules)) page.onTaskRule({ currentTarget: { dataset: { key } }, detail: { value } });
  await page.onSave();
  assert.equal(saved.metadata.type, 'INSPECT_TASK');
  const legacy = JSON.parse(saved.metadata.formData);
  assert.equal(legacy.type, saved.metadata.type);
  saved.metadata.formData = JSON.stringify({ ...legacy, other: true });
  saved.body = 'null';
  const edit = form();
  await edit.onLoad({ mode: 'edit', type, id: '1' });
  for (const [key, value] of Object.entries(rules)) assert.equal(edit.data.taskRules[key], value);
  edit.onTitle({ detail: { value: '新标题' } });
  await edit.onSave();
  assert.equal(saved.id, '1');
  assert.deepEqual(JSON.parse(saved.metadata.formData), { ...legacy, other: true, title: '新标题' });
});

function network(handler) {
  const values = new Map();
  const wx = {
    getStorageSync: (key) => values.get(key), setStorageSync: (k, v) => values.set(k, v),
    removeStorageSync: (key) => values.delete(key), request: handler, showToast() {}, showModal() {},
  };
  const auth = async () => ({ code: 'test' });
  const mocks = {
    env: { isQy: () => true }, index: { DOMAIN: 'https://mock' },
    wx: { wxLogin: auth, qy: { login: auth }, getGroupEnterInfo: async () => null },
  };
  mocks.login = load('utils/login', mocks, wx);
  mocks.request = load('utils/request', mocks, wx);
  return mocks;
}

function authResponse(req) {
  const account = { seller: { id: 'corp' }, openId: 'u' };
  req.success({ statusCode: 200, data: { data: { account, accessToken: 'token' } } });
}

test('10 员工查询 401 立即结束登录，允许再次尝试', { timeout: 1500 }, async () => {
  let failed = true;
  const { login } = network((req) => {
    if (failed && req.url.endsWith('/staffs')) req.success({ statusCode: 401 });
    else authResponse(req);
  });
  await assert.rejects(login.login(), { statusCode: 401 });
  failed = false;
  assert.equal((await login.login()).account.openId, 'u');
});

test('11 并发和迟到的 401 共享一次重登', async () => {
  let logins = 0;
  const seen = new Set();
  let delayed;
  const { request } = network((req) => {
    if (req.url.includes('login/wx-miniapp')) logins++;
    if (!req.url.includes('/business') || seen.has(req.url)) return authResponse(req);
    seen.add(req.url);
    if (req.url.endsWith('3')) delayed = req;
    else req.success({ statusCode: 401 });
  });
  const [a, b, c] = [1, 2, 3].map((i) => request.request({ url: `/business${i}` }));
  await Promise.all([a, b]);
  delayed.success({ statusCode: 401 });
  await c;
  assert.equal(logins, 2);
});

test('7、12 开关和新增任务模板遇到超时各发送一次', async () => {
  let calls = 0;
  const mocks = network((req) => {
    if (req.url.includes('/login') || req.url.endsWith('/staffs')) return authResponse(req);
    calls++;
    req.fail({ errMsg: 'timeout' });
  });
  await assert.rejects(load('services/ip', mocks).setSwitch(true), { message: 'timeout' });
  await assert.rejects(load('services/common', mocks).addContent({ type: 'TASK_TEMPLATE' }), { message: 'timeout' });
  assert.equal(calls, 2);
});

test('13 身份未返回时切换兑换券，全部请求都限制为当前用户', async () => {
  let resolve;
  const session = new Promise((done) => { resolve = done; });
  const queries = [];
  const page = load('pages/subpackage/coupon/coupon-list/index', {
    'paged-list': load('behaviors/paged-list', { index: {} }), market: {}, env: { isQy: () => true },
    login: { login: () => session }, coupon: { listCoupons: async (q) => { queries.push(q); return { data: [] }; } },
  });
  const a = page.onLoad();
  const b = page.onTab(select(1));
  assert.equal(queries.length, 0);
  const user = { id: 'u' };
  resolve({ user, staff: { position: 'MANAGER' } });
  await Promise.all([a, b]);
  assert.ok(queries.every((q) => q.userId === 'u'));
  assert.equal(queries.at(-1).status, 'CONSUMED');
  user.id = '';
  await page.reload();
  assert.ok(page.data.error);
});
