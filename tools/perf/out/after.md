# 性能测量报告（after）

静态：2026-12-10T16:28:21.831Z；运行时：2026-12-10T15:40:23.459Z

## 包体积（KB，源码字节 / 估算压缩）

| 包 | 文件 | 源码 | 估算 | 限制内 |
|---|---:|---:|---:|:-:|
| 主包 | 247 | 413.7 | 336.1 | 是 |
| subpages/task | 122 | 318.5 | 276.7 | 是 |
| subpages/content | 102 | 207.6 | 182.1 | 是 |
| subpages/shop | 60 | 201.3 | 169.2 | 是 |
| subpages/ip | 69 | 192.5 | 169.6 | 是 |
| subpages/customer | 80 | 190.0 | 159.8 | 是 |
| subpages/stream | 49 | 126.6 | 109.0 | 是 |
| subpages/connect | 67 | 110.7 | 95.2 | 是 |
| subpages/equipment | 49 | 93.4 | 81.2 | 是 |
| compon | 26 | 88.8 | 75.0 | 是 |
| subpages/poi | 24 | 73.3 | 62.2 | 是 |
| subpages/product | 27 | 72.0 | 60.4 | 是 |
| pages/subpackage/coupons | 21 | 50.5 | 43.5 | 是 |
| pages/subpackage/business-center | 29 | 47.0 | 39.8 | 是 |
| subpages/activitys | 22 | 43.8 | 36.6 | 是 |
| pages/subpackage/tag | 21 | 37.8 | 30.8 | 是 |
| pages/store-product | 13 | 36.2 | 32.0 | 是 |
| subpages/management | 33 | 32.0 | 25.9 | 是 |
| pages/subpackage/transaction | 13 | 30.7 | 26.1 | 是 |
| pages/subpackage/group | 14 | 28.1 | 23.5 | 是 |
| pages/subpackage/safety-center | 25 | 24.1 | 19.1 | 是 |
| pages/subpackage/groupchat | 16 | 17.6 | 14.8 | 是 |
| pages/subpackage/template | 5 | 10.9 | 9.2 | 是 |
| pages/subpackage/attachment | 4 | 10.3 | 8.9 | 是 |
| pages/subpackage/employee | 4 | 6.5 | 5.7 | 是 |
| pages/subpackage/coupon | 4 | 4.6 | 3.7 | 是 |
| pages/subpackage/order | 4 | 4.0 | 3.5 | 是 |
| pages/subpackage/secondMenu | 4 | 4.0 | 3.1 | 是 |
| pages/subpackage/success | 4 | 2.3 | 1.6 | 是 |
| **合计** | | **2478.8** | **2104.4** | 是 |

最大文件：

- subpages/shop/shop-detail/index.js 24.5KB
- subpages/task/task-detail/index.js 18.0KB
- subpages/customer/user-detail/index.js 16.6KB
- subpages/ip/utils.js 16.5KB
- subpages/task/utils/pools.js 15.6KB
- subpages/shop/classify.js 15.0KB
- subpages/shop/shop-detail/index.wxml 13.9KB
- subpages/ip/ip-edit/index.js 13.9KB
- subpages/task/task-addAndEdit/index.js 13.6KB
- services/shop.js 12.7KB

未被引用的文件（不上传）：20 个

- assets/icons/manage/ip.svg 0.8KB
- assets/icons/manage/business.svg 0.6KB
- assets/icons/manage/tag.svg 0.6KB
- assets/icons/manage/shop.svg 0.6KB
- assets/icons/manage/coupon.svg 0.6KB
- assets/icons/manage/stream.svg 0.6KB
- assets/icons/manage/relay.svg 0.6KB
- assets/icons/manage/task.svg 0.6KB
- assets/icons/manage/material.svg 0.5KB
- assets/icons/manage/trade.svg 0.5KB
- assets/icons/manage/enterprise.svg 0.5KB
- assets/icons/manage/customer.svg 0.5KB
- subpages/customer/components/grid-radio/index.wxss 0.5KB
- assets/icons/manage/safety.svg 0.5KB
- assets/icons/manage/product.svg 0.5KB

