/**
 * 服务商 / 普通商户列表（原 taro-base pages/customer/customer-list SellerList）
 * type=FACILITATOR | DEFAULT；facilitatorId 为本企业（飞冰企业例外，在 services 里处理）
 * 卡片复刻原 AtAvatar + 名称 / 行业胶囊 + 灰字说明 + 两列「标签：值」+ 添加时间
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/customer');
const { formatDate } = require('../../../utils/util');
const { go } = require('../../../utils/nav');
const { TAB_PAGE_SIZE, DEFAULT_SORT } = require('../first-page');

const SORTS = {
  FACILITATOR: [
    { label: '按添加时间排序', value: 'createdTime' },
    { label: '按客户数排序', value: 'defaultSellerCount' },
    { label: '按伙伴数排序', value: 'facilitatorSellerCount' },
  ],
  DEFAULT: [
    { label: '按添加时间排序', value: 'createdTime' },
    { label: '按门店数排序', value: 'shopCount' },
    { label: '按客户总数排序', value: 'memberCount' },
    { label: '按昨日新增排序', value: 'yesterdayIncreaseCustomerCount' },
    { label: '按7日新增排序', value: 'weekIncreaseCustomerCount' },
  ],
};

Component({
  behaviors: [pagedList],
  // list（接口原始记录，字段很多）只在逻辑层用，不传视图层；视图只渲染精简后的 rows
  options: { addGlobalClass: true, pureDataPattern: /^list$/ },
  properties: { type: { type: String, value: 'FACILITATOR' }, sellerId: String },
  data: { nameLike: '', sort: DEFAULT_SORT, rows: [] },
  observers: {
    // 'list.**'：分页行为按 list[i] 路径追加，普通 list 观察器收不到
    'list.**'(list) {
      // 触底追加：只映射并传新增的行（rows[i] 路径）；重新加载则整表替换
      const from = this.srcFirst && list[0] === this.srcFirst && list.length >= this.srcLen ? this.srcLen : 0;
      this.srcFirst = list[0];
      this.srcLen = list.length;
      const mapped = list.slice(from).map((s) => this.toRow(s));
      if (!from) { this.setData({ rows: mapped }); return; }
      if (!mapped.length) return;
      const patch = {};
      mapped.forEach((r, i) => { patch[`rows[${from + i}]`] = r; });
      this.setData(patch);
    },
  },
  lifetimes: {
    attached() {
      this.pageSize = TAB_PAGE_SIZE;
      this.useRecentFirstPage = true;
      return this.reload();
    },
  },
  methods: {
    toRow(s) {
      const md = s.metadata || {};
      const st = s.corpStatisticsVo || {};
      const type = s.type || this.data.type;
      const num = (v) => (v === undefined || v === null || v === '' ? 0 : v);
      return {
        id: s.id, type, logo: s.logo || (s.media && s.media[0] && s.media[0].url) || '',
        name: s.name || s.description || '',
        // 原：服务商首行为名称，普通商户为简介
        note: type === 'FACILITATOR' ? (s.name || '') : (s.description || s.name || ''),
        // 原：一级、二级行业都有才显示胶囊
        industry: md.corp_sub_industry && md.corp_industry ? md.corp_sub_industry : '',
        stats: type === 'FACILITATOR'
          ? [
            { k: '伙伴数', v: num(s.facilitatorSellerCount) },
            { k: '客户数', v: num(s.defaultSellerCount) },
          ]
          : [
            { k: '昨日新增', v: num(st.yesterdayIncreaseCustomerCount) },
            { k: '7日新增', v: num(st.weekIncreaseCustomerCount) },
            { k: '现有门店', v: num(s.shopCount) },
            { k: '客户总数', v: num(st.lxCustomerCount) },
          ],
        date: formatDate(s.createdTime, 'YYYY-MM-DD HH:mm:ss') || '-',
      };
    },
    fetchPage({ pageNum, pageSize }) {
      const p = { pageNum, pageSize, sort: this.data.sort, type: this.data.type };
      if (this.data.nameLike) p.nameLike = this.data.nameLike;
      const reuse = this.useRecentFirstPage;
      this.useRecentFirstPage = false;
      return svc.listSellers(p, this.data.sellerId, reuse);
    },
    refresh() { return this.reload(); },
    more() { return this.loadMore(); },
    onSearch(e) { this.setData({ nameLike: (e.detail.value || '').trim() }); this.reload(); },
    onSort() {
      const opts = SORTS[this.data.type] || SORTS.DEFAULT;
      const [field, dir] = this.data.sort.split(',');
      wx.showActionSheet({
        itemList: opts.map((o) => `${o.label}${o.value === field ? (dir === 'asc' ? ' ↑' : ' ↓') : ''}`),
        success: ({ tapIndex }) => {
          const v = opts[tapIndex].value;
          const next = v === field && dir === 'desc' ? 'asc' : 'desc';
          this.setData({ sort: `${v},${next}` });
          this.reload();
        },
      });
    },
    /** 按实际类型传 role（原两段都传 FACILITATOR） */
    onOpen(e) {
      const s = this.data.rows[e.currentTarget.dataset.i];
      go(`/subpages/customer/seller-detail/index?id=${s.id}&role=${s.type || this.data.type}`);
    },
  },
});
