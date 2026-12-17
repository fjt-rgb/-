/**
 * 查询失败后旧任务仍然显示且可继续操作（截图 issue 1）—— 修复后验证
 *
 * 新实现：task-list 的 applyFilters 先清空 list/total 再 reload，
 *   因此失败时 list 为空 → WXML 的 error && !list.length 显示失败提示；
 *   卡片操作从 this.data.list 查找，列表已空 → 旧卡不可操作。
 *
 * 步骤：关键词 A 成功 → 关键词 B 请求失败；检查三现象是否消失。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyTaskList() {
  return (async () => {
    const noop = () => {};
    const clone = (v) => JSON.parse(JSON.stringify(v));
    let actionSheetOpened = false;
    // onSearch 内部不返回 reload 的 promise，需等微任务跑完
    const tick = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

    const mocks = {
      index: { PAGE_SIZE: 20 },
      task: {
        catalogs: { all: async () => ({ data: [] }) },
        customTypes: async () => ({ data: [] }),
        tasks: { list: async () => ({ data: [], total: 0 }) },
      },
      types: { TASK_TYPES: [], setCustom: noop, formUrl: () => '', typeGroups: () => [] },
      codec: { decorateTask: (x) => x },
      nav: { go: noop, openPage: async () => null },
      util: { toast: noop, confirm: async () => true },
    };
    const fakeWx = {
      setNavigationBarTitle: noop, stopPullDownRefresh: noop,
      showActionSheet: () => { actionSheetOpened = true; },
      showLoading: noop, hideLoading: noop, nextTick: (fn) => fn && fn(),
    };

    function mount(factory) {
      let definition;
      const register = (v) => { definition = v; };
      const local = { exports: {} };
      factory(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
      return definition || local.exports;
    }

    const behaviorDef = mount(sources.behavior);
    const pageDef = mount(sources.page);

    const page = Object.assign({}, pageDef, behaviorDef.methods, {
      data: Object.assign({}, clone(pageDef.data || {}), clone(behaviorDef.data || {})),
      setData(patch) {
        for (const key of Object.keys(patch)) {
          const parts = key.split('.');
          let target = this.data;
          for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
          target[parts[parts.length - 1]] = patch[key];
        }
      },
    });
    page.base = {};
    page.type = '';
    page.tags = [];
    page.typeList = [{ name: '全部类型', type: '' }];

    const taskA = { id: 'A', name: '门店巡检', open: true, type: 'INSPECTION' };
    let mode = 'ok';
    mocks.task.tasks.list = async () => {
      if (mode === 'ok') return { data: [clone(taskA)], total: 1 };
      throw new Error('network error');
    };

    // 第一步：关键词 A 成功查到任务 A
    await page.onSearch({ detail: { value: '门店巡检' } });
    await tick();
    const afterA = { nameLike: page.data.nameLike, list: page.data.list.map((i) => i.id), error: page.data.error };

    // 第二步：关键词 B，请求失败
    mode = 'fail';
    await page.onSearch({ detail: { value: '员工培训' } });
    await tick();
    const afterB = {
      nameLike: page.data.nameLike,
      list: page.data.list.map((i) => i.id),
      error: page.data.error,
      errorPromptVisible: !!page.data.error && page.data.list.length === 0,
      staleCardRendered: page.data.list.some((i) => i.id === 'A'),
    };

    page.onMore({ detail: { id: 'A' } });
    afterB.staleOperationAvailable = actionSheetOpened;

    const pass = afterB.errorPromptVisible && !afterB.staleCardRendered && !afterB.staleOperationAvailable;
    return { afterA, afterB, pass };
  })();
}