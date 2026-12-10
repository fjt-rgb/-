---
title: 企业管理 · 安全 · 标签 · 商务 · 团队 实施台账
subtitle: 30 页重构清单 · 12 页排除（老版本/注释入口/死代码）· 组件依赖与风险
audience: internal
state: 草案
updated: 2026-12-09
sources: [docs/design/99-appendix/page-lists/mod-40-enterprise.txt, docs/design/99-appendix/page-map-all.md, src/app.config.ts, src/pages/tool/index.tsx, src/constants/typeList.ts, src/pages/subpackage/roles/roles-type-list/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-add/index.tsx, src/pages/subpackage/tag/tag-rule-edit/index.tsx, src/pages/subpackage/business-center/shopAll/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/subpages/team/index.tsx, src/subpages/team/team-list/index.tsx, src/subpages/team/shopTeam-detail/index.tsx, src/subpages/team/team-select-list/index.tsx, src/subpages/team/team-rule/index.tsx, src/subpages/team/team-rule-edit/index.tsx, src/subpages/team/team-template-edit/index.tsx, src/subpages/team/team-manage-list/index.tsx, src/subpages/team/manageTeam-detail/index.tsx, src/subpages/team/team-manage-staff-list/index.tsx, src/subpages/team/teamer-detail/index.tsx, src/subpages/poi/poi-detail/index.tsx, src/subpages/poi/pob-detail/index.tsx, src/subpages/source/source-tag-Info/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/stream-detail/index.tsx, src/subpages/content/content-depot-detail/index.tsx, src/pages/subpackage/security/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table, taro-base/components/filter]
---

> **一分钟读懂**
> **① 范围** —— 新版可达 30 页全部列入重构；页面清单 42 条中 12 条经核实不可达，列入排除项；另有 18 张未入清单的已注册页同样不可达，一并排除。
> **② 进度** —— 全部"未开始"。
> **③ 复杂度** —— L 级 5 页（安全中心、标签组编辑、商务中心、席位、店铺列表）· M 级 11 页 · S 级 14 页（多为静态页）。
> **④ 最大风险** —— 商务中心依赖 `seller.metadata.initApp` 解析；上下游成员两页的写入对象不明；大量占位指标需业主定接口。拷贝遗留的错误写操作在重构中直接去掉（原型页 3.1）。
> **⑤ 先做什么** —— 先做 01 的 InfoPage / Table / Filter / 标签选择器，再做标签中心（唯一完整读写链），最后商务中心与静态页。
>
> 总览见 [企业管理总览](ent-overview.md)，合同见 [企业管理架构](ent-architecture.md)，界面见 [企业管理原型](ent-prototype.md)。

## 一 · 页面清单与状态

