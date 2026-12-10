---
title: 企业管理 · 安全 · 标签 · 商务 · 团队 架构
subtitle: 页面/组件/接口/数据/权限合同 · 职位枚举与自定义职位配置是全局权限的来源（00 引用本页第七节）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/pages/page-tabBar/index.tsx, src/config/let.ts, src/constants/typeList.ts, src/app.tsx, src/app.config.ts, src/native/utils/common.js, src/native/utils/seller.js, src/subpages/management/index.tsx, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/pages/subpackage/safety-center/index.tsx, src/pages/subpackage/safety-center/role-list/index.tsx, src/pages/subpackage/safety-center/rule-list/index.tsx, src/pages/subpackage/safety-center/role-rule/index.tsx, src/pages/subpackage/safety-center/app-manage/index.tsx, src/pages/subpackage/safety-center/author-manage/index.tsx, src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-select-list/index.tsx, src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, src/pages/subpackage/roles/roles-type-list/index.tsx, src/subpages/team/team-staff-list/index.tsx, src/subpages/team/team-invite-member/index.tsx, src/subpages/team/team-list/index.tsx, src/subpages/team/shopTeam-detail/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/stream-detail/index.tsx, src/subpages/customer/user-detail/index.tsx, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/uc/login.ts, taro-base/services/uc/team.ts, taro-base/services/uc/users.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/positions.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/bc/tag.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/coupon.ts, taro-base/services/sc/coupons-platform.ts, taro-base/services/sc/license.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/departments.ts, taro-base/services/cc/device.ts, taro-base/utils/seller.ts, taro-base/utils/index.ts, taro-base/utils/wx.ts, taro-base/components/InfoPage/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/shopAll/components/seller-list/index.tsx, taro-base/pages/customer/shopAll/components/user-list/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— 30 张新版可达页：企业管理 7 · 安全中心 6 · 标签 8 · 商务中心 7 · 团队成员 2；分包 `subpages/management`、`pages/subpackage/{safety-center,tag,business-center}`、`subpages/team`。
> **② 数据从哪来** —— 全部走 taro-base services：标签 `sc/catalogs` + `sc/tags`（读、新建）+ `bc/tags`（改、删）；规则 `sc/contents`；商务 `sc/sellers`、`sc/coupons`（席位）、`sc/sellers/{id}/accounts`、`sc/licenses`；团队成员 `sc/shops`。
> **③ 权限从哪来** —— 员工档案 `staff.position`（`ADMIN`/`AREA_MANAGER`/`MANAGER`/`WAITER`）+ 自定义职位 `staffPosition.id → positions.metadata.appletInter` 生成的 `appletCustom`；入口用 `root` 数组判定。新版无职位写入界面。
> **④ 关键约束** —— 整个分组仅 `ADMIN`；商务中心按 `seller.type` 与平台企业 ID `wwa0eca081a49d28e9` 分视图；没有支付链路。
> **⑤ 重构口径** —— 旧代码即需求：从其它页面拷来的错位（安全中心数字取自任务接口、邀请成员会激活卡券、退款详情页未注册等）在重构中直接修正，原行为与重构后行为见原型页 3.1；只有产品口径进待确认。
>
> 总览见 [企业管理总览](ent-overview.md)，界面见 [企业管理原型](ent-prototype.md)，进度见 [企业管理台账](ent-implementation.md)。

## 一 · 定义与边界

**本模块 = 管理页"管理和安全"分组下四个中心的全部新版可达页 + 被 20 模块借用的两张团队页 + 全局职位模型的定义。**

{cols: 22% auto}

| 在内 | 说明 |
|---|---|
| `subpages/management/*` | 企业管理首页 + 6 张子页 |
| `pages/subpackage/safety-center/*` | 安全中心首页 + 5 张子页 |
| `pages/subpackage/tag/*` | 标签中心 + 列表/分组/编辑/详情/数据/规则/选择器 8 张 |
| `pages/subpackage/business-center/*` | 商务中心 + 席位/服务商/商户/退款/企业列表/店铺列表 7 张 |
| `subpages/team/team-staff-list`、`team-invite-member` | 新版仅这两张团队页可达（由 20 模块进入） |
| 职位/权限模型 | 职位枚举、读取、写入、自定义职位配置（第七节） |

{cols: 22% auto}

