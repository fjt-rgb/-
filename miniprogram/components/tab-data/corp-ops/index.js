/**
 * 企业数据 › 运营（原 taro-base page-corp：corp-tab-overview / corp-tab-usage / corp-tab-portrait）
 * 页签 总览 / 使用统计 / 收入统计 / 画像统计（同原版顺序）
 * 总览：昨日数据 + 实时访问；使用统计：行为（对比 / 每日新增好友 / 到店次数分布）、来源、留存（趋势 + 表）、拉新（仅拉新评分企业）
 * 画像统计：性别分布，占比由用户量算出
 * B1：收入统计（原请求已注释、恒 0）、来源分布（无接口）保留入口，显示空状态
 */
const data = require('../../../services/data');
const { day, days, mmdd } = require('../lib');

const RET_COLS = ['num1', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num15', 'num21', 'num30'];
const RET_HEAD = ['1日后', '2日后', '3日后', '4日后', '5日后', '6日后', '7日后', '15日后', '21日后', '30日后'];
const GENDER = { 0: '未知', 1: '男', 3: '女', 2: '女' };
const LX_ORDER = ['优秀', '良好', '及格', '不及格', '未拉新'];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String },
  data: {
    sub: 0, subs: ['总览', '使用统计', '收入统计', '画像统计'], usage: 0, usages: ['行为', '来源', '留存'], lx: false,
    cmpRange: 0, cmpMetric: 0, cmp: { x: [], series: [] },
    addRange: 0, add: { x: [], series: [] },
    shop: { x: ['1次', '2次', '3-5次', '6-10次', '>10次'], series: [] },
    retRange: 0, ret: { x: [], series: [] }, retRows: [], RET_HEAD,
    gRange: 0, genders: [],
    lxRows: [],
    st: {},
  },
  observers: {
    sellerId(sid) {
      if (!sid) return;
      const lx = data.inList('lx', sid);
      this.setData({ lx, usages: lx ? ['行为', '来源', '留存', '拉新'] : ['行为', '来源', '留存'] });
      this.refresh();
    },
  },
  methods: {
    refresh() {
      const { sub, usage } = this.data;
      if (sub === 0) {
        ['#rt', '#yd'].forEach((s) => { const c = this.selectComponent(s); if (c && this.ov) c.refresh(); });
        this.ov = true;
      } else if (sub === 1) {
        if (usage === 0) { this.loadCmp(); this.loadAdd(); this.loadShop(); } else if (usage === 2) this.loadRet(); else if (usage === 3) this.loadLx();
      } else if (sub === 3) this.loadGender();
    },
    state(k, v) { this.setData({ [`st.${k}`]: v }); },
    async run(k, fn) {
      this.state(k, 'loading');
      try { await fn(); this.state(k, 'ready'); } catch (e) { this.state(k, 'error'); }
    },
    onSub(e) { this.setData({ sub: e.detail.index }); this.refresh(); },
    onUsage(e) { this.setData({ usage: Number(e.currentTarget.dataset.i) }); this.refresh(); },
    onRetry(e) { const k = e.currentTarget.dataset.k; ({ cmp: this.loadCmp, add: this.loadAdd, shop: this.loadShop, ret: this.loadRet, lx: this.loadLx, g: this.loadGender })[k].call(this); },

    /* 行为数据对比：h5visit_num */
    loadCmp() {
      return this.run('cmp', async () => {
        const rows = await data.stat(this.data.sellerId, 'h5visit_num', { startDate: day(this.data.cmpRange ? -30 : -7), endDate: day(-1) });
        this.cmpRows = Array.isArray(rows) ? rows : [];
        this.drawCmp();
      });
    },
    drawCmp() {
      const k = this.data.cmpMetric ? 'h5visit_nums' : 'h5visit_times';
      const rows = this.cmpRows || [];
      this.setData({ cmp: { x: rows.map((r) => mmdd(String(r.stat_date).slice(0, 10))), series: [{ name: this.data.cmpMetric ? '扫码人数' : '扫码次数', data: rows.map((r) => Number(r[k] || 0)), color: 1 }] } });
    },
    onCmpRange(e) { this.setData({ cmpRange: e.detail.index }); this.loadCmp(); },
    onCmpMetric(e) { this.setData({ cmpMetric: e.detail.index }); this.drawCmp(); },

    /* 每日新增好友：common_seller_stat.add_nums */
    loadAdd() {
      return this.run('add', async () => {
        const from = this.data.addRange ? -30 : -7;
        const rows = await data.stat(this.data.sellerId, 'common_seller_stat', { startDate: day(from), endDate: day(-1) });
        const ds = days(from, -1);
        const at = (d) => (rows || []).find((r) => String(r.stat_date).slice(0, 10) === d) || {};
        this.setData({ add: { x: ds.map(mmdd), series: [{ name: '新增好友', data: ds.map((d) => Number(at(d).add_nums || 0)), color: 0 }] } });
      });
    },
    onAddRange(e) { this.setData({ addRange: e.detail.index }); this.loadAdd(); },

    /* 到店次数分布：rpt_scancode_stat */
    loadShop() {
      return this.run('shop', async () => {
        const rows = await data.stat(this.data.sellerId, 'rpt_scancode_stat', {});
        const r = (rows || [])[0] || {};
        const n = (k) => Number(r[k] || 0);
        this.setData({ 'shop.series': [{ name: '人数', type: 'bar', color: 1, data: [n('scan_nums_1'), n('scan_nums_2'), n('scan_nums_3') + n('scan_nums_4') + n('scan_nums_5'), n('scan_nums_6-10'), n('scan_nums_10+')] }] });
      });
    },

    /* 留存：vinci_rpt_custome_login_stat */
    loadRet() {
      return this.run('ret', async () => {
        const rows = await data.stat(this.data.sellerId, 'vinci_rpt_custome_login_stat', { startDate: day(this.data.retRange ? -30 : -7), endDate: day(-1) });
        const list = Array.isArray(rows) ? rows : [];
        const pct = (v) => (v === undefined || v === null || v === '' ? '-' : `${(Number(v) * 100).toFixed(2)}%`);
        this.setData({
          ret: { x: list.map((r) => mmdd(String(r.stat_date).slice(0, 10))), series: [{ name: '1日后留存', data: list.map((r) => Number(r.num0 || 0)), color: 3 }] },
          retRows: list.map((r) => ({ date: String(r.stat_date).slice(0, 10), users: r.add_nums != null ? r.add_nums : '-', cells: RET_COLS.map((c) => pct(r[c])) })),
        });
      });
    },
    onRetRange(e) { this.setData({ retRange: e.detail.index }); this.loadRet(); },

    /* 拉新评分：各省战区 */
    loadLx() {
      return this.run('lx', async () => {
        const list = await data.lxData(this.data.sellerId, day(0));
        const rows = (Array.isArray(list) ? list : []).map((p) => {
          const pn = p.provinceName || '';
          const title = pn.includes('省') ? `${pn.split('省')[0]}战区` : (pn.includes('市') ? `${pn.split('市')[0]}战区` : pn);
          const grades = (p.gradeDatas || []).slice().sort((a, b) => LX_ORDER.indexOf(a.grade) - LX_ORDER.indexOf(b.grade)).map((g) => ({
            grade: `${g.grade}(${g.count})`,
            shops: (g.shopLxDatas || []).map((s) => {
              const m = /（(.*?)）/.exec(s.shopName || '');
              return `${m ? m[1] : s.shopName}(${s.lxNums})`;
            }).join('、'),
          }));
          return { title: `${title}(${p.shopCount || 0})`, grades };
        });
        this.setData({ lxRows: rows });
      });
    },

    /* 性别分布：scan_gender */
    loadGender() {
      return this.run('g', async () => {
        const r = this.data.gRange;
        const rows = await data.stat(this.data.sellerId, 'scan_gender', { startDate: day(r === 0 ? -1 : (r === 1 ? -7 : -30)), endDate: day(-1) });
        const list = Array.isArray(rows) ? rows : [];
        const total = list.reduce((s, x) => s + Number(x.size || 0), 0);
        this.setData({ genders: list.map((x) => ({ name: GENDER[x.gender] || '未知', size: Number(x.size || 0), pct: total ? ((Number(x.size || 0) / total) * 100).toFixed(1) : '0.0' })) });
      });
    },
    onGRange(e) { this.setData({ gRange: e.detail.index }); this.loadGender(); },
  },
});
