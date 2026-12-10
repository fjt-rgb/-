/**
 * 群聊列表 / 选择客户群（合并 src/subpages/customer/clientele 与 clientele-select-list）
 * 列表：复刻原版式 —— 筛选类型「群分组」宫格卡（filter-grid，带 actorId 时隐藏）、灰底搜索 + 创建时间排序、「现有群聊N个」、关联门店
 * mode=pick：收 init {selectedIds, single}；完成时一次回传 picked{list}，取消的已选项回传 removed{item}
 * 分组只取一次；shops 判空；只在 onLoad 与筛选变化时重拉
 */
const pagedList = require('../../../behaviors/paged-list');
const cnet = require('../../../services/cnet');
const { getSellerId } = require('../../../utils/seller');
const { go, openPage, onInit } = require('../../../utils/nav');

Page({
  behaviors: [pagedList],
  data: {
    pick: false, single: false, actorId: '', sellerId: '',
    catalogs: [], catalogId: '', nameLike: '', sortDir: 'desc',
    checked: {}, checkedCount: 0,
    gridTabs: ['群分组'],
    SORT_ICON: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E6%8E%92%E5%BA%8F.svg',
  },
  async onLoad(q) {
    this.pageSize = 20;
    const pick = q.mode === 'pick';
    this.preset = [];
    this.picked = {};
    // shopId：只看该门店的群（原 clientele / clientele-select-list 均支持，门店群设置编辑态传入）
    this.shopId = q.shopId && q.shopId !== 'undefined' ? q.shopId : '';
    this.setData({ pick, single: q.single === 'true' || q.single === '1', actorId: q.actorId || '', catalogId: q.catalogId || '' });
    wx.setNavigationBarTitle({ title: pick ? '选择客户群' : '群聊列表' });
    if (pick) {
      onInit(this, (init = {}) => {
        const ids = init.selectedIds || [];
        this.preset = ids.slice();
        const checked = {};
        ids.forEach((id) => { checked[id] = true; });
        this.setData({ checked, checkedCount: ids.length, single: init.single != null ? !!init.single : this.data.single });
      });
    }
    this.setData({ sellerId: await getSellerId().catch(() => '') });
    if (!this.data.actorId) this.loadCatalogs();
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  async loadCatalogs() {
    try {
      const res = await cnet.listCatalogs();
      const items = (res.data || []).map((c) => ({ label: c.name, value: c.id })).concat([{ label: '未分组', value: 'default' }]);
      this.setData({ catalogs: items });
    } catch (e) { /* 不显示宫格 */ }
  },
  fetchPage({ pageNum, pageSize }) {
    const d = this.data;
    const p = { pageNum, pageSize, sort: `createdTime,${d.sortDir}` };
    if (d.nameLike) p.nameLike = d.nameLike;
    if (d.catalogId) p.catalogId = d.catalogId;
    if (d.actorId) p.actorId = d.actorId;
    if (this.shopId) p.shopId = this.shopId;
    return cnet.listGroupChats(p, { silent: true }).then((res) => {
      (res.data || []).forEach((g) => { this.picked[g.id] = g; });
      return res;
    });
  },
  /** filter-grid change {value, item}；再点取消 */
  onCatalog(e) { const it = e.detail.item; this.setData({ catalogId: it ? String(it.value) : '' }); this.reload(); },
  onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reload(); },
  /** 灰底搜索条：输入防抖 300ms，确认键立即搜 */
  onKwInput(e) {
    const kw = e.detail.value || '';
    clearTimeout(this.kwTimer);
    this.kwTimer = setTimeout(() => this.onSearch({ detail: { value: kw } }), 300);
  },
  onKwConfirm(e) { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: e.detail.value } }); },
  onKwClear() { clearTimeout(this.kwTimer); this.onSearch({ detail: { value: '' } }); },
  onUnload() { clearTimeout(this.kwTimer); },
  onSort() {
    const d = this.data.sortDir;
    wx.showActionSheet({ itemList: [`按创建时间排序 ${d === 'asc' ? '↑' : '↓'}`], success: () => { this.setData({ sortDir: d === 'desc' ? 'asc' : 'desc' }); this.reload(); } });
  },
  onOpen(e) { go(`/subpages/customer/groupchat-detail/index?id=${e.detail.item.id}`); },

  /** 关联门店：确认 → 门店选择 → 门店 wxGroupChats 追加本群 */
  async onLinkShop(e) {
    const chat = e.detail.item;
    const { confirm } = await wx.showModal({ title: '更改关联门店提示', content: '确定要更改关联门店吗?' });
    if (!confirm) return;
    const res = await openPage('/subpages/shop/picker?kind=shop&mode=single', { selected: (chat.shops || []).filter(Boolean) }).catch(() => null);
    const list = Array.isArray(res) ? res : ((res && (res.items || res.list || res.added)) || []);
    const shop0 = list[0];
    if (!shop0) { wx.showToast({ title: '请选择需要添加的门店', icon: 'none' }); return; }
    wx.showLoading({ title: '保存中', mask: true });
    try {
      const shop = (await cnet.getShop(shop0.id)).data || shop0;
      const chats = (shop.wxGroupChats || []).filter((c) => c && c.id !== chat.id).concat([{ id: chat.id, name: chat.name }]);
      await cnet.putShop({ id: shop.id, name: shop.name, wxGroupChatIds: chats.map((c) => c.id), wxGroupChats: chats });
      wx.hideLoading();
      wx.showToast({ title: '操作成功', icon: 'success' });
      this.reload();
    } catch (err) { wx.hideLoading(); }
  },

  /* ---------- pick ---------- */
  onCheck(e) {
    const id = e.detail.item.id;
    let checked = { ...this.data.checked };
    if (checked[id]) delete checked[id];
    else {
      if (this.data.single) checked = {};
      checked[id] = true;
    }
    this.setData({ checked, checkedCount: Object.keys(checked).length });
  },
  onCancel() { wx.navigateBack(); },
  onDone() {
    const ids = Object.keys(this.data.checked);
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    this.preset.filter((id) => !this.data.checked[id]).forEach((id) => {
      if (ch && ch.emit) ch.emit('removed', { item: this.picked[id] || { id } });
    });
    const list = ids.map((id) => this.picked[id] || { id });
    if (ch && ch.emit) ch.emit('picked', { list });
    wx.navigateBack();
  },
});
