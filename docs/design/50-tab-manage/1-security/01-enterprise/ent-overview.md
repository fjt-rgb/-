---
title: 企业管理 总览
subtitle: 管理 › 管理和安全 › 企业管理 · 企业版本卡、组织架构、设置管理员（职位写入）与六组企业设置入口 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/management/index.tsx, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, src/constants/typeList.ts, src/pages/tool/index.tsx, docs/design/_legacy/40-enterprise/ent-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 只有管理员（`ADMIN`）；管理 Tab「管理和安全」整组只对管理员显示。
> **② 解决什么** —— 在手机上看企业版本、浏览组织架构、**设置谁是管理员 / 区域经理 / 店长**，其余企业设置指向企业微信后台或 PC 端。
> **③ 页面** —— 企业管理首页 + 7 个子页（含从老版本迁入的职位成员页），全部在 `subpages/management` 分包。
> **④ 与原版的差别** —— 原版除首页弹窗外几乎都是写死的静态页、按钮无事件；重构后版本卡与部门取真实数据，「设置管理员」恢复职位写入（[A4](../../../99-appendix/decisions.md)），无目标项统一提示。
> **⑤ 去哪看细节** —— 逐屏界面见 [企业管理 原型](ent-prototype.md)，接口与数据见 [企业管理 架构](ent-architecture.md)。

## 一 · 页面树

```text
管理 Tab › 管理和安全 › 企业管理        subpages/management/index
├── 版本卡 →                            商务中心（../04-business）
├── 设置管理架构                        subpages/management/manage-rule/index?pid=&level=
│   └── 下一级部门（同页下钻）
├── 设置管理员                          subpages/management/manage-role/index
│   └── 职位成员（管理员 / 区域经理 / 店长）  subpages/management/role-staff/index?position=   ← 新增，迁自老版 roles-list
│       └── 添加 →                      公共员工选择页（60 公共）
├── 通讯录同步                          subpages/management/addressbook/index
├── 安全管理                            subpages/management/safty-list/index
├── 使用手册                            subpages/management/usenode/index
├── 飞冰应用管理                        subpages/management/manageapp/index
└── 其余 11 项（成员使用分析、企业信息、我的客服……） → 弹窗提示，不跳转
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 整个企业管理及全部子页；可增删管理员、区域经理、店长 |
| 区域经理 / 店长 / 店员 | 管理 Tab 不显示「管理和安全」分组，进不来（见 [管理 Tab 原型](../../manage-prototype.md)） |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 企业版本卡 | 企业名、版本与到期日，点进商务中心（原写死「飞冰商务中心 · 2025.09.01」） |
| 组织架构 | 按企业微信同步的部门逐级浏览、看人数与本部门成员（只读） |
| 设置管理员 | 三种职位的人数；进入后添加 / 移除成员，职位即时生效到 Tab 与管理入口 |
| 企业设置入口 | 通讯录同步、安全管理、飞冰应用管理三张说明页；配置统一指向企业微信后台 |
| 使用手册 | 三个帮助入口（内容未定，弹「开发中」） |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../../../00-app/app-architecture.md) | 登录时读取职位、按职位裁剪 Tab；本节点只负责**写**职位 |
| [管理 Tab](../../manage-overview.md) | 「管理和安全」分组入口与 `root:['ADMIN']` 过滤 |
| [安全中心](../02-safety/safety-overview.md) | 角色 / 规则 / 应用权限的说明页；其「超级管理员」卡跳本节点的设置管理员 |
| [商务中心](../04-business/biz-overview.md) | 版本卡的落点；版本与到期数据同源 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 员工选择页（添加管理员时多选） |

## 五 · 节点名与实际内容

导航上的说明是「组织架构 · 员工 · 职位与角色权限」。实际源码里：组织架构是写死的部门列表；「员工」没有独立页面；**职位写入只在老版本 `roles-list`**，新版的「设置管理员」是空壳；「角色权限」页面在安全中心而不在这里。本节点按重构后的口径写：组织架构只读、职位写入并入设置管理员、角色权限链接到安全中心。
