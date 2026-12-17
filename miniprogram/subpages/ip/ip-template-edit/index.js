/**
 * 门店号模板新建 / 编辑（原 subpages/ip/ip-template-edit?id=）
 * Tab 门店号模板：名称、图标、分组、非好友 / 好友展示页（① 背景图 ② 前往设置 → 热区设计器）；Tab 欢迎语：welcomeModel
 * 发布：生成两页前置页 HTML，body / metadata 结构与 PC、H5 约定保持一致
 * 版式复刻原版：品牌色头、粗体名称输入、两展示页并排步骤
 * 重构：新建标题「新建模板」；设计数据走分包单例 store；有改动时返回确认
 */
const ip = require('../../../services/ip');
const { openPage, go } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { upload } = require('../../../utils/upload');
const U = require('../utils');
const store = require('../store');

const PAGES = [{ key: 'strangerConfig', title: '非好友展示页' }, { key: 'friendConfig', title: '好友展示页' }];

Page({
  data: {
    navTitle: '新建模板', navH: 64, id: '', tab: 0, state: 'ready', saving: false,
    title: '', icon: '', iconUrl: '', catalog: { ...U.DEFAULT_TEMPLATE_CATALOG },
    welcome: U.newWelcome(), wErrors: {}, pages: PAGES, bg: { strangerConfig: '', friendConfig: '' },
    icons: U.TEMPLATE_ICONS, iconShow: false,
  },
  onLoad(q) {
    const id = q.id || '';
    this.setData({ id });
    this.setData({ navTitle: id ? '编辑模板' : '新建模板' });
    store.init(null);
    this.unsub = store.subscribe((s) => this.syncBg(s));
    if (id) this.load();
  },
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  onUnload() { if (this.unsub) this.unsub(); },
  syncBg(s) {
    const st = s || store.get();
    this.setData({ bg: { strangerConfig: st.strangerConfig.backgroundImage || '', friendConfig: st.friendConfig.backgroundImage || '' } });
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data } = await ip.contents.get(this.data.id);
      this.raw = data;
      const m = data.metadata || {};
      store.init(U.json(m.YipDesignConfig, null));
      this.setData({
        state: 'ready',
        title: data.title || '',
        icon: m.YipTemplateIcon || '',
        iconUrl: m.YipTemplateIconUrl || U.iconUrl(m.YipTemplateIcon),
        catalog: (data.catalogs || [])[0] || { ...U.DEFAULT_TEMPLATE_CATALOG },
        welcome: { ...U.newWelcome(), ...(U.json(m.welcomeModel, {}) || {}) },
      });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  touch(patch) {
    if (!this.dirty) { this.dirty = true; if (wx.enableAlertBeforeUnload) wx.enableAlertBeforeUnload({ message: '修改尚未保存，确定离开吗？' }); }
    if (patch) this.setData(patch);
  },

  onTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.i) }); },
  onTitle(e) { this.touch({ title: e.detail.value }); },
  onIconOpen() { this.setData({ iconShow: true }); },
  onIconClose() { this.setData({ iconShow: false }); },
  onIcon(e) { const it = this.data.icons[e.currentTarget.dataset.i]; this.touch({ icon: it.name, iconUrl: it.url, iconShow: false }); },
  async onCatalog() {
    const r = await openPage(`/subpages/ip/pick-list/index?kind=templateGroup&selected=${this.data.catalog.id}`).catch(() => null);
    if (r) this.touch({ catalog: r.clear ? { ...U.DEFAULT_TEMPLATE_CATALOG } : { id: r.id, name: r.name } });
  },
  onWelcome(e) { this.touch({ welcome: e.detail.value, wErrors: {} }); },

  async onBg(e) {
    const page = e.currentTarget.dataset.k;
    const r = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
    if (!r) return;
    const path = r.tempFiles[0].tempFilePath;
    wx.showLoading({ title: '上传中', mask: true });
    try {
      const info = await wx.getImageInfo({ src: path });
      const url = await upload(path);
      store.patch(page, { backgroundImage: url, backgroundImageWidth: info.width, backgroundImageHeight: info.height });
      this.touch();
    } catch (err) { toast('上传失败'); }
    wx.hideLoading();
  },
  onBgDel(e) { store.patch(e.currentTarget.dataset.k, { backgroundImage: '', backgroundImageWidth: '', backgroundImageHeight: '' }); this.touch(); },
  onBgPreview(e) { const u = this.data.bg[e.currentTarget.dataset.k]; if (u) wx.previewImage({ urls: [u] }); },
  onDesign(e) {
    const { bg } = this.data;
    if (!bg.friendConfig) { toast('请先上传好友背景图'); return; }
    if (!bg.strangerConfig) { toast('请先上传非好友背景图'); return; }
    store.setPage(e.currentTarget.dataset.k);
    this.touch();
    go('/subpages/ip/ip-template-design/index');
  },

  onMore() {
    wx.showActionSheet({
      itemList: ['删除'],
      success: () => wx.showModal({
        title: '提示', content: '请确认是否删除', confirmText: '确认删除', confirmColor: '#ff7875',
        success: async (r) => {
          if (!r.confirm) return;
          try {
            await ip.contents.remove(this.data.id);
            toast('操作成功');
            this.dirty = false;
            if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
            setTimeout(() => wx.navigateBack({ delta: getCurrentPages().length > 2 ? 2 : 1 }), 600);
          } catch (e) { /* 请求层已提示 */ }
        },
      }),
    });
  },

  validate() {
    const { bg, title, welcome: w } = this.data;
    const weapp = w.tableType === 'platformWeapp';
    const rules = [
      [!bg.friendConfig, '请先上传好友背景图', 0],
      [!bg.strangerConfig, '请先上传非好友背景图', 0],
      [!title.trim(), '请填写模板名称', 0],
      [!w.welcomeMsgContent, '请填写欢迎语模版', 1, 'welcomeMsgContent'],
      [!w.tableUrlTitle, '请填写欢迎语标题', 1, 'tableUrlTitle'],
      [!weapp && !w.tableLink, '请填写链接地址', 1, 'tableLink'],
      [weapp && !w.tableAppId, '请输入小程序ID', 1, 'tableAppId'],
      [weapp && !w.tableOriginalId, '请输入小程序原始ID', 1, 'tableOriginalId'],
      [weapp && !w.tablePath, '请输入小程序路径', 1, 'tablePath'],
    ];
    const bad = rules.find((r) => r[0]);
    if (!bad) return true;
    toast(bad[1]);
    this.setData({ tab: bad[2], wErrors: bad[3] ? { [bad[3]]: true } : {} });
    return false;
  },
  async onPublish() {
    if (this.data.saving || !this.validate()) return;
    const s = store.get();
    const { id, title, icon, iconUrl, catalog, welcome } = this.data;
    const html = (U.buildPageHtml(s.friendConfig, 'friendConfig') + U.buildPageHtml(s.strangerConfig, 'strangerConfig')).replace(/\n/g, '');
    const formData = { id, title: title.trim(), icon, catalog, welcomeModel: welcome };
    const body = {
      ...(this.raw || {}),
      id: id || undefined,
      title: title.trim(), type: 'SHOP_PAGE', status: 'PUBLISHED', bodyFormat: 'HTML', catalogs: [catalog],
      body: JSON.stringify({ json: { background: '', backgroundColor: '#000', hideGuide: true, oss: false, list: [] }, html }),
      metadata: {
        ...((this.raw && this.raw.metadata) || {}),
        welcomeModel: JSON.stringify(welcome),
        YipTemplateIcon: icon, YipTemplateIconUrl: iconUrl,
        YipDesignConfig: JSON.stringify({ friendConfig: s.friendConfig, strangerConfig: s.strangerConfig }),
        formData: JSON.stringify(formData),
      },
    };
    this.setData({ saving: true });
    wx.showLoading({ title: '发布中', mask: true });
    try {
      if (id) await ip.contents.update(body, { silent: true }); else await ip.contents.create(body, { silent: true, retryOnTimeout: false });
      wx.hideLoading();
      toast('操作成功');
      this.dirty = false;
      if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) {
      wx.hideLoading();
      this.setData({ saving: false });
      toast('发布失败，请稍后重试');
    }
  },
  async onCancel() {
    if (this.dirty && !(await confirm('修改尚未保存，确定离开吗？'))) return;
    if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.reLaunch({ url: '/pages/page-tabBar/index' });
  },
  noop() {},
});
