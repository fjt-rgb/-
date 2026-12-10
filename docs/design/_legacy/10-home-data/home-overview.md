---
title: 首页 · 数据 · 管理 总览
subtitle: 自绘 TabBar 里三个 tab：首页（企业与员工概况）· 数据（按职位分层的运营看板）· 管理（新版九宫格入口）· 外加首页衍生页与本模块托管的日历/任务辅助页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/pages/index/components/activity-card-two/index.tsx, src/pages/index/components/activity-card-three/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, src/pages/data/index.tsx, src/pages/tool/index.tsx, src/config/let.ts, src/app.config.ts, taro-base/pages/data/index.tsx, taro-base/pages/data/components/**, taro-base/components/ConnectStatis/**, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/components/DataRanking/index.tsx, src/pages/subpackage/calendar/action-edit/index.tsx, src/pages/subpackage/calendar/action-record/index.tsx, src/pages/subpackage/calendar/action-detail/index.tsx]
---

> **一分钟读懂**
> **① 这个模块是什么** —— 企微内 `/pages/page-tabBar/index` 的三个 tab：**首页**（企业名片、互联活动卡、品牌数据、员工数据）、**数据**（飞冰/互联/企业/战区/个人/门店六种看板，按职位可见）、**管理**（新版 `newList` 四组 16 个入口）。三者都是被 TabBar 当**组件**内嵌渲染，不是独立页面。
> **② 给谁用** —— 企业微信里的员工：`ADMIN`（管理员）看到全部；`AREA_MANAGER`（区域经理）看战区与个人数据、管理 tab 的"线上客户网络"；`MANAGER` 及其他职位只看首页员工数据、个人/门店数据。
> **③ 能做什么** —— 看企业与本人客户数据、进入互联活动详情与服务指引、按维度看运营/门店/排行/任务看板、从管理 tab 进入各业务模块。
> **④ 不写什么** —— 管理 tab 各入口的落地页（归 20–90 模块）；版本开关机制本身（归 00）；老版本 `moduleList`（排除）。
> **⑤ 重构要点** —— 重构后 3 个原生页（我的、服务指引、新增动作）+ 3 个 Tab 组件；数据 tab 门店跳转原指未注册路由，重构改指 60 门店详情「数据」Tab、区域下钻改组件内；字段映射错直接改正；大量占位指标（互联卡/品牌图、飞冰/互联数据）待业主定接口，默认先隐藏。

## 一 · 定位与用户

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| **定位** | 企微员工进小程序后的"门面"三件套：首页=概况，数据=看板，管理=功能目录 |
| **宿主** | `/pages/page-tabBar/index`（自定义导航、开启下拉刷新）。三个 tab 内容由 `changeKey` 切换渲染 `<Index/> <Data/> <Manager/>` |
| **身份来源** | `getStaffInfo()` → `staffs` 列表首条的 `position`；`getSellerInfo()` → 当前企业（seller） |
| **用户·ADMIN** | 首页全部卡片；数据 tab 默认"企业数据"；管理 tab 四组全部可见；白名单企业还看到"版本切换" |
| **用户·AREA_MANAGER** | 首页仅员工数据；数据 tab 默认"战区数据"（可切个人）；管理 tab 仅"线上客户网络"中的客户/卡券/接龙 |
| **用户·MANAGER/其他** | 首页仅员工数据；数据 tab 默认"个人数据"（可切门店）；管理 tab 仅"线上客户网络·客户"（MANAGER），其他职位为空白 |
| **飞冰平台管理员** | seller=`wwa0eca081a49d28e9` 且 ADMIN，数据 tab 额外出现"飞冰数据" |

## 二 · 全景图

```
 page-tabBar（自绘底栏：首页 · 互联* · 客户 · 数据 · 管理）   *互联仅 ADMIN，归 20
 ├─ 首页 tab <Index/>
 │   ├─ 头像行 ─────────────▶ /pages/index/me/index（我的订单/兑换券 → 80）
 │   ├─ 企业卡「查看信息」(ADMIN) ▶ /subpages/customer/seller-detail（30/40）
 │   ├─ 互联活动卡 ×N (ADMIN) ─▶ connect-detail / connect-partners-school / connect-market / connect-report-list（20）
 │   │                        └▶ 服务指引条目 ▶ /pages/index/guide/index（本模块）
 │   ├─ 品牌数据卡 (ADMIN)
 │   ├─ 员工数据卡
 │   └─ 首次安装弹窗 ──────────▶ /subpages/connect/connect-edit?type=WECHAT_MOMENTS&init=true（20）
 ├─ 数据 tab <Data/> = taro-base/pages/data
 │   ├─ 飞冰数据（平台管理员）  ├─ 互联数据 ConnectStatis   ├─ 企业数据 PageCorp（基础/门店/排行/运营/任务）
 │   ├─ 战区数据 PageArea      ├─ 个人数据 PageOwner        └─ 门店数据 ShopDataInfo ─▶ 群详情（30）
 │   └─ 门店卡点击 ─▶ 原 /pages/subpackage/shop/shop-info（未注册）→ 重构 60 shop-detail?tab=data
 └─ 管理 tab <Manager/> newVersion → newList 四组 16 入口 ─▶ 20/30/40/50/60/70/80/90

 本模块托管的辅助页（由别的模块进入）
   上下游(20) › 模板计划 › plan-detail(PLAN_T35) ▶ /pages/subpackage/calendar/action-edit（新增动作）
   （清单内但新版不可达：enclosure-setting · subpacket registration-form-setting · subpacket shop-address）
   任务(50)/素材(90) › 附件 ▶ /star-maps/pages/task/addItem（重构归 50 attachment-item）
```

**读图要点**
1. 三个 tab 都不是独立页面：`pages/index/index`、`pages/data/index`、`pages/tool/index` 没有注册进 `app.config.ts`，只能经 TabBar 渲染；下拉刷新、触底由宿主页触发。
2. 管理 tab 只有在本地存储 `manager-version=newVersion` 时才渲染 `newList`，否则渲染老版 `moduleList`（不重构）。
3. 数据 tab 的六个看板按 `position` 与 seller 白名单裁剪，默认落点因职位不同而不同。

## 三 · 核心能力

{cols: 22% 46% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 企业名片与本人身份 | 企业名称、本人企微头像与姓名（open-data） | 首页 tab |
| 互联活动概况 | 每个已签约互联空间的伙伴数/商户数、服务指引前 5 条、商品采购/活跃补贴报备入口 | 首页 tab · 服务指引详情 |
| 品牌与员工数据 | 企业门店/客户/群数；本人客户总数与近 7/30 天新增、总量趋势 | 首页 tab |
| 我的 | 我的订单、我的兑换券入口 | /pages/index/me |
| 分层数据看板 | 平台/互联/企业/战区/个人/门店六类看板，含折线、柱状、饼图、排行、留存表 | 数据 tab |
| 门店与排行 | 门店列表（区域下钻、搜索、排序、类型）、门店/战区/员工排行、任务完成榜 | 数据 tab·企业/战区 |
| 功能目录（新版） | 管理和安全 · 组织和协同 · 线下零售网络 · 线上客户网络 四组宫格 | 管理 tab |
| 版本切换 | 白名单企业的 ADMIN 在新旧版之间切换并重启 | 管理 tab（机制见 00） |
| 计划动作（群发） | 为 PLAN_T35 计划新增群发动作：人群、类型、时间、文案、附件、重复规则 | action-edit |
| 任务辅助配置（清单内） | 附件配置、执行/报名表单项、门店地址三页新版不可达，不重构；素材/任务附件项 addItem 归 50 | — |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| 管理员早上看概况 | 进小程序 → 首页看企业卡与各互联活动卡 → 切"数据" tab，默认"企业数据·基础"看昨日新增、实时扫码曲线 |
| 区域经理看战区 | 数据 tab 默认"战区数据" → 顶部切换战区标签 → 客户数据/门店数据/门店排行/任务数据 |
| 店员看本人业绩 | 数据 tab 默认"个人数据" → 昨日/近7日/近30日 → 添加与流失、与客户聊天曲线 |
| 首次安装 | 首页弹"前去创建计划任务"→ 确认跳朋友圈计划编辑；跳过则只记录已初始化 |
| 进入业务功能 | 管理 tab → 点"门店""任务""客户"等宫格 → 进入对应模块首页 |
| 计划里加动作 | 上下游 › 模板计划详情（PLAN_T35）→ 新建 → 新增动作页填表 → 发布（写 fb 计划 + 建 mc 任务） |

## 五 · 与其它模块的分工

{cols: 18% auto}

| 模块 | 分工 |
|---|---|
| **00 应用壳** | TabBar 宿主、启动登录、`manager-version` 开关、`getCustomList`/`appletCustom` 定制、`isQy` |
| **01 公共组件** | Card、Empty、EchartsOptions、CustomEcharts/ec-canvas、Filter、CitySelector、ImageUpload、SubmitButton、contactPlugin、taro3-table |
| **20 互联/上下游** | 互联 tab、connect-* 页、上下游 `/subpages/stream`、plan-detail（action-edit 的唯一新版入口） |
| **30 客户** | 客户 tab、`/subpages/customer/*`（seller-detail、user-detail）、群详情 |
| **40 企业管理** | 企业管理、安全中心、标签中心、商务中心 |
| **50 任务** | `/subpages/task/*`；表单项设置、门店地址、附件项编辑（addItem → attachment-item）均由 50 实现 |
| **60 铺位/门店** | 铺位、门店；数据 tab 门店卡跳 `/subpages/shop/shop-detail/index?tab=data` |
| **70 门店号/设备** | 门店号、设备 |
| **80 商品/交易/卡券/接龙** | 商品、交易、卡券、接龙；"我的订单/兑换券" |
| **90 素材** | 素材入口；star-maps addItem 由 90 的文案创建页进入 |

## 六 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| H1 | [[待确认: 占位/写死指标（首页互联卡与品牌数据图表、门店数/采购业绩；飞冰数据、互联数据、企业·收入统计等）接哪个接口还是先隐藏。建议默认：先隐藏]] |
| H2 | [[待确认: 日历 action-record / action-detail 是否恢复入口。建议默认：不恢复]] |
| H3 | [[待确认: 新版管理 tab 是否支持 `appletCustom` 定制裁剪 newList。建议默认：不裁剪]] |
| — | [[规划: 非白名单企业若本地残留 `manager-version=newVersion` 也会看到 newList，但看不到"版本切换"——由 00 决定是否在启动时校正]] |
