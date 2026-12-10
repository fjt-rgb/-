---
title: 素材 · 内容 · 频道 架构
subtitle: 三类资源 · 三个服务（sc/contents · cc/spaces · sc/catalogs）· 32 个新版可达页面的合同
audience: internal
state: 草案
updated: 2026-12-09
sources: [subpages/source/index.tsx, subpages/source/constants.ts, subpages/content/constants.ts, subpages/source/source-list/index.tsx, subpages/source/source-create/index.tsx, subpages/source/source-qw2-create/index.tsx, subpages/source/source-product-update/index.tsx, subpages/source/source-wxVideo/index.tsx, subpages/source/source-detail-two/index.tsx, subpages/source/source-detail-yxdt/index.tsx, subpages/source/source-detailXin/index.tsx, subpages/source/content-depot-list/index.tsx, subpages/source/source-select-list/index.tsx, subpages/source/source-content-select/index.tsx, subpages/content/*/index.tsx, subpages/channel/*/index.tsx, app.config.ts, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/footprints.ts, taro-base/services/sc/file.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/sc/league.ts, taro-base/services/sc/ec.ts, taro-base/services/cc/spaces.ts, taro-base/services/cc/spaces_batch_delete.ts, taro-base/services/cc/contents.ts, taro-base/services/xc/cp.ts, taro-base/services/xc/miniapps.ts, taro-base/services/upload.ts, taro-base/utils/wx.ts, taro-base/utils/index.ts, taro-base/config/media.ts, taro-base/compon/list/select-type-list/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/pages/task/add/components/attachment/index.tsx, taro-base/nativeComponents/describe/describe.wxml]
---

> **一分钟读懂**
> **① 边界** —— 分包 `subpages/source`、`subpages/content`、`subpages/channel` 中新版可达的 32 页；入口只有管理页"素材"卡片。
> **② 三个服务** —— 素材 = `sc/contents`（`/sc/v1/sellers/{sellerId}/contents`，`type=FILE_TYPE_MANAGE`）；内容库 = `cc/spaces`（`/cc/v1/spaces`）；分组/频道/类型目录 = `sc/catalogs`（`/sc/v1/sellers/{sellerId}/catalogs`，按 `type` 区分 6 种用途）。
> **③ 关键枚举** —— 素材类型 25 个系统码（见 5.2），存于 `metadata.scType`（qw2-create 建）或 `metadata.typee`（source-create 建）；详情/编辑页按它分流。
> **④ 页间传参** —— query + `setBackInfo/getBackInfo`（内存键 `typeDetail` `itm` `CCContent{id}` `BasicTypeForm` `row` `it` `catalogInfo` `group`）+ `eventChannel`（选择器回传）。
> **⑤ 硬约束** —— 仅 ADMIN；系统频道（`pdId` 白名单）禁删禁改；特殊企业 `wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw` 在 qw2-create 多出"绑定商品/商品分类/创建人昵称"。

## 一 · 定义与边界

{cols: 20% auto}

| 项 | 内容 |
|---|---|
| 资源 | **素材**（contents）、**内容库**（spaces，`metadata.contents` 内嵌素材 JSON 数组）、**频道**（catalogs `CONTENT_CHANNEL_MANAGE`）、**子频道/子频道分组**（catalogs `FILE_TYPE_MANAGE` + `parentId` + `level`）、**分组**（catalogs `CONTENT_GROUP_MANAGE` / `FILE_GROUP_MANAGE` / `CHANNEL_GROUPING_MANAGE`） |
| 包含 | 32 页：source 12、content 11、channel 9（清单见台账一节） |
| 不含 | 类型管理 `compon/list/template-list`、标签管理 `pages/subpackage/tag/*`、选择类型 `compon/list/select-type-list`、标签选择 `compon/tag/tag-select-list`、动态 `compon/list/trends-list`、门店选择、AI 助手（均他模块/公共） |
| 排除 | source-detail、content-group-list、notice-detail、channel-list、channel-detail（死页面），详见台账四节 |

## 二 · 全景图

