/**
 * 个人数据（原 taro-base page-owner）：昨日 / 近7日 / 近30日 × 添加与流失 / 与客户聊天
 * 指标块驱动折线（添加与流失按 table_data 每日数据）；删除写死测试账号的 connect_private_data 与不渲染的门店分页
 */
const data = require('../../../services/data');
const { getMe } = require('../me');
const { days, mmdd } = require('../lib');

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
  lifetimes: { attached() { this.refresh(); } },
  methods: {
    async refresh() {
      const span = this.data.span;
      this.setData({ state: this.rows ? 'ready' : 'loading' });
      try {
        const me = await getMe();
        const startTime = dayAt(span === 2 ? -30 : -7, 0, 0);
        const endTime = dayAt(-1, 23, 59);
        const [table, chat] = await Promise.all([
          data.fb('/customer_statistics/c/table_data', { startTime, endTime, userId: me.openId }),
          data.fb('/user/c/userChatStat', { dateFrom: dayAt(span === 2 ? -30 : (span === 1 ? -7 : -1), 0, 0), dateTo: endTime, userId: me.openId, groupType: 1 }),
        ]);
        const rows = Array.isArray(table) ? table : [];
        const c = (Array.isArray(chat) ? chat[0] : chat) || {};
        const s = { chatCount: c.chatCount || 0, conversationCount: c.conversationCount || 0, replyRatio: c.replyRatio ? Number(c.replyRatio).toFixed(0) : 0, replyMinute: c.replyMinute || 0, increase: 0, lost: 0, total: 0 };
        const used = span === 0 ? rows.slice(-1) : rows;
        used.forEach((r) => { s.increase += Number(r.increase || 0); s.lost += Number(r.lost || 0); });
        const last = rows[rows.length - 1];
        s.total = (last && last.total) || 0;
        this.rows = rows;
        this.setData({ stat: s, state: 'ready' });
        this.draw();
      } catch (e) { this.setData({ state: 'error' }); }
    },
    draw() {
      if (this.data.tab !== 0) return;
      const ds = days(this.data.span === 2 ? -30 : -7, -1);
      const k = this.data.cur;
      const item = ADD.find((a) => a.key === k) || ADD[0];
      const at = (d) => (this.rows || []).find((r) => String(r.date).slice(0, 10) === d) || {};
      this.setData({ x: ds.map(mmdd), series: [{ name: item.name, data: ds.map((d) => Number(at(d)[k] || 0)), color: 3 }] });
    },
    onSpan(e) { this.setData({ span: Number(e.currentTarget.dataset.i) }); this.refresh(); },
    onTab(e) { const tab = e.detail.index; this.setData({ tab, cur: tab ? 'chatCount' : 'total' }); this.draw(); },
    onCur(e) { if (this.data.tab !== 0) return; this.setData({ cur: e.currentTarget.dataset.k }); this.draw(); },
    loadMore() {},
  },
});
