/**
 * 数据雷达（原 subpages/connect/connect-data-radar + taro-base ConnectStatis）
 * 版式复刻原版：总览（昨日数据 3 列格 + 对比数据）、合作统计（伙伴 / 客户 / 门店 / 好友 + 日期范围）、两个画像 Tab「开发中~」。
 * B1：统计接口未定，原写死的 0 与全 0 折线不照搬，数字显示「—」、图表位显示「暂无数据」；指标去重（原「新增桌台数」重复）。
 */
Page({
  data: {
    tabs: ['总览', '合作统计', '伙伴画像', '客户画像'], current: 0,
    metrics: ['新增伙伴数', '新增客户数', '新增用户数', '新增门店数', '新增桌台数'],
    rings: ['日', '周', '月'],
    compares: ['新增伙伴数/新增客户数'], compare: 0,
    subTabs: ['伙伴', '客户', '门店', '好友'], sub: 0,
    subTitles: ['伙伴数', '商户数', '门店数', '客户数'],
    ranges: ['近7天', '近30天'], range: 0,
  },
  onTab(e) { this.setData({ current: e.detail.index, sub: 0, range: 0 }); },
  onSub(e) { this.setData({ sub: Number(e.currentTarget.dataset.i), range: 0 }); },
  onCompare(e) { this.setData({ compare: e.detail.index }); },
  onRange(e) { this.setData({ range: e.detail.index }); },
});
