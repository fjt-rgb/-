/**
 * 门店/激活码模块 5 个新问题（截图）源码级验证
 *
 * 1) 新增·高：核销(PUT)和建店(POST)超时都会自动重发
 * 2) 删除·高：跨企业查询带 fixSellerId，删除不传
 * 3) 修改·高：只切一名管理员身份，也把旧成员名单整份提交
 * 4) 查询·旧121：激活码搜索被进行中的请求挡掉
 * 5) 查询·旧122：激活码第一页失败后点重试直接查第 2 页
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyShopFive() {
  const noop = () => {};
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const tick = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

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

  return (async () => {
    const out = {};
    fakeWx = {
      showLoading: noop, hideLoading: noop, showToast: noop, showModal: noop,
      setNavigationBarTitle: noop, stopPullDownRefresh: noop, nextTick: (f) => f && f(),
      pageScrollTo: noop, navigateBack: noop, navigateTo: noop, showActionSheet: noop,
      getDeviceInfo: () => ({ platform: 'devtools' }),
    };

    /* ---------- 1) 超时自动重发 ---------- */
    {
      // snippet: a1 = activateCode 段, a2 = create 定义行, r = request 的 timeout 重放判断
      out.T1 = {
        activateHasNoRetryFlag: /retryOnTimeout\s*:\s*false/.test(SRC.a1),
        createHasNoRetryFlag: /retryOnTimeout\s*:\s*false/.test(SRC.a2),
        requestRetriesByDefault: /retryOnTimeout !== false/.test(SRC.r),
        pass: /retryOnTimeout\s*:\s*false/.test(SRC.a1) && /retryOnTimeout\s*:\s*false/.test(SRC.a2),
      };
    }

    /* ---------- 2) 跨企业删除不传 fixSellerId ---------- */
    {
      out.T2 = {
        detailHasFix: /fixSellerId/.test(SRC.d),
        listHasFix: /fixSellerId/.test(SRC.l),
        queryHasFix: /fixSellerId/.test(SRC.l),
        pass: /fixSellerId/.test(SRC.d) && /fixSellerId/.test(SRC.l),
      };
    }

    /* ---------- 3) 管理员开关把旧成员名单整份提交 ---------- */
    {
      // 服务端：B 刚新增了 u3，A 的页面还停在 [u1,u2]
      const server = {
        id: 'SHOP1',
        wxEmployees: [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }],
        wxStaffs: [{ id: 'u1' }],
      };
      let last = null;
      const mocks = {
        nav: { go: noop, openPage: async () => null },
        util: { toast: noop, confirm: async () => true },
        env: { isQy: () => false },
        seller: { getStaffPosition: async () => 'ADMIN' },
      };
      mocks.lib = { isAdmin: async () => true, pickStaffs: async () => null };
      // 模拟 services/shop.save：取全量 → patch(函数/对象) → 写回
      mocks.shop = {
        get: async () => ({ data: clone(server) }),
        save: async (id, patch) => {
          const base = clone(server);
          const next = typeof patch === 'function' ? patch(base) : Object.assign({}, base, patch);
          Object.assign(server, next);
          last = clone(next);
          return next;
        },
      };
      const page = instanceOf(mount(sources.staffList, mocks));
      page.shopId = 'SHOP1'; page.fixSellerId = '';
      page.data.members = [{ id: 'u1', name: '甲' }, { id: 'u2', name: '乙' }]; // A 的旧名单
      page.data.adminMap = { u1: true, u2: false };
      await page.onSwitch({ currentTarget: { dataset: { i: 1 } }, detail: { value: true } });
      await tick();
      const keptMembers = (last && last.wxEmployees || []).map((x) => x.id);
      out.T3 = {
        submittedMembers: keptMembers,
        submittedAdmins: (last && last.wxStaffs || []).map((x) => x.id),
        newMemberKept: keptMembers.indexOf('u3') >= 0,
        adminAdded: (last && last.wxStaffs || []).some((x) => x.id === 'u2'),
        pass: keptMembers.indexOf('u3') >= 0 && (last && last.wxStaffs || []).some((x) => x.id === 'u2'),
      };
    }

    /* ---------- 4) 激活码搜索被 loading 挡掉 ---------- */
    {
      let rej;
      let calls = 0;
      const listCoupons = (p) => { calls++; return new Promise((resolve) => { rej = resolve; }); };
      const m = { shop: null, nav: {}, util: { toast: noop }, env: { isQy: () => false }, lib: {} };
      // shop-edit 顶部 require ../../../services/shop → 取 'shop'
      m.shop = { listCoupons };
      m.util = { toast: noop };
      m.env = { isQy: () => false };
      m['shop/lib'] = { R: {}, isAdmin: async () => true, pickStaffs: async () => null };
      const page = instanceOf(mount(sources.shopEdit, m));
      page.setData({ codeShow: true });
      page.onCodeSearch({ detail: { value: 'A' } });
      await tick();
      // 此时 loadCodes 在 loading，用户输入 B
      page.onCodeSearch({ detail: { value: 'B' } });
      await tick();
      out.T4 = {
        listCalls: calls,
        codeState: page.data.codeState,
        codeKw: page.data.codeKw,
        // 修复：B 的搜索应当能发出（不因 loading 被挡）
        pass: calls >= 2,
      };
    }

    /* ---------- 5) 第一页失败后重试查第 2 页 ---------- */
    {
      let pages = [];
      let fail = true;
      const m = { util: { toast: noop }, env: { isQy: () => false }, 'shop/lib': { R: {}, isAdmin: async () => true, pickStaffs: async () => null } };
      m.shop = { listCoupons: (p) => { pages.push(p.pageNum); if (fail) return Promise.reject(new Error('net')); return Promise.resolve({ data: [{ code: 'X' }], total: 1 }); } };
      const page = instanceOf(mount(sources.shopEdit, m));
      page.setData({ codeShow: true });
      page.onCodeSearch({ detail: { value: '' } });
      await tick();
      fail = false;
      // 用户点「加载失败，点击重试」→ onCodeMore() → loadCodes(false)
      page.onCodeMore();
      await tick();
      out.T5 = { pagesAsked: pages, pass: pages[0] === 1 && pages[1] === 1 };
    }

    return out;
  })();
}
