/**
 * 接龙详情（原 subpages/activitys/activitys-detail，InfoPage 青色 → info-shell theme=brand）：接龙 Tab · 设置 Tab
 * 版式复刻原版：接龙数据大数字两栏（.statis-lg）、活动标签、最新动态
 * 重构：标签统一读写 metadata.tagList、刷新统一用 /info；接龙数据卡带 id 进接龙数据页（A32）；
 *       动态按 VINCI_SC_ACTIVITY + 接龙 id（原按 task_v2）；分组单选含「默认分组」可回到默认；页面内校验管理员 / 区域经理
 */
const svc = require('../../../services/relay');
const { go, openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffPosition } = require('../../../utils/seller');

const A = 'https://feibingassets.cdn.bcebos.com';

Page({
  data: {
    allowed: true,
    state: 'loading',
    id: '',
    tab: 0,
    tabs: [
      { title: '接龙', icon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E6%9C%AA%E6%BF%80%E6%B4%BB.svg`, selectedIcon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E5%B7%B2%E6%BF%80%E6%B4%BB.svg` },
      { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    heroIcon: `${A}/common/%E7%BE%A4%E6%8E%A5%E9%BE%99%E7%99%BD%E8%89%B2.svg`,
    d: {},
    trends: [], trendsLoading: true, trendsError: false,
  },

  async onLoad(q) {
    this.setData({ id: q.id || '' });
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    this.load();
    this.loadTrends();
  },
  onPullDownRefresh() { Promise.all([this.load(), this.loadTrends()]).then(() => wx.stopPullDownRefresh()); },

  async load() {
    if (!this.raw) this.setData({ state: 'loading' });
    try {
      const res = await svc.info(this.data.id, { silent: true });
      const a = res.data;
      if (!a || !a.id) { this.setData({ state: 'missing' }); return; }
      this.raw = a;
      const d = svc.decorate(a);
      const group = svc.groupOf(a);
      this.tags = d.tags;
      this.setData({
        state: 'ready',
        d: {
          name: a.name || '未命名接龙',
          desc: [group ? group.name : svc.DEFAULT_GROUP.name, d.typeName, d.day].filter(Boolean).join(' '),
          views: d.views,
          actors: d.actors,
          status: d.published ? '已发布' : '未发布',
          canAnswer: a.type === 'QUESTION_REWARD',
          tags: d.tags.map((t) => t.name).filter(Boolean),
          group: group ? group.name : svc.DEFAULT_GROUP.name,
        },
      });
    } catch (e) {
      this.setData({ state: this.raw ? 'ready' : 'error' });
    }
  },
  async loadTrends() {
    this.setData({ trendsLoading: true, trendsError: false });
    try {
      const res = await svc.footprints(this.data.id, { silent: true });
      this.setData({ trends: res.data || [], trendsLoading: false });
    } catch (e) { this.setData({ trendsLoading: false, trendsError: true }); }
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },
  onAnswer() {
    if (!this.data.allowed || this.data.state !== 'ready' || !this.data.d.canAnswer || !this.raw?.id) return;
    go(`/pages/subpackage/activity/question-reward/index?id=${encodeURIComponent(this.raw.id)}`);
  },
  onData() { go(`/subpages/activitys/activitys-info/index?id=${this.data.id}`); },
  async onTags() {
    const r = await openPage(`/compon/tag-picker/index?mode=flat&categoryCode=ACTIVITY_TAG&title=${encodeURIComponent('选择活动标签')}`, { selected: this.tags || [] }).catch(() => null);
    if (!r) return;
    const tagList = (r.list || []).map((t) => ({ id: t.id, name: t.name, code: t.code, metadata: { ...(t.metadata || {}), code: 'ACTIVITY_TAG' } }));
    try {
      await svc.update({ ...this.raw, metadata: { ...(this.raw.metadata || {}), tagList: JSON.stringify(tagList) } });
      toast('修改标签成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  async onGroup() {
    const cur = svc.groupOf(this.raw);
    const item = await openPage(`/pages/subpackage/group/single-select/index?kind=activity&source=group&checkId=${(cur && cur.id) || 'default'}`, undefined, 'choose').catch(() => undefined);
    if (item === undefined) return;
    const cat = item ? { id: item.id, name: item.name } : svc.DEFAULT_GROUP;
    try {
      await svc.update({ ...this.raw, catalogs: [cat], metadata: { ...(this.raw.metadata || {}), catalogs: JSON.stringify([cat]) } });
      toast('修改分组成功', 'success');
      this.load();
    } catch (e) { /* 请求层已提示 */ }
  },
  onTagManage() { go('/pages/subpackage/tag/tag-list/index?type=ACTIVITY_TAG'); },
  onAllTrends() { go(`/compon/trends-list/index?targetType=VINCI_SC_ACTIVITY&id=${this.data.id}`); },
});
