---
title: 互联 Tab 架构
subtitle: 原生路由 · 组件组成 · 接口 · 数据对象与枚举 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/space/index.tsx, src/subpages/union/union-add/index.tsx, src/subpages/connect/*/index.tsx, src/config/index.ts, src/config/let.ts, taro-base/config/api.ts, taro-base/services/sc/sellerSpace.ts, taro-base/services/sc/partners.ts, taro-base/services/sc/activity.ts, taro-base/services/mc/activity.ts, taro-base/services/cc/contents.ts, docs/design/_legacy/20-interconnect/ic-architecture.md, docs/design/_legacy/20-interconnect/ic-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— 互联 Tab 组件 `tab-connect` + 分包 `subpages/connect` 12 页；添加联盟复用上下游包的 `space-form`。
> **② 接口** —— 联盟 `spaces`、互联活动 `activities`（sc v2 写 / mc v1 读）、加入关系 `partners`、报备与学堂 `contents`、商品、小程序码。
> **③ 约束** —— 只在企业微信内；互联 Tab 仅管理员；活动功能按 owner / partner / customer / intender 显隐；报备只对白名单活动开放。

## 一 · 原生路由与组件

{cols: 40% 12% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `components/tab-connect`（Tab 壳内） | 主包 | `pages/space/index`（组件） |
| `subpages/stream/space-form/index?kind=union`（上下游节点实施） | 上下游分包 | `subpages/union/union-add/index` |
| `subpages/connect/connect-detail/index` | connect 分包 | 同名 |
| `subpages/connect/connect-edit/index` | connect 分包 | 同名 |
| `subpages/connect/connect-introduce/index` | connect 分包 | 同名 |
| `subpages/connect/connect-data-radar/index`（入口暂隐藏） | connect 分包 | 同名 |
| `subpages/connect/member-list/index` | connect 分包 | `connect-partners-list` + `connect-customer-list` |
| `subpages/connect/connect-apply-list/index` | connect 分包 | 同名 |
| `subpages/connect/connect-partners-school/index` | connect 分包 | 同名 |
| `subpages/connect/connect-market/index` | connect 分包 | 同名 |
| `subpages/connect/connect-report-list/index` | connect 分包 | 同名 |
| `subpages/connect/connect-report-edit/index` | connect 分包 | 同名 |
| `subpages/connect/connect-investment/index` | connect 分包 | 同名 |
| `subpages/connect/connect-plan/index` | connect 分包 | 同名 |

{cols: 30% auto}

| 子组件 / 模块 | 职责 |
|---|---|
| `alliance-card` | 联盟卡：封面、类型徽标、名称、招募要求、时间、创建人（企微 `contactPlugin`）、标签、企业数 |
| `behaviors/connect-identity` | 活动详情身份判定：owner / partner / customer / intender × joined / applying / nojoin，输出功能显隐 |
| `utils/scene.js` `parseScene()` | 小程序码 scene → `{id, role, sid, uid}`；失败抛「二维码已失效」 |
| `code-input` | 6 格企业服务码输入（透明 `input` 覆盖） |
| `steps` | 报备与招商计划的步骤条 |
| `role-editor` | 活动角色增删弹层 |
| `services/report.js` | 报备读写（sc 写、cc 读与改状态）与三步提交的断点续做 |
| `config/whitelist.js` | 报备用的活动 id 与企业 id、小程序 appId、微信小店 appId |
| 公共：`tabs` `list-item` `empty` `upload` `rich-text` 展示、图文编辑 `describe`、标签选择页、企微选人 | 见公共组件 |

Tab 组件由宿主页转发 `onPullDownRefresh` / `onReachBottom` 到 `refresh()` / `loadMore()`；`pageLifetimes.show` 时刷新当前子页。

## 二 · 接口

{cols: 7% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/spaces?type=&pageNum=&pageSize=20&creatorId=&memberId=` | 合作广场按类型、联盟子页按发起 / 参与 |
| POST | `/sc/v1/sellers/{sellerId}/spaces` | 添加联盟（`kind=union` 的 space-form） |
| GET | `/mc/v1/activities/{id}` | 活动详情、基本信息、招商计划读 |
| GET / POST / PUT | `/sc/v2/sellers/{sellerId}/activities[/{id}]`（`type=CONNECT_SPACE`） | 新建 / 编辑互联活动 |
| PUT | `/sc/v2/sellers/{sellerId}/me/activities/{id}` | 发起方改状态 |
| DELETE | `/mc/v1/activities/by/{id}` | 删除活动 |
| POST | `/mc/v1/activities/{id}/metadata`（`key=planV`） | 招商计划写回（按 code 合并后的整数组） |
| GET | `/sc/v1/sellers/{sellerId}/partners?activityId=&state=apply｜agreed&partnerRoles=&inviterSellerId=&sellerNameLike=` | 身份判定、伙伴 / 客户、申请、报备企业 |
| POST | `/sc/v1/sellers/{活动sellerId}/partners` | 申请加入 |
| POST | `/sc/v1/sellers/{sellerId}/partners/{id}/metadata`（`key=state｜reportStatus`） | 审核申请；报备结果回写 |
| GET | `/sc/v3/partners?activityId=&state=agreed&append=ACTIVITY&partnerSellerId=` | 报备时本企业的加入记录 |
| GET | `/cc/v1/contents?catalogId=&type=SHOUTING&status=PUBLISHED&titleLike=&sort=` | 伙伴学堂 |
| GET | `/cc/v1/contents?targetId=<白名单活动>&type=SUBSIDY_REPORT&sort=modifiedTime,desc` · `/cc/v1/contents/{id}` | 报备列表、报备详情 |
| POST / PUT | `/sc/v1/sellers/{sellerId}/contents[/{id}]`（`type=SUBSIDY_REPORT`） | 提交 / 修改报备 |
| PUT · POST | `/cc/v1/contents/{id}` · `/cc/v1/contents/{id}/metadata`（`key=status`） | 受理、给结果与驳回原因 |
| GET | `/sc/v1/products?type=VIRTUAL_PRODUCT&status=ON&sort=order,desc&shopId=&sellerId=&pageSize=500` | 互联商城 |
| GET | `/sc/v1/sellers/{sellerId}/shops` · `/sc/v1/sellers/{sellerId}/catalogs?type=CONNECT_SPACE｜CONTENT` | 新建活动的关联门店、分类、学堂目录 |
| GET | `/bc/v1/configs/{scene}` | 小程序码 scene 换参数 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 生成邀请小程序码（`page=subpages/connect/connect-detail/index`） |
| PUT | `/sc/v1/sellers/{sellerId}/metadata/initApp` | 首次进入新建后记录（与首页同一接口） |

## 三 · 数据对象与枚举

{cols: 16% 44% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| 联盟 space | `type name brief description tags members actors creatorId metadata.{isUnion:'yes', typeName, logo, staffItem, stage}` | `type`：`STARMAP_ALLIANCE` 星图 · `EXCHANFGE_ALLIANCE` 换量（原拼写）· `CITIES_ALLIANCE` 城市 · `TIKTOK_ALLIANCE` 抖音 · `PROCUREMENT_ALLIANCE` 采购 |
| 互联活动 activity | `name status sellerId createdTime media(COVER/INTRODUCTION/DETAIL) catalogs metadata.{partnerRole, customerRole, guideCatalogId, marketShopId, planV}` | `status`：REVIEW 审核中 · PUBLISHED 进行中 · CREATED 未公开 · FINISHED 已结束；发起方可选 公开 / 不公开 / 结束 |
| 加入关系 partner | `activityId seller inviterSeller inviter metadata.{role, state, contactName, contactPhone, reportStatus}` | `state`：apply · agreed · reject；身份：owner · partner · customer · intender；joinStage：joined · applying · nojoin |
| 报备 content | `type=SUBSIDY_REPORT body(6 位码) description metadata.{applySeller, reportSeller, status} modifiedTime` | `status`：none 未报备 · apply 提交申请 · processing 受理中 · done 报备成功 · fail 报备驳回 |
| 招商计划项 planV[] | `code planTitle yearStore yearCity quarterStore quarterCity monthStore monthCity isSwitch` | `isSwitch=true` 已完成 |

**身份判定**：活动 `sellerId === 当前企业` → owner；否则在 `partners?activityId=` 找本企业：角色属伙伴角色 → partner，属客户角色 → customer，且须 `state=agreed`，否则 intender；joinStage：agreed → joined，reject → nojoin，其余 → applying。

## 四 · 存储

本节点不新增本地存储。分页游标放组件 / 页面实例；跨页回传一律 `eventChannel`：`saved{type}`（添加联盟）、标签页沿用公共约定。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 企业微信 | 企业微信外不进入；活动详情在企业微信外提示后进商城 |
| 职位 | 互联 Tab 仅 `ADMIN`；活动功能按身份显隐（见原型 4.1） |
| 白名单 | 报备入口与数据只对一个固定活动开放，报备结果回写到一个固定企业；与小程序 appId、微信小店 appId 一并集中到 `config/whitelist.js`，不散落在页面里 |
| 联盟与上下游 | 共用 `spaces`，联盟以 `type` 与 `metadata.isUnion` 区分；上下游一侧排除联盟类型 |
| 隐私 | 申请人电话不在列表明文展示，用拨号按钮；演示数据不含联系人 |

## 六 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `pages/space/index`（组件） | 重构 | `components/tab-connect` |
| `subpages/union/union-add/index` | 合并 | `subpages/stream/space-form?kind=union`（上下游节点实施） |
| `connect-detail` · `connect-edit` · `connect-introduce` · `connect-apply-list` · `connect-partners-school` · `connect-market` · `connect-report-list` · `connect-report-edit` · `connect-investment` · `connect-plan` | 重构 | 同名路由 |
| `connect-data-radar` | 重构，入口暂隐藏 | 同名路由（B1） |
| `connect-partners-list` · `connect-customer-list` | 合并 | `subpages/connect/member-list?kind=` |
| `connect-list` | 不重构 | 唯一入口（成功页 `type=connect`）无人跳转 |
| `connect-clue` · `connect-development` · `connect-content` · `connect-growth-manage` · `connect-permission-manage` | 不重构 | 详情页入口已注释；后两者为开发中空页 |
| `connect-inviter` · `connect-channel` | 不重构 | 未注册或不存在 |
| 互联老版本分支（我的 / 推荐 / 发现、扫码、ConnectList）· 合作广场专题卡 `Content` | 不重构 | 只在老版本渲染 / 调用处已注释 |
| union-add 的编辑商家（`id`）与加企业（`parentId`）分支 | 不重构 | 新版无入口 |