主包里只被分包引用的目录（可下沉候选）：

- services 74.1KB ← pages/subpackage/template, subpages/management, pages/subpackage/safety-center, pages/subpackage/tag, pages/subpackage/business-center, subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/customer, compon, subpages/ip, subpages/equipment, subpages/product, pages/subpackage/group, pages/store-product, subpages/activitys, pages/subpackage/coupons, pages/subpackage/coupon, pages/subpackage/transaction, pages/subpackage/order, subpages/content
- components/offline-group 18.8KB ← subpages/ip, subpages/equipment
- components/info-shell 10.9KB ← pages/subpackage/safety-center, pages/subpackage/tag, pages/subpackage/business-center, subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/subpackage/transaction, pages/subpackage/coupons, subpages/activitys, subpages/customer
- components/trends-feed 7.5KB ← subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/subpackage/transaction, subpages/content, pages/subpackage/coupons, subpages/activitys, subpages/customer
- components/location-field 5.3KB ← subpages/poi, subpages/shop
- components/offline-member-picker 5.0KB ← subpages/ip, subpages/equipment
- components/menu-group 3.8KB ← subpages/management, pages/subpackage/safety-center, pages/subpackage/tag, pages/subpackage/business-center
- components/swipe-action 2.8KB ← subpages/management, pages/subpackage/tag
- utils 2.7KB ← pages/subpackage/attachment, subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/connect, subpages/customer, pages/subpackage/transaction, subpages/activitys
- components/offline-pick-list 2.4KB ← subpages/ip, subpages/equipment
- components/input-modal 2.3KB ← pages/subpackage/group, pages/store-product
- components/image-upload 2.2KB ← subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/connect, subpages/customer
- components/location-card 2.0KB ← subpages/poi, subpages/shop
- components/cell 1.6KB ← subpages/customer
- components/form-item 1.5KB ← pages/subpackage/tag, subpages/task, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/customer

preloadRule：无；lazyCodeLoading：requiredComponents

源码风险：整表 concat 追加 26 处；分页行为使用者 56 个

## 运行时（开发者工具模拟器，生产接口只读）

