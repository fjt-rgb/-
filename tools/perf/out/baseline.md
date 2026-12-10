# 性能测量报告（baseline）

静态：2026-12-10T15:47:49.371Z；运行时：2026-12-10T15:15:33.908Z

## 包体积（KB，源码字节 / 估算压缩）

| 包 | 文件 | 源码 | 估算 | 限制内 |
|---|---:|---:|---:|:-:|
| 主包 | 246 | 409.7 | 333.7 | 是 |
| subpages/task | 122 | 318.2 | 276.5 | 是 |
| subpages/content | 102 | 207.6 | 182.0 | 是 |
| subpages/shop | 60 | 201.3 | 169.2 | 是 |
| subpages/ip | 69 | 192.4 | 169.6 | 是 |
| subpages/customer | 80 | 190.0 | 159.8 | 是 |
| subpages/stream | 49 | 126.5 | 108.9 | 是 |
| subpages/connect | 67 | 110.7 | 95.2 | 是 |
| subpages/equipment | 49 | 92.6 | 80.8 | 是 |
| compon | 26 | 88.8 | 75.0 | 是 |
| subpages/poi | 24 | 73.3 | 62.1 | 是 |
| subpages/product | 27 | 72.0 | 60.3 | 是 |
| pages/subpackage/coupons | 21 | 50.5 | 43.5 | 是 |
| pages/subpackage/business-center | 29 | 47.0 | 39.8 | 是 |
| subpages/activitys | 22 | 43.7 | 36.6 | 是 |
| pages/subpackage/tag | 21 | 37.8 | 30.8 | 是 |
| pages/store-product | 13 | 36.2 | 32.0 | 是 |
| subpages/management | 33 | 32.0 | 25.9 | 是 |
| pages/subpackage/transaction | 13 | 30.6 | 26.0 | 是 |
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
| **合计** | | **2473.2** | **2100.9** | 是 |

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
- components/offline-pick-list 2.4KB ← subpages/ip, subpages/equipment
- components/input-modal 2.3KB ← pages/subpackage/group, pages/store-product
- components/image-upload 2.2KB ← subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/connect, subpages/customer
- components/location-card 2.0KB ← subpages/poi, subpages/shop
- utils 1.8KB ← pages/subpackage/attachment, subpages/stream, subpages/task, subpages/poi, subpages/shop, subpages/ip, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/connect, subpages/customer
- components/cell 1.6KB ← subpages/customer
- components/form-item 1.5KB ← pages/subpackage/tag, subpages/task, subpages/equipment, subpages/product, pages/store-product, subpages/content, subpages/customer

preloadRule：无；lazyCodeLoading：requiredComponents

源码风险：整表 concat 追加 27 处；分页行为使用者 56 个

## 运行时（开发者工具模拟器，生产接口只读）

