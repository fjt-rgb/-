---
title: 素材 · 内容 · 频道 总览
subtitle: 管理 › 线上客户网络 › 素材（仅 ADMIN）· 一个四页签门户管内容库、素材、频道三类资源 · 新版可达 32 页 · 重构后 14 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [pages/tool/index.tsx, subpages/source/index.tsx, subpages/source/constants.ts, subpages/content/constants.ts, subpages/source/source-list/index.tsx, subpages/source/content-depot-list/index.tsx, subpages/source/source-detailXin/index.tsx, subpages/channel/channel-two-list/index.tsx, subpages/channel/channel-group-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/config/api.ts]
---

> **一分钟读懂**
> **① 这是什么** —— 企业内部的"内容资产"后台：**内容库**（空间 spaces，装素材的容器）、**素材**（contents，`type=FILE_TYPE_MANAGE`，按 `metadata.scType/typee` 区分 25 种系统类型 + 自定义类型）、**频道**（catalogs，`type=CONTENT_CHANNEL_MANAGE`，内容对外输出窗口，按 `pdId` 对接飞冰星图等 C 端位置）。
> **② 给谁用** —— 只有 ADMIN 在管理页能看到入口（`newList` 的"线上客户网络 › 素材" `root:['ADMIN']`）；页面内部不再做角色判断。
> **③ 能做什么** —— 建/改/回收素材；建内容库并往库里挂素材、配成员与标签；建频道、频道分组、子频道并把素材挂到频道；管理内容库/素材/频道三套分组。
> **④ 不做什么** —— 本模块**不直接调用** `sendChatMessage` / `shareToExternalContact` 等发送类 JSSDK；唯一的企微 JSSDK 是 `wx.qy.selectEnterpriseContact`（选内容库成员）。"渠道码"只是一种素材类型（`CJEWM_QDM`），不生成企微联系我活码；"频道"不是渠道活码。
> **⑤ 重构要点** —— 三套资源共用 `sc/catalogs` 做分组、`sc/contents` 做素材、`cc/spaces` 做内容库；大量页面是同一模板的拷贝（分组管理 ×4、选择页 ×8、素材表单 ×3、素材详情 ×3、频道节点 ×3），重构合并为 14 个参数化原生页，保留各自接口差异；原缺陷（如"移除"误删素材本体、分组卡片误跳设备详情）按"原行为 → 重构后行为"直接修，见原型第六节。

## 一 · 定位与用户

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| 入口 | 自绘 TabBar「管理」→ `pages/tool/index` 新版 `newList` → 分组"线上客户网络" → 卡片「素材」→ `/subpages/source/index` |
| 可见角色 | 分组 `root: ['ADMIN','AREA_MANAGER','MANAGER']`，卡片自身 `root: ['ADMIN']`，故只有 ADMIN 可见 |
| 使用者 | 企业总部内容运营（管理员）；店员只出现在内容库的"门店成员"名单里，不登录本模块 |
| 数据归属 | 全部挂在当前企业 `sellerId` 下（URL 中 `{sellerId}` 由请求层替换） |

## 二 · 全景图

```
管理页 › 素材 (subpages/source/index · InfoPage 四页签)
 ├─ [内容库] 企业全部内容库 → content-depot-list ─→ source-detailXin(内容库详情·三页签)
 │            内容库类型 → content-depot-list?type=     ├─ 素材页签 + → source-select-list
 │            创建一个内容库 → select-type-list → content-create   ├─ 设置 › 门店成员 → content-staff-list
 │                                                        └─ 设置 › 分组 → group-select-list / 标签 → source-content-select
 ├─ [素材]   企业全部素材数 / 常用素材类型 → source-list
 │            创建一个素材 → select-type-list ─┬→ source-qw2-create (文案/AI/门店号码/渠道码/文件/选品/模板)
 │                                             └→ source-create     (专题/知识/公告/话术/点评码/自定义类型)
 │            source-list 预览 → source-detail-yxdt(文案类) / source-detail-two(其余) / source-wxVideo(视频号)
 │            source-list 编辑 → qw2-create / create / source-product-update(选品) / source-wxVideo
 ├─ [频道]   企业全部频道数 → channel-two-list ─→ channel-group-list(频道详情) ─→ channel-chi-list ⇄ channel-chitwo-list
 │            创建一个频道 → channel-create                    更多管理 › 编辑 → channel-update
 │                                                              添加内容 → content-select-list-two / -listsp-two
 └─ [管理]   内容库类型管理/素材类型管理 → compon/list/template-list（他模块）
             内容库分组管理 → content-groupnrk-list → content-select-listnrk
             素材分组管理   → content-groupsc-list  → content-select-listsc
             内容库/素材标签管理 → pages/subpackage/tag/tag-group-list（他模块）
             频道分组管理   → channel-new-list → channel-grouping-list → channelgrouping-select-list
```

**读图要点**
1. 首页四个页签只有"管理"直接渲染子节点，其它三个页签由 `InfoPage` 渲染"头部 + 创建一个 X"大按钮，页签内容区是 `children[current]`。
2. 素材的创建/编辑/详情按**素材类型**分流到 4 套表单、3 套详情，分流规则见架构页第四节。
3. 频道是三级（频道 → 子频道 → 子频道分组，后两级可递归），素材通过"把频道 catalog 追加到素材的 `catalogs`"挂到频道上。

