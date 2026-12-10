---
title: 接龙 总览
subtitle: 管理 › 线上客户网络 › 接龙：门店接龙与营销活动的浏览、分组、标签、回收 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/activitys/index.tsx, src/subpages/activitys/activitys-list-two/index.tsx, src/subpages/activitys/activitys-list/index.tsx, src/subpages/activitys/activitys-detail/index.tsx, src/subpages/activitys/activitys-info/index.tsx, src/constants/typeList.ts, docs/design/_legacy/80-commerce/com-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 管理员、区域经理。
> **② 解决什么** —— 门店在 C 端发起的 14 类接龙（抽奖、领券、秒杀、团购、群打卡……）集中在这里浏览：看浏览与参与人数、参与人，按分组 / 类型 / 标签整理，批量打标签或回收。本节点**不新建接龙**。
> **③ 页面** —— 接龙首页 · 接龙列表 · 接龙详情 · 接龙数据，共 4 个原生页；原两套列表合一；接龙分组用商品节点的通用页。
> **④ 去哪看细节** —— 逐屏界面见 [接龙 原型](relay-prototype.md)，接口与数据见 [接龙 架构](relay-architecture.md)。

## 一 · 页面树

```text
管理 › 线上客户网络 › 接龙        subpages/activitys/index（接龙 / 管理 两个内部 Tab）
├── 接龙列表                      subpages/activitys/activitys-list-two/index?type&shopId&catalogId
│   └── 接龙详情                  subpages/activitys/activitys-detail/index?id
│       ├── 接龙数据              subpages/activitys/activitys-info/index?id
│       └── 接龙分组 → 单选回传（通用页 kind=activity）
├── 接龙分组 →                   通用分组页 kind=activity（商品节点）
├── 活动标签 →                   公共标签管理页（ACTIVITY_TAG）
└── 跨节点进入
    ├── 门店 / 网格 / 铺位详情 → 接龙列表（shopId）
    └── 客户朋友圈 → 接龙详情
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 / 区域经理 | 全部页面与操作 |
| 店长 / 店员 | 管理 Tab 不显示「接龙」；深链进入显示「暂无权限」 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 接龙浏览 | 按分组、类型、标签、名称、门店筛；卡片看类型、状态、浏览 / 参与人数与前 5 位参与人 |
| 接龙数据 | 浏览人数、参与人数、参与人列表 |
| 分组 / 标签 | 单个改分组、改标签；批量编辑标签（追加） |
| 回收 | 批量回收（删除）接龙 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [商品](../../3-offline/11-product/product-overview.md) | 通用分组 / 挑选 / 单选页在商品节点 |
| [卡券](../15-coupon/coupon-overview.md) | 领券、购券类接龙引用的券模板在卡券节点管理 |
| 门店 / 铺位 | 带 `shopId` 进入接龙列表 |
| 客户 | 客户朋友圈里的接龙进本节点详情 |
