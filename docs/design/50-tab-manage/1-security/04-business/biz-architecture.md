---
title: 商务中心 架构
subtitle: 原生路由 · 组件 · 接口 · 数据对象与枚举 · 视图判定 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, src/native/utils/seller.js, taro-base/services/sc/seller.ts, taro-base/services/sc/coupon.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/contents.ts, docs/design/_legacy/40-enterprise/ent-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `pages/subpackage/business-center`，6 个原生页（服务商 / 商户合并为 `seller-list`）。
> **② 接口** —— 企业 `sc/sellers`、互通账号 `sc/accounts`、席位 `sc/coupons`、统计 `sc/sellers/{id}/{api}/statistics`、退款 `sc/contents`、门店 `sc/shops`。全部只读。
> **③ 约束** —— 只对管理员；按企业类型与平台企业 ID 分视图；无支付链路。

## 一 · 原生路由与组件

{cols: 50% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `pages/subpackage/business-center/index` | business-center 分包 | 同名 |
| `pages/subpackage/business-center/seat/index` | 同上 | 同名 |
| `pages/subpackage/business-center/seller-list/index?type=` | 同上 | `serviceshop` + `shoplist`（合并） |
| `pages/subpackage/business-center/refund-list/index` | 同上 | 同名 |
| `pages/subpackage/business-center/shopall-list/index` | 同上 | 同名 |
| `pages/subpackage/business-center/shop-seatlist/index?id=` | 同上 | 同名（`role` 参数未用，去掉） |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（60 公共） | 彩色头 + 具名 slot + 底部页签 |
| `search-bar`、`list-card`、`region-grid`、`ec-chart`（60 公共） | 搜索、卡片列表与分页、区域格子、折线 |
| `seller-list-view`（本分包） | 企业列表主体，`seller-list` 页与席位页的服务商 / 普通商户页签共用 |
| 门店列表组件（客户节点） | 企业列表「全部门店」页签 |

## 二 · 接口

{cols: 7% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{id}` | 当前企业 `id name type shopCount metadata{verified_end_time, location}`（替代存储 `sellerInfo.initApp` 解析，D4） |
| GET | `/sc/v1/sellers?type=FACILITATOR｜DEFAULT&wxMiniAppFbContactInstalled=true&append=wx_cp_statistics&sort=&pageNum=&pageSize=&nameLike=&facilitatorId=` | 四格计数（`pageSize=1`）、`seller-list`、企业列表；平台企业去掉 `facilitatorId` |
| GET | `/sc/v1/sellers/{sellerId}/accounts?type=WX_CP&metadataKey=accountType&metadataValue=2&qwExpireGte=&qwExpireLte=&pageSize=1` | 互通账号 7 天内到期数 |
| GET | `/sc/v1/sellers/{sellerId}/coupons?moldId=-&sort=createdTime,desc&status=&pageNum=&pageSize=20&nameLike=` | 席位列表与计数（`status=NORMAL` 为空闲） |
| POST | `/sc/v1/sellers/{id}/vinci_seller_shop_count_stat/statistics` `{dateType:7}` | 门店按月统计，`data` 为 JSON 串 `[{month,shopcount,totalshopcount}]` |
| GET | `/sc/v1/sellers/{sellerId}/shops/count?type=0｜1｜2&provinceCode=&cityCode=&wxTagId=` | 区域格子 `[{id,name,metadata.count}]` |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=REFUND_REQUEST&status=&pageNum=&pageSize=20&nameLike=` | 退款申请 |
| GET | `/sc/v1/sellers/{sellerId}/shops?sellerId={目标企业}&pageNum=&pageSize=10&nameLike=&type=` | 店铺列表 |

原版调用但重构后不再调用：`licenses/batch/get/active/info/by/sellerId`、`staffs?pageSize=1`、`tags`（GROUP_TAG 计数）、`vinci_shop_rpt_fb_customer_stat`、`cc/device`、`sellers/{id}/current`。

## 三 · 数据对象与枚举

{cols: 20% auto}

| 对象 | 关键字段 / 枚举 |
|---|---|
| Seller 企业 | `type`：`DEFAULT` 普通商户 · `FACILITATOR` 服务商 · `SUPPLIER` 供应商 · `INDIVIDUAL` 个人商户；`statusName myFacilitator.name corpStatisticsVo{authTime, yesterdayIncreaseCustomerCount, weekIncreaseCustomerCount, lxCustomerCount} facilitatorSellerCount defaultSellerCount shopCount createdTime` |
| Seat 席位（coupons） | `id code status statusName metadata.shopName seller.name createdTime(激活) endTime(到期)`；`NORMAL` 视为空闲；无金额 |
| RefundRequest（contents） | `id title status creator.nickName modifiedTime`；`PUBLISHED` 同意 · `TRASHED` 拒绝 · 其它 审核中；无金额 |
| Shop 店铺 | `id name type tags[] cert{beginTime,endTime} seller{id,name}`；有效期按时间戳判定 |

**视图判定**

{cols: 30% auto}

| 条件 | 结果 |
|---|---|
| `seller.type === 'FACILITATOR'` | 服务商视图；席位页显示三页签 |
| 其它类型 | 企业版视图；席位页只有席位 |
| 当前企业是平台企业 | 「商务统计数据」可进企业列表；企业列表不加 `facilitatorId` |

平台企业 ID 原写死在页面里（`wwa0eca081a49d28e9`），重构后集中到 `config/whitelist.js`（与其它企业白名单同处）。

本节点不新增本地存储；分页游标放页面实例字段。

## 四 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 仅 `ADMIN` |
| 只读 | 无下单、无 `wx.requestPayment`、无金额展示 |
| 企业类型 | 见视图判定；企业列表仅平台企业可进入，页面 `onLoad` 再校验 |
| 时间 | 到期区间、有效期一律用毫秒时间戳计算，展示时再格式化（wxs） |

## 五 · 原页面去向

{cols: 50% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/subpackage/business-center/index` | 重构 | 同名 |
| `pages/subpackage/business-center/seat/index` | 重构 | 同名 |
| `pages/subpackage/business-center/serviceshop/index` | 合并 | `seller-list?type=FACILITATOR` |
| `pages/subpackage/business-center/shoplist/index` | 合并 | `seller-list?type=DEFAULT` |
| `pages/subpackage/business-center/refund-list/index` | 重构 | 同名 |
| `pages/subpackage/business-center/shopall-list/index` | 重构 | 同名 |
| `pages/subpackage/business-center/shop-seatlist/index` | 重构 | 同名 |
| `pages/subpackage/business-center/shopAll/index` | 不重构 | 无入口，内容为占位 |
| `business-center/refund-detail`（未注册） | 不重构 | 点退款行弹「开发中」 |
