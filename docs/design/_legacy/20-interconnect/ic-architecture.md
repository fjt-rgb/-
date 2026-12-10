---
title: 互联 · 联盟 · 上下游 架构
subtitle: 模块 20 · 前缀 ic · 页面/组件/接口/数据/权限合同 · 只写 newVersion
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/space/index.tsx, src/pages/space/Components/Alliance/index.tsx, src/subpages/union/union-add/index.tsx, src/subpages/connect/*/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/*/index.tsx, src/pages/tool/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/app.config.ts, src/constants/typeList.ts, src/config/let.ts, src/config/index.ts, config/index.js, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/sellerSpace.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/partners.ts, taro-base/services/sc/activity.ts, taro-base/services/mc/activity.ts, taro-base/services/cc/contents.ts, taro-base/components/InfoPage/index.tsx, taro-base/components/AtTab/index.tsx, taro-base/components/ContactPlugin/index.tsx, taro-base/utils/wx.ts]
---

> **一分钟读懂**
> **① 边界** —— 互联 tab 组件 `pages/space` + 分包 `subpages/union`（1 页）、`subpages/connect`（新版可达 13 页）、`subpages/stream`（新版可达 11 页）。
> **② 入口** —— TabBar「互联」（ADMIN）· 管理页 newList「组织和协同 › 上下游」（ADMIN）· 首页合作计划卡/首启弹窗 · 邀请与海报小程序码（`connect-detail`）。
> **③ 数据** —— 五个后端对象：`spaces`（/sc/v1 联盟+上下游）· `activities`（/sc/v2 写、/mc/v1 读，合作计划）· `partners`（/sc/v1、/sc/v3）· `sellers`（/sc/v1）· `catalogs`/`contents`（/sc/v1、/cc/v1）。
> **④ 约束** —— 全部要企微环境（`isQy()`）；硬编码企业 `wwa0eca081a49d28e9`、计划 `CONNECTID=6173cca2bdc100831077c057`、小程序 appid `wx457323d79650a0cb`。
> **⑤ 继承与重构** —— 请求层、InfoPage/Filter/Table/ImageUpload/contactPlugin、公共标签/类型/动态页来自 01；重构后 21 个原生页 + 1 个 Tab 组件（合并方案见台账一），页面回传统一 eventChannel。

## 一 · 定义与边界

{cols: 20% auto}

| 项 | 内容 |
|---|---|
| **在内** | `pages/space`（作为 page-tabBar 内嵌组件，非独立页）· `subpages/union/union-add` · `subpages/connect` 13 页 · `subpages/stream` 11 页 |
| **在外** | 首页卡片 ItemCardOne（10 模块）· 企业详情 `subpages/customer/seller-detail`（30/40）· 公共选择页 `/compon/*`、`/pages/subpackage/tag/*`（01）· 任务/计划页（50） |
| **排除** | 老版本互联分支、`pages/subpackage/updowngroup*`、无活入口的 connect 7 页 + stream 9 页（见台账四） |
| **重构后** | union-add + stream-add → `stream/space-form`；partners-list + customer-list → `connect/member-list`；stream-group-list + template-group-list-merchant → `stream/group-list`；group-select-list + template-select-list → `stream/picker`；共 21 个原生页 |
| **服务前缀** | `SC_BASE=/sc/v1` · `SC_BASE_V2=/sc/v2` · `SC_BASE_V3=/sc/v3` · `MC_BASE=/mc/v1` · `CC_BASE=/cc/v1` · `BC_BASE=/bc/v1` · `XC_BASE=/xc/v1`；URL 中 `{sellerId}` 由 request 拦截器替换，优先取 `data.sellerId`，否则当前企业 |

## 二 · 全景图

