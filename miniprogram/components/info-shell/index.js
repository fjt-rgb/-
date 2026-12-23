/**
 * 模块首页 / 详情外壳（原 taro-base components/InfoPage，铺位 / 门店共用）
 * 品牌色自定义头 + 头卡（图标、标题、描述、小程序码、「…」）+「创建一个 X」+ 内容插槽 + 底部图片 Tab + 小程序码浮层
 * properties:
 *   tabs: [{title, icon, selectedIcon}]  底部 Tab；current 当前下标
 *   hero: 是否显示头卡；heroIcon / heroTitle / heroDesc
 *   fixedHead: 头部（返回键）固定在顶部不随页面滚动，复刻原 InfoPage 的 fixed pageHeader；默认固定，传 false 可关闭
 *   qrCustom: 为 true 时显示二维码图标但点击只触发 qrtap，由页面自行处理
 *   qrcode: 小程序码页面路径（含 query），有值显示二维码图标；qrName 浮层标题前缀（如「门店」→「门店码」）
 *   more: 显示头卡右上「…」，点按触发 more
 *   createText: 「创建一个 X」的 X，空不显示；点按触发 create
 * events: tab{index} · create · more · herotap（heroArrow 时点标题）
 */
const { request } = require('../../utils/request');
const { XC_BASE } = require('../../services/api');
const { APPID } = require('../../config/index');

Component({
  options: { multipleSlots: true },
  properties: {
    title: String,
    // 原 InfoPage 默认橙色 #ff7007（模块首页）；详情页原来传 backColor 为主色 → theme="brand"
    theme: { type: String, value: 'sub' },
    tabs: { type: Array, value: [] },
    current: { type: Number, value: 0 },
    hero: Boolean,
    fixedHead: { type: Boolean, value: true },
    heroIcon: String,
    heroTitle: String,
    heroDesc: String,
    /** 头卡标题后显示箭头，点标题触发 herotap（如标签详情看属性） */
    heroArrow: Boolean,
    qrcode: String,
    qrName: String,
    qrCustom: Boolean,
    more: Boolean,
    createText: String,
    createIcon: String,
  },
  data: { qrShow: false, qrUrl: '', qrLoading: false, statusH: 20, navH: 44, headH: 64 },
  lifetimes: {
    attached() {
      // 原 InfoPage 头高 10vh；不低于状态栏 + 胶囊行
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH, headH: Math.max(statusH + navH, Math.round(win.windowHeight * 0.1)) });
    },
  },
  methods: {
    onTab(e) {
      const index = Number(e.currentTarget.dataset.i);
      if (index !== this.data.current) this.triggerEvent('tab', { index });
    },
    onBack() {
      if (getCurrentPages().length > 1) wx.navigateBack();
      else wx.reLaunch({ url: '/pages/page-tabBar/index' });
    },
    onCreate() { this.triggerEvent('create'); },
    onMore() { this.triggerEvent('more'); },
    onHeroTap() { if (this.data.heroArrow) this.triggerEvent('herotap'); },
    async onQr() {
      if (this.data.qrCustom) { this.triggerEvent('qrtap'); return; }
      this.setData({ qrShow: true });
      if (this.data.qrUrl && this._qrPath === this.data.qrcode) return;
      this.setData({ qrLoading: true });
      try {
        const [page, query = ''] = this.data.qrcode.split('?');
        const res = await request({ url: `${XC_BASE}/miniapps/${APPID}/qr-codes/unlimit`, method: 'POST', data: { page, query, thirdAppId: APPID } });
        this._qrPath = this.data.qrcode;
        this.setData({ qrUrl: (res.data && res.data.url) || '' });
      } catch (e) { /* 请求层已提示 */ } finally {
        this.setData({ qrLoading: false });
      }
    },
    onQrClose() { this.setData({ qrShow: false }); },
    noop() {},
    onSave() {
      const url = this.data.qrUrl;
      if (!url) return;
      wx.showLoading({ title: '保存中' });
      wx.getImageInfo({
        src: url,
        success: (r) => wx.saveImageToPhotosAlbum({
          filePath: r.path,
          success: () => { wx.hideLoading(); wx.showToast({ title: '保存成功！' }); },
          fail: () => {
            wx.hideLoading();
            wx.showModal({ title: '提示', content: '图片保存失败，请检查企业微信的相册和存储权限', showCancel: false, confirmText: '知道了' });
          },
        }),
        fail: () => { wx.hideLoading(); wx.showToast({ title: '图片加载失败', icon: 'none' }); },
      });
    },
  },
});
