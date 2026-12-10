/**
 * 企业 / 应用白名单与平台常量：集中维护（原散落在 config/let.ts、各页面的写死 id）
 * 均为公开标识，不含密钥。
 */
module.exports = {
  /** 新老版本切换入口可见的企业（新工程只实现新版，保留供参考） */
  versionChangeSeller: [
    'wwa0eca081a49d28e9', 'wpV3cNDAAAFqpNC4TjInPlraFyWwfTZA', 'ww7338f4ecde3531c9',
    'wpV3cNDAAAK4sVsJjpuGGLEL_zcLA6-w', 'wpV3cNDAAAJYkg2YrTrH4YTeis_yCc3Q', 'wpV3cNDAAA55j60tcJ8ds1N8BHXD3D_g',
    'wpV3cNDAAAom_b__MC0feu5vw67JNbrA', 'wpV3cNDAAA7gXDSpALtCGXgFxSpYMBQQ', 'wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw',
  ],
  /** 平台企业（飞冰）：平台级数据看板、商务中心平台视角 */
  platformSeller: ['wwa0eca081a49d28e9'],
  /** 拉新评分看板企业 */
  lxRankSeller: ['wpV3cNDAAAvsUNlzYH2yxBxy5e3dw9mA'],
  /** 水站看板企业 */
  waterStationSeller: ['wpV3cNDAAA7_b3ws0LuYGv3xQ6eT7nBg'],
  /** 素材：联盟选品可用企业 */
  materialProductSellers: ['wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw'],
  /** 素材：小店选品可用企业 */
  shopProductSellers: ['wpV3cNDAAAom_b__MC0feu5vw67JNbrA'],
  /** 企业 → 推广 / 联盟选品小程序 appid */
  promoteAppid: { wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw: 'wxb13ed60563429af0', default: 'wx07af89e138a0a424' },
  /** 小店选品小程序 appid */
  shopProductAppid: 'wx80ff0324af4db82e',
  /** 平台商城店铺（我的订单） */
  platformShopId: '60a3ae128e59250469234987',
  /** 执行人数预估接口使用的企业微信应用 suiteId（与登录 SUITEID 不同，原代码如此，待确认 D 组） */
  countSuiteId: 'wwea4c678c8ab6e780',
};