```mermaid
flowchart LR
  TB[page-tabBar] -->|互联 ADMIN| SP[pages/space 组件]
  SP -->|5 张联盟卡| UA[union-add]
  SP -->|企业介绍·查看详情| SD[customer/seller-detail 外]
  HOME[首页组件 10模块] -->|已签约| CD[connect-detail]
  HOME -->|首启弹窗| CE[connect-edit]
  HOME --> CS[connect-partners-school]
  HOME --> CM[connect-market]
  HOME -->|CONNECTID| CRL[connect-report-list]
  QR[邀请码/海报码] --> CD
  CD --> CI[connect-introduce]
  CD --> CIV[connect-investment] --> CP[connect-plan]
  CD --> CDR[connect-data-radar]
  CD --> CPL[connect-partners-list] --> SD
  CD --> CCL[connect-customer-list] --> SD
  CD --> CAL[connect-apply-list]
  CD --> CRL --> CRE[connect-report-edit]
  CD --> CS
  CD --> CM
  CD --> CE
  TOOL[管理 newList] -->|上下游 ADMIN| SI[stream/index]
  SI --> SL[stream-list] --> SDT[stream-detail]
  SI -->|创建| STL[compon select-type-list 外] --> SA[stream-add]
  SL --> SA
  SA --> GSL[group-select-list]
  SDT --> GSL
  SDT --> SA
  SDT --> SSD[stream-seller-detail]
  SDT --> PA[pos-add]
  SDT -->|SELLER| TSL[template-select-list]
  SDT --> SSL[stream-seller-list]
  SI --> SSL --> SD
  SI --> SGL[stream-group-list] --> SDT
  SGL -->|STREAM| TSL
  SI --> TGM[template-group-list-merchant] -->|SELLER| TSL
  TGM --> SD
  SDT -.海报码.-> CD
```

## 三 · 组成

### 3.1 页面表

