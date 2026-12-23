/**
 * 创建 / 编辑门店号（原 subpages/ip/ip-edit?id=&from=index|list&shopId=&shopName=）
 * Tab 门店号：名称、模板（回填欢迎语）、门店、客服、备用员工、欢迎语表单；Tab 设置：三个开关、小程序卡片推送、分组、海报 / 桌贴模板、标签
 * 版式复刻原版：品牌色自定义头；卡片内标题；必填星号在标签后；设置 Tab 为图标卡片列表
 * 重构：海报 / 桌贴由所选模板生成（未选才用默认）；叫法与详情统一；出错项标红并滚动到位；有改动时返回确认
 */
const ip = require('../../../services/ip');
const staffSvc = require('../../../services/staff');
const { openPage } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const { isQy, openDataOk } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const U = require('../utils');

const POSTER_DEFAULT_BG = 'https://fbbc.cdn.bcebos.com/20241107171886806921216.jpg';

Page({
  data: {
    navTitle: '创建门店号', navH: 64, id: '', tab: 0, state: 'ready', saving: false, errors: {}, wErrors: {},
    form: {
      name: '', shop: null, staff: null, openFilter: false, backups: [],
      aggregateH5Valid: 1, preH5Valid: 1, skipRelate: 0, pushApp: 0,
      catalog: null, tags: [], template: null, poster: null, sticker: null,
    },
    welcome: U.newWelcome(), pushAppText: U.PUSH_APP[0].name, tagText: '未设置',
    backupDel: false, backupAvatars: {}, backupNames: {}, qy: isQy(), openName: openDataOk(), corpid: '', icons: U.ICONS,
    tagIcon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E9%97%A8%E5%BA%97%E6%A0%87%E7%AD%BE.png',
  },

  async onLoad(q) {
    this.from = q.from || '';
    this.setData({ id: q.id || '', corpid: getSellerIdSync() || '' });
    this.setData({ navTitle: q.id ? '编辑门店号' : '创建门店号' });
    if (q.shopId) this.setData({ 'form.shop': { id: q.shopId, name: decodeURIComponent(q.shopName || '') } });
    if (q.id) await this.load(q.id);
  },

  onNavH(e) { this.setData({ navH: e.detail.height }); },
  reload() { if (this.data.id) this.load(this.data.id); },
  async load(id) {
    this.setData({ state: 'loading' });
    try {
      const { data: p } = await ip.places.get(id);
      this.raw = p;
      const m = p.metadata || {};
      const c = U.contactOf(p);
      this.contact = c;
      const pf = c.preFilter || {};
      const cs = U.json(m.customerService, null);
      const poster = U.json(m.poster, null);
      const sticker = U.json(m.tableStickers, null);
      const tags = (p.tags || []).filter(U.isIpTag);
      this.otherTags = (p.tags || []).filter((t) => !U.isIpTag(t));
      this.setData({
        state: 'ready',
        form: {
          name: p.name || '',
          shop: p.shop ? { id: p.shop.id, name: p.shop.name } : (p.shopId ? { id: p.shopId, name: '' } : null),
          // 客服：优先用已存的员工档案（含可读姓名）；只有 userid 时先按 id 占位，再查档案补姓名
          staff: cs || (m.staffWxUserid ? { nickName: m.staffWxUserid, name: m.staffWxUserid, avatar: '' } : null),
          openFilter: !!pf.openFilter, backups: pf.filterUserIds || [],
          aggregateH5Valid: c.aggregateH5Valid === 0 ? 0 : 1, preH5Valid: c.preH5Valid === 0 ? 0 : 1, skipRelate: c.skipRelate ? 1 : 0,
          pushApp: c.pushApp || 0,
          catalog: p.catalog && p.catalog.id !== 'default' ? p.catalog : null,
          tags,
          template: m.wx_table_content_id && m.wx_table_content_id !== 'default' ? { id: m.wx_table_content_id, title: '' } : null,
          poster: poster && poster.id ? { id: poster.id, title: poster.title } : null,
          sticker: sticker && sticker.id ? { id: sticker.id, title: sticker.title } : null,
        },
        welcome: { ...U.newWelcome(), ...U.welcomeFromWelMsg(c, p.media) },
      });
      this.refreshTexts();
      this.checkTemplates();
      this.fillStaffName();
      this.fillBackups();
    } catch (e) { this.setData({ state: 'error' }); }
  },

  /** 客服姓名：档案里没有可读姓名时按 userid 查员工档案补（开放数据在开发者工具不渲染） */
  async fillStaffName() {
    const s = this.data.form.staff;
    if (!s || !s.nickName || (s.name && s.name !== s.nickName)) return;
    try {
      const map = await staffSvc.profiles([s.nickName]);
      const p = map && map[s.nickName];
      if (!p || (!p.name && !p.avatar)) return;
      const cur = this.data.form.staff;
      if (!cur || cur.nickName !== s.nickName) return;
      this.setData({
        'form.staff.name': (cur.name && cur.name !== cur.nickName) ? cur.name : (p.name || cur.name),
        'form.staff.avatar': cur.avatar || p.avatar || '',
      });
    } catch (e) { /* 档案取不到不影响编辑 */ }
  },
  /** 备用员工头像 / 姓名兜底：ww-open-data 在开发者工具不渲染，头像默认图无信息 */
  async fillBackups() {
    const ids = this.data.form.backups || [];
    if (!ids.length) return;
    try {
      const map = await staffSvc.profiles(ids);
      const cur = this.data.form.backups || [];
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
  /** 回填模板标题；所选海报 / 桌贴已删除时打标记，提交时提示 */
  async checkTemplates() {
    const f = this.data.form;
    const probe = async (k) => {
      const v = f[k];
      if (!v || v.id === 'default') return;
      const id = v.id;
      const current = () => this.data.form[k] && this.data.form[k].id === id;
      try {
        const { data } = await ip.contents.get(id, { silent: true });
        if (!current() || !data || data.id !== id) return;
        this.setData({ [`form.${k}.title`]: data.title });
        this[`${k}Gone`] = false;
      } catch (error) {
        if (current() && error && error.statusCode === 404) this[`${k}Gone`] = true;
      }
    };
    await Promise.all(['template', 'poster', 'sticker'].map(probe));
  },
  refreshTexts() {
    const f = this.data.form;
    this.setData({
      pushAppText: (U.PUSH_APP.find((x) => x.id === f.pushApp) || U.PUSH_APP[0]).name,
      tagText: f.tags.length ? f.tags.map((t) => t.name).join('、') : '未设置',
    });
  },
  touch(patch) {
    if (!this.dirty) { this.dirty = true; if (wx.enableAlertBeforeUnload) wx.enableAlertBeforeUnload({ message: '修改尚未保存，确定离开吗？' }); }
    const errs = { ...this.data.errors };
    Object.keys(patch).forEach((k) => { delete errs[k.replace('form.', '')]; });
    this.setData({ ...patch, errors: errs });
  },

  onTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.i) }); },
  onName(e) { this.touch({ 'form.name': e.detail.value }); },
  onWelcome(event) { this.touch({ welcome: event.detail.value, wErrors: {} }); },

  async onTemplate() {
    const t = await openPage(`/subpages/ip/template-list/index?type=SHOP_PAGE&mode=select&selected=${(this.data.form.template || {}).id || ''}`).catch(() => null);
    if (!t || !t.id) return;
    const w = U.json(t.metadata && t.metadata.welcomeModel, {}) || {};
    this.templateGone = false;
    this.touch({ 'form.template': { id: t.id, title: t.title }, welcome: { ...U.newWelcome(), ...w } });
  },
  async onShop() {
    const list = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: this.data.form.shop ? [this.data.form.shop] : [] }).catch(() => null);
    const s = Array.isArray(list) ? list[0] : list;
    if (s && s.id) this.touch({ 'form.shop': { id: s.id, name: s.name } });
  },
  async onStaff() {
    let s;
    try { s = await U.pickStaff('single', this.data.form.staff ? [this.data.form.staff.nickName || this.data.form.staff.name] : []); } catch (e) {
      if (!/cancel/.test((e && e.errMsg) || '')) toast('请在企业微信中选择');
      return;
    }
    if (s) this.touch({ 'form.staff': s });
  },
  onFilter(e) { this.touch({ 'form.openFilter': e.detail.value }); },
  async onBackupAdd() {
    let ids;
    try { ids = await U.pickStaff('multi', this.data.form.backups); } catch (e) { return; }
    if (ids) this.touch({ 'form.backups': ids, backupDel: false }).then(() => this.fillBackups());
  },
  onBackupDelMode() { this.setData({ backupDel: !this.data.backupDel }); },
  onBackupDel(e) {
    if (!this.data.backupDel) return;
    const uid = e.currentTarget.dataset.uid;
    const backups = this.data.form.backups.filter((x) => x !== uid);
    this.touch({ 'form.backups': backups, backupDel: backups.length > 0 }).then(() => this.fillBackups());
  },

  onSwitch(e) { this.touch({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value ? 1 : 0 }); },
  async onPushApp() {
    const r = await openPage(`/subpages/ip/pick-list/index?kind=pushApp&selected=${this.data.form.pushApp}`).catch(() => null);
    if (r) { this.touch({ 'form.pushApp': r.id }); this.refreshTexts(); }
  },
  async onGroup() {
    const r = await openPage(`/subpages/ip/pick-list/index?kind=placeGroup&selected=${(this.data.form.catalog || {}).id || ''}`).catch(() => null);
    if (r) this.touch({ 'form.catalog': r.clear ? null : { id: r.id, name: r.name } });
  },
  async onPoster() {
    const t = await openPage(`/subpages/ip/template-list/index?type=POSTER&mode=select&selected=${(this.data.form.poster || {}).id || 'default'}`).catch(() => null);
    if (!t) return;
    this.posterTpl = t; this.posterGone = false;
    this.touch({ 'form.poster': { id: t.id, title: t.title } });
  },
  async onSticker() {
    const t = await openPage(`/subpages/ip/template-list/index?type=TABLE_STICKERS&mode=select&selected=${(this.data.form.sticker || {}).id || 'default'}`).catch(() => null);
    if (!t) return;
    this.stickerTpl = t; this.stickerGone = false;
    this.touch({ 'form.sticker': { id: t.id, title: t.title } });
  },
  async onTags() {
    const r = await openPage(U.IP_TAG_PICKER, { selected: this.data.form.tags, searchParams: { categoryCode: 'IP_TAG' } }).catch(() => null);
    if (!r) return;
    this.touch({ 'form.tags': U.asIpTags(r.list) });
    this.refreshTexts();
  },

  /** 校验：出错项标红、切到所在 Tab 并滚动到位 */
  validate() {
    const f = this.data.form;
    const w = this.data.welcome;
    const weapp = w.tableType === 'platformWeapp';
    const rules = [
      ['name', !f.name.trim(), '请输入门店号名称'],
      ['shop', !f.shop, '请选择关联门店'],
      ['staff', !f.staff, '请选择员工客服'],
      ['w:tableUrlTitle', !w.tableUrlTitle, '请输入欢迎语标题'],
      ['w:tableLink', !weapp && !w.tableLink, '请输入链接地址'],
      ['w:tableAppId', weapp && !w.tableAppId, '请输入小程序ID'],
      ['w:tableOriginalId', weapp && !w.tableOriginalId, '请输入小程序原始ID'],
      ['w:tablePath', weapp && !w.tablePath, '请输入小程序路径'],
    ];
    const bad = rules.filter((r) => r[1]);
    if (!bad.length) return true;
    const errors = {}; const wErrors = {};
    bad.forEach(([k]) => { if (k.startsWith('w:')) wErrors[k.slice(2)] = true; else errors[k] = true; });
    this.setData({ errors, wErrors, tab: 0 });
    toast(bad[0][2]);
    const k = bad[0][0];
    wx.nextTick(() => wx.pageScrollTo({ selector: k.startsWith('w:') ? '#welcome' : `#f-${k}`, offsetTop: -80, duration: 200 }));
    return false;
  },

  async posterOf(name) {
    const m = (this.raw && this.raw.metadata) || {};
    const old = U.json(m.poster, null);
    if (!this.posterTpl && old && old.posterVo && this.raw && this.raw.name === name) return old;
    let tpl = this.posterTpl;
    if (!tpl && old && old.id && old.id !== 'default') {
      tpl = (await ip.contents.get(old.id, { silent: true })).data;
      if (!tpl || tpl.id !== old.id) throw new Error('海报模板读取失败');
    }
    const poster = U.buildPoster(tpl, name);
    let background = await U.composePicture(poster.posterVo.backgroundUrl, poster.items);
    if (!background && poster.id === 'default') background = POSTER_DEFAULT_BG;
    return { ...poster, posterVo: { ...poster.posterVo, background } };
  },
  stickerOf() {
    const old = U.json(this.raw && this.raw.metadata && this.raw.metadata.tableStickers, null);
    if (!this.stickerTpl && old && old.posterVo) return old;
    return U.buildSticker(this.stickerTpl || null);
  },

  async onSave() {
    if (this.data.saving || !this.validate()) return;
    if (this.templateGone) { toast('门店号模板已被删除，请重新选择'); return; }
    if (this.posterGone) { toast('海报已被删除，请重新选择'); this.setData({ tab: 1 }); return; }
    if (this.stickerGone) { toast('桌贴已被删除，请重新选择'); this.setData({ tab: 1 }); return; }
    const edit = !!this.data.id;
    this.setData({ saving: true });
    wx.showLoading({ title: edit ? '修改中...' : '创建中...', mask: true });
    try {
      const f = this.data.form;
      const w = this.data.welcome;
      const name = f.name.trim();
      const weapp = w.tableType === 'platformWeapp';
      const cover = (w.COVER && w.COVER[0] && w.COVER[0].url) || U.ICONS.feibing;
      const owner = f.staff.nickName || f.staff.name;
      const defaults = (await ip.places.storeNumberDefaults()).data;
      if (!defaults || !defaults.type || defaults.isCreateClue == null || defaults.isOpenPreH5 == null) {
        throw new Error('门店号保存配置不完整');
      }
      const current = this.contact || {};
      const poster = await this.posterOf(name);
      const sticker = this.stickerOf();
      const ids = f.backups;
      const first = {
        type: w.tableType, linkExpire: +w.tableLinkExpire || 15, noticeType: w.noticeType || 0,
        linkTrackConfig: { advance: true, urlTitle: w.tableUrlTitle, urlDesc: w.tableUrlDesc, urlPic: cover },
        ...(weapp ? { appId: w.tableAppId, originalId: w.tableOriginalId, path: w.tablePath } : { link: w.tableLink }),
      };
      const contactDTO = {
        ...(this.contact || {}),
        aggregateH5Valid: f.aggregateH5Valid, preH5Valid: f.preH5Valid, skipRelate: f.skipRelate,
        isCreateClue: current.isCreateClue ?? defaults.isCreateClue,
        isOpenPreH5: current.isOpenPreH5 ?? defaults.isOpenPreH5, name: `${f.shop.name}_${name}`, owners: [owner], posterVo: poster.posterVo,
        preFilter: U.backupFilter(f.openFilter, ids, (this.contact || {}).preFilter),
        pushApp: f.pushApp, qrcodeAvatar: cover, zfbRedirect: w.zfbRedirect || '',
        welMsg: { content: w.welcomeMsgContent || '', attachments: [first].concat(U.formatAttachments(w.welcomeMsgAttachments)) },
      };
      const catalog = f.catalog ? { id: f.catalog.id, name: f.catalog.name } : { id: 'default', name: '未分类' };
      const body = {
        ...(this.raw || {}),
        type: (this.raw && this.raw.type) || defaults.type, shopId: f.shop.id, owners: [owner], sellerId: getSellerIdSync(),
        name, catalog, $catalogs: catalog.id, media: w.COVER && w.COVER.length ? w.COVER : [], posterId: poster.id,
        tags: (this.otherTags || []).concat(f.tags),
        metadata: {
          ...((this.raw && this.raw.metadata) || {}),
          customerService: JSON.stringify(f.staff), staffWxUserid: owner,
          poster: JSON.stringify(poster), tableStickers: JSON.stringify(sticker),
          wx_table_content_id: (f.template && f.template.id) || '',
        },
        contactDTO,
      };
      if (edit) await ip.places.update(body, { silent: true }); else await ip.places.create(body, { silent: true, retryOnTimeout: false });
      wx.hideLoading();
      toast(edit ? '修改成功' : '创建成功');
      this.dirty = false;
      if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
      setTimeout(() => {
        if (this.from === 'index') wx.redirectTo({ url: '/subpages/ip/ip-all-list/index?code=preQrCode&from=index' });
        else wx.navigateBack();
      }, 600);
    } catch (e) {
      wx.hideLoading();
      toast(edit ? '修改失败，请稍后重试' : '创建失败，请稍后重试');
      this.setData({ saving: false });
    }
  },
  async onCancel() {
    if (this.dirty && !(await confirm('修改尚未保存，确定离开吗？'))) return;
    if (wx.disableAlertBeforeUnload) wx.disableAlertBeforeUnload();
    if (getCurrentPages().length > 1) wx.navigateBack();
    else wx.reLaunch({ url: '/pages/page-tabBar/index' });
  },
});
