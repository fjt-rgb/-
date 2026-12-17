/**
 * 修改门店名称导致其他数据被覆盖（issues 123，修改门店 Update）
 *
 * 两客户端共享同一后端 store：
 *  - 客户端 A：打开编辑页后停留在编辑页（持有旧快照），不保存
 *  - 客户端 B：打开同一门店，新增成员 + 修改裂变群链接，保存成功
 *  - 客户端 A：仅修改门店名称，其余不动，保存
 *  - 复核：成员数与裂变群链接应保持 B 修改后的结果
 *
 * 正确结果：门店名称=新名称，成员=2人（含 m2），裂变群链接=新链接
 * 错误结果：A 保存后成员回退为 1 人、裂变群链接回退为旧链接
 *
 * 说明：源码级隔离测试，使用真实 classify.merge / fields / withMeta 逻辑与模拟后端；
 *       不等同于页面或真实后端验收。
 */
function verify123() {
  return (async () => {
    const noop = () => {};
    const clone = (v) => JSON.parse(JSON.stringify(v));

    const mocks = {
      // services/shop.js 的模块级依赖（仅需满足加载，不触发真实网络）
      request: {
        request: async () => ({ data: {} }),
        createService: () => ({ get(){}, getList(){}, getAll(){}, post(){}, put(){}, delete(){} }),
      },
      api: {
        SC_API: { shop:'shops', tags:'tags', catalog:'catalogs', configs:'configs', coupon:'coupons', couponsPlatform:'cps', staffs:'staffs', footprints:'footprints', activity:'activities' },
        BC_API: { tag:'tags', configs:'bc-configs' },
        CC_API: { contents:'contents' },
        SC_BASE: 'sc', XC_BASE: 'xc',
      },
      login: { getSellerIdSync: () => 'seller1' },
      seller: { getStaffPosition: async () => 'ADMIN' },
      index: { APPID: 'appid' },
      // shop-edit/index.js 的依赖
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

    function mount(factory) {
      let definition;
      const register = (v) => { definition = v; };
      const local = { exports: {} };
      factory(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
      if (!definition) return local.exports;
      return {
        ...definition, ...(definition.methods || {}),
        data: clone(definition.data),
        setData(patch) {
          for (const key of Object.keys(patch)) {
            const parts = key.split('.');
            let target = this.data;
            for (let i = 0; i < parts.length - 1; i++) target = target[parts[i]];
            target[parts[parts.length - 1]] = patch[key];
          }
        },
      };
    }

    // 真实 shop 服务：保留真实 classify.merge / parseJSON / STATUS_NAME 行为
    const realSvc = mount(sources.shop);
    let db = {
      id: 'shop1', type: 'SHOP', name: '测试门店', phone: '13800000000',
      description: '', contactName: '',
      location: { address: '测试地址', province: '省', city: '市', area: '区', longitude: '120.1', latitude: '30.2' },
      media: [{ layout: 'COVER', type: 'IMAGE', order: 0, url: 'cover.png' }],
      wxEmployees: [{ id: 'm1', name: '成员1' }],
      wxStaffs: [{ id: 'm1', name: '成员1' }],
      tags: [], customTags: [], control_list: [],
      metadata: { groupLink: '旧链接', thirdShopCode: '' },
    };
    // 用共享 store 替换真实 get / update；save 内部仍调用 api.get → patch → api.update
    realSvc.get = async () => ({ data: clone(db) });
    realSvc.update = async (data) => { db = clone(data); return { data: db }; };
    realSvc.types = async () => [{ type: 'SHOP', name: '实体店铺' }];
    realSvc.listCoupons = async () => ({ data: [], total: 0 });
    realSvc.activateCode = async (code) => ({ id: 'cert-' + code });
    mocks.shop = realSvc;

    function client() {
      const p = mount(sources.page);
      p.id = 'shop1'; p.type = 'SHOP'; p.fixSellerId = ''; p.from = '';
      p.setData({ id: 'shop1', title: '编辑门店' });
      return p;
    }

    const A = client();
    const B = client();
    await A.load();
    await B.load();

    // 客户端 B：新增成员 m2 + 修改裂变群链接，保存成功
    B.data.members = clone(B.data.members).concat([{ id: 'm2', name: '成员2' }]);
    B.setData({ 'form.metadata.groupLink': '新链接' });
    await B.onSubmit();
    const afterB = {
      members: db.wxEmployees.map((m) => m.id),
      groupLink: db.metadata.groupLink,
    };

    // 客户端 A：只改门店名称（其余仍是打开时的旧快照），保存
    A.setData({ 'form.name': '测试门店新名称' });
    await A.onSubmit();

    const final = {
      name: db.name,
      members: db.wxEmployees.map((m) => m.id),
      groupLink: db.metadata.groupLink,
    };
    const nameOk = final.name === '测试门店新名称';
    const membersOk = final.members.length === 2 && final.members.indexOf('m2') >= 0;
    const groupLinkOk = final.groupLink === '新链接';
    return {
      afterB,
      final,
      nameOk, membersOk, groupLinkOk,
      pass: nameOk && membersOk && groupLinkOk,
    };
  })();
}
