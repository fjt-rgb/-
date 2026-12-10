/**
 * 企业数据看板（原 taro-base page-corp + ShopRanking + DataRanking + ShopTaskRanking）
 * 子页：基础 / 门店 / 排行 / 运营 / 任务；访问过的子页保留（hidden），不重复请求
 * 商户详情（seller-detail）复用：传 sellerId 与 only（只显示某个子页）
 */
const SUBS = ['基础', '门店', '排行', '运营', '任务'];
const IDS = ['#base', '#shop', '#rank', '#ops', '#task'];

Component({
  options: { addGlobalClass: true },
  properties: { sellerId: String, only: { type: Number, value: -1 } },
  data: { SUBS, sub: 0, seen: { 0: true } },
  observers: { only(v) { if (v >= 0) this.setData({ sub: v, [`seen.${v}`]: true }); } },
  methods: {
    onSub(e) {
      const i = Number(e.currentTarget.dataset.i);
      this.setData({ sub: i, [`seen.${i}`]: true });
    },
    cur() { return this.selectComponent(IDS[this.data.sub]); },
    refresh() { const c = this.cur(); return c && c.refresh ? c.refresh() : null; },
    loadMore() { const c = this.cur(); return c && c.loadMore ? c.loadMore() : null; },
  },
});
