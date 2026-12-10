/**
 * 标签类型（唯一一份；原首页 15 类 / tag-list 13 类 / 详情 TYPE_MAP 10 类合并）
 * A33：IP_TAG 门店号标签作为第 16 类加入；POI_TAG 统一称「铺位标签」（原「点位标签」）。
 */
const I = 'https://feibingassets.cdn.bcebos.com/iconfont';

const TAG_TYPES = [
  { type: 'CUSTOMER_TAG', name: '客户标签', icon: `${I}/H.svg` },
  { type: 'CHAT_TAG', name: '客户群标签', icon: `${I}/%E6%9F%A5%E7%9C%8B.svg` },
  { type: 'SHOP_TAG', name: '门店标签', icon: `${I}/%E6%9F%A5%E7%9C%8B-2.svg` },
  { type: 'IP_TAG', name: '门店号标签', icon: `${I}/%E5%88%86%E7%B1%BB.svg` },
  { type: 'TEAM_TAG', name: '团队标签', icon: `${I}/%E6%9F%A5%E7%9C%8B%E4%B9%A6%E7%B1%8D.svg` },
  { type: 'PRODUCT_TAG', name: '商品标签', icon: `${I}/%E4%BC%A0%E9%80%81.svg` },
  { type: 'TASK_TAG', name: '任务标签', icon: `${I}/%E5%88%97%E8%A1%A8-2.svg` },
  { type: 'PLAN_TAG', name: '计划标签', icon: `${I}/H.svg` },
  { type: 'EQUIPMENT_TAG', name: '设备标签', icon: `${I}/%E5%BE%85%E5%8A%9E.svg` },
  { type: 'CONTENT_TAG', name: '内容标签', icon: `${I}/%E5%88%86%E8%BE%A8%E7%8E%87.svg` },
  { type: 'ACTIVITY_TAG', name: '活动标签', icon: `${I}/%E5%88%86%E7%B1%BB.svg` },
  { type: 'STAFF_TAG', name: '员工标签', icon: `${I}/%E5%88%97%E8%A1%A8-2.svg` },
  { type: 'COUPON_TAG', name: '卡券标签', icon: `${I}/%E5%88%97%E8%A1%A8-2.svg` },
  { type: 'CROWD_TAG', name: '动态人群标签', icon: `${I}/%E5%88%97%E8%A1%A8-2.svg` },
  { type: 'STREAM_TAG', name: '上下游标签', icon: `${I}/%E5%88%97%E8%A1%A8-2.svg` },
  { type: 'POI_TAG', name: '铺位标签', icon: `${I}/%E5%BE%85%E5%8A%9E.svg` },
];

/**
 * 不进标签中心页签、只由业务页带 type 直达 tag-list 的类型（原 tag-group-list 接受任意 type）：
 * 交易「订单标签管理」、上下游「商家标签管理」、管理›客户「客户群标签管理」、铺位「商业体标签管理」、素材「素材标签管理」
 */
const EXTRA_TYPES = [
  { type: 'TRANSACTION_TAG', name: '订单标签' },
  { type: 'MERCHANT_TAG', name: '商家标签' },
  { type: 'GROUPCHAT_TAG', name: '客户群标签' },
  { type: 'POB_TAG', name: '商业体标签' },
  { type: 'MATERIALG_TAG', name: '素材标签' },
];

const typeName = (type) => (TAG_TYPES.concat(EXTRA_TYPES).find((t) => t.type === type) || {}).name || '';

module.exports = { TAG_TYPES, EXTRA_TYPES, typeName };
