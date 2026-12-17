/**
 * 新建 / 编辑互联活动（原 subpages/connect/connect-edit）
 * 重构：保存 loading 防重复；init=true（首页首次进入）保存后补写 initApp 并 navigateBack（原 switchTab 到非 tabBar 页失败）；
 * 忽略传入的 type；标题统一「新建互联活动 / 编辑互联活动」（C12）。
 */
const svc = require('../../../services/connect');
const { byLayout, splitRoles, toEditBlocks, toMedia } = require('../utils');
const { getSellerInfo } = require('../../../utils/seller');
const { toast } = require('../../../utils/util');
const { APPID } = require('../../../config/index');
const KEYS = require('../../../utils/storage-keys');

Page({
  data: {
    id: '', init: false,
    form: { name: '', marketShopId: '', guideCatalogId: '', cover: [], partnerRoles: [], customerRoles: [], introduction: [] },
    shops: [], shopName: '', contentCatalogs: [], guideName: '',
    catalogOption: [], catalogShow: false, activeCatalogs: [],
    roleShow: false, roleType: 'partner', roleInput: '', roleAdding: false,
    saving: false, state: 'loading',
  },

  onLoad(q) {
    const id = q.id || '';
    this.setData({ id, init: q.init === 'true' });
    wx.setNavigationBarTitle({ title: id ? '编辑互联活动' : '新建互联活动' });
    this.load();
  },

  async load() {
    try {
      const [shopRes, cRes, spaceCatRes] = await Promise.all([
        svc.listShops().catch(() => ({ data: [] })),
        svc.listCatalogs('CONTENT').catch(() => ({ data: [] })),
        svc.listCatalogs('CONNECT_SPACE'),
      ]);
      const catalogOption = (spaceCatRes.data || []).map((c) => ({ id: c.id, name: c.name, active: false }))
        .concat([{ id: 'default', name: '未分类', active: !this.data.id }]);
      this.setData({ shops: shopRes.data || [], contentCatalogs: cRes.data || [], catalogOption });
      if (this.data.id) {
        const res = await svc.getActivityForEdit(this.data.id);
        const a = res.data || {};
        this.raw = a;
        const md = a.metadata || {};
        const layout = byLayout(a.media);
        const original = a.catalogs || [];
        const catIds = original.map((item) => item.id);
        const missing = original.filter((item) => !catalogOption.some((option) => option.id === item.id));
        this.setData({
          form: {
            name: a.name || '',
            marketShopId: md.marketShopId || '',
            guideCatalogId: md.guideCatalogId || '',
            cover: (layout.COVER || []).map((m) => m.url),
            partnerRoles: splitRoles(md.partnerRole),
            customerRoles: splitRoles(md.customerRole),
            introduction: toEditBlocks((layout.INTRODUCTION || []).concat(layout.DETAIL || [])),
          },
          catalogOption: catalogOption.concat(missing).map((item) => ({ ...item, active: catIds.includes(item.id) })),
        });
      } else {
        this.setData({ 'form.introduction': [{ type: 'DOCUMENT', text: '', url: [] }] });
      }
      this.syncNames();
      this.setData({ state: 'ready' });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },

  syncNames() {
    const { shops, contentCatalogs, form, catalogOption } = this.data;
    const shop = shops.find((s) => s.id === form.marketShopId);
    const guide = contentCatalogs.find((c) => c.id === form.guideCatalogId);
    this.setData({
      shopName: (shop && shop.name) || '',
      guideName: (guide && guide.name) || '',
      activeCatalogs: catalogOption.filter((c) => c.active),
    });
  },

  onName(e) { this.setData({ 'form.name': e.detail.value }); },
  onShop(e) { this.setData({ 'form.marketShopId': (this.data.shops[Number(e.detail.value)] || {}).id || '' }); this.syncNames(); },
  onGuide(e) { this.setData({ 'form.guideCatalogId': (this.data.contentCatalogs[Number(e.detail.value)] || {}).id || '' }); this.syncNames(); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value }); },
  onIntro(e) { this.setData({ 'form.introduction': e.detail.value }); },

  openCatalog() { this.setData({ catalogShow: true }); },
  closeCatalog() { this.setData({ catalogShow: false }); this.syncNames(); },
  toggleCatalog(e) {
    const i = e.currentTarget.dataset.i;
    this.setData({ [`catalogOption[${i}].active`]: !this.data.catalogOption[i].active });
  },

  /* 角色编辑浮层 */
  openRole(e) { this.setData({ roleShow: true, roleType: e.currentTarget.dataset.type, roleAdding: false, roleInput: '' }); },
  closeRole() { this.setData({ roleShow: false }); },
  removeRole(e) {
    const key = this.data.roleType === 'partner' ? 'partnerRoles' : 'customerRoles';
    const list = this.data.form[key].slice();
    list.splice(e.currentTarget.dataset.i, 1);
    this.setData({ [`form.${key}`]: list });
  },
  startAddRole() { this.setData({ roleAdding: true, roleInput: '' }); },
  onRoleInput(e) { this.setData({ roleInput: e.detail.value }); },
  saveRole() {
    const v = (this.data.roleInput || '').trim().replace(/,/g, '，');
    if (!v) { toast('请输入角色名称'); return; }
    const key = this.data.roleType === 'partner' ? 'partnerRoles' : 'customerRoles';
    const all = this.data.form.partnerRoles.concat(this.data.form.customerRoles);
    if (all.includes(v)) { toast('角色已存在'); return; }
    this.setData({ [`form.${key}`]: this.data.form[key].concat(v), roleAdding: false, roleInput: '' });
  },

  onCancel() { wx.navigateBack(); },

  async onSave() {
    const { form, id, catalogOption, saving, init } = this.data;
    if (saving || this.data.state !== 'ready') return;
    if (!/\S/.test(form.name)) { toast('名称不能为空'); return; }
    if (!form.cover.length) { toast('请上传封面'); return; }
    if (!form.partnerRoles.length) { toast('请编辑伙伴角色'); return; }
    if (!form.customerRoles.length) { toast('请编辑客户角色'); return; }
    const base = id ? { ...this.raw } : {};
    const metadata = {
      ...(base.metadata || {}),
      guideCatalogId: form.guideCatalogId || '',
      marketShopId: form.marketShopId || '',
      partnerRole: form.partnerRoles.join(','),
      customerRole: form.customerRoles.join(','),
    };
    const otherMedia = (base.media || []).filter((m) => m.layout !== 'COVER' && m.layout !== 'INTRODUCTION' && m.layout !== 'DETAIL');
    const data = {
      ...base,
      name: form.name.trim(),
      type: 'CONNECT_SPACE',
      catalogs: catalogOption.filter((c) => c.active).map((c) => ({ id: c.id, name: c.name })),
      metadata,
      media: toMedia(form.introduction).concat(form.cover.map((url) => ({ url, type: 'IMAGE', layout: 'COVER' })), otherMedia),
    };
    this.setData({ saving: true });
    try {
      if (id) await svc.updateActivity(data);
      else await svc.createActivity(data);
      if (init) await this.markInit();
      toast('保存成功', 'success');
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', { id });
      setTimeout(() => wx.navigateBack({ fail: () => wx.reLaunch({ url: '/pages/page-tabBar/index' }) }), 800);
    } catch (e) {
      this.setData({ saving: false });
    }
  },

  /** 首次进入：本小程序不在 initApp 里则补写（首页弹窗已写时跳过） */
  async markInit() {
    try {
      const seller = await getSellerInfo(true);
      let list = [];
      try { list = JSON.parse((seller.metadata && seller.metadata.initApp) || '[]'); } catch (e) { list = []; }
      if (list.some((a) => a.appId === APPID)) return;
      await svc.markInitApp(seller.id, list.concat({ appId: APPID, createTime: Date.now(), account: wx.getStorageSync(KEYS.ACCOUNT) }));
    } catch (e) { /* 标记失败不影响保存结果 */ }
  },

  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
