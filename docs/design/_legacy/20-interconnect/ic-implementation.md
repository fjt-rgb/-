---
title: 互联 · 联盟 · 上下游 实施台账
subtitle: 模块 20 · 前缀 ic · 26 个新版可达界面 → 重构后 21 个原生页 + 1 个 Tab 组件 · 组件替代 · 风险与重构处理 · 排除项
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/space/index.tsx, src/pages/tool/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/components/ConnectList/index.tsx, src/pages/subpackage/success/index.tsx, src/constants/typeList.ts, src/subpages/union/union-add/index.tsx, src/subpages/connect/*/index.tsx, src/subpages/stream/*/index.tsx, config/index.js]
---

> **一分钟读懂**
> **① 规模** —— 新版可达 26 个界面：互联组件 1 · union 1 · connect 13 · stream 11；复杂度 L 6 个、M 10 个、S 10 个。
> **② 重构后** —— 同功能多套页合并：伙伴/客户管理合一、两套两级分组页合一、两套选择页合一、联盟/上下游表单合一 → **21 个原生页 + 1 个 Tab 组件**。
> **③ 先做什么** —— 互联组件 + space-form（TabBar 直达）→ stream 中枢/列表/详情 → connect-detail 及子页。
> **④ 最大风险** —— 联盟与上下游共用 `spaces`；合作计划身份判定；报备跨 sc/cc 两套服务；回传/字段缺陷多（重构直接修，见三）。
> **⑤ 什么算完** —— 21 个原生页上线、原型每节"重构调整"全部落实、架构接口表每行有对应调用、末节待确认清零。

## 一 · 页面清单与状态

