/**
 * 互联 Tab（原 pages/space/index，仅 newVersion 分支）：合作广场 / 联盟 / 企业主页
 * 重构：五张入口卡各自独立跳转；三个子页都接触底分页与下拉刷新，游标放实例；
 * 新建联盟经 eventChannel 回传 saved{type} 后切到该类型并刷新；企业主页改为当前企业（C1）。
 * 不再请求无用的互联活动列表；新版不加活动入口（A20）。
 * 企业主页恢复原三个子页（企业介绍 / 合作品牌 / 联系方式），取当前企业，无数据项显示「—」。
 */
const svc = require('../../services/connect');
const { getSellerInfo, getStaffInfo } = require('../../utils/seller');
const { openPage, go } = require('../../utils/nav');

const PAGE_SIZE = 20;
const SUBS = ['合作广场', '联盟', '企业主页'];
const MINE = ['我发起的', '我参与的'];
const CORP_TABS = ['企业介绍', '合作品牌', '联系方式'];
const NONE = '—';
const val = (...vs) => { const v = vs.find((x) => x !== undefined && x !== null && String(x).trim() !== ''); return v === undefined ? NONE : String(v); };

Component({
  options: { addGlobalClass: true },
  data: {
    statusH: 20, navH: 44,
    subs: SUBS, sub: 0,
    types: svc.ALLIANCE_TYPES, typeIdx: 0,
    mineItems: MINE, mineIdx: 0,
    list: [], loading: false, finished: false, error: '', inited: false,
    corpTabs: CORP_TABS, corpTab: 0,
    corp: null, corpRows: [], contactRows: [], corpState: 'loading',
  },
  lifetimes: {
    attached() {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;
      const statusH = win.statusBarHeight || 20;
      const navH = menu && menu.top ? (menu.top - statusH) * 2 + menu.height : 44;
      this.setData({ statusH, navH });
      this.setBarColor();
      this.cursor = { pageNum: 1, seq: 0 };
      this.refresh();
    },
  },
  methods: {
    /** 白头配黑色状态栏文字（原把前景设成白色，看不见） */
    setBarColor() {
      if (wx.setNavigationBarColor) wx.setNavigationBarColor({ frontColor: '#000000', backgroundColor: '#ffffff', fail() {} });
    },

    /** 宿主 onShow：超过 60 秒未刷新才重拉，避免每次回到 Tab 都请求 */
    show() {
      this.setBarColor();
      if (this.lastLoad && Date.now() - this.lastLoad > 60000) this.refresh();
    },

    /** 宿主下拉刷新：当前子页都刷新（原只有合作广场生效） */
    refresh() {
      if (this.data.sub === 2) return this.loadCorp();
      return this.loadList(true);
    },

    loadMore() {
      if (this.data.sub === 2) return Promise.resolve();
      return this.loadList(false);
    },

    async listParams() {
      const { sub, typeIdx, mineIdx } = this.data;
      if (sub === 0) return { type: svc.ALLIANCE_TYPES[typeIdx].type };
      // 联盟子页：我发起的 / 我参与的按员工 name 过滤（D10：默认后端支持）
      const staff = await getStaffInfo().catch(() => null);
      const who = (staff && (staff.name || staff.nickName)) || '';
      return mineIdx === 0 ? { creatorId: who } : { memberId: who };
    },

    async loadList(reset) {
      const c = this.cursor;
      if (!reset && (this.data.loading || this.data.finished)) return;
      if (reset) { c.seq += 1; c.pageNum = 1; }
      const seq = c.seq;
      this.setData({ loading: true, error: '', ...(reset ? { finished: false } : {}) });
      try {
        const params = await this.listParams();
        const res = await svc.listSpaces({ ...params, pageNum: c.pageNum, pageSize: PAGE_SIZE }, { silent: true });
        if (seq !== c.seq) return;
        const rows = res.data || [];
        const list = c.pageNum === 1 ? rows : this.data.list.concat(rows);
        c.pageNum += 1;
        this.lastLoad = Date.now();
        this.setData({ list, loading: false, inited: true, finished: rows.length < PAGE_SIZE || list.length >= (res.total || 0) });
      } catch (e) {
        if (seq !== c.seq) return;
        this.setData({ loading: false, inited: true, error: '加载失败，请稍后重试' }); // 不弹后端原话
      }
    },

    /**
     * 企业主页：当前企业信息（C1）。行目复刻原「企业概况」五行 + 原「联系方式」四行；
     * 原为写死的另一家企业，现取当前企业，接口没有的字段显示「—」（不照搬假数据）。
     */
    async loadCorp() {
      this.setData({ corpState: 'loading' });
      try {
        const s = await getSellerInfo(true);
        if (!s) throw new Error('no seller');
        const md = s.metadata || {};
        // 法人、注册资金、成立时间、地址、网址、公众号、联系人：企业信息接口暂无字段（C1），显示「—」
        const corpRows = [
          { name: '公司名称', value: val(md.corp_full_name, s.description, s.name) },
          { name: '法人代表', value: NONE },
          { name: '注册资金', value: NONE },
          { name: '成立时间', value: NONE },
          { name: '公司地址', value: NONE },
          { name: '行业类型', value: val(md.corp_sub_industry, md.corp_industry) },
          { name: '员工规模', value: val(md.corp_scale) },
          { name: '企业介绍', value: val(md.introduction) },
        ];
        const contactRows = [
          { name: '公司网址', value: NONE, copy: true },
          { name: '公众号', value: NONE },
          { name: '公司地址', value: NONE },
          { name: '联系人', value: NONE },
        ];
        this.lastLoad = Date.now();
        this.setData({ corp: s, corpRows, contactRows, corpState: 'ready' });
      } catch (e) {
        this.setData({ corpState: 'error' });
      }
    },

    onCorpTab(e) {
      const corpTab = Number(e.currentTarget.dataset.i);
      if (corpTab !== this.data.corpTab) this.setData({ corpTab });
    },

    onCopy(e) {
      wx.setClipboardData({ data: String(e.currentTarget.dataset.v || '') });
    },

    onSub(e) {
      const sub = Number(e.currentTarget.dataset.i);
      if (sub === this.data.sub) return;
      this.setData({ sub, list: [], inited: false });
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
      this.refresh();
    },
    onType(e) {
      const typeIdx = Number(e.currentTarget.dataset.i);
      if (typeIdx === this.data.typeIdx) return;
      this.setData({ typeIdx, list: [], inited: false });
      this.loadList(true);
    },
    onMine(e) {
      const mineIdx = Number(e.currentTarget.dataset.i);
      if (mineIdx === this.data.mineIdx) return;
      this.setData({ mineIdx, list: [], inited: false });
      this.loadList(true);
    },
    onRetry() { this.refresh(); },
    toSquare() { this.setData({ sub: 0, list: [], inited: false }); this.loadList(true); },

    /** 添加联盟：并入上下游 space-form?kind=union；回传 saved{type} 后切到该类型并刷新 */
    onCreate(e) {
      const t = svc.ALLIANCE_TYPES[Number(e.currentTarget.dataset.i)];
      const url = `/subpages/stream/space-form/index?kind=union&type=${t.type}&typeName=${encodeURIComponent(t.name)}`;
      openPage(url, undefined, 'saved').then((saved) => {
        const idx = svc.ALLIANCE_TYPES.findIndex((x) => x.type === ((saved && saved.type) || t.type));
        this.setData({ sub: 0, typeIdx: idx < 0 ? 0 : idx, list: [], inited: false });
        this.loadList(true);
      }).catch(() => {});
    },

    toCorpDetail() {
      if (this.data.corp) go(`/subpages/customer/seller-detail/index?id=${this.data.corp.id}`);
    },
  },
});