{cols: 36% 12% 8% 8% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 |
|---|---|---|---|---|
| `subpages/management/index` | 企业管理 | 是 | S | 未开始 |
| `subpages/management/manage-rule/index` | 设置管理架构 | 是 | S | 未开始 |
| `subpages/management/manage-role/index` | 设置管理员 | 是 | S | 未开始 |
| `subpages/management/addressbook/index` | 通信录 | 是 | S | 未开始 |
| `subpages/management/safty-list/index` | 安全管理 | 是 | S | 未开始 |
| `subpages/management/manageapp/index` | 安全管理（应用） | 是 | S | 未开始 |
| `subpages/management/usenode/index` | 使用手册 | 是 | S | 未开始 |
| `pages/subpackage/safety-center/index` | 安全中心 | 是 | L | 未开始 |
| `pages/subpackage/safety-center/role-rule/index` | 角色管理 | 是 | S | 未开始 |
| `pages/subpackage/safety-center/rule-list/index` | 设置管理规则 | 是 | S | 未开始 |
| `pages/subpackage/safety-center/role-list/index` | 角色列表 | 是 | M | 未开始 |
| `pages/subpackage/safety-center/app-manage/index` | 应用管理 | 是 | S | 未开始 |
| `pages/subpackage/safety-center/author-manage/index` | 管理权限 | 是 | S | 未开始 |
| `pages/subpackage/tag/index` | 标签中心 | 是 | M | 未开始 |
| `pages/subpackage/tag/tag-list/index` | 标签列表 | 是 | M | 未开始 |
| `pages/subpackage/tag/tag-group-list/index` | 标签管理 | 是 | S | 未开始（并入 tag-list?type=） |
| `pages/subpackage/tag/tag-group-edit/index` | 新建/编辑标签组 | 是 | L | 未开始 |
| `pages/subpackage/tag/tag-info/index` | 标签详情 | 是 | M | 未开始 |
| `pages/subpackage/tag/tag-statis/index` | 标签数据 | 是 | S | 未开始 |
| `pages/subpackage/tag/tag-rule/index` | 配置标签规则 | 是 | M | 未开始 |
| `pages/subpackage/tag/tag-select-list/index` | 选择标签 | 是（经 30 客户详情） | M | 未开始（与 01 标签选择页合并） |
| `pages/subpackage/business-center/index` | 商务中心 | 是 | L | 未开始 |
| `pages/subpackage/business-center/seat/index` | 席位管理 | 是 | L | 未开始 |
| `pages/subpackage/business-center/serviceshop/index` | 服务商 | 是 | M | 未开始（并入 seller-list?type=FACILITATOR） |
| `pages/subpackage/business-center/shoplist/index` | 商户 | 是 | M | 未开始（并入 seller-list?type=DEFAULT） |
| `pages/subpackage/business-center/refund-list/index` | 退款管理 | 是 | M | 未开始 |
| `pages/subpackage/business-center/shopall-list/index` | 企业列表 | 是（仅平台企业） | M | 未开始 |
| `pages/subpackage/business-center/shop-seatlist/index` | 店铺列表 | 是（仅平台企业） | L | 未开始 |
| `subpages/team/team-staff-list/index` | 团队成员 | 是（经 20 上下游详情） | S | 未开始 |
| `subpages/team/team-invite-member/index` | 邀请成员 | 是（经 20 上下游首页） | M | 未开始 |

## 二 · 组件依赖与原生替代

{cols: 24% 22% auto}

| 依赖 | 用在 | 原生替代 |
|---|---|---|
| InfoPage（taro-base） | 安全中心、标签中心、标签详情、商务中心 | 01 自定义组件：`navigationStyle:custom` 头部 + 两个具名 slot + 自绘底部 tabbar + 小程序码浮层（`xc/miniapps` 接口 + `wx.saveImageToPhotosAlbum`） |
| Filter（taro-base） | tag-list、商务各列表 | 01 搜索条组件：`<input confirm-type="search">` + 排序 ActionSheet |
| Table（taro-base） | seat、serviceshop、shoplist、refund-list、shop-seatlist | 01 列表组件：行模板 slot、勾选态、底部批量按钮数组、`tools` 行操作 |
| CustomGrid / EchartsOptions / CustomEcharts | 区域格子、图表 | 01 组件；图表用 `ec-canvas`（项目已有 `/taro-base/echarts/ec-canvas`） |
| AtTabs / AtTabBar | seat、shopall-list / InfoPage | 自建 tab 条（`scroll-view` + 下划线） |
| AtModal / AtActionSheet / AtFloatLayout / AtCalendar | role-list、manage-rule、tag-info、safety-center | `wx.showModal`（可编辑模式 `editable:true`）/ `wx.showActionSheet` / 自建底部弹层 / 日历组件（01） |
| AtSwipeAction | tag-group-edit | 自建左滑删除（`movable-view`） |
| AtSwitch / Switch | tag-rule、author-manage | 原生 `<switch>` |
| AtCardX、SubmitButton、DocHeader、Empty | 商务中心、tag-rule、各处 | 01 小组件 |
| SellerList / UserList / serviceshoplist / shoplist（taro-base 页面组件） | shopall-list、seat 后两 Tab | 01 企业列表组件（与 30 客户模块共用） |
| contactPlugin / ContactPlugin | team-staff-list、team-invite-member、role-list | 企微插件 `contactPlugin` 的 `ww-open-data` |
| 标签选择器 `compon/tag/tag-select-list` | tag-rule | 01 页面，eventChannel 合同见架构第六节 |
| `wx.qy.selectEnterpriseContact` | team-invite-member | 原样调用（仅企业微信） |

## 三 · 风险与难点

{cols: 6% 34% auto}

| # | 风险 / 原缺陷 | 重构处置（原行为 → 重构后） |
|---|---|---|
| 1 | role-list 三按钮写"内容分组"；邀请成员激活卡券并新建门店 | 拷贝遗留写操作 → 不发请求，弹"开发中" |
| 2 | 商务中心依赖 `seller.metadata.initApp` 解析，失败整页空 | 解析失败 → try/catch + 空态；结构待后端确认（架构待确认 1） |
| 3 | InfoPage 单子节点不渲染 | `children[n]` → 具名 slot |
| 4 | 分页游标为模块级变量 | 多实例共享 → 页面实例字段 |
| 5 | 标签组提交未 await 即提示成功 | 提前提示 → 全部完成后提示，失败留页 |
| 6 | 服务商 `pageNum` 写死；门店类型下拉覆盖 `type`；tag-rule `tabList` 笔误；席位 Tab 按下标渲染 | 逐条修正，见原型 3.1 |
| 7 | 新版无职位写入界面 | 产品口径，进架构待确认 5 |
| 8 | 无展示的后台请求 | 发 → 不发 |
| 9 | 重复页面（serviceshop/shoplist、tag-list/tag-group-list、两套标签选择） | 合并为一套，参数区分 |
| 10 | 企微专属能力（open-data、选人）只能真机验证 | 预留企业微信真机联调时间 |

## 四 · 排除项

### 4.1 页面清单中排除的 12 页

{cols: 34% 12% auto}

| 路由 | 标题 | 排除理由 |
|---|---|---|
| `pages/subpackage/roles/roles-list/index` | 管理员列表 | 唯一入口是老版本管理页"管理 › 角色列表"→`roles-type-list`；`rolesList.path` 常量仅被该页使用。**注意：这是唯一写职位的页面**（`PUT staffs/wx`） |
| `pages/subpackage/tag/tag-add/index` | 标签模板管理 | 标签中心 `functionPath` 已注释，无其它入口 |
| `pages/subpackage/tag/tag-rule-edit/index` | 设置管理规则 | tag-rule 中入口卡片已注释 |
| `subpages/team/team-list/index` | 团队列表 | 入口在 poi-detail/pob-detail 的 `shopOperationList`，前者渲染已注释、后者未渲染 |
| `subpages/team/shopTeam-detail/index` | 团队详情 | 仅 team-list / shopTeam-list 进入，二者不可达 |
| `subpages/team/team-select-list/index` | 选择团队（实为选门店） | 入口 source-tag-Info、team-manage-list、team-tag-Info 均不可达 |
| `subpages/team/team-rule/index` | 配置使用范围和管理规则 | 入口 teamer-detail ← teamer-list ← team/index（不可达）；team/index 内入口亦注释 |
| `subpages/team/team-rule-edit/index` | 设置管理规则 | 仅 team-rule 进入 |
| `subpages/team/team-template-edit/index` | 模板编辑 | 入口 team/index、security/index（未注册）、stream/index（已注释） |
| `subpages/team/team-manage-list/index` | 管理架构 | 仅 team/index 与自身、manageTeam-detail 进入 |
| `subpages/team/manageTeam-detail/index` | 团队详情 | 仅 team-manage-list 与自身；shopTeam-detail 中入口已注释 |
| `subpages/team/team-manage-staff-list/index` | 团队成员 | 仅 manageTeam-detail 进入 |

### 4.2 清单外、已注册但不可达

{cols: 34% auto}

| 路由 | 理由 |
|---|---|
| `pages/subpackage/roles/roles-type-list/index` | 只在老版本 moduleList「管理」分组 |
| `pages/subpackage/tag/tag-edit/index`、`tag-detail/index` | 已注册，全仓无跳转 |
| `pages/subpackage/business-center/shopAll/index` | 无入口，内容为占位字符串 |
| `subpages/team/index` | 管理页 newList「团队」已注释（老版本也无） |
| `subpages/team/teamer-list`、`teamer-detail`、`team-edit`、`team-staff-edit`、`team-template-list`、`team-tag-edit`、`team-tag-info`、`team-tag-list`、`team-shop-list`、`shopTeam-list`、`team-dynamic`、`teamer-dynamic`、`team-data-statistics` | 只从 team/index 链路进入 |

### 4.3 死链与注释入口（重构时保持行为）

{cols: 34% auto}

| 位置 | 行为 |
|---|---|
| 管理页 newList「集成中心」「团队」「消息」「报表」 | 已注释，不显示 |
| 退款列表行 → `business-center/refund-detail` | 页面未注册，点击无反应 |
| 安全中心 5 个管理菜单、企业全部账号；商务中心 账户管理/发票管理/提现管理/互通账号管理/续费；使用手册 3 项 | `navigateTo url:''`，点击无反应 |
| 企业管理"成员使用分析""我的客服""专属服务""打开服务商助手" | "此功能正在开发中，尽请期待"弹窗 |

## 五 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| 1 | [[待确认: 是否在新版"设置管理员"提供职位写入（迁入老版本 roles-list 能力）]] |
| 2 | [[待确认: 团队整套（25 页）是否永久下线；若是，`subpages/team` 分包只保留 2 页]] |
| 3 | [[规划: 重构顺序 01 公共组件 → 标签中心 → 商务中心 → 安全中心/企业管理静态页 → 团队两页]] |
| 4 | [[规划: 合并后的页面路由：`business-center/seller-list?type=`（替代 serviceshop/shoplist）、`tag/tag-list?type=`（替代 tag-group-list），旧路由保留为别名]] |