```mermaid
flowchart TD
  T[管理页 素材卡片] --> S[source/index 四页签]
  S -->|内容库卡片/类型| DL[content-depot-list]
  S -->|创建内容库| STL1[compon select-type-list CONTENT_TYPE_MANAGE] --> CC[content-create]
  S -->|素材卡片/常用类型| SL[source-list]
  S -->|创建素材| STL2[compon select-type-list FILE_TYPETWO_MANAGE]
  STL2 --> Q2[source-qw2-create]
  STL2 --> SC[source-create]
  S -->|频道卡片| C2[channel-two-list]
  S -->|创建频道| CCR[channel-create]
  S -->|内容库分组管理| GN[content-groupnrk-list] -->|level2 添加内容库| SLN[content-select-listnrk]
  S -->|素材分组管理| GS[content-groupsc-list] -->|level2 添加素材| SLS[content-select-listsc]
  S -->|频道分组管理| CN[channel-new-list] --> CG[channel-grouping-list] --> CGS[channelgrouping-select-list]
  GN -->|递归 level+1| GN
  GS -->|递归| GS
  GS -->|卡片| YX[source-detail-yxdt]
  GS -->|卡片| D2[source-detail-two]
  DL --> X[source-detailXin] --> SSL[source-select-list]
  X --> CSL[content-staff-list]
  X --> GSL[group-select-list]
  X --> TAG[source-content-select]
  X -->|编辑| CC
  DL -->|编辑| CC
  CC --> GSL
  CC --> CSL
  SL -->|预览| YX
  SL -->|预览| D2
  SL -->|视频号| WV[source-wxVideo]
  SL -->|编辑| Q2
  SL -->|编辑| SC
  SL -->|编辑 选品| PU[source-product-update]
  Q2 --> GSL
  Q2 -->|特殊企业 绑定商品| LS[content-select-list-source]
  PU --> LS
  PU -->|预览| YX
  C2 --> CGL[channel-group-list] --> CHI[channel-chi-list] --> CT[channel-chitwo-list] --> CHI
  C2 --> CCR
  CGL --> CU[channel-update]
  CGL -->|普通频道| SL2[content-select-list-two]
  CGL -->|商品频道| SP2[content-select-listsp-two]
  CHI --> SL2
  CHI --> SP2
  CT --> SL2
  CGL --> D2
  CGL -->|编辑| PU
  CHI --> D2
  CT --> D2
  CT -->|编辑| SC
```

## 三 · 组成

### 3.1 页面

