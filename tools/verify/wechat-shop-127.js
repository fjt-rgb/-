/**
 * 门店创建提交一致性验证（issues 127-129）
 *
 * 场景：新建门店选择激活码 A，核销接口延迟返回；在核销尚未返回时切换为激活码 B，
 *      检查最终提交给创建门店接口的 couponCode 与 metadata.certId 是否一致。
 *
 * 正常结果：提交过程中不能更换激活码，或者激活码与凭证始终保持一致。
 * 错误示例：couponCode=B，但 metadata.certId 是 A 对应的凭证。
 *
 * 说明：源码级隔离测试，使用模拟接口；不等同于页面或真实后端验收。
 */
function verify127() {
  return (async () => {
    const noop = () => {};

    function run(switchDuringPending) {
      const state = { created: null, activatedCode: null, releaseActivation: null };
      const svc = {
        types: async () => [],
        classify: {
          read: () => ({ shopTags: [], orgNodes: [], customTag: null }),
          merge: (shop, patch) => Object.assign({}, shop, patch),
        },
        parseJSON: (_s, def) => def,
        STATUS_NAME: {},
        PLATFORMS: [],
        typeName: () => '',
        listCoupons: async () => ({ data: [], total: 0 }),
        activateCode: (code) => {
          state.activatedCode = code;
          return new Promise((resolve) => {
            state.releaseActivation = () => resolve({ id: 'cert-' + code });
          });
        },
        create: async (data) => { state.created = data; return { id: 'new-shop' }; },
        save: async () => {},
      };
      const mocks = {
        shop: svc,
        nav: { openPage: async () => null, onInit: noop, emitBack: noop },
        util: { toast: noop },
        env: { isQy: () => false },
        lib: { R: {}, isAdmin: async () => true, pickStaffs: async () => null },
      };
      const fakeWx = {
        showLoading: noop, hideLoading: noop, showModal: noop,
        nextTick: (fn) => fn && fn(), pageScrollTo: noop,
        navigateBack: noop, navigateTo: noop,
      };

      let definition;
      const register = (v) => { definition = v; };
      const local = { exports: {} };
      sources.shopEdit(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);

      const page = Object.assign({}, definition, {
        data: JSON.parse(JSON.stringify(definition.data)),
        setData(patch) {
          for (const key of Object.keys(patch)) {
            const parts = key.split('.');
            let target = this.data;
            for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
            target[parts[parts.length - 1]] = patch[key];
          }
        },
      });
      page.id = '';
      page.shop = { type: 'SHOP', location: {}, metadata: {} };
      page.setData({
        state: 'ready',
        form: {
          name: '验证门店', phone: '13800000000',
          location: { address: '验证地址', longitude: '120.1', latitude: '30.2' },
          couponCode: 'A', metadata: {},
        },
        cover: ['mock-cover-url'],
        codes: [{ code: 'A' }, { code: 'B' }],
      });

      const submit = page.onSubmit();
      let switchedCode = page.data.form.couponCode;
      if (switchDuringPending) {
        // 走真实 onCodePick 路径，在核销未返回时切换到激活码 B
        page.onCodePick({ currentTarget: { dataset: { i: 1 } } });
        switchedCode = page.data.form.couponCode;
      }
      state.releaseActivation();
      return submit.then(() => ({
        activatedCode: state.activatedCode,
        switchedCode,
        submittedCode: state.created && state.created.couponCode,
        certId: state.created && state.created.metadata && state.created.metadata.certId,
        createdExists: !!state.created,
      }));
    }

    const baseline = await run(false);
    const raced = await run(true);
    // 正常：未切换时 A 与 cert-A 一致；异常：切换后仍应保持一致（提交锁定）或不允许切换
    const baselineOk = baseline.createdExists && baseline.submittedCode === 'A' && baseline.certId === 'cert-A';
    const raceConsistent = raced.createdExists && raced.submittedCode === raced.certId.replace(/^cert-/, '');
    return {
      baseline,
      raced,
      baselineOk,
      raceConsistent,
      pass: baselineOk && raceConsistent,
    };
  })();
}
