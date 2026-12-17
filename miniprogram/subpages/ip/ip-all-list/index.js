/**
 * 门店号 / 渠道码列表（原 subpages/ip/ip-all-list，code=preQrCode|qrCode，shopId 时隐藏门店筛选）
 * 版式复刻原版：筛选类型格子（filter-grid）、搜索 + 排序图标、不限门店、「⊕ 新增门店号 / 批量操作」底栏（bottom-bar tool）
 * 重构：直接渲染 + 骨架；失败可重试；筛选无结果给「清除筛选」；加好友确认文案修正；
 * 批量标签追加（C8）；批量模板走 parseWelcome；批量结果汇总、失败项保持勾选；桌贴合成走 https 原址（D7）
 */
const pagedList = require('../../../behaviors/paged-list');
const ip = require('../../../services/ip');
const { openPage, go } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const { contactOf, stickerItems, composePicture, parseWelcome, json, IP_TAG_PICKER, asIpTags } = require('../utils');

function view(p) {
  const m = p.metadata || {};
  const contact = contactOf(p);
  return {
    id: p.id,
    name: p.name || '',
    code: m.contact_id || '',
    qr: m.preQrCode || '',
    ok: p.status === 'IDLE',
    shop: (p.shop && p.shop.name) || '未绑定门店',
    staff: m.staffWxUserid || '',
    tags: (p.tags || []).map((t) => ({ id: t.id, name: t.name })),
    date: formatDate(p.createdTime, 'YYYY/MM/DD'),
    friendOff: contact.preH5Valid === 0,
  };
}

