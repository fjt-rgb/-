---
title: 接龙 架构
subtitle: 原生路由与组件 · 接口 · 接龙对象与 14 类类型 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/activitys/*/index.tsx, src/constants/typeList.ts, taro-base/services/sc/activity.ts, taro-base/services/mc/activity.ts, docs/design/_legacy/80-commerce/com-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 接龙分包 4 页；分组走商品节点的通用页。
> **② 接口** —— 接龙列表 / 详情 / 修改 / 回收（`mc/v1/activities`，与 `sc/v2` 二选一见 D3）；分组 `catalogs`；动态 `footprints`。
> **③ 约束** —— `ADMIN` / `AREA_MANAGER`；只读状态，不新建、不改状态；`metadata.tagList` 与 `metadata.catalogs` 是 JSON 串。

## 一 · 原生路由与组件

{cols: 46% 14% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/activitys/index` | 接龙分包 | 同名 |
| `subpages/activitys/activitys-list-two/index` | 接龙分包 | `activitys-list-two` · `activitys-list` |
| `subpages/activitys/activitys-detail/index` | 接龙分包 | 同名 |
| `subpages/activitys/activitys-info/index` | 接龙分包 | 同名（改为接龙维度） |

`activitys-list` 旧路由重定向到合并后的列表，兼容铺位、网格详情的跳转。

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `relay-card` | 接龙卡片：封面、名称、类型、状态、标签、浏览 / 参与、参与人头像组 |
| `card-table` / `module-home` / `detail-head` / `trends`（公共） | 批量列表、首页壳、详情头部、动态 |
| `open-data` / 通讯录插件 | 创建人、参与人姓名展示（原 ContactPlugin） |

## 二 · 接口

{cols: 8% 50% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/mc/v1/activities?sellerId&type&pageNum&pageSize=20&nameLike&shopId&tagCode&catalogId&status` | 接龙列表、首页 total、组内接龙、挑选（D3） |
| GET | `/mc/v1/activities/{id}/info` | 详情（改分组 / 标签后也用它刷新） |
| PUT | `/mc/v1/activities/{id}` | 改分组（`catalogs` + `metadata.catalogs`）、改标签（`metadata.tagList`） |
| DELETE | `/mc/v1/activities/{id}` | 批量回收 |
| GET | `/sc/v2/sellers/{sellerId}/activities?...` | 备选数据源（原首页 total、类型版列表、分组页） |
| GET | `/sc/v1/sellers/{sellerId}/catalogs?type=ACTIVITYS_GROUP` | 分组格、单选回传 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?targetType=VINCI_SC_ACTIVITY｜task_v2&targetId` | 动态 |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | 详情二维码 |

不再调用：`POST /sc/v1/sellers/{sid}/{rpt}/statistics`（原接龙数据页拷贝自门店数据，且从未带 id）。

## 三 · 数据对象与枚举

{cols: 16% auto}

| 对象 | 关键字段 |
|---|---|
| Activity | `id name type status media[] catalogs[] tags[] actors[{nickName,avatar?,createdTime?}] owner{nickName} metadata{view_num,tagList(JSON),catalogs(JSON)} sellerId createdTime` |
| status | `PUBLISHED` 进行中 / 已发布 · 其它 未发布 |
| type（14 类） | `SELLER_LUCKY_DRAW` 抽奖接龙 · `NEWCOMER_GIFT` 领券接龙 · `PLATFORM_READ` 阅读接龙 · `PLATFORM_FORM` 填表接龙 · `PLATFORM_SECKILL` 秒杀接龙 · `SOCIAL_FORM` 交友接龙 · `PAID_FOR_COUPON` 购券接龙 · `BLIND_BOX_COUPON` 转盘接龙 · `WU_FU` 集五福 · `SHARED_GIFT` 邀请有礼 · `TASK_CHECKIN` 群打卡 · `GROUP_BUYING` 团购 · `PLATFORM_COUPON` 吃货节 · `QUESTION_REWARD` 答题奖励 |
| 标签 | `metadata.tagList` JSON 串，每项 `metadata.code=ACTIVITY_TAG`；读写统一 parse / stringify |

## 四 · 存储

不新增本地存储；原 `setBackInfo("OtherTypeList")` 传类型给公共类型管理页 → eventChannel。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | `ADMIN` `AREA_MANAGER`；页面内校验 |
| 不新建 | 接龙在 C 端小程序创建，本节点无创建入口 |
| 不改状态 | 只读状态，回收 = 删除 |
| 分页 | 20 / 页；参与人本地切片 20 / 页 |

## 六 · 原页面去向

{cols: 50% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/activitys/index` | 重构 | 接龙首页 |
| `subpages/activitys/activitys-list-two/index` | 重构 | 接龙列表 |
| `subpages/activitys/activitys-list/index` | 合并 | 接龙列表 |
| `subpages/activitys/activitys-detail/index` | 重构 | 接龙详情 |
| `subpages/activitys/activitys-info/index` | 重构 | 接龙数据（接龙维度） |
| `subpages/activitys/template-group-list/index` | 合并 | [商品节点通用分组页](../../3-offline/11-product/product-architecture.md) `kind=activity` |
| `subpages/activitys/activitys-select-list/index` | 合并 | 商品节点通用挑选页 `kind=activity` |
| `subpages/activitys/group-select-list/index` | 合并 | 商品节点通用单选回传 |
| `activitys-rule` · `activitys-rule-edit` · `activitys-template-edit` · `activitys-turnplate-edit` · `activitys-list-new` · `activitys-manage-list` | 不重构 | 新版不可达（A5） |
