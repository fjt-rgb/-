---
title: 标签中心 总览
subtitle: 管理 › 管理和安全 › 标签中心 · 15 类业务标签的标签组与标签维护、标签详情、标签线索规则 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-select-list/index.tsx, docs/design/_legacy/40-enterprise/ent-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 只有管理员。
> **② 解决什么** —— 统一定义企业的各类标签（客户、门店、商品、任务……共 15 类）：建标签组、增删改标签、看标签详情，并配置「按标签把客户归为招商加盟 / 团餐线索」的规则。
> **③ 页面** —— 标签中心首页（标签 | 管理）+ 5 个子页，分包 `pages/subpackage/tag`；原两套标签组列表合并为一页。
> **④ 定位** —— 这里只**定义**标签；给客户、门店、任务等**打**标签在各业务节点里用公共标签选择页完成。
> **⑤ 去哪看细节** —— [标签中心 原型](tag-prototype.md) · [标签中心 架构](tag-architecture.md)。

## 一 · 页面树

```text
管理 Tab › 管理和安全 › 标签中心        pages/subpackage/tag/index（标签 | 管理）
├── 企业全部标签数 →                  pages/subpackage/tag/tag-list/index            （带类型页签）
├── 15 种标签类型 →                    pages/subpackage/tag/tag-list/index?type=      （隐藏类型页签；原 tag-group-list）
│   ├── 添加 / 编辑标签组              pages/subpackage/tag/tag-group-edit/index?type=&catalogId=
│   └── 标签详情                       pages/subpackage/tag/tag-info/index?id=
│       └── 标签数据                   pages/subpackage/tag/tag-statis/index?id=      （暂不上线，入口隐藏）
└── 管理页签 › 配置标签使用规则         pages/subpackage/tag/tag-rule/index
    └── 选择标签 →                     公共标签选择页（60 公共）
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部 |
| 其他职位 | 无入口；业务页里打标签时只能从已定义的标签中选 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 标签总览 | 企业标签总数、15 种标签类型入口 |
| 标签组维护 | 按类型新建 / 改名 / 删除标签组，组内逐个增删改标签 |
| 标签详情 | 名称、类型、分组、创建人、创建时间；标签小程序码 |
| 标签线索规则 | 选线索类型（企微标签 / 团餐 / 招商加盟）+ 选标签，保存为企业级规则 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [公共选择页与组件](../../../60-common/comp-overview.md) | 标签选择页（原 `compon/tag/tag-select-list` 与 `tag/tag-select-list` 两套合并）、InfoPage 组件 |
| [客户 Tab](../../../30-tab-customer/customer-overview.md) · [门店](../../3-offline/08-shop/shop-overview.md) · 任务、商品等 | 给业务对象打标签，用公共标签选择页 |

`pages/subpackage/tag/tag-select-list` 的第一入口是客户详情打标签（不是标签中心），按「第一入口」规则归公共选择页，本节点不重复描述。

## 五 · 节点名与实际内容

导航说明「客户 / 门店 / 内容标签体系」与源码基本一致；实际覆盖 15 类（客户、客户群、门店、团队、商品、任务、计划、设备、内容、活动、员工、卡券、动态人群、上下游、铺位），另有「标签使用规则」一项。源码中的「点位标签」按 C5 统一称「铺位标签」。
