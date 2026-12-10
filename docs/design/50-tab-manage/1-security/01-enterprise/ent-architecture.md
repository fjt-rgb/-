---
title: 企业管理 架构
subtitle: 原生路由 · 接口 · 职位枚举与写入 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/management/index.tsx, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, src/pages/subpackage/roles/roles-type-list/index.tsx, src/constants/typeList.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/departments.ts, taro-base/utils/seller.ts, docs/design/_legacy/40-enterprise/ent-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/management`，8 个原生页（7 个原页 + 迁自老版 `roles-list` 的职位成员页）。
> **② 接口** —— 企业信息、部门分页、员工列表与职位写入 3 类；其余页面不发请求。
> **③ 约束** —— 只在企业微信内、只对管理员；职位枚举是全站权限的来源。

## 一 · 原生路由与组件

{cols: 40% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/management/index` | management 分包 | 同名 |
| `subpages/management/manage-rule/index?pid=&level=` | 同上 | 同名 |
| `subpages/management/manage-role/index` | 同上 | 同名 |
| `subpages/management/role-staff/index?position=` | 同上 | `pages/subpackage/roles/roles-list/index`（老版，迁入） |
| `subpages/management/addressbook/index` | 同上 | 同名 |
| `subpages/management/safty-list/index` | 同上 | 同名 |
| `subpages/management/manageapp/index` | 同上 | 同名 |
| `subpages/management/usenode/index` | 同上 | 同名 |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `menu-group`（本分包） | 分组标题 + 行列表；行数据 `{title, icon, url?, hint?, modal?}`，有 `url` 跳转，否则 `wx.showModal` 显示 `modal` 文案 |
| `swipe-cell`（60 公共） | 职位成员左滑移除 |
| `ww-open-data`（企微插件 `contactPlugin`） | 成员姓名 |
| 员工选择页（60 公共） | 多选员工，通过 `eventChannel` 回传 `userid[]` |

## 二 · 接口

{cols: 7% 40% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{id}` | 版本卡：`name type metadata.verified_end_time`（同商务中心，见 [D4](../../../99-appendix/decisions.md)） |
| GET | `/sc/v1/sellers/{sellerId}/departments/page?pageSize=100&status=ON&metadataKey=wx_dept_parentid&metadataValue={pid}` | 部门逐级（一级 `pid=1`）；原参数拼写 `sataus` 一并更正 |
| GET | `/sc/v1/sellers/{sellerId}/staffs?position=&status=ON&pageNum=&pageSize=` | 职位成员列表与人数（`pageSize=1` 取 `total`） |
| PUT | `/sc/v1/sellers/{sellerId}/staffs/wx` `{userid[], position}` | 批量设为某职位 |
| PUT | `/sc/v1/sellers/{sellerId}/staffs/{id}` `{...staff, position:'WAITER', positionName:'店员'}` | 移除职位（原 `positionName` 写「服务员」） |

部门成员列表的字段（成员与部门的关联键）需联调确认；未确认前下钻页只显示子部门。

## 三 · 数据对象与枚举

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| Staff | `id nickName(企微 userid) position positionName staffPosition.id status wxCpStatus` |
| Department | `id name metadata.wx_dept_parentid` |
| Seller | `id name type metadata.verified_end_time` |

**职位枚举（全站权限来源）**

{cols: 20% 16% auto}

| 值 | 中文 | 含义 |
|---|---|---|
| `ADMIN` | 管理员 | 全部 Tab 与管理入口，含「管理和安全」 |
| `AREA_MANAGER` | 区域经理（原称督导） | 管理 Tab 部分分组，所辖门店 |
| `MANAGER` | 店长 | 本店范围 |
| `WAITER` | 店员（原写「服务员」） | 默认值；移除职位时回写 |

读取由应用壳在登录时完成（`staffs?wxUserids=&status=ON&wxCpStatus=1 → data[0].position`），见 [应用壳 架构](../../../00-app/app-architecture.md)。职位写入后，被修改的员工下次进入小程序（或下拉刷新管理 Tab）生效；修改的是自己时不允许。

## 四 · 存储

本节点不新增本地存储；`account`（取 sellerId、当前用户 userid）由应用壳维护。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 整个分包仅 `ADMIN`；页面 `onLoad` 再校验一次，非管理员提示后返回 |
| 企业微信 | 姓名靠企微 open-data，选人靠企微通讯录；企业微信外不可用 |
| 自定义职位 | 新版管理菜单不读 `appletCustom`（C2），本节点只写三种内置职位 |
| 管理员保护 | 不能移除自己；`ADMIN` 至少保留一人 |

## 六 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/management/index` | 重构 | 同名 |
| `subpages/management/manage-rule/index` | 重构 | 同名，改为读部门 |
| `subpages/management/manage-role/index` | 重构 | 同名，职位总览 |
| `pages/subpackage/roles/roles-list/index`（老版） | 重构 | `subpages/management/role-staff/index`（A4） |
| `pages/subpackage/roles/roles-type-list/index`（老版） | 合并 | 并入 `manage-role` |
| `subpages/management/addressbook/index` | 重构 | 同名，静态说明 |
| `subpages/management/safty-list/index` | 重构 | 同名，静态说明 |
| `subpages/management/manageapp/index` | 重构 | 同名 |
| `subpages/management/usenode/index` | 重构 | 同名 |
| `subpages/team/*`（团队，25 页） | 不重构 | 新版不可达（A3）；仅上下游用到的 `team-staff-list`、`team-invite-member` 归 [上下游](../../2-collab/05-stream/stream-prototype.md) |