| 在外 | 归属 |
|---|---|
| 管理页本身、Tab 壳、登录 | 00 |
| `compon/tag/tag-select-list`（通用标签选择）、`compon/list/select-type-list` | 01 |
| `pages/subpackage/transaction/new-list` 订单列表 | 80 |
| `subpages/shop/*`（门店列表、详情、批量下载） | 60 |
| 老版本角色管理 `pages/subpackage/roles/*`、团队整套其余 19 页 | 排除（见台账第四节） |

## 二 · 全景图

```mermaid
flowchart LR
  T[管理页 newList · 管理和安全<br/>root ADMIN] --> M[management/index]
  T --> S[safety-center/index]
  T --> G[tag/index]
  T --> B[business-center/index]
  M --> M1[manage-rule] & M2[manage-role] & M3[addressbook] & M4[safty-list] & M5[usenode] & M6[manageapp]
  S --> S1[role-rule] --> S2[rule-list]
  S --> S3[role-list]
  S --> S4[app-manage] --> S5[author-manage]
  S -. 创建一个账户 .-> X1[compon/list/select-type-list<br/>TASK_TYPE_MANAGE · 01/50]
  G --> G1[tag-list] --> G2[tag-info] --> G3[tag-statis]
  G --> G4[tag-group-list] --> G5[tag-group-edit]
  G1 --> G5
  G --> G6[tag-rule] --> X2[compon/tag/tag-select-list · 01]
  B --> B1[serviceshop] & B2[shoplist] & B3[seat] & B4[refund-list]
  B --> B5[shopall-list] --> B6[shop-seatlist] --> X3[subpages/shop/shop-detail · 60]
  B --> X4[subpages/shop/shop-list · 60]
  B --> X5[transaction/new-list · 80]
  B4 -. 未注册 .-> X6[business-center/refund-detail]
  R1[stream/index · 20] --> TM1[team/team-invite-member]
  R2[stream-detail · 20] --> TM2[team/team-staff-list]
  C1[customer/user-detail · 30] --> G7[tag/tag-select-list]
```

## 三 · 组成

### 3.1 页面表

