/**
 * 上下游分包工具：类型表、日期、批量并发、企微选人、卡片视图映射、动态分组
 * 来源：src/subpages/stream/*、taro-base/utils（getOffsetDate、selectEnterpriseContact）、taro-base/components/Trends
 */
const svc = require('../../services/stream');
const { formatDate } = require('../../utils/util');
const { qy } = require('../../utils/wx');
const { getStaffPosition } = require('../../utils/seller');

/** 页内权限（同门店 lib.isAdmin）：上下游只许企业管理员，规则见 components/tab-manage/menu.js 组织和协同 root */
async function isAdmin() { return (await getStaffPosition().catch(() => '')) === 'ADMIN'; }

function parse(v, fb) {
  if (v == null || v === '') return fb;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch (e) { return fb; }
}

/** 偏移 n 天的 YYYY-MM-DD */
function offsetDate(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return formatDate(d, 'YYYY-MM-DD');
}
function dateRange(start, end) {
  const out = [];
  const s = new Date(start.replace(/-/g, '/'));
  const e = new Date(end.replace(/-/g, '/'));
  for (let d = s; d <= e && out.length < 400; d = new Date(d.getTime() + 864e5)) out.push(formatDate(d, 'YYYY-MM-DD'));
  return out;
}
/** 区间标签统一「12.01 ~ 12.07」 */
const rangeLabel = (s, e) => `${s.slice(5).replace('-', '.')} ~ ${e.slice(5).replace('-', '.')}`;

/** 完整类型表（内置 + 自定义），缓存在模块内 */
let typeCache = null;
async function loadTypeMap(force) {
  if (typeCache && !force) return typeCache;
  const custom = await svc.listCustomTypes().catch(() => []);
  const list = svc.BUILTIN_GROUPS.flatMap((g) => g.children).concat(custom);
  typeCache = { list, custom, map: list.reduce((m, t) => { m[t.id] = t.name; return m; }, {}) };
  return typeCache;
}

/** 批量并发执行，汇总成功 / 失败条数 */
async function batch(items, fn) {
  const rs = await Promise.all(items.map((it) => Promise.resolve().then(() => fn(it)).then(() => true, () => false)));
  const ok = rs.filter(Boolean).length;
  return { ok, fail: rs.length - ok };
}
function batchToast(action, r) {
  wx.showToast({ title: r.fail ? `${action}成功${r.ok}条，失败${r.fail}条` : `${action}成功`, icon: r.fail ? 'none' : 'success' });
}

/** 企业微信通讯录选人（多选），返回 [{id, name}] */
async function pickStaffs(selectedIds, mode = 'multi') {
  await qy.checkSession().catch(() => null);
  const res = await qy.selectEnterpriseContact({
    fromDepartmentId: 0, mode, type: ['user'], selectedUserIds: selectedIds || [],
  });
  const users = (res && res.result && res.result.userList) || [];
  return users.map((u) => ({ id: u.id, name: u.name || u.id, avatar: u.avatar || '' }));
}

/** 上下游卡视图 */
function streamView(s, typeMap) {
  const md = s.metadata || {};
  const owner = parse(md.owner, null);
  return {
    id: s.id,
    cover: md.cover || md.logo || '',
    name: s.name || '',
    typeName: (typeMap && typeMap[s.type]) || '',
    brief: s.brief || '暂无简介',
    owner: (owner && (owner.login || owner.name)) || '',
    corpid: (s.seller && s.seller.id) || s.sellerId || '',
    time: formatDate(s.createdTime, 'YYYY-MM-DD HH:mm'),
    tags: (s.tags || []).map((t) => t.name).filter(Boolean),
  };
}

/** 商家卡视图 */
function sellerView(s) {
  const md = s.metadata || {};
  const st = s.corpStatisticsVo || {};
  const fac = s.type === 'FACILITATOR';
  return {
    id: s.id,
    logo: s.logo || md.logo || '',
    name: s.name || s.description || '',
    industry: md.corp_sub_industry || md.corp_industry || '',
    facilitator: fac,
    desc: fac ? (s.name || '') : (s.description || s.name || ''),
    stats: fac
      ? [{ k: '伙伴数', v: s.facilitatorSellerCount || 0 }, { k: '客户数', v: s.defaultSellerCount || 0 }]
      : [{ k: '昨日新增', v: st.yesterdayIncreaseCustomerCount || 0 }, { k: '7日新增', v: st.weekIncreaseCustomerCount || 0 },
        { k: '现有门店', v: s.shopCount || 0 }, { k: '客户总数', v: st.lxCustomerCount || 0 }],
    time: s.createdTime ? formatDate(s.createdTime, 'YYYY-MM-DD HH:mm:ss') : '-',
  };
}

/** 动态对象名（原 Trends 的多字段兜底） */
function trendName(fp) {
  const md = (fp.target && fp.target.metadata) || {};
  const tryObj = (v) => {
    const o = parse(v, null);
    if (!o || typeof o !== 'object') return '';
    const x = Array.isArray(o) ? o[0] || {} : o;
    return x.name || x.realName || x.nickName || '';
  };
  if (md.target_dto && !/[{}]/.test(md.target_dto)) return md.target_dto;
  return tryObj(md.params) || tryObj(md.target_dto) || tryObj(md.result) || tryObj(md.metada) || '未查询到相关信息';
}

const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
/** 动态按 年 › 月 › 日 分组 */
function groupTrends(list) {
  const today = formatDate(Date.now());
  const years = [];
  (list || []).slice().sort((a, b) => b.createdTime - a.createdTime).forEach((fp) => {
    const d = new Date(fp.createdTime);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const dd = formatDate(d, 'DD');
    let Y = years.find((x) => x.y === y);
    if (!Y) { Y = { y, months: [] }; years.push(Y); }
    let M = Y.months.find((x) => x.m === m);
    if (!M) { M = { m, days: [] }; Y.months.push(M); }
    let D = M.days.find((x) => x.d === dd);
    if (!D) { D = { d: dd, week: formatDate(d) === today ? '今天' : WEEK[d.getDay()], items: [] }; M.days.push(D); }
    if (D.items.length < 20) {
      D.items.push({
        id: fp.id, targetId: fp.target && fp.target.id, name: trendName(fp),
        action: (fp.target && fp.target.name) || '',
        user: (fp.user && ((fp.user.login || '').length >= 10 ? fp.user.nickName : fp.user.login)) || '',
        corpid: fp.sellerId || '', time: formatDate(d, 'HH:mm'),
      });
    }
  });
  return years;
}

module.exports = { isAdmin, parse, offsetDate, dateRange, rangeLabel, loadTypeMap, batch, batchToast, pickStaffs, streamView, sellerView, groupTrends };
