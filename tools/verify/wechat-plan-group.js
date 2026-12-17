/**
 * 关联计划时任务已关联但写入计划分组失败（截图 issue 2）—— 修复后验证
 *
 * 新架构：详情页 onAddPlan 把 saveSelection 回调经 init 传给选择页；
 *   saveSelection 先写 plans，再逐条写分组；失败返回 false 并 load(true)；
 *   选择页 saveAndReturn 等待 saveSelection，失败留在页面显示 groupFailed + 「重试写入分组」。
 *
 * 本验证：
 *   A) 详情页 saveSelection：update 成功 + setPlanGroup 失败 → 返回 false（未被吞成成功）；
 *      随后重试（仅补写未完成分组，不重复写 plans）→ 返回 true。
 *   B) 选择页：saveSelection 返回 false → 不 navigateBack，进入 groupFailed；
 *      重试返回 true → navigateBack。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyPlanGroup() {
  return (async () => {
    const noop = () => {};
    const calls = [];
    let detailNavigateTo = null;
    let selectorBack = 0;
    const toasts = [];

    const fakeWx = {
      navigateTo: (arg) => { detailNavigateTo = arg; if (arg.success) arg.success({ eventChannel: { emit: noop } }); },
      navigateBack: () => { selectorBack++; },
      showToast: (o) => { toasts.push(o.title); },
      showModal: (o) => { if (o.success) o.success({ confirm: true }); },
      showLoading: noop, hideLoading: noop, stopPullDownRefresh: noop,
      nextTick: (fn) => fn && fn(), pageScrollTo: noop, setNavigationBarTitle: noop,
    };

    let failGroup = true;
    const mocks = {
      task: {
        tasks: {
          get: async (id) => ({ data: { id: 'T1', name: '任务 A', plans: [] } }),
          update: async (d) => { calls.push(['update', (d.plans || []).map((p) => p.id)]); return { data: d }; },
          setPlanGroup: async (tid, pid, group) => {
            calls.push(['setPlanGroup', tid, pid, group]);
            if (failGroup) throw new Error('setPlanGroup failed');
          },
          list: async () => ({ data: [], total: 0 }),
        },
        plans: {
          get: async (id) => ({ data: { id, name: '计划 P', planGroups: ['G1'] } }),
          addGroup: async () => ({}),
          list: async () => ({ data: [], total: 0 }),
        },
      },
      types: { TASK_TYPES: [], PLAN_TYPES: [], setCustom: noop, decorateTask: (x) => x, decoratePlan: (x) => x, typeGroups: () => [] },
      codec: { decorateTask: (x) => x, decoratePlan: (x) => x, parse: () => ({}) },
      nav: { go: noop, openPage: async () => null, onInit: (p, cb) => { p._initCb = cb; } },
      util: { toast: (m) => toasts.push(String(m)), confirm: async () => true, formatDate: () => '', stripHtml: (s) => s },
      'paged-list': {},
      config: { PAGE_SIZE: 20 },
    };

    function mount(factory) {
      let definition;
      const register = (v) => { definition = v; };
      const local = { exports: {} };
      factory(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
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

    // ---- A) 详情页：捕获 init 里的 saveSelection ----
    const detail = instanceOf(mount(sources.detail));
    detail.id = 'T1';
    detail.plans = [];
    let loadCount = 0;
    detail.load = () => { loadCount++; };
    detail.onAddPlan();
    let initPayload = null;
    if (detailNavigateTo && detailNavigateTo.success) {
      detailNavigateTo.success({ eventChannel: { emit: (name, payload) => { if (name === 'init') initPayload = payload; } } });
    }
    const saveSelection = initPayload && initPayload.saveSelection;
    const item = { id: 'P1', name: '计划 P' };

    failGroup = true;
    const first = saveSelection ? await saveSelection({ added: [item], removed: [] }) : null;
    const afterFail = {
      returnedFalse: first === false,
      plansWrittenOnce: calls.filter((c) => c[0] === 'update').length === 1,
      groupAttempted: calls.some((c) => c[0] === 'setPlanGroup'),
      refreshed: loadCount === 1,
    };

    failGroup = false;
    calls.length = 0;
    const second = saveSelection ? await saveSelection({ added: [item], removed: [] }) : null;
    const afterRetry = {
      returnedTrue: second === true,
      plansNotRewritten: calls.filter((c) => c[0] === 'update').length === 0,
      groupRetried: calls.some((c) => c[0] === 'setPlanGroup'),
    };

    // ---- B) 选择页：失败不返回 + 重试后返回 ----
    const selector = instanceOf(mount(sources.selector));
    selector.selected = [item];
    selector.initial = [];
    selector.setData({ kindName: '计划' });
    let selectionOk = false;
    selector.saveSelection = async () => selectionOk;
    selectorBack = 0;
    await selector.onOk();
    const onFail = { stayedOnPage: selectorBack === 0, groupFailedFlag: !!selector.data.groupFailed };
    selectionOk = true;
    await selector.onOk();
    const onRetry = { navigatedBack: selectorBack === 1 };

    const pass = afterFail.returnedFalse && afterFail.plansWrittenOnce && afterFail.groupAttempted
      && afterFail.refreshed && afterRetry.returnedTrue && afterRetry.plansNotRewritten && afterRetry.groupRetried
      && onFail.stayedOnPage && onFail.groupFailedFlag && onRetry.navigatedBack;

    return { afterFail, afterRetry, onFail, onRetry, calls, toasts, pass };
  })();
}
