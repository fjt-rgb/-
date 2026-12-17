/**
 * 个人数据（原 taro-base page-owner）：昨日 / 近7日 / 近30日 × 添加与流失 / 与客户聊天
 * 指标块驱动折线（添加与流失按 table_data 每日数据）；删除写死测试账号的 connect_private_data 与不渲染的门店分页
 */
const data = require('../../../services/data');
const { getMe } = require('../me');
const { days, mmdd, formatDate } = require('../lib');

const DAY = 864e5;
function dayAt(offset, h, m) { const d = new Date(Date.now() + offset * DAY); d.setHours(h, m, 0, 0); return d.getTime(); }
const ADD = [
  { key: 'total', name: '我的客户总数' },
  { key: 'increase', name: '我的新增客户' },
  { key: 'lost', name: '我的流失客户' },
];
const CHAT = [
  { key: 'chatCount', name: '我的聊天总数' },
  { key: 'conversationCount', name: '我的发送消息数' },
  { key: 'replyRatio', name: '我的已回复聊天占比', unit: '%' },
  { key: 'replyMinute', name: '我的平均首次回复时长', unit: '分' },
];

Component({
  options: { addGlobalClass: true },
  data: { spans: ['昨日', '近7日', '近30日'], span: 0, tab: 0, tabs: ['添加与流失', '与客户聊天'], ADD, CHAT, stat: {}, cur: 'total', state: 'loading', x: [], series: [] },
  lifetimes: {
    attached() { this.load(); },
    detached() { this.disposed = true; },
  },
  methods: {
    refresh() { return this.load(true); },
    async load(force = false) {
      const { span, tab } = this.data;
      const seq = this.loadSeq = (this.loadSeq || 0) + 1;
      const active = () => !this.disposed && this.loadSeq === seq;
      this.setData({ state: 'loading' });
      try {
        const me = await getMe();
        if (!active()) return;
        if (!me.openId || !me.sellerId) throw new Error('未获取到员工信息');
        const endTime = dayAt(-1, 23, 59);
        const scope = JSON.stringify([me.sellerId, me.openId, endTime]);
        if (force || this.resultScope !== scope) {
          this.resultScope = scope;
          this.results = {};
        }
        const key = `${tab}:${span}`;
        const cached = this.results[key];
        let result = cached && Date.now() - cached.savedAt < 30000 ? cached.result : null;
        if (!result) {
          result = tab === 0 ? await this.loadCustomers(me.openId, span, endTime) : await this.loadChats(me.openId, span, endTime);
          if (!active()) return;
          this.results[key] = { result, savedAt: Date.now() };
        }
        this.rows = result.rows;
        this.setData({ stat: result.stat, state: 'ready' });
        this.draw();
      } catch (e) {
        if (active()) this.setData({ state: 'error' });
      }
    },
    async loadCustomers(userId, span, endTime) {
      const startTime = dayAt(span === 2 ? -30 : -7, 0, 0);
      const table = await data.fb('/customer_statistics/c/table_data', { startTime, endTime, userId });
      const rows = Array.isArray(table) ? table : [];
      const stat = { increase: 0, lost: 0, total: 0 };
      const yesterday = formatDate(endTime);
      const daily = rows.find((row) => String(row.date).slice(0, 10) === yesterday);
      const used = span === 0 ? [daily || {}] : rows;
      used.forEach((r) => { stat.increase += Number(r.increase || 0); stat.lost += Number(r.lost || 0); });
      stat.total = (daily && daily.total) || 0;
      return { stat, rows };
    },
    async loadChats(userId, span, dateTo) {
      const dateFrom = dayAt(span === 2 ? -30 : (span === 1 ? -7 : -1), 0, 0);
      const chat = await data.fb('/user/c/userChatStat', { dateFrom, dateTo, userId, groupType: 1 });
      const row = (Array.isArray(chat) ? chat[0] : chat) || {};
      return { stat: { chatCount: row.chatCount || 0, conversationCount: row.conversationCount || 0,
        replyRatio: row.replyRatio ? Number(row.replyRatio).toFixed(0) : 0, replyMinute: row.replyMinute || 0 } };
    },
    draw() {
      if (this.data.tab !== 0) return;
      const ds = days(this.data.span === 2 ? -30 : -7, -1);
      const k = this.data.cur;
      const item = ADD.find((a) => a.key === k) || ADD[0];
      const at = (d) => (this.rows || []).find((r) => String(r.date).slice(0, 10) === d) || {};
      this.setData({ x: ds.map(mmdd), series: [{ name: item.name, data: ds.map((d) => Number(at(d)[k] || 0)), color: 3 }] });
    },
    onSpan(e) {
      const span = Number(e.currentTarget.dataset.i);
      if (span === this.data.span) return;
      this.setData({ span });
      this.load();
    },
    onTab(e) {
      const tab = e.detail.index;
      if (tab === this.data.tab) return;
      this.setData({ tab, cur: tab ? 'chatCount' : 'total' });
      this.load();
    },
    onCur(e) { if (this.data.tab !== 0) return; this.setData({ cur: e.currentTarget.dataset.k }); this.draw(); },
    loadMore() {},
  },
});
