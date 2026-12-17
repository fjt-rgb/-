const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const lib = require('../../miniprogram/components/tab-data/lib');

function mount(file, mocks = {}, initial = {}, runtime = {}) {
  const filename = path.resolve(__dirname, '../../miniprogram', `${file}.js`);
  const local = createRequire(filename);
  const load = (name) => mocks[path.basename(name)] || (['../lib', './model'].includes(name) ? local(name) : {});
  let definition;
  const register = (options) => { definition = options; };
  const scope = { Page: register, Component: register, require: load, wx: { showToast() {} }, setTimeout() {}, ...runtime };
  new Function(...Object.keys(scope), fs.readFileSync(filename, 'utf8'))(...Object.values(scope));
  return {
    ...definition, ...definition.methods, data: { ...definition.data, ...initial },
    setData(update) {
      for (const [key, value] of Object.entries(update)) {
        const parts = key.split('.');
        const last = parts.pop();
        parts.reduce((obj, field) => obj[field], this.data)[last] = value;
      }
    },
  };
}

const board = (name, data, initial) => mount(`components/tab-data/${name}/index`, { data }, initial);
const fail = async () => { throw new Error('offline'); };
const report = (connect, initial) => mount('subpages/connect/connect-report-edit/index', {
  connect, utils: { REPORT_STATUS: { none: '未报备' } }, util: { toast() {} },
}, initial);

test('53 战区与门店网络失败可刷新，空列表不是错误', async () => {
  for (const [name, method] of [['area', 'myAreaTags'], ['shop', 'myShops']]) {
    const data = { [method]: fail };
    const page = mount('components/tab-data/index', { data }, { ready: true, board: name });
    page.me = { openId: 'user' };
    page.selectComponent = () => null;
    await page.refresh();
    assert.equal(page.data[`${name}sError`], true);
    assert.equal(page.data[`${name}sLoaded`], false);
    data[method] = async () => [];
    await page.refresh();
    assert.equal(page.data[`${name}sLoaded`], true);
    assert.equal(page.data[`${name}sError`], false);
  }
});

test('54 旧任务请求晚到不覆盖第二页', async () => {
  const old = Promise.withResolvers();
  const rows = Array.from({ length: 21 }, (_, index) => ({ shop: `门店${index}` }));
  const page = board('shop-board', { taskStat: ({ shopName }) => shopName ? rows : old.promise }, { mode: 'task' });
  const first = page.reloadList();
  page.data.nameLike = '门店';
  await page.reloadList();
  old.resolve([{ shop: '旧' }]);
  await first;
  await page.loadMore();
  assert.equal(page.data.list[20].name, '门店20');
});

test('55 旧门店群请求未完成不阻塞新门店或污染其结果', async () => {
  const old = Promise.withResolvers();
  const page = board('data-shop', {
    getShop: async (id) => ({ name: id }),
    stat: async (seller, api, { shopId }) => shopId === 'A' ? old.promise : [{ id: shopId }],
  }, { shopId: 'A', tab: 2 });
  const first = page.refresh();
  await Promise.resolve();
  page.data.shopId = 'B';
  await page.refresh();
  old.resolve([{ id: 'A' }]);
  await first;
  assert.deepEqual(page.data.groups.map((item) => item.id), ['B']);
});

test('56 连续触底只取一次，失败重试不跳页', async () => {
  const pages = [];
  const page = board('rank-list', { shopStat: async (seller, params, index) => {
    pages.push(index);
    if (pages.length === 2) return fail();
    return { list: [{ shop_eid: String(index) }], total: 3 };
  } }, { sellerId: 'seller', area: { id: 'area' } });
  await page.refresh();
  await Promise.all([page.loadMore(), page.loadMore()]);
  await Promise.all([page.loadMore(), page.loadMore()]);
  await page.loadMore();
  assert.deepEqual(pages, [0, 1, 1, 2]);
  assert.equal(page.data.shown.length, 3);
});

