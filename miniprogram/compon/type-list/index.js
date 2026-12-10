/**
 * 类型列表（合并 src/compon/list/template-list 管理版 与 taro-base compon/list/select-type-list 选择版；type-base-list 的筛选能力并入）
 * mode=manage：按分类管理某模块的类型；点类型 → type-form 预览；新增分类 → catalog-list；新增类型 → type-form 编辑
 * mode=pick：宫格选类型，跳调用方创建页并经 init 交出类型详情
 * 打开方：openPage('/compon/type-list/index?mode=manage&type=SHOP_TYPE_MANAGE', {extraGroups, gotoUrl, basicForm, ruleForm})
 */
const { onInit, openPage } = require('../../utils/nav');
const { toast } = require('../../utils/util');
const svc = require('../../services/common');
const { withQuery, typeLogo } = require('../_lib/util');

const TITLES = {
  IP_TYPE_MANAGE: '门店号', SHOP_TYPE_MANAGE: '门店', CUSTOMET_TYPE_PATTERN: '客户', EQUIPMENT_TEMPLATE_TYPE: '设备',
  GOODS_TYPE_MANAGE: '商品', CONTENT_TYPE_MANAGE: '内容库', STREAM_TYPE_MANAGE: '上下游', STREAM_SELLER_TYPE_MANAGE: '商家',
  TASK_TYPE_MANAGE: '任务', PLAN_TYPE_MANAGE: '计划', FILE_TYPE_MANAGE: '素材', FILE_TYPETWO_MANAGE: '素材',
  POI_TYPE_MANAGE: '点位', POB_TYPE_MANAGE: '商业体', COUPONS_TYPE_MANAGE: '卡券', ACTIVITYS_TYPE_MANAGE: '接龙',
};

Page({
  data: { mode: 'manage', type: '', groups: [], state: 'loading' },

  onLoad(q) {
    const mode = q.mode === 'pick' ? 'pick' : 'manage';
    const type = q.type || '';
    this.setData({ mode, type });
    wx.setNavigationBarTitle({ title: mode === 'pick' ? (q.headTitle ? decodeURIComponent(q.headTitle) : '选择类型') : `${TITLES[type] || ''}类型列表` });
    // 原版：管理页白色导航，选择页品牌色导航
    if (mode === 'pick') wx.setNavigationBarColor({ frontColor: '#ffffff', backgroundColor: '#13c2c2' });
    this.init = {};
    let loaded = false;
    onInit(this, (init = {}) => {
      // 兼容原 OtherTypeList {list} / BasicTypeForm {data, gotoUrl}
      this.init = { ...init, extraGroups: init.extraGroups || init.list || init.data || [] };
      if (loaded) this.load();
    });
    loaded = true;
    this.load();
  },

  onShow() {
    // 子页（type-form / catalog-list）回传 saved 后再刷新
    if (this.dirty) { this.dirty = false; this.load(); }
  },
  onPullDownRefresh() { this.load(); },

  async load() {
    const seq = (this.seq || 0) + 1;
    this.seq = seq;
    if (!this.data.groups.length) this.setData({ state: 'loading' });
    const { type } = this.data;
    const fetch = (catalogId) => svc.allContents({ type, catalogId, status: 'PUBLISHED' }, { silent: true }).then((r) => r.data || []);
    try {
      const extra = (this.init.extraGroups || []).map((g) => ({ ...g, preset: true, data_list: (g.data_list || []).map((i) => ({ ...i, preset: true })) }));
      const { data: cats } = await svc.allCatalogs(type);
      const own = (cats || []).concat([{ name: '未分类', id: 'default' }]).map((c) => ({ ...c, data_list: [] }));
      const all = extra.concat(own);
      const lists = await Promise.all(all.map((g) => (g.id ? fetch(g.id) : Promise.resolve([]))));
      if (seq !== this.seq) return;
      const groups = all.map((g, i) => ({
        id: g.id, name: g.name, sys: !!g.sys,
        items: g.data_list.concat(lists[i]).map((it) => ({ ...it, logo: typeLogo(it) })),
      })).filter((g) => g.items.length);
      this.groups = groups;
      this.setData({ groups, state: groups.length ? 'ready' : 'empty' });
    } catch (e) {
      if (seq === this.seq) this.setData({ state: this.data.groups.length ? 'ready' : 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },

  item(e) { const { g, i } = e.currentTarget.dataset; return this.data.groups[g].items[i]; },

  /** 打开子页并在其回传 saved 时标记刷新 */
  openChild(url, init) {
    wx.navigateTo({
      url,
      events: { saved: () => { this.dirty = true; } },
      success: (res) => { if (res.eventChannel && init) res.eventChannel.emit('init', init); },
    });
  },

  /* ---------- manage ---------- */
  onAddCatalog() {
    const presets = (this.init.extraGroups || []).map((g) => ({ id: g.id, name: g.name }));
    this.openChild(`/compon/catalog-list/index?type=${this.data.type}`, { presets });
  },
  onView(e) {
    const it = this.item(e);
    const { basicForm, ruleForm, extraGroups } = this.init;
    // 预置类型（调用方常量）不在服务端，整对象交给预览页；其余只传 id 由预览页自取
    const url = withQuery('/compon/type-form/index', { mode: 'view', id: it.preset ? '' : it.id, type: this.data.type });
    this.openChild(url, { preset: it.preset ? it : null, basicForm, ruleForm, extraGroups });
  },
  onAddType() {
    this.openChild(`/compon/type-form/index?mode=edit&type=${this.data.type}`, { extraGroups: this.init.extraGroups });
  },
  onCancel() { wx.navigateBack(); },

  /* ---------- pick ---------- */
  onPick(e) {
    const it = this.item(e);
    if (it.disabled) { toast('该类型待开放'); return; }
    const base = it.url || this.init.gotoUrl;
    if (!base) { toast('未配置路径信息'); return; }
    // 原 setBackInfo("typeDetail")：改为经 init 交给创建页
    openPage(withQuery(base, { type: it.id }), it).catch(() => {});
  },
});
