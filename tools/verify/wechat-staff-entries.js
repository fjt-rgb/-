/**
 * 「备用员工修复只覆盖两条入口，其余入口仍走原生企业微信通讯录」—— 源码级验证
 *
 * 背景：ip/utils.js pickStaff 只对 mode==='multi' && platform==='devtools' 回退到员工列表页；
 *      single 模式仍走 qy.selectEnterpriseContact（模拟器里拿不到人选）。
 *
 * 验证 5 个入口在 devtools 环境（platform='devtools'，wx.qy.selectEnterpriseContact 存在但
 * 在模拟器不会回调）下，是否会去调用 qy.selectEnterpriseContact（= 仍走旧逻辑）。
 *
 * 说明：源码级隔离测试，模拟接口；不等同于真实页面或后端验收。
 */
function verifyStaffEntries() {
  const noop = () => {};
  const clone = (v) => JSON.parse(JSON.stringify(v));

  let contactCalls = [];
  let openedPages = [];

  function makeWx() {
    return {
      getDeviceInfo: () => ({ platform: 'devtools' }),
      getWindowInfo: () => ({ windowWidth: 375 }),
      getSystemInfoSync: () => ({ windowWidth: 375 }),
      showLoading: noop, hideLoading: noop, showToast: noop, showModal: noop,
      setNavigationBarTitle: noop, stopPullDownRefresh: noop, previewImage: noop,
      showActionSheet: noop, nextTick: (f) => f && f(), pageScrollTo: noop,
      getStorageSync: () => '', setStorageSync: noop,
      qy: {
        checkSession: () => Promise.resolve({}),
        login: () => Promise.resolve({}),
        selectEnterpriseContact: (opts) => { contactCalls.push(opts || {}); return Promise.resolve({ result: { userList: [], departmentList: [] } }); },
      },
    };
  }

  let fakeWx = makeWx();

  function makeMocks() {
    const rec = { toasts: [], openPage: [] };
    return {
      rec,
      mocks: {
        ip: {
          places: { get: async () => ({ data: { id: 'P1', contactDTO: {}, metadata: {}, tags: [] } }), update: async (d) => ({ data: d }) },
          contents: { get: async () => ({ data: {} }) },
          footprints: async () => ({ data: [] }),
        },
        nav: { openPage: async (url, data) => { rec.openPage.push({ url, data }); return null; }, go: noop },
        util: { toast: (m) => rec.toasts.push(String(m)), confirm: async () => true, formatDate: () => '', stripHtml: (s) => s },
        env: { isQy: () => true },
        login: { getSellerIdSync: () => 'seller1' },
        wx: { qy: { checkSession: () => Promise.resolve({}), login: () => Promise.resolve({}), selectEnterpriseContact: (o) => fakeWx.qy.selectEnterpriseContact(o) } },
        utils: {
          isIpTag: (t) => !!(t && t.metadata && t.metadata.code === 'IP_TAG'),
          asIpTags: (l) => l || [],
          newWelcome: () => ({}), welcomeFromWelMsg: () => ({}), formatAttachments: () => [], json: (v, d) => d,
          PUSH_APP: [{ id: 0, name: '未设置' }], ICONS: {}, parseWelcome: () => ({}), contactOf: () => ({}),
          qrOverlay: () => null, buildPoster: () => ({ posterVo: {}, items: [] }), composePicture: async () => '',
          pickStaff: (mode, sel) => realPickStaff(mode, sel), saveImage: () => {}, IP_TAG_PICKER: '', contactOfStaff: () => ({}), iconUrl: () => '',
        },
      },
    };
  }

  function mount(src, mocks) {
    let definition;
    const register = (v) => { definition = v; };
    const local = { exports: {} };
    src(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
    return definition || local.exports;
  }
  function instanceOf(def) {
    return Object.assign({}, def, {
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
  const tick = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

  return (async () => {
    const out = {};
    var realPickStaff = null;

    /* 1) 门店号详情 → 切换客服：走 employee-list（单引用页）→ 不是原生通讯录，但用 ww-open-data 显示姓名 */
    {
      contactCalls = []; openedPages = [];
      const { mocks, rec } = makeMocks();
      const page = instanceOf(mount(sources.ipDetail, mocks));
      page.id = 'P1';
      page.raw = { id: 'P1', contactDTO: {}, metadata: {}, tags: [] };
      page.contact = {};
      page.data.code = 'preQrCode';

      var threw = null;
      var p;
      try { p = page.onStaff(); await tick(); } catch (e) { threw = String(e && e.message || e); }
      out.E2raw = { threw: threw, pc: typeof realPickStaff };
      out.E1 = {
        openPageCalled: rec.openPage.map((x) => x.url),
        contactCalled: contactCalls.length,
        // 切换客服走的是 employee-list?type=radio → 说明它没走 pickStaff 的 multi 回退
      };
      if (p && p.catch) p.catch(noop);
    }

    /* 2) 门店号编辑 → 主客服：onStaff 调 U.pickStaff('single', ...) */
    {
      contactCalls = [];
      const { mocks, rec } = makeMocks();
      const ipUtilsMod = mount(sources.ipUtils, { util: { toast: noop }, env: { isQy: () => true }, nav: { openPage: async () => null }, wx: { qy: { selectEnterpriseContact: (o) => fakeWx.qy.selectEnterpriseContact(o) } }, request: async () => ({ data: [] }), api: { SC_API: {} } });
      realPickStaff = ipUtilsMod.pickStaff;
      out.E2mod = { keys: Object.keys(ipUtilsMod).slice(0, 10), pk: typeof ipUtilsMod.pickStaff };
      const page = instanceOf(mount(sources.ipEdit, mocks));
      page.data.form.staff = null;
      var threw = null;
      var p;
      try { p = page.onStaff(); await tick(); } catch (e) { threw = String(e && e.message || e); }
      out.E2raw = { threw: threw, pc: typeof realPickStaff };
      out.E2 = { contactCalled: contactCalls.length, toasts: rec.toasts.slice(), tlen: rec.toasts.map(function(x){return x.length;}) };
      if (p && p.catch) p.catch(noop);
    }

    /* 3) staff-picker onContact：直接 selectEnterpriseContact */
    {
      contactCalls = [];
      const { mocks } = makeMocks();
      const page = instanceOf(mount(sources.staffPicker, mocks));
      page.data.qy = true;
      page.data.variant = 'exec';
      const p = page.onContact();
      await tick();
      out.E3 = { contactCalled: contactCalls.length };
      if (p && p.catch) p.catch(noop);
    }

    /* 4) 计划详情 → 选择执行人员：pickContacts 直接 selectEnterpriseContact */
    {
      contactCalls = [];
      const mod = mount(sources.contacts, { util: { toast: noop }, env: { isQy: () => true }, wx: { qy: { selectEnterpriseContact: (o) => fakeWx.qy.selectEnterpriseContact(o) } } });
      await mod.pickContacts([]);
      out.E4 = { contactCalled: contactCalls.length };
    }

    /* 5) 门店 pickStaffs：直接 selectEnterpriseContact */
    {
      contactCalls = [];
      const { mocks } = makeMocks();
      const mod = mount(sources.shopLib, mocks);
      await mod.pickStaffs([], true);
      out.E5 = { contactCalled: contactCalls.length };
    }

    return out;
  })();
}








