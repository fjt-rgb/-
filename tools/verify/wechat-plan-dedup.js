/**
 * 一次修改多个计划关联，同一份清单会被重复提交（截图 issue 3）—— 修复后验证
 *
 * 场景：任务 T 原只关联 P1；一次「确定」里取消 P1、勾选 P2 与 P3。
 * 旧问题：选择页逐项发三个事件（移除P1/加P2/加P3），每个都带最终清单 [P2,P3]，
 *         详情页每收一个事件就提交一次 plans，导致同一清单提交三次。
 * 新架构：选择页 diff 出 added=[P2,P3]/removed=[P1]，只调用一次 saveSelection；
 *         详情页把 plans 写一次（最终清单），再为每个新增计划分别写分组。
 *
 * 验收：无论一次增减多少个计划，最终 plans 清单只提交一次，各新增计划分组分别写入。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyPlanDedup() {
  return (async () => {
    const noop = () => {};
    const updates = [];     // 每次 tasks.update 提交的 plans id 列表
    const groupWrites = []; // 每次 setPlanGroup
    const saveCalls = [];   // saveSelection 调用次数与入参

    let detailNavigateSuccess = null;
    const fakeWx = {
      navigateTo: (arg) => { detailNavigateSuccess = arg.success; if (arg.success) arg.success({ eventChannel: { emit: noop } }); },
      navigateBack: noop,
      showToast: noop,
      showModal: (o) => { if (o.success) o.success({ confirm: true }); },
      showLoading: noop, hideLoading: noop, stopPullDownRefresh: noop,
      nextTick: (fn) => fn && fn(), pageScrollTo: noop, setNavigationBarTitle: noop,
    };

    const P1 = { id: 'P1', name: '计划1' };
    const P2 = { id: 'P2', name: '计划2' };
    const P3 = { id: 'P3', name: '计划3' };

    const mocks = {
      task: {
        tasks: {
          get: async () => ({ data: { id: 'T1', name: '任务 A', plans: [P1] } }),
          update: async (d) => { updates.push((d.plans || []).map((p) => p.id)); return { data: d }; },
          setPlanGroup: async (tid, pid, group) => { groupWrites.push([tid, pid, group]); },
          list: async () => ({ data: [], total: 0 }),
        },
        plans: {
          get: async (id) => ({ data: { id, planGroups: ['G1'] } }),
          addGroup: async () => ({}),
          list: async () => ({ data: [], total: 0 }),
        },
      },
      types: { TASK_TYPES: [], PLAN_TYPES: [], setCustom: noop, decorateTask: (x) => x, decoratePlan: (x) => x, typeGroups: () => [] },
      codec: { decorateTask: (x) => x, decoratePlan: (x) => x, parse: () => ({}) },
      nav: { go: noop, openPage: async () => null, onInit: (p, cb) => { p._initCb = cb; } },
      util: { toast: noop, confirm: async () => true, formatDate: () => '', stripHtml: (s) => s },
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

    // 详情页：捕获 init 传入的 saveSelection
    const detail = instanceOf(mount(sources.detail));
    detail.id = 'T1';
    detail.plans = [P1];
    detail.load = noop;
    detail.onAddPlan();
    let initPayload = null;
    if (detailNavigateSuccess) detailNavigateSuccess({ eventChannel: { emit: (n, p) => { if (n === 'init') initPayload = p; } } });
    const realSaveSelection = initPayload && initPayload.saveSelection;

    // 选择页：初始 [P1]，本次勾选 [P2,P3]，一次确定
    const selector = instanceOf(mount(sources.selector));
    selector.initial = [P1];
    selector.selected = [P2, P3];
    selector.setData({ kindName: '计划' });
    let finish;
    const donePromise = new Promise((r) => { finish = r; });
    selector.saveSelection = async (args) => {
      saveCalls.push(args);
      try { return await realSaveSelection(args); } finally { finish(); }
    };

    await selector.onOk();
    if (realSaveSelection) await donePromise;

    const finalPlansOnce = updates.length === 1 && JSON.stringify(updates[0]) === JSON.stringify(['P2', 'P3']);
    const groupPerPlan = groupWrites.length === 2
      && groupWrites.some((w) => w[1] === 'P2') && groupWrites.some((w) => w[1] === 'P3');
    const singleSaveCall = saveCalls.length === 1
      && saveCalls[0].removed.length === 1 && saveCalls[0].removed[0].id === 'P1'
      && saveCalls[0].added.length === 2;

    const pass = finalPlansOnce && groupPerPlan && singleSaveCall;
    return { updates, groupWrites, saveCalls, finalPlansOnce, groupPerPlan, singleSaveCall, pass };
  })();
}
