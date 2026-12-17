/**
 * 排行（原 taro-base components/DataRanking 与 page-area corp-tab-rank）
 * 企业：客户总数｜昨日拉新 × 门店｜战区｜员工 × 门店类型 × 地区 × 一/二/三级 × 红榜｜黑榜，客户端 20 条一页
 * 战区（area）：客户总数｜昨日拉新 × 红榜｜黑榜，vinci_shop_rpt_fb_customer_stat 服务端分页，切指标即重排
 * 本店 / 本人名次在列表置顶高亮，列表带比例条；水站企业走四级标签接口
 */
const data = require('../../../services/data');
const { getMe } = require('../me');
const { SHOP_TYPES, shopUrl } = require('../lib');
const { go } = require('../../../utils/nav');

const FIELDS = ['客户总数', '昨日拉新'];
const TYPES = ['门店排行', '战区排行', '员工排行'];
const LEVELS = ['一级区域', '二级区域', '三级区域'];
const SORTS = ['红榜排行', '黑榜排行'];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, area: { type: Object, value: null } },
  data: {
    FIELDS, TYPES, LEVELS, SORTS, SHOP_TYPES,
    field: 0, type: 0, level: 0, sortIdx: 0, typeIndex: 0, region: [], regionText: '全国地区',
    water: false, state: 'loading', rows: [], shown: [], self: null, champion: '', key: 'all_nums', max: 1, finished: false,
  },
  observers: {
    'sellerId, area': function (sid) {
      if (!sid) return;
      this.setData({ water: data.inList('water', sid) });
      this.refresh();
    },
  },
  methods: {
    keyOf() { return this.data.field === 0 ? 'all_nums' : 'lx_add_nums_1'; },
    async refresh() {
      const sid = this.data.sellerId;
      if (!sid) return;
      const seq = (this.seq = (this.seq || 0) + 1);
      this.setData({ state: 'loading', key: this.keyOf() });
      try {
        if (this.data.area) await this.loadArea(seq, true);
        else await this.loadCorp(seq);
      } catch (e) { if (seq === this.seq) this.setData({ state: 'error' }); }
    },
    /** 战区：服务端分页 */
    async loadArea(seq, reset) {
      const { area, sellerId, sortIdx } = this.data;
      const key = this.keyOf();
      if (reset) { this.page = 0; this.list = []; }
      const p = { [`level${area.grade || 1}`]: area.id, order: { field: key, direction: sortIdx ? 'asc' : 'desc' } };
      const res = await data.shopStat(sellerId, p, this.page, 20);
      if (seq !== this.seq) return;
      this.page += 1;
      this.list = this.list.concat(res.list);
      this.total = res.total;
      this.render(this.list.length, this.list.length >= res.total || !res.list.length);
    },
    /** 企业：全量取回后本地排序分页 */
    async loadCorp(seq) {
      const { sellerId, type, level, typeIndex, region, water } = this.data;
      const p = {};
      let api = 'rpt_daily_shop_data_stat';
      if (water) {
        api = 'vinci_shop_level4_rpt_fb_customer_stat';
        if (region[0]) p.provinceName = region[0];
        if (region[1]) p.cityName = region[1];
        if (region[2]) p.areaName = region[2];
      } else if (type === 0) {
        if (region[0]) p.provinceName = region[0];
        if (region[1]) p.cityName = region[1];
        if (region[2]) p.areaName = region[2];
        if (SHOP_TYPES[typeIndex].value) p.shopType = SHOP_TYPES[typeIndex].value;
      } else if (type === 1) {
        api = 'rpt_daily_area_shop_data_stat';
        p.field1 = `level${level + 1}`; p.field2 = `level_name${level + 1}`;
      } else {
        api = 'rpt_seller_employee_stat';
        p.orderField = this.keyOf();
      }
      let list = await data.stat(sellerId, api, p);
      list = Array.isArray(list) ? list : [];
      if (water) list.forEach((it) => { it.shop_eid = it.level4; it.shop_name = it.level_name4; });
      if (seq !== this.seq) return;
      this.list = list;
      // 我的排名：门店看绑定门店，员工看 openId
      this.selfId = '';
      if (!water && type !== 1) {
        const me = await getMe().catch(() => ({}));
        if (type === 0) {
          const shops = await data.myShops(me.openId).catch(() => []);
          this.selfId = (shops[0] && shops[0].id) || '';
        } else this.selfId = me.openId || '';
      }
      this.sortLocal();
      this.page = 1;
      this.render(20, this.list.length <= 20);
    },
    sortLocal() {
      const key = this.keyOf();
      const asc = this.data.sortIdx === 1;
      this.list.sort((a, b) => (asc ? 1 : -1) * (Number(a[key] || 0) - Number(b[key] || 0)));
    },
    idOf(it) {
      const { type, level, area } = this.data;
      if (area || type === 0) return it.shop_eid;
      if (type === 1) return it[`level${level + 1}`];
      return it.employee_id;
    },
    render(count, finished) {
      const { type, level, area, water } = this.data;
      const key = this.keyOf();
      const max = Math.max(1, ...this.list.map((it) => Number(it[key] || 0)));
      const mapRow = (it, i) => {
        const v = Number(it[key] || 0);
        return {
          id: `${this.idOf(it) || ''}-${i}`, eid: (area || type === 0 || water) ? it.shop_eid : '', rank: i + 1,
          name: (area || type === 0 || water) ? it.shop_name : (type === 1 ? it[`level_name${level + 1}`] : ''),
          staff: !area && !water && type === 2 ? it.employee_id : '', value: v, pct: Math.round((v / max) * 100),
        };
      };
      const all = this.list.map(mapRow);
      let self = null;
      if (this.selfId) {
        const idx = this.list.findIndex((it) => (type === 0 ? it.shop_eid : it.employee_id) === this.selfId);
        if (idx >= 0) self = all[idx];
      }
      this.setData({
        state: 'ready', key, max, self, finished,
        shown: all.slice(0, count),
        champion: all[0] ? (all[0].name || '') : '', championStaff: all[0] ? all[0].staff : '',
      });
    },
    loadMore() {
      if (this.data.finished || this.data.state !== 'ready') return null;
      if (this.data.area) {
        const seq = this.seq;
        if (this.loadingPage === seq) return null;
        this.loadingPage = seq;
        return this.loadArea(seq, false).catch(() => {
          if (seq === this.seq) wx.showToast({ title: '加载失败，上拉重试', icon: 'none' });
        }).finally(() => { if (this.loadingPage === seq) this.loadingPage = null; });
      }
      this.page += 1;
      this.render(this.page * 20, this.list.length <= this.page * 20);
      return null;
    },
    onField(e) {
      this.setData({ field: Number(e.detail.value) });
      // 员工排行按字段服务端排序，其余本地重排（战区修「切指标不重排」）
      if (this.data.area || this.data.type === 2) this.refresh();
      else { this.sortLocal(); this.render(this.page * 20, this.list.length <= this.page * 20); this.setData({ key: this.keyOf() }); }
    },
    onSortIdx(e) {
      this.setData({ sortIdx: Number(e.detail.value) });
      if (this.data.area) this.refresh();
      else { this.sortLocal(); this.render(this.page * 20, this.list.length <= this.page * 20); }
    },
    onType(e) { this.setData({ type: Number(e.detail.value), region: [], regionText: '全国地区', level: 0 }); this.refresh(); },
    onShopType(e) { this.setData({ typeIndex: Number(e.detail.value) }); this.refresh(); },
    onLevel(e) { this.setData({ level: Number(e.detail.value) }); this.refresh(); },
    onRegion(e) {
      const v = (e.detail.value || []).filter((x) => x && x !== '全部');
      this.setData({ region: v, regionText: v.length ? v.join('-') : '全国地区' });
      this.refresh();
    },
    onRow(e) { const id = e.currentTarget.dataset.id; if (id) go(shopUrl(id, this.data.sellerId)); },
  },
});
