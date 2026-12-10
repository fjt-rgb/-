/**
 * 门店标签详情（原 src/subpages/shop/shop-tag-Info，目录统一小写）?id=；界面复刻原白底行列表 + 灰底文字页脚
 * 标题为标签名；关联门店分页；底部 添加门店 / 移除门店 / 修改标签
 * 重构：行点进 shop-detail?tab=data（原数据版详情）；挂 / 摘只改 SHOP_TAG（classify.merge）
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/shop');
const { openPage, go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { R, isAdmin, decorate, summary, each } = require('../lib');

Page({
  behaviors: [pagedList],
  data: { denied: false, tag: null, tagState: 'loading', removing: false, checked: {}, checkedCount: 0 },

  async onLoad(q) {
    this.id = q.id || '';
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.types = await svc.types();
    this.loadTag();
    this.reload();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.loadTag(); this.reload(); },
  onReachBottom() { this.loadMore(); },

  async loadTag() {
    try {
      const { data } = await svc.getTag(this.id);
      this.setData({ tag: data, tagState: 'ready' });
      wx.setNavigationBarTitle({ title: data.name || '门店标签' });
    } catch (e) { this.setData({ tagState: 'error' }); }
  },
  fetchPage({ pageNum, pageSize }) {
    return svc.list({ pageNum, pageSize, wxTagIds: this.id }).then((res) => ({ ...res, data: (res.data || []).map((s) => decorate(s, this.types)) }));
  },
  slim() { const t = this.data.tag; return { id: t.id, name: t.name, code: t.code, icon: t.icon, metadata: { ...(t.metadata || {}), code: 'SHOP_TAG' } }; },

  onCard(e) {
    const it = this.data.list[e.currentTarget.dataset.i];
    if (!this.data.removing) { go(`${R.detail}?id=${it.id}&tab=data`); return; }
    const on = !this.data.checked[it.id];
    this.setData({ [`checked.${it.id}`]: on, checkedCount: this.data.checkedCount + (on ? 1 : -1) });
  },
  async onAdd() {
    if (!this.data.tag) return;
    const list = await openPage(`${R.picker}?kind=shop&mode=multi`, { selected: [] }).catch(() => null);
    if (!list || !list.length) return;
    const tag = this.slim();
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await each(list.map((x) => x.id), (id) => svc.save(id, (shop) => {
      const cur = svc.classify.read(shop).shopTags;
      return cur.some((t) => t.id === tag.id) ? shop : svc.classify.merge(shop, { shopTags: cur.concat([tag]) });
    }));
    wx.hideLoading();
    summary(results, '添加成功');
    this.reload();
  },
  onRemoveMode() {
    if (!this.data.list.length) { toast('暂无可移除的门店'); return; }
    this.setData({ removing: true, checked: {}, checkedCount: 0 });
  },
  onRemoveCancel() { this.setData({ removing: false, checked: {}, checkedCount: 0 }); },
  async onRemoveConfirm() {
    const ids = Object.keys(this.data.checked).filter((k) => this.data.checked[k]);
    if (!ids.length) { toast('请选择需要移除的门店'); return; }
    wx.showLoading({ title: '请稍后', mask: true });
    const results = await each(ids, (id) => svc.save(id, (shop) => svc.classify.merge(shop, { shopTags: svc.classify.read(shop).shopTags.filter((t) => t.id !== this.id) })));
    wx.hideLoading();
    summary(results, '移除成功');
    this.onRemoveCancel();
    this.reload();
  },
  onRename() {
    const t = this.data.tag;
    if (!t) return;
    wx.showModal({
      title: '修改当前标签名称', editable: true, content: t.name || '', placeholderText: '请输入标签名称',
      success: async (r) => {
        if (!r.confirm) return;
        const name = (r.content || '').trim();
        if (!name) { toast('请输入标签名称'); return; }
        wx.showLoading({ title: '请稍后', mask: true });
        try {
          await svc.updateTag({ ...t, name, syncWithCpWx: false });
          wx.hideLoading(); toast('修改成功', 'success'); this.loadTag();
        } catch (e) { wx.hideLoading(); }
      },
    });
  },
});
