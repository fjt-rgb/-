---
title: 首页 Tab 架构
subtitle: 原生路由 · 组件组成 · 接口 · 数据对象 · 存储 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/index/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, taro-base/config/api.ts, src/config/let.ts]
---

> **一分钟读懂**
> **① 组成** —— 首页是 Tab 壳里的组件 `tab-home`，另有 2 个主包页面。
> **② 接口** —— 企业、员工、互联活动、伙伴、内容、员工客户统计 6 类。
> **③ 约束** —— 只在企业微信内；企业卡与互联卡仅管理员。

## 一 · 原生路由与组件

{cols: 30% 14% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `components/tab-home`（Tab 壳内） | 主包 | `pages/index/index` |
| `pages/me/index` | 主包 | `pages/index/me/index` |
| `pages/guide/index` | 主包 | `pages/index/guide/index` |

{cols: 30% auto}

| 子组件 | 职责 |
|---|---|
| `home-activity-card` | 互联活动卡：签约状态、伙伴 / 商户数、服务指引、常用工具 |
| `home-staff-card` | 员工数据：三格数字 + 增量 / 全量折线（`ec-chart`） |
| `list-item`（公共） | 「我的」两行入口 |

宿主页的 `onPullDownRefresh` / `onReachBottom` 通过 `selectComponent` 转调 `tab-home` 的 `refresh()` / `loadMore()`；分页游标放组件实例字段。

## 二 · 接口

{cols: 7% 36% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | 企业名、简称、initApp |
| GET | `/sc/v1/sellers/{sellerId}/staffs?wxUserids=&status=ON&wxCpStatus=1` | 当前员工职位、昵称、头像 |
| PUT | `/sc/v1/sellers/{sellerId}/staffs/{id}` | 头像变化时回写 |
| PUT | `/sc/v1/sellers/{sellerId}/metadata/initApp` | 首次进入记录 |
| GET | `/sc/v2/sellers/{sellerId}/activities?type=CONNECT_SPACE&pageSize=5` | 自己发起的互联活动 |
| GET | `/sc/v3/partners?activityType=CONNECT_SPACE&append=ACTIVITY&state=agreed` | 参与的互联活动 |
| GET | `/sc/v1/sellers/{sellerId}/partners?state=agreed&activityId=` | 伙伴数 / 商户数 |
| GET | `/cc/v1/contents?catalogId=&type=SHOUTING&status=PUBLISHED&pageSize=6` | 服务指引条目 |
| GET | `/cc/v1/contents/{id}` | 服务指引详情 |
| POST | `/sc/v1/sellers/{sellerId}/fb/data`（`/customer_statistics/c/table_data`） | 员工客户统计 `[].date increase total` |

## 三 · 数据对象与存储

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| Staff | `id position nickName avatar`；position：ADMIN / AREA_MANAGER / MANAGER / 其他 |
| Seller | `id name description metadata.initApp` |
| Activity | `id name sellerId metadata.guideCatalogId marketShopId partnerRole customerRole` |
| Content | `id title body`（HTML） |

本节点不新增本地存储；`account`、token 由应用壳维护。

## 四 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 企业微信 | 企业微信外不进入本应用 |
| 职位 | 企业卡「查看信息」、互联活动卡仅 `ADMIN` |
| 活跃补贴报备 | 仅白名单活动显示（`CONNECTID`，集中到 `config/whitelist.js`） |
| 富文本 | `rich-text`，不支持脚本与外链跳转 |

## 五 · 原页面去向

{cols: 36% 14% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/index/index` | 重构 | `components/tab-home` |
| `pages/index/me/index` | 重构 | `pages/me/index` |
| `pages/index/guide/index` | 重构 | `pages/guide/index` |
| 品牌数据卡（ItemCardTwo） | 暂不显示 | 接口确定后恢复（B1） |
