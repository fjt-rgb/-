/**
 * 企业列表主体（本分包）：seller-list 页（原 serviceshop + shoplist 合并）、席位页的服务商 / 普通商户页签、
 * 企业列表页（原 taro-base SellerList / UserList）共用。
 * mode=card：服务商 / 商户卡片（不跳转，A27）；mode=row：头像行 + 排序，点行进店铺列表。
 * active 首次为真时才加载（隐藏页签不预拉）；页面负责触底调用 loadMore()、下拉调用 reload()。
 */
const pagedList = require('../../../../../behaviors/paged-list');
const biz = require('../../../../../services/biz');
const { go } = require('../../../../../utils/nav');

const SORTS = {
  FACILITATOR: [
    { value: 'createdTime', label: '按添加时间排序' },
    { value: 'defaultSellerCount', label: '按客户数排序' },
    { value: 'facilitatorSellerCount', label: '按伙伴数排序' },
  ],
  DEFAULT: [
    { value: 'createdTime', label: '按添加时间排序' },
    { value: 'shopCount', label: '按门店数排序' },
    { value: 'memberCount', label: '按客户总数排序' },
    { value: 'yesterdayIncreaseCustomerCount', label: '按昨日新增排序' },
    { value: 'weekIncreaseCustomerCount', label: '按7日新增排序' },
  ],
  ALL: [
    { value: 'createdTime', label: '按添加时间排序' },
    { value: 'defaultSellerCount', label: '按客户数排序' },
    { value: 'facilitatorSellerCount', label: '按伙伴数排序' },
    { value: 'shopCount', label: '按门店数排序' },
    { value: 'memberCount', label: '按客户总数排序' },
    { value: 'yesterdayIncreaseCustomerCount', label: '按昨日新增排序' },
    { value: 'weekIncreaseCustomerCount', label: '按7日新增排序' },
  ],
};

Component({
  behaviors: [pagedList],
  properties: {
    type: { type: String, value: '' },
    mode: { type: String, value: 'card' },
    facilitatorId: { type: String, value: '' },
    active: { type: Boolean, value: true },
  },
  data: { keyword: '', sortIndex: 0, sorts: SORTS.ALL, unit: '' },
  observers: {
    type(t) { this.setData({ sorts: SORTS[t] || SORTS.ALL, unit: t === 'FACILITATOR' ? '服务商' : '商户' }); },
    active(v) { if (v && !this.started) { this.started = true; this.reload(); } },
  },
  lifetimes: {
    attached() {
      this.pageSize = 20;
      const t = this.data.type;
      this.setData({ sorts: SORTS[t] || SORTS.ALL, unit: t === 'FACILITATOR' ? '服务商' : '商户' });
      if (this.data.active && !this.started) { this.started = true; this.reload(); }
    },
  },
  methods: {
    fetchPage({ pageNum, pageSize }) {
      const { type, keyword, sorts, sortIndex, facilitatorId } = this.data;
      return biz.listSellers({ type, nameLike: keyword, sort: `${sorts[sortIndex].value},desc`, pageNum, pageSize, facilitatorId });
    },
    onSearch(e) { this.setData({ keyword: e.detail.value }); this.reload(); },
    onSort() {
      const { sorts, sortIndex } = this.data;
      wx.showActionSheet({
        itemList: sorts.map((s, i) => (i === sortIndex ? `${s.label} ↓` : s.label)),
        success: (r) => { if (r.tapIndex !== sortIndex) { this.setData({ sortIndex: r.tapIndex }); this.reload(); } },
      });
    },
    onRow(e) {
      if (this.data.mode !== 'row') return;
      go(`/pages/subpackage/business-center/shop-seatlist/index?id=${e.currentTarget.dataset.id}`);
    },
  },
});
