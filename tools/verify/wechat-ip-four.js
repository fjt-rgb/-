/**
 * 门店号模块四项（修改标签 / 备用员工开关 / 模板详情竞态 / 批量全选）源码级验证
 *
 * 1) 修改标签·高：加新标签后，原无分类编码的旧标签从提交清单消失。
 *    位置：ip-detail/index.js onTags（others 只保留「有 code 且非 IP_TAG」的标签）
 * 2) 修改备用员工·高：关闭开关提交空名单，重开无法恢复。
 *    位置：ip-detail/index.js onFilterSwitch（关闭时 filterUserIds: []）
 * 3) 查询模板·中：旧模板请求晚返回，覆盖新模板标题/扫码演示。
 *    位置：ip-detail/index.js loadTemplate（无请求序号校验）
 * 4) 批量操作·中：筛选后全选状态失效，第一次点全选反而清空。
 *    位置：ip-all-list/index.js onAll（依赖上一次的 allChecked）
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyIpFour() {
  const noop = () => {};
  const clone = (v) => JSON.parse(JSON.stringify(v));

  function makeMocks() {
    const rec = { update: [], toasts: [], openPage: async () => null };
    const mocks = {
      ip: {
        places: {
          get: async () => ({ data: { id: 'P1', metadata: {}, tags: [], contactDTO: {} } }),
          update: async (d) => { rec.update.push(d); return { data: d }; },
          create: async (d) => ({ data: d }),
          list: async () => ({ data: [], total: 0 }),
        },
        contents: { get: async () => ({ data: { id: 'T', title: '模板' } }) },
        footprints: async () => ({ data: [] }),
      },
      nav: { openPage: (a, b, c) => rec.openPage(a, b, c), go: noop },
      util: { toast: (m) => rec.toasts.push(String(m)), confirm: async () => true, formatDate: () => '' },
      env: { isQy: () => false },
      login: { getSellerIdSync: () => 'seller1' },
      codec: { parse: (v, d) => d, decorate: (x) => x },
      utils: {
        isIpTag: (t) => !!(t && t.metadata && t.metadata.code === 'IP_TAG'),
        asIpTags: (list) => (list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'IP_TAG' } })),
        json: (v, d) => { if (v == null || v === '') return d; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return d; } },
        contactOf: (p) => (p && p.contactDTO) || {},
        qrOverlay: () => ({ x: 0, y: 0 }),
        newWelcome: () => ({}),
        welcomeFromWelMsg: () => ({}),
        formatAttachments: () => [],
        parseWelcome: () => ({}),
        buildPoster: () => ({ posterVo: {}, items: [] }),
        composePicture: async () => '',
        pickStaff: async () => null,
        saveImage: noop,
        PUSH_APP: [],
        IP_TAG_PICKER: '',
        contactOfStaff: () => ({}),
      },
      'paged-list': null,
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
  function instanceOf(def, extra) {
    return Object.assign({}, def, extra || {}, {
      data: clone(def.data || {}),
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
  const tick = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

  return (async () => {
    const out = {};
    fakeWx = {
      showLoading: noop, hideLoading: noop, showToast: noop, showModal: noop,
      setNavigationBarTitle: noop, stopPullDownRefresh: noop, previewImage: noop,
      getWindowInfo: () => ({ windowWidth: 375 }), getSystemInfoSync: () => ({ windowWidth: 375 }),
      showActionSheet: noop, setClipboardData: noop,
    };

    /* ---------- 1) 标签保存丢失无编码旧标签 ---------- */
    {
      const { mocks, rec } = makeMocks();
      const page = instanceOf(mount(sources.detail, mocks));
      page.id = 'P1';
      page.queue = Promise.resolve();
      page.raw = { id: 'P1', tags: [
        { id: 't1', name: '标签A', metadata: { code: 'IP_TAG' } },
        { id: 't2', name: '标签B', metadata: {} },
      ], contactDTO: {}, metadata: {} };
      page.contact = {};
      rec.openPage = async () => ({ list: [{ id: 't3', name: '新标签C' }] });
      mocks.ip.places.get = async () => ({ data: clone(page.raw) });

      await page.onTags();
      await tick();
      await page.queue;
      await tick();
      const sent = rec.update[rec.update.length - 1] || {};
      const names = (sent.tags || []).map((t) => t && t.name);
      out.T1 = {
        updates: rec.update.length,
        toasts: rec.toasts,
        sentTags: names,
        keptOld: names.indexOf('标签B') >= 0,
        addedNew: names.indexOf('新标签C') >= 0,
        pass: names.indexOf('标签B') >= 0 && names.indexOf('新标签C') >= 0,
      };
    }

    /* ---------- 2) 关闭备用员工开关清空名单 ---------- */
    {
      const { mocks, rec } = makeMocks();
      const page = instanceOf(mount(sources.detail, mocks));
      page.id = 'P1';
      page.queue = Promise.resolve();
      page.raw = { id: 'P1', metadata: {}, tags: [], contactDTO: {} };
      page.contact = {};
      page.setData({ v: { backups: ['u1', 'u2'], templateId: '', openFilter: true } });
      mocks.ip.places.get = async () => ({ data: clone(page.raw) });

      await page.onFilterSwitch({ detail: { value: false } });
      await tick();
      await page.queue;
      await tick();
      const sent = rec.update[rec.update.length - 1] || {};
      const pf = (sent.contactDTO && sent.contactDTO.preFilter) || {};
      out.T2 = {
        preFilter: pf,
        backupsStillThere: Array.isArray(pf.filterUserIds) && pf.filterUserIds.length === 2,
        pass: Array.isArray(pf.filterUserIds) && pf.filterUserIds.length === 2,
      };
    }

    /* ---------- 3) 模板请求竞态覆盖 ---------- */
    {
      const { mocks } = makeMocks();
      const page = instanceOf(mount(sources.detail, mocks));
      page.id = 'P1';
      page.setData({ v: { templateId: 'T1' }, colW: 100 });

      const pending = {};
      mocks.ip.contents.get = (id) => new Promise((resolve) => { pending[id] = resolve; });

      const first = page.loadTemplate();           // T1 未返回
      page.setData({ 'v.templateId': 'T2' });
      const second = page.loadTemplate();          // T2

      pending.T2({ data: { id: 'T2', title: '模板2', metadata: { YipDesignConfig: JSON.stringify({ strangerConfig: { backgroundImage: 'bg2' } }) } } });
      await second;
      pending.T1({ data: { id: 'T1', title: '模板1', metadata: { YipDesignConfig: JSON.stringify({ strangerConfig: { backgroundImage: 'bg1' } }) } } });
      await first;
      await tick();

      out.T3 = {
        templateId: page.data.v.templateId,
        title: page.data.v.templateTitle,
        stranger: page.data.stranger,
        // 验收：应按当前 templateId(T2) 校验响应，标题/演示不被旧请求覆盖
        pass: page.data.v.templateTitle === '模板2' && page.data.stranger === 'bg2',
      };
    }

    /* ---------- 4) 筛选后全选状态失效 ---------- */
    {
      const { mocks } = makeMocks();
      const behaviorDef = mount(sources.behavior, mocks);
      const page = instanceOf(mount(sources.allList, mocks), behaviorDef.methods);
      page.rows = [{ id: 'A1', name: '门店号A' }];
      page.onBatch();
      page.onAll();
      const afterFirst = { checked: clone(page.data.checked), n: page.data.checkedN, all: page.data.allChecked };

      // 切换筛选：数据换成只含 B1（页面 reload 不重置 allChecked）
      page.rows = [{ id: 'B1', name: '门店号B' }];
      page.onAll();
      const afterSecond = { checked: clone(page.data.checked), n: page.data.checkedN, all: page.data.allChecked };

      out.T4 = {
        afterFirst, afterSecond,
        // 验收：筛选后第一次全选应按当前可见项重新计算，选中 B1
        pass: !!(page.data.checked.B1) && page.data.checkedN === 1,
      };
    }

    return out;
  })();
}



