---
title: 安全中心 架构
subtitle: 原生路由 · 组件 · 接口 · 数据 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/safety-center/index.tsx, src/pages/subpackage/safety-center/role-rule/index.tsx, src/pages/subpackage/safety-center/rule-list/index.tsx, src/pages/subpackage/safety-center/role-list/index.tsx, src/pages/subpackage/safety-center/app-manage/index.tsx, src/pages/subpackage/safety-center/author-manage/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/services/sc/staffs.ts, docs/design/_legacy/40-enterprise/ent-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `pages/subpackage/safety-center`，6 个原生页；首页用公共 InfoPage 组件。
> **② 接口** —— 只剩 1 个：管理员列表（超级管理员卡）。其余页面不发请求。
> **③ 约束** —— 只对管理员；本节点所有角色 / 权限内容是说明性数据，不参与任何权限判定。

## 一 · 原生路由与组件

{cols: 46% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `pages/subpackage/safety-center/index` | safety-center 分包 | 同名 |
| `pages/subpackage/safety-center/role-rule/index` | 同上 | 同名 |
| `pages/subpackage/safety-center/rule-list/index?role=` | 同上 | 同名 |
| `pages/subpackage/safety-center/role-list/index` | 同上 | 同名 |
| `pages/subpackage/safety-center/app-manage/index` | 同上 | 同名 |
| `pages/subpackage/safety-center/author-manage/index?app=` | 同上 | 同名 |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（60 公共） | `navigationStyle:custom` 头部 + 具名 slot `tab0` / `tab1` + 自绘底部页签（原 `children[n]`，单子节点不渲染） |
| `menu-group`（同企业管理） | 菜单行：有 `url` 跳转，否则弹 `modal` 文案 |
| 常量 `SAFETY_MENU`、`SYSTEM_ROLES`、`ROLE_RULES`、`APPS`、`AUTHOR_GROUPS` | 本分包 `config.js` |

本分包不再需要 ec-canvas 与日历组件。

## 二 · 接口

{cols: 7% 46% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/staffs?position=ADMIN&status=ON&pageSize=3` | 超级管理员头像与 `total` |

原版调用但重构后**不再调用**：`mc` 任务 / 计划计数（×5）、`footprints?type=LOG`（×2）、`contents?type=TASK_TYPE_MANAGE`、`accounts`、`catalogs`（role-list 的「内容分组」读写）。

## 三 · 数据与枚举

{cols: 20% auto}

| 常量 | 内容 |
|---|---|
| 系统角色 | 管理员 · 加盟商 · 店长 · 店员（说明性，不对应 `position` 写入；真实职位见 [企业管理 架构](../01-enterprise/ent-architecture.md)） |
| 角色规则 | 店长 · 加盟商 |
| 应用 | 飞冰互联 · 飞冰引擎 |
| 权限组 | 客户模块 5 项 · 客户群模块 2 项 · 活动模块 3 项 · 内容模块 4 项，每项 `{name, on}` 默认值 |

本节点不新增本地存储。

## 四 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 仅 `ADMIN`；`onLoad` 再校验 |
| 不生效 | 角色、规则、权限开关都不写后端、不影响 Tab 与菜单；页面必须带「暂未参与权限判定 / 暂不支持修改」说明，避免误导 |
| 企业微信 | 管理员头像用企微 open-data |

## 五 · 原页面去向

{cols: 46% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/subpackage/safety-center/index` | 重构 | 同名；安全页签数据隐藏 |
| `pages/subpackage/safety-center/role-rule/index` | 重构 | 同名 |
| `pages/subpackage/safety-center/rule-list/index` | 重构 | 同名，读 `role` |
| `pages/subpackage/safety-center/role-list/index` | 重构 | 同名，去掉写操作 |
| `pages/subpackage/safety-center/app-manage/index` | 重构 | 同名 |
| `pages/subpackage/safety-center/author-manage/index` | 重构 | 同名，开关只读 |
| 「创建一个账户」→ `compon/list/select-type-list?type=TASK_TYPE_MANAGE` | 不重构 | 入口去掉；任务类型选择归 [任务](../../2-collab/06-task/task-prototype.md) |
