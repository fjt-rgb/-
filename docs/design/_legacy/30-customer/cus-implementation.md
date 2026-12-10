---
title: 客户 · 实施台账
subtitle: 28 个重构单元（27 路由 + 1 tab 组件）· 重构后合并为 22 个原生页 + 1 个 tab 组件 · 组件替代 · 风险与重构处理 · 17 项排除
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/pages/page-tabBar/index.tsx, src/subpages/customer/*, src/pages/customer/*, src/pages/subpackage/groupchat/*, src/pages/subpackage/employee/employee-list/index.tsx, src/pages/subpackage/order/*, src/pages/subpackage/coupon/*, src/pages/subpackage/market/*, taro-base/pages/customer/*, taro-base/pages/groupchat/groupchat-detail/index.tsx, taro-base/components/*, taro-base/utils/wx.ts]
---

> **一分钟读懂**
> **① 重构多少** —— 28 个单元：`subpages/customer` 16 页 + `pages/subpackage` 9 页 + 2 个 re-export 页（user-detail、seller-detail）+ 客户 tab 内嵌组件。重构后合并为 **22 个原生页 + 1 个 tab 组件**（两套画像、两套客户列表、两套群详情、两个记录列表、群列表与选择页各合为一）。
> **② 难点** —— 企微 JSSDK（建/开服务群、通讯录选人、侧边栏）、InfoPage/Table 等公共壳、ec-canvas 图表、SCRM 代理字符串解析、合并页后跨模块调用方改路由。
> **③ 当前状态** —— 全部"未开始"。
> **④ 排除** —— 老版本入口、孤儿页、注释掉的注册、未注册根目录共 17 项。
> **⑤ 什么算完** —— 22 个原生页上线、原型第六节"重构后行为"全部落实、架构接口表每行有对应调用、末节待确认清零。先做公共壳与 `scrm.call` 封装，再做管理链（枢纽 → 列表 → 合并画像），最后 tab 链与普通微信分支。

## 一 · 页面清单与状态

{cols: 30% 12% 9% 7% 8% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| （tab 组件）`taro-base/pages/customer/customer-list` | 客户 tab | 是 | L | 未开始 | 共用 `customer-list` 组件（scope=tab） |
| `subpages/customer/user-detail/index` | 客户画像（旧） | 是 | L | 未开始 | → 合并画像 `user-detail` |
| `subpages/customer/seller-detail/index` | 商户详情 | 是 | L | 未开始 | 保留 |
| `subpages/customer/index` | 客户 | 是 | L | 未开始 | 保留 |
| `subpages/customer/customer-list/index` | 客户列表 | 是 | L | 未开始 | 保留；共用 `customer-list` 组件（scope=manage） |
| `subpages/customer/user-detail-new/index` | 客户画像 | 是 | L | 未开始 | → 合并画像 `user-detail`（以本页为底） |
| `subpages/customer/customer-field/index` | 客户详情 | 是 | M | 未开始 | 保留 |
| `subpages/customer/follower-list/index` | 跟进团队 | 是 | S | 未开始 | 保留 |
| `subpages/customer/customer-followup/index` | 添加跟进 | 是 | M | 未开始 | 保留 |
| `subpages/customer/user-detail-event-list/index` | 跟进记录 | 是 | S | 未开始 | → `record-list`（kind=event） |
| `subpages/customer/user-detail-activity-list/index` | 活动列表 | 是 | S | 未开始 | → `record-list`（kind=activity） |
| `subpages/customer/clientele/index` | 群聊列表 | 是 | M | 未开始 | 保留；兼选择模式（mode=pick） |
| `subpages/customer/groupchat-detail/index` | 客户群详情 | 是 | M | 未开始 | 保留；并入群人数、群画像 |
| `subpages/customer/customer-base/index` | 群人数列表 | 是 | S | 未开始 | → `groupchat-detail` 成员页签 |
| `subpages/customer/inspection-template-list/index` | 客户群群发 | 是 | S | 未开始 | 保留 |
| `subpages/customer/customer-edit/index` | 设置群发 | 是 | S | 未开始 | 保留 |
| `subpages/customer/clientele-group-list/index` | 客户群分组 | 是 | M | 未开始 | 保留 |
| `subpages/customer/clientele-select-list/index` | 选择客户群 | 是 | M | 未开始 | → `clientele`（mode=pick） |
| `subpages/customer/customer-limit/index` | 好友上限列表 | 是 | S | 未开始 | 保留 |
| `pages/subpackage/groupchat/groupchat-list/index` | 门店群配置 | 是 | M | 未开始 | 保留 |
| `pages/subpackage/groupchat/groupchat-detail/index` | 群画像 | 是 | M | 未开始 | → `subpages/customer/groupchat-detail` |
| `pages/subpackage/groupchat/groupchat-template-list/index` | 客户群模板 | 是 | S | 未开始 | 保留 |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | 编辑模板 | 是 | M | 未开始 | 保留 |
| `pages/subpackage/employee/employee-list/index` | 企业员工列表 | 是 | M | 未开始 | 保留 |
| `pages/subpackage/order/order-list/index` | 订单中心 | 是 | S | 未开始 | 保留 |
| `pages/subpackage/coupon/coupon-list/index` | 兑换券中心 | 是 | S | 未开始 | 保留 |
| `pages/subpackage/market/market-list/index` | 应用商城 | 是（非企微） | M | 未开始 | 保留 |
| `pages/subpackage/market/market-pay/index` | 购买 | 是（非企微为主） | M | 未开始 | 保留 |

**重构后原生页（22）**：`subpages/customer/` index · customer-list · user-detail · customer-field · follower-list · customer-followup · record-list · seller-detail · clientele · groupchat-detail · clientele-group-list · inspection-template-list · customer-edit · customer-limit；`pages/subpackage/` groupchat/groupchat-list · groupchat/groupchat-template-list · groupchat/groupchat-template-edit · employee/employee-list · order/order-list · coupon/coupon-list · market/market-list · market/market-pay。另有客户 tab 内嵌组件 `customer-tab`（复用 `customer-list` 组件 + 商户列表），不计页数。

**改路由的跨模块调用方**：`user-detail-new` ← 70 `ip-detail`；`pages/subpackage/groupchat/groupchat-detail` ← 70 `ip-detail`、60 `shop-info`、侧边栏；`clientele-select-list` ← 60 `shop-group-setup`。过渡期可保留旧路由做 `redirectTo` 转发。

## 二 · 组件依赖与原生替代

{cols: 24% 30% auto}

| Taro / 自研组件 | 用在 | 原生替代 |
|---|---|---|
| InfoPage | 枢纽、新画像、商户详情、客户群详情 | 自建 `info-page` Component：自绘头（`statusBarHeight`）+ 信息头 + 多 slot + 底部 tab；二维码浮层内置 |
| Filter | 多数列表 | 自建 `filter-bar`：`input confirm-type=search` + 排序 action-sheet（`wx.showActionSheet` 不能显示箭头，需自建） |
| Table（批量操作） | 客户列表、群聊列表 | 自建 `select-list` behavior + 底部操作栏 |
| CustomGridChecked / EchartsOptions | 筛选、图表选项 | 自建网格单选 / 标签组 |
| CustomEcharts | 枢纽、商户详情 | `ec-canvas`（echarts 微信版）Component |
| AtTabs / AtTabBar / AtSegmentedControl | 多页 | 自建 tab 条 |
| AtFloatLayout / AtActionSheet / AtModal / AtDrawer | 浮层 | `page-container` 或固定定位遮罩；简单菜单用 `wx.showActionSheet` |
| AtCalendar（区间） | 枢纽、tab、商户详情 | 自建区间日历（无原生等价） |
| AtInput / AtTextarea / AtAvatar / AtTag / AtCard / AtListItem / AtSwitch / AtCheckbox / AtSearchBar | 表单与列表 | 原生 `input/textarea/image/switch/checkbox-group` + WXSS |
| ContactPlugin / contactPlugin | 员工姓名 | 直接使用企微插件 `wx5917c8c26f85c588`，页面 json 声明 |
| Trends | 动态 | 01 模块统一提供 |
| TagSelector | tab 筛选 | 自建浮层或改用标签选择页 |
| ManageList（新/旧） | 画像设置 | 合并为 `service-chat` + `manage-menu` Component |
| BottomBtnGroup / TabBar / ProductList / Hr / previewDescribe | 跟进、群配置、商城 | 自建；`previewDescribe` 已有原生组件可直接引用 |

## 三 · 风险与难点

{cols: 26% auto}

| 风险 | 说明与对策 |
|---|---|
| **企微 JSSDK** | `openEnterpriseChat` 建群、`selectEnterpriseContact`、侧边栏 `getCurExternalContact/Chat` 只能在企微真机验证；统一走 `qyCheckSession` 包装，非企微直接 toast |
| **SCRM 代理** | 返回 `data` 是字符串，部分为空时 `JSON.parse` 抛错（如 `get_group_chat_list`）；`scrm.call` 封装内 try/catch |
| **合并页改路由** | 合并画像、群详情、群选择后，70/60 模块与侧边栏 URL 的调用方需同步改；过渡期旧路由 `redirectTo` 转发 |
| **eventChannel 合同多** | 标签、门店、客户群、员工选择与支付页；统一 `wx.navigateTo({events})` + `getOpenerEventChannel`，不用 `setBackInfo` 等内存全局对象 |
| **模块级分页变量** | Taro 版模块级 `pageConfig` 在同路由多实例（分组页一级/二级）间共享；原生放进各自 Page data |
| **写死常量** | CORPID、APPID、门店 ID、内容目录 ID、`getSellerInfo` 的 appId 映射，集中到 config |
| **客户 tab 内嵌** | tab 内容非独立页，下拉/触底需由 page-tabBar 转发给 `customer-tab` 组件 |
| **需后端确认（接口，非产品口径）** | `getCustomerData` 各 api（`/customer/c/info`、`get_group_chat_list`、`detailV2`、`h5visitRecord`）完整返回字段；footprints 动态字段归 01 统一写；`sc/v2` 与 `mc/v1 activities` 是否同源、`catalogs` 能否统一走 sc/v2；30 天订单按客户过滤的参数；`vinci_seller_shop_count_stat` 是否支持日期区间 |

**重构处理（原行为 → 重构后行为，完整清单见原型第六节）**

{cols: 22% 36% auto}

| 项 | 原行为 | 重构后行为 |
|---|---|---|
| 死链 | 旧画像、群画像跳未注册的 `/pages/subpackage/customer/*` | 改指 `subpages/customer/` 对应页（合并后路由） |
| 改标签 | `member.put` 把 `realName` 写成 "murphy" | 不改写 `realName`，只替换跟进人标签 |
| 30 天订单金额 | 全企业订单、时间窗约 43 分钟、首次恒 0 | 按 30 天并限定当前客户，用本次结果计算 |
| 订单中心 | 未 await，列表恒空、loading 不关；直连 `vinci-api` | 正确 await，走统一请求层，错误态 |
| 客户类型筛选 | 类型 id 写入 `addWay` | 类型写 `memberType`，渠道写 `addWay` |
| 批量编辑标签 | 每个选中客户各开一次标签页 | 只开一次，统一应用 |
| 客户码 | 指向未注册路由 / query 传参 | 指向合并画像，`scene` 传 id，`onLoad` 解析 |
| seller-detail | 非 ADMIN `switchTab` 失败；二维码指向任务详情；日期不影响图表 | 无权限提示返回；二维码指向本页；区间参与请求 |
| 客户群接口 | sc/v2 与 mc/v1 混用 | 统一 sc/v2（后端确认后） |
| 占位指标 | 恒 0 / 写死 26 / 写死 `-` / 客服人数冒充活跃天数 | 接口确定前隐藏（原型七·Q1） |
| 开发中按钮 | 群发发布、欢迎语附件静默无反应 | toast「功能开发中」 |

## 四 · 排除项

{cols: 40% auto}

| 路由 / 入口 | 理由 |
|---|---|
| 管理页 `moduleList`：群聊列表、创群模板、裂变群模板、好友上限、批量加好友 | 只在 `oldVersion` 渲染；其中目标页 groupchat-list、template-list、customer-limit 另有新版入口仍重构 |
| `pages/subpackage/groupchat/fission-list/index` | 唯一入口是老版管理页 |
| `pages/subpackage/groupchat/groupchat-edit/index` | 全仓无跳转（孤儿） |
| `pages/subpackage/groupchat/groupStaff-select-list/index` | 只被 groupchat-edit 调用 |
| `subpages/customer/customer-dynamic/index` | 无跳转（孤儿） |
| `subpages/customer/groupchat-dynamic/index` | 无跳转（孤儿） |
| `subpages/customer/customer-moment/index` | 无跳转（孤儿） |
| `subpages/customer/template-inspection-info/index` | 仅由上面两个孤儿页与 `calendar/crowd-dynamic`（新版不可达）调用 |
| `subpages/customer/inspection-template-edit/index` | 群发列表里的跳转已注释；静态分析误报为可达 |
| `subpages/customer/tag-group-list/index` | 无跳转（孤儿）；客户标签实际走 `pages/subpackage/tag/tag-group-list` |
| `subpages/customer/customer-tag-edit/index` | 未注册；只被孤儿 tag-group-list 以错误路径引用 |
| `subpages/customer/seller-base-detail/index` | 注册已注释 |
| `subpages/customer/customer-add/index` | 注册已注释，文件不存在；入口在老版管理页 |
| `pages/customer/*`（user-detail、seller-detail、customer-field、customer-followup、follower-list） | 根目录未注册；仅 `customer-list` 作为 tab 组件被引用 |
| `subpages/customer/seller-detail` 本地实现 | 整段注释，实际 re-export taro-base；注释里的新老版本开关不重构，taro-base 中仍生效的开关按 2.3 重构 |
| `pages/subpackage/order/order-detail`、`coupon/coupon-detail` | 未注册、空页面 |
| 新画像「客户动态」卡、客户群详情「客户群标签」「常用工具」卡、商城 Header「切换企业」「回到旧版」 | 代码已注释 |

## 五 · 待确认与规划

只列产品/业务口径（编号同原型第七节）。

{cols: 6% 52% auto}

| # | 问题 | 建议默认做法 |
|---|---|---|
| Q1 | [[待确认: 占位指标（tab 联系人总览、活跃客户群数、今日新增（飞冰）、共有群客户、画像最近30天活跃天数）接哪个统计接口]] | 接口确定前隐藏 |
| Q2 | [[待确认: 客户群群发是否接真实群发接口]] | 保留表单，发布提示「功能开发中」 |
| Q3 | [[待确认: tab 多选"删除/转让"客户是否本次实现]] | 保留"开发中"提示 |
| Q4 | [[待确认: 批量编辑标签覆盖还是追加]] | 追加 |
| Q5 | [[待确认: 旧画像独有的行为轨迹/扫码/成交/填表记录是否保留]] | 保留为合并画像"客户动态"入口 |
| Q6 | [[待确认: 商户详情"飞冰星图版本总开关"是否保留]] | 不做，隐藏设置页签 |
| Q7 | [[待确认: 侧边栏入口 `side` 是否仍在用]] | 保留解析，后台 URL 改指合并画像 |
| — | [[规划: 实施顺序——① 公共壳（info-page、filter-bar、select-list、scrm.call、service-chat）② 管理链 ③ tab 链与商户详情 ④ 共享附属页 ⑤ 普通微信分支（可拆独立分包）。]] | — |