{cols: 30% 12% 9% 7% 9% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| `pages/space`（page-tabBar 内嵌组件） | 互联 | 是（ADMIN） | L | 未开始 | Tab 组件 `ic-space` |
| `subpages/union/union-add/index` | 添加{typeName} | 是 | M | 未开始 | → `stream/space-form`（kind=union） |
| `subpages/connect/connect-detail/index` | 合作计划详情 | 是（首页卡/码） | L | 未开始 | 保留 |
| `subpages/connect/connect-edit/index` | 新建合作计划 | 是（首启/详情） | L | 未开始 | 保留 |
| `subpages/connect/connect-introduce/index` | 合作计划 | 是 | S | 未开始 | 保留 |
| `subpages/connect/connect-data-radar/index` | 数据雷达 | 是（owner） | S | 未开始 | 保留，去留随占位口径（五·Q2） |
| `subpages/connect/connect-partners-list/index` | 伙伴管理 | 是 | S | 未开始 | → `connect/member-list`（kind=partner） |
| `subpages/connect/connect-customer-list/index` | 客户管理 | 是 | S | 未开始 | → `connect/member-list`（kind=customer） |
| `subpages/connect/connect-apply-list/index` | 申请列表 | 是（owner） | S | 未开始 | 保留 |
| `subpages/connect/connect-partners-school/index` | 伙伴学院 | 是 | S | 未开始 | 保留 |
| `subpages/connect/connect-market/index` | 商品采购 | 是 | S | 未开始 | 保留 |
| `subpages/connect/connect-report-list/index` | 报备列表 | 是（CONNECTID） | S | 未开始 | 保留 |
| `subpages/connect/connect-report-edit/index` | 活跃补贴报备 | 是 | L | 未开始 | 保留 |
| `subpages/connect/connect-investment/index` | 招商计划 | 是（owner） | S | 未开始 | 保留 |
| `subpages/connect/connect-plan/index` | 招商计划 | 是 | M | 未开始 | 保留 |
| `subpages/stream/index` | 团队（上下游中枢） | 是（ADMIN） | L | 未开始 | 保留 |
| `subpages/stream/stream-list/index` | 上下游列表 | 是 | M | 未开始 | 保留 |
| `subpages/stream/stream-detail/index` | 上下游详情 | 是 | L | 未开始 | 保留 |
| `subpages/stream/stream-add/index` | 添加上下游 | 是 | M | 未开始 | → `stream/space-form`（kind=stream） |
| `subpages/stream/group-select-list/index` | 分组列表 | 是 | S | 未开始 | → `stream/picker`（kind=streamGroup, single） |
| `subpages/stream/stream-group-list/index` | 上下游分组 | 是 | M | 未开始 | → `stream/group-list`（kind=stream） |
| `subpages/stream/template-select-list/index` | 选择上下游/商户 | 是 | M | 未开始 | → `stream/picker`（kind=stream/seller, multi） |
| `subpages/stream/stream-seller-list/index` | 商家列表 | 是 | M | 未开始 | 保留；支持 `parentId` |
| `subpages/stream/stream-seller-detail/index` | 商家详情 | 是 | M | 未开始 | 保留 |
| `subpages/stream/pos-add/index` | 添加商家 | 是 | M | 未开始 | 保留 |
| `subpages/stream/template-group-list-merchant/index` | 商家分组 | 是 | M | 未开始 | → `stream/group-list`（kind=merchant） |

注：页面清单 `mod-20-interconnect.txt` 把 connect-list、clue、development、content、growth-manage、permission-manage 及 stream-type、seller-type、staff-select-list、stream-select-list、merchant-select-list 记为可达，逐页核实后均无活入口（见第四节）。`template-group-list`、`stream-staff-list`、`seller-add` 已注册但不在清单中，也无入口。

**重构后原生页（21）**：`subpages/connect/` connect-detail · connect-edit · connect-introduce · connect-data-radar · member-list · connect-apply-list · connect-partners-school · connect-market · connect-report-list · connect-report-edit · connect-investment · connect-plan（12）；`subpages/stream/` index · stream-list · stream-detail · space-form · group-list · picker · stream-seller-list · stream-seller-detail · pos-add（9）。另 Tab 组件 `ic-space` 挂 00 的 Tab 壳。若业主定隐藏数据雷达（Q2），为 20 页。

**合并方案**

{cols: 34% 26% auto}

| 原页面 | 重构后 | 参数 / 说明 |
|---|---|---|
| union-add · stream-add | `stream/space-form` | `kind=union|stream`；都写 `spaces`；union 隐藏上游/分组/期望人数，stream 隐藏联盟类型 |
| connect-partners-list · connect-customer-list | `connect/member-list` | `kind=partner|customer`；只换字段映射 |
| stream-group-list · template-group-list-merchant | `stream/group-list` | `kind=stream|merchant`；`level=1|2`；L2 卡片按 kind 用上下游卡或商家卡 |
| group-select-list · template-select-list | `stream/picker` | `kind=streamGroup|stream|seller` · `mode=single|multi` · `selected=ids`；回传统一 `picked{added,removed,items}` |

## 二 · 组件依赖与原生替代

{cols: 28% 22% auto}

| Taro / 自研组件 | 使用页面 | 原生替代 |
|---|---|---|
| taro-ui `AtTabs` / `AtTabsPane` | space · space-form · pos-add · connect-market | 01 `tabs`（横向/竖向），pane 用 `wx:if` |
| taro-base `AtTab`（AtTag 胶囊） | space（联盟 tab）| 01 `seg-tags` |
| taro-ui `AtList/AtListItem` | space（合作品牌）· connect 多页 | 01 `list-item` |
| taro-ui `AtActionSheet` | stream-list · stream-detail · group-list · picker | `wx.showActionSheet`（危险项再 `wx.showModal` 确认） |
| taro-ui `AtFloatLayout` · `AtDrawer` · `AtModal` | connect-detail/edit/report-edit · stream/index · stream-detail · group-list | 01 底部弹层 / 右抽屉 / 01 `input-modal` |
| taro-ui `AtCalendar` | stream/index · stream-detail | 01 区间日历 |
| taro-ui `AtSteps` | connect-report-edit · connect-plan | 自建 `steps` |
| taro-ui `AtSearchBar` · `AtTag` · `AtAvatar` · `AtButton` · `AtInput` | 多页 | 原生 `input` / `image` / `button` + 样式 |
| taro-base `InfoPage` | stream/index · stream-detail · stream-seller-detail | 01 `info-page` |
| taro-base `Filter` · `Table` · `Empty` · `LookBtn` · `Trends` · `Stage` · `EchartsOptions` · `CustomEcharts` · `CustomGridChecked` · `DocHeader` · `ImageUpload` · `SubmitButton` · `Card` · `ConnectStatis` | 多页 | 01 原生版本；图表 `ec-canvas`（放分包） |
| `src/components/BottomBtnGroup` · `Upload` · `ProductList` · `Describe/exhibition` | space-form · pos-add · connect-edit · connect-market · connect-introduce | 01 或本模块自建 |
| 原生 `describe` · `ec-canvas` · 企微 `contactPlugin` | connect-edit · stream · 多页 | 直接 `usingComponents` |
| `Alliance` | space | `ic-alliance-card` |
| `setBackInfo`（内存全局对象） | stream/index · stream-list | `wx.navigateTo({events})` + eventChannel，不用 globalData |

## 三 · 风险与难点

{cols: 22% 34% auto}

| 风险 / 原缺陷 | 原行为 | 重构处理 |
|---|---|---|
| Tab 组件依赖宿主 | 下拉刷新、导航栏颜色、ADMIN 显隐依赖 page-tabBar | 与 00 约定：宿主转发 `onPullDownRefresh`/`onReachBottom`；组件用 `pageLifetimes.show` 自刷新 |
| 联盟与上下游混排 | 共用 `spaces`，上下游列表 `notTypes` 被注释，联盟混入上下游列表 | 上下游列表/中枢总数/选择页带 `notTypes=<五种联盟类型>`；后端若不支持该参数，前端按 `metadata.isUnion==='yes'` 过滤（后端确认） |
| 联盟"我发起/我参与"过滤 | 按 `creatorId/memberId` 过滤，但创建时未写 creatorId | space-form 创建联盟时写 `creatorId=当前员工 userid`；后端是否按该字段过滤需后端确认 |
| 回传与字段缺陷 | 详情选择已有商户添加不落库；商家分组添加/移除失效；pos-add 标签丢失；"不选择分组"写入 `{id:undefined}` | 统一 `picker` + `picked` 事件；添加按并集写回 actors；标签写 `metadata.tags`；不选分组写 `catalogs: []`（见原型第六节） |
| 合作计划身份判定 | 四种身份 × 三种 joinStage，依赖 `scene` 解析 | 抽 `behaviors/connect-identity`，单测 12 种组合 |
| 报备跨两套服务 | 写走 `/sc/v1/.../contents`，读与状态走 `/cc/v1/contents`；写死 CONNECTID/CORPID | 按现有接口合同保留路径，封装为一个 `reportService`；常量集中 `config/whitelist.js` |
| 招商计划整数组回写 | 整个 `planV` 数组覆盖写，并发会互相覆盖；提交前固定等 2s | 提交前重新 GET 最新 `planV`，按 `code` 合并本项后写回；去掉 2s 等待改按钮 loading |
| 联盟入口卡嵌套 | 换量/城市小卡嵌在星图大卡里，一次点击两次跳转 | 五张卡各自独立点击区（不嵌套），一次点击一次跳转 |
| 分页 | 模块变量做游标，组件多次挂载共享；互联三个列表无触底 | 游标放组件实例字段，`attached` 重置；三个列表都接触底分页 |
| 占位数据 | 企业主页写死；数据雷达全静态；中枢 1000 人/伙伴总数/活跃写死；详情折线写死 | 业主定口径前隐藏（五·Q1、Q2） |
| 默认封面在测试域名 | `web-scrm-test.feibing.tech/.../default_banner.jpeg` | 换本地占位图 |
| 包体 | echarts 在 stream、data-radar 两处 | 与 10 共用一个图表分包 |

## 四 · 排除项

{cols: 36% auto}

| 路由/入口 | 理由 |
|---|---|
| 互联老版本分支（tab 我的/推荐/发现、扫码 `scanCode`、`components/ConnectList`） | 仅 `version === 'oldVersion'` 渲染 |
| 管理页 moduleList 的"上下游"`/subpages/stream/index` 老入口 | 老版本列表；新版同路由由 newList 提供，页面照写 |
| `pages/subpackage/updowngroup/*`（10 个路由）· `updowngroup-new/*`（3 个） | app.config 注册行已注释、目录不存在；老入口注释；`updownTypeList` 无引用 |
| `subpages/connect/connect-list/index` | 唯一入口 `pages/subpackage/success?type=connect`，全项目无跳转到 type=connect |
| `subpages/connect/connect-clue/index` · `connect-development/index` · `connect-growth-manage/index` · `connect-permission-manage/index` | connect-detail 功能格已注释；后两者仅"开发中~"空页 |
| `subpages/connect/connect-content/index` | 仅从 connect-development 进入（其本身不可达） |
| `subpages/connect/connect-inviter/index` | 空壳，未注册，无引用 |
| `subpages/connect/connect-channel/index` | 不存在、未注册，引用已注释 |
| stream-detail 指向 connect-customer-list / connect-investment / connect-plan / connect-introduce / connect-data-radar 的入口 | 均在注释块中（这些页面仍经 connect-detail 可达） |
| `subpages/stream/stream-type/index` · `seller-type/index` | 入口仅在注释中 |
| `subpages/stream/staff-select-list/index` · `stream-select-list/index` | 入口在注释块中 |
| `subpages/stream/merchant-select-list/index` | 入口注释，文件头注明"无用页面 废弃" |
| `subpages/stream/template-group-list/index` · `stream-staff-list/index` · `seller-add/index` | 已注册但无任何外部入口 |
| `subpages/stream/pos-add-old/index` | 未注册、无入口 |
| `pages/space/Components/Content`（合作广场专题卡） | 调用处已注释，数据为写死 `contentList` |
| union-add 的 `id`（编辑商家 `seller.put`）/ `parentId`（`addCompany`）分支、分组 Picker 与其 MERCHANT_GROUP 请求 | 新版入口只传 type/typeName；Picker 已注释 |
| `template-group-list-merchant?type=PLAN` 分支 | 新版只以 MERCHANT_GROUP 进入 |
| `/subpages/merchants/*` 跳转 | 分包不存在；商家详情关联项重构为只读不可点 |
| 以上 16 个无活入口路由的原生注册 | 不注册；历史小程序码只指向 `connect-detail`（保留） |

## 五 · 待确认与规划

{cols: 6% auto}

| # | 项 |
|---|---|
| Q1 | [[待确认: 互联 › 企业主页三子 tab 写死"上海飞冰科技"数据，"查看详情"写死企业 `wwa0eca081a49d28e9`——改成当前企业还是保留。建议默认：改成当前企业（企业介绍取 `getSellerInfo()`，查看详情跳当前 seller；合作品牌、联系方式无数据源则隐藏这两个子 tab）]] |
| Q2 | [[待确认: 占位指标接哪个接口或先隐藏——数据雷达整页（同 10 的互联数据组件）、上下游中枢"共有合作伙伴/成员 1000 人""伙伴总数""活跃"、上下游详情"上下游数据"折线、商家详情"跟进记录"。建议默认：先隐藏（数据雷达入口一并隐藏）]] |
| Q3 | [[待确认: 上下游详情头部二维码原把上下游 id 当合作计划 id 生成 connect-detail 码，扫码后应落到哪里。建议默认：先隐藏该二维码，待定落地页（如"申请加入上下游"）后再开]] |
| — | [[规划: 联盟卡详情页、联盟编辑/解散能力（源码无，需产品给出）]] |
