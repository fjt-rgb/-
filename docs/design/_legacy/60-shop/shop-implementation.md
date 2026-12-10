---
title: 铺位 · 门店 · 实施台账
subtitle: 42 页清单逐页核实（详写 32 · 排除 10 · 清单外 6）· 重构后合并为 18 个原生页 · 组件替代 · 风险 · 排除项
audience: internal
state: 草案
updated: 2026-12-09
sources: [docs/design/99-appendix/page-lists/mod-60-shop.txt, src/app.config.ts, src/pages/tool/index.tsx, src/subpages/shop/**, src/subpages/poi/**, src/pages/subpackage/place/**, src/subpages/ip/ip-all-list/index.tsx, src/subpages/ip/index.tsx, src/store/Ip/actions/submitIpFormAction.ts, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/robot/index.tsx, src/pages/subpackage/automation/index.tsx, src/pages/subpackage/media/index.tsx, src/star-maps/subpages/team/management/sore-list/index.tsx, taro-base/pages/shop/**, taro-base/services/sc/shop.ts, taro-base/services/sc/poi.ts]
---

> **一分钟读懂**
> **① 清单怎么核的** —— `mod-60-shop.txt` 的 42 页逐页追入口：从管理页 `newList`「铺位」「门店」出发，加上标签中心、门店号、客户群三个跨模块入口；入口全在注释里、只在 `moduleList`/未注册分包里、或只被同组排除页引用的，列为排除。
> **② 结果** —— 详写 32 页（门店 21、铺位 11），排除 10 页；另有 6 个注册或存在但不在清单的门店页一并排除。重构后合并为 18 个原生页。
> **③ 最大风险** —— 门店"五套归类"的合并写回；编辑门店依赖的 `getWithSellerId` 不存在（重构改 `GET /shops/{id}`）；选择页/归类页合并后，70、30 模块的调用方要同步改路由。
> **④ 重构状态** —— 全部"未开始"。
> **⑤ 什么算完** —— 18 个原生页上线、原型每节"重构调整"全部落实、架构接口表每行有对应调用、末节待确认清零。
>
> 总览见 [铺位·门店 总览](shop-overview.md)，合同见 [铺位·门店 架构](shop-architecture.md)，界面见 [铺位·门店 原型](shop-prototype.md)。

## 一 · 页面清单与状态

{cols: 30% 14% 10% 7% 9% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| `subpages/shop/index` | 门店 | 是 | M | 未开始 | 保留；共用 info-page |
| `subpages/shop/shop-list/index` | 门店列表 | 是 | L | 未开始 | 保留 |
| `subpages/shop/shop-detail/index` | 门店详情 | 是 | L | 未开始 | 保留；并入 shop-info |
| `subpages/shop/shop-edit/index` | 创建/编辑门店 | 是 | L | 未开始 | 保留 |
| `subpages/shop/shop-staff-list/index` | 门店成员 | 是 | M | 未开始 | 保留 |
| `subpages/shop/shop-money-list/index` | 第三方平台绑定 | 是 | S | 未开始 | 保留 |
| `subpages/shop/defined-tag-list/index` | 门店管理架构/分组管理 | 是 | L | 未开始 | → `classify`（kind=org/group） |
| `subpages/shop/defined-shopTag-list/index` | 门店分组管理（编辑页选择） | 是 | M | 不重构 | 删除（选择结果原本无效，分组统一为 CUSTOM_TAG） |
| `subpages/shop/group-select-list/index` | 分组列表 | 是 | S | 未开始 | → `picker`（kind=shopGroup） |
| `subpages/shop/shop-select-list/index` | 选择门店 | 是 | M | 未开始 | → `picker`（kind=shop） |
| `subpages/shop/shop-city-list/index` | 城市架构 | 是 | S | 未开始 | 保留 |
| `subpages/shop/shop-grid-list/index` | 门店网格列表 | 是 | M | 未开始 | → `classify`（kind=grid） |
| `subpages/shop/shop-grid-select-list/index` | 选择门店（网格） | 是 | S | 未开始 | → `picker`（kind=shop） |
| `subpages/shop/shop-group-configuration/index` | 裂变群链接列表 | 是 | M | 未开始 | 保留 |
| `subpages/shop/shop-group-setup/index` | 创建/编辑裂变群链接 | 是 | S | 未开始 | 保留 |
| `subpages/shop/shop-select-configuration/index` | 选择裂变群链接 | 是（30 模块） | S | 未开始 | → `picker`（kind=joinWay） |
| `subpages/shop/shop-tag-info/index` | 门店标签管理 | 是（标签中心） | M | 未开始 | 保留；路由统一小写 |
| `subpages/shop/shop-info/index` | 门店详情（数据版） | 是 | L | 不重构 | 并入 shop-detail「数据」Tab |
| `subpages/shop/shop-checked/index` | 门店组 | 是（70 模块） | S | 未开始 | → `picker`（kind=shop） |
| `subpages/shop/group-tag-list/index` | 网格列表 | 是（铺位·授权卡） | S | 未开始 | 保留，去留随"授权"口径 |
| `subpages/shop/tag-detail/index` | 网格详情 | 是 | M | 未开始 | 保留，去留随"授权"口径 |
| `subpages/poi/index` | 点位（铺位首页） | 是 | M | 未开始 | 保留；共用 info-page |
| `subpages/poi/poi-list/index` | 点位列表 | 是 | M | 未开始 | → `poi/list`（kind=poi） |
| `subpages/poi/poi-detail/index` | 点位详情 | 是 | L | 未开始 | → `poi/detail`（kind=poi） |
| `subpages/poi/poi-edit/index` | 新增点位 | 是 | L | 未开始 | → `poi/form`（kind=poi） |
| `subpages/poi/radio-list/index` | 单选列表 | 是 | S | 未开始 | → `picker`（kind=shop, single） |
| `subpages/poi/pob-list/index` | 商业体列表 | 是 | M | 未开始 | → `poi/list`（kind=pob） |
| `subpages/poi/pob-detail/index` | 商业体详情 | 是 | M | 未开始 | → `poi/detail`（kind=pob） |
| `subpages/poi/pob-from/index` | 新增商业体 | 是 | M | 未开始 | → `poi/form`（kind=pob） |
| `subpages/poi/cert-from/index` | 新增授权 | 是 | S | 不重构 | 副本删除；授权表单待口径（五·U5） |
| `subpages/poi/template-group-list/index` | 点位/商业体分组 | 是 | M | 未开始 | → `classify`（kind=poiGroup/pobGroup） |
| `subpages/poi/template-select-list/index` | 选择点位/商业体 | 是 | S | 未开始 | → `picker`（kind=poi/pob） |
| `pages/subpackage/place/place-list/index` | 门店号列表 | 否 | — | 不重构 | 见四·排除项 |
| `pages/subpackage/place/place-edit/index` | 门店号编辑 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-template-edit/index` | 模板编辑 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-rule/index` | 配置使用范围和管理规则 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-rule-edit/index` | 设置管理规则 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-event-list/index` | 门店动态 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-ranking/index` | 门店排行 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-task-ranking/index` | 门店任务排行 | 否 | — | 不重构 | 见四 |
| `subpages/shop/definedtag-info/index` | 战区详情 | 否 | — | 不重构 | 见四 |
| `subpages/shop/shop-group-list/index` | 门店分组 | 否 | — | 不重构 | 见四 |

**重构后原生页（18）**：`subpages/shop/` index · shop-list · shop-detail · shop-edit · shop-staff-list · shop-money-list · classify · picker · shop-city-list · shop-group-configuration · shop-group-setup · shop-tag-info · group-tag-list · tag-detail；`subpages/poi/` index · list · detail · form。

## 二 · 组件依赖与原生替代

{cols: 26% 30% auto}

| 原组件 | 原生替代 | 说明 |
|---|---|---|
| `InfoPage`（taro-base） | 自建 `info-page` 组件 | 自定义导航（胶囊对齐）、头卡、主功能按钮、多 slot 按 Tab 切换、底部图片 Tab、小程序码浮层（`/xc/v1/miniapps/{appId}/qr-codes/unlimit` + `wx.saveImageToPhotosAlbum`）；01 模块统一提供 |
| `EchartsOptions` + `CustomEcharts` + `ec-canvas` | `segmented` 小组件 + echarts-for-weixin（裁剪版，放分包） | 折线、24h 三线 |
| `AtCalendar`（多选） | 自建区间日历 | 仅在接口支持区间后启用 |
| `Table`（批量栏） | 自建 `list-card` + `batch-bar` | 勾选态、底部固定操作 |
| `Filter` | 自建搜索排序条 | — |
| `CustomGrid` / `CustomGridChecked` | 自建宫格（单选下钻 / 多选） | — |
| `ContactPlugin` / `contactPlugin` | 保留原生插件 `/taro-base/contactPlugin/index`（企微 open-data） | 01 统一 |
| `ImageUpload` / `SubmitButton` / `BottomBtnGroup` | 01 提供的上传组件与底部按钮 | — |
| `AtTabs` / `AtTabBar` / `AtTag` | 自建 tabs / segmented | — |
| `AtActionSheet` | `wx.showActionSheet`（危险项另用 `wx.showModal` 二次确认） | — |
| `AtModal`（含输入） | 自建 `input-modal` | 新建/改名节点、三方 Code、网格名 |
| `AtFloatLayout` / `AtDrawer` | 自建底部弹层 / 侧滑层 | — |
| `AtIndexes` | 自建索引列表（`scroll-into-view` + 字母条） | 城市架构 |
| `AtSearchBar` / `AtCheckbox` / `AtRadio` / `AtSwitch` / `AtTextarea` | 原生 `input` / `checkbox-group` / `radio-group` / `switch` / `textarea` | — |
| `compon/list/select-type-list` | 01 的选类型页，参数经 eventChannel | 不再用 `setBackInfo` |
| `compon/tag/tag-select-list` | 01 的选标签页 | 事件名保持 `finishTagSelectList` 或统一为 `picked` |
| `TabBase`（data corp-tab） | 门店详情"数据·基础"自建统计卡 | 合并 shop-info 的数据卡 |
| `chooseLocation` + `getLocationCode` | `wx.chooseLocation` + 后端逆地址解析代理 | 需 `requiredPrivateInfos`；前端不放腾讯位置服务 key |
| `selectEnterpriseContact` | `wx.qy.selectEnterpriseContact`（多选，传 id 数组） | 仅企微 |
| 新增：`shopClassify` 工具 | `utils/shopClassify.js` | 读写门店五类归类的唯一入口 |
| 新增：`picker` / `classify` 页 | 本模块 | 见原型第四节合并方案 |

## 三 · 风险与难点

{cols: 26% 40% auto}

| 风险 | 说明 | 应对 |
|---|---|---|
| 五套归类合并写回 | `tags` 中 SHOP_TAG / 架构 grade / GROUP_TAG 混存，`customTags`、`metadata.shopGridId` 各一处；原代码多处丢失其他类 | `shopClassify.merge`；每次 PUT 前取全量；对每种操作写合并单测 |
| `tags[]` 元素结构不一 | 有的写 `{eid,code,icon,name,metadata}`，有的写整 tag 对象 | 按后端口径统一（架构八·Q3） |
| 编辑门店取详情接口 | `getWithSellerId` 不存在 | 改 `GET /shops/{id}` 带 `sellerId`，真机验证跨企业门店 |
| 激活码核销 | 建店前先 `PUT /coupons/{id}/activate/sellers/{sellerId}`，若建店失败激活码已被消耗 | 核销与建店顺序保持；失败时提示联系管理员，或请后端提供一体化建店接口（列为接口改进，非产品口径） |
| 跨模块调用方改路由 | 70 `ip-all-list` 调 `shop-checked`、30 `groupchat-list` 调 `shop-select-configuration`、多处调 `shop-select-list`（素材、任务、设备、优惠券等模块） | `picker` 落地后同步通知 30/50/70/90 等模块；过渡期可保留旧路由做 `redirectTo` 转发 |
| 页内多级下钻 | 原选择模式靠 `navigateBack(level)` 跨级回传 | 改为页内下钻 + 面包屑，单级返回 |
| 地图/定位合规 | `wx.chooseLocation` 需隐私声明；逆解析 key 不能放前端 | 后端代理逆地址解析；`app.json` 保留 `requiredPrivateInfos` |
| 统计占位 | 活跃门店数、网格员工/好友数、点位折线、商业体折线、任务页签均为占位或错数据 | 业主定接口前隐藏或标"—"（五·U3） |
| 企微依赖 | 选人、姓名显示仅企微可用 | 非企微环境给出提示页 |
| 包体 | echarts 在两个分包重复 | 抽一个共享图表分包或分包异步化 |

## 四 · 排除项

{cols: 30% auto}

| 页面 | 理由 |
|---|---|
| `pages/subpackage/place/place-list/index` | 新版无入口：门店列表「门店号」、门店号首页、门店号提交成功都跳 `ip-all-list?redirectUrl=…place-list`，但 `ip-all-list` 只读 `code`、`shopId`，不消费 `redirectUrl`。功能（门店号/桌台/支付码列表、预览/下载桌贴、编辑/复制/删除、批量下载、批量修改）由 70 模块 `ip-all-list` 覆盖 |
| `pages/subpackage/place/place-edit/index` | 仅被 place-list 打开；门店号表单由 70 模块 `ip-edit` 覆盖 |
| `subpages/shop/shop-template-edit/index` | 入口只在门店首页未渲染的 `shopOperationList`，以及 robot/automation/media/channel/purchase/marketing 首页（robot、automation 在 `newList` 中已注释，其余不在 newList） |
| `subpages/shop/shop-rule/index` | 入口全部注释（门店首页 menuList、tag-info、task-day-monents、robot、automation、tag/index） |
| `subpages/shop/shop-rule-edit/index` | 只被 shop-rule 打开 |
| `subpages/shop/shop-event-list/index` | 唯一入口在门店首页注释块（"门店动态 查看全部"），新版改用 `compon/list/trends-list` |
| `subpages/shop/shop-ranking/index` | 只被 `star-maps/subpages/team/management/sore-list` 与自身引用；`star-maps/subpages` 分包在 app.config 中已注释；customer/seller-detail 中的引用已注释 |
| `subpages/shop/shop-task-ranking/index` | 同上 |
| `subpages/shop/definedtag-info/index` | 只被 shop-ranking / shop-task-ranking（taro-base 页面包装）引用 |
| `subpages/shop/shop-group-list/index` | 门店首页菜单中对应 url 已注释（改为 defined-tag-list?type=CUSTOM_TAG） |
| 清单外：`group-tag-info`（目录 `group-tag-Info`）、`group-tag-edit` | 已注册，但只互相引用，无外部入口 |
| 清单外：`defined-couponCode-list` | 已注册，无任何引用 |
| 清单外：`shop-select-option` | 已注册，无任何引用 |
| 清单外：`shop-ip` | 已注册，管理页入口已注释 |
| 清单外：`shop-grid-detail` | 目录存在、未注册、无引用 |
| taro-base `pages/shop/*`（shop-info、shop-info_1、shop-list_1、shop-ranking_1、shop-data-info） | 新版无引用；`shop-ranking`、`shop-task-ranking`、`definedtag-info` 只被上述排除页包装 |

## 五 · 待确认与规划

{cols: 8% auto}

| # | 内容 |
|---|---|
| U2 | [[待确认: 门店列表"一店一群"的产品含义（原拿 `metadata.custom.eid` 当电话拨打）]] |
| U3 | [[待确认: 占位指标接哪个统计接口：门店首页"活跃门店数"、网格员工数/好友数、点位与商业体折线、门店详情"任务"页签入参]] |
| U4 | [[待确认: 门店类型模板的自定义字段（`control_list`）是否在建店表单渲染并保存]] |
| U5 | [[待确认: "授权"产品口径——接 `/certs` 独立对象并新建授权表单，还是隐藏授权 Tab（连带 group-tag-list、tag-detail 去留）]] |
| U6 | [[待确认: 门店号列表（place-list/place-edit）在新版是否确实由 70 模块 `ip-all-list` 完全替代]] |
| U7 | [[待确认: 入口命名统一为"铺位"还是"点位"]] |