Page({
  behaviors: [pagedList],
  data: {
    code: 'preQrCode', label: '门店号', fixedShop: false, shop: null,
    groupItems: [], groupId: '', keyword: '', asc: false, cards: [], hasFilter: false,
    batch: false, checked: {}, checkedN: 0, allChecked: false, qy: isQy(), corpid: '',
  },

  onLoad(q) {
    const code = q.code === 'qrCode' ? 'qrCode' : 'preQrCode';
    const label = code === 'qrCode' ? '渠道码' : '门店号';
    wx.setNavigationBarTitle({ title: `${label}列表` });
    this.setData({ code, label, fixedShop: !!q.shopId, shop: q.shopId ? { id: q.shopId, name: '' } : null, corpid: getSellerIdSync() || '' });
    if (code === 'preQrCode') this.loadGroups();
    this.reload();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.reload(); } },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },

  async loadGroups() {
    try { const { data } = await ip.catalogs.all('TABLE', { silent: true }); this.setData({ groupItems: (data || []).map((g) => ({ label: g.name, value: g.id })) }); } catch (e) { /* 宫格可缺省 */ }
  },
  async fetchPage({ pageNum, pageSize }) {
    const seq = this._seq;
    const { code, groupId, keyword, shop, asc } = this.data;
    const p = { types: ip.PLACE_TYPES[code], pageNum, pageSize, sort: `createdTime,${asc ? 'asc' : 'desc'}` };
    if (groupId) p.catalogId = groupId;
    if (keyword) p.keyword = keyword;
    if (shop) p.shopId = shop.id;
    const res = await ip.places.list(p, { silent: true });
    if (seq !== this._seq) return res;
    const rows = res.data || [];
    this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
    this.setData({ cards: this.rows.map(view), hasFilter: !!(groupId || keyword || (shop && !this.data.fixedShop)) });
    return res;
  },

  onGroup(e) { this.setData({ groupId: e.detail.value || '' }); this.reload(); },
  /** 原 Filter 排序：唯一选项「按添加时间排序」，再选切换升 / 降序 */
  onSort() {
    const { asc } = this.data;
    wx.showActionSheet({
      itemList: [`按添加时间排序（${asc ? '升序 ↑' : '降序 ↓'}）`],
      success: () => { this.setData({ asc: !asc }); this.reload(); },
    });
  },
  onSearch(e) { this.setData({ keyword: e.detail.value || '' }); this.reload(); },
  async onShop() {
    if (this.data.shop) {
      const r = await new Promise((resolve) => wx.showActionSheet({ itemList: ['重新选择门店', '不限门店'], success: (x) => resolve(x.tapIndex), fail: () => resolve(-1) }));
      if (r === 1) { this.setData({ shop: null }); this.reload(); return; }
      if (r !== 0) return;
    }
    const list = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: this.data.shop ? [this.data.shop] : [] }).catch(() => null);
    const s = Array.isArray(list) ? list[0] : list;
    if (s && s.id) { this.setData({ shop: { id: s.id, name: s.name } }); this.reload(); }
  },
  onClear() { this.setData({ groupId: '', keyword: '', shop: this.data.fixedShop ? this.data.shop : null }); this.reload(); },

  row(e) { return this.rows[e.currentTarget.dataset.i]; },
  onPreview(e) { const u = this.data.cards[e.currentTarget.dataset.i].qr; if (u) wx.previewImage({ urls: [u] }); },
  onCard(e) {
    const r = this.row(e);
    if (this.data.batch) { this.toggle(r.id); return; }
    this.dirty = true;
    go(`/subpages/ip/ip-detail/index?id=${r.id}&code=${this.data.code}`);
  },
  onCopy(e) {
    const v = this.data.cards[e.currentTarget.dataset.i].code;
    wx.setClipboardData({ data: v, success: () => toast('复制成功') });
  },
  onEdit(e) { this.dirty = true; go(`/subpages/ip/ip-edit/index?id=${this.row(e).id}&from=list`); },
  async onFriend(e) {
    const r = this.row(e);
    const contact = contactOf(r);
    const off = contact.preH5Valid === 0;
    if (!(await confirm(`确定${off ? '开启' : '关闭'}这个门店号的加好友功能？`, '操作提示'))) return;
    wx.showLoading({ title: '修改中', mask: true });
    try {
      await ip.places.update({ ...r, contactDTO: { ...contact, preH5Valid: off ? 1 : 0 } });
      wx.hideLoading();
      toast('修改成功');
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },
  onMore(e) {
    const r = this.row(e);
    const i = e.currentTarget.dataset.i;
    wx.showActionSheet({
      itemList: ['下载桌台码', '下载桌贴码', '删除'],
      success: ({ tapIndex }) => {
        if (tapIndex === 0) this.onPreview({ currentTarget: { dataset: { i } } });
        else if (tapIndex === 1) this.sticker(r);
        else this.remove(r);
      },
    });
  },
  async sticker(r) {
    const s = stickerItems(r);
    if (!s) { toast('未设置桌贴'); return; }
    wx.showLoading({ title: '生成中', mask: true });
    const url = await composePicture(s.backgroundUrl, s.items);
    wx.hideLoading();
    if (url && /^https?:\/\//.test(url)) wx.previewImage({ current: url, urls: [url] });
    else toast('生成预览失败');
  },
  async remove(r) {
    if (!(await confirm('确定要删除这条门店号吗?', '删除提示'))) return;
    try { await ip.places.remove(r.id); toast('删除成功'); this.reload(); } catch (e) { /* 请求层已提示 */ }
  },
  onAdd() { this.dirty = true; go('/subpages/ip/ip-edit/index?from=list'); },

  /* ---------- 批量 ---------- */
  onBatch() { this.setData({ batch: true, checked: {}, checkedN: 0, allChecked: false }); },
  onBatchExit() { this.setData({ batch: false, checked: {}, checkedN: 0, allChecked: false }); },
  toggle(id) { this.sync({ ...this.data.checked, [id]: !this.data.checked[id] }); },
  onCheck(e) { this.toggle(e.currentTarget.dataset.id); },
  sync(checked) {
    const n = Object.keys(checked).filter((k) => checked[k]).length;
    this.setData({ checked, checkedN: n, allChecked: n > 0 && n === (this.rows || []).length });
  },
  onAll() { const c = {}; if (!this.data.allChecked) this.rows.forEach((r) => { c[r.id] = true; }); this.sync(c); },
  onUncheck() { this.sync({}); },
  picked() { return (this.rows || []).filter((r) => this.data.checked[r.id]); },
  async run(rows, fn, name) {
    wx.showLoading({ title: '处理中', mask: true });
    const res = await Promise.all(rows.map((r) => fn(r).then(() => null, () => r.id)));
    wx.hideLoading();
    const failed = res.filter(Boolean);
    wx.showModal({ title: `${name}结果`, content: `成功 ${rows.length - failed.length} 条，失败 ${failed.length} 条`, showCancel: false });
    await this.reload();
    const c = {}; failed.forEach((id) => { c[id] = true; });
    this.sync(c);
  },
  async onBatchTags() {
    const rows = this.picked();
    if (!rows.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${rows.length}条门店号标签吗?`, '编辑标签提示'))) return;
    const r = await openPage(IP_TAG_PICKER, { selected: [], searchParams: { categoryCode: 'IP_TAG' } }).catch(() => null);
    const add = asIpTags(r && r.list);
    if (!add.length) return;
    await this.run(rows, (p) => {
      const ids = new Set((p.tags || []).map((t) => t.id));
      return ip.places.update({ ...p, tags: (p.tags || []).concat(add.filter((t) => !ids.has(t.id))) }, { silent: true });
    }, '编辑标签');
  },
  async onBatchTemplate() {
    const rows = this.picked();
    if (!rows.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要编辑${rows.length}条门店号模板吗?`, '编辑模板提示'))) return;
    const t = await openPage('/subpages/ip/template-list/index?type=SHOP_PAGE&mode=select', { selectedId: '' }).catch(() => null);
    if (!t || !t.id) return;
    const w = json(t.metadata && t.metadata.welcomeModel, {});
    await this.run(rows, (p) => {
      const contact = contactOf(p);
      return ip.places.update({
        ...p,
        contactDTO: { ...contact, zfbRedirect: w.zfbRedirect, welMsg: parseWelcome(w) },
        metadata: { ...p.metadata, wx_table_content_id: t.id },
      }, { silent: true });
    }, '批量模板');
  },
  async onBatchRemove() {
    const rows = this.picked();
    if (!rows.length) { toast('请勾选要批量操作的数据'); return; }
    if (!(await confirm(`确定要回收${rows.length}条门店号吗?`, '回收提示'))) return;
    await this.run(rows, (p) => ip.places.remove(p.id, { silent: true }), '回收');
  },
});
