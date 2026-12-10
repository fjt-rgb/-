---
title: 铺位 · 门店 · 架构
subtitle: 页面 · 组件 · 接口 · 数据对象 · 归类体系（标签/架构/分组/网格）· 门店与员工/铺位/门店号/设备的关联 · 只写新版本
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/shop/index.tsx, src/subpages/shop/shop-list/index.tsx, src/subpages/shop/shop-detail/index.tsx, src/subpages/shop/shop-edit/index.tsx, src/subpages/shop/shop-staff-list/index.tsx, src/subpages/shop/shop-money-list/index.tsx, src/subpages/shop/defined-tag-list/index.tsx, src/subpages/shop/defined-shopTag-list/index.tsx, src/subpages/shop/group-select-list/index.tsx, src/subpages/shop/shop-select-list/index.tsx, src/subpages/shop/shop-city-list/index.tsx, src/subpages/shop/shop-grid-list/index.tsx, src/subpages/shop/shop-grid-select-list/index.tsx, src/subpages/shop/shop-group-configuration/index.tsx, src/subpages/shop/shop-group-setup/index.tsx, src/subpages/shop/shop-select-configuration/index.tsx, src/subpages/shop/shop-tag-Info/index.tsx, src/subpages/shop/shop-info/index.tsx, src/subpages/shop/shop-checked/index.tsx, src/subpages/shop/group-tag-list/index.tsx, src/subpages/shop/tag-detail/index.tsx, src/subpages/poi/**, src/constants/typeList.ts, src/config/let.ts, taro-base/config/api.ts, taro-base/config/shop.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/poi.ts, taro-base/services/sc/pob.ts, taro-base/services/sc/certs.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/bc/tag.ts, taro-base/services/sc/configs.ts, taro-base/services/bc/configs.ts, taro-base/services/sc/activity.ts, taro-base/services/sc/coupon.ts, taro-base/services/sc/coupons-platform.ts, taro-base/services/sc/contents.ts, taro-base/services/cc/contents.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/footprints.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/place.ts, taro-base/services/xc/miniapps.ts, taro-base/utils/wx.ts, taro-base/utils/index.ts, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— 管 `subpages/shop`（门店）与 `subpages/poi`（铺位：点位/商业体/授权）两个分包；门店号 place、设备、客户、任务等只作为带 `shopId` 的出口。
> **② 关键合同** —— 门店 = `/sc/v1/sellers/{sellerId}/shops` 的 REST 资源（列表/详情/新建/全量 PUT/删除 + `count`、`count/by/location`）；点位 `/pois`、商业体 `/pobs` 只有基础 CRUD；归类走三套接口：`/sc/v1/sellers/{sellerId}/tags`（查）、`/bc/v1/tags`（增删改、查 CUSTOM_TAG）、`/sc/v1/sellers/{sellerId}/catalogs`（网格与点位/商业体分组）。
> **③ 数据模型要点** —— 门店的归类混存：`tags[]` 里同时放 SHOP_TAG（`metadata.code`）、管理架构节点（`metadata.grade`）、GROUP_TAG；分组在 `customTags[]`；网格在 `metadata.shopGridId`；成员 `wxEmployees[]`、管理员 `wxStaffs[]`（成员子集）；三方平台 `metadata.thirdBinding`（JSON 字符串）。
> **④ 权限** —— 只有 `newList` 分组级 `root: ['ADMIN']`，页面内部无角色判断；选人、显示姓名依赖企微环境。
> **⑤ 重构要点** —— 旧代码即需求：门店 PUT 一律经 `shopClassify.merge` 合并，改一类归类不丢其余几类；选择页合并为一个 `picker`、架构/分组/网格/点位分组合并为一个 `classify`；页面回传统一 eventChannel；原缺陷（`getWithSellerId` 不存在、写错对象、删错资源等）直接修，见七·重构做法。
>
> 总览见 [铺位·门店 总览](shop-overview.md)，界面见 [铺位·门店 原型](shop-prototype.md)，进度见 [铺位·门店 台账](shop-implementation.md)。

## 一 · 定义与边界

{cols: 20% auto}

| 项 | 内容 |
|---|---|
| **本模块管** | 门店档案与归类、门店成员、门店裂变群配置、三方平台绑定、门店/网格统计首页；点位、商业体档案与分组；授权壳 |
| **本模块不管** | 门店号（place，70）、设备（70）、客户与客户群（30）、任务/计划（50）、商品、订单、卡券、素材、活动——只传 `shopId` 跳出 |
| **共用对象** | 门店标签组由标签中心 `tag-group-list?type=SHOP_TAG` 管；门店类型模板由公共页 `compon/list/template-list?type=SHOP_TYPE_MANAGE` 管（数据在 contents） |
| **分包** | `subpages/shop`（门店，31 页注册）、`subpages/poi`（铺位，11 页注册）、`pages/subpackage/place`（门店号列表/编辑，新版不可达） |
| **路由大小写** | 原：`app.config.ts` 注册 `shop-tag-info/index`、`group-tag-info/index`，磁盘目录是 `shop-tag-Info`、`group-tag-Info`；`shop-grid-detail` 有目录未注册 → 重构：路由与目录统一小写，未注册目录不迁移 |

## 二 · 全景图

```mermaid
flowchart TD
  T[管理页 newList · 线下零售网络 ADMIN] --> P0[poi/index 铺位]
  T --> S0[shop/index 门店]
  P0 --> PL[poi-list] --> PD[poi-detail] --> PE[poi-edit] --> RL[radio-list 选门店]
  P0 -->|创建点位| STL[compon select-type-list] --> PE
  P0 --> BL[pob-list] --> BD[pob-detail] --> BF[pob-from]
  P0 -->|创建商业体| STL --> BF
  P0 -->|创建授权| TPL[template/template-list CERT_TEMPLATE] --> CF[cert-from]
  P0 -->|授权卡| GTL[group-tag-list] --> TD[tag-detail]
  P0 --> TGL[template-group-list POI/POB] --> TSL[template-select-list]
  PD --> SI[shop-info]
  S0 -->|创建门店| STL --> SE[shop-edit]
  S0 --> SL[shop-list] --> SD[shop-detail]
  SL --> SE
  SD --> SE
  SD --> SSL[shop-staff-list]
  SE --> SSL
  SD --> SML[shop-money-list]
  SE --> SML
  SD --> GSL[group-select-list]
  SE --> GSL
  SD --> DTL[defined-tag-list 架构]
  SE --> DTL
  SE --> DSTL[defined-shopTag-list]
  S0 -->|管理·分组/架构| DTL --> SSEL[shop-select-list]
  S0 -->|管理·城市| SCL[shop-city-list] --> SL
  S0 -->|网格| SGL[shop-grid-list] --> SGSL[shop-grid-select-list]
  S0 -->|管理·裂变群| SGC[shop-group-configuration] --> SGS[shop-group-setup]
  SD -->|门店裂变群配置| GCL[groupchat-list 30] --> SSC[shop-select-configuration] --> SGS
  TAGL[标签中心 tag-list] --> STI[shop-tag-info] --> SI
  IPAL[ip-all-list 70] --> SCK[shop-checked]
```

## 三 · 组成

### 3.1 页面表

{cols: 26% 12% 24% 18% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `subpages/shop/index` | 门店 | 门店/网格统计首页 + 管理菜单 | — | InfoPage、EchartsOptions、CustomEcharts、Trends、AtCalendar |
| `subpages/shop/shop-list/index` | 门店列表 | 城市/战区/分组宫格下钻 + 列表 + 批量 | `id` `level` `type`(0城市/1战区/2自定义) `sellerId` `redirectUrl` `shopId` `cityCode` `from` | CustomGrid、Filter、Picker、Table、AtActionSheet、ContactPlugin |
| `subpages/shop/shop-detail/index` | 门店详情 | 四 Tab 详情与设置 | `id` `fixSellerId` `tabCurrent` `scene` | InfoPage、AtTag、TabBase(corp-tab)、Trends、AtActionSheet |
| `subpages/shop/shop-edit/index` | 创建门店/编辑门店 | 门店表单（两页签） | `id` `type` `from`(index/list) `fixSellerId` `pid` `templateId` | AtTabs、Input、AtTextarea、Picker、ImageUpload、BottomBtnGroup |
| `subpages/shop/shop-staff-list/index` | 门店成员 | 成员增删、设管理员 | `shopId` `fixSellerId` `deleteStaff` / `staffList` `employeesList`（编辑页 JSON） | AtSwitch、AtActionSheet、ContactPlugin |
| `subpages/shop/shop-money-list/index` | 第三方平台绑定 | 绑/解绑三方门店 Code | `id` `name` `level`；eventChannel `openTripartitePlatformList` | AtModal、AtTabsPane |
| `subpages/shop/defined-tag-list/index` | 门店管理架构管理 / 门店分组管理 | 架构树或分组的浏览/管理/选择 | `pid` `name` `level` `select` `selectedIds` `type`(空=架构, CUSTOM_TAG=分组) `icon` | DocHeader、AtModal、AtActionSheet、contactPlugin |
| `subpages/shop/defined-shopTag-list/index` | 门店分组管理 | 编辑页"门店分组管理"多选（SELLER_DEFINED 顶级） | `select` `selectedIds` `pid` `level` | 同上 |
| `subpages/shop/group-select-list/index` | 分组列表 | 单选一个分组回传 | `choose` `checkItemId` `checkItemType` `code` `pid` `type` | 列表 + 勾 |
| `subpages/shop/shop-select-list/index` | 选择门店 | 多选/单选门店回传 | `mode` `isBack`；eventChannel `openShopSelectList` | AtSearchBar、AtActionSheet |
| `subpages/shop/shop-city-list/index` | 城市架构 | 按城市拼音索引 | — | AtIndexes |
| `subpages/shop/shop-grid-list/index` | 门店网格列表 | 网格列表/网格内门店 | `type=SHOPGRID` `pid` `level` `name` `select` `selectedIds` | DocHeader、AtModal、AtActionSheet |
| `subpages/shop/shop-grid-select-list/index` | 选择门店 | 给网格加门店 | `type=SHOPGRID` `mode` | AtSearchBar |
| `subpages/shop/shop-group-configuration/index` | 裂变群链接列表 | 裂变群链接列表与批量回收 | `level` | Filter、Table、AtActionSheet |
| `subpages/shop/shop-group-setup/index` | 创建/编辑门店裂变群链接 | 裂变群表单 | `id`；eventChannel `copyShopPoster` | Input、SubmitButton |
| `subpages/shop/shop-select-configuration/index` | 选择裂变群链接 | 供客户群页选链接 | `isBack` | AtSearchBar、AtActionSheet |
| `subpages/shop/shop-tag-info/index` | 门店标签管理 | 单个标签下的门店、改名、增删门店 | `id`（标签） | AtModal、AtActionSheet |
| `subpages/shop/shop-info/index` | 门店详情（数据版） | 只读数据视图 | `id` `fixSellerId` `shopName` | InfoPage、AtTabs、CustomEcharts |
| `subpages/shop/shop-checked/index` | 门店组 | 勾选门店回传（多选/单选） | `type`(checked/radio) | Filter、AtCheckbox、Empty |
| `subpages/shop/group-tag-list/index` | 网格列表 | 按标签分类列网格类标签 | — | AtTabs/Filter |
| `subpages/shop/tag-detail/index` | 网格详情 | 网格标签详情与设置 | `id` `index` | InfoPage、AtModal、AtDrawer |
| `subpages/poi/index` | 点位 | 点位/商业体/授权统计首页 + 管理菜单 | — | InfoPage、AtTag、Echarts |
| `subpages/poi/poi-list/index` | 点位列表 | 分组宫格 + 列表 + 批量 | `poiType` `noFilter` `shopId` | CustomGridChecked、Filter、Picker、Table |
| `subpages/poi/poi-detail/index` | 点位详情 | 点位 · 数据 · 设置 | `id` | InfoPage、AtTabs、TabCorpStatis、TabCorpInfo、SellerList |
| `subpages/poi/poi-edit/index` | 新增点位 | 点位表单（两页签） | `id` `type` `templateId` `title` | AtTabs、Picker、ImageUpload、SubmitButton |
| `subpages/poi/radio-list/index` | 单选列表 | 单选门店（也支持 seller/opportunity/member） | `type` `id` | CheckBox、SubmitButton |
| `subpages/poi/pob-list/index` | 商业体列表 | 同点位列表 | 同上 | 同上 |
| `subpages/poi/pob-detail/index` | 商业体详情 | 商业体 · 设置 | `id` | InfoPage |
| `subpages/poi/pob-from/index` | 新增商业体 | 商业体表单 | `id` `type` `templateId` `title` | 同 poi-edit |
| `subpages/poi/cert-from/index` | 新增授权 | pob-from 的副本（实写商业体） | 同上 | 同上 |
| `subpages/poi/template-group-list/index` | 点位分组 / 商业体分组 | 分组（catalog）管理 + 挂对象 | `type`(POI/POB) `pid` `level` `name` | DocHeader、AtModal |
| `subpages/poi/template-select-list/index` | 选择点位 / 选择商业体 | 多选/单选回传 | `type` `mode` | AtCheckbox / AtRadio |

### 3.2 组件表

{cols: 26% 30% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| `InfoPage` | taro-base/components | 自定义导航 + 头卡 + 主功能按钮 + 底部 `AtTabBar` + "码"浮层（`/xc/v1/miniapps/{appId}/qr-codes/unlimit`） |
| `EchartsOptions` / `CustomEcharts` | taro-base/components + `ec-canvas` | 标签式切换 + 折线图 |
| `Trends` | taro-base/components | footprints 动态流 |
| `Table` | taro-base/components | 列表卡 + 底部操作栏 + "批量操作"勾选模式 |
| `Filter` | taro-base/components | 搜索框 + 排序 |
| `CustomGrid` / `CustomGridChecked` | taro-base/components | 宫格（城市/战区/分组下钻、点位分组筛选） |
| `ContactPlugin` / `contactPlugin` | taro-base/components + `/taro-base/contactPlugin/index` | 企微成员姓名（open-data） |
| `ImageUpload` | taro-base/components | 图片上传（宫格） |
| `SubmitButton` / `BottomBtnGroup` | taro-base / `@/components` | 底部提交按钮 |
| `DocHeader` / `Empty` | taro-base/components | 小节标题 / 空态 |
| `TabBase` | taro-base/pages/data/components/corp-tab | 门店详情"数据·基础" |
| `TabCorpStatis` / `TabCorpInfo` / `SellerList` | taro-base/pages/customer/... | 点位详情"数据"页（实际不渲染，见原型） |
| `select-type-list` | `compon/list` → taro-base/compon | 选类型后 `navigateTo(gotoUrl&type=类型id)`，并 `setBackInfo('typeDetail')` |
| `template-list` | `compon/list`（本仓复制版） | 门店/点位/商业体"类型管理" |
| `trends-list` | `compon/list` | 动态全部 |
| `tag-select-list` | `compon/tag` | 选标签（eventChannel `openTagSelectList` → `finishTagSelectList`） |
| `taro-ui` | 第三方 | AtTabs、AtTabBar、AtActionSheet、AtModal、AtFloatLayout、AtCalendar、AtTag、AtSwitch、AtIndexes、AtSearchBar、AtCheckbox、AtRadio、AtTextarea、AtDrawer |

## 四 · 运转

### 4.1 建店

{cols: 8% 30% auto}

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | 首页/列表「创建门店」 | `setBackInfo('BasicTypeForm', {gotoUrl:'/subpages/shop/shop-edit/index?from=index|list', data:shopTypeListDefault…})` → `compon/list/select-type-list?type=SHOP_TYPE_MANAGE` |
| 2 | 选类型 | 公共页 `navigateTo(gotoUrl + '&type=' + 类型)`，类型是内置 `RESTAURANT`/`MALL`/`KNOWLEDGE`/`INSPECT_WXXD`… 或自定义类型 content id |
| 3 | 进表单 | `contents.getAll(SHOP_TYPE_MANAGE, PUBLISHED)`（cc）合并内置类型；新建时把该类型模板 `body.control_list`、`metadata.inspectionTemplate` 拷进表单（不渲染） |
| 4 | 激活码 | `GET /sc/v1/sellers/{sellerId}/coupons?moldId=-&status=NORMAL&pageSize=5` 作 Picker 选项 |
| 5 | 选点 | `wx.chooseLocation` → 腾讯 `geocoder/v1?location=lat,lng` → 回填 `location`（省 2 位、市 4 位、区 6 位 adcode；直辖市的市名写"市辖区"） |
| 6 | 校验 | 名称、电话、头图、地址、经度、纬度必填；新建时激活码必填 |
| 7 | 核销 | 新建：`GET /sc/v1/coupons?code=` 取券 id → `PUT /sc/v1/coupons/{id}/activate/sellers/{sellerId}` → `metadata.certId = cert.id` |
| 8 | 组装 | `media=[COVER(1)] + BANNER(≤3)`；`address/province/city/area/gps="lng,lat"` 平铺；`tags = shopTagList + definedTagList(仅末级)`；`statusName` |
| 9 | 提交 | 新建 `POST /shops`，`from=index` 时 `redirectTo shop-list`，否则返回；编辑 `PUT /shops/{id}` 后返回 |

### 4.2 改归类（详情页"设置"）

{cols: 22% auto}

| 操作 | 写回 |
|---|---|
| 门店标签 | `PUT /shops/{id}` `{id,name,tags:[末级架构节点, …GROUP_TAG, …新 SHOP_TAG(metadata.code=SHOP_TAG)]}`——注意只保留管理架构**最后一级** |
| 门店架构 | `PUT` `{id,name,tags:[…非 grade 标签, …所选架构节点]}` |
| 门店分组 | `PUT` `{…整个门店, customTags:[所选分组]}`（`formDataChangeTwo`） |
| 成员 | `PUT` `{id,name,wxEmployees:所选成员, wxStaffs:[]}`——**增删成员会清空管理员** |
| 设管理员 | 成员页开关：`PUT` `{id,name,wxStaffs:新集合, wxEmployees}` |
| 裂变群 | 客户群页回传 → `PUT` `{id,name,wxGroupChats}` |
| 三方平台 | `PUT` `{id,name,metadata:{…metadata, thirdBinding: JSON 字符串}}` |
| 上下架 | `PUT` `{id,name,status: PUBLISHED ↔ TRASHED}` |

### 4.3 架构树 / 分组 / 网格

{cols: 22% auto}

| 动作 | 接口 |
|---|---|
| 列一级架构 | `GET /sc/v1/sellers/{sellerId}/tags?categoryCode=SELLER_DEFINED&onlyTop=true`（getAll 分页拉全） |
| 列子架构 | 同上 `parentId=pid` |
| 列分组 | 同上去掉 categoryCode，`type=CUSTOM_TAG` |
| 新建节点 | `POST /bc/v1/tags` `{category:{code:SELLER_DEFINED,name:企业自定义}, creationMode:AUTO_IMPORT, metadata:{grade:level, parentId?}, syncWithCpWx:false, topLevel:level==1, sellerId, name}`；分组则 `type:CUSTOM_TAG, category:{code:DEFAULT,name:默认}` |
| 改名 / 负责人 | `PUT /bc/v1/tags/{id}` `{…tag, syncWithCpWx:false, name}` / `{…, staffs:[{id,nicknName}], topLevel:true}` |
| 删除 | `DELETE /bc/v1/tags/{id}` |
| 节点下门店 | 架构 `GET /shops?wxTagIds=pid`；分组 `GET /shops?customTagIds=pid` |
| 挂/摘门店 | 逐店 `PUT /shops/{id}`：架构写 `tags=[GROUP_TAG…, SHOP_TAG…, 本节点]`（**丢掉原架构节点**）；分组写 `customTags=[GROUP_TAG…, SHOP_TAG…, 本节点]`；移除时整列置空 |
| 网格列表 | `GET /sc/v1/sellers/{sellerId}/catalogs?type=SHOPGRID` |
| 网格增改删 | `POST /catalogs {name,order:'',icon:'',type:SHOPGRID}` / `PUT /catalogs/{id}` / `DELETE /catalogs/{id}` |
| 网格门店 | `GET /shops?metadataKey=shopGridId&metadataValue=pid`；挂/摘 `PUT /shops/{id}` `{…门店, metadata:{…, shopGridId: pid 或 ''}}` |

### 4.4 裂变群

{cols: 8% 30% auto}

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | 列表 | `GET /sc/v1/sellers/{sellerId}/configs?type=GROUP_CHAT_JOIN_WAY`，并 `shop.getList` / `activity.getList(GROUP_CHAT)` 补门店名与群名 |
| 2 | 新建 | 选已有群 → `subpages/customer/clientele-select-list?isBack=true` 回传群 id → `GET /sc/v2/sellers/{sellerId}/activities/{id}` 取 `shop.id` 作 `shopId`（无则提示"群聊未关联门店"） |
| 3 | 提交 | `POST /sc/v1/sellers/{sellerId}/configs/chat/add/join/way` `{autoCreateRoom:1, chatIdList, remark, roomBaseId, roomBaseName, scene:2, shopId}`；编辑 `POST /configs/chat/{id}/update/join/way`（多 `configId`） |
| 4 | 编辑回填 | 列表项 `value`（JSON）里 `join_way.{chat_id_list, room_base_id, room_base_name, remark}`，`key` 作 configId |

## 五 · 数据与归属

### 5.1 接口表

服务前缀：`SC`=`/sc/v1`，`SC2`=`/sc/v2`，`BC`=`/bc/v1`，`CC`=`/cc/v1`，`XC`=`/xc/v1`；`{sellerId}` 由请求拦截器替换（优先取请求数据里的 `sellerId`，否则当前企业）。

{cols: 6% 30% 8% 20% 18% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sellers/{sellerId}/shops` | SC | `pageNum` `pageSize` `nameLike` `type` `status` `wxTagIds` `customTagIds` `provinceCode` `cityCode` `areaCode` `id` `createdTimeGte/Lte` `metadataKey` `metadataValue` | `data[]` 门店、`total` | 首页、列表、架构/网格/标签页、选择页 |
| GET | `/sellers/{sellerId}/shops/{id}` | SC | `id`，`sellerId`(=fixSellerId 跨企业) | 门店对象 | 详情、shop-info |
| POST | `/sellers/{sellerId}/shops` | SC | 门店对象 | — | shop-edit |
| PUT | `/sellers/{sellerId}/shops/{id}` | SC | 门店对象（整体或局部字段） | — | 详情、编辑、列表、成员、归类页 |
| DELETE | `/sellers/{sellerId}/shops/{id}` | SC | `id` | — | 列表、详情 |
| GET | `/sellers/{sellerId}/shops/count` | SC | `type`(0 城市/1 战区/2 自定义) `provinceCode` `cityCode` `wxTagId` `sellerId` | `data[]{id,name,metadata.count}` | shop-list |
| GET | `/sellers/{sellerId}/shops/count/by/location` | SC | — | `data[]{pinyin, city{code,name}, count}` | shop-city-list |
| — | `shop.getWithSellerId` | — | — | 原：基础库未定义 → 重构：改用上一行 `GET /shops/{id}` 带 `sellerId` | shop-edit(编辑)、shop-staff-list |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/pois[/{id}]` | SC | 点位对象；列表 `nameLike` `type` `catalogId` `tagCode` `id` `createdTimeGte/Lte` | `data[]` `total` | 铺位首页、点位页 |
| — | `poi.shopsCount` | — | — | 原：服务未定义（对应界面已注释）→ 重构：删除调用 | poi-list |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/pobs[/{id}]` | SC | 商业体对象 | `data[]` `total` | 商业体页、cert-from |
| GET | `/sellers/{sellerId}/tags[/{id}]` | SC | `categoryCode`(SELLER_DEFINED/GROUP_TAG/SHOP_TAG) `type`(CUSTOM_TAG) `onlyTop` `parentId` `status` `name` `pageNum/Size` | `data[]{id,name,type,category,metadata{grade,parentId,code},staffs,sellerId}` `total` | 首页统计、架构/分组/网格/标签页 |
| GET/POST/PUT/DELETE | `/tags[/{id}]` | BC | 见 4.3 | tag 对象 | 架构/分组/标签/网格标签页、详情 |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/catalogs[/{id}]` | SC | `type`(SHOPGRID/POI/POB) `name` `order` `icon` | `data[]{id,name}` `total` | 网格、点位/商业体分组、表单 |
| GET | `/sellers/{sellerId}/contents` | SC | `type=SHOP_TYPE_MANAGE` `status` | `data[]{id,title,body,metadata}` | 首页、列表、选择页（类型名） |
| GET | `/contents[/{id}]` | CC | `type=SHOP_TYPE_MANAGE` `status`；`id`=templateId | `body.control_list` `metadata.inspectionTemplate` `metadata.formData` | shop-edit、poi-edit、pob-from |
| GET | `/sellers/{sellerId}/coupons` | SC | `moldId=-` `status=NORMAL` `sort` `pageNum` `pageSize=5` | `data[]{code}` | shop-edit 激活码 |
| GET | `/coupons` | SC | `code` | `data[]{id}` | shop-edit |
| PUT | `/coupons/{couponId}/activate/sellers/{sellerId}` | SC | — | `data.id`(cert) | shop-edit |
| GET | `/sellers/{sellerId}/staffs` | SC | `status=ON` `pageSize=1` | `total` | 门店首页 |
| POST | `/sellers/{id}/{api}/statistics` | SC | 见 5.4 | `data`（JSON 字符串） | 首页、详情、shop-info、点位详情 |
| POST | `/sellers/{fixSellerId}/ads_shop_qw_group_cust_day/statistics` | SC | `statDate` `shopId` | `group_id` `group_name` `lx_group_user_nums_yd/wk/mt` `lost_group_user_nums_yd/wk/mt` | shop-detail 群数据 |
| GET | `/sellers/{sellerId}/footprints` | SC | `type=LOG` `targetType`(sellerShop/VINCI_SC_SHOP/VINCI_SC_POI/sellerMember/task_v2) `targetId` | 动态 | 首页、详情 |
| GET | `/configs/{scene}` | BC | `id`=scene | `value`("id=…&fixSellerId=…") | shop-detail 扫码进入 |
| GET/DELETE | `/sellers/{sellerId}/configs[/{id}]` | SC | `type=GROUP_CHAT_JOIN_WAY` | `data[]{id,key,value,metadata{qrCode,errCode,shopId,configRes}}` | 裂变群列表/选择 |
| POST | `/sellers/{sellerId}/configs/chat/add/join/way` | SC | 见 4.4 | — | shop-group-setup |
| POST | `/sellers/{sellerId}/configs/chat/{id}/update/join/way` | SC | 见 4.4 | — | shop-group-setup |
| GET | `/sellers/{sellerId}/activities[/{id}]` | SC2 | `type=GROUP_CHAT` `status=PUBLISHED` | `data[]{id,name,shop}` | 裂变群三页 |
| POST | `/sellers/{sellerId}/places/{shopId}/batch/update/contact` | SC | `shopId` `batchUpdateType:0` `shopIds` `customerService` `owners` | — | poi-detail「全渠道客服修改」 |
| POST | `/miniapps/{appId}/qr-codes/unlimit` | XC | `page` `query` `thirdAppId` | `data.url` | InfoPage「码」 |
| GET | `https://apis.map.qq.com/ws/geocoder/v1/` | 腾讯位置服务 | `location=lat,lng` `key=TOOBZ-TQMRG-356QR-QCZ3U-X3VGE-UOFCM` | `result.formatted_addresses.standard_address` `result.address` `result.ad_info{adcode,province,city,district}` `result.location{lat,lng}` | shop-edit、poi-edit、pob-from |

### 5.2 数据对象表

{cols: 14% 46% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| **门店 shop** | `id` `name` `description` `type` `status` `statusName` `seller{id,eid}` `contactName` `phone` `location{address,province{code,name},city{…},area{…},longitude,latitude}` `address` `province` `city` `area` `gps` `media[]{layout,type,order,url}` `couponCode` `tags[]` `customTags[]` `wxEmployees[]{id,name}` `wxStaffs[]` `wxGroupChats[]` `metadata{certId,thirdShopCode,groupLink,thirdBinding,shopGridId,custom,logo}` `createdTime` `sign` `cert{endTime}` | `status`：STASH 预存 / UNAUDITED 待审核 / PUBLISHED 正常(已上架) / CLOSED 已关闭 / DELETED 已删除 / TRASHED 下架 / TERMINATION 终止合作；`media.layout`：COVER 头图 / BANNER 环境照 |
| **门店类型** | 内置 `shopTypeListDefault`：零售{RESTAURANT 实体店铺, MALL 商城店铺, KNOWLEDGE 知识店铺}、电商{INSPECT_WXXD 微信小店, INSPECT_JD, INSPECT_TB, INSPECT_TM, INSPECT_PDD, INSPECT_DY}、O2O门店{大众点评/抖音/美团/饿了么}；列表额外"微信小店 WECHAT_STORE"；自定义类型 = contents `SHOP_TYPE_MANAGE` 的 `id` | 详情页类型名查 `taro-base/config/shop.ts` 的 `SHOP_TYPE`（只有 RESTAURANT/TAKEOUT/MALL/KNOWLEDGE/APPLICATION/POSITION），电商与自定义类型显示为空 |
| **自定义字段模板** | contents 项：`title` `body`(JSON：`logo`、`control_list[]{type,title,placeholder}`) `metadata{inspectionTemplate, attributeList, formData}` | `control_list.type`：text/image/radio/checkbox（`LET.form_setting_options`）；建店时拷入门店表单但**不渲染、不校验** |
| **门店标签** | `tags[]` 中 `metadata.code == 'SHOP_TAG'` 的项：`{eid|id, code, icon, name, metadata:{code:'SHOP_TAG'}}` | 多选；标签组由标签中心维护 |
| **管理架构节点（战区）** | bc tag：`category.code=SELLER_DEFINED` `metadata.grade`(1–3) `metadata.parentId` `topLevel` `staffs[]{id,nicknName}` `syncWithCpWx=false`；在门店 `tags[]` 中以 `metadata.grade` 识别 | 三级止（第 3 级不显示"添加子架构"）；门店列表"战区"筛选即此树 |
| **门店分组** | bc tag：`type=CUSTOM_TAG` `category.code=DEFAULT`；门店 `customTags[0]`（单选） | 一级；列表"自定义"筛选（count type=2） |
| **门店网格** | sc catalog：`type=SHOPGRID` `name`；门店 `metadata.shopGridId` = catalog id | 一级、单归属 |
| **网格标签（历史）** | sc tag：`categoryCode=GROUP_TAG`；门店 `tags[]` 中 `metadata.code=='GROUP_TAG'` | 首页"门店网格数据·网格总数/活跃网格数"仍统计它；所有改标签操作都原样保留 |
| **三方平台绑定** | `metadata.thirdBinding` = JSON 字符串 `[{code,name,background,avatar,icon,thirdCode}]` | `code` 1 大众点评 / 2 抖音 / 3 快手 / 4 美团外卖 / 5 饿了么 / 6 小红书 / 7 高德（`config/let.ts ShopTempleteOptions`） |
| **裂变群配置** | sc config：`type=GROUP_CHAT_JOIN_WAY` `key`(configId) `value`(JSON `join_way{chat_id_list,room_base_id,room_base_name,remark}`) `metadata{qrCode,errCode,shopId,configRes}` | `errCode` 有值显示"关闭"，否则"正常" |
| **点位 poi** | `name` `type` `location` `address/province/city/area/gps` `floor` `usableArea` `rent` `leaseTerm` `commonssionRate`(扣点) `adminFee` `increment`(递增) `dinelnPE`(堂食业绩预估) `takeawayPE`(外卖业绩预估) `reportIssued`(是否建议直营 bool) `siteImg[]` `assessmentReport` `catalogs[]` `channel` `stage` `shop`(门店 JSON 字符串) `shopId` `tags[]`(POI_TAG + 架构) `wxGroupChats` `developer{id,name}` | `type`：POI_MAIN/POI_MINIPROGRAM/POI_POS/POI_ECOMMERCE/POI_MEITUAN/POI_REDBOOK/POI_JD/POI_DY/POI_KS/POI_TAOBAO；`channel` 0 朋友推荐/1 门店广告/2 抖音/3 小红书/4 未知来源；`stage` 0 新点位/1 审核中/2 转点位；`catalogs` 默认 `{id:'default',name:'默认分组'}` |
| **商业体 pob** | `name` `couponCode` `type` `location…` `catalogs[]` `tags[]`(POB_TAG) `customTags=[]` `metadata{siteImg(JSON 字符串), owner(JSON 员工档案), createdTime}` | `type`：POB_MAIN 商业体 |
| **授权 cert** | 无独立数据；`cert-from` 写 pob | 见八·Q1 |

### 5.3 门店的关联关系

{cols: 18% 30% auto}

| 关联对象 | 存放位置 | 说明 |
|---|---|---|
| 员工（成员） | 门店 `wxEmployees[]` | 企微通讯录 userId，选自 `wx.qy.selectEnterpriseContact(multi, user)`；姓名用 `contactPlugin` 现取 |
| 员工（管理员/店长） | 门店 `wxStaffs[]` ⊆ `wxEmployees` | 成员页开关设置；编辑页称"店长"，详情/成员页称"管理员" |
| 架构负责人 | 架构节点 `staffs[]` | 架构页「编辑成员」 |
| 铺位（点位） | 点位 `shop`（门店 JSON 字符串）+ `shopId` | 点位编辑「关联门店」必填，经 `radio-list?type=shop` 单选 |
| 门店号 | place（70 模块）`shopId` | 列表「门店号」→ `ip-all-list?shopId=`；门店号侧用 `shop-checked` 选门店 |
| 设备 | device（70 模块）`shopId` | 详情「设备管理」→ `equipment-list?shopId=` |
| 群 | 门店 `wxGroupChats[]`、裂变群 config `metadata.shopId`、种子群 activity `shop` | — |
| 激活码 / 授权证 | 门店 `couponCode`、`metadata.certId`、`cert.endTime` | 建店时核销激活码；门店号页用 `cert.endTime` 判过期 |
| 三方平台 | 门店 `metadata.thirdBinding` | — |
| 业务模块 | 客户、素材、活动、订单、卡券、任务、商品 | 只以 `shopId` query 传出 |

### 5.4 统计 API（`/sc/v1/sellers/{id}/{api}/statistics`）

{cols: 34% 26% auto}

| api | 入参 | 用处与字段 |
|---|---|---|
| `vinci_seller_shop_count_stat` | `dateType:7` | 首页"新增门店/门店总数"折线：`month` `shopcount` `totalshopcount` |
| `vinci_date_shop_group_data_stat` | `dateType:7` | 首页网格折线：`month` `gridcount` `totalgridcount` |
| `vinci_shop_rpt_fb_customer_stat` | `ext.query.page{orders,pageNumber,pageSize}`、`shopName` | 首页/详情客户统计：`lx_all_nums` `group_retain_custome_nums` `group_nums` `lx_add_nums_1/7/30` `group_customers_news_1/7/30` |
| `rpt_daily_shop_data_stat` | `shopId` | 详情门店统计（同上字段） |
| `vinci_shop_level4_rpt_fb_customer_stat` | `level4`(grade=4 节点 id) | `type==SERVICE_STATION` 门店的统计 |
| `rpt_shop_contact_data_stat` | `shopId` | 渠道数据：`contact_id` `desk_name` `all_nums` `visit_num_1/7/30` `lx_add_nums_1/7/30` |
| `rpt_shop_task_stat` | 写死 `sellerId=wwa0eca081a49d28e9` 与 2024 日期 | 详情"任务"页签（见台账风险） |
| `h5visit_stat_instant` `vinci_connect_operate_data` `common_seller_stat` `rpt_shop_group_relate_stat` | 日期区间、`shopEid` | shop-info 数据页 |

### 5.5 本地存储 / 全局状态

{cols: 26% 20% auto}

| 键 | 位置 | 用途 |
|---|---|---|
| `BasicTypeForm` | `setBackInfo`（taro-base config/methods 内存） | 创建流程：`gotoUrl` + 类型目录，供 select-type-list 读取 |
| `typeDetail` | `setBackInfo` | select-type-list 记下所选类型项 |
| `OtherTypeList` | `setBackInfo` | 管理菜单"类型管理"传内置类型给 template-list |
| 模块级变量 `pageConfig` / `levelData` / `shopTypeList` | 各页 JS 模块作用域 | 分页、下钻路径、类型名缓存；页面重入时不重置（重构用页面 data） |
| `selectAll` / `ids` | `setStorageSync` | place-list 批量修改（排除页） |

## 六 · 继承与接缝

{cols: 22% auto}

| 项 | 内容 |
|---|---|
| **taro-base 服务** | `sc/shop` `sc/poi` `sc/pob` `sc/catalogs` `sc/tags-sc` `bc/tag` `sc/configs` `bc/configs` `sc/activity` `sc/coupon` `sc/coupons-platform` `sc/contents` `cc/contents` `sc/seller` `sc/footprints` `sc/staffs` `sc/place` `xc/miniapps` |
| **taro-base 工具** | `utils/wx`：`chooseLocation`、`selectEnterpriseContact`、`getEventChannel`、`saveImageToPhotosAlbum`；`utils/index`：`getLocationCode`、`getMediaDataFormatByLayout`、`copyData`、`dateFormat`、`toast`；`utils/seller.getSellerId`；`config/methods.setBackInfo/getBackInfo` |
| **taro-base 页面** | `pages/shop/shop-ranking` `shop-task-ranking` `definedtag-info`（只被排除页包装）；`pages/data/components/corp-tab`（详情数据页） |
| **出口** | `/subpages/customer/customer-list?shopId` · `/subpages/source/source-list?shopId` · `/subpages/activitys/activitys-list-two?shopId` · `/pages/subpackage/transaction/new-list?shopId` · `/native/page/workspace/couponActivity/couponList/couponList?shopId` · `/subpages/task/task-list?shopId` · `/subpages/equipment/equipment-list?shopId` · `/subpages/product/product-list-new?shopId` · `/subpages/ip/ip-all-list?shopId&code=preQrCode` · `/pages/subpackage/groupchat/groupchat-list?type=GROUP_CHAT_JOIN_WAY` · `/subpages/customer/clientele-select-list?isBack=true` · `/pages/subpackage/employee/employee-list` |
| **入口（跨模块）** | `pages/subpackage/tag/tag-list` → `shop-tag-info?id`；`subpages/ip/ip-all-list` → `shop-checked?type=radio`（事件 `shopList`）；`pages/subpackage/groupchat/groupchat-list` → `shop-select-configuration?isBack=true`（事件 `finishShopSelectList`） |
| **eventChannel 事件** | `openTagSelectList/finishTagSelectList`、`finishDefinedSelectList`、`chooseOver`、`openShopSelectList/finishShopSelectList/onHandleRemove`、`openChatList/finishChatSelectList`、`openTripartitePlatformList/finishTripartitePlatformSelectList`、`onBack`、`radioInfo`、`changeTreeList`、`copyShopPoster`、`shopList` |

## 七 · 硬约束

{cols: 22% auto}

| 约束 | 内容 |
|---|---|
| **权限角色** | 只在入口：`newList` 分组 `root: ['ADMIN']`，`getStaffPosition()` 不是 ADMIN 的人看不到铺位/门店；页面内部不再判断，任何能打开页面的人都能增删改 |
| **isQy** | 选成员 `wx.qy.selectEnterpriseContact`、姓名 `contactPlugin`（企微 open-data）只在企业微信可用；本模块未做 `isQy` 分支，普通微信打开会失败 |
| **企业白名单 fix** | 本模块入口无 `fix` 限制 |
| **跨企业** | `fixSellerId`（门店所属企业）经请求数据 `sellerId` 替换 URL；从列表进入详情会带上，从网格/架构/标签页进入不带 |
| **平台** | `app.config` 已声明 `permission.scope.userLocation` 与 `requiredPrivateInfos: ['chooseLocation','getLocation']`；`apis.map.qq.com` 必须在 request 合法域名；`ec-canvas` 图表组件；底部 Tab 为 `AtTabBar`（非原生 tabBar） |
| **数据写法** | 原：多处 PUT 只传 `{id,name,…}` 局部字段，后端是否局部更新不明（八·Q4）→ 重构：门店/点位/商业体 PUT 统一"先取全量 + 合并变更"再提交，不依赖局部更新语义 |

### 7.1 重构做法（原行为 → 重构后行为）

{cols: 34% auto}

| 原行为 | 重构后行为 |
|---|---|
| 各页各自拼门店 `tags` / `customTags` / `metadata.shopGridId`，多处丢失其他归类（批量改标签、详情改标签只留末级架构、分组挂门店写错 `customTags`、移除门店整列清空） | 原生工具 `shopClassify`：`read(shop)` 拆出 shopTags / orgNodes / groupTags / customTag / gridId；`merge(shop, patch)` 只替换变更的一类 |
| `shop.getWithSellerId` 不存在 | `GET /shops/{id}` + `sellerId` |
| 点位详情把成员/架构写到 `/shops/{点位id}` | 架构写 `/pois/{id}`；成员归关联门店 |
| 点位/商业体分组删除调 `DELETE /bc/v1/tags` | `DELETE /sc/v1/sellers/{sellerId}/catalogs/{id}` |
| 增删成员清空 `wxStaffs` | `wxStaffs = 原管理员 ∩ 新成员` |
| 模块级变量存分页/下钻状态、`setBackInfo` 内存传参 | 页面 data + eventChannel |
| 7 个选择页、2 个架构页、点位/商业体各两套列表详情表单、授权表单副本、数据版门店详情 | 合并（见原型第四节合并方案） |
| 腾讯位置服务 key 写在前端 | 逆地址解析走后端代理，前端不持 key |
| 统计用空 `fixSellerId` 拼出 `/sellers/undefined/…` | 为空回落当前企业 |
| echarts 随门店/铺位分包加载 | 保持在分包并使用裁剪版，不进主包 |

## 八 · 待确认与规划

{cols: 8% auto}

| # | 内容 |
|---|---|
| Q1 | [[待确认: "授权"产品口径——是否接 `/sc/v1/sellers/{sellerId}/certs` 独立对象（字段未知），还是隐藏授权 Tab]] |
| Q2 | [[待确认: `GET /shops/count` 返回项除 `id` `name` `metadata.count` 外的字段；`count/by/location` 的完整返回结构]] |
| Q3 | [[待确认: 门店 `tags[]` 元素的权威结构——写入时有 `{eid,code,icon,name,metadata}` 与整 tag 对象两种写法，后端以 `id` 还是 `eid` 识别]] |
| Q4 | [[待确认: `PUT /shops/{id}` 的更新语义（局部/全量）——重构已按"先取全量再合并"处理，此项仅用于后端接口文档确认]] |
| Q5 | [[待确认: 门店 `control_list` / `inspectionTemplate`（自定义字段模板）是否被后端持久化，原生是否需要渲染自定义字段]] |
| Q6 | [[待确认: 占位指标接哪个统计——详情"任务"页签 `rpt_shop_task_stat` 的入参（原写死测试企业与 2024 日期）、首页"活跃门店数"、点位/商业体折线；以及首页折线是否支持自定义日期区间参数]] |
| Q7 | [[待确认: 列表"一店一群"的产品含义（原拿 `metadata.custom.eid` 当电话拨打）]] |
| Q8 | [[待确认: 裂变群列表是否由后端补 `shopName`、`groupName` 字段（否则前端按 id 批量补查）]] |
