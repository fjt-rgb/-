---
title: 管理 Tab 总览
subtitle: 功能目录：四组十六个入口，按职位过滤 · 只实现新版 · 菜单树与各入口归属
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/config/let.ts, src/pages/page-tabBar/index.tsx]
---

> **一分钟读懂**
> **① 给谁用** —— 企业微信里的员工；管理员看到全部四组，区域经理与店长只看到「线上客户网络」里的几项，其他职位为空。
> **② 解决什么** —— 把企业管理、协同、线下门店网络、线上客户网络的十六个业务入口收在一页宫格里。
> **③ 页面** —— 管理 Tab 是 Tab 壳里的组件，本身只有宫格（只实现新版，不做版本切换，A19）；每个入口的落地页在下面十六个子节点。
> **④ 与原版的差别** —— 新版宫格为唯一菜单，旧版列表与版本切换不实现；职位未到显示骨架，无可用功能显示空状态。
> **⑤ 去哪看细节** —— 界面见 [管理 Tab 原型](manage-prototype.md)，菜单常量与约束见 [管理 Tab 架构](manage-architecture.md)。

## 一 · 页面树

```text
管理 Tab（Tab 壳内组件 components/tab-manage）
├── 管理和安全                          仅管理员
│   ├── 企业管理      01-enterprise
│   ├── 安全中心      02-safety
│   ├── 标签中心      03-tag
│   └── 商务中心      04-business
├── 组织和协同                          仅管理员
│   ├── 上下游        05-stream
│   └── 任务          06-task
├── 线下零售网络                        仅管理员
│   ├── 铺位          07-poi
│   ├── 门店          08-shop
│   ├── 门店号        09-ip
│   ├── 设备          10-equipment
│   ├── 商品          11-product
│   └── 交易          12-trade
└── 线上客户网络                        管理员 / 区域经理 / 店长
    ├── 客户          13-customer     管理员 / 区域经理 / 店长
    ├── 素材          14-material     仅管理员
    ├── 卡券          15-coupon       管理员 / 区域经理
    └── 接龙          16-relay        管理员 / 区域经理
```

## 二 · 菜单与职位

{cols: 14% 12% 30% 10% 10% 10% auto}

| 分组 | 入口 | 落地节点 | 管理员 | 区域经理 | 店长 | 其他 |
|---|---|---|---|---|---|---|
| 管理和安全 | 企业管理 | [企业管理](1-security/01-enterprise/ent-overview.md) | ✓ | — | — | — |
| 管理和安全 | 安全中心 | [安全中心](1-security/02-safety/safety-overview.md) | ✓ | — | — | — |
| 管理和安全 | 标签中心 | [标签中心](1-security/03-tag/tag-overview.md) | ✓ | — | — | — |
| 管理和安全 | 商务中心 | [商务中心](1-security/04-business/biz-overview.md) | ✓ | — | — | — |
| 组织和协同 | 上下游 | [上下游](2-collab/05-stream/stream-overview.md) | ✓ | — | — | — |
| 组织和协同 | 任务 | [任务](2-collab/06-task/task-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 铺位 | [铺位](3-offline/07-poi/poi-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 门店 | [门店](3-offline/08-shop/shop-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 门店号 | [门店号](3-offline/09-ip/ip-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 设备 | [设备](3-offline/10-equipment/equip-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 商品 | [商品](3-offline/11-product/product-overview.md) | ✓ | — | — | — |
| 线下零售网络 | 交易 | [交易](3-offline/12-trade/trade-overview.md) | ✓ | — | — | — |
| 线上客户网络 | 客户 | [客户](4-online/13-customer/cnet-overview.md) | ✓ | ✓ | ✓ | — |
| 线上客户网络 | 素材 | [素材](4-online/14-material/material-overview.md) | ✓ | — | — | — |
| 线上客户网络 | 卡券 | [卡券](4-online/15-coupon/coupon-overview.md) | ✓ | ✓ | — | — |
| 线上客户网络 | 接龙 | [接龙](4-online/16-relay/relay-overview.md) | ✓ | ✓ | — | — |

「其他」指店员、人事等未列出的职位：整页没有入口，显示空状态。过滤规则是「组职位 ∩ 项职位」：前三组整组只给管理员；线上客户网络组给三类职位，再按项细分。

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 功能目录 | 按职位看到可用的业务入口，点宫格进对应模块首页 |
| 无权限兜底 | 职位未到显示骨架；没有可用入口时提示联系管理员 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../00-app/app-overview.md) | Tab 壳、职位；旧版 `moduleList` 与版本切换不实现（A19） |
| 十六个子节点 | 各入口的落地页与业务，本节点只负责入口与可见性 |
| [首页 Tab](../10-tab-home/home-overview.md) · [数据 Tab](../40-tab-data/data-overview.md) | 原同属一个旧模块（首页 · 数据 · 管理），已按 Tab 拆开 |
