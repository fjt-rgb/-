---
title: 安全中心 总览
subtitle: 管理 › 管理和安全 › 安全中心 · 超级管理员、角色规则、角色列表与应用权限的说明页 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/safety-center/index.tsx, src/pages/subpackage/safety-center/role-rule/index.tsx, src/pages/subpackage/safety-center/rule-list/index.tsx, src/pages/subpackage/safety-center/role-list/index.tsx, src/pages/subpackage/safety-center/app-manage/index.tsx, src/pages/subpackage/safety-center/author-manage/index.tsx, docs/design/_legacy/40-enterprise/ent-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 只有管理员。
> **② 解决什么** —— 告诉管理员谁是超级管理员、企业有哪些角色与角色规则、各应用默认开放哪些功能权限。
> **③ 页面** —— 安全中心首页（安全 | 管理两个页签）+ 5 个子页，分包 `pages/subpackage/safety-center`。
> **④ 实际情况** —— 原版**没有一项真正生效**：账号数字取的是任务计数，角色和规则写死，权限开关只改本页状态。重构后如实做成说明页：占位数据隐藏、开关只读、未实现项标「开发中」；只有「超级管理员」接真实数据。
> **⑤ 去哪看细节** —— [安全中心 原型](safety-prototype.md) · [安全中心 架构](safety-architecture.md)。

## 一 · 页面树

```text
管理 Tab › 管理和安全 › 安全中心        pages/subpackage/safety-center/index（安全 | 管理）
├── 安全页签：说明卡（统计接口未定）+ 成员权限 / 角色权限两个快捷入口
└── 管理页签
    ├── 超级管理员 →                   企业管理 › 设置管理员 › 管理员（../01-enterprise）
    ├── 成员权限管理                   pages/subpackage/safety-center/role-rule/index
    │   └── 角色成员                   pages/subpackage/safety-center/rule-list/index?role=
    ├── 角色权限管理                   pages/subpackage/safety-center/role-list/index
    ├── 应用管理                       pages/subpackage/safety-center/app-manage/index
    │   └── 管理权限                   pages/subpackage/safety-center/author-manage/index?app=
    └── 数据权限 / 管理行为日志 / 操作行为日志 / 成员使用统计 / 设置报警规则 → 「开发中」
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部 |
| 其他职位 | 无入口 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 超级管理员 | 当前管理员头像与人数，一键进设置管理员 |
| 角色规则 | 店长、加盟商两条规则的说明与成员占位 |
| 角色列表 | 系统角色（管理员、加盟商、店长、店员）与自定义角色 |
| 应用权限 | 飞冰互联、飞冰引擎的默认功能权限（只读） |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [企业管理](../01-enterprise/ent-overview.md) | 真正写职位的地方（设置管理员）；本节点的超级管理员卡跳过去 |
| [任务](../../2-collab/06-task/task-overview.md) | 原「创建一个账户」按钮实为进入任务类型选择，重构后从本节点去掉 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | InfoPage（彩色头 + 双页签）组件 |

## 五 · 节点名与实际内容

导航说明写的是「敏感词 · 风控 · 审计」，源码里**没有敏感词、风控或审计功能**：安全页签是账号统计（取错了接口），管理页签是角色、规则、应用权限三组说明页；「管理行为日志 / 操作行为日志 / 设置报警规则」只有菜单名、点击无反应。本文按源码实际内容写。
