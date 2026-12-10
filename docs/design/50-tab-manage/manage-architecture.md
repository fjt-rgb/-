---
title: 管理 Tab 架构
subtitle: Tab 壳内组件 · 菜单常量 · 职位过滤 · 只实现新版 · 存储 · 原页面去向（含原「首页 · 数据 · 管理」模块的辅助页）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/config/let.ts, src/pages/page-tabBar/index.tsx, src/app.config.ts, src/pages/subpackage/calendar/action-edit/index.tsx, src/pages/subpackage/calendar/action-record/index.tsx, src/pages/subpackage/calendar/action-detail/index.tsx, taro-base/pages/task/addItem/index.tsx]
---

> **一分钟读懂**
> **① 组成** —— Tab 壳里的组件 `tab-manage`，渲染一份菜单常量；没有接口。
> **② 过滤** —— 组职位 ∩ 项职位；只实现新版，不做版本切换（A19）。
> **③ 去向** —— 原模块里托管的日历 / 任务辅助页归上下游与任务节点，本节点只链接。

## 一 · 原生路由与组件

{cols: 32% 14% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `components/tab-manage`（Tab 壳内） | 主包 | `src/pages/tool/index`（新版 `newList` 分支） |

{cols: 30% auto}

| 子组件 / 常量 | 职责 |
|---|---|
| `components/tab-manage/menu.js` | 菜单常量：四组 × 项（见下表），集中维护各入口的原生路由 |
| `grid-group`（本组件内） | 一组卡片：标题 + 四列宫格；整组过滤为空不渲染 |
| `skeleton` · `empty`（公共） | 职位未到 / 无可用功能 |

## 二 · 菜单常量

{cols: 16% 12% 22% 36% auto}

| 分组 · 组职位 | 项 | 项职位 | 原 url（需求来源） | 落地节点 |
|---|---|---|---|---|
| 管理和安全 · ADMIN | 企业管理 | — | `/subpages/management/index` | 01-enterprise |
| 同上 | 安全中心 | — | `/pages/subpackage/safety-center/index` | 02-safety |
| 同上 | 标签中心 | — | `/pages/subpackage/tag/index` | 03-tag |
| 同上 | 商务中心 | — | `/pages/subpackage/business-center/index` | 04-business |
| 组织和协同 · ADMIN | 上下游 | — | `/subpages/stream/index` | 05-stream |
| 同上 | 任务 | — | `/subpages/task/index` | 06-task |
| 线下零售网络 · ADMIN | 铺位 | — | `/subpages/poi/index` | 07-poi |
| 同上 | 门店 | — | `/subpages/shop/index` | 08-shop |
| 同上 | 门店号 | — | `/subpages/ip/index` | 09-ip |
| 同上 | 设备 | — | `/subpages/equipment/index` | 10-equipment |
| 同上 | 商品 | — | `/subpages/product/index` | 11-product |
| 同上 | 交易 | — | `/pages/subpackage/transaction/index` | 12-trade |
| 线上客户网络 · ADMIN / AREA_MANAGER / MANAGER | 客户 | — | `/subpages/customer/index` | 13-customer |
| 同上 | 素材 | ADMIN | `/subpages/source/index` | 14-material |
| 同上 | 卡券 | ADMIN / AREA_MANAGER | `/pages/subpackage/coupons/index` | 15-coupon |
| 同上 | 接龙 | ADMIN / AREA_MANAGER | `/subpages/activitys/index` | 16-relay |

项结构：`{ id, title, icon, url, todo, root, fix, customRole }`。`url` 以各节点重构后的原生路由为准；`fix` 为企业白名单（`!fix || fix.includes(sellerId)`，新版没有项使用）；`todo:true` 点击弹「功能开发中」。原注释掉的集成中心、团队、消息、报表不进常量。

## 三 · 接口与存储

本组件不发请求：职位与企业由应用壳提供。

{cols: 26% 22% auto}

| 键 | 读写 | 含义 |
|---|---|---|
| `manager-version` | 不读写 | 只实现新版（A19），原版本标记不迁移 |

## 四 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位过滤 | 显示条件：职位 ∈ 组 `root` 且（项无 `root` 或职位 ∈ 项 `root`） |
| 版本切换 | 不做（A19）；原 `versionChangeSeller` 白名单不迁移 |
| 企业微信 | 企业微信外不进入本应用 |

## 五 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `src/pages/tool/index`（新版 `newList`） | 重构 | `components/tab-manage` |
| `src/pages/tool/index`（旧版 `moduleList` 及其注释项） | 不重构 | 旧版本，业主已定只实现新版（A19） |
| `/pages/subpackage/calendar/action-edit`（新增动作） | 重构 | 迁入任务的计划详情（`subpages/task/action-edit`），归 [任务](2-collab/06-task/task-overview.md) |
| `/pages/subpackage/calendar/action-record` · `action-detail` | 不重构 | 新版无入口；是否恢复见 [待确认汇总](../99-appendix/decisions.md) A9 |
| `/subpages/mission/task-addAndEdit/enclosure-setting` | 不重构 | 调用处全在注释块；任务附件见 [任务](2-collab/06-task/task-overview.md) |
| `/subpacket/task/task-form/registration-form-setting` · `shop-address` | 不重构 | 新版用任务模块同名页，见 [任务](2-collab/06-task/task-overview.md) |
| `/star-maps/pages/task/addItem`（附件项） | 合并 | 任务节点的附件项编辑；素材的附件改为浮层内录入，见 [素材](4-online/14-material/material-prototype.md) |
| `src/pages/index/*`（首页、我的、服务指引） | 重构 | [首页 Tab](../10-tab-home/home-architecture.md) |
| `src/pages/data/index` | 重构 | [数据 Tab](../40-tab-data/data-architecture.md) |