{cols: 26% 12% 26% 18% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| subpages/source/index | 素材 | 四页签门户：内容库/素材/频道统计与入口 + 管理菜单 | — | InfoPage、Trends、EchartsOptions、CustomEcharts、AtTag、Empty |
| subpages/source/source-list | 素材列表 | 素材检索、预览、编辑、回收、批量改标签 | `type` 预选类型、`name`、`parentId`、`shopId`、`from` | CustomGridChecked、Filter、Picker、Table、AtActionSheet、ContactPlugin |
| subpages/source/source-qw2-create | 添加素材 | 附件型素材创建/编辑（文案/AI/门店号码/渠道码/文件/选品/模板） | `id` 编辑；`type` 类型码；`from` | AtTabs、ImageUpload、Attachment、BottomBtnGroup |
| subpages/source/source-create | 创建素材 | 内容块型素材创建/编辑（专题/知识/公告/话术/点评码/自定义） | `id`、`type`、`from` | AtTabs、ImageUpload、原生 describe、AtFloatLayout、AtModal |
| subpages/source/source-product-update | 添加素材 | 选品素材（SHOP_WX_TYPE）编辑：只改不建 | `id` | ImageUpload、BottomBtnGroup(带预览) |
| subpages/source/source-wxVideo | 添加素材 | 视频号素材只读展示（ID、链接） | `id` | Input/Textarea disabled |
| subpages/source/source-detail-yxdt | 素材详情 | 文案类素材朋友圈式预览 | `id`（实际读 backInfo `itm`） | Image、Video、ContactPlugin |
| subpages/source/source-detail-two | 素材详情 | 内容块型素材详情，锚点页签吸顶，可转发 | `id` | AtNavBar、Header、Hr、原生 previewDescribe |
| subpages/source/content-depot-list | 内容库列表 | 内容库检索、编辑、删除、批量改标签/回收 | `type` 内容库类型、`title`、`from` | 同 source-list |
| subpages/source/source-detailXin | 内容详情 | 内容库详情三页签：看板/素材/设置 | `id` | InfoPage(含小程序码)、Table、Trends、CustomGridChecked |
| subpages/source/source-select-list | 任务列表(实为"选择素材") | 内容库挂素材（即时回传） | 无（eventChannel `openShopSelectList`） | AtSearchBar、AtActionSheet |
| subpages/source/source-content-select | 标签列表 | 内容库标签多选 | `title` | 自绘标签云 |
| subpages/content/content-create | 创建任务(实为"创建内容库") | 内容库创建/编辑 | `id`、`from` | AtTabs、ImageUpload、AtFloatLayout、ContactPlugin |
| subpages/content/content-staff-list | 门店成员 | 内容库成员增删与"设为管理" | `id` 或 `staffList`+`employeesList`(JSON) | AtSwitch、AtActionSheet |
| subpages/content/group-select-list | 分组列表 | 单选一个分组并回传（公共） | `checkItemId`、`checkItemType`、`type=edit/create` | — |
| subpages/content/content-groupnrk-list | 内容库分组 | 内容库分组管理（两级） | `type`、`pid`、`level`、`select`、`selectedIds`、`name` | DocHeader、AtModal、AtActionSheet |
| subpages/content/content-groupsc-list | 内容库分组(实为素材分组) | 素材分组管理（两级） | 同上 | 同上 + ContactPlugin |
| subpages/content/content-select-listnrk | 任务列表 | 选内容库加入分组 | `mode`、`type` | AtSearchBar |
| subpages/content/content-select-listsc | 任务列表 | 选素材加入分组 | `mode`、`type` | AtSearchBar |
| subpages/content/content-select-list | 任务列表 | 通用多/单选（仅 `type=FILE_TYPE_MANAGE` 有数据） | `mode`、`type`、`id` | AtCheckbox/AtRadio、AtButton |
| subpages/content/content-select-list-two | 任务列表 | 频道挂素材（排除选品） | `mode`、`type` | AtSearchBar |
| subpages/content/content-select-listsp-two | 任务列表 | 商品频道挂商品（自动生成选品素材） | `mode`、`type` | ProductTabs |
| subpages/content/content-select-list-source | 任务列表 | 选一个商品绑定到素材 | 无 | ProductTabs |
| subpages/channel/channel-two-list | 频道列表 | 频道总表：按频道分组 + 未分组；空时初始化系统频道 | 无 | DocHeader |
| subpages/channel/channel-create | 创建频道 | 建频道 | `type`、`from` | ImageUpload、BottomBtnGroup |
| subpages/channel/channel-update | 修改频道 | 改频道 | `id`、`zt=edit` | 同上 |
| subpages/channel/channel-group-list | 频道分组(实为频道详情) | 频道的子频道与关联内容 | `pid`、`level=2`、`name`、`type=FILE_TYPE_MANAGE` | DocHeader、AtModal(含封面上传)、AtActionSheet |
| subpages/channel/channel-chi-list | 子频道 | 子频道的分组与关联内容 | `pid`、`level`、`name`、`cover`、`pdIdItem` | 同上 |
| subpages/channel/channel-chitwo-list | 子频道分组 | 子频道分组的下级与关联内容（与 chi-list 互跳递归） | `pid`、`level`、`name` | 同上 |
| subpages/channel/channel-new-list | 频道分组 | 频道分组列表、新建分组 | `type=CHANNEL_GROUPING_MANAGE` | AtModal |
| subpages/channel/channel-grouping-list | 频道分组 | 某频道分组下的频道增删、改名、删组 | `pid`、`level=2`、`name`、`type` | AtModal、AtActionSheet |
| subpages/channel/channelgrouping-select-list | 频道列表 | 选频道加入频道分组 | `mode`、`type` | AtSearchBar |

### 3.2 组件

{cols: 26% 30% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| InfoPage | taro-base/components/InfoPage | 底部 AtTabBar 页签 + 彩色头部 + "创建一个X"按钮 + 头部二维码浮层 |
| Table | taro-base/components/Table | 列表 + 底部操作栏（新增/批量操作）+ 勾选后批量栏 |
| Filter | taro-base/components/filter | 标题搜索框（`searchFiledName=name`） |
| CustomGridChecked | taro-base/components/CustomGridChecked | 分组宫格单选筛选 |
| EchartsOptions / CustomEcharts | taro-base/components | 标签式切换 + ec-canvas 折线图 |
| Trends | taro-base/components/Trends | 最新动态列表 |
| ImageUpload | taro-base/components/ImageUpload | 单图封面上传（走 sc/files） |
| Attachment | taro-base/pages/task/add/components/attachment | 首条文本 + 最多 9 个附件（图片/视频/网页/小程序） |
| describe / previewDescribe | taro-base/nativeComponents（原生自定义组件） | 内容块编辑 / 只读预览 |
| ContactPlugin / contactPlugin | taro-base/components、原生 contactPlugin | 企微 open-data 显示员工姓名 |
| BottomBtnGroup | @/components/BottomBtnGroup | 底部"创建/保存/预览"按钮 |
| Header / Hr / ProductTabs | @/components | 详情大图 Banner、分隔条、商品来源页签 |
| DocHeader | taro-base/components/DocHeader | 小节标题（"关联内容""子频道"） |
| QwSvgLogo | @/compon/add/template-tool/let | 素材/内容库图标候选集 |
| taro-ui | AtTabs AtTag AtActionSheet AtModal AtFloatLayout AtSearchBar AtCheckbox AtRadio AtSwitch AtNavBar AtButton AtIcon | 基础交互 |

## 四 · 运转

### 4.1 素材创建分流

{cols: 6% 30% auto}

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | 首页/列表点"创建" | `setBackInfo('BasicTypeForm',{gotoUrl, catalogList, data})`，`data` 由 `sourceTypeList` 转成 6 组 `data_list`；`url` 追加 `&from=index/list` |
| 2 | `compon/list/select-type-list?type=FILE_TYPETWO_MANAGE` | 先渲染系统类型组（标"系统"角标），再渲染接口里该 type 的自定义类型目录（`catalogs.getAll` + `contents.getAll status=PUBLISHED`） |
| 3 | 点类型 | `setBackInfo('typeDetail', ele)`；有 `ele.url` 跳 `url&type=<类型码>`，否则跳 `gotoUrl&type=<自定义类型 id>` |
| 4 | 表单 | qw2-create：`metadata.scType = typeDetail.type`；source-create：`metadata.typee = query.type`；选分组时 `catalogs=[{类型大组, metadata:{类型}}, {分组}]` |
| 5 | 提交 | `contents.post`；`res.message==='成功'` → toast 2s → `from=index` 时 `redirectTo source-list`，否则 `navigateBack` |

### 4.2 素材详情/编辑分流（source-list）

{cols: 34% 33% auto}

| 条件 | 预览 → | 编辑 → |
|---|---|---|
| `metadata.scType` ∈ 文案 8 类（QW_PYQWA…XMT_DRTDWA） | source-detail-yxdt | source-qw2-create |
| `metadata.scType` ∈ AI 4 类 | source-detail-two | source-qw2-create |
| `metadata.typee === 'SHOP_WX_TYPE'` | source-detail-two | source-product-update |
| `metadata.typee === 'VIDEO_WX_TYPE'` | source-wxVideo | source-wxVideo |
| 其它 | source-detail-two | source-create |

预览前写 `setBackInfo('CCContent'+id, item)` 与 `setBackInfo('itm', item)`，详情页用它渲染标题/作者/时间。注意：门店号码/渠道码/文件/模板等 qw2 类型预览走 detail-two，但它们没有 `blockList`，详情正文为空。

### 4.3 内容库挂素材

{cols: 6% auto}

| 步 | 说明 |
|---|---|
| 1 | source-detailXin 读 `spaces.get(id)`，`metadata.contents` 是"JSON 字符串的数组的 JSON 字符串"，双层解析得到素材数组 |
| 2 | 点 + → source-select-list，`emit openShopSelectList {selectedIds: 素材对象数组}` |
| 3 | 每点一次"加素材"即回传全量 `selectedShopList`；"移除内素材"回传 `onHandleRemove {selectRemoveList}` |
| 4 | 父页 `spaces.put({...space, metadata:{...metadata, contents: JSON.stringify(list.map(JSON.stringify)), wxEmployees/wxStaffs 重新 stringify}})` |

### 4.4 频道挂内容

{cols: 6% auto}

| 步 | 说明 |
|---|---|
| 1 | channel-group-list 读 `contents.getList({catalogId: pid})`（sc 素材里 `catalogs` 含此频道的） |
| 2 | 父频道 `pdId` ∈ 商品类白名单（28 个 `wxProduct*`/`wxBrand*`/`*BL`…）→ content-select-listsp-two；否则 → content-select-list-two |
| 3 | list-two：选素材 → 父页把频道 catalog 追加进素材 `catalogs` 后 `contents.put` |
| 4 | listsp-two：选商品 → 若无对应选品素材则 `contents.post({type:FILE_TYPE_MANAGE, metadata:{typee:SHOP_WX_TYPE, product:JSON, cover:headImgs[0]}})`，再 put 追加频道 catalog |
| 5 | 移除：素材 `catalogs` 过滤掉该频道后 put（channel-two-list/new-list 旧逻辑用 `contents.delete`，见风险） |

### 4.5 系统频道初始化（channel-two-list）

`CHANNEL_GROUPING_MANAGE` 与未分组频道都为空时自动执行：`catalogs.post({name:'飞冰星图', type:'CHANNEL_GROUPING_MANAGE'})` → 依次 `catalogs.post` 13 个频道（热销/高佣/低价/普惠/品质商品、精选礼物、超级品牌、精选商品、最近活动、企业橱窗、企业专题、最新资讯×2，各带 `pdId` 与封面）→ 每建一个就 `catalogs.put` 分组，`metadata[频道id] = JSON.stringify(频道)`。

## 五 · 数据与归属

### 5.1 接口表

服务前缀：`SC_BASE=/sc/v1`、`CC_BASE=/cc/v1`、`XC_BASE=/xc/v1`，域名 `DOMAIN=https://vinci-api.feibing.tech`；`{sellerId}` 由请求拦截器替换。`ServiceBase` 约定：`getList`=GET 列表，`getAll`=循环 getList(pageSize 100)，`get`=GET `/{id}`，`post`=POST，`put`=PUT `/{id}`，`delete`=DELETE `/{id}`。

{cols: 7% 30% 7% 26% 16% auto}

| 方法 | 路径 | 前缀 | 关键入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | /sc/v1/sellers/{sellerId}/contents | sc | `type=FILE_TYPE_MANAGE` `pageNum` `pageSize` `catalogId` `parentId` `metadataKey/metadataValue` `notMetadataKey/notMetadataValue` `titleLike` `tagCode` | `data[]{id,title,description,type,metadata{scType,typee,type,cover,attachments,blockList,product,shopId,shopName},catalogs[],tags[],creator{nickName,avatar},sellerId,createdTime,modifiedTime}` `total` | source-list、select 各页、group-sc、channel 各页、首页 |
| GET | /sc/v1/sellers/{sellerId}/contents | sc | `type=FILE_TYPETWO_MANAGE`（自定义素材类型）/`CONTENT_TYPE_MANAGE`（自定义内容库类型）/`SHOUTING` `catalogId` `status=PUBLISHED` | `data[]{id,title,body(JSON{logo})}` | 首页、source-list、depot-list、select-type-list |
| GET | /sc/v1/sellers/{sellerId}/contents/{id} | sc | `id` | 同上单条 | qw2-create、create、product-update、wxVideo、detail-two |
| POST | /sc/v1/sellers/{sellerId}/contents | sc | `title` `description` `type` `body:"string"` `bodyFormat:TEXT` `catalogs` `tags` `metadata{…}` | `message==='成功'` `data{id}` | qw2-create、create、listsp-two |
| PUT | /sc/v1/sellers/{sellerId}/contents/{id} | sc | 全量对象 | `message` | 编辑、改标签、挂频道 |
| DELETE | /sc/v1/sellers/{sellerId}/contents/{id} | sc | `id` | — | source-list 回收；channel-two-list/new-list 移除（误用） |
| GET | /sc/v1/sellers/{sellerId}/catalogs | sc | `type` ∈ `FILE_GROUP_MANAGE` `CONTENT_GROUP_MANAGE` `CONTENT_CHANNEL_MANAGE` `CHANNEL_GROUPING_MANAGE` `CONTENT_TYPE_MANAGE` `FILE_TYPE_MANAGE`；`parentId` `sort` `pageSize` | `data[]{id,name,description,level,parentId,metadata{pdId,cover,…}}` | 分组页、频道页、select-type-list、首页 |
| GET/POST/PUT/DELETE | /sc/v1/sellers/{sellerId}/catalogs[/{id}] | sc | 新建 `{name,type,order,icon,level,parentId,metadata}` | `data{id}` | 分组、频道 CRUD |
| GET | /cc/v1/spaces | cc | `pageNum` `pageSize` `type`(内容库类型 id) `catalogId` `titleLike` `tagCode` | `data[]{id,title,description,metadata{cover,type(JSON),contents,wxEmployees,wxStaffs,viewNumber,logo},catalogs[],tags[],modifiedTime}` `total` | 首页、depot-list、groupnrk、listnrk |
| GET/POST/PUT/DELETE | /cc/v1/spaces[/{id}] | cc | 内容库全量 | `message` | content-create、detailXin、staff-list、depot-list |
| DELETE | /cc/v1/spaces/{id}/catalogs/{catalogId} | cc | — | — | groupnrk 移除内容库 |
| DELETE | /cc/v1/spaces_batch_delete?ids=a,b | cc | `ids` | — | depot-list 批量回收 |
| GET | /sc/v1/sellers/{sellerId}/footprints | sc | `type=LOG` `targetType=VINCI_CC_SPACE`/`VINCI_SC_SPACE`/`sellerContent` | `data[]`（Trends 所用字段待后端核对，见八） | 首页、detailXin |
| GET | /sc/v1/sellers/{sellerId}/files | sc | `type=IMAGE/VIDEO` | `total` | 首页（结果未展示） |
| UPLOAD | /sc/v1/sellers/{sellerId}/files | sc | `name=part`，form `type=IMAGE catalogId=seller catalogName=企业内部` | `data.url` | ImageUpload、Attachment 图片 |
| UPLOAD | /xc/v1/cp/{sellerId}/material/temp/{SUITEID}/upload/video | xc | `name=file`，form `type=video` | `data{wxMediaId,url}` | Attachment 视频 |
| POST | /xc/v1/miniapps/{appId}/qr-codes/unlimit | xc | `page` `query` `thirdAppId` | `data.url` | detailXin 头部内容库码 |
| GET | /sc/v1/sellers/{sellerId}/tags | sc | `type=CONTENT_TAG`（由 categoryCode 改名） | `data[]{id,name,catalogs[0]{id,name}}` | source-content-select |
| POST | /sc/v1/sellers/{sellerId}/league/{appid}/promotion/get_promote_product_list | sc | `pageSize` `nextKey` `keyword` `planType`(2 自有/1 合作)；appid 默认 `wx07af89e138a0a424` | `data{productList[]{productId,product{productInfo{title,headImgs,skus[{salePrice,stockNum}]}}},nextKey}` | list-source、listsp-two |
| GET | /sc/v1/sellers/{sellerId}/ec/wx80ff0324af4db82e/product/list | sc | 待后端核对（见八） | 待后端核对 | listsp-two"小店选品" |

### 5.2 数据对象与枚举

{cols: 18% 36% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| 素材类型（系统，`sourceTypeList`） | 组 `type` · 子项 `type` · `url` | **文案 YXDT**：QW_PYQWA 朋友圈文案、QW_SQQFWA 社群群发文案、QW_SLQFWA 私聊群发文案、XMT_XHSBJ 小红书笔记、XMT_DZDPPJ 大众点评评价、XMT_GZHWZ 公众号文章、XMT_DSPJB 短视频脚本、XMT_DRTDWA 达人探店文案 → qw2-create |
| | | **AI**：AI_KJZL 快捷指令、AI_TSC 提示词（隐藏门店/分组）、AI_ZSK 助手库、AI_SYAL 使用案例 → qw2-create |
| | | **知识内容 ZSNR**：ZSNR_ZT 专题、ZSNR_ZS 知识、ZSNR_GG 公告、ZSNR_HS 话术 → source-create |
| | | **场景二维码 CJEWM**：CJEWM_DPM 点评码 → source-create；CJEWM_MDHM 门店号码、CJEWM_QDM 渠道码 → qw2-create |
| | | **文件素材 WJSC**：WJSC_TP 图片、WJSC_WJ 文件、WJSC_SP 视频、SHOP_WX_TYPE 选品 → qw2-create |
| | | **模板 YXCJMB**：YXCJMB_DDHB 点单海报、YXCJMB_GRMP 个人名片、YXCJMB_YXHB 营销海报、YXCJMB_MDHYS 门店号样式 → qw2-create |
| 素材类型（非创建入口） | `metadata.typee` | SHOP_WX_TYPE（由 listsp-two 自动建）、VIDEO_WX_TYPE（视频号，无创建入口，见八） |
| 内容库类型 | `ContentLibraryType` | 知识动态 ZSDT：NR_TPK 图片库、NR_ZSK 知识库；另加 `CONTENT_TYPE_MANAGE` 自定义类型 |
| 附件 attachment | `{msgtype, text{content} / image{imgUrl} / video{url,mediaid} / link{title,desc,imgUrl,url} / miniprogram{title,desc,imgUrl,…}}` | 第 0 条固定为文本；保存时剥离 video.mediaid |
| 内容块 blockList | `[{title, blocks:[{type,url[],text}]}]` | block.type：DOCUMENT 文字、BIG_IMAGE/BIG_IMG 大图、MIN_IMAGE 小图、VIDEO 视频、ADDRESS 位置（ADD_FANS 快捷加粉被隐藏）；另以 `metadata[块标题] = JSON(addMediaList(blocks))` 冗余存一份 |
| 内容库 space | `metadata.type`=JSON`{id,title,type}`，`contents`，`wxEmployees`/`wxStaffs`=JSON 员工数组，`viewNumber` | `wxStaffs` ⊆ `wxEmployees`，前者显示"管理员"，其余"店员" |
| catalog.type | — | FILE_GROUP_MANAGE 素材分组 · CONTENT_GROUP_MANAGE 内容库分组 · CONTENT_CHANNEL_MANAGE 频道 · CHANNEL_GROUPING_MANAGE 频道分组 · FILE_TYPE_MANAGE 子频道/子频道分组 · CONTENT_TYPE_MANAGE 内容库类型目录 · FILE_TYPETWO_MANAGE 素材类型目录 |
| 频道 | `name` `description` `metadata{cover, pdId, spacesList, creator(JSON), typeName}` | `pdId`=C 端位置码；系统频道白名单 `channelPdList`（11 个，xingtuxueyuan…sudishopsudixueyuan） |
| 频道分组 | `metadata{ [频道id]: JSON(频道) }` | 分组与频道的关系只存在分组的 metadata 里 |

### 5.3 本地存储 / 全局状态

{cols: 24% 30% auto}

| 键（setBackInfo 内存） | 写入 | 读取 |
|---|---|---|
| `BasicTypeForm` | 首页、source-list、depot-list、content-select-list | select-type-list |
| `typeDetail` | select-type-list、source-list(编辑前写 `catalogs[0]`) | qw2-create、source-create、content-create |
| `itm` / `CCContent{id}` | 列表/频道页进入详情前 | detail-yxdt、detail-two、channel-group-list(作父频道) |
| `group` | channel-two-list | channel-group-list（删频道时同步改分组 metadata） |
| `it` / `catalogInfo` | channel-group-list、chitwo-list | listsp-two |
| `row` | depot-list、groupnrk | 无读取方（重构删除） |
| `OtherTypeList` | 首页管理菜单（类型管理） | compon/list/template-list |
| storage `qw-accessToken` | 登录 | 上传 header |

**重构做法**：上表内存键全部取消——详情/表单/频道节点只收 query `id`（及 `typeId`、`channelId`、`pdId`），页内自行取数；选择与回传一律 `wx.navigateTo({events})` + `getOpenerEventChannel()`，事件统一 `picked{added,removed,items}`；只保留 storage `qw-accessToken`。

## 六 · 继承与接缝

{cols: 24% auto}

| 方向 | 内容 |
|---|---|
| 依赖 taro-base | services（见 5.1）、`utils/wx.selectEnterpriseContact`、`chooseImageFn/chooseVideoFn`、`addMediaList/getMedialist`、`getOpenerEventChannel/getEventChannel`、`getSellerId`、`getStaffInfo`、`config/methods.setBackInfo/getBackInfo`、`compon/list/select-type-list` |
| 入口 | `pages/tool/index` 新版 newList（唯一）；他模块入口：40 role-list、50 task-risk-list → content-select-list；70 equipment-group-list → content-select-listsc；他模块多处 → group-select-list |
| 出口 | `compon/list/template-list`、`compon/list/trends-list`、`compon/tag/tag-select-list`、`pages/subpackage/tag/tag-group-list`、`pages/subpackage/ai-tags`、`subpages/shop/shop-select-list`、`star-maps/pages/task/addItem`（附件网页/小程序编辑）、`subpages/connect/connect-detail`（内容库码落地）、`subpages/equipment/equipment-info`（groupnrk 误跳） |

## 七 · 硬约束

{cols: 24% auto}

| 约束 | 说明 |
|---|---|
| 角色 | 仅 ADMIN 可见入口；页面内无二次校验 |
| isQy | 选成员依赖 `wx.qy.selectEnterpriseContact`，仅企业微信环境可用；上传 token 取 `qw-accessToken` |
| 企业白名单 | `wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw`：qw2-create 显示绑定商品/商品分类(经典…礼盒 9 类)/创建人昵称，list-source 用 appid `wxb13ed60563429af0`；`wpV3cNDAAAom_b__MC0feu5vw67JNbrA`：商品页签多"小店选品" |
| 系统频道 | `pdId` ∈ 白名单时 channel-group-list 禁删禁编辑，channel-update 禁保存；视频频道 `wxVideoList/wxVideoShowSwiper/wxVideoTopSwiper` 不可进入 |
| 平台限制 | Attachment 附件 ≤10（含首条文本）；视频 ≤60s；封面单图；JSSDK 选人需企微会话有效 |

### 7.1 重构做法（原行为 → 重构后行为）

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 4 套素材表单 + 3 套详情，分流散在各页 | `routeForContent(item)` 统一决定 `material-form?form=` / `material-detail?view=`；qw2 附件型一律 `view=moments` |
| 频道/分组"移除"有分支调 `contents.delete` 删素材本体 | 只从素材 `catalogs` 去掉该频道/分组后 `contents.put` |
| 成员增删覆盖 `wxEmployees` 并清空 `wxStaffs` | `wxStaffs = 原管理员 ∩ 新成员`；(−) 为勾选移除 |
| 类型筛选前端过滤 + 递归翻页 | 类型进请求；后端不支持则后端补 |
| chi ⇄ chitwo 递归开新页 | `channel-node` 页内下钻 |
| 系统频道初始化无防重 | 本地锁 + 写前复查；后端补幂等接口 |
| 企业 sellerId / appid 写死在页面 | 集中到配置 |
| echarts 随页面引入 | 放本分包、用裁剪版，不进主包 |

## 八 · 待确认与规划

只列产品 / 业务口径；技术缺陷的重构做法见 7.1 与原型第六节。

- [[待确认: 视频号素材（VIDEO_WX_TYPE）本仓库无写入方，是否在"创建一个素材"里新增？建议默认：不新增，只保留查看。]]
- [[待确认: 特殊企业字段（`wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw` 的绑定商品/商品分类/创建人昵称、`wpV3cNDAAAom_b__MC0feu5vw67JNbrA` 的小店选品）是否继续只对这两家开放？建议默认：保持，名单移到配置。]]
- [[规划: 实现前与后端核对 footprints 返回字段及 `VINCI_CC_SPACE` / `VINCI_SC_SPACE` 两种 targetType 的差别、`ec/{appid}/product/list` 入参与返回、contents 列表的 `metadataKey/metadataValue` 筛选能力。]]
- [[规划: 4.2 分流表抽成 `routeForContent(item)`，列表、内容库、频道各处共用。]]
