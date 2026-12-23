/**
 * 所有动态（taro-base compon/list/trends-list + components/Trends）：某对象的操作日志，年 → 月 → 日分组
 * 计划、任务和订单动态可打开对应详情。
 * 打开：go('/compon/trends-list/index?targetType=task_v2&id=')
 */
const pagedList = require('../../behaviors/paged-list');
const { go } = require('../../utils/nav');
const { isQy } = require('../../utils/env');
const { pad, toDate } = require('../../utils/util');
const svc = require('../../services/common');

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const LINKS = {
  plan: (id) => `/subpages/task/plan-detail/index?id=${id}`,
  task_v2: (id) => `/subpages/task/task-detail/index?id=${id}`,
  VINCI_TC_ORDER: (id) => `/pages/subpackage/transaction/transaction-detail/index?id=${encodeURIComponent(id)}`,
  VINCI_SC_ACTIVITY: (id) => `/subpages/activitys/activitys-detail/index?id=${encodeURIComponent(id)}`,
  sellerMember: (id) => `/subpages/customer/user-detail/index?id=${encodeURIComponent(id)}`,
  selllerGroupChat: (id) => `/subpages/customer/groupchat-detail/index?id=${encodeURIComponent(id)}`,
};

/** 原 Trends 的对象名称取值顺序：target_dto 字符串 → params.name/realName/nickName → target_dto 对象 → result → metada */
function objectName(meta) {
  const m = meta || {};
  const isObj = (s) => typeof s === 'string' && /[{}]/.test(s);
  const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
  if (m.target_dto && !isObj(m.target_dto)) return m.target_dto;
  const p = isObj(m.params) ? parse(m.params) : null;
  if (p && (p.name || p.realName || p.nickName)) return p.name || p.realName || p.nickName;
  const t = isObj(m.target_dto) ? parse(m.target_dto) : null;
  if (t && (t.realName || t.name || t.nickName)) return t.realName || t.name || t.nickName;
  const r = m.result ? parse(m.result) : null;
  if (r && typeof r === 'object' && (r.name || r.realName || r.nickName)) return r.name || r.realName || r.nickName;
  const md = m.metada ? parse(m.metada) : null;
  if (md && typeof md === 'object' && md.name) return md.name;
  return '未查询到相关信息';
}
function subName(meta) {
  const s = meta && meta.target_dto;
  if (typeof s !== 'string' || !/[{}]/.test(s)) return '';
  try { const v = JSON.parse(s); return (Array.isArray(v) && v[0] && v[0].name) || ''; } catch (e) { return ''; }
}

Page({
  behaviors: [pagedList],
  data: { years: [], qy: true },

  onLoad(q) {
    this.pageSize = 20;
    this.targetType = q.targetType || '';
    this.targetId = q.id || '';
    this.setData({ qy: isQy() });
    this.reload().then(() => this.build());
  },
  onPullDownRefresh() { this.reload().then(() => this.build()); },
  onReachBottom() { this.loadMore().then(() => this.build()); },
  fetchPage({ pageNum, pageSize }) {
    return svc.listFootprints({ type: 'LOG', pageNum, pageSize, targetType: this.targetType, targetId: this.targetId });
  },

  /** 列表 → 年 / 月 / 日分组（每天最多 20 条） */
  build() {
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
    const years = [];
    this.data.list.forEach((it, idx) => {
      const d = toDate(it.createdTime);
      if (Number.isNaN(d.getTime())) return;
      const y = d.getFullYear(); const m = d.getMonth() + 1; const day = d.getDate();
      let Y = years.find((x) => x.y === y); if (!Y) { Y = { y, months: [] }; years.push(Y); }
      let M = Y.months.find((x) => x.m === m); if (!M) { M = { m, days: [] }; Y.months.push(M); }
      let D = M.days.find((x) => x.d === day);
      if (!D) {
        D = { d: pad(day), dn: day, week: `${y}-${d.getMonth()}-${day}` === todayKey ? '今天' : WEEK[d.getDay()], items: [] };
        M.days.push(D);
      }
      if (D.items.length >= 20) return;
      const target = it.target || {};
      const type = it.targetType || target.type || this.targetType;
      const linkFor = LINKS[type] || LINKS[this.targetType];
      const id = it.targetId || target.id;
      const user = it.user || {};
      D.items.push({
        key: it.id || idx,
        title: objectName(target.metadata),
        action: target.name || '',
        sub: subName(target.metadata),
        operator: (user.login && user.login.length >= 10 ? user.nickName : user.login) || user.nickName || '',
        sellerId: it.sellerId || '',
        time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
        link: linkFor && id ? linkFor(id) : '',
      });
    });
    const desc = (k) => (a, b) => b[k] - a[k];
    years.sort(desc('y')).forEach((Y) => { Y.months.sort(desc('m')).forEach((M) => M.days.sort(desc('dn'))); });
    this.setData({ years });
  },

  onItem(e) { const { link } = e.currentTarget.dataset; if (link) go(link); },
});
