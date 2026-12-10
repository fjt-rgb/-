/**
 * 接龙数据（原 subpages/activitys/activitys-info 拷贝自门店数据页、不带 id 恒为 0）
 * 重构为接龙维度（A32）：浏览人数 / 参与人数 + 参与人列表（本地切片 20 / 页）；不再调用 statistics；
 * 标题改「接龙数据」（原与详情同名）；页面内校验管理员 / 区域经理
 * 版式复刻原版 Tab「客户数据 / 渠道数据 / 群数据」与两列灰格：原数据按门店 id 取（对接龙恒为 0），接龙维度无接口 → 显示「—」
 */
const svc = require('../../../services/relay');
const { getStaffPosition } = require('../../../utils/seller');

const PAGE = 20;
const AVATAR = 'https://feibingassets.cdn.bcebos.com/icon/%E5%A4%B4%E5%83%8F.svg';

Page({
  data: {
    allowed: true, state: 'loading', name: '', views: 0, actors: 0, list: [], finished: true,
    tabs: ['客户数据', '渠道数据', '群数据'], tab: 0,
    custFields: ['拉新总数', '留存客户', '昨日拉新', '昨日流失', '群数', '群总人数', '群昨日新增', '群总流失', '昨日好友入群数', '昨日门店好友入群数'],
  },
  onTab(e) { this.setData({ tab: e.detail.index }); },

  async onLoad(q) {
    this.id = q.id || '';
    const pos = await getStaffPosition().catch(() => '');
    if (!['ADMIN', 'AREA_MANAGER'].includes(pos)) { this.setData({ allowed: false }); return; }
    if (!this.id) { this.setData({ state: 'missing' }); return; }
    this.load();
  },
  onPullDownRefresh() { if (this.data.allowed && this.id) this.load(); else wx.stopPullDownRefresh(); },
  onReachBottom() { this.more(); },

  async load() {
    if (!this.all) this.setData({ state: 'loading' });
    try {
      const res = await svc.info(this.id, { silent: true });
      const a = res.data;
      if (!a || !a.id) { this.setData({ state: 'missing' }); return; }
      const d = svc.decorate(a);
      this.all = (a.actors || []).map((p, i) => ({
        k: `${p.id || p.userId || ''}${i}`,
        name: p.nickName || '匿名',
        avatar: p.avatar || p.avatarUrl || AVATAR,
        time: svc.fmt(p.createdTime, true),
      }));
      this.setData({ state: 'ready', name: a.name || '未命名接龙', views: d.views, actors: this.all.length, list: this.all.slice(0, PAGE), finished: this.all.length <= PAGE });
    } catch (e) {
      this.setData({ state: this.all ? 'ready' : 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },
  more() {
    if (!this.all || this.data.finished) return;
    const n = this.data.list.length;
    const next = this.all.slice(n, n + PAGE);
    const patch = {};
    next.forEach((it, i) => { patch[`list[${n + i}]`] = it; });
    patch.finished = n + next.length >= this.all.length;
    this.setData(patch);
  },
});
