---
title: 商务中心 总览
subtitle: 管理 › 管理和安全 › 商务中心 · 企业版本与到期、席位、服务商 / 商户、退款申请、平台企业的全网企业与店铺授权 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, docs/design/_legacy/40-enterprise/ent-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 只有管理员；服务商企业（`seller.type = FACILITATOR`）多看服务商 / 商家统计，平台企业多看全网企业列表。
> **② 解决什么** —— 看本企业的版本与到期、授权席位和空闲席位、门店增长；服务商查看名下服务商与商户；查看退款申请。
> **③ 页面** —— 商务中心首页（商务中心 | 管理）+ 5 个子页，分包 `pages/subpackage/business-center`；服务商、商户两套列表合并为一页。
> **④ 定位** —— **只读**。没有下单、支付或金额字段；「续费」「账户管理」「发票」「提现」「互通账号管理」都没有实现，统一提示「开发中」。
> **⑤ 去哪看细节** —— [商务中心 原型](biz-prototype.md) · [商务中心 架构](biz-architecture.md)。

## 一 · 页面树

```text
管理 Tab › 管理和安全 › 商务中心        pages/subpackage/business-center/index（商务中心 | 管理）
├── 商务统计数据（仅平台企业可点）→     pages/subpackage/business-center/shopall-list/index
│   └── 点企业 →                       pages/subpackage/business-center/shop-seatlist/index?id=
│       └── 点店铺 →                   门店详情（门店节点）
├── 服务商 / 商家 格 →                 pages/subpackage/business-center/seller-list/index?type=FACILITATOR|DEFAULT   ← 合并 serviceshop / shoplist
│   └── 区域格子 →                     门店列表（门店节点）
├── 门店 格 →                          门店列表（门店节点）
├── 席位 格 / 管理 › 席位管理 →        pages/subpackage/business-center/seat/index
├── 管理 › 订单管理 →                  订单列表（交易节点）
├── 管理 › 退款管理 →                  pages/subpackage/business-center/refund-list/index
└── 续费 / 账户 / 发票 / 提现 / 互通账号 / 到期数「查看详情」 → 「开发中」
```

## 二 · 职位与企业类型差异

{cols: 26% auto}

| 谁 | 看到什么 |
|---|---|
| 普通企业的管理员 | 企业版视图：互通账号 7 天内到期数、企业版卡、授权 / 空闲席位与门店折线；席位页只有「席位」 |
| 服务商企业的管理员 | 服务商视图：服务商 / 商家 / 门店 / 席位四格统计、VIP 服务商卡；席位页多「服务商」「普通商户」页签 |
| 平台企业的管理员 | 在服务商视图基础上，「商务统计数据」可点进全网企业列表 |
| 其他职位 | 无入口 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 商务概览 | 版本、到期日、授权区域；授权 / 空闲席位；新增门店 / 门店总数按月折线 |
| 席位 | 席位 code、所在门店、来源企业、激活 / 到期时间，按状态筛选 |
| 服务商 / 商户 | 名下服务商与商户、签约时间、按区域看门店分布 |
| 退款申请 | 申请标题、买家、状态（审核中 / 同意 / 拒绝）、申请时间 |
| 全网企业（平台） | 服务商 / 普通商户 / 全部门店三类浏览，看某企业店铺的授权有效期 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [企业管理](../01-enterprise/ent-overview.md) | 版本卡点进本节点；版本数据同源 |
| [门店](../../3-offline/08-shop/shop-overview.md) | 门店列表、门店详情 |
| [交易](../../3-offline/12-trade/trade-overview.md) | 订单管理落点 |
| [客户](../../4-online/13-customer/cnet-overview.md) | 原「全部门店」页签复用客户模块的门店列表组件 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | InfoPage、搜索条、列表卡、区域格子、折线图组件 |

## 五 · 节点名与实际内容

导航说明写「商务资料 · 合同 · 结算」，源码里**没有商务资料或合同**，「结算」只有退款申请列表（提现管理无实现）。实际内容是：版本与到期、席位、服务商 / 商户、退款、平台企业的全网企业。本文按源码实际内容写。