{cols: 24% 11% 25% 17% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `subpages/management/index` | 企业管理 | 六组菜单卡 + 版本卡 | 无（`infoPage` 默认值只控制箭头） | 自建 Card/CardItem |
| `subpages/management/manage-rule/index` | 设置管理架构 | 静态部门列表 + 三个无事件按钮 | `type` `pid` `level` `select` `name`（新版入口均不传） | DocHeader、AtModal、AtActionSheet |
| `subpages/management/manage-role/index` | 设置管理员 | 静态"配置超级管理员 0人" | 无 | AtFloatLayout+AtCalendar（不触发） |
| `subpages/management/addressbook/index` | 通信录 | 静态同步设置菜单 | 无 | 自建列表 |
| `subpages/management/safty-list/index` | 安全管理 | 7 组静态安全菜单 | 无 | Empty（未用） |
| `subpages/management/manageapp/index` | 安全管理 | 4 个飞冰应用，点击弹提示 | 无 | 自建列表 |
| `subpages/management/usenode/index` | 使用手册 | 3 项帮助菜单（空跳转） | 无 | 自建列表 |
| `pages/subpackage/safety-center/index` | （自定义导航） | InfoPage：安全数据 / 管理菜单 | 无 | InfoPage、EchartsOptions、CustomEcharts、AtFloatLayout、AtCalendar |
| `pages/subpackage/safety-center/role-rule/index` | 角色管理 | "定义角色规则"：店长、加盟商 | 无 | 自建列表 |
| `pages/subpackage/safety-center/rule-list/index` | 设置管理规则 | 角色成员管理静态页 | `role`（传入但未读） | 自建列表 |
| `pages/subpackage/safety-center/role-list/index` | 角色列表 | 系统角色 4 个 + 自定义角色 1 个（静态） | `type` `pid` `level` `select` `name` | AtModal、AtActionSheet |
| `pages/subpackage/safety-center/app-manage/index` | 应用管理 | "定义应用功能"：飞冰互联、飞冰引擎 | 无 | 自建列表 |
| `pages/subpackage/safety-center/author-manage/index` | 管理权限 | 4 组权限开关（本地 state） | 无 | Switch |
| `pages/subpackage/tag/index` | （自定义导航） | InfoPage：标签总数 + 15 种类型 / 管理菜单 | 无 | InfoPage |
| `pages/subpackage/tag/tag-list/index` | 标签列表 | 按类型 Tab 看标签组与标签 | 无 | Filter、ScrollView、Empty |
| `pages/subpackage/tag/tag-group-list/index` | 标签管理 | 某类型的标签组卡片 | `type` `infoPage` | Empty |
| `pages/subpackage/tag/tag-group-edit/index` | 新建/编辑标签组 | 组名 + 标签增删改 | `type` `catalogId?` | AtSwipeAction、Input |
| `pages/subpackage/tag/tag-info/index` | （自定义导航） | 标签详情 InfoPage | `id` | InfoPage、AtFloatLayout |
| `pages/subpackage/tag/tag-statis/index` | 标签数据 | 覆盖人数/覆盖率折线（无数据） | `id`（未用） | EchartsOptions、CustomEcharts |
| `pages/subpackage/tag/tag-rule/index` | 配置标签规则 | 线索类型 + 标签 → 保存规则 | `type`（未用） | AtSwitch、Picker、SubmitButton、StaffSelector |
| `pages/subpackage/tag/tag-select-list/index` | 选择标签 | 通过 eventChannel 收发已选标签 | `title` | 自建标签云 |
| `pages/subpackage/business-center/index` | （自定义导航） | InfoPage：商务概览 / 管理菜单 | 无 | InfoPage、AtCardX、EchartsOptions、CustomEcharts |
| `pages/subpackage/business-center/seat/index` | 席位管理 | 顶部 Tab：席位 / 服务商 / 普通商户 | 无 | AtTabs、Filter、Picker、CustomGrid、Table、taro-base serviceshoplist/shoplist |
| `pages/subpackage/business-center/serviceshop/index` | 服务商 | 服务商企业列表 | 无 | Filter、Picker、CustomGrid、Table |
| `pages/subpackage/business-center/shoplist/index` | 商户 | 普通商户列表 | 无 | 同上 |
| `pages/subpackage/business-center/refund-list/index` | 退款管理 | 退款申请列表 | 无 | Filter、Picker、Table |
| `pages/subpackage/business-center/shopall-list/index` | 企业列表 | 服务商 / 普通商户 / 全部门店 | 无 | AtTabs、taro-base SellerList/UserList |
| `pages/subpackage/business-center/shop-seatlist/index` | 店铺列表 | 某企业的门店及授权有效期 | `id`（企业 sellerId）`role` | Filter、Picker、Table |
| `subpages/team/team-staff-list/index` | 团队成员 | 列出"门店"成员，可勾选移除 | `shopId` `deleteStaff` | contactPlugin |
| `subpages/team/team-invite-member/index` | 邀请成员 | 选企业微信成员 → 提交（实为建门店） | `id?` `templateId?` `type?` | ContactPlugin |

### 3.2 组件表

{cols: 24% 26% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| InfoPage | `taro-base/components/InfoPage` | 自定义导航 + 彩色头 + 主功能按钮 + 底部 AtTabBar 切换 children[n]；带小程序码浮层 |
| Filter | `taro-base/components/filter` | 搜索框 + 排序；`searchFiledName` 指定写入 filterConfig 的键 |
| Table | `taro-base/components/Table` | 卡片列表 + 勾选模式 + 底部批量按钮（`footerCheckedList` / `FooterOptions`） |
| CustomGrid | `taro-base/components/CustomGrid` | 城市/战区格子筛选 |
| EchartsOptions / CustomEcharts | `taro-base/components/*` | 图表的 tags 选项条 + ec-canvas 折线 |
| AtCardX | `taro-base/components/AtCardX` | 非服务商企业的"互通账号 7 天过期数"卡 |
| SellerList / UserList | `taro-base/pages/customer/shopAll/components/*` | 企业列表 Tab 内容，点击跳 `shop-seatlist?id=&role=FACILITATOR` |
| serviceshoplist / shoplist | `taro-base/pages/customer/*` | 席位页"服务商""普通商户"Tab 内容 |
| contactPlugin / ContactPlugin | `taro-base/contactPlugin`（企微 open-data 插件） | 显示企业成员姓名 |
| 标签选择器 | `compon/tag/tag-select-list`（01） | tag-rule 选标签 |
| SubmitButton、StaffSelector、DocHeader、Empty | `taro-base/components/*` | 底部提交、选人浮层（tag-rule 中不会打开）、段头、空态 |
| taro-ui | AtTabs、AtTabBar、AtModal、AtActionSheet、AtSwipeAction、AtSwitch、AtFloatLayout、AtCalendar、AtCheckbox | 见原型页逐页对应 |

## 四 · 运转

{cols: 22% auto}

| 流程 | 步骤 |
|---|---|
| **进入分组的权限判定** | ① 管理页 `getStaffPosition()` → position ② `newList[0].root=['ADMIN']` 不含 position 则整组不渲染 ③ 子项 `fix` 白名单（本组无）④ `todo:true` 弹"功能开发中"（本组无） |
| **标签组新建** | ① `tag-group-edit?type=X` ② 校验组名非空、至少 1 个标签 ③ `POST catalogs {name,type}` 得 catalog ④ 对每个非空标签 `POST tags {name,type,catalogs:[{id,name}],category:{},creationMode:'AUTO_IMPORT',syncWithCpWx:false,metadata:{},sellerId}`（未 await）⑤ toast 成功，2 秒后返回 |
| **标签组编辑** | ① `GET catalogs/{id}` + `tags getAll {catalogId,type,sort:createdTime,asc}` ② 提交：组名变了则 `PUT catalogs/{id}` ③ 被移除的标签 `DELETE bc/tags/{id}` ④ 改名的 `PUT bc/tags/{id}` ⑤ 新增的 `POST sc/tags` |
| **标签组删除** | 确认弹窗 → 组内每个标签 `DELETE bc/tags/{id}`（不等待）→ `DELETE catalogs/{id}` → 返回 |
| **标签规则保存** | ① `GET contents?type=CONTENTS_TYPE_TAG_RULE` 取第一条，`body` JSON.parse ② 编辑 `clue_type` 与 `tagList` ③ 校验 tagList 非空 ④ `body` JSON.stringify → 有 id `PUT` 否则 `POST contents` ⑤ 成功/失败都 toast 后返回 |
| **商务中心加载** | 并发：`getSellerInfo()`（= 存储 `sellerInfo` 即 `seller.metadata`）→`JSON.parse(.initApp)[0].account.seller` 作视图依据；`seller.dueList` ×2；`license.codeListInfoBySeller`；`coupons.getList` ×2（总数/NORMAL 数）；`seller.getList` ×2（DEFAULT/FACILITATOR 总数）；`seller.getStatistics(vinci_seller_shop_count_stat)` 画图；另有多个结果不展示的请求 |
| **团队成员移除** | ① `GET shops/{shopId}` 取 `wxStaffs`+`wxEmployees` ② 勾选 ③ `PUT shops/{shopId} {id,name,wxStaffs,wxEmployees}` 过滤后数组 ④ toast 后返回 |
| **邀请成员提交** | ① `wx.qy.selectEnterpriseContact` 多选，首人→`wxStaffs`，其余→`wxEmployees` ② 无 `id` 时：`GET coupons(platform)?code=undefined` → `PUT coupons/{id}/activate/sellers/{sellerId}` 取 cert ③ `POST shops`（从门店新建页拷来）④ 返回 2 层。重构后不发 ②③，见原型 2.30 |

## 五 · 数据与归属

### 5.1 接口表

服务前缀：`SC=/sc/v1`、`BC=/bc/v1`、`UC=/uc/v1`、`CC=/cc/v1`、`XC=/xc/v1`。`{sellerId}` 由请求拦截器用 `data.sellerId` 或当前企业 ID 替换。`getAll` = 以 pageSize 100 翻页拉全。

{cols: 7% 30% 6% 20% 19% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sellers/{sellerId}/staffs` | SC | `wxUserids,status:ON,wxCpStatus:1` | `data[0].position` `staffPosition.id` | 全局 `getStaffPosition`；seat、shopall-list |
| PUT | `/sellers/{sellerId}/staffs/wx` | SC | `userid[] , position` | — | 老版本 roles-list（排除，见 7.2） |
| GET | `/sellers/{sellerId}/positions/{id}` | SC | — | `metadata.appletInter`（JSON 串，含 `conectCheckInter[]`） | 登录（00） |
| GET | `/sellers/{sellerId}/catalogs` | SC | `type` `nameLike?` `pageNum` `pageSize` | `id` `name` `sellerId` `type` | tag-list、tag-group-list、safty-list/manageapp（不展示）、role-list |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/catalogs[/{id}]` | SC | POST `{name,type}`；PUT `{id,name}` | 同上 | tag-group-edit；role-list（添加角色时误建 `CONTENT_CHANNEL_MANAGE` 分组） |
| GET | `/sellers/{sellerId}/tags` | SC | `type` `catalogId` `sort` `pageNum` `pageSize` `categoryCode?` `nameLike?` | `id` `name` `type` `catalogs[]` `category{code,name}` `createdTime` `metadata{grade,code,parentId}`；`total` | tag/index（总数）、tag-list、tag-group-list、tag-group-edit、tag-select-list、business-center（GROUP_TAG 计数，不展示） |
| POST | `/sellers/{sellerId}/tags` | SC | 见第四节"标签组新建" | — | tag-group-edit |
| GET/PUT/DELETE | `/tags/{id}` | BC | PUT 同 POST 体 + `id` | `id` `name` `type` `category.code` `catalogs[0].name` `createdTime` `createdBy` | tag-info（GET）、tag-group-edit（PUT/DELETE） |
| GET | `/users/{id}` | UC | — | `name`（未 await，实际不显示） | tag-info |
| GET/POST/PUT | `/sellers/{sellerId}/contents[/{id}]` | SC | `type:CONTENTS_TYPE_TAG_RULE`；体 `{type,body(JSON串),catalogs,bodyFormat:TEXT,status:PUBLISHED}` | `id` `body` | tag-rule |
| GET | `/sellers/{sellerId}/contents` | SC | `type:REFUND_REQUEST` `pageNum` `pageSize` `current:1` | `id` `title` `status` `creator.nickName` `modifiedTime`；`total` | refund-list |
| GET | `/sellers/{sellerId}/contents` | SC | `type:TASK_TYPE_MANAGE/SHOP_TYPE_MANAGE,status,pageSize:5` | 不展示 | safety-center、manage-role、addressbook、business-center、role-rule、app-manage、usenode |
| GET | `/sellers`（列表） | SC | `sellerId` `type:DEFAULT/FACILITATOR` `wxMiniAppFbContactInstalled:true` `append:wx_cp_statistics` `sort` `pageNum` `pageSize` `nameLike?` `wxTagIds?` `facilitatorId?` | `id` `name` `type` `statusName` `createdTime` `shopCount` `myFacilitator.name` `corpStatisticsVo{authTime,yesterdayIncreaseCustomerCount,weekIncreaseCustomerCount,lxCustomerCount}` `facilitatorSellerCount` `defaultSellerCount` `description`；`total` | business-center（计数）、serviceshop、shoplist、seat、shopall-list |
| GET | `/sellers/{SellerID}/current`（原生 `native/config/vinci.Url_Sellers`） | SC | — | 页面取 `initApp`（JSON 串）→`[0].account.seller{id,name,type,shopCount,modifiedTime,metadata{location,verified_end_time}}` | business-center（经 `native/utils/seller.getSellerInfo`：优先读存储 `sellerInfo`=登录时写入的 `seller.metadata`，缺省才请求本接口） |
| GET | `/sellers/{sellerId}/accounts` | SC | `type:WX_CP,metadataKey:accountType,metadataValue:2,qwExpireGte,qwExpireLte,sort,pageNum,pageSize,id` | `total` | business-center（"互通账号7天过期数"）、usenode/role-rule/app-manage（不展示） |
| POST | `/sellers/{id}/{api}/statistics` | SC | `api=vinci_seller_shop_count_stat {dateType:7}`；`vinci_shop_rpt_fb_customer_stat {ext.query.page}` | `data`（JSON 串）：`[{month,shopcount,totalshopcount}]`；`{list,total}` | business-center（前者画图，后者不展示） |
| GET | `/sellers/{sellerId}/licenses/batch/get/active/info/by/sellerId` | SC | `{}` | 页面只存不展示（结构见第八节 #2） | business-center |
| GET | `/sellers/{sellerId}/coupons` | SC | `sellerId` `moldId:'-'` `sort:createdTime,desc` `pageNum` `pageSize` `status?:NORMAL` `consumedTimeGte/Lt:''` | `id` `code` `statusName` `metadata.shopName` `seller.name` `createdTime` `endTime`；`total` | business-center（授权/空闲席位）、seat、serviceshop/shoplist/refund-list（不展示） |
| GET | `/coupons` | SC | `code` | `data[0].id` | team-invite-member |
| PUT | `/coupons/{couponId}/activate/sellers/{sellerId}` | SC | — | `data.id`（cert） | team-invite-member（新建时） |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/shops[/{id}]` | SC | 列表 `sellerId,pageNum,pageSize,nameLike,type,wxTagIds,provinceCode,cityCode,areaCode,status`；PUT `{id,name,wxStaffs,wxEmployees}` | `id` `name` `type` `tags[]` `cert{beginTime,endTime}` `seller{id,name}` `wxStaffs[]` `wxEmployees[]` `location`；`total` | shop-seatlist、team-staff-list、team-invite-member；business-center 等计数；Table "回收"走 DELETE |
| GET | `/sellers/{sellerId}/shops/count` | SC | `type:0城市/1战区/2自定义` `provinceCode` `cityCode` `wxTagId` `sellerId` | `[{id,name,metadata.count}]` | serviceshop、shoplist、seat、shop-seatlist（区域格子） |
| GET | `/sellers/{sellerId}/staffs` | SC | `pageSize:1,status:ON` | `total` | business-center 等（不展示） |
| GET | `/sellers/{sellerId}/departments/page` | SC | `pageSize:100,sataus:ON,metadataKey:wx_dept_parentid,metadataValue:1` | 只打印 | manage-rule |
| GET | `/sellers/{sellerId}/footprints` | SC | `type:LOG,targetType:task_v2/plan` | 不展示 | safety-center、manage-role、addressbook |
| GET | `/device` | CC | `sellerId:id,pageNum,pageSize,...filter` | 不展示 | shop-seatlist |
| GET | 任务/计划列表（`taro-base/services/mc/task_v2`、`mc/plan`） | MC | `sellerId,pageSize:1,createdTimeGte?,status?` | `total` | safety-center（显示为"账号"数字）、manage-role/addressbook（不展示） |
| POST | 小程序码 `miniapps.qrCodesUnlimit` | XC | `page,query,thirdAppId` | `data.url` | tag-info（InfoPage 内） |

### 5.2 数据对象表

{cols: 16% 44% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| **Staff 员工** | `id` `nickName`（企微 userid）`position` `positionName` `staffPosition.id` `status` `wxCpStatus` | `position`：见 7.1 |
| **Position 自定义职位** | `id` `metadata.appletInter`（JSON 串 `{conectCheckInter:[url或customRole]}`）、`metadata.appletStarMap`（星图 App 用） | — |
| **Catalog 标签组** | `id` `name` `type` `sellerId` `metadata.parentId` | `type` 同标签类型 |
| **Tag 标签** | `id` `name` `type` `catalogs[{id,name}]` `category{code,name}` `creationMode` `syncWithCpWx` `createdTime` `createdBy` `metadata{grade,code,parentId}` | `type`：CUSTOMER_TAG 客户 · CHAT_TAG 客户群 · SHOP_TAG 门店 · IP_TAG 门店号 · TEAM_TAG 团队 · PRODUCT_TAG 商品 · TASK_TAG 任务 · PLAN_TAG 计划 · EQUIPMENT_TAG 设备 · CONTENT_TAG 内容 · ACTIVITY_TAG 活动 · STAFF_TAG 员工 · COUPON_TAG 卡券 · CROWD_TAG 动态人群 · STREAM_TAG 上下游 · POI_TAG 点位；`creationMode` 本模块固定 `AUTO_IMPORT` |
| **TagRule 标签规则**（contents） | `id` `type=CONTENTS_TYPE_TAG_RULE` `body{isClues,clue_type,tagList[]}` `status=PUBLISHED` | `clue_type`：CLUE_TYPE_QY_TAG 企微标签（查 `status:ON,source:third`）· GROUPMEAL_CLUE 团餐 · CUSTOME_CLUE 招商加盟 |
| **Seller 企业** | `id` `name` `type` `statusName` `shopCount` `createdTime` `modifiedTime` `metadata{location,verified_end_time,initApp}` `myFacilitator` `corpStatisticsVo` | `type`：DEFAULT 普通商户 · SUPPLIER 供应商 · FACILITATOR 服务商 · INDIVIDUAL 个人商户 |
| **Seat 席位**（coupons） | `id` `code` `statusName` `metadata.shopName` `seller.name` `createdTime`（激活）`endTime`（到期）`status` | `status=NORMAL` 视为空闲；页面静态筛选"正常 OPEN / 未使用 CLOSED"不参与请求；**无金额字段** |
| **RefundRequest 退款申请**（contents） | `id` `title` `status` `creator.nickName` `modifiedTime` | `PUBLISHED` 同意退款 · `TRASHED` 拒绝退款 · 其它 审核中；**无金额字段** |
| **Shop 门店（店铺）** | `id` `name` `type` `tags[]` `cert{beginTime,endTime}` `seller{id,name}` `wxStaffs[]` `wxEmployees[]` `location{province,city,area,address}` | `type`：RESTAURANT 餐饮 · VILLAGE 社区 · SERVICE_STATION 水站 · TAKEOUT 外卖 · MALL 商城 · KNOWLEDGE 知识 · APPLICATION 应用 · POSITION 招聘；有效期：`cert.endTime` 晚于现在或为空 → 正常，否则 已到期 |
| **Team 团队**（uc，仅排除页使用） | `id` `name` `type` `tags[]` `owner.nickName` `seller.id` `createdTime` | `type`：SHOP 门店团队 · ADMIN 督导团队 |

### 5.3 本地存储 / 全局状态表

{cols: 22% 30% auto}

| 键 | 写入方 | 本模块用途 |
|---|---|---|
| `manager-version` | 管理页版本切换（00） | 决定是否渲染 newList（本模块入口） |
| `account` | 企微登录（00） | `seller.id` 作 sellerId；`user.wx.openId` 查员工档案 |
| `appletCustom` | 登录时由自定义职位生成；`app.tsx` 启动清除 | Tab 与老版本 moduleList 的白名单裁剪（新版 newList **不**使用） |
| `sellerInfo` | `taro-base/services/uc/login.wxLogin` 写入 `seller.metadata` | 商务中心读它的 `initApp` 字段；存储缺失时回落接口返回的是 seller 本体而非 metadata，`JSON.parse(undefined)` 会抛错 |
| 模块内 `pageConfig` | 各列表页模块级变量 | 分页游标；跨页面实例共享，重构时改为页面 data |

## 六 · 继承与接缝

{cols: 26% auto}

| 依赖 / 接缝 | 说明 |
|---|---|
| `taro-base/utils/seller` | `getSellerId` `getStaffPosition` `getStaffInfo` `getSellerInfo`；商务中心另用 `@/native/utils/common.getSellerInfo`（原生版，结构不同：需 `initApp` 解析） |
| `taro-base/utils/wx` | `selectEnterpriseContact`（`wx.qy.selectEnterpriseContact` 封装）、`getEventChannel` |
| `taro-base/config/methods.setBackInfo` | 安全中心"创建一个账户"前写入 `BasicTypeForm` 供 01 类型选择页读取 |
| **入口（进）** | 00 管理页 newList ×4；20 `stream/index`→邀请成员、`stream-detail`→团队成员；30 `customer/user-detail`（taro-base 页）→`tag/tag-select-list` |
| **出口（出）** | 01 `compon/tag/tag-select-list`、`compon/list/select-type-list`；00 `pages/subpackage/secondMenu`（仅排除页使用）；60 `subpages/shop/shop-list`、`shop-detail`、`shop-batch/shop-batch-download`；80 `transaction/new-list`；30 `groupchat/groupchat-list`（仅排除页） |
| eventChannel 合同 | `tag-select-list`：收 `openTagSelectList {searchParams:{categoryCode?,source?},selectedTagList}`，回 `finishTagSelectList(selectedTagList)`；`compon/tag/tag-select-list` 同名合同 |

## 七 · 硬约束

### 7.1 职位枚举（全局权限的来源）

{cols: 18% 14% auto}

| 值 | 中文 | 出现与含义 |
|---|---|---|
| `ADMIN` | 管理员 | 唯一能看到"互联"Tab 与管理页 newList 全部分组；商务中心/席位/企业列表的服务商 Tab 需要它 |
| `AREA_MANAGER` | 督导 | `rolesList` 第三项；newList 仅"线上客户网络"分组对其开放 |
| `MANAGER` | 店长（00 称"经理"） | `rolesList` 第二项；newList 仅"线上客户网络" |
| `WAITER` | 服务员 | 删除管理员/店长时回写的默认值（`positionName:'服务员'`） |

{cols: 26% auto}

| 规则 | 写法 |
|---|---|
| **读取** | `getStaffPosition()` = `staffs.getList({wxUserids: account.user.wx.openId ‖ account.openId, status:'ON', wxCpStatus:1}).data[0].position`；不缓存，每页各调一次 |
| **入口判定** | 列表项 `root?: string[]`，缺省=全员；`root.includes(position)` 才渲染；子项同理；另有 `fix?: sellerId[]` 企业白名单（本组未用） |
| **自定义职位** | 登录时若员工有 `staffPosition.id` → `GET positions/{id}` → 本 App（appid `wx457323d79650a0cb`）取 `metadata.appletInter.conectCheckInter` → 存 `appletCustom={custom: 有值, conectCheck}`；无则存**字符串** `'{custom: false, conectCheck: []}'` |
| **自定义职位的作用面** | `getCustomList(list)`：保留 `customRole ‖ url` 命中 `conectCheck` 的项并删除其 `root`；用于 Tab 壳与**老版本** moduleList；新版 newList 不调用（`customRole:'upDown'` 字段在新版不起作用） |
| **职位写入** | 只在老版本 `roles-list`：新增 `PUT staffs/wx {userid[],position}`；删除 `PUT staffs/{id} {...,position:'WAITER',positionName:'服务员'}`。新版"设置管理员/角色列表"均为静态，**新版没有写职位的入口** |
| **安全中心的角色/规则/应用授权** | 静态展示：系统角色 管理员/加盟商/店长/店员；角色规则 店长/加盟商；应用 飞冰互联/飞冰引擎；权限开关只改本地 state。不构成权限数据 |

### 7.2 其它约束

{cols: 26% auto}

| 约束 | 说明 |
|---|---|
| **分组可见性** | "管理和安全"整组 `root:['ADMIN']`；非 ADMIN 管理页看不到本模块任何入口 |
| **企业类型分视图** | 商务中心 `sellerInfo.type==='FACILITATOR'` → 服务商视图；否则企业版视图。席位页、企业列表：`seller.type=='DEFAULT'` 或非 ADMIN 时删除前两个 Tab |
| **平台企业** | sellerId `wwa0eca081a49d28e9`：商务中心"商务统计数据"标题可点进企业列表；SellerList 去掉 `facilitatorId` 过滤看全网 |
| **版本白名单** | `versionChangeSeller`（10 个 sellerId）中的 ADMIN 才能切到 newVersion（00） |
| **isQy** | 全部页面只在企业微信内可用：成员名靠 `contactPlugin`（企微 open-data），选人靠 `wx.qy.selectEnterpriseContact` |
| **支付** | 新版本模块内无 `wx.requestPayment`、无下单接口、无金额字段；"续费""账户余额"为占位 |

## 八 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| 1 | [[待确认: `seller.metadata.initApp` 的 JSON 结构（`[0].account.seller`）与写入方；商务中心视图依据它；重构后可否改为直接读 `sellers/{id}` 的 `type`/`metadata.verified_end_time`]] |
| 2 | [[待确认: `licenses/batch/get/active/info/by/sellerId` 返回结构（接口费数量）以及是否需要展示]] |
| 3 | [[待确认: 席位（coupons `moldId:'-'`）的业务口径：是否有价格、购买入口]] |
| 4 | [[待确认: 退款申请是否有金额字段、是否要详情与审批]] |
| 5 | [[待确认: 新版设置职位的方式；重构是否在"设置管理员"中提供 roles-list 的职位写入能力]] |
| 6 | [[待确认: 上下游"邀请/移除成员"写入的对象与接口（原代码误用 shops 与卡券激活）]] |
| 7 | [[规划: 安全中心角色/规则/应用授权若要真正生效，需后端提供权限规则接口；在此之前保持静态展示]] |
