/**
 * 任务模块三项新问题（截图 3 项）的源码级验证
 *
 * 1) 删除·高：删除计划分组失败时，部分任务已被移出计划。
 *    位置：plan-group/index.js deleteVerifiedGroup（分组删除与解绑）
 *    验收：若允许部分完成，应明确显示哪些任务已移出、哪些失败，并能继续处理剩余任务。
 *
 * 2) 修改·高：「添加任务」直接把任务改到当前分组，未提示这是移动。
 *    位置：plan-group/index.js onAdd 的 selectChange
 *    验收：提交前应显示任务当前分组与目标分组。
 *
 * 3) 新增·中：创建响应缺少任务 ID 时，「保存」按钮一直重复同一提示。
 *    位置：open-created.js 无 id 分支 · inspection/index.wxml 保存按钮
 *    验收：应显示创建结果待核对，并提供返回列表核对的入口。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyTaskNewThree() {
  const noop = () => {};

  function makeMocks() {
    const rec = { update: [], addPlan: [], setPlanGroup: [], removeGroup: [], toasts: [], confirm: 0, navigateBack: 0, go: [] };
    const mocks = {
      task: {
        tasks: {
          list: async () => ({ data: [], total: 0 }),
          update: async (d) => { rec.update.push(d); return { data: d }; },
          addPlan: async (tid, pid) => { rec.addPlan.push([tid, pid]); return { data: {} }; },
          setPlanGroup: async (tid, pid, g) => { rec.setPlanGroup.push([tid, pid, g]); return { data: {} }; },
          get: async () => ({ data: {} }),
          create: async () => ({ data: {} }),
          open: async () => ({ data: {} }),
        },
        plans: { removeGroup: async (pid, name) => { rec.removeGroup.push([pid, name]); return { data: {} }; } },
        customTypes: async () => ({ data: [] }),
        catalogs: { all: async () => ({ data: [] }) },
        countExpectSend: async () => ({ data: 3 }),
        footprints: async () => ({ data: [] }),
        plansGet: async () => ({ data: null }),
        subTasks: async () => ({ data: [], total: 0 }),
      },
      'open-created': null,
      codec: { pick: (o) => o, initMedia: () => [], setMedia: () => [], mediaDoc: () => '', decode: () => ({ registrationForm: [], sellerDefinedTagList: [], groupTagList: [], attachments: [], controlList: [], cover: [] }), decorateTask: (x) => x, decoratePlan: (x) => x, parse: (v, d) => d },
      types: { TASK_TYPES: [], setCustom: noop, decorateTask: (x) => x, backAfterSave: noop, formUrl: () => '' },
      pools: { defaults: () => [], pool: () => [] },
      consts: { todayStart: () => 0, REMIND: [], REMIND_MIN: [], RISK: [] },
      nav: { go: (u) => rec.go.push(u), openPage: async () => null, onInit: (p, cb) => { p._initCb = cb; } },
      util: { toast: (m) => rec.toasts.push(String(m)), confirm: async (content, title) => { rec.confirm += 1; rec.confirmArgs = { content: String(content || ''), title: String(title || '') }; return rec.confirmResult !== false; }, formatDate: () => '', stripHtml: (s) => s },
      seller: { getStaffInfo: async () => ({ id: 'me' }), getSellerInfo: async () => ({ id: 'seller', name: '企业' }) },
      index: { PAGE_SIZE: 20 },
    };
    return { mocks, rec };
  }

  let fakeWx;
  let actionSheet = null;
  function mount(src, mocks) {
    let definition;
    const register = (v) => { definition = v; };
    const local = { exports: {} };
    src(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
    return definition || local.exports;
  }
  function instanceOf(def, extra) {
    return Object.assign({}, def, extra || {}, {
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
  const tick = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

  return (async () => {
    const out = {};

    /* ---------- 1) 删除分组：部分任务已移出，分组保留 ---------- */
    {
      actionSheet = null;
      fakeWx = {
        showActionSheet: (o) => { actionSheet = o; },
        showLoading: noop, hideLoading: noop,
        navigateBack: () => { out.__back = (out.__back || 0) + 1; },
        setNavigationBarTitle: noop, stopPullDownRefresh: noop,
      };
      const { mocks, rec } = makeMocks();
      const behaviorDef = mount(sources.behavior, mocks);
      const pageDef = mount(sources.planGroup, mocks);

      const A = { id: 'A', name: '任务A', plans: [{ id: 'P1' }], metadata: { PlanGroup: 'G1' } };
      const B = { id: 'B', name: '任务B', plans: [{ id: 'P1' }], metadata: { PlanGroup: 'G1' } };
      let reads = 0;
      mocks.task.tasks.list = async () => {
        reads += 1;
        if (reads === 1) return { data: [A, B], total: 2 };
        return { data: [], total: 0 };
      };
      // 第一条成功、第二条失败
      mocks.task.tasks.update = async (d) => {
        rec.update.push(d.id);
        if (d.id === 'B') throw new Error('detach failed');
        return { data: d };
      };

      const page = instanceOf(pageDef, behaviorDef.methods);
      page.planId = 'P1';
      page.setData({ name: 'G1' });

      page.onManage();
      const opts = actionSheet;
      await opts.success({ tapIndex: 1 });   // 选择「删除该分组」
      await tick();

      out.F1 = {
        updateSubmitted: rec.update,            // 已提交的移出（部分完成）
        removeGroupCalls: rec.removeGroup.length, // 分组是否被删除
        toasts: rec.toasts,
        perTaskReport: rec.toasts.some((m) => /已移出|哪些|失败|条成功/.test(m)),
        // 验收：允许部分完成时，必须说清哪些已移出/失败并可继续处理；不允许则必须没有部分写入
        pass: rec.removeGroup.length === 0 && (rec.update.length === 0 || rec.toasts.some((m) => /已移出|哪些|失败|条成功/.test(m))),
      };
    }

    /* ---------- 2) 添加任务：跨组移动是否先确认 ---------- */
    {
      fakeWx = { navigateTo: noop, showLoading: noop, hideLoading: noop, showToast: noop, setNavigationBarTitle: noop, stopPullDownRefresh: noop };
      const { mocks, rec } = makeMocks();
      const behaviorDef = mount(sources.behavior, mocks);
      const pageDef = mount(sources.planGroup, mocks);
      const page = instanceOf(pageDef, behaviorDef.methods);
      page.planId = 'P1';
      page.setData({ name: '已安排' });
      // 任务 A 已在本计划、当前在「待跟进」
      mocks.task.tasks.get = async (id) => ({ data: { id, name: '任务A', plans: [{ id: 'P1' }], metadata: { PlanGroup: '待跟进' } } });

      // 场景 1：用户取消移动 → 不得写分组
      rec.confirmResult = false;
      const cancelled = await page.saveGroupSelection({ added: [{ id: 'A' }], removed: [] });
      const cancelCase = {
        confirmArgs: rec.confirmArgs || null,
        setPlanGroupCalls: rec.setPlanGroup.slice(),
      };

      // 场景 2：用户确认移动 → 写入目标分组
      rec.confirmResult = true;
      rec.setPlanGroup.length = 0;
      const confirmed = await page.saveGroupSelection({ added: [{ id: 'A' }], removed: [] });
      const confirmCase = {
        setPlanGroupCalls: rec.setPlanGroup.slice(),
        returned: confirmed,
      };

      const detail = cancelCase.confirmArgs && cancelCase.confirmArgs.content || '';
      out.F2 = {
        cancelCase, confirmCase,
        // 验收：提交前显示当前分组与目标分组，并允许取消
        showsBothGroups: /待跟进/.test(detail) && /已安排/.test(detail),
        cancelBlocksWrite: cancelCase.setPlanGroupCalls.length === 0 && cancelled !== true,
        confirmWrites: confirmCase.setPlanGroupCalls.length === 1,
        pass: /待跟进/.test(detail) && /已安排/.test(detail)
          && cancelCase.setPlanGroupCalls.length === 0 && cancelled !== true
          && confirmCase.setPlanGroupCalls.length === 1,
      };
    }

    /* ---------- 3) 创建返回无 ID：保存按钮重复同一提示 ---------- */
    {
      fakeWx = { showToast: (o) => { (out.__toasts = out.__toasts || []).push(o.title); }, navigateBack: noop, showModal: noop, showLoading: noop, hideLoading: noop, stopPullDownRefresh: noop, nextTick: (f) => f && f(), pageScrollTo: noop, setNavigationBarTitle: noop };
      const { mocks, rec } = makeMocks();
      mocks['open-created'] = mount(sources['open-created'], mocks);
      mocks.task.tasks.create = async () => ({ data: {} });   // 成功但无 id

      const page = instanceOf(mount(sources.inspection, mocks));
      page.onLoad({});
      await tick();
      page.scope = { staffList: [{ id: 's1' }], execStaffs: [{ id: 's1' }], departments: [], sellerDefinedTagList: [], groupTagList: [], shops: [], targetType: 'STAFF' };
      page.setData({ 'form.name': '新建巡检', 'form.endTime': Date.now() + 3600000, 'form.fields': [] });

      await page.onSubmit();
      await tick();
      const first = { pendingOpen: page.data.pendingOpen, saving: page.data.saving, toasts: (out.__toasts || []).slice() };
      const confirmText1 = page.data.pendingOpen ? '重试开启' : '保存';

      await page.onSubmit();   // 再点一次「保存」
      await tick();
      const second = { pendingOpen: page.data.pendingOpen, toasts: (out.__toasts || []).slice(), confirmText: page.data.pendingOpen ? '重试开启' : '保存' };

      out.F3 = {
        first, second,
        buttonText: confirmText1,
        repeatedSameToast: second.toasts.length > first.toasts.length
          && second.toasts[second.toasts.length - 1] === first.toasts[first.toasts.length - 1],
        hasBackToList: rec.go.length > 0 || false,
        // 验收：应显示待核对状态并提供返回列表入口，而不是反复同一提示
        pass: first.pendingOpen === true && confirmText1 === '重试开启' && (rec.go.length > 0 || false),
      };
    }

    return out;
  })();
}
