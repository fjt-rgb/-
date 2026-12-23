/**
 * 门店号 / 渠道码详情（原 subpages/ip/ip-detail?id=&code=）：门店号 Tab（头卡、客服、数据、备用员工、内容演示、标签、动态）· 管理 Tab（开关与各项设置）
 * 重构：统一品牌色；数据卡按原版恢复，接口确定前显示「—」（B1，原版写死 0）；修改串行 + 遮罩，失败回弹（重新拉取）；选模板统一 parseWelcome；
 * 海报 / 桌贴由所选模板生成；标签卡「门店号标签」；动态 targetType=VINCI_SC_PLACE（D19）；扫码演示取模板二维码热区，取不到不画；
 * 欢迎语演示替换昵称；备用员工 ⊖ 进入删除态；码浮层与保存同一张 posterQrCode，去掉无动作按钮
 */
const ip = require('../../../services/ip');
const staffSvc = require('../../../services/staff');
const { openPage, go } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');
const { isQy, openDataOk } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const U = require('../utils');

const CDN = 'https://fbbc.cdn.bcebos.com/20240219';

Page({
  data: {
    code: 'preQrCode', label: '门店号', state: 'loading', tab: 0, demoTab: 0,
    tabs: [
      { title: '门店号', icon: `${CDN}/74f62308f18c4b8ab48a2b3772072abe.png`, selectedIcon: `${CDN}/5070be7d9cbe4f4a82df4dfd03a1b431.png` },
      { title: '管理', icon: `${CDN}/05668abea31142059e3b0d86fcb4960e.png`, selectedIcon: `${CDN}/3dbf55597cb4425cb7b0f609cfe6008b.png` },
    ],
    v: null, icons: U.ICONS, demoBg: U.DEMO_BG, qrSample: U.QR_SAMPLE, overlay: null, colW: 150,
    trends: [], trendsLoading: true, trendsError: false,
    backupDel: false, qrShow: false, qy: isQy(), openName: openDataOk(), corpid: '',
    backupAvatars: {}, backupNames: {},
  },

  onLoad(q) {
    this.id = q.id;
    const code = q.code === 'qrCode' ? 'qrCode' : 'preQrCode';
    const label = code === 'qrCode' ? '渠道码' : '门店号';
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    const r = win.windowWidth / 750;
    this.setData({ code, label, corpid: getSellerIdSync() || '', colW: Math.floor((win.windowWidth - 162 * r) / 2) });
    this.queue = Promise.resolve();
    this.load();
    this.loadTrends();
  },
  onPullDownRefresh() { Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.data.v) this.setData({ state: 'loading' });
    try {
      const { data } = await ip.places.get(this.id, { silent: true });
      if (!data || !data.id) { this.setData({ state: 'missing' }); return; }
      this.raw = data;
      this.contact = U.contactOf(data);
      this.render();
      this.loadTemplate();
      this.fillBackups();
    } catch (e) {
      this.setData({ state: this.data.v ? 'ready' : 'error', err: '加载失败，请检查网络后重试' });
    }
  },
  render() {
    const p = this.raw;
    const c = this.contact;
    const m = p.metadata || {};
    const pf = c.preFilter || {};
    const poster = U.json(m.poster, {}) || {};
    const sticker = U.json(m.tableStickers, {}) || {};
    const ipTags = (p.tags || []).filter((t) => !t.metadata || !t.metadata.code || U.isIpTag(t));
    const welMsg = c.welMsg || {};
    this.setData({
      state: 'ready',
      v: {
        name: p.name || '',
        qr: U.displayQr(m, this.data.code),
        posterQr: this.data.code === 'qrCode' ? U.displayQr(m, this.data.code) : m.posterQrCode || m.preQrCode || '',
        shop: (p.shop && p.shop.name) || '未绑定门店',
        created: formatDate(p.createdTime),
        staff: m.staffWxUserid || (c.owners || [])[0] || '',
        staffName: (U.json(m.customerService, null) || {}).name || '',
        staffAvatar: (U.json(m.customerService, null) || {}).avatar || '',
        aggregate: c.aggregateH5Valid !== 0,
        preH5: c.preH5Valid !== 0,
        skip: c.skipRelate !== 0 && c.skipRelate !== undefined,
        openFilter: !!pf.openFilter,
        backups: pf.filterUserIds || [],
        tags: ipTags,
        tagText: ipTags.length ? ipTags.map((t) => t.name).join('、') : '未设置',
        pushApp: (U.PUSH_APP.find((x) => x.id === c.pushApp) || { name: '未设置' }).name, // 原版未设置时显示「未设置」
        pushAppId: c.pushApp || 0,
        catalog: (p.catalog && p.catalog.id !== 'default' && p.catalog.name) || '未设置',
        catalogId: (p.catalog && p.catalog.id) || '',
        templateId: m.wx_table_content_id || '',
        templateTitle: this.data.v && this.data.v.templateId === m.wx_table_content_id ? this.data.v.templateTitle : '',
        posterId: poster.id || 'default',
        posterTitle: poster.id ? poster.title : '未设置',
        stickerId: sticker.id || 'default',
        stickerTitle: sticker.id ? sticker.title : '未设置',
        welContent: welMsg.content || '',
        welAtts: welMsg.attachments || [],
      },
    });
    this.fillStaffName();
  },

  /** 客服姓名：已存的 customerService.name 优先；否则按 userid 查员工档案补（开放数据在开发者工具不渲染） */
  async fillStaffName() {
    const v = this.data.v;
    if (!v || !v.staff || v.staffName) return;
    try {
      const map = await staffSvc.profiles([v.staff]);
      const p = map && map[v.staff];
      if (!p || (!p.name && !p.avatar)) return;
      if (!this.data.v || this.data.v.staff !== v.staff) return;
      this.setData({
        'v.staffName': this.data.v.staffName || p.name || '',
        'v.staffAvatar': this.data.v.staffAvatar || p.avatar || '',
      });
    } catch (e) { /* 档案取不到不影响详情 */ }
  },
  /** 备用员工头像：档案接口兜底（ww-open-data 在开发者工具不渲染，头像默认图无信息） */
  async fillBackups() {
    const ids = (this.data.v && this.data.v.backups) || [];
    if (!ids.length) return;
    try {
      const map = await staffSvc.profiles(ids);
      const cur = (this.data.v && this.data.v.backups) || [];
      if (!cur.length || cur.join(',') !== ids.join(',')) return; // 名单已改，丢弃旧结果
      const avatars = {};
      const names = {};
      ids.forEach((id) => {
        const p = map && map[id];
        if (p) { avatars[id] = p.avatar || ''; names[id] = p.name || ''; }
      });
      this.setData({ backupAvatars: avatars, backupNames: names });
    } catch (e) { /* 取不到仍显示默认图 */ }
  },
  /** 当前门店号模板：标题 + 扫码演示背景与二维码热区 */
  async loadTemplate() {
    const id = this.data.v.templateId;
    if (!id || id === 'default') { this.setData({ 'v.templateTitle': '未设置', overlay: null, stranger: '', friend: '' }); return; }
    try {
      const { data } = await ip.contents.get(id, { silent: true });
      const cfg = U.json(data.metadata && data.metadata.YipDesignConfig, {}) || {};
      this.setData({
        'v.templateTitle': data.title || '未设置',
        stranger: (cfg.strangerConfig && cfg.strangerConfig.backgroundImage) || '',
        friend: (cfg.friendConfig && cfg.friendConfig.backgroundImage) || '',
        overlay: U.qrOverlay(cfg.strangerConfig, this.data.colW),
      });
    } catch (e) { this.setData({ 'v.templateTitle': '未设置', overlay: null }); }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const r = await ip.footprints({ targetType: 'VINCI_SC_PLACE', targetId: this.id }, { silent: true });
      this.setData({ trends: r.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },

  /** 串行整对象 PUT；失败重新拉取以回弹 */
  save(build) {
    this.queue = this.queue.then(async () => {
      wx.showLoading({ title: '修改中', mask: true });
      try {
        const body = await build(this.raw, this.contact);
        await ip.places.update(body);
        wx.hideLoading();
        toast('修改成功');
      } catch (e) {
        wx.hideLoading();
        if (e && !e.statusCode && e.message) toast(e.message);
      }
      await this.load();
    });
    return this.queue;
  },
  put(contactPatch = {}, metaPatch = {}, extra = {}) {
    return this.save((p, c) => ({ ...p, ...extra, contactDTO: { ...c, ...contactPatch }, metadata: { ...p.metadata, ...metaPatch } }));
  },

  onTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.i) }); },
  onDemoTab(e) { this.setData({ demoTab: Number(e.currentTarget.dataset.i) }); },
  onPreview(e) { const u = e.currentTarget.dataset.url; if (u) wx.previewImage({ urls: [u] }); },
  onQr() { this.setData({ qrShow: true }); },
  onQrClose() { this.setData({ qrShow: false }); },
  onSave() { U.saveImage(this.data.v.posterQr); },
  onShareAppMessage() {
    const v = this.data.v || {};
    return { title: v.name || this.data.label, path: `/subpages/ip/ip-detail/index?id=${this.id}&code=${this.data.code}`, imageUrl: v.posterQr };
  },

  /** 切换客服：同原版进企业员工列表（单选，搜索预填当前客服 owners[0]），回传 staffList / picked */
  async onStaff() {
    const owner = ((this.contact && this.contact.owners) || [])[0] || '';
    const s = await U.pickStaff('single', owner ? [owner] : []).catch(() => null);
    if (!s) return;
    const uid = s.nickName || s.name;
    this.put({ owners: [uid] }, { customerService: JSON.stringify(s), staffWxUserid: uid });
  },

  /* ---------- 开关 ---------- */
  onSwitch(e) {
    const key = e.currentTarget.dataset.key;
    const on = e.detail.value ? 1 : 0;
    this.put({ [key]: on });
  },
  onFilterSwitch(e) {
    const on = e.detail.value;
    return this.save((p, c) => {
      const previous = c.preFilter || {};
      const preFilter = U.backupFilter(on, previous.filterUserIds || [], previous);
      return { ...p, contactDTO: { ...c, preFilter } };
    });
  },
  async onBackupAdd() {
    let ids;
    try { ids = await U.pickStaff('multi', this.data.v.backups); } catch (e) { return; }
    if (!ids) return;
    this.setData({ backupDel: false });
    this.put({ preFilter: U.backupFilter(true, ids, this.contact.preFilter) }).then(() => this.fillBackups());
  },
  onBackupDelMode() { this.setData({ backupDel: !this.data.backupDel }); },
  async onBackupDel(e) {
    if (!this.data.backupDel) return;
    const uid = e.currentTarget.dataset.uid;
    if (!(await confirm('确定移除该备用员工吗？'))) return;
    const ids = this.data.v.backups.filter((x) => x !== uid);
    this.put({ preFilter: U.backupFilter(true, ids, this.contact.preFilter) }).then(() => this.fillBackups());
  },

  /* ---------- 设置项 ---------- */
  async onTags() {
    const selected = (this.raw.tags || []).filter(U.isIpTag);
    const r = await openPage(U.IP_TAG_PICKER, { selected, searchParams: { categoryCode: 'IP_TAG' } }).catch(() => null);
    if (!r) return;
    const others = (this.raw.tags || []).filter((t) => t.metadata && t.metadata.code && !U.isIpTag(t));
    this.save((p, c) => ({ ...p, contactDTO: c, tags: others.concat(U.asIpTags(r.list)) }));
  },
  async onPushApp() {
    const r = await openPage(`/subpages/ip/pick-list/index?kind=pushApp&selected=${this.data.v.pushAppId}`).catch(() => null);
    if (r) this.put({ pushApp: r.id });
  },
  async onGroup() {
    const r = await openPage(`/subpages/ip/pick-list/index?kind=placeGroup&selected=${this.data.v.catalogId}`).catch(() => null);
    if (!r) return;
    const catalog = r.clear ? { id: 'default', name: '未分类' } : { id: r.id, name: r.name };
    this.put({}, {}, { catalog, $catalogs: catalog.id });
  },
  async onTemplate() {
    const t = await openPage(`/subpages/ip/template-list/index?type=SHOP_PAGE&mode=select&selected=${this.data.v.templateId}`).catch(() => null);
    if (!t || !t.id) return;
    const w = U.json(t.metadata && t.metadata.welcomeModel, {}) || {};
    this.put({ zfbRedirect: w.zfbRedirect, welMsg: U.parseWelcome(w) }, { wx_table_content_id: t.id });
  },
  async onPoster() {
    const t = await openPage(`/subpages/ip/template-list/index?type=POSTER&mode=select&selected=${this.data.v.posterId}`).catch(() => null);
    if (!t) return;
    this.save(async (p, c) => {
      const poster = U.buildPoster(t, p.name);
      const background = await U.composePicture(poster.posterVo.backgroundUrl, poster.items);
      const posterVo = { ...poster.posterVo, background };
      return { ...p, contactDTO: { ...c, posterVo }, metadata: { ...p.metadata, poster: JSON.stringify({ ...poster, posterVo }) } };
    });
  },
  async onSticker() {
    const t = await openPage(`/subpages/ip/template-list/index?type=TABLE_STICKERS&mode=select&selected=${this.data.v.stickerId}`).catch(() => null);
    if (!t) return;
    const st = U.buildSticker(t);
    this.save((p, c) => ({ ...p, contactDTO: c, metadata: { ...p.metadata, tableStickers: JSON.stringify(st) } }));
  },
  onAllTrends() { go(`/compon/trends-list/index?targetType=VINCI_SC_PLACE&id=${this.id}`); },
  noop() {},
});
