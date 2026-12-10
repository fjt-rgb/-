/**
 * 最新动态（原 taro-base components/Trends，全工程唯一实现）
 * footprints 按时间倒序，年 → 月 → 日分组；每日最多 limit 条
 * properties: list（footprints 原始数组）· limit · loading · error · emptyText · targetType
 *   autoLink：计划 / 任务类条目点击直接进详情（同 compon/trends-list）；不设则由页面处理 itemtap
 * events: retry · itemtap {item}（原始 footprint）
 */
const { go } = require('../../utils/nav');
const { isQy } = require('../../utils/env');
const { pad } = require('../../utils/util');

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const LINKS = {
  plan: (id) => `/subpages/task/plan-detail/index?id=${id}`,
  task_v2: (id) => `/subpages/task/task-detail/index?id=${id}`,
};
const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };
const isObj = (s) => typeof s === 'string' && /[{}]/.test(s);

/** 原 Trends 的对象名称取值顺序 */
function objectName(meta) {
  const m = meta || {};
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

const toDate = (v) => new Date(typeof v === 'string' ? v.replace(/-/g, '/') : v);

/** 副标题：target_dto 为数组时取第一项名称 */
function subName(meta) {
  const dto = meta && typeof meta.target_dto === 'string' && /^\s*\[/.test(meta.target_dto) ? parse(meta.target_dto) : null;
  return (Array.isArray(dto) && dto[0] && dto[0].name) || '';
}

function build(sorted, targetType, limit, autoLink) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
  const years = [];
  sorted.forEach((it, idx) => {
    const d = toDate(it.createdTime);
    if (Number.isNaN(d.getTime())) return;
    const y = d.getFullYear(); const m = d.getMonth() + 1; const day = d.getDate();
    let Y = years.find((x) => x.y === y); if (!Y) { Y = { y, months: [] }; years.push(Y); }
    let M = Y.months.find((x) => x.m === m); if (!M) { M = { m, days: [] }; Y.months.push(M); }
    let D = M.days.find((x) => x.dn === day);
    if (!D) { D = { d: pad(day), dn: day, week: `${y}-${d.getMonth()}-${day}` === todayKey ? '今天' : WEEK[d.getDay()], items: [] }; M.days.push(D); }
    if (D.items.length >= limit) return;
    const target = it.target || {};
    const type = it.targetType || target.type || targetType;
    const user = it.user || {};
    D.items.push({
      key: it.id || idx,
      idx,
      title: objectName(target.metadata),
      sub: subName(target.metadata),
      action: target.name || '',
      operator: (user.login && user.login.length >= 10 ? user.nickName : user.login) || user.nickName || '',
      sellerId: it.sellerId || '',
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      link: autoLink && LINKS[type] && target.id ? LINKS[type](target.id) : '',
    });
  });
  const desc = (k) => (a, b) => b[k] - a[k];
  years.sort(desc('y')).forEach((Y) => { Y.months.sort(desc('m')).forEach((M) => M.days.sort(desc('dn'))); });
  return years;
}

Component({
  properties: {
    list: { type: Array, value: [] },
    limit: { type: Number, value: 20 },
    targetType: String,
    autoLink: Boolean,
    loading: Boolean,
    error: Boolean,
    emptyText: { type: String, value: '暂无相关动态信息' },
  },
  data: { years: [], qy: true },
  observers: {
    'list, targetType, limit, autoLink': function (list, t, limit, autoLink) {
      this.sorted = (list || []).slice().sort((a, b) => toDate(b.createdTime) - toDate(a.createdTime));
      this.setData({ years: build(this.sorted, t, limit, autoLink) });
    },
  },
  lifetimes: { attached() { this.setData({ qy: isQy() }); } },
  methods: {
    onItem(e) {
      const { link, idx } = e.currentTarget.dataset;
      this.triggerEvent('itemtap', { item: this.sorted[idx] });
      if (link) go(link);
    },
    onRetry() { this.triggerEvent('retry'); },
  },
});
