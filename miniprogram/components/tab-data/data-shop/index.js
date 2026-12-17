/**
 * 门店数据（原 taro-base pages/shop/shop-data-info）：门店头 + 客户数据 / 渠道数据 / 群数据
 * 水站门店（带四级战区标签）走四级接口，多一个「社区数据」页签（原列表恒空，显示空状态，B1）
 */
const data = require('../../../services/data');
const { day } = require('../lib');
const { go } = require('../../../utils/nav');

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, shopId: String },
  data: { tab: 0, tabs: ['客户数据', '渠道数据', '群数据'], shop: null, tiles: [], contacts: [], groups: [], st: {}, groupFinished: true },
  observers: { 'sellerId, shopId': function (sid, id) { if (sid && id) { this.setData({ shop: null }); this.refresh(); } } },
  methods: {
    async refresh() {
      const { sellerId, shopId } = this.data;
      const seq = this.shopSeq = (this.shopSeq || 0) + 1;
      this.tag4 = '';
      this.groupQuery = null;
      this.setData({ st: { head: 'loading' }, tiles: [], contacts: [], groups: [], groupFinished: true });
      try {
        const shop = await data.getShop(shopId, sellerId);
        if (seq !== this.shopSeq) return;
        const t4 = ((shop && shop.tags) || []).find((t) => t && t.metadata && String(t.metadata.grade) === '4');
        this.tag4 = shop && shop.type === 'SERVICE_STATION' && t4 ? t4.id : '';
        this.setData({
          shop: { name: shop.name || '未命名门店', img: (shop.media && shop.media[0] && shop.media[0].url) || '', phone: shop.phone || '—', addr: (shop.location && shop.location.address) || '—' },
          tabs: this.tag4 ? ['客户数据', '渠道数据', '群数据', '社区数据'] : ['客户数据', '渠道数据', '群数据'],
          'st.head': 'ready',
        });
      } catch (e) {
        if (seq !== this.shopSeq) return;
        this.setData({ 'st.head': 'error' });
      }
      return this.loadTab();
    },
    loadTab() {
      if (this.data.st.head === 'loading') return;
      if (this.data.tab >= this.data.tabs.length) this.setData({ tab: 0 });
      const fn = [this.loadCustomer, this.loadContact, this.reloadGroups][this.data.tab];
      if (fn) return fn.call(this);
    },
    onTab(e) { this.setData({ tab: e.detail.index }); this.loadTab(); },
    loadMore() { if (this.data.tab === 2) this.loadGroups(); },
    async loadCustomer() {
      const seq = this.shopSeq;
      const { sellerId, shopId } = this.data;
      this.setData({ 'st.c': 'loading' });
      try {
        const rows = this.tag4
          ? await data.stat(sellerId, 'vinci_shop_level4_rpt_fb_customer_stat', { level4: this.tag4 })
          : await data.stat(sellerId, 'rpt_daily_shop_data_stat', { shopId });
        if (seq !== this.shopSeq) return;
        const s = (rows || [])[0] || {};
        const n = (v) => v || 0;
        this.setData({
          'st.c': 'ready',
          tiles: [
            ['拉新总数', n(s.lx_all_nums)], ['留存客户', n(s.reten_all_nums)], ['昨日拉新', n(s.lx_add_nums_1)], ['昨日流失', n(s.user_lost_nums)],
            ['群数', n(s.group_nums)], ['群总人数', n(s.group_users) - n(s.group_customers_lost)], ['群昨日新增', n(s.group_customers_news_1)],
            ['群总流失', n(s.group_customers_lost)], ['昨日好友入群数', n(s.group_friend_customers_news_1)], ['昨日门店好友入群数', n(s.group_shop_friend_customers_news_1)],
          ].map(([name, value]) => ({ name, value })),
        });
      } catch (e) { if (seq === this.shopSeq) this.setData({ 'st.c': 'error' }); }
    },
    async loadContact() {
      const seq = this.shopSeq;
      this.setData({ 'st.ct': 'loading' });
      try {
        const rows = await data.stat(this.data.sellerId, 'rpt_shop_contact_data_stat', { shopId: this.data.shopId });
        if (seq !== this.shopSeq) return;
        const list = (Array.isArray(rows) ? rows : []).sort((a, b) => (b.lx_add_nums_1 || 0) - (a.lx_add_nums_1 || 0));
        this.setData({ 'st.ct': 'ready', contacts: list.map((r, i) => ({ id: r.contact_id || i, name: r.desk_name || '未命名渠道', all: r.all_nums || 0, v: [r.visit_num_1, r.visit_num_7, r.visit_num_30].map((x) => x || 0), a: [r.lx_add_nums_1, r.lx_add_nums_7, r.lx_add_nums_30].map((x) => x || 0) })) });
      } catch (e) { if (seq === this.shopSeq) this.setData({ 'st.ct': 'error' }); }
    },
    reloadGroups() {
      this.groupQuery = { page: 0, loading: false };
      this.setData({ groups: [], groupFinished: false });
      return this.loadGroups();
    },
    async loadGroups() {
      const query = this.groupQuery;
      if (!query || this.data.groupFinished || query.loading) return;
      query.loading = true;
      this.setData({ 'st.g': 'loading' });
      const mapG = (g) => ({ id: g.group_id || g.id, name: g.group_name || g.name || '未命名群聊', j: [g.lx_group_user_nums_yd, g.lx_group_user_nums_wk, g.lx_group_user_nums_mt].map((x) => x || 0), l: [g.lost_group_user_nums_yd, g.lost_group_user_nums_wk, g.lost_group_user_nums_mt].map((x) => x || 0) });
      try {
        let rows; let finished = true;
        if (this.tag4) {
          const res = await data.shopStat(this.data.sellerId, { level4: this.tag4 }, query.page, 20, 'rpt_shop_group_relate_stat');
          rows = res.list;
          finished = this.data.groups.length + rows.length >= res.total || !rows.length;
        } else {
          const list = await data.stat(this.data.sellerId, 'ads_shop_qw_group_cust_day', { statDate: day(0), shopId: this.data.shopId, fixSellerId: this.data.sellerId });
          rows = (Array.isArray(list) ? list : []).sort((a, b) => (b.lx_group_user_nums_yd || 0) - (a.lx_group_user_nums_yd || 0));
        }
        if (query !== this.groupQuery) return;
        this.setData({ 'st.g': 'ready', groups: this.data.groups.concat(rows.map(mapG)), groupFinished: finished });
        query.page += 1;
      } catch (e) {
        if (query === this.groupQuery) this.setData({ 'st.g': 'error' });
      } finally { query.loading = false; }
    },
    onGroup(e) { go(`/subpages/customer/groupchat-detail/index?id=${e.currentTarget.dataset.id}&fixSellerId=${this.data.sellerId}`); },
  },
});
