/**
 * 上下游详情（原 subpages/stream/stream-detail，InfoPage 两分区：概览 / 设置）
 * 外壳用公共 info-shell（theme=brand 青色头 + 底部图片页签）；数据卡 .statis-lg 大号数字；「上下游数据」折线按原版恢复（企业维度）。
 * 重构：「…」在信息头右侧；二维码隐藏（A18）；选择已有商家按 added / removed 与原 actors 合并写回；
 * 下游时间只显示加入时间字段（D12）；删多余请求；下拉刷新、从表单 / 新增商家返回刷新；管理员单个增删。
 */
const svc = require('../../../services/stream');
const { pickStaffs, isAdmin } = require('../utils');
const { go, openPage } = require('../../../utils/nav');
const { toast, formatDate } = require('../../../utils/util');

const A = 'https://feibingassets.cdn.bcebos.com';

Page({
  data: {
    denied: false, id: '', state: 'loading', section: 0, info: {}, actors: [], staffTotal: 0, members: [], tags: [], groupName: '',
    trends: [], corpid: '', showAll: false, avatar: 'https://feibingassets.cdn.bcebos.com/icon/defaultAvatar.svg',
    sections: [
      { title: '上下游', icon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    headIcon: `${A}/common/%E4%B8%8A%E4%B8%8B%E6%B8%B8%E7%BA%AF%E7%99%BD%E8%89%B2.svg`,
  },

  async onLoad(q) {
    this.setData({ id: q.id });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
  },
  onShow() { if (this.stale && !this.data.denied) { this.stale = false; this.load(); } },
  onHide() { this.stale = true; },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } this.load(); },

  async load() {
    try {
      const [res, fp] = await Promise.all([
        svc.getSpace(this.data.id),
        svc.listFootprints('VINCI_SC_SPACE', this.data.id).catch(() => ({ data: [] })),
      ]);
      const s = res.data || {};
      this.raw = s;
      const actors = (s.actors || []).map((a) => {
        const md = a.metadata || {};
        const joined = a.joinTime || a.createdTime || md.joinTime; // D12：有则显示
        return { id: a.companyId || a.id, name: a.name || '-', logo: a.logo || md.logo || '', time: joined ? formatDate(joined, 'YYYY-MM-DD HH:mm') : '' };
      });
      const staffTotal = (s.actors || []).reduce((n, a) => n + ((a.participants && a.participants.length) || 0), 0);
      const catalog = (s.catalogs || []).find((c) => c.id && c.id !== 'default');
      this.setData({
        state: 'ready', info: { name: s.name || '', brief: s.brief || '', cover: (s.metadata || {}).cover || '' },
        actors, staffTotal, members: (s.members || []).map((m) => ({ id: m.id, name: m.name || m.id })),
        tags: (s.tags || []).map((t) => t.name).filter(Boolean), groupName: (catalog && catalog.name) || '未分组',
        corpid: (s.seller && s.seller.id) || s.sellerId || '', trends: fp.data || [],
      });
    } catch (e) {
      if (this.data.state === 'loading') this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },

  async put(patch, msg) {
    try {
      await svc.updateSpace({ ...this.raw, ...patch, id: this.data.id });
      toast(msg || '操作成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },

  onTrendTap(e) {
    const it = e.detail.item;
    const id = it && it.target && it.target.id;
    if (id && id !== this.data.id) go(`/subpages/stream/stream-detail/index?id=${id}`);
  },
  onSection(e) { this.setData({ section: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },

  onMore() {
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (r) => { if (r.tapIndex === 0) this.onEdit(); else this.onDissolve(); },
    });
  },
  onEdit() { go(`/subpages/stream/space-form/index?kind=stream&id=${this.data.id}`); },
  onDissolve() {
    wx.showModal({
      title: '确认解散此上下游？', content: '解散后相应上下游将会永久失效', confirmText: '确认解散', confirmColor: '#ff3c32',
      success: async (r) => {
        if (!r.confirm) return;
        try {
          await svc.deleteSpace(this.data.id);
          toast('操作成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },

  /* ---------- 下游 ---------- */
  onAddSeller() {
    wx.showActionSheet({
      itemList: ['新增商家', '选择已有商家'],
      success: (r) => {
        if (r.tapIndex === 0) { go(`/subpages/stream/pos-add/index?parentId=${this.data.id}`); return; }
        const selected = (this.raw.actors || []).map((a) => ({ id: a.companyId || a.id, name: a.name }));
        openPage('/subpages/stream/picker/index?kind=seller&mode=multi', { selected })
          .then((p) => this.mergeActors(p)).catch(() => {});
      },
    });
  },
  /** 与原 actors 合并后一次写回（不整体替换） */
  mergeActors(p) {
    const added = (p && p.added) || [];
    const removed = (p && p.removed) || [];
    if (!added.length && !removed.length) return;
    const keep = (this.raw.actors || []).filter((a) => !removed.includes(a.companyId || a.id));
    const have = keep.map((a) => a.companyId || a.id);
    const plus = added.filter((s) => !have.includes(s.id)).map((s) => ({ companyId: s.id, name: s.name, logo: s.logo || ((s.metadata || {}).logo) || '', participants: [] }));
    this.put({ actors: keep.concat(plus) }, '操作成功');
  },
  onActor(e) { go(`/subpages/stream/stream-seller-detail/index?id=${e.currentTarget.dataset.id}`); },
  onAllActors() { go(`/subpages/stream/stream-seller-list/index?parentId=${this.data.id}`); },

  /* ---------- 管理员 / 分组 / 标签 ---------- */
  toggleAll() { this.setData({ showAll: !this.data.showAll }); },
  async onAddMember() {
    try {
      const picked = await pickStaffs(this.data.members.map((m) => m.id));
      this.put({ members: picked.map((u) => ({ id: u.id, name: u.name })) });
    } catch (e) { /* 取消 */ }
  },
  onRemoveMember(e) {
    const m = this.data.members[e.currentTarget.dataset.i];
    if (this.data.members.length <= 1) { toast('至少保留一位管理员'); return; }
    wx.showModal({
      title: '移除管理员', content: '确定移除该管理员吗？', confirmColor: '#ff3c32',
      success: (r) => { if (r.confirm) this.put({ members: this.data.members.filter((x) => x.id !== m.id) }); },
    });
  },
  onGroup() {
    const cur = (this.raw.catalogs || []).filter((c) => c.id && c.id !== 'default');
    openPage('/subpages/stream/picker/index?kind=streamGroup&mode=single', { selected: cur })
      .then((p) => {
        const g = p && p.items && p.items[0];
        this.put({ catalogs: g ? [{ id: g.id, name: g.name, type: g.type }] : [] }, '修改分组成功');
      }).catch(() => {});
  },
  onTags() {
    openPage('/compon/tag-picker/index?mode=flat&categoryCode=STREAM_TAG&title=选择上下游标签', { selected: this.raw.tags || [], searchParams: { categoryCode: 'STREAM_TAG' } })
      .then((p) => this.put({ tags: ((p && p.list) || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'STREAM_TAG' } })) }))
      .catch(() => {});
  },
  toTrends() { go(`/compon/trends-list/index?targetType=VINCI_SC_SPACE&id=${this.data.id}`); },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