test('57 个人看板倒序数据按昨日取值，近七日仍累计', async () => {
  const page = board('data-owner', { fb: async () => [
    { date: lib.day(-1), increase: 3, lost: 2, total: 32 }, { date: lib.day(-2), increase: 9, total: 31 },
  ] });
  const end = Date.now() - lib.DAY;
  assert.deepEqual((await page.loadCustomers('user', 0, end)).stat, { increase: 3, lost: 2, total: 32 });
  assert.deepEqual((await page.loadCustomers('user', 1, end)).stat, { increase: 12, lost: 2, total: 32 });
});

test('58 前台到点自动开场，隐藏后停表，恢复时重算', (context) => {
  context.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const page = mount('pages/subpackage/activity/question-reward/index', {}, {}, { setTimeout });
  page.activity = { startTime: 1200, endTime: 1500 };
  page.onShow();
  assert.equal(page.data.activityStatus, 'pending');
  context.mock.timers.tick(200);
  assert.equal(page.data.activityStatus, 'active');
  page.onHide();
  context.mock.timers.tick(300);
  assert.equal(page.data.activityStatus, 'active');
  page.onShow();
  assert.equal(page.data.activityStatus, 'ended');
});

test('59 报备创建后伙伴同步失败只重试同步', async () => {
  let created = 0;
  let synced = 0;
  const page = report({
    createReport: async () => { created += 1; return { data: { id: 'report' } }; },
    setPartnerMetadataOf: async () => { synced += 1; if (synced === 1) return fail(); },
  }, { code: 'ABC123', reportSeller: { partnerId: 'partner' } });
  page.load = () => {};
  await page.onSubmit();
  assert.equal(page.data.id, 'report');
  assert.equal(page.data.pending, true);
  await page.onSubmit();
  await page.onRetrySteps();
  assert.deepEqual([created, synced, page.data.pending], [1, 2, false]);
});

test('60 搜索失败清空旧企业并可重试当前关键词', async () => {
  const connect = { listPartners: fail };
  const page = report(connect, { kw: 'B', sellers: [{ name: 'A', status: 'none' }], sellerDone: true });
  await page.loadSellers(true);
  page.pickSeller({ currentTarget: { dataset: { i: 0 } } });
  assert.equal(page.data.reportSeller, null);
  assert.equal(page.data.sellerError, true);
  connect.listPartners = async (params) => ({ data: [{ seller: { name: params.sellerNameLike } }] });
  await page.loadSellers(false);
  assert.equal(page.data.sellers[0].name, 'B');
  assert.equal(page.data.sellerError, false);
});

test('61 联盟选品替换推广结果及游标', async () => {
  const old = Promise.withResolvers();
  const page = mount('subpages/content/product-picker', { content: {
    promoteProducts: (appid, params) => params.planType === 2 ? old.promise : { data: { productList: [{ productId: 'B' }], nextKey: 4 } },
  } });
  const first = page.reload();
  page.data.tab = 1;
  await page.reload();
  old.resolve({ data: { productList: [{ productId: 'A' }], nextKey: 8 } });
  await first;
  assert.deepEqual([page.data.list[0].id, page.raw[0].productId, page.nextKey], ['B', 'B', 4]);
});

test('62 互联翻页重试成功后清除失败提示', async () => {
  const connect = { ALLIANCE_TYPES: [{ type: 'type' }], listSpaces: fail };
  const page = mount('components/tab-connect/index', { connect }, { list: [{}] });
  page.cursor = { pageNum: 2, seq: 1 };
  await page.loadMore();
  assert.ok(page.data.error);
  connect.listSpaces = async () => ({ data: [{}], total: 2 });
  await page.loadMore();
  assert.deepEqual([page.data.error, page.data.finished, page.data.list.length], ['', true, 2]);
});

