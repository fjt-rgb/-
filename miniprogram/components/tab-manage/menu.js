/** 管理 Tab 宫格（新版 newList，源 pages/tool/index.tsx）；只保留新版，见 decisions A19 */
/** 管理宫格图标：tools/gen-manage-icons.mjs 生成（对标企业微信工作台应用图标） */
const I = '/assets/icons/manage';
module.exports = [
  {
    title: '管理和安全', root: ['ADMIN'], children: [
      { title: '企业管理', url: '/subpages/management/index', icon: `${I}/enterprise.svg` },
      { title: '安全中心', url: '/pages/subpackage/safety-center/index', icon: `${I}/safety.svg` },
      { title: '标签中心', url: '/pages/subpackage/tag/index', icon: `${I}/tag.svg` },
      { title: '商务中心', url: '/pages/subpackage/business-center/index', icon: `${I}/business.svg` },
    ],
  },
  {
    title: '组织和协同', root: ['ADMIN'], children: [
      { title: '上下游', url: '/subpages/stream/index', icon: `${I}/stream.svg` },
      { title: '任务', url: '/subpages/task/index/index', icon: `${I}/task.svg` },
    ],
  },
  {
    title: '线下零售网络', root: ['ADMIN'], children: [
      { title: '铺位', url: '/subpages/poi/index', icon: `${I}/poi.svg` },
      { title: '门店', url: '/subpages/shop/index', icon: `${I}/shop.svg` },
      { title: '门店号', url: '/subpages/ip/index', icon: `${I}/ip.svg` },
      { title: '设备', url: '/subpages/equipment/index', icon: `${I}/equipment.svg` },
      { title: '商品', url: '/subpages/product/index', icon: `${I}/product.svg` },
      { title: '交易', url: '/pages/subpackage/transaction/index', icon: `${I}/trade.svg` },
    ],
  },
  {
    title: '线上客户网络', root: ['ADMIN', 'AREA_MANAGER', 'MANAGER'], children: [
      { title: '客户', url: '/subpages/customer/index/index', icon: `${I}/customer.svg` },
      { title: '素材', url: '/subpages/content/index', icon: `${I}/material.svg`, root: ['ADMIN'] },
      { title: '卡券', url: '/pages/subpackage/coupons/index', icon: `${I}/coupon.svg`, root: ['ADMIN', 'AREA_MANAGER'] },
      { title: '接龙', url: '/subpages/activitys/index', icon: `${I}/relay.svg`, root: ['ADMIN', 'AREA_MANAGER'] },
    ],
  },
];
