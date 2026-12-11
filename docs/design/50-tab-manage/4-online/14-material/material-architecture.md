---
title: 素材 架构
subtitle: 14 个原生页 · 三个服务（sc/contents · cc/spaces · sc/catalogs）· 分流规则 · 数据对象 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/subpages/source/*/index.tsx, src/subpages/content/*/index.tsx, src/subpages/channel/*/index.tsx, src/subpages/source/constants.ts, src/app.config.ts, taro-base/config/api.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/footprints.ts, taro-base/services/sc/league.ts, taro-base/services/cc/spaces.ts, taro-base/services/xc/cp.ts, taro-base/services/xc/miniapps.ts, taro-base/utils/wx.ts, docs/design/99-appendix/page-lists/mod-90-content.txt]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/content/` 14 个原生页；32 个可达原页面按模板合并。
> **② 三个服务** —— 素材 `sc/contents`（`type=FILE_TYPE_MANAGE`）；内容库 `cc/spaces`；分组、频道、类型目录 `sc/catalogs`（按 `type` 区分 7 种用途）。
> **③ 约束** —— 仅管理员；系统频道禁改禁删；指定企业字段与商品 appid 集中到 `config/whitelist.js`；页间只传 id。

## 一 · 原生路由与组件

{cols: 34% 12% auto}

| 原生页 | 包 | 合并自（原页面） |
|---|---|---|
| `subpages/content/index` | content 分包 | source/index |
| `subpages/content/material-list` | 同上 | source/source-list |
| `subpages/content/material-form?form=attach/block/product&id=&typeId=` | 同上 | source-qw2-create · source-create · source-product-update |
| `subpages/content/material-detail?view=moments/blocks/video&id=` | 同上 | source-detail-yxdt · source-detail-two · source-wxVideo |
| `subpages/content/space-list` | 同上 | source/content-depot-list |
| `subpages/content/space-detail?id=` | 同上 | source/source-detailXin |
| `subpages/content/space-form?id=&typeId=` | 同上 | content/content-create |
| `subpages/content/staff-list?id=` | 同上 | content/content-staff-list |
| `subpages/content/channel-list` | 同上 | channel/channel-two-list |
| `subpages/content/channel-form?id=` | 同上 | channel/channel-create · channel-update |
| `subpages/content/channel-node?id=` | 同上 | channel/channel-group-list · channel-chi-list · channel-chitwo-list |
| `subpages/content/group-manage?kind=space/material/channel&id=` | 同上 | content-groupnrk-list · content-groupsc-list · channel-new-list · channel-grouping-list |
| `subpages/content/picker?kind=material/space/channel/group/catalog&mode=single/multi&catalogType=&exclude=` | 同上 | source-select-list · content-select-listnrk · -listsc · content-select-list · -list-two · channelgrouping-select-list · group-select-list |
| `subpages/content/product-picker?mode=channel/bind&channelId=&pdId=` | 同上 | content-select-listsp-two · content-select-list-source |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page` | 门户与内容库详情的头卡 + 创建按钮 + 二维码浮层 + 底部页签（具名 slot） |
| `batch-list` | 列表 + 勾选态 + 两态底栏 |
| `material-card` | 素材卡：封面兜底、类型名、标签、创建人（`ww-open-data`） |
| `attachment-editor` | 首条文本 + 附件宫格 + 添加浮层 + 网页 / 小程序录入浮层 + 预览 |
| `describe` / `previewDescribe`（原生，复用） | 内容块编辑 / 预览 |
| 公共（60） | 选择类型页、标签选择页、类型模板管理、动态列表、图片上传、门店选择、空状态 |
| `routeForContent(item)` | 统一决定 `material-form` 的 `form` 与 `material-detail` 的 `view`（见第三节） |

## 二 · 接口

域名 `https://vinci-api.feibing.tech`；`{sellerId}` 由请求层替换。

{cols: 9% 38% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/contents?type=FILE_TYPE_MANAGE` | 素材列表：`pageNum pageSize catalogId titleLike tagCode metadataKey metadataValue notMetadataKey notMetadataValue` |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=FILE_TYPETWO_MANAGE/CONTENT_TYPE_MANAGE&status=PUBLISHED` | 自定义素材类型 / 内容库类型 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | 素材详情、创建、编辑（含改标签、挂分组 / 频道）、回收 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | 分组、频道、子频道、频道分组、类型目录（`type parentId level sort`） |
| GET / POST / PUT / DELETE | `/cc/v1/spaces[/{id}]` | 内容库 |
| DELETE | `/cc/v1/spaces/{id}/catalogs/{catalogId}` | 内容库移出分组 |
| DELETE | `/cc/v1/spaces_batch_delete?ids=` | 内容库批量回收 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=VINCI_CC_SPACE/VINCI_SC_SPACE` | 最新动态 |
| UPLOAD | `/sc/v1/sellers/{sellerId}/files`（`name=part`，`type=IMAGE`） | 封面、附件图片 |
| UPLOAD | `/xc/v1/cp/{sellerId}/material/temp/{suiteId}/upload/video` | 附件视频（保存前去掉 `mediaid`） |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 内容库码（`appId` 取 `wx.getAccountInfoSync()`） |
| GET | `/sc/v1/sellers/{sellerId}/tags?type=CONTENT_TAG/MATERIALG_TAG` | 标签（公共标签选择页） |
| POST | `/sc/v1/sellers/{sellerId}/league/{appid}/promotion/get_promote_product_list` | 推广 / 联盟选品（`planType` 2 / 1，`nextKey` 分页） |
| GET | `/sc/v1/sellers/{sellerId}/ec/{appid}/product/list` | 小店选品（入参与返回待联调核对） |
| JSSDK | `wx.qy.selectEnterpriseContact({mode:'multi',type:['user'],selectedUserIds})` | 内容库成员选人 |

## 三 · 分流规则（routeForContent）

{cols: 40% 30% auto}

| 条件 | 详情 `view` | 表单 `form` |
|---|---|---|
| `metadata.scType` ∈ 文案 8 类 / AI 4 类 / 门店号码 / 渠道码 / 文件 / 模板 | `moments` | `attach` |
| `metadata.typee === 'SHOP_WX_TYPE'`（选品） | `moments` | `product` |
| `metadata.typee === 'VIDEO_WX_TYPE'`（视频号） | `video` | 无（只读） |
| 其它（专题 / 知识 / 公告 / 话术 / 点评码 / 自定义类型） | `blocks` | `block` |

列表、内容库、频道、分组各处的预览与编辑都走这一个函数；类型常量只用新版一份（旧副本弃用）。

## 四 · 数据对象与枚举

{cols: 18% 36% auto}

| 对象 | 关键字段 | 说明 |
|---|---|---|
| 素材 | `id title description type metadata{scType typee cover logo attachments blockList product shopId shopName classify createName} catalogs[] tags[] creator createdTime` | `attachments` 与 `blockList` 为 JSON 字符串 |
| 素材类型（系统 25） | 文案 YXDT：朋友圈 / 社群群发 / 私聊群发文案、小红书笔记、点评评价、公众号文章、短视频脚本、达人探店文案；AI：快捷指令、提示词、助手库、使用案例；知识 ZSNR：专题、知识、公告、话术；场景二维码：点评码、门店号码、渠道码；文件：图片、文件、视频、选品；模板：点单海报、个人名片、营销海报、门店号样式 | 码值沿用原 `source/constants.ts` |
| 附件 | `{msgtype, text / image{imgUrl} / video{url} / link{title,desc,imgUrl,url} / miniprogram{title,appid,page,imgUrl}}` | 第 0 条固定文本；共 ≤10 条 |
| 内容块 | `[{title, blocks:[{type,url[],text}]}]` | `type`：DOCUMENT 文字 / BIG_IMAGE 大图 / MIN_IMAGE 小图 / VIDEO / ADDRESS |
| 内容库 | `metadata{type(JSON) cover logo contents wxEmployees wxStaffs viewNumber} catalogs[] tags[]` | `contents` 双层 JSON；`wxStaffs ⊆ wxEmployees`，前者为管理员 |
| catalog.type | `FILE_GROUP_MANAGE` 素材分组 · `CONTENT_GROUP_MANAGE` 内容库分组 · `CONTENT_CHANNEL_MANAGE` 频道 · `CHANNEL_GROUPING_MANAGE` 频道分组 · `FILE_TYPE_MANAGE` 子频道 / 子频道分组 · `CONTENT_TYPE_MANAGE` 内容库类型 · `FILE_TYPETWO_MANAGE` 素材类型 | — |
| 频道 | `name description metadata{cover pdId creator}` | `pdId` 为 C 端位置码；系统频道名单 11 个 |
| 频道分组 | `metadata{[频道id]: JSON(频道)}` | 关系只存在分组上；删频道先改分组 |
| 选择回传 | `picked{added, removed, items}` | 事件通道；表单页回传 `saved` |

## 五 · 存储

不新增本地存储，只用登录态 `qw-accessToken`（上传头）。原 `setBackInfo` 内存键（`BasicTypeForm typeDetail itm CCContent{id} group it catalogInfo row OtherTypeList`）全部取消：详情 / 表单 / 节点只收 query，选类型与选择页走事件通道。

## 六 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 仅管理员有入口；本节点 14 页 `onLoad` 先 `helper.isAdmin()`，非管理员只显示「仅企业管理员可用」、不发业务请求（同门店做法，A47；含可转发的素材详情 / 内容库详情，非管理员打开转发卡片同样无权限） |
| 企业微信 | 选成员依赖企业微信 JSSDK |
| 系统频道 | 频道 ID 在系统频道名单内：不可编辑、不可删除；视频类系统频道不可进入 |
| 商品频道 | 频道 ID 在商品频道名单内（28 个）：添加内容走选择商品 |
| 指定企业 | `config/whitelist.js`：素材表单多出绑定商品 / 商品分类 / 创建人昵称的企业名单；选择商品多出小店选品的企业名单；企业 → 商品 appid 映射 |
| 附件 | ≤10 条（含首条文本）；视频 ≤60 秒；封面单图 |
| 写回内容库 | `contents`、`wxEmployees`、`wxStaffs` 必须再 `JSON.stringify` 后保存 |

## 七 · 原页面去向

{cols: 42% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| 32 个可达页（source 12 · content 11 · channel 9） | 重构 / 合并 | 见第一节 14 个原生页 |
| source/source-content-select | 合并 | 公共标签选择页（内容库标签分类） |
| source/source-detail · content/content-group-list · content/notice-detail · channel/channel-list · channel/channel-detail | 不重构 | 新版不可达 |
| content-select-listsp、content-files-edit / -list、source-rule*、source-tag-*、source-dynamic、source-template-* | 不重构 | 已注册但新版入口不引用 |
| `/star-maps/pages/task/addItem`（附件网页 / 小程序） | 合并 | 本节点 `attachment-editor` 浮层；任务模块的附件项见 [任务](../../2-collab/06-task/task-architecture.md) |
| 跨模块调用方（任务风险分级、企业角色列表、设备分组、各处选择分组） | 改路由 | 改调 `picker`，在各自节点登记 |