## 三 · 核心能力

{cols: 18% 42% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 素材库 | 按分组/类型/标签/标题筛素材，预览、编辑、单条或批量回收、批量改标签 | source-list |
| 素材创建 | 25 种系统类型 + 自定义类型；文案类用"附件"（文本/图片/视频/网页/小程序），知识类用"内容块"（文字/大图/小图/视频/位置） | source-qw2-create · source-create · source-product-update |
| 素材详情 | 朋友圈式卡片（文案类）或带锚点页签的长图文（知识类），支持转发小程序卡片 | source-detail-yxdt · source-detail-two · source-wxVideo |
| 内容库 | 建库、挂素材、配门店成员（企微通讯录选人）与管理员、分组、标签、生成内容库小程序码 | content-create · content-depot-list · source-detailXin · content-staff-list |
| 频道 | 建频道并填 `pdId`（对接 C 端位置）；系统频道一键初始化"飞冰星图"13 个频道；子频道多级；挂素材或商品 | channel-two-list · channel-create · channel-update · channel-group-list · channel-chi-list · channel-chitwo-list |
| 分组管理 | 内容库分组、素材分组、频道分组三套：建组、改名、删组、往组里加/移内容 | content-groupnrk-list · content-groupsc-list · channel-new-list · channel-grouping-list |
| 选择器 | 选素材/内容库/频道/商品/分组/标签的二级页，通过 `eventChannel` 回传 | content-select-* ×7 · source-select-list · group-select-list · source-content-select · channelgrouping-select-list |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| 发一条朋友圈文案素材 | 素材页签「创建一个素材」→ 选择类型「朋友圈文案」→ qw2-create 填标题/简介/封面/门店/分组、写文本、加图片或视频 → 设置页签选素材标签 → 创建 → 跳 source-list |
| 建一个门店内容库 | 内容库页签「创建一个内容库」→ 选「图片库/知识库」→ content-create 填标题/封面/分组 → 设置页签选门店成员（企微通讯录）、标签 → 保存 → content-depot-list |
| 往内容库挂素材 | content-depot-list 点卡片 → source-detailXin「素材」页签右下 + → source-select-list 点「加素材」（即时回写内容库 `metadata.contents`） |
| 给星图首页配内容 | 频道页签 → channel-two-list → 点"飞冰星图"组下某频道 → channel-group-list「添加内容」→ 选素材或商品 → 素材 `catalogs` 追加该频道 |

## 五 · 与其它模块的分工

{cols: 24% auto}

| 模块 | 关系 |
|---|---|
| 00 应用壳 | 管理页 `newList` 入口；请求层 `{sellerId}` 替换；原 `getBackInfo/setBackInfo` 跨页内存传参，重构改为 query `id` + eventChannel |
| 01 公共组件 | `InfoPage`、`Table`、`Filter`、`CustomGridChecked`、`EchartsOptions/CustomEcharts`、`ImageUpload`、`Attachment`、原生 `describe/previewDescribe`、`ContactPlugin`、`BottomBtnGroup`、`compon/list/select-type-list`、`compon/tag/tag-select-list`、`compon/list/trends-list` |
| 60 门店 | 关联门店选择 `subpages/shop/shop-select-list?isBack=true` |
| 40 企业 / 50 任务 | 其 role-list / task-risk-list 复用本模块 `content-select-list`（原传入的 type 不命中、列表恒空；重构后改调 `picker?kind=catalog&catalogType=`，按类型真实取数） |
| 70 门店号设备 | equipment-group-list 复用 `content-select-listsc`（重构后改调 `picker?kind=material`）；`content-groupnrk-list` 卡片原误跳 `subpages/equipment/equipment-info`，重构改跳内容库详情 |
| 他模块 | `pages/subpackage/ai-tags`（AI 助手）、`pages/subpackage/tag/tag-group-list`（标签管理）、`compon/list/template-list`（类型管理）、`subpages/connect/connect-detail`（内容库码落地页） |

## 六 · 待确认与规划

只列产品 / 业务口径；技术缺陷的重构做法见原型第六节，合并清单见台账第一节。

- [[待确认: 门户三处"本月新增"、频道"活跃客户数"与折线图原为占位（写死 0、`[0..0]`、`[1,2,4,7,1,0,9]`），接哪个统计接口？建议默认：接口定前隐藏，只保留列表 total 得到的总数。]]
- [[待确认: 需求原文提到"发送到客户/群"，本模块源码无 sendChatMessage / shareToExternalContact，是否新增？建议默认：本期不新增，保留"转发小程序卡片"；如要做，归侧边栏模块。]]
- [[待确认: 渠道码（CJEWM_QDM）是否生成企微"联系我"活码？建议默认：不生成，保持普通附件型素材。]]
- [[规划: 32 页合并为 14 个原生页（台账第一节）；40/50/70 及他模块的选择页调用方同步改调 `picker`。]]
