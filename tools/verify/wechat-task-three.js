/**
 * 任务模块三个问题（修改误走新增 / 分组带回旧数据 / 子任务失败显示为空）—— 修复后验证
 *
 * A) inspection：新增 this.editId + loadState；load() 有 try/catch 置 error；
 *    onSubmit 在 editId && loadState!=='ready' 时直接 return；更新用 this.editId。
 *    → 读取失败后保存不应 create，也不应 update。
 * B) task-detail onCatalog：改用专用接口 moveToCatalog；旧任务无分组时用最新详情补写。
 *    → 请求不应携带页面缓存的旧名称/旧标签；失败应提示。
 * C) task-detail loadSubs：改用 subsState；失败保留旧 subs 并提示重试。
 *    → 失败后已显示的子任务不应被清空、不应显示「暂无子任务」。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyTaskThree() {
  const noop = () => {};

  function makeMocks() {
    const rec = { create: 0, update: [], open: 0, toasts: [], moveToCatalog: [] };
    const mocks = {
      task: {
        tasks: {
          get: async () => ({ data: {} }),
          update: async (d) => { rec.update.push(d); return { data: d }; },
          create: async () => { rec.create += 1; return { data: { id: 'NEW1' } }; },
          createSub: async () => ({ data: { id: 'SUB1' } }),
          open: async () => { rec.open += 1; return { data: {} }; },
          list: async () => ({ data: [], total: 0 }),
          moveToCatalog: async (id, cid) => { rec.moveToCatalog.push([id, cid]); return { data: true }; },
        },
        catalogs: { all: async () => ({ data: [] }) },
        customTypes: async () => ({ data: [] }),
        countExpectSend: async () => ({ data: 3 }),
        footprints: async () => ({ data: [] }),
        plans: { get: async () => ({ data: null }), list: async () => ({ data: [], total: 0 }) },
        subTasks: async () => ({ data: [], total: 0 }),
      },
      'open-created': null,
      codec: {
        pick: (o) => o, initMedia: () => [], setMedia: () => [], mediaDoc: () => '',
        decode: () => ({ registrationForm: [], sellerDefinedTagList: [], groupTagList: [], attachments: [], controlList: [], cover: [] }),
        decorateTask: (x) => x, decoratePlan: (x) => x, parse: (v, d) => d,
      },
      types: { TASK_TYPES: [], PLAN_TYPES: [], taskType: () => null, setCustom: noop, decorateTask: (x) => x, decoratePlan: (x) => x, backAfterSave: noop, formUrl: () => '', typeGroups: () => [] },
      pools: { defaults: () => [], pool: () => [] },
      consts: { todayStart: () => 0, REMIND: [], REMIND_MIN: [], RISK: [] },
      nav: { go: noop, openPage: async () => null, onInit: (p, cb) => { p._initCb = cb; } },
      util: { toast: (m) => rec.toasts.push(String(m)), confirm: async () => true, formatDate: () => '', stripHtml: (s) => s },
      seller: { getStaffInfo: async () => ({ id: 'me' }), getSellerInfo: async () => ({ id: 'seller', name: '企业' }) },
    };
    return { mocks, rec };
  }

  let fakeWx;
  function mount(src, mocks) {
    let definition;
    const register = (v) => { definition = v; };
    const local = { exports: {} };
    src(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
    return definition || local.exports;
  }
  function instanceOf(def) {
    return Object.assign({}, def, {
      data: JSON.parse(JSON.stringify(def.data || {})),
      setData(patch) {
        for (const key of Object.keys(patch)) {
          const parts = key.split('.');
          let target = this.data;
          for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
          target[parts[parts.length - 1]] = patch[key];
        }
      },
    });
  }
  const tick = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

  return (async () => {
    const out = {};

    /* ---------------- A) 巡检：读取失败后保存 ---------------- */
    {
      fakeWx = { showToast: noop, navigateBack: noop, showModal: noop, showLoading: noop, hideLoading: noop, stopPullDownRefresh: noop, nextTick: (f) => f && f(), pageScrollTo: noop, setNavigationBarTitle: noop, showActionSheet: noop };
      const { mocks, rec } = makeMocks();
      mocks['open-created'] = mount(sources['open-created'], mocks);
      mocks.task.tasks.get = async () => { throw new Error('detail load failed'); };

      const page = instanceOf(mount(sources.inspection, mocks));
      page.onLoad({ id: 'T1' });           // 真实入口：带 id 进入编辑
      await tick();

      const afterLoadFail = { editId: page.editId, loadState: page.data.loadState, taskNull: page.task === null };

      page.scope = { staffList: [{ id: 's1' }], execStaffs: [{ id: 's1' }], departments: [], sellerDefinedTagList: [], groupTagList: [], shops: [], targetType: 'STAFF' };
      page.setData({ 'form.name': '测试巡检任务', 'form.endTime': Date.now() + 3600000, 'form.fields': [] });
      await page.onSubmit();
      await tick();

      const afterFailSave = { createCalled: rec.create, updateCalled: rec.update.length, openFlowEntered: rec.open };

      // 读取恢复 → 应正常走编辑（update，不 create）
      mocks.task.tasks.get = async () => ({
        data: { id: 'T1', type: 'TASK_TYPE_WX_INSPECTION', name: '原巡检任务', endTime: Date.now() + 7200000, startTime: 0, media: [], execStaffs: [{ id: 's1' }], departments: [], shops: [], targetType: 'STAFF', metadata: {} },
      });
      await page.load();
      const afterLoadOk = { loadState: page.data.loadState, taskId: page.task && page.task.id };
      await page.onSubmit();
      await tick();
      const afterOkSave = { createCalled: rec.create, updateIds: rec.update.map((d) => d.id), openFlowEntered: rec.open };

      out.A = {
        afterLoadFail,
        afterFailSave,
        afterLoadOk,
        afterOkSave,
        // 失败不建单、不误更新；恢复后走编辑
        pass: afterLoadFail.loadState === 'error'
          && afterFailSave.createCalled === 0 && afterFailSave.updateCalled === 0 && afterFailSave.openFlowEntered === 0
          && afterLoadOk.loadState === 'ready'
          && afterOkSave.createCalled === 0 && afterOkSave.updateIds[0] === 'T1',
      };
    }

    /* ---------------- B) 分组更新不携带旧名称/旧标签 ---------------- */
    {
      fakeWx = { showToast: noop, showModal: noop, navigateBack: noop, setNavigationBarTitle: noop, stopPullDownRefresh: noop };
      const { mocks, rec } = makeMocks();
      mocks.nav.openPage = async () => ({ item: { id: 'C2', name: '新分组' } });
      const page = instanceOf(mount(sources.detail, mocks));
      page.id = 'T1';
      page.task = {
        id: 'T1', name: '旧名称', tags: [{ id: 'g1', name: '旧标签' }],
        catalogs: [{ id: 'C1', name: '旧分组' }], metadata: {},
      };
      page.load = noop;

      // B1：专用接口成功 → 不应再走全量 update
      mocks.task.tasks.moveToCatalog = async (id, cid) => { rec.moveToCatalog.push([id, cid]); return { data: true }; };
      await page.onCatalog();
      const fastPath = { moveCalled: rec.moveToCatalog.length, updateCount: rec.update.length };

      // B2：专用接口返回空 → 用最新详情补写（不得用页面旧快照）
      rec.update.length = 0;
      mocks.task.tasks.moveToCatalog = async () => ({ data: null });
      mocks.task.tasks.get = async () => ({
        data: { id: 'T1', name: '新名称', tags: [{ id: 'g2', name: '新标签' }], catalogs: [], metadata: {} },
      });
      await page.onCatalog();
      const sent = rec.update[0] || {};
      const sentTags = (sent.tags || []).map((t) => t && t.name);
      const fallback = {
        updateCount: rec.update.length,
        sentName: sent.name,
        sentTags,
        sentCatalog: (sent.catalogs || []).map((c) => c.name),
        staleNameCarried: sent.name === '旧名称',
        staleTagsCarried: sentTags.indexOf('旧标签') >= 0,
      };

      // B3：失败应提示且不写
      rec.update.length = 0;
      const toastBefore = rec.toasts.length;
      mocks.task.tasks.moveToCatalog = async () => { throw new Error('move failed'); };
      await page.onCatalog();
      const failure = { updateCount: rec.update.length, toasted: rec.toasts.slice(toastBefore) };

      out.B = {
        fastPath, fallback, failure,
        pass: fastPath.updateCount === 0 && fastPath.moveCalled === 1
          && fallback.updateCount === 1 && !fallback.staleNameCarried && !fallback.staleTagsCarried
          && fallback.sentCatalog[0] === '新分组'
          && failure.updateCount === 0 && failure.toasted.some((m) => /失败/.test(m)),
      };
    }

    /* ---------------- C) 子任务失败保留旧结果 ---------------- */
    {
      fakeWx = { showToast: noop, setNavigationBarTitle: noop, stopPullDownRefresh: noop };
      const { mocks } = makeMocks();
      let mode = 'ok';
      mocks.task.tasks.list = async () => {
        if (mode === 'ok') return { data: [{ id: 'S1', name: '子任务1' }, { id: 'S2', name: '子任务2' }], total: 2 };
        throw new Error('subs failed');
      };
      const page = instanceOf(mount(sources.detail, mocks));
      page.id = 'T1';

      await page.loadSubs();
      const afterOk = { count: page.data.subs.length, total: page.data.subTotal, state: page.data.subsState };

      mode = 'fail';
      await page.loadSubs();
      const afterFail = {
        count: page.data.subs.length,
        total: page.data.subTotal,
        state: page.data.subsState,
        // WXML：error 分支优先，不会显示「暂无子任务」
        showsEmpty: page.data.subsState === 'loading' ? false
          : page.data.subsState === 'error' ? false
          : pagelessEmpty(page.data.subs),
      };

      out.C = {
        afterOk, afterFail,
        pass: afterOk.count === 2 && afterFail.count === 2 && afterFail.state === 'error' && !afterFail.showsEmpty,
      };
    }

    function pagelessEmpty(subs) { return !subs.length; }

    return out;
  })();
}