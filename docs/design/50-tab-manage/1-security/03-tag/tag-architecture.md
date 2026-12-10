---
title: 标签中心 架构
subtitle: 原生路由 · 组件 · 接口 · 标签类型枚举 · 提交流程 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-select-list/index.tsx, src/constants/typeList.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/bc/tag.ts, taro-base/services/sc/contents.ts, docs/design/_legacy/40-enterprise/ent-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `pages/subpackage/tag`，5 个上线页 + 1 个暂不上线页。
> **② 接口** —— 标签组 `sc/catalogs`、标签 `sc/tags`（读、建）+ `bc/tags`（改、删）、规则 `sc/contents`、小程序码 `xc/miniapps`。
> **③ 约束** —— 只对管理员；本模块固定 `creationMode: AUTO_IMPORT`、`syncWithCpWx: false`。

## 一 · 原生路由与组件

{cols: 46% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `pages/subpackage/tag/index` | tag 分包 | 同名 |
| `pages/subpackage/tag/tag-list/index?type=` | 同上 | `tag-list` + `tag-group-list`（合并） |
| `pages/subpackage/tag/tag-group-edit/index?type=&catalogId=` | 同上 | 同名 |
| `pages/subpackage/tag/tag-info/index?id=` | 同上 | 同名 |
| `pages/subpackage/tag/tag-rule/index` | 同上 | 同名 |
| `pages/subpackage/tag/tag-statis/index?id=` | 同上 | 同名（暂不上线，不在入口中出现） |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（60 公共） | 标签中心、标签详情的彩色头 + 具名 slot；带小程序码浮层 |
| `swipe-cell`（60 公共） | 标签行左滑删除 |
| 标签选择页（60 公共） | `tag-rule` 选标签；合同：发起方 emit `openTagSelectList {searchParams:{categoryCode?,source?}, selectedTagList}`，选择页 emit `finishTagSelectList(selectedTagList)` |
| `TAG_TYPES`（`config/tag-types.js`） | 15 类 `{type, name, icon}`，标签中心、列表页签、详情类型名共用 |

## 二 · 接口

{cols: 9% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/tags?pageSize=1` | 企业标签总数 |
| GET | `/sc/v1/sellers/{sellerId}/catalogs?type=&nameLike=&pageNum=&pageSize=100` | 标签组（`getAll` 翻页拉全） |
| GET/POST/PUT/DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | 标签组详情 / 新建 `{name,type}` / 改名 `{id,name}` / 删除 |
| GET | `/sc/v1/sellers/{sellerId}/tags?type=&catalogId=&sort=createdTime,asc` | 组内标签（`getAll`） |
| POST | `/sc/v1/sellers/{sellerId}/tags` | 新建标签 `{name,type,catalogs:[{id,name}],category:{},creationMode:'AUTO_IMPORT',syncWithCpWx:false,metadata:{},sellerId}` |
| GET/PUT/DELETE | `/bc/v1/tags/{id}` | 标签详情 / 改名 / 删除 |
| GET | `/uc/v1/users/{id}` | 创建人姓名 |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=CONTENTS_TYPE_TAG_RULE` | 取已有规则（第一条） |
| POST/PUT | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | 保存规则 `{type,body:JSON 串,catalogs,bodyFormat:'TEXT',status:'PUBLISHED'}` |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | 标签小程序码 `{page,query}` → `data.url` |

## 三 · 数据对象与枚举

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| Catalog 标签组 | `id name type sellerId` |
| Tag 标签 | `id name type catalogs[{id,name}] category{code,name} creationMode syncWithCpWx createdTime createdBy` |
| TagRule 规则 | `id type=CONTENTS_TYPE_TAG_RULE body{isClues, clue_type, tagList[]}` |

**标签类型（15）**：`CUSTOMER_TAG` 客户 · `CHAT_TAG` 客户群 · `SHOP_TAG` 门店 · `TEAM_TAG` 团队 · `PRODUCT_TAG` 商品 · `TASK_TAG` 任务 · `PLAN_TAG` 计划 · `EQUIPMENT_TAG` 设备 · `CONTENT_TAG` 内容 · `ACTIVITY_TAG` 活动 · `STAFF_TAG` 员工 · `COUPON_TAG` 卡券 · `CROWD_TAG` 动态人群 · `STREAM_TAG` 上下游 · `POI_TAG` 铺位。另有 `IP_TAG` 门店号（原 `tag-list` 页签有、首页无）[[待确认: A33 · `IP_TAG` 是否进标签中心类型表。建议默认：加入，作为第 16 类]]。

**线索类型**：`CLUE_TYPE_QY_TAG` 企微标签（选择页查 `status:ON, source:third`）· `GROUPMEAL_CLUE` 团餐 · `CUSTOME_CLUE` 招商加盟。

## 四 · 标签组提交流程

{cols: 18% auto}

| 场景 | 步骤 |
|---|---|
| 新建 | 校验 → `POST catalogs` 得 id → `Promise.all` 逐个 `POST tags` → 全部成功 toast 返回；部分失败提示「部分标签未保存」并留页，已建组转为编辑态 |
| 编辑 | 组名变化 `PUT catalogs/{id}`；与原列表比对：移除的 `DELETE bc/tags/{id}`、改名的 `PUT bc/tags/{id}`、新增的 `POST sc/tags`，`Promise.all` 后统一提示 |
| 删除组 | 确认 → `Promise.all` 删组内标签 → `DELETE catalogs/{id}` → 返回 |

本节点不新增本地存储；分页游标放页面实例字段。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 仅 `ADMIN` |
| 企业微信 | 小程序码 `thirdAppId` 走企业微信第三方应用；保存相册需 `scope.writePhotosAlbum` 授权，拒绝时引导打开设置 |
| 标签创建方式 | 本模块建的标签不同步企业微信（`syncWithCpWx:false`）；企微客户标签只在规则选择页读取 |

## 六 · 原页面去向

{cols: 46% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/subpackage/tag/index` | 重构 | 同名 |
| `pages/subpackage/tag/tag-list/index` | 重构 | 同名，支持 `?type=` |
| `pages/subpackage/tag/tag-group-list/index` | 合并 | 并入 `tag-list?type=` |
| `pages/subpackage/tag/tag-group-edit/index` | 重构 | 同名 |
| `pages/subpackage/tag/tag-info/index` | 重构 | 同名 |
| `pages/subpackage/tag/tag-statis/index` | 暂不上线 | 接口确定后恢复（B1） |
| `pages/subpackage/tag/tag-rule/index` | 重构 | 同名 |
| `pages/subpackage/tag/tag-select-list/index` | 合并 | 归 [公共选择页与组件](../../../60-common/comp-architecture.md) 的标签选择页（第一入口是客户详情） |
| `tag-add`、`tag-rule-edit`、`tag-edit`、`tag-detail` | 不重构 | 入口已注释或全仓无跳转 |
