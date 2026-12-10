---
title: 卡券 架构
subtitle: 原生路由与组件 · 接口 · 券模板与兑换券对象 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/coupons/*/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/native/services/workspace/couponActivity/couponActivity.js, src/native/config/vinci.js, src/pages/subpackage/coupon/coupon-list/index.tsx, taro-base/services/sc/couponMolds.ts, docs/design/_legacy/80-commerce/com-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 卡券分包 4 页 + 兑换券分包 1 页；分组走商品节点的通用页。
> **② 接口** —— 券模板 `sc/v1/sellers/{sellerId}/coupon-molds`；兑换券 `sc/v1/sellers/{sellerId}/coupons`。
> **③ 约束** —— 管理端 `ADMIN` / `AREA_MANAGER`；金额一律分，折扣 0–100；`getLimit=1`、`dailyLimit=-1` 固定。

## 一 · 原生路由与组件

{cols: 46% 14% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `pages/subpackage/coupons/index` | 卡券分包 | `coupons/index` |
| `pages/subpackage/coupons/coupon-list/index` | 卡券分包 | 原生 `couponActivity/couponList` · `coupons/coupons-list` |
| `pages/subpackage/coupons/coupon-edit/index` | 卡券分包 | 原生 `couponActivity/createCoupon` · `coupons/coupons-edit` |
| `pages/subpackage/coupons/coupons-detail/index` | 卡券分包 | 同名 |
| `pages/subpackage/coupon/coupon-list/index` | 兑换券分包 | 同名（兑换券中心） |

原生 `couponList` / `createCoupon` 旧路由保留重定向，兼容门店、铺位、客户节点的跳转。

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `coupon-card` | 券卡：面额区（现金 / 折扣两种配色）、名称、有效期、库存、适用业务；`selectable` 模式带单选 / 多选（替代原生 `component/coupon/coupon`） |
| `coupon-tier` | 表单面额档输入行 |
| `exchange-card` | 兑换券卡片：权益说明、券码复制 |
| `module-home` / `detail-head` / `trends`（公共） | 首页壳、详情头部、动态 |

## 二 · 接口

{cols: 8% 50% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/coupon-molds?pageNum&pageSize=20&type&name&shopId&tagCode&catalogId` | 列表、首页 total、组内券、挑选 |
| GET | `/sc/v1/sellers/{sellerId}/coupon-molds/{id}` | 详情、修改回填 |
| POST | `/sc/v1/sellers/{sellerId}/coupon-molds` | 新建（每档一次） |
| PUT | `/sc/v1/sellers/{sellerId}/coupon-molds/{id}` | 修改库存、标签、分组 |
| GET | `/sc/v1/sellers/{sellerId}/shops/{id}` | 带 `shopId` 进入表单时取门店 |
| GET | `/sc/v1/sellers/{sellerId}/coupons?status=NORMAL｜CONSUMED&moldId=-&userId&append=COUPON_MOLD_DETAIL` | 我的兑换券 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?targetType=sellerCouponMold｜task_v2&targetId` | 动态 |

不再调用：`GET /sc/v1/coupons?code=`、`PUT /sc/v1/coupons/{id}/activate/sellers/{sellerId}`（原 `coupons-edit` 以空参数调用）。

## 三 · 数据对象与枚举

{cols: 16% auto}

| 对象 | 关键字段 |
|---|---|
| CouponMold | `id name type typeName reduceFee discount leastFee quantity usedQuantity expireType startTime endTime fixedTerm fixedBeginTerm dailyLimit getLimit shops[] shareable description catalogs[] metadata{scene,maxReduceFee,tagList} sellerId sellerName createdTime` |
| type | `CASH` 现金券 · `DISCOUNT` 折扣券（可创建）；`EXCHANGE` 兑换券 · `PRODUCT` 商品券 · `THIRD` 三方券（只读筛选） |
| 金额 | `reduceFee` `leastFee` 分；`leastFee=0` 即无门槛；`discount` 0–100（80 = 8 折，显示 `discount/10` 折） |
| expireType | `FIX_TIME_RANGE` 固定时间（毫秒）· `FIX_DAYS` 领取后 `fixedBeginTerm` 天生效、`fixedTerm` 天有效 |
| metadata.scene | JSON 数组：`CONSUME` 买单 · `DINE` 点餐 · `TAKEOUT` 外卖 |
| metadata.tagList | JSON 串，每项 `metadata.code=COUPON_TAG` |
| Coupon（兑换券） | `id code status statusName mold.name metadata.permissionDetail createdTime endTime`；`status`：`NORMAL` 未使用 · `CONSUMED` 已使用 |

## 四 · 存储

不新增本地存储。原表单读 `index_dineConfig` / `index_takeOutConfig` 决定是否出现点餐 / 外卖 → 重构后取门店配置。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 管理端 `ADMIN` `AREA_MANAGER`；兑换券中心全员（非管理员按本人 `userId`） |
| 固定值 | `getLimit=1`、`dailyLimit=-1` |
| 编辑锁 | 已发布券只能改 `quantity` |
| 多档 | 主档 + 附加档 ≤ 5，每档独立一条券模板 |
| 分页 | 券模板 20 / 页；兑换券 20 / 页 |

## 六 · 原页面去向

{cols: 50% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/subpackage/coupons/index` | 重构 | 卡券首页（卡券包 Tab 隐藏） |
| 原生 `workspace/couponActivity/couponList/couponList` | 重构 | 券模板列表 |
| `pages/subpackage/coupons/coupons-list/index` | 合并 | 券模板列表 |
| 原生 `workspace/couponActivity/createCoupon/createCoupon` | 重构 | 券模板表单 |
| `pages/subpackage/coupons/coupons-edit/index` | 合并 | 券模板表单（多余字段待确认） |
| `pages/subpackage/coupons/coupons-detail/index` | 重构 | 卡券详情 |
| `pages/subpackage/coupon/coupon-list/index` | 重构 | 我的兑换券 |
| `pages/subpackage/coupons/template-group-list/index` | 合并 | [商品节点通用分组页](../../3-offline/11-product/product-architecture.md) `kind=coupon` |
| `pages/subpackage/coupons/coupons-select-list/index` | 合并 | 商品节点通用挑选页 `kind=coupon` |
| `pages/subpackage/coupons/coupons-template-edit/index` | 暂不做 | 随卡券包隐藏（A6） |
| `coupons-rule/index` · `coupons-rule-edit/index` · `coupons-template-list/index` | 不重构 | 新版不可达（A5） |