{cols: 26% 12% 30% 16% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `pages/space`（组件） | 互联 | 三 tab：合作广场/联盟/企业主页 | 无 | AtTabs · AtTab · Alliance · Empty · AtList |
| `subpages/union/union-add/index` | 添加{typeName}（custom 头） | 新建联盟 | `type` `typeName`（`id` `parentId` 遗留） | AtTabs · ImageUpload · SubmitButton · contactPlugin |
| `subpages/connect/connect-detail/index` | 合作计划详情 | 身份判定、功能格、加入申请、邀请码、状态/删除 | `id` `scene` `role` `sid` `uid` | AtList · Picker · AtFloatLayout |
| `subpages/connect/connect-edit/index` | 新建/编辑合作计划 | 计划表单 | `id` `type`(忽略) `init` | AtInput · Picker · AtTag · Upload · describe 原生组件 |
| `subpages/connect/connect-introduce/index` | 合作计划 | 基本信息展示 | `id` | AtAvatar · Card · Describe/exhibition |
| `subpages/connect/connect-data-radar/index` | 数据雷达 | 静态统计 | `id`(未用) | ConnectStatis · ec-canvas |
| `subpages/connect/connect-partners-list/index` | 伙伴管理 | 已加入伙伴 | `id` `partnerRoles` `role` | Card · AtListItem |
| `subpages/connect/connect-customer-list/index` | 客户管理 | 已加入客户 | `id` `customerRoles` `role` | Card · AtListItem |
| `subpages/connect/connect-apply-list/index` | 申请列表 | 审核申请 | `id` | AtAvatar · AtButton |
| `subpages/connect/connect-partners-school/index` | 伙伴学院 | 内容列表 | `id`=guideCatalogId | Filter · AtListItem |
| `subpages/connect/connect-market/index` | 商品采购 | 分类商品 → 微信小店 | `sellerId` `shopId` | AtTabs(竖) · ProductList |
| `subpages/connect/connect-report-list/index` | 报备列表 | 报备记录 | `role` (`id` 未读) | 列表 · AtButton |
| `subpages/connect/connect-report-edit/index` | 活跃补贴报备 | 报备/受理/裁决 | `id` `role` | AtSteps · AtFloatLayout · Filter |
| `subpages/connect/connect-investment/index` | 招商计划 | 计划列表 | `id` | 列表 · AtButton |
| `subpages/connect/connect-plan/index` | 招商计划 | 三步编辑 | `id` `code` | AtSteps · AtSwitch(ListItem) |
| `subpages/stream/index` | 团队（custom，InfoPage） | 上下游/商家/管理三 tab 中枢 | 无 | InfoPage · AtTag · EchartsOptions · CustomEcharts · Trends · AtCalendar |
| `subpages/stream/stream-list/index` | 上下游列表 | 筛选、列表、批量 | `type` `name` `parentId` `from` | Filter · CustomGridChecked · Table · AtActionSheet |
| `subpages/stream/stream-detail/index` | 上下游详情（custom） | 详情 + 设置 | `id` | InfoPage · AtDrawer · AtActionSheet · CustomEcharts |
| `subpages/stream/stream-add/index` | 添加/编辑上下游（custom） | 表单 | `id` `parentId` `type` `from` | AtTabs · ImageUpload · BottomBtnGroup |
| `subpages/stream/group-select-list/index` | 分组列表 | 单选分组 | `checkItemId` `choose` | 列表 |
| `subpages/stream/stream-group-list/index` | 上下游分组 | 两级分组管理 | `type=STREAM` `pid` `level` `select` `selectedIds` `name` | AtModal · AtActionSheet · DocHeader |
| `subpages/stream/template-select-list/index` | 选择上下游/商户（custom） | 选择器 | `type=STREAM‖SELLER` | AtSearchBar · AtActionSheet |
| `subpages/stream/stream-seller-list/index` | 商家列表 | 企业全部商家 | 无（`parentId` 被忽略） | Filter · Table · AtAvatar · AtTag |
| `subpages/stream/stream-seller-detail/index` | 商家详情（custom） | 商家信息/阶段/关联对象 | `id` | InfoPage · Stage · ScrollView |
| `subpages/stream/pos-add/index` | 添加/编辑商家（custom） | 商家表单 | `id` `parentId` | AtTabs · ImageUpload · Picker · BottomBtnGroup |
| `subpages/stream/template-group-list-merchant/index` | 商家分组 | 两级分组（MERCHANT_GROUP） | `type` `pid` `level` `select` `selectedIds` `name` | 同 stream-group-list |

### 3.2 组件表

{cols: 24% 36% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| `Alliance` | `src/pages/space/Components/Alliance` | 联盟卡（封面/类型/名称/招募要求/时间/创建人/标签/企业数） |
| `Content` | `src/pages/space/Components/Content` | 合作广场专题卡，**调用处已注释**，不重构 |
| `AtTab` | `taro-base/components/AtTab` | AtTag 胶囊式切换（联盟 tab） |
| `InfoPage` | `taro-base/components/InfoPage` | 橙/青色头 + 功能按钮 + 底部 AtTabBar + 小程序码弹层（stream 中枢/详情/商家详情） |
| `ContactPlugin` / `contactPlugin` | `taro-base/components/ContactPlugin` · 企微插件 `/taro-base/contactPlugin/index` | 用 openid+corpid 显示企微成员名 |
| `Filter` · `Table` · `Empty` · `LookBtn` · `Trends` · `Stage` · `EchartsOptions` · `CustomEcharts` · `CustomGridChecked` · `DocHeader` · `ImageUpload` · `SubmitButton` · `Card` · `ConnectStatis` | taro-base/components | 列表筛选、卡片表、空态、动态、阶段条、图表、多选格、上传、提交 |
| `BottomBtnGroup` · `Upload` · `ProductList` · `Describe/exhibition` | `src/components/*` | 底部按钮组、上传、商品列表、图文展示 |
| `describe` 原生组件 | `/taro-base/describe/describe` | 图文介绍编辑（connect-edit） |
| `ec-canvas` | `/taro-base/echarts/ec-canvas` | echarts（stream 中枢/详情、data-radar） |

## 四 · 运转

### 4.1 建联盟

{cols: 6% auto}

| 步 | 动作 |
|---|---|
| 1 | 互联组件挂载：读 `manager-version`；新版 `setNavigationBarColor(#ffffff/#13c2c2)`，`topCurrent=0` 拉 `GET /sc/v1/sellers/{sellerId}/spaces?type=STARMAP_ALLIANCE&pageNum=1&pageSize=20`（另有一次 `GET /sc/v2/.../activities?type=CONNECT_SPACE`，结果新版不用） |
| 2 | 点联盟卡 → `union-add?type=&typeName=`；并行拉 `GET catalogs?type=MERCHANT_GROUP`（结果未用） |
| 3 | 填表、企微选人（`wx.qy.selectEnterpriseContact` multi）、选标签（eventChannel） |
| 4 | 校验四项 → 组装 metadata（stage/typeName/sellerId/isUnion/logo/staffItem/createdTime）→ `POST /sc/v1/sellers/{sellerId}/spaces` → toast → 1s 返回 |
| 5 | 返回互联：原组件无 didShow 刷新，需切类型 tab 或下拉刷新才看到新联盟；重构由 space-form 经 eventChannel 回传 `saved{type}`，互联切到该类型并刷新 |

### 4.2 合作计划身份判定（connect-detail）

{cols: 6% auto}

| 步 | 动作 |
|---|---|
| 1 | 非企微 → toast「请使用企业微信打开」并 redirect 商城 |
| 2 | 有 `scene` → `GET /bc/v1/configs/{scene}`，正则从 `data.key` 解析 id/role/sid/uid |
| 3 | `id` 缺省或 `PLAN_CASE` → 用 `@/config` 的 `planCase[0]` 演示数据，身份固定 intender/nojoin |
| 4 | `GET /mc/v1/activities/{id}`；`activity.sellerId === 当前企业` → owner/joined |
| 5 | 否则 `GET /sc/v1/sellers/{活动sellerId}/partners?activityId=&pageSize=999` 找自己：`metadata.role ∈ partnerRole` → partner；∈ customerRole → customer（需 `state=agreed`，否则 intender）；joinStage：agreed→joined · reject→nojoin · 其他→applying |
| 6 | 按身份渲染功能格（见原型 2.3）与底部按钮 |

### 4.3 上下游建立与挂商家

{cols: 6% auto}

| 步 | 动作 |
|---|---|
| 1 | stream 中枢"创建一个上下游" → `setBackInfo('BasicTypeForm',{gotoUrl:'/subpages/stream/stream-add/index?from=index', catalogList:STREAM_OPTIONS, data})` → `/compon/list/select-type-list/index?type=STREAM_TYPE_MANAGE` → 选类型后进 `stream-add?from=index&type=<类型>` |
| 2 | stream-add 校验 → `POST spaces`（members/expectNum/metadata.cover/catalogs/tags）→ `from=index` 时 `redirectTo stream-list?from=index` |
| 3 | stream-detail 下游管理「+」→ 新增商户 `pos-add?parentId=` → `POST /sc/v1/sellers/{sellerId}/spaces/{parentId}/add/company` |
| 4 | 或选择已有商户 `template-select-list?type=SELLER` → 回传 `finishShopSelectList`（原：详情页处理函数已注释，不落库；仅移除生效）。重构：`picker?kind=seller&mode=multi` 回传 `picked{added,removed}`，合并原 actors 后一次 `PUT spaces/{id}` |

## 五 · 数据与归属

### 5.1 接口表

{cols: 7% 30% 9% 24% 16% auto}

| 方法 | 路径 | 服务前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/spaces` | sc v1 | `type` `pageNum` `pageSize` `creatorId` `memberId` `nameLike` `sort` `parentId` `tagId(s)` `catalogId` `companyId` `trace` | `data[]`（`id name brief type tags actors members catalogs createdTime metadata.{logo,cover,type,staffItem,owner}` `seller.id`）· `total` | space · stream/index · stream-list · stream-detail · template-select-list · stream-group-list · stream-seller-detail |
| GET | `/sc/v1/sellers/{sellerId}/spaces/{id}` | sc v1 | — | 同上单条 + `parentId` `expectNum` | stream-detail · stream-add |
| POST | `/sc/v1/sellers/{sellerId}/spaces` | sc v1 | 联盟：见 4.1（重构补 `creatorId`）；上下游：`name type brief expectNum catalogs tags members metadata.cover parentId` | 未使用（重构也不依赖） | space-form（原 union-add · stream-add） |
| PUT | `/sc/v1/sellers/{sellerId}/spaces/{id}` | sc v1 | 全量对象 | — | stream-list · stream-detail · stream-add · stream-group-list |
| DELETE | `/sc/v1/sellers/{sellerId}/spaces/{id}` | sc v1 | — | — | stream-list · stream-detail · stream-add |
| POST | `/sc/v1/sellers/{sellerId}/spaces/{id}/add/company` | sc v1 | 商家表单 | — | pos-add（union-add 的 parentId 分支为遗留） |
| GET | `/sc/v1/sellers` | sc v1 | `belongSellerId` `wxMiniAppFbContactInstalled=true` `append=wx_cp_statistics` `facilitatorId`（企业 `wwa0eca081a49d28e9` 时删除）`type=DEFAULT` `catalogId` `nameLike` `sort` | `data[]`（`id name logo description type shopCount metadata.{corp_industry,corp_sub_industry} corpStatisticsVo.{yesterdayIncreaseCustomerCount,weekIncreaseCustomerCount,lxCustomerCount} facilitatorSellerCount defaultSellerCount`）· `total` | stream/index · stream-seller-list · template-select-list · template-group-list-merchant |
| GET/PUT | `/sc/v1/sellers/{id}` | sc v1 | PUT：`metadata.tags`(JSON 串) `metadata.owner` `metadata.stage` `catalogs` | `name logo metadata.{owner,stage,tags,members_id}` | stream-seller-detail · stream-seller-list · pos-add · template-group-list-merchant |
| POST | `/sc/v1/sellers` | sc v1 | 商家表单（`type=DEFAULT` `metadata.stage=INTERNDED_MERCHANTS` `metadata.isMe='yes'`） | — | pos-add |
| POST | `/sc/v1/sellers/{id}/common_seller_stat/statistics` | sc v1 | `startDate` `endDate` | `data`(JSON 串)：`[{stat_date, add_nums, seller_add_nums}]` | stream/index |
| GET | `/sc/v1/sellers/{sellerId}/footprints` | sc v1 | `type=LOG` `targetType=VINCI_SC_SPACE‖VINCI_SC_SELLER‖task_v2` `targetId` `sellerId` | `data[]` → Trends（字段以 01 Trends 组件为准） | stream/index · stream-detail |
| GET/POST/PUT/DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | sc v1 | `type=STREAM‖MERCHANT_GROUP‖STREAM_TYPE_MANAGE‖CONTENT‖CONNECT_SPACE` `sort` | `id name` | stream 多页 · union-add · connect-edit |
| GET | `/sc/v1/sellers/{sellerId}/contents` | sc v1 | `type=STREAM_TYPE_MANAGE` `catalogId` `status=PUBLISHED` | `id title body metadata.attributeList` | stream/index · stream-list · stream-group-list · template-select-list |
| POST/PUT | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | sc v1 | `type=SUBSIDY_REPORT body bodyFormat=TEXT target metadata.{applySeller,reportSeller,status}` | — | connect-report-edit |
| GET | `/sc/v1/sellers/{sellerId}/members/{id}` · `/members` · `/clues` · `/opportunity` | sc v1 | `companyId` `trace=true` 等 | `realName email gender birthday city address`；商机 `name stage money` | stream-seller-detail |
| GET | `/sc/v2/sellers/{sellerId}/activities` | sc v2 | `type=CONNECT_SPACE` | `data[]` | space（新版无用）· 首页 |
| POST/PUT | `/sc/v2/sellers/{sellerId}/activities[/{id}]` | sc v2 | `type=CONNECT_SPACE name media catalogs metadata.{guideCatalogId,marketShopId,partnerRole,customerRole}` | — | connect-edit |
| GET | `/sc/v2/sellers/{sellerId}/activities/{id}` | sc v2 | — | `media metadata catalogs` | connect-edit |
| PUT | `/sc/v2/sellers/{sellerId}/me/activities/{id}` | sc v2 | 原数据 + `status` | — | connect-detail |
| GET | `/mc/v1/activities/{id}` | mc v1 | — | `name sellerId status createdTime media metadata.{partnerRole,customerRole,guideCatalogId,marketShopId,planV}` | connect-detail · introduce · investment · plan |
| POST | `/mc/v1/activities/{id}/metadata` | mc v1 | `key=planV` `value`(JSON 数组) | — | connect-plan |
| DELETE | `/mc/v1/activities/by/{id}` | mc v1 | — | — | connect-detail |
| GET | `/sc/v1/sellers/{sellerId}/partners` | sc v1 | `activityId` `state=apply‖agreed` `partnerRoles` `inviterSellerId` `append=ACTIVITY` `sellerNameLike` | `id seller.{id,name,logo,metadata.logo,metadata.description} metadata.{role,state,contactName,contactPhone,reportStatus} inviterSeller inviter.nickName` | connect-detail · partners-list · customer-list · apply-list · report-edit |
| POST | `/sc/v1/sellers/{活动sellerId}/partners` | sc v1 | `activityId sellerId userid metadata.{role,contactName,contactPhone,state:'apply'} inviterSellerId inviterUserid` | — | connect-detail |
| POST | `/sc/v1/sellers/{sellerId}/partners/{id}/metadata` | sc v1 | `key=state‖reportStatus` `value` | — | apply-list · report-edit（reportStatus 写死 seller `wwa0eca081a49d28e9`） |
| GET | `/sc/v3/partners` | sc v3 | `activityId=CONNECTID state=agreed append=ACTIVITY partnerSellerId` | `data[].seller` | report-edit |
| GET | `/sc/v1/products` | sc v1 | `type=VIRTUAL_PRODUCT status=ON sort=order,desc shopId sellerId pageSize=500` | `data[]` `catalogs[0]` | connect-market |
| GET | `/cc/v1/contents` · `/cc/v1/contents/{id}` | cc v1 | `type=SHOUTING‖SUBSIDY_REPORT` `catalogId` `targetId=CONNECTID` `status` `sort` `titleLike` | `title preview`；报备 `body metadata.{reportSeller,applySeller,status} description modifiedTime` | partners-school · report-list · report-edit |
| PUT/POST | `/cc/v1/contents/{id}` · `/cc/v1/contents/{id}/metadata` | cc v1 | `key=status value` | — | report-edit |
| GET | `/bc/v1/configs/{scene}` | bc v1 | — | `data.key`（含 id/role/sid/uid 的串） | connect-detail |
| POST | `/xc/v1/miniapps/wx457323d79650a0cb/qr-codes/unlimit` | xc v1 | `page query` | `data.url` | connect-detail |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit`（`miniapps.qrCodesUnlimit`，thirdAppId=当前小程序 appId） | xc v1 | `page query thirdAppId` | `data.url` | InfoPage（stream-detail/seller-detail 头部二维码） |
| GET | `/sc/v1/sellers/{sellerId}/shops` | sc v1 | — | `id name` | connect-edit |

### 5.2 数据对象表

{cols: 16% 46% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| 联盟 space | `type name brief description logo tags members wxStaffs actors metadata.{stage,typeName,sellerId,isUnion,logo,staffItem,createdTime}` | `type`：`STARMAP_ALLIANCE` 星图 · `EXCHANFGE_ALLIANCE` 换量（原拼写）· `CITIES_ALLIANCE` 城市 · `TIKTOK_ALLIANCE` 抖音 · `PROCUREMENT_ALLIANCE` 采购；`metadata.stage=INTERNDED_MERCHANTS`；`isUnion='yes'` |
| 上下游 space | `type name brief expectNum catalogs tags members actors[].{companyId,name,participants} parentId metadata.{cover,logo,owner}` | `type`：`STREAM_JOIN` 加盟上下游（零售网络 RETAIL）· `STREAM_SUPPLY` 供应上下游（供应网络 SUPPLY）· 或自定义类型 content id |
| 合作计划 activity | `name status sellerId media(COVER/BANNER/INTRODUCTION/DETAIL) catalogs metadata.{partnerRole,customerRole(逗号串),guideCatalogId,marketShopId,planV}` | `status`：REVIEW 审核中 · PUBLISHED 进行中/已公开 · CREATED 未公开 · FINISHED 已结束 · CLOSED 已关闭 |
| 加入关系 partner | `activityId seller metadata.{role,state,contactName,contactPhone,reportStatus,personnel} inviterSeller inviter` | `state`：apply · agreed · reject；页面身份：owner · partner · customer · intender；joinStage：joined · applying · nojoin |
| 报备 content | `type=SUBSIDY_REPORT body(6位码) metadata.{applySeller,reportSeller(JSON串),status} description` | `status`：none 未报备 · apply 提交申请 · processing 受理中 · done 报备成功 · fail 报备驳回 |
| 招商计划项 planV[] | `code planTitle yearStore yearCity quarterStore quarterCity monthStore monthCity isSwitch` | `isSwitch` true=已完成 |
| 商家 seller | `type name logo description metadata.{owner,stage,tags,corp_industry}` | `type`：DEFAULT 普通商户 · SUPPLIER · FACILITATOR 服务商 · FRANCHISE · INDIVIDUAL · SPACE_SELLER；`stage`：INTERNDED_MERCHANTS 意向商户 · FORMAL_SIGNING 正式签约 · OPENED_STORE 已开店 |
| 分组 catalog | `id name type order icon` | `type`：STREAM · MERCHANT_GROUP · STREAM_TYPE_MANAGE · CONTENT · CONNECT_SPACE；本地默认项 `{id:'default', name:'默认分组'}` |

### 5.3 本地存储 / 全局状态

{cols: 26% 20% auto}

| 键/状态 | 位置 | 用途 |
|---|---|---|
| `manager-version` | Storage | 新/老版本；缺省 `oldVersion`；本模块只读 |
| `setBackInfo(key, data)` | taro-base/config/methods 内存变量 | 原：`BasicTypeForm`（类型选择→去向）· `OtherTypeList`（类型模板管理）。重构：改为 eventChannel 传参，不保留 |
| 模块级 `pageConfig` 对象 | space/各列表页 | 原：分页游标写在模块变量里；重构放组件/页面实例字段 |
| `seller.metadata.initApp` | 后端 | 首启弹窗是否已处理（connect-edit `init=true` 保存后写） |
| redux | — | 本模块未使用 |

## 六 · 继承与接缝

{cols: 26% auto}

| 依赖/接缝 | 说明 |
|---|---|
| 请求层 `taro-base/services/request` | `{sellerId}` 替换、鉴权头；见 00 模块请求层 |
| `getSellerId` · `getStaffInfo` · `getStaffPosition` · `getSellerInfo` | 当前企业/员工；`getStaffInfo().name‖nickName` 用作 creatorId/memberId |
| `selectEnterpriseContact` | 封装 `wx.qy.selectEnterpriseContact`，multi 返回 `{userList}`，single 再查 `staffs` |
| 入口（进） | TabBar 互联 · 管理 newList 上下游 · 首页 ItemCardOne/首启 · 小程序码 scene |
| 出口（出） | `/subpages/customer/seller-detail/index`（企业详情）· `/pages/index/guide/index`（服务指引）· `/compon/tag/tag-select-list/index` · `/compon/list/select-type-list/index` · `/compon/list/template-list/index` · `/compon/list/trends-list/index` · `/pages/subpackage/tag/tag-group-list/index` · `/subpages/team/team-invite-member/index`（商家工具"共享内容频道"）· 微信小店 `wxc17dfd8b26d3a833` |

## 七 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 角色 | 互联 tab `root:['ADMIN']`；管理页"组织和协同"`root:['ADMIN']`、`customRole:'upDown'`；connect 功能格按 owner/partner/customer/intender 显隐 |
| `isQy` | page-tabBar 非企微时只显示商城/我的；connect-detail 非企微直接跳商城 |
| 硬编码（重构集中到 `config/whitelist.js`；企业主页的去留见八·Q1） | 企业 `wwa0eca081a49d28e9`（企业主页查看详情 · 商家列表删 facilitatorId · 报备 reportStatus）；`CONNECTID=6173cca2bdc100831077c057`（报备入口与数据）；`CORPID=wwa0eca081a49d28e9`；appid `wx457323d79650a0cb`；微信小店 `wxc17dfd8b26d3a833`；默认封面 `https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg`（测试域名） |
| 版本开关 | 版本切换只对 `versionChangeSeller` 白名单企业的 ADMIN 显示（`src/config/let.ts`） |
| 平台 | `contactPlugin` 为企微插件，需在 `usingComponents` 注册；`wx.qy.*` 仅企微可用；互联组件在 custom 导航页里，`setNavigationBarColor` 只影响状态栏前景色 |

## 八 · 待确认与规划

{cols: 6% auto}

| # | 项 |
|---|---|
| Q1 | [[待确认: 企业主页写死数据与"查看详情"企业 `wwa0eca081a49d28e9`——改成当前企业还是保留。建议默认：改成当前企业]] |
| Q3 | [[待确认: 上下游详情二维码原把上下游 id 当合作计划 id 打开 connect-detail，扫码落地页应是什么。建议默认：先隐藏二维码]] |
| — | [[规划: 联调时向后端确认——`spaces` 是否支持 `notTypes` 与按 `creatorId/memberId` 过滤；上下游 actors 的加入时间字段；报备写 sc/读 cc 两套 contents 是否计划统一（重构先按现合同封装）]] |
