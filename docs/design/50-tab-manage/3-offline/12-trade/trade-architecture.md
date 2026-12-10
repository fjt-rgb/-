---
title: 交易 架构
subtitle: 原生路由与组件 · 接口 · 订单对象与状态 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/order/order-list/index.tsx, taro-base/services/request.ts, taro-base/services/sc/order-me-sc.ts, docs/design/_legacy/80-commerce/com-architecture.md, docs/design/_legacy/30-customer/cus-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 交易分包 3 页 + 订单中心分包 1 页。
> **② 接口** —— 订单全部来自交易中心 `tc/v1/orders`；详情改单条接口（D3）；动态 `footprints`。
> **③ 约束** —— 首页 / 列表 / 详情仅 `ADMIN`；只读，本节点没有任何改单动作；金额一律分。

## 一 · 原生路由与组件

{cols: 46% 16% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `pages/subpackage/transaction/index` | 交易分包 | 同名 |
| `pages/subpackage/transaction/new-list/index` | 交易分包 | 同名 |
| `pages/subpackage/transaction/transaction-detail/index` | 交易分包 | 同名 |
| `pages/subpackage/order/order-list/index` | 订单中心分包 | 同名 |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `module-home` / `detail-head` / `trends`（公共） | 首页壳、详情头部、动态 |
| `order-card` | 订单卡片：门店、状态、商品行、合计 |
| `order-items` | `view` flex 自建明细表（原 `taro3-table`） |
| `toYuan`（wxs） | 分 → 元，保留两位 |

## 二 · 接口

{cols: 8% 50% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/tc/v1/orders?sellerId&bizCode=701,501&source=204&append=items,payments,fulfillment,address&sort&status&shopId&nameLike&tagCode&pageNum&pageSize=10` | 订单列表、首页订单数 |
| GET | `/tc/v1/orders/{id}?append=items,payments,address`（待 D3 确认；原 `GET /sc/v1/sellers/{sellerId}/orders?id=` 取 `data[0]`） | 订单详情 |
| PUT | 订单标签保存（接口待 D3） | 交易标签 |
| GET | `/tc/v1/orders?bizCode=803&status=21&sellerId&append=items,payments,fulfillment,address` | 我的订单 `type=corp` |
| GET | `/tc/v1/me/orders?bizCode=803&status=21` | 非企微「我的订单」（A1） |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=VINCI_TC_ORDER｜task_v2&targetId` | 动态 |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | 详情二维码 |

规划（A5）：退款申请 `GET /sc/v1/sellers/{sellerId}/contents?type=REFUND_REQUEST&status=`；审批接口待后端给出。

## 三 · 数据对象与枚举

{cols: 16% auto}

| 对象 | 关键字段 |
|---|---|
| Order | `id shopName status statusName items[{productName,quantity,unitPrice,goodsPic}] totalFee realFee buyerName buyerId sellerName sourceName metadata(JSON) tags[] payments[] address createdTime` |
| status | `10` 待支付 · `11` 已取消 · `12` 超时取消 · `20` 已部分支付 · `21` 已支付 · `99` 支付异常 |
| 金额 | 全部分：合计 `totalFee/100`、优惠 `(totalFee−realFee)/100`、实付 `realFee/100`、单价 `unitPrice/100` |
| metadata | JSON 串，`customField` 再是 JSON（姓名、电话），解析失败按空处理；电话只显示脱敏值 |
| 退款申请（规划） | `contents{status, body{pay,orderId,reason}, creator.nickName}` |

## 四 · 存储

不新增本地存储。原订单页读 `qw-accessToken` / `wx-accessToken` 自选 token → 改由统一请求层处理。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 首页 / 列表 / 详情 `ADMIN`；订单中心全员 |
| 只读 | 无改单、无退款入口（售后见 A5） |
| 固定筛选 | 列表固定 `bizCode=701,501`、`source=204`（含义见 D3）；订单中心 `bizCode=803,status=21` |
| 分页 | 10 / 页 |

## 六 · 原页面去向

{cols: 50% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/subpackage/transaction/index` | 重构 | 交易首页 |
| `pages/subpackage/transaction/new-list/index` | 重构 | 订单列表 |
| `pages/subpackage/transaction/transaction-detail/index` | 重构 | 订单详情 |
| `pages/subpackage/order/order-list/index` | 重构 | 我的订单（订单中心） |
| `pages/subpackage/transaction/transaction-refund/index` · `transaction-refund-request/index` | 规划 | 新版不可达；A5 定后按原型第六节实施 |
| `pages/subpackage/transaction/transaction-rule/index` · `transaction-rule-edit/index` | 不重构 | 新版不可达，静态 mock（A5） |
