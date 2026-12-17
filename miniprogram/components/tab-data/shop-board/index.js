/**
 * 门店看板（合并 taro-base shop-ranking、shop-task-ranking、page-area corp-tab-list / task-tab-list）
 * 区域卡：城市 / 战区宫格，组件内下钻 + 面包屑（path[]{level,type,id,name}，原跳未注册页）
 * mode=shop：搜索 + 12 项排序 + 门店类型 + 复制昨日信息，vinci_shop_rpt_fb_customer_stat 20 条 / 页
 * mode=task：rpt_task_stat_filter_type（中文键映射，D13 不丢首行），20 条 / 页
 * area：战区看板固定战区（{id,name,grade}），不显示区域卡
 * 变更即重查第一页；门店卡进管理 › 门店 shop-detail?tab=data
 */
const data = require('../../../services/data');
const { SHOP_TYPES, SHOP_SORTS, shopUrl, dash, day } = require('../lib');
const { go } = require('../../../utils/nav');

Component({
  options: { addGlobalClass: true },
  properties: {
    sellerId: String,
    mode: { type: String, value: 'shop' },
    area: { type: Object, value: null },
  },
  data: {
    regionType: 0, path: [], regions: [], regionState: 'loading', water: false,
    nameLike: '', sort: 'lx_add_nums_1,desc', sortLabel: '昨日新增', sortDir: 'desc', typeIndex: 0, SHOP_TYPES,
    list: [], total: 0, loading: false, finished: false, error: false, copying: false,
  },
  observers: {
    'sellerId, area': function (sid) {
      if (!sid) return;
      const water = data.inList('water', sid);
      // 水站企业门店类型默认水站
      this.setData({ water, typeIndex: water && this.data.mode === 'shop' ? 3 : 0 });
      this.refresh();
    },
  },
  methods: {
    refresh() {
      if (!this.data.area) this.loadRegions();
      return this.reloadList();
    },
    loadMore() { return this.fetch(false); },

    /* ---------- 区域 ---------- */
    async loadRegions() {
      const { regionType, path, sellerId } = this.data;
      if (path.length >= 3) return;
      const p = { sellerId, type: regionType };
      if (regionType === 0) {
        if (path[0]) p.provinceCode = path[0].id;
        if (path[1]) p.cityCode = path[1].id;
      } else if (path.length) p.wxTagId = path[path.length - 1].id;
      this.setData({ regionState: this.data.regions.length ? 'ready' : 'loading' });
      try {
        const list = await data.shopsCount(p);
        this.setData({ regionState: 'ready', regions: list.map((r) => ({ id: r.id, name: r.name, count: (r.metadata && r.metadata.count) || 0 })) });
      } catch (e) { this.setData({ regionState: 'error' }); }
    },
    onRegionType(e) {
      const t = Number(e.detail.index);
      if (t === this.data.regionType) return;
      this.setData({ regionType: t, path: [], regions: [] });
      this.refresh();
    },
    onRegion(e) {
      const r = this.data.regions[e.currentTarget.dataset.i];
      const path = this.data.path.slice();
      if (path.length === 2) {
        // 第三级：选中 / 取消，不再下钻
        if (path[2] && path[2].id === r.id) path.length = 2; else path[2] = { level: 3, type: this.data.regionType, id: r.id, name: r.name };
        this.setData({ path });
        this.reloadList();
        return;
      }
      path.push({ level: path.length + 1, type: this.data.regionType, id: r.id, name: r.name });
      this.setData({ path, regions: [] });
      this.refresh();
    },
    onCrumb(e) {
      const n = Number(e.currentTarget.dataset.n);
      this.setData({ path: this.data.path.slice(0, n), regions: [] });
      this.refresh();
    },

    /* ---------- 门店列表 ---------- */
    params() {
      const { path, regionType, area, nameLike, sort, typeIndex, mode, sellerId } = this.data;
      const p = {};
      if (area) p[`level${area.grade || (area.metadata && area.metadata.grade) || 1}`] = area.id;
      else if (regionType === 0) {
        if (path[0]) p.provinceName = path[0].name;
        if (path[1]) p.cityName = path[1].name;
        if (path[2]) p.areaName = path[2].name;
      } else path.forEach((x, i) => { p[`level${i + 1}`] = x.id; });
      if (nameLike) p.shopName = nameLike;
      if (mode === 'task') { p.corpId = sellerId; return p; }
      const [field, direction] = sort.split(',');
      p.order = { field, direction };
      if (SHOP_TYPES[typeIndex].value) p.shopType = SHOP_TYPES[typeIndex].value;
      return p;
    },
    reloadList() {
      this.seq = (this.seq || 0) + 1;
      this.page = 0;
      this.taskRows = null;
      this.setData({ list: [], total: 0, finished: false, error: false });
      return this.fetch(true);
    },
    async fetch(reset) {
      if (!reset && (this.data.loading || this.data.finished)) return;
      const seq = this.seq;
      this.setData({ loading: true, error: false });
      try {
        let rows; let total;
        if (this.data.mode === 'task') {
          if (!this.taskRows) {
            let all = await data.taskStat(this.params());
            if (seq !== this.seq) return;
            // 战区任务：只看未执行门店（昨日完成 < 昨日新增）
            if (this.data.area) all = all.filter((r) => Number(r.done_1 || 0) < Number(r.add_1 || 0));
            this.taskRows = all;
          }
          rows = this.taskRows.slice(this.page * 20, this.page * 20 + 20).map((r, i) => ({
            id: r.shop_eid || r.shopId || `${this.page}-${i}`, eid: r.shop_eid || r.shopId || '', name: r.shop || r.shop_name || '—',
            a: [dash(r.add_1), dash(r.add_7), dash(r.add_30)], b: [dash(r.done_1), dash(r.done), dash(r.total)],
          }));
          total = this.taskRows.length;
        } else {
          const res = await data.shopStat(this.data.sellerId, this.params(), this.page, 20);
          if (seq !== this.seq) return;
          rows = res.list.map((r) => ({
            id: r.shop_eid || r.shop_name, eid: r.shop_eid, name: r.shop_name,
            add: [r.lx_add_nums_1, r.lx_add_nums_7, r.lx_add_nums_30].map((v) => v || 0),
            visit: [r.visit_num_1, r.visit_num_7, r.visit_num_30].map((v) => v || 0),
            group: [r.group_customers_news_1, r.group_customers_news_7, r.group_customers_news_30].map((v) => v || 0),
            all: r.lx_all_nums || 0, gu: r.group_retain_custome_nums != null ? r.group_retain_custome_nums : ((r.group_users || 0) - (r.group_customers_lost || 0)), gn: r.group_nums || 0,
          }));
          total = res.total;
        }
        this.page += 1;
        const list = reset ? rows : this.data.list.concat(rows);
        this.setData({ list, total, loading: false, finished: list.length >= total || !rows.length });
      } catch (e) {
        if (seq !== this.seq) return;
        this.setData({ loading: false, error: true });
      }
    },
    onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reloadList(); },
    onSort() {
      const [field, dir] = this.data.sort.split(',');
      wx.showActionSheet({
        itemList: SHOP_SORTS.map((s) => `按${s.label}排序${s.value === field ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}`),
        success: ({ tapIndex }) => {
          const s = SHOP_SORTS[tapIndex];
          const next = s.value === field && dir === 'desc' ? 'asc' : 'desc';
          this.setData({ sort: `${s.value},${next}`, sortLabel: s.label, sortDir: next });
          this.reloadList();
        },
      });
    },
    onType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.reloadList(); },
    onClear() { this.setData({ nameLike: '' }); this.reloadList(); },
    onShop(e) {
      const id = e.currentTarget.dataset.id;
      if (id) go(shopUrl(id, this.data.sellerId));
    },
    /** 复制昨日信息：拉全量门店拼战报写剪贴板 */
    async onCopy() {
      if (this.data.copying) return;
      this.setData({ copying: true });
      wx.showLoading({ title: '统计中', mask: true });
      try {
        const sid = this.data.sellerId;
        const params = this.params();
        let all = []; let page = 0; let total = 1;
        while (all.length < total && page < 200) {
          const res = await data.shopStat(sid, params, page, 100);
          all = all.concat(res.list); total = res.total; page += 1;
          if (!res.list.length) break;
        }
        const [basic, fbRows] = await Promise.all([
          data.stat(sid, 'common_seller_stat', { startDate: day(0), endDate: day(0) }),
          data.stat(sid, 'vinci_rpt_custome_login_stat', { startDate: day(-1), endDate: day(-1) }),
        ]);
        const obj = { ...((basic || [])[0] || {}), ...((fbRows || [])[0] || {}) };
        const n = (r) => r.lx_add_nums_1 || 0;
        const top5 = all.slice().sort((a, b) => n(b) - n(a)).slice(0, 5);
        const low = all.filter((r) => n(r) < 10).sort((a, b) => n(b) - n(a));
        const head = all[0] || {};
        const text = `${head.last_stat_date || day(-1)}${head.corp_name || ''}数据汇总\n------------------------------\n新增人数：${obj.add_nums_fb != null ? obj.add_nums_fb : 0}\n\n新增排行榜前五名\n${top5.map((r) => `${r.shop_name} 新增数：${n(r)}`).join('\n')}\n------------------------------\n新增不足10的门店：\n${low.map((r) => `${r.shop_name} 新增数：${n(r)}`).join('\n')}`;
        wx.hideLoading();
        wx.setClipboardData({ data: text });
      } catch (e) {
        wx.hideLoading();
        wx.showToast({ title: '复制失败', icon: 'none' });
      } finally { this.setData({ copying: false }); }
    },
  },
});