test('63 客户群码跨企业参数生成、扫码还原、只读查询', async () => {
  const calls = [];
  const mocks = { seller: { getSellerId: async () => 'own' }, cnet: { getGroupChat: async (...args) => { calls.push(args); return {}; } } };
  const file = 'subpages/customer/groupchat-detail/index';
  const page = mount(file, mocks);
  await page.onLoad({ id: 'chat&1', fixSellerId: 'other' });
  const scan = mount(file, { ...mocks, shop: { sceneQuery: async () => ({ data: { value: page.data.qrcode.split('?')[1] } }) } });
  await scan.onLoad({ scene: 'scene' });
  assert.deepEqual(calls[1], ['chat&1', 'other']);
  assert.equal(scan.data.readonly, true);
});

test('64 同名门店按 ID 匹配，不展示其他门店统计', async () => {
  const rows = [{ shop_eid: 'A' }, { shop_eid: 'B' }];
  const page = mount('subpages/poi/detail', { shop: { get: async (id) => ({ data: { id, name: '同名' } }), statRows: async () => rows } });
  await page.loadShop('B');
  assert.equal(page.data.shopStat.shop_eid, 'B');
  await page.loadShop('C');
  assert.equal(page.data.shopStat, null);
});

test('65 零坐标有效，空值、越界无效', () => {
  const page = mount('components/location-card/index');
  for (const [latitude, longitude, expected] of [[0, '0', true], ['0', 180, true], [null, 2, false], [1, ' ', false], [91, 0, false], [0, -181, false]]) {
    page.observers.value.call(page, { latitude, longitude });
    assert.equal(page.data.ok, expected);
    assert.equal(page.data.markers.length, Number(expected));
  }
});

test('66 互联活动分类失败禁止保存，重试时保留缺失分类', async () => {
  const catalogs = [{ id: 'old', name: '原分类' }];
  let saved;
  const connect = {
    listShops: async () => ({}), listCatalogs: fail,
    getActivityForEdit: async () => ({ data: { name: '活动', catalogs } }),
    updateActivity: async (data) => { saved = data; },
  };
  const utils = { byLayout: () => ({ COVER: [{ url: 'cover' }] }), splitRoles: () => ['角色'], toEditBlocks: () => [], toMedia: () => [] };
  const page = mount('subpages/connect/connect-edit/index', { connect, utils, util: { toast() {} } }, { id: 'id' });
  await page.load();
  assert.equal(page.data.state, 'error');
  await page.onSave();
  assert.equal(saved, undefined);
  connect.listCatalogs = async () => ({ data: [] });
  await page.load();
  await page.onSave();
  assert.deepEqual(saved.catalogs, catalogs);
});

test('67 企业指标不取首行的今天数据', async () => {
  const page = board('corp-base', { getSeller: async () => ({}), stat: async () => [
    { stat_date: lib.day(), add_nums: 99 }, { stat_date: lib.day(-1), add_nums: 8, add_nums_fb: 4 },
  ] }, { sellerId: 'seller' });
  await page.loadTiles('seller');
  assert.deepEqual(page.data.tiles.slice(6, 8).map((tile) => tile.value), [8, 4]);
});

test('68 门店商品只改名称保留图文、扩展媒体、所有横幅与排序', async () => {
  const media = [
    { layout: 'DETAIL', type: 'IMAGE', url: 'detail', order: 3 }, { layout: 'COVER', url: 'cover' },
    { layout: 'BANNER', url: 'first' }, { layout: 'BANNER', url: 'second' },
    { layout: 'INTRODUCTION', type: 'DOCUMENT', text: '"简介"-DOCUMENT', order: 5 }, { layout: 'OTHER', id: 'extra' },
  ];
  let saved;
  const product = {
    catalogs: { all: async () => ({}) }, get: async () => ({ data: { media: structuredClone(media), price: 10 } }),
    mediaOf: (item, layout) => item.media.filter((part) => part.layout === layout).map((part) => part.url),
    toYuan: String, toFen: Number, update: async (data) => { saved = data; },
  };
  const page = mount('pages/store-product/form/index', { product, util: { toast() {} } }, { isEdit: true });
  page.q = { id: 'product' };
  await page.load();
  page.data.f.name = '新名称';
  await page.onSubmit();
  assert.deepEqual(saved.media, media);
});
