---
title: 交易 总览
subtitle: 管理 › 线下零售网络 › 交易：企业订单只读看板 · 订单列表与详情 · 我的订单 · 售后规划 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/transaction/transaction-refund/index.tsx, src/pages/subpackage/order/order-list/index.tsx, src/pages/index/me/index.tsx, docs/design/_legacy/80-commerce/com-overview.md, docs/design/_legacy/30-customer/cus-prototype.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员看全企业订单；所有员工从首页「我的」看本企业的采购订单。
> **② 解决什么** —— 订单从交易中心来，这里只读：按状态 / 标签 / 关键词查订单，看明细、金额、买家与支付信息，给订单打交易标签。
> **③ 页面** —— 交易首页 · 订单列表 · 订单详情 · 我的订单，共 4 个原生页；退款申请 2 页新版不可达，按 A5 列为规划。
> **④ 去哪看细节** —— 逐屏界面见 [交易 原型](trade-prototype.md)，接口与数据见 [交易 架构](trade-architecture.md)。

## 一 · 页面树

```text
管理 › 线下零售网络 › 交易        pages/subpackage/transaction/index（交易 / 管理 两个内部 Tab）
├── 订单列表                      pages/subpackage/transaction/new-list/index?shopId&status
│   └── 订单详情                  pages/subpackage/transaction/transaction-detail/index?id
├── 订单标签管理 →               公共标签管理页（TRANSACTION_TAG）
└── 跨节点进入
    ├── 首页 › 我的 › 我的订单    pages/subpackage/order/order-list/index?type=corp
    ├── 门店详情 / 网格详情 → 订单列表（shopId）
    └── 商务中心 → 订单列表
规划（A5）：退款申请列表 / 详情    pages/subpackage/transaction/transaction-refund[-request]/index
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 交易首页、订单列表、订单详情、我的订单 |
| 其他职位 | 只有「我的订单」；深链进入交易首页 / 列表 / 详情原来页内不拦截，重构后显示「暂无权限」 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 订单查询 | 按状态（待支付 / 已取消 / 超时取消 / 已部分支付 / 已支付 / 支付异常）、标签、关键词、门店查订单，10 条一页 |
| 订单详情 | 商品明细、合计 / 优惠 / 实付、买家、门店、下单与支付时间、来源 |
| 交易标签 | 给单个订单打 `TRANSACTION_TAG`（保存接口见 D3） |
| 我的订单 | 本企业已支付的采购订单，复制订单号 |
| 售后（规划） | 退款申请审批，A5 定为要做后实施 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [首页 Tab](../../../10-tab-home/home-overview.md) | 「我的 › 我的订单」的入口在首页节点，落点在本节点 |
| [商品](../11-product/product-overview.md) | 订单里的商品来自商品库；本节点不改商品 |
| 门店 / 商务中心 | 带 `shopId` 或无参进入订单列表 |
| 公共选择页与组件 | 选标签、标签管理、动态全量页 |