| 页面 | 路由→首渲(ms) | 请求 | 串行深度 | 重复 | 加载期 setData 次/KB | 触底 setData 次/KB | 数据内图片 | 网络完成/内容就绪(ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| tab-index | 251 | 9 | 3 | 0 | 84/40.8 | 0/0.0 | 43 | 767 / 769 |
| tab-space | 151 | 1 | 1 | 0 | 8/27.2 | 0/0.0 | 16 | 181 / 182 |
| tab-customer | 154 | 1 | 1 | 0 | 10/27.3 | 4/6.4 | 18 | 1138 / 1140 |
| tab-data | 154 | 11 | 2 | 0 | 34/27.6 | 0/0.0 | 19 | 608 / 655 |
| tab-manager | 151 | 0 | 0 | 0 | 8/23.0 | 0/0.0 | 15 | null / 146 |
| home-customer | 130 | 5 | 1 | 0 | 16/11.0 | — | 13 | 206 / 206 |
| home-shop | 130 | 8 | 1 | 0 | 24/11.8 | — | 16 | 198 / 210 |
| home-task | 116 | 6 | 1 | 0 | 22/18.3 | — | 12 | 181 / 245 |
| home-ip | 112 | 7 | 1 | 0 | 24/12.5 | — | 14 | 192 / 205 |
| home-equipment | 112 | 3 | 1 | 0 | 10/7.9 | — | 7 | 123 / 124 |
| home-product | 124 | 4 | 1 | 0 | 10/9.0 | — | 6 | 143 / 144 |
| home-content | 120 | 5 | 1 | 0 | 10/13.1 | — | 21 | 137 / 138 |
| home-stream | 138 | 10 | 2 | 0 | 14/12.3 | — | 11 | 354 / 415 |
| home-poi | 120 | 8 | 2 | 0 | 14/9.8 | — | 5 | 177 / 178 |
| home-coupons | 129 | 4 | 1 | 0 | 8/7.6 | — | 9 | 146 / 146 |
| home-trade | 127 | 3 | 1 | 0 | 8/7.0 | — | 7 | 173 / 174 |
| home-activity | 136 | 3 | 1 | 0 | 8/9.2 | — | 5 | 138 / 139 |
| home-tag | 123 | 1 | 1 | 0 | 4/4.7 | — | 5 | 148 / 148 |
| home-management | 95 | 0 | 0 | 0 | 4/4.0 | — | 12 | null / 79 |
| list-customer | 144 | 2 | 1 | 0 | 16/46.6 | 6/32.5 | 8 | 186 / 189 |
| list-clientele | 132 | 2 | 1 | 0 | 14/59.7 | 4/66.8 | 9 | 149 / 153 |
| list-shop | 121 | 3 | 2 | 0 | 16/38.8 | 4/27.2 | 15 | 333 / 334 |
| list-task | 120 | 3 | 1 | 0 | 10/48.3 | 4/63.5 | 4 | 160 / 163 |
| list-plan | 113 | 3 | 2 | 0 | 10/21.0 | 4/15.2 | 6 | 160 / 161 |
| list-equipment | 122 | 3 | 1 | 0 | 16/12.4 | 0/0.0 | 9 | 143 / 147 |
| list-product | 115 | 3 | 2 | 0 | 12/21.0 | 4/15.9 | 34 | 196 / 197 |
| list-material | 98 | 3 | 2 | 0 | 14/48.0 | 4/64.6 | 4 | 157 / 161 |
| list-stream | 103 | 2 | 1 | 0 | 12/8.7 | 0/0.0 | 4 | 106 / 107 |
| list-coupon | 102 | 1 | 1 | 0 | 10/9.4 | 4/6.8 | 1 | 138 / 140 |
| list-activity | 125 | 2 | 1 | 0 | 12/13.0 | 4/7.7 | 5 | 169 / 170 |
| list-trade | 218 | 1 | 1 | 0 | 8/5.6 | 4/4.4 | 4 | 262 / 263 |
| list-tag | 226 | 10 | 2 | 0 | 8/4.8 | 0/0.0 | 0 | 332 / 333 |
| list-poi | 110 | 3 | 2 | 0 | 14/15.3 | 0/0.0 | 5 | 121 / 122 |
| list-ip | 97 | 2 | 1 | 0 | 14/70.2 | 6/63.9 | 34 | 133 / 135 |
| detail-shop | 121 | 4 | 3 | 0 | 14/13.6 | — | 22 | 199 / 200 |
| detail-user | 120 | 7 | 2 | 0 | 22/9.9 | — | 11 | 301 / 302 |
| detail-task | 136 | 9 | 2 | 0 | 14/18.4 | — | 15 | 266 / 267 |
| detail-plan | 112 | 5 | 3 | 0 | 10/53.2 | — | 9 | 307 / 308 |
| detail-connect | 108 | 2 | 2 | 0 | 12/6.1 | — | 1 | 170 / 170 |
| detail-equipment | 79 | 2 | 2 | 0 | 12/11.8 | — | 3 | 125 / 126 |
| detail-product | 82 | 2 | 1 | 0 | 12/4.9 | — | 2 | 106 / 107 |
| detail-ip | 106 | 2 | 1 | 0 | 14/7.6 | — | 21 | 153 / 154 |
| detail-material | 95 | 1 | 1 | 0 | 10/4.1 | — | 2 | 122 / 122 |
| detail-coupon | 283 | 2 | 1 | 0 | 12/4.9 | — | 4 | 299 / 299 |
| detail-tag | 112 | 2 | 2 | 0 | 10/3.9 | — | 0 | 161 / 161 |
| detail-stream | 114 | 3 | 2 | 0 | 14/8.2 | — | 5 | 476 / 533 |
| detail-activity | 105 | 2 | 1 | 0 | 12/5.0 | — | 2 | 129 / 129 |

串行链 ≥3：

- tab-index: /seller → /activities → /partners
- detail-shop: /cc/v1/contents → /shops/6b10d9e66f0c69041b4775d2 → /rpt_daily_shop_data_stat/statistics
- detail-plan: /mc/v1/plans/692054aad9176d05e22d9c0d → /contents → /mc/v2/tasks