| 页面 | 路由→首渲(ms) | 请求 | 串行深度 | 重复 | 加载期 setData 次/KB | 触底 setData 次/KB | 数据内图片 | 网络完成/内容就绪(ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| tab-index | 148 | 12 | 3 | 3 | 88/114.7 | 0/0.0 | 53 | 563 / 564 |
| tab-space | 160 | 1 | 1 | 0 | 8/27.2 | 0/0.0 | 16 | 186 / 187 |
| tab-customer | 154 | 1 | 1 | 0 | 10/207.8 | 4/536.5 | 19 | 1175 / 1179 |
| tab-data | 276 | 11 | 2 | 0 | 34/27.6 | 0/0.0 | 19 | 625 / 908 |
| tab-manager | 153 | 0 | 0 | 0 | 8/23.0 | 0/0.0 | 15 | null / 147 |
| home-customer | 137 | 5 | 1 | 0 | 16/11.0 | — | 13 | 232 / 232 |
| home-shop | 123 | 8 | 1 | 0 | 24/11.8 | — | 16 | 175 / 247 |
| home-task | 118 | 8 | 2 | 2 | 22/18.3 | — | 12 | 389 / 390 |
| home-ip | 132 | 7 | 1 | 0 | 24/12.5 | — | 14 | 513 / 521 |
| home-equipment | 101 | 3 | 1 | 0 | 10/7.9 | — | 7 | 118 / 118 |
| home-product | 141 | 4 | 1 | 0 | 10/9.0 | — | 6 | 145 / 146 |
| home-content | 131 | 5 | 1 | 0 | 10/13.1 | — | 21 | 161 / 161 |
| home-stream | 135 | 10 | 2 | 0 | 14/12.3 | — | 11 | 353 / 407 |
| home-poi | 123 | 8 | 2 | 0 | 14/9.8 | — | 5 | 217 / 218 |
| home-coupons | 131 | 4 | 1 | 0 | 8/7.6 | — | 9 | 140 / 141 |
| home-trade | 127 | 3 | 1 | 0 | 8/7.0 | — | 7 | 167 / 168 |
| home-activity | 127 | 3 | 1 | 0 | 8/9.2 | — | 5 | 149 / 149 |
| home-tag | 114 | 1 | 1 | 0 | 4/4.7 | — | 5 | 122 / 123 |
| home-management | 87 | 0 | 0 | 0 | 4/4.0 | — | 12 | null / 69 |
| list-customer | 130 | 2 | 1 | 0 | 16/46.6 | 6/93.3 | 8 | 178 / 180 |
| list-clientele | 123 | 2 | 1 | 0 | 14/59.7 | 4/193.8 | 9 | 146 / 150 |
| list-shop | 122 | 3 | 2 | 0 | 16/38.8 | 4/85.1 | 15 | 167 / 169 |
| list-task | 125 | 3 | 1 | 0 | 10/48.3 | 4/157.5 | 4 | 166 / 168 |
| list-plan | 122 | 3 | 2 | 0 | 10/21.0 | 4/44.6 | 6 | 155 / 157 |
| list-equipment | 128 | 3 | 1 | 0 | 16/267.5 | 0/0.0 | 19 | 172 / 178 |
| list-product | 107 | 3 | 2 | 0 | 12/21.0 | 4/44.4 | 34 | 164 / 166 |
| list-material | 117 | 3 | 2 | 0 | 14/48.0 | 4/192.6 | 4 | 176 / 179 |
| list-stream | 122 | 2 | 1 | 0 | 12/8.7 | 0/0.0 | 4 | 190 / 190 |
| list-coupon | 112 | 1 | 1 | 0 | 10/9.4 | 4/16.3 | 1 | 137 / 138 |
| list-activity | 101 | 2 | 1 | 0 | 12/13.0 | 4/21.2 | 5 | 160 / 161 |
| list-trade | 109 | 1 | 1 | 0 | 8/5.6 | 4/10.5 | 4 | 234 / 235 |
| list-tag | 105 | 10 | 2 | 0 | 8/4.8 | 0/0.0 | 0 | 201 / 202 |
| list-poi | 114 | 3 | 2 | 0 | 14/15.3 | 0/0.0 | 5 | 126 / 128 |
| list-ip | 605 | 2 | 1 | 0 | 14/70.2 | 6/174.5 | 34 | 647 / 651 |
| detail-shop | 119 | 3 | 2 | 0 | 14/13.6 | — | 22 | 226 / 227 |
| detail-user | 129 | 7 | 2 | 0 | 22/9.9 | — | 11 | 216 / 217 |
| detail-task | 131 | 9 | 2 | 0 | 14/18.4 | — | 15 | 251 / 252 |
| detail-plan | 120 | 5 | 3 | 0 | 10/53.2 | — | 9 | 304 / 305 |
| detail-connect | 104 | 2 | 2 | 0 | 12/6.1 | — | 1 | 156 / 157 |
| detail-equipment | 102 | 2 | 2 | 0 | 12/11.8 | — | 3 | 150 / 151 |
| detail-product | 101 | 2 | 1 | 0 | 12/4.9 | — | 2 | 119 / 119 |
| detail-ip | 114 | 2 | 1 | 0 | 14/7.6 | — | 21 | 130 / 131 |
| detail-material | 96 | 1 | 1 | 0 | 10/4.1 | — | 2 | 121 / 122 |
| detail-coupon | 99 | 2 | 1 | 0 | 12/4.9 | — | 4 | 119 / 119 |
| detail-tag | 120 | 2 | 2 | 0 | 10/3.9 | — | 0 | 162 / 162 |
| detail-stream | 113 | 3 | 2 | 0 | 14/8.2 | — | 5 | 414 / 468 |
| detail-activity | 102 | 2 | 1 | 0 | 12/5.0 | — | 2 | 125 / 125 |

重复请求：

- tab-index: POST /sc/v1/sellers/{sid}/fb/data ×2; GET /cc/v1/contents ×3
- home-task: GET /mc/v2/tasks ×2; GET /mc/v2/tasks ×2

串行链 ≥3：

- tab-index: /seller → /common_seller_stat/statistics → /partners
- detail-plan: /mc/v1/plans/692054aad9176d05e22d9c0d → /contents → /mc/v2/tasks

