---
title: 全量页面地图与原生分包方案
subtitle: 455 个注册页面 · 新版可达 341 页按 11 个模块分组 · 各模块重构后原生页数 · 原生 app.json 分包草案（主包 ≤2MB / 总包 ≤20MB）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/tool/index.tsx, config/index.js, docs/design/99-appendix/page-map-all.md, docs/design/99-appendix/page-lists/reach.js, docs/design/99-appendix/page-lists/pagemap.js, docs/design/99-appendix/page-lists/mod-*.txt]
---

> **一分钟读懂**
> **① 这页答什么** —— Taro 源项目注册了多少页面、新版（`manager-version=newVersion`）能走到哪些、各归哪个模块文档；以及原生重构时 `app.json` 怎么分包。
> **② 数据来源** —— `99-appendix/page-lists/reach.js` 从新版入口（壳 + 五个 Tab 组件 + 管理页 newList）按源码路由字符串做静态可达分析，`pagemap.js` 按路由前缀归模块；本页在此基础上叠加 00 模块的人工核实。分析是**过度近似**（注释里的路由也算），各模块台账的"排除项"为最终口径。
> **③ 结论数字** —— 注册 455 页（主包 2 + 分包 453）；脚本静态可达 338 页，00 模块人工核实后 +3 −2 并计入两个入口页，合计**可达 341 页**（主包 2 + 分包 339）；不可达 114 页（含未归属 17 页）。
> **④ 分包思路** —— 未合并的页沿用原路由，合并后的页用新路由（调用方随各模块台账改）；用"更深一层目录作分包 root"把原来 107 页的 `pages/subpackage` 拆成按模块的小包；Tab 壳进主包作首页，五个 Tab 内容做成主包自定义组件，echarts 走分包异步化。重构后原生页数：已给出的 6 个模块（00/01/50/60/80/90）合计 89 页，其余待各模块台账给出。
> **⑤ 怎么用** —— 重构某页前先在本页找到模块，再去该模块原型页对应小节；新增/剔除页面时同步更新本页统计和 app.json 草案。
>
> 应用壳见 [应用壳总览](app-overview.md) · [架构](app-architecture.md) · [原型](app-prototype.md) · [台账](app-implementation.md)；生成脚本与全量明细见 [`99-appendix/page-map-all.md`](../99-appendix/page-map-all.md)。

## 一 · 统计

{cols: 18% 12% 8% 8% 8% 12% auto}

| 模块 | 目录 | 注册页 | 新版可达 | 不可达 | 重构后原生页数 | 说明 |
|---|---|---|---|---|---|---|
| 00 应用壳与全局 | [00-overview](app-overview.md) | 38 | 22 | 16 | 10 | 人工核实：补 `productUnitChoice/productNorm/productAttr`（相对路径跳转，脚本漏识）；剔 `pages/me/index`（仅非企微）、`productAdd_ta`（无入口）。重构：闪屏并入壳、模板两页合一、商品 7 页合 3 页、选门店并入 60、券页移交 80、桌台码/海报 2 页随 60 暂不做 |
| 01 公共组件 | [01-components](../01-components/comp-overview.md) | 13 | 12 | 1 | 6 | `compon/*` 选择器页。重构：员工两页合一、标签两页合一、类型 3 列表合一、预览+编辑合一、type-base-list 排除、shop-select 并入 60 picker |
| 10 首页与数据 | [10-home-data](../10-home-data/home-overview.md) | 15 | 7 | 8 | 待定 | 另含壳内首页/数据/管理三个 Tab 组件（非路由） |
| 20 互联 | [20-interconnect](../20-interconnect/ic-overview.md) | 39 | 36 | 3 | 待定 | 另含壳内互联 Tab 组件 |
| 30 客户 | [30-customer](../30-customer/cus-overview.md) | 36 | 28 | 8 | 待定 | 另含壳内客户 Tab 组件；商城 market 仅非企微/商品购买链路 |
| 40 企业管理 | [40-enterprise](../40-enterprise/ent-overview.md) | 60 | 42 | 18 | 待定 | 台账重构 30 页，已定 3 处合并（seller-list、tag-list、标签选择并入 01），未给合计 |
| 50 任务 | [50-task](../50-task/task-overview.md) | 51 | 37 | 14 | 22 | |
| 60 门店与铺位 | [60-shop](../60-shop/shop-overview.md) | 47 | 42 | 5 | 18 | 含统一选择页 `subpages/shop/picker`（00、01 的选门店页并入） |
| 70 门店号与设备 | [70-ip-equipment](../70-ip-equipment/ipe-overview.md) | 36 | 34 | 2 | 待定 | 台账详写 28 页，未给合并后页数 |
| 80 商品与交易 | [80-commerce](../80-commerce/com-overview.md) | 55 | 44 | 11 | 20 | 含 00 移交的原生券列表/券创建（并入券模板列表/表单）；原生门店商品页归 00 |
| 90 素材与内容 | [90-content](../90-content/cnt-overview.md) | 48 | 37 | 11 | 13 | 按台账规划的合并后目录计（未逐页定稿） |
| 未归属 | — | 17 | 0 | 17 | 0 | 见第三节，均不重构 |
| **合计** | | **455** | **341** | **114** | **已给出 89（6 模块）** | 可达 341 中 `main/index`、`page-tabBar` 进主包，其余 339 进分包；重构后主包只有壳 1 页 |

> 注：10–90 模块"新版可达"为脚本初值，最终以各模块台账为准；"重构后原生页数"取自各模块台账给出的合并后页数，未给出写"待定"；Tab 组件（`pages/index`、`pages/space`、`pages/customer/customer-list`、`pages/data`、`pages/tool`）未在 app.config 注册，不计入页数。

## 二 · 分模块页面

### 00 · 应用壳与全局（22 页，人工核实）

目录：[`00-overview/`](app-overview.md) · 原型：[app-prototype](app-prototype.md) · 台账：[app-implementation](app-implementation.md)

下表为原路由（需求来源）。重构后 10 页及每页去向见 [台账 1.1](app-implementation.md)。

{cols: 52% 20% 10% auto}

| 路由 | 标题 | 原型节 | 入口 |
|---|---|---|---|
| `main/index/index` | 飞冰互联 | 2.1 | 冷启动 |
| `pages/page-tabBar/index` | （自定义） | 2.2–2.3 | 启动页 / 版本切换 |
| `pages/index/me/index` | 我 | 2.4 | 首页头像行 |
| `pages/index/guide/index` | 服务指引 | 2.5 | 首页合作卡片、合作学堂 |
| `subpages/search-city/index` | SOP | 2.6 | `compon/staff-select-list` |
| `pages/subpackage/attachment/attachment-edit/index` | 添加附件 | 2.7 | 门店号模板、日历动作、铺位 |
| `pages/subpackage/success/index` | — | 2.8 | 商品购买 market-pay |
| `pages/subpackage/template/template-list/index` | 模板管理 | 2.9 | 商业体、团队、授权、模板管理 |
| `pages/subpackage/template/template-manage-list/index` | 模板管理 | 2.10 | 门店、商品、团队 |
| `pages/subpackage/secondMenu/index` | — | 2.11 | 上下游、门店 |
| `pages/subpackage/sidebar/bind-desk/batch-add/index` | 批量下载桌台码 | 2.12 | 铺位列表 |
| `pages/subpackage/sidebar/bind-desk/poster/index` | 选择海报模版 | 2.13 | 铺位编辑 |
| `native/page/commonpage/navigator/navigator` | 商品管理 | 2.14 | 商品 › 企业全部菜单 › 门店 |
| `native/page/workspace/product/product` | {类型名} | 2.15 | 2.14 |
| `native/page/workspace/productAdd/productAdd` | 堂食设置 | 2.16 | 2.15 |
| `native/page/workspace/productUnit/productUnitChoice` | 单位 | 2.17 | 2.16（相对路径） |
| `native/page/workspace/productNorm/productNorm` | 规格 | 2.18 | 2.16（相对路径） |
| `native/page/workspace/productAttr/productAttr` | 属性 | 2.19 | 2.16（相对路径） |
| `native/page/workspace/takeaway/catalogs_ta/catalogs_ta` | 分类设置 | 2.20 | 2.15 |
| `native/page/workspace/assistantShopList/index` | 请选择门店 | 2.21 | 2.23 |
| `native/page/workspace/couponActivity/couponList/couponList` | 优惠券 | 2.22 | 卡券、门店/铺位详情、2.16 |
| `native/page/workspace/couponActivity/createCoupon/createCoupon` | 创建优惠券 | 2.23 | 卡券、2.22、券详情 |

### 01 · 公共组件（12 页）

目录：[`01-components/`](../01-components/comp-overview.md) · 台账：[comp-implementation](../01-components/comp-implementation.md)

下表为原路由。重构后 6 页：`compon/staff-picker`、`compon/tag-picker`、`compon/type-list`、`compon/type-form`、`compon/catalog-list`、`compon/trends-list`；shop-select 并入 60 `subpages/shop/picker`（见 [01 台账第一节](../01-components/comp-implementation.md)）。

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `compon/list/catalog-list/index` | 分类列表 | 2 |
| `compon/list/template-list/index` | 类型列表 | 1 |
| `compon/list/type-base-list/index` | 类型列表 | 1 |
| `compon/list/trends-list/index` | 所有动态 | 1 |
| `compon/list/select-type-list/index` | 选择类型 | 1 |
| `compon/add/template-tool/index` | 添加类型 | 2 |
| `compon/add/template-preview/index` | 预览 | 1 |
| `compon/tag/tag-select-list/index` | 标签列表 | 1 |
| `compon/tag-select/index` | 选择标签 | 3 |
| `compon/staff-select/index` | 选择员工 | 2 |
| `compon/staff-selectTwo/index` | 选择员工 | 2 |
| `compon/shop-select/index` | 选择门店 | 1 |

### 10 · 首页与数据（7 页）

目录：[`10-home-data/`](../10-home-data/home-overview.md) · 台账：[home-implementation](../10-home-data/home-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `pages/subpackage/calendar/action-edit/index` | 新增动作 | 2 |
| `pages/subpackage/calendar/action-record/index` | 任务记录 | 3 |
| `pages/subpackage/calendar/action-detail/index` | 任务详情 | 4 |
| `subpages/mission/task-addAndEdit/enclosure-setting/index` | 附件配置 | 2 |
| `subpacket/task/task-form/registration-form-setting/index` | 达人报名信息 | 2 |
| `subpacket/task/task-form/shop-address/index` | 门店地址 | 2 |
| `star-maps/pages/task/addItem/index` | 添加任务 | 2 |

### 20 · 互联（36 页）

目录：[`20-interconnect/`](../20-interconnect/ic-overview.md) · 台账：[ic-implementation](../20-interconnect/ic-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `subpages/union/union-add/index` | 添加客户 | 1 |
| `subpages/connect/connect-list/index` | 合作计划列表 | 5 |
| `subpages/connect/connect-edit/index` | 新建合作计划 | 1 |
| `subpages/connect/connect-detail/index` | 合作计划详情 | 1 |
| `subpages/connect/connect-introduce/index` | 合作计划 | 2 |
| `subpages/connect/connect-data-radar/index` | 数据雷达 | 2 |
| `subpages/connect/connect-partners-list/index` | 伙伴管理 | 2 |
| `subpages/connect/connect-partners-school/index` | 伙伴学院 | 1 |
| `subpages/connect/connect-customer-list/index` | 客户管理 | 2 |
| `subpages/connect/connect-growth-manage/index` | （无页面配置） | 2 |
| `subpages/connect/connect-permission-manage/index` | （无页面配置） | 2 |
| `subpages/connect/connect-clue/index` | 客户线索 | 2 |
| `subpages/connect/connect-development/index` | 客户发展计划 | 2 |
| `subpages/connect/connect-content/index` | 跟进内容 | 3 |
| `subpages/connect/connect-apply-list/index` | 申请列表 | 2 |
| `subpages/connect/connect-market/index` | 飞冰采购商城 | 1 |
| `subpages/connect/connect-report-list/index` | 报备列表 | 1 |
| `subpages/connect/connect-report-edit/index` | 活跃补贴报备 | 2 |
| `subpages/connect/connect-investment/index` | 招商计划 | 2 |
| `subpages/connect/connect-plan/index` | 招商计划 | 3 |
| `subpages/stream/index` | 团队 | 0 |
| `subpages/stream/stream-list/index` | 上下游列表 | 1 |
| `subpages/stream/stream-detail/index` | 上下游详情 | 2 |
| `subpages/stream/stream-seller-list/index` | 商家列表 | 1 |
| `subpages/stream/stream-seller-detail/index` | 商家详情 | 2 |
| `subpages/stream/stream-type/index` | 创建类型选择 | 1 |
| `subpages/stream/stream-add/index` | 添加上下游 | 1 |
| `subpages/stream/template-select-list/index` | 上下游列表 | 2 |
| `subpages/stream/staff-select-list/index` | 任务列表 | 3 |
| `subpages/stream/pos-add/index` | 添加客户 | 1 |
| `subpages/stream/seller-type/index` | 创建类型选择 | 2 |
| `subpages/stream/stream-group-list/index` | 上下游分组 | 1 |
| `subpages/stream/stream-select-list/index` | 任务列表 | 2 |
| `subpages/stream/template-group-list-merchant/index` | 任务分组 | 1 |
| `subpages/stream/merchant-select-list/index` | 任务列表 | 2 |
| `subpages/stream/group-select-list/index` | 分组列表 | 2 |

### 30 · 客户（28 页）

目录：[`30-customer/`](../30-customer/cus-overview.md) · 台账：[cus-implementation](../30-customer/cus-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `pages/subpackage/order/order-list/index` | 订单中心 | 2 |
| `pages/subpackage/coupon/coupon-list/index` | 兑换券中心 | 2 |
| `pages/subpackage/market/market-list/index` | 应用商城 | 1 |
| `pages/subpackage/market/market-pay/index` | 购买 | 3 |
| `pages/subpackage/groupchat/groupchat-list/index` | 团队内部群 | 2 |
| `pages/subpackage/groupchat/groupchat-detail/index` | 群画像 | 1 |
| `pages/subpackage/groupchat/groupchat-template-list/index` | 客户群模板 | 1 |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | 编辑模板 | 2 |
| `pages/subpackage/employee/employee-list/index` | 企业员工列表 | 2 |
| `subpages/customer/seller-detail/index` | 商户详情 | 1 |
| `subpages/customer/user-detail/index` | 客户详情 | 1 |
| `subpages/customer/user-detail-new/index` | 客户画像 | 2 |
| `subpages/customer/user-detail-activity-list/index` | 活动列表 | 3 |
| `subpages/customer/user-detail-event-list/index` | 活动列表 | 3 |
| `subpages/customer/customer-field/index` | 客户详情 | 3 |
| `subpages/customer/customer-followup/index` | 添加跟进 | 2 |
| `subpages/customer/follower-list/index` | 跟进团队 | 3 |
| `subpages/customer/groupchat-detail/index` | 客户群详情 | 2 |
| `subpages/customer/inspection-template-list/index` | 客户群群发 | 1 |
| `subpages/customer/inspection-template-edit/index` | 门店详情 | 2 |
| `subpages/customer/customer-edit/index` | 创建商品 | 2 |
| `subpages/customer/customer-base/index` | 群人数列表 | 3 |
| `subpages/customer/customer-limit/index` | 好友上限列表 | 1 |
| `subpages/customer/index` | 客户 | 0 |
| `subpages/customer/customer-list/index` | 客户列表 | 1 |
| `subpages/customer/clientele/index` | 群聊列表 | 1 |
| `subpages/customer/clientele-group-list/index` | 任务分组 | 1 |
| `subpages/customer/clientele-select-list/index` | 任务列表 | 2 |

### 40 · 企业管理（42 页）

目录：[`40-enterprise/`](../40-enterprise/ent-overview.md) · 台账：[ent-implementation](../40-enterprise/ent-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `pages/subpackage/roles/roles-list/index` | 管理员列表 | 1 |
| `pages/subpackage/tag/index` | 标签 | 0 |
| `pages/subpackage/tag/tag-list/index` | 标签列表 | 1 |
| `pages/subpackage/tag/tag-add/index` | 标签模板管理 | 1 |
| `pages/subpackage/tag/tag-info/index` | 门店详情 | 1 |
| `pages/subpackage/tag/tag-statis/index` | 标签数据 | 2 |
| `pages/subpackage/tag/tag-group-list/index` | 标签管理 | 1 |
| `pages/subpackage/tag/tag-group-edit/index` | 添加标签组 | 2 |
| `pages/subpackage/tag/tag-select-list/index` | 标签列表 | 2 |
| `pages/subpackage/tag/tag-rule/index` | 配置标签规则 | 1 |
| `pages/subpackage/tag/tag-rule-edit/index` | 设置管理规则 | 2 |
| `pages/subpackage/business-center/index` | 商务中心 | 0 |
| `pages/subpackage/business-center/seat/index` | 席位管理 | 1 |
| `pages/subpackage/business-center/serviceshop/index` | 服务商 | 1 |
| `pages/subpackage/business-center/shoplist/index` | 商户 | 1 |
| `pages/subpackage/business-center/refund-list/index` | 退款管理 | 1 |
| `pages/subpackage/business-center/shopall-list/index` | 企业列表 | 1 |
| `pages/subpackage/business-center/shop-seatlist/index` | 店铺列表 | 2 |
| `pages/subpackage/safety-center/index` | 任务 | 0 |
| `pages/subpackage/safety-center/role-list/index` | 角色列表 | 1 |
| `pages/subpackage/safety-center/rule-list/index` | 设置管理规则 | 1 |
| `pages/subpackage/safety-center/role-rule/index` | 角色管理 | 1 |
| `pages/subpackage/safety-center/app-manage/index` | 应用管理 | 1 |
| `pages/subpackage/safety-center/author-manage/index` | 管理权限 | 2 |
| `subpages/team/team-list/index` | 团队列表 | 3 |
| `subpages/team/team-rule/index` | 配置使用范围和管理规则 | 1 |
| `subpages/team/shopTeam-detail/index` | 门店详情 | 3 |
| `subpages/team/team-rule-edit/index` | 设置管理规则 | 2 |
| `subpages/team/team-template-edit/index` | 模板编辑 | 1 |
| `subpages/team/team-select-list/index` | 选择团队 | 6 |
| `subpages/team/team-manage-list/index` | 管理架构 | 5 |
| `subpages/team/manageTeam-detail/index` | 门店详情 | 4 |
| `subpages/team/team-staff-list/index` | 团队成员 | 3 |
| `subpages/team/team-manage-staff-list/index` | 团队成员 | 5 |
| `subpages/team/team-invite-member/index` | 邀请成员 | 1 |
| `subpages/management/index` | 企业管理 | 0 |
| `subpages/management/manage-rule/index` | 设置管理架构 | 1 |
| `subpages/management/manage-role/index` | 设置管理员 | 1 |
| `subpages/management/addressbook/index` | 通信录 | 1 |
| `subpages/management/safty-list/index` | 安全管理 | 1 |
| `subpages/management/manageapp/index` | 安全管理 | 1 |
| `subpages/management/usenode/index` | 使用手册 | 1 |

### 50 · 任务（37 页）

目录：[`50-task/`](../50-task/task-overview.md) · 台账：[task-implementation](../50-task/task-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `subpages/task/index` | 任务 | 0 |
| `subpages/task/addTime/index` | 时间设置 | 2 |
| `subpages/task/task-export/index` | 导出任务 | 2 |
| `subpages/task/plan-staff-list/index` | 计划成员 | 2 |
| `subpages/task/template-group-list/index` | 任务分组 | 1 |
| `subpages/task/task-list/index` | 任务列表 | 1 |
| `subpages/task/task-sublist/index` | 任务列表 | 2 |
| `subpages/task/task-edit/index` | 编辑门店 | 2 |
| `subpages/task/task-group-list/index` | 任务列表 | 1 |
| `subpages/task/task-addAndEdit/index` | 添加任务 | 1 |
| `subpages/task/task-sudiAddAndEdit/index` | 添加任务 | 1 |
| `subpages/task/plan-addAndEdit/index` | 添加计划 | 1 |
| `subpages/task/task-select-list/index` | 任务列表 | 2 |
| `subpages/task/task-template-edit/index` | 模板编辑 | 1 |
| `subpages/task/task-template-list/index` | 模板管理 | 1 |
| `subpages/task/task-choose-list/index` | 任务模板列表 | 2 |
| `subpages/task/task-detail/index` | 任务详情 | 2 |
| `subpages/task/task-detail-b/index` | 任务详情 | 2 |
| `subpages/task/task-package-detail/index` | （无页面配置） | 2 |
| `subpages/task/task-package-context/index` | （无页面配置） | 3 |
| `subpages/task/plan-list/index` | 计划列表 | 1 |
| `subpages/task/plan-edit/index` | 编辑门店 | 2 |
| `subpages/task/plan-template-edit/index` | 模板编辑 | 1 |
| `subpages/task/plan-group-list/index` | 任务列表 | 1 |
| `subpages/task/plan-form-item/index` | 设置控件 | 2 |
| `subpages/task/plan-add/index` | — | 2 |
| `subpages/task/plan-detail/index` | 门店详情 | 1 |
| `subpages/task/plan-task-list/index` | 计划任务 | 3 |
| `subpages/task/planInfo-detail/index` | 计划详情 | 2 |
| `subpages/task/plan-group/index` | 计划内分组 | 2 |
| `subpages/task/task-form/index` | 创建任务 | 1 |
| `subpages/task/task-form/registration-form-setting/index` | 达人报名信息 | 2 |
| `subpages/task/task-form/shop-address/index` | 门店地址 | 2 |
| `subpages/task/task-risk-list/index` | 任务风险级 | 1 |
| `subpages/task/inspection/index` | 创建任务 | 1 |
| `subpages/task/inspection/registration-form-setting/index` | 巡检任务项 | 2 |
| `subpages/task/group-select-list/index` | 分组列表 | 2 |

### 60 · 门店与铺位（42 页）

目录：[`60-shop/`](../60-shop/shop-overview.md) · 台账：[shop-implementation](../60-shop/shop-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `pages/subpackage/place/place-list/index` | 门店号列表 | 1 |
| `pages/subpackage/place/place-edit/index` | — | 2 |
| `subpages/shop/index` | 门店 | 0 |
| `subpages/shop/shop-list/index` | 门店列表 | 1 |
| `subpages/shop/shop-template-edit/index` | 模板编辑 | 1 |
| `subpages/shop/shop-detail/index` | 门店详情 | 2 |
| `subpages/shop/shop-edit/index` | 创建门店 | 1 |
| `subpages/shop/shop-rule/index` | 配置使用范围和管理规则 | 1 |
| `subpages/shop/shop-rule-edit/index` | 设置管理规则 | 2 |
| `subpages/shop/shop-tag-info/index` | 门店标签管理 | 1 |
| `subpages/shop/group-tag-list/index` | 网格列表 | 1 |
| `subpages/shop/defined-tag-list/index` | 门店管理架构管理 | 1 |
| `subpages/shop/defined-shopTag-list/index` | 门店分组管理 | 2 |
| `subpages/shop/tag-detail/index` | 网格详情 | 2 |
| `subpages/shop/shop-city-list/index` | 城市架构 | 1 |
| `subpages/shop/shop-select-list/index` | 订单列表 | 2 |
| `subpages/shop/shop-staff-list/index` | 门店成员 | 2 |
| `subpages/shop/shop-event-list/index` | 设备详情 | 1 |
| `subpages/shop/shop-group-configuration/index` | 裂变群链接列表 | 1 |
| `subpages/shop/shop-select-configuration/index` | 订单列表 | 3 |
| `subpages/shop/shop-group-setup/index` | 创建门店 | 2 |
| `subpages/shop/shop-checked/index` | 门店组 | 2 |
| `subpages/shop/shop-money-list/index` | 第三方平台绑定 | 2 |
| `subpages/shop/shop-ranking/index` | 门店排行 | 2 |
| `subpages/shop/shop-task-ranking/index` | 门店排行 | 2 |
| `subpages/shop/shop-info/index` | 门店详情 | 2 |
| `subpages/shop/definedtag-info/index` | 战区详情 | 2 |
| `subpages/shop/shop-group-list/index` | 门店分组 | 1 |
| `subpages/shop/shop-grid-list/index` | 门店网格列表 | 1 |
| `subpages/shop/shop-grid-select-list/index` | 门店网格列表 | 2 |
| `subpages/shop/group-select-list/index` | 分组列表 | 2 |
| `subpages/poi/index` | 点位 | 0 |
| `subpages/poi/poi-list/index` | 点位列表 | 1 |
| `subpages/poi/poi-edit/index` | 新增点位 | 1 |
| `subpages/poi/poi-detail/index` | 点位详情 | 2 |
| `subpages/poi/pob-list/index` | 商业体列表 | 1 |
| `subpages/poi/pob-detail/index` | 商业体详情 | 2 |
| `subpages/poi/template-group-list/index` | 点位分组 | 1 |
| `subpages/poi/template-select-list/index` | 点位列表 | 2 |
| `subpages/poi/radio-list/index` | 单选列表 | 2 |
| `subpages/poi/pob-from/index` | 新增商业体 | 1 |
| `subpages/poi/cert-from/index` | 新增授权 | 1 |

### 70 · 门店号与设备（34 页）

目录：[`70-ip-equipment/`](../70-ip-equipment/ipe-overview.md) · 台账：[ipe-implementation](../70-ip-equipment/ipe-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `subpages/ip/index` | 门店号 | 0 |
| `subpages/ip/ip-all-list/index` | 门店号列表 | 1 |
| `subpages/ip/ip-detail/index` | 门店号详情 | 2 |
| `subpages/ip/ip-edit/index` | 创建门店号 | 1 |
| `subpages/ip/ip-event-list/index` | 设备详情 | 1 |
| `subpages/ip/ip-group-list/index` | 门店号分组管理 | 1 |
| `subpages/ip/ip-group-select-list/index` | 门店号列表 | 2 |
| `subpages/ip/ip-info/index` | 门店详情 | 2 |
| `subpages/ip/ip-template-design/index` | 配置门店号页面 | 1 |
| `subpages/ip/ip-template-edit/index` | 模板编辑 | 2 |
| `subpages/ip/ip-template-list/index` | 门店号模板列表 | 1 |
| `subpages/ip/ip-template-preview/index` | 门店号模板预览 | 1 |
| `subpages/ip/ip-tableStickers-list/index` | 桌贴模板列表 | 1 |
| `subpages/ip/ip-tableStickers-preview/index` | 门店号模板预览 | 2 |
| `subpages/ip/ip-tableStickers-edit/index` | 模板编辑 | 2 |
| `subpages/ip/ip-select-list/index` | 选择列表 | 2 |
| `subpages/ip/ip-poster-list/index` | 海报模板列表 | 2 |
| `subpages/ip/ip-tableTemplate-list/index` | 桌台模板列表 | 1 |
| `subpages/ip/ip-template-group-list/index` | 分组列表 | 3 |
| `subpages/ip/ip-tableTemplate-edit/index` | 模板编辑 | 2 |
| `subpages/equipment/index` | 接龙 | 0 |
| `subpages/equipment/equipment-list/index` | 设备列表 | 1 |
| `subpages/equipment/equipment-info/index` | 设备详情 | 2 |
| `subpages/equipment/equipment-edit/index` | 设备 | 1 |
| `subpages/equipment/equipment-template-list/index` | 设备模板列表 | 1 |
| `subpages/equipment/equipment-template-edit/index` | 添加设备模板 | 2 |
| `subpages/equipment/inspection-template-list/index` | 巡检模板列表 | 1 |
| `subpages/equipment/inspection-template-edit/index` | 添加巡检模板 | 2 |
| `subpages/equipment/equipment-inspection/index` | 填写巡检 | 2 |
| `subpages/equipment/equipment-inspection-record/index` | 设备检查记录 | 3 |
| `subpages/equipment/equipment-inspection-info/index` | 巡检记录 | 2 |
| `subpages/equipment/equipment-group-list/index` | 内容库分组 | 1 |
| `subpages/equipment/equipment-select-list/index` | 任务列表 | 2 |
| `subpages/equipment/group-select-list/index` | 选择列表 | 2 |

### 80 · 商品与交易（44 页）

目录：[`80-commerce/`](../80-commerce/com-overview.md) · 台账：[com-implementation](../80-commerce/com-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `pages/subpackage/coupons/index` | 卡劵 | 0 |
| `pages/subpackage/coupons/coupons-rule/index` | 配置使用范围和管理规则 | 1 |
| `pages/subpackage/coupons/coupons-list/index` | 卡劵列表 | 1 |
| `pages/subpackage/coupons/coupons-detail/index` | 卡劵详情 | 2 |
| `pages/subpackage/coupons/coupons-rule-edit/index` | 设置管理规则 | 2 |
| `pages/subpackage/coupons/coupons-template-edit/index` | 模板管理 | 1 |
| `pages/subpackage/coupons/coupons-template-list/index` | 卡券模板管理 | 1 |
| `pages/subpackage/coupons/coupons-edit/index` | 创建卡券 | 1 |
| `pages/subpackage/coupons/template-group-list/index` | 任务分组 | 1 |
| `pages/subpackage/coupons/coupons-select-list/index` | 任务列表 | 2 |
| `pages/subpackage/transaction/index` | 交易 | 0 |
| `pages/subpackage/transaction/transaction-rule/index` | 配置使用范围和管理规则 | 1 |
| `pages/subpackage/transaction/transaction-rule-edit/index` | 设置管理规则 | 2 |
| `pages/subpackage/transaction/transaction-detail/index` | 订单详情 | 2 |
| `pages/subpackage/transaction/transaction-refund/index` | 退款申请 | 1 |
| `pages/subpackage/transaction/transaction-refund-request/index` | 订单详情 | 2 |
| `pages/subpackage/transaction/new-list/index` | 订单列表 | 1 |
| `subpages/activitys/index` | 接龙 | 0 |
| `subpages/activitys/activitys-list/index` | 活动列表 | 1 |
| `subpages/activitys/activitys-list-two/index` | 活动列表 | 1 |
| `subpages/activitys/activitys-rule/index` | 配置使用范围和管理规则 | 3 |
| `subpages/activitys/activitys-detail/index` | 接龙详情 | 2 |
| `subpages/activitys/activitys-rule-edit/index` | 设置管理规则 | 4 |
| `subpages/activitys/activitys-template-edit/index` | 模板编辑 | 1 |
| `subpages/activitys/activitys-turnplate-edit/index` | 模板编辑 | 5 |
| `subpages/activitys/activitys-list-new/index` | 选择模版 | 4 |
| `subpages/activitys/activitys-manage-list/index` | 接龙模版 | 3 |
| `subpages/activitys/activitys-info/index` | 接龙详情 | 3 |
| `subpages/activitys/template-group-list/index` | 任务分组 | 1 |
| `subpages/activitys/activitys-select-list/index` | 任务列表 | 2 |
| `subpages/activitys/group-select-list/index` | 分组列表 | 3 |
| `subpages/product/index` | 接龙 | 0 |
| `subpages/product/product-list/index` | 商品列表 | 1 |
| `subpages/product/product-list-new/index` | 商品列表 | 1 |
| `subpages/product/product-edit/index` | 创建商品 | 2 |
| `subpages/product/product-edit-new/index` | 创建商品 | 1 |
| `subpages/product/product-detail/index` | 商品详情 | 2 |
| `subpages/product/product-info/index` | 商品详情 | 2 |
| `subpages/product/product-template-edit/index` | 模板编辑 | 1 |
| `subpages/product/product-template-list-new/index` | 商品列表 | 1 |
| `subpages/product/product-shop-list/index` | 商品列表 | 1 |
| `subpages/product/product-select-list/index` | 任务列表 | 2 |
| `subpages/product/template-group-list-product/index` | 上下游分组 | 1 |
| `subpages/product/group-select-list/index` | 选择列表 | 2 |

### 90 · 素材与内容（37 页）

目录：[`90-content/`](../90-content/cnt-overview.md) · 台账：[cnt-implementation](../90-content/cnt-implementation.md)

{cols: 56% 26% auto}

| 路由 | 标题 | 跳数 |
|---|---|---|
| `subpages/content/content-create/index` | 创建任务 | 1 |
| `subpages/content/content-group-list/index` | 内容库分组 | 2 |
| `subpages/content/content-groupnrk-list/index` | 内容库分组 | 1 |
| `subpages/content/content-groupsc-list/index` | 内容库分组 | 1 |
| `subpages/content/content-select-list/index` | 任务列表 | 2 |
| `subpages/content/content-select-list-two/index` | 任务列表 | 3 |
| `subpages/content/content-select-listnrk/index` | 任务列表 | 2 |
| `subpages/content/content-select-listsc/index` | 任务列表 | 2 |
| `subpages/content/content-select-listsp-two/index` | 任务列表 | 3 |
| `subpages/content/notice-detail/index` | 素材详情 | 4 |
| `subpages/content/content-staff-list/index` | 门店成员 | 2 |
| `subpages/content/group-select-list/index` | 分组列表 | 2 |
| `subpages/content/content-select-list-source/index` | 任务列表 | 2 |
| `subpages/channel/channel-list/index` | — | 1 |
| `subpages/channel/channel-detail/index` | — | 2 |
| `subpages/channel/channel-new-list/index` | 频道分组 | 1 |
| `subpages/channel/channel-group-list/index` | 频道分组 | 2 |
| `subpages/channel/channel-create/index` | 创建频道 | 1 |
| `subpages/channel/channel-two-list/index` | 频道列表 | 1 |
| `subpages/channel/channel-chi-list/index` | 子频道 | 3 |
| `subpages/channel/channel-chitwo-list/index` | 子频道分组 | 4 |
| `subpages/channel/channel-grouping-list/index` | 频道分组 | 2 |
| `subpages/channel/channelgrouping-select-list/index` | 频道列表 | 3 |
| `subpages/channel/channel-update/index` | 修改频道 | 3 |
| `subpages/source/index` | 素材 | 0 |
| `subpages/source/source-list/index` | 素材列表 | 1 |
| `subpages/source/source-detail/index` | 素材详情 | 2 |
| `subpages/source/source-detail-two/index` | 素材详情 | 2 |
| `subpages/source/source-detail-yxdt/index` | 素材详情 | 2 |
| `subpages/source/source-create/index` | 创建素材 | 1 |
| `subpages/source/content-depot-list/index` | 内容库列表 | 1 |
| `subpages/source/source-detailXin/index` | 内容详情 | 2 |
| `subpages/source/source-content-select/index` | 标签列表 | 3 |
| `subpages/source/source-qw2-create/index` | 添加素材 | 1 |
| `subpages/source/source-product-update/index` | 添加素材 | 2 |
| `subpages/source/source-select-list/index` | 任务列表 | 3 |
| `subpages/source/source-wxVideo/index` | 添加素材 | 2 |


## 三 · 不可达与排除汇总

{cols: 24% auto}

| 类别 | 说明 |
|---|---|
| **00 排除 16 页** | `main/two/index`（tabBar 占位死页）· `pages/me/index`（仅非企微，壳不渲染）· `native/.../productUnitEdit`（入口已注释）· `native/.../takeaway/productAdd_ta`（无登记入口）· `pages/subpackage/sidebar/` 下 12 页（企业话术 sidebar、物料 table、newPoster、poster 系列、bind-desk list/add/add-item，入口均在注释或未登记页里）；明细见 [台账第四节](app-implementation.md) |
| **各模块不可达** | 脚本判"否"的页面，由各模块台账第四节逐页说明 |
| **未归属 17 页** | 下表：路由前缀不属于任何模块且无入口（多为老版本/废弃功能：客诉、到期列表、答题奖励、旧素材/海报、旧 data 标签规则等），不重构 |
| **未注册但被引用的路由** | `/pages/index/index`、`/pages/install/index`、`/pages/manager/corp-secret/index`、`/pages/peoplePackage/peoplePackage-edit/index`、`/subpackage/sidebar/table/table-info/index`（缺 `pages/` 前缀）、`native/.../catalogAdd_ta` 等，跳转必失败，重构时按各页说明处理 |

### 未归属模块（全部新版不可达）

{cols: 56% auto}

| 路由 | 标题 |
|---|---|
| `pages/subpackage/activity/question-reward/index` | 答题奖励 |
| `pages/subpackage/account/expire-list/index` | 到期列表 |
| `pages/subpackage/complaint-form/complaint-form-list/index` | 客诉列表 |
| `pages/subpackage/complaint-form/complaint-form-info/index` | 客诉表单 |
| `pages/subpackage/complaint-form/complaint-form-statis/index` | 客诉数据 |
| `pages/subpackage/catalog/catalog-list/index` | 分类列表 |
| `pages/subpackage/catalog/catalog-edit/index` | 新增分类 |
| `pages/subpackage/poster/poster-info/index` | 活码海报 |
| `pages/subpackage/data/index` | 标签 |
| `pages/subpackage/data/data-edit/index` | 编辑门店 |
| `pages/subpackage/data/data-rule/index` | 配置使用范围和管理规则 |
| `pages/subpackage/data/data-rule-edit/index` | 设置管理规则 |
| `pages/subpackage/manage/corp-secret/index` | 客户联系 |
| `subpages/files/files-edit/index` | 新增素材 |
| `subpages/files/files-list/index` | 素材列表 |
| `subpages/poster/poster-files-edit/index` | 添加海报 |
| `subpages/poster/poster-files-list/index` | 海报管理 |

## 四 · 原生分包方案

**原则：未合并的页沿用原路由；合并后的页用新路由，旧路由不登记、调用方按各模块台账同步改。** 源码（含 native）有约 2500 处以字符串硬编码的路由，重构后路由集中在各分包的 `routes.js` 常量里，页面不再手写路径字符串；目录沿用原结构，只调整"哪个目录作为分包 root"。微信允许 root 取更深一级目录，所以把 Taro 版 107 页的 `pages/subpackage` 拆成 `pages/subpackage/<功能>` 多个兄弟分包（root 之间不能嵌套，故不再保留 `pages/subpackage` 这一层 root）。

{cols: 22% auto}

| 决策 | 内容 |
|---|---|
| **主包** | `pages/page-tabBar/index`（壳，`pages[0]`；闪屏页取消）；五个 Tab 内容做成主包自定义组件，放 `/tabs/home`、`/tabs/space`、`/tabs/customer`、`/tabs/data`、`/tabs/manager`（**不能**放回 `pages/index` 等目录，因为 `pages/index` 仍是分包 root，主包不能引用分包文件） |
| **主包公共代码** | `utils/`（request、login、seller、wx、shop、storage）、`components/`（Card、list-item、empty、navigation-bar、tab-bar）、`taro-base/contactPlugin`（企微开放数据） |
| **echarts** | `ec-canvas` + echarts 定制包体积大，单独放分包 `packages/echarts`，数据 Tab 用"分包异步化"（`componentPlaceholder`）引用，避免主包超 2MB |
| **taro-ui** | 不引入；按 01 模块规则自建等价组件，分包内共享组件放该分包 `components/` |
| **分包粒度** | 按模块 × 源目录切 41 个分包（见下表）；单包页数最多 37（任务），预计均远低于 2MB |
| **预下载** | 壳页面 `preloadRule` 预下载 `pkg-comp`（选择器页高频）与 `pkg-app-misc`；单页预下载总量需 ≤2MB |
| **按需注入** | `lazyCodeLoading: "requiredComponents"`（Taro 版注释掉了，原生建议开启） |
| **原生页** | `src/native` 不整目录搬：商品链重写为 `pages/store-product/{list,form,catalog}`，券页并入 80 卡券分包，只迁 `codeMap.js` 与商品常量（见 00 台账 2.2） |

### 4.1 分包清单

{cols: 22% 38% 10% auto}

| 分包名 | root | 页数 | 模块 |
|---|---|---|---|
| pkg-app-misc | `pages/index` | 2 | 00 |
| pkg-app-sub | `pages/subpackage/attachment` | 1 | 00 |
| pkg-app-success | `pages/subpackage/success` | 1 | 00 |
| pkg-app-template | `pages/subpackage/template` | 1 | 00（重构后合并） |
| pkg-app-menu | `pages/subpackage/secondMenu` | 1 | 00 |
| pkg-store-product | `pages/store-product` | 3 | 00（重构后，替代 `native`） |
| pkg-comp | `compon` | 6 | 01（重构后合并） |
| pkg-home-cal | `pages/subpackage/calendar` | 3 | 10 |
| pkg-home-mission | `subpages/mission` | 1 | 10 |
| pkg-home-subpacket | `subpacket` | 2 | 10 |
| pkg-home-starmaps | `star-maps/pages` | 1 | 10 |
| pkg-ic-union | `subpages/union` | 1 | 20 |
| pkg-ic-connect | `subpages/connect` | 19 | 20 |
| pkg-ic-stream | `subpages/stream` | 16 | 20 |
| pkg-cus | `subpages/customer` | 19 | 30 |
| pkg-cus-groupchat | `pages/subpackage/groupchat` | 4 | 30 |
| pkg-cus-employee | `pages/subpackage/employee` | 1 | 30 |
| pkg-cus-coupon | `pages/subpackage/coupon` | 1 | 30 |
| pkg-cus-order | `pages/subpackage/order` | 1 | 30 |
| pkg-cus-market | `pages/subpackage/market` | 2 | 30 |
| pkg-ent-mgmt | `subpages/management` | 7 | 40 |
| pkg-ent-team | `subpages/team` | 11 | 40 |
| pkg-ent-safety | `pages/subpackage/safety-center` | 6 | 40 |
| pkg-ent-tag | `pages/subpackage/tag` | 10 | 40 |
| pkg-ent-biz | `pages/subpackage/business-center` | 7 | 40 |
| pkg-ent-roles | `pages/subpackage/roles` | 1 | 40 |
| pkg-task | `subpages/task` | 37 | 50 |
| pkg-shop-poi | `subpages/poi` | 11 | 60 |
| pkg-shop | `subpages/shop` | 29 | 60 |
| pkg-shop-place | `pages/subpackage/place` | 2 | 60 |
| pkg-ip | `subpages/ip` | 20 | 70 |
| pkg-equipment | `subpages/equipment` | 14 | 70 |
| pkg-com-product | `subpages/product` | 13 | 80 |
| pkg-com-activitys | `subpages/activitys` | 14 | 80 |
| pkg-com-trans | `pages/subpackage/transaction` | 7 | 80 |
| pkg-com-coupons | `pages/subpackage/coupons` | 10 | 80 |
| pkg-cnt-source | `subpages/source` | 13 | 90 |
| pkg-cnt-content | `subpages/content` | 13 | 90 |
| pkg-cnt-channel | `subpages/channel` | 11 | 90 |
| **合计 39 个分包** | | **322** | 00、01 两行已按重构后页数；其余模块仍为 Taro 可达页数，待各模块重构后页面清单齐后由 `gen-app-json.js` 重生成 |

### 4.2 体积预算

{cols: 26% 20% auto}

| 项 | 上限 | 预估与对策 |
|---|---|---|
| 主包 | 2MB | 壳 + 5 个 Tab 组件 + 公共 utils/components + contactPlugin；Tab 组件里的图表依赖走异步分包；原生实现后实测（见第六节） |
| 单个分包 | 2MB | 最大候选：`subpages/task`（37 页）、`subpages/shop`（29 页）、`subpages/ip`（20 页，含门店号设计器与 store）；超限时按二级目录再拆 |
| 总包 | 20MB | 339 个分包页 + 主包；图片一律走 CDN（源码已如此），不进包 |
| 预下载 | 每页 ≤2MB | 壳只预下载 2 个小包 |

## 五 · app.json 草案

> 由本页第二节可达清单生成：pages 为主包一页（壳），subPackages 每行一个分包；00、01 两个模块已换成重构后页面，其余模块仍为 Taro 可达清单，待各模块重构后页面清单齐后重生成；`window` 默认标题由 "WeChat" 改为"飞冰互联"；不再声明 `tabBar`（自绘壳）。新增/剔除页面后需重新生成。

```json
{
  "pages": ["pages/page-tabBar/index"],
  "subPackages": [
    {"root":"pages/index","name":"pkg-app-misc","pages":["guide/index","me/index"]},
    {"root":"pages/subpackage/attachment","name":"pkg-app-sub","pages":["attachment-edit/index"]},
    {"root":"pages/subpackage/success","name":"pkg-app-success","pages":["index"]},
    {"root":"pages/subpackage/template","name":"pkg-app-template","pages":["index"]},
    {"root":"pages/subpackage/secondMenu","name":"pkg-app-menu","pages":["index"]},
    {"root":"pages/store-product","name":"pkg-store-product","pages":["list/index","form/index","catalog/index"]},
    {"root":"compon","name":"pkg-comp","pages":["staff-picker/index","tag-picker/index","type-list/index","type-form/index","catalog-list/index","trends-list/index"]},
    {"root":"pages/subpackage/calendar","name":"pkg-home-cal","pages":["action-edit/index","action-record/index","action-detail/index"]},
    {"root":"subpages/mission","name":"pkg-home-mission","pages":["task-addAndEdit/enclosure-setting/index"]},
    {"root":"subpacket","name":"pkg-home-subpacket","pages":["task/task-form/registration-form-setting/index","task/task-form/shop-address/index"]},
    {"root":"star-maps/pages","name":"pkg-home-starmaps","pages":["task/addItem/index"]},
    {"root":"subpages/union","name":"pkg-ic-union","pages":["union-add/index"]},
    {"root":"subpages/connect","name":"pkg-ic-connect","pages":["connect-list/index","connect-edit/index","connect-detail/index","connect-introduce/index","connect-data-radar/index","connect-partners-list/index","connect-partners-school/index","connect-customer-list/index","connect-growth-manage/index","connect-permission-manage/index","connect-clue/index","connect-development/index","connect-content/index","connect-apply-list/index","connect-market/index","connect-report-list/index","connect-report-edit/index","connect-investment/index","connect-plan/index"]},
    {"root":"subpages/stream","name":"pkg-ic-stream","pages":["index","stream-list/index","stream-detail/index","stream-seller-list/index","stream-seller-detail/index","stream-type/index","stream-add/index","template-select-list/index","staff-select-list/index","pos-add/index","seller-type/index","stream-group-list/index","stream-select-list/index","template-group-list-merchant/index","merchant-select-list/index","group-select-list/index"]},
    {"root":"subpages/customer","name":"pkg-cus","pages":["seller-detail/index","user-detail/index","user-detail-new/index","user-detail-activity-list/index","user-detail-event-list/index","customer-field/index","customer-followup/index","follower-list/index","groupchat-detail/index","inspection-template-list/index","inspection-template-edit/index","customer-edit/index","customer-base/index","customer-limit/index","index","customer-list/index","clientele/index","clientele-group-list/index","clientele-select-list/index"]},
    {"root":"pages/subpackage/groupchat","name":"pkg-cus-groupchat","pages":["groupchat-list/index","groupchat-detail/index","groupchat-template-list/index","groupchat-template-edit/index"]},
    {"root":"pages/subpackage/employee","name":"pkg-cus-employee","pages":["employee-list/index"]},
    {"root":"pages/subpackage/coupon","name":"pkg-cus-coupon","pages":["coupon-list/index"]},
    {"root":"pages/subpackage/order","name":"pkg-cus-order","pages":["order-list/index"]},
    {"root":"pages/subpackage/market","name":"pkg-cus-market","pages":["market-list/index","market-pay/index"]},
    {"root":"subpages/management","name":"pkg-ent-mgmt","pages":["index","manage-rule/index","manage-role/index","addressbook/index","safty-list/index","manageapp/index","usenode/index"]},
    {"root":"subpages/team","name":"pkg-ent-team","pages":["team-list/index","team-rule/index","shopTeam-detail/index","team-rule-edit/index","team-template-edit/index","team-select-list/index","team-manage-list/index","manageTeam-detail/index","team-staff-list/index","team-manage-staff-list/index","team-invite-member/index"]},
    {"root":"pages/subpackage/safety-center","name":"pkg-ent-safety","pages":["index","role-list/index","rule-list/index","role-rule/index","app-manage/index","author-manage/index"]},
    {"root":"pages/subpackage/tag","name":"pkg-ent-tag","pages":["index","tag-list/index","tag-add/index","tag-info/index","tag-statis/index","tag-group-list/index","tag-group-edit/index","tag-select-list/index","tag-rule/index","tag-rule-edit/index"]},
    {"root":"pages/subpackage/business-center","name":"pkg-ent-biz","pages":["index","seat/index","serviceshop/index","shoplist/index","refund-list/index","shopall-list/index","shop-seatlist/index"]},
    {"root":"pages/subpackage/roles","name":"pkg-ent-roles","pages":["roles-list/index"]},
    {"root":"subpages/task","name":"pkg-task","pages":["index","addTime/index","task-export/index","plan-staff-list/index","template-group-list/index","task-list/index","task-sublist/index","task-edit/index","task-group-list/index","task-addAndEdit/index","task-sudiAddAndEdit/index","plan-addAndEdit/index","task-select-list/index","task-template-edit/index","task-template-list/index","task-choose-list/index","task-detail/index","task-detail-b/index","task-package-detail/index","task-package-context/index","plan-list/index","plan-edit/index","plan-template-edit/index","plan-group-list/index","plan-form-item/index","plan-add/index","plan-detail/index","plan-task-list/index","planInfo-detail/index","plan-group/index","task-form/index","task-form/registration-form-setting/index","task-form/shop-address/index","task-risk-list/index","inspection/index","inspection/registration-form-setting/index","group-select-list/index"]},
    {"root":"subpages/poi","name":"pkg-shop-poi","pages":["index","poi-list/index","poi-edit/index","poi-detail/index","pob-list/index","pob-detail/index","template-group-list/index","template-select-list/index","radio-list/index","pob-from/index","cert-from/index"]},
    {"root":"subpages/shop","name":"pkg-shop","pages":["index","shop-list/index","shop-template-edit/index","shop-detail/index","shop-edit/index","shop-rule/index","shop-rule-edit/index","shop-tag-info/index","group-tag-list/index","defined-tag-list/index","defined-shopTag-list/index","tag-detail/index","shop-city-list/index","shop-select-list/index","shop-staff-list/index","shop-event-list/index","shop-group-configuration/index","shop-select-configuration/index","shop-group-setup/index","shop-checked/index","shop-money-list/index","shop-ranking/index","shop-task-ranking/index","shop-info/index","definedtag-info/index","shop-group-list/index","shop-grid-list/index","shop-grid-select-list/index","group-select-list/index"]},
    {"root":"pages/subpackage/place","name":"pkg-shop-place","pages":["place-list/index","place-edit/index"]},
    {"root":"subpages/ip","name":"pkg-ip","pages":["index","ip-all-list/index","ip-detail/index","ip-edit/index","ip-event-list/index","ip-group-list/index","ip-group-select-list/index","ip-info/index","ip-template-design/index","ip-template-edit/index","ip-template-list/index","ip-template-preview/index","ip-tableStickers-list/index","ip-tableStickers-preview/index","ip-tableStickers-edit/index","ip-select-list/index","ip-poster-list/index","ip-tableTemplate-list/index","ip-template-group-list/index","ip-tableTemplate-edit/index"]},
    {"root":"subpages/equipment","name":"pkg-equipment","pages":["index","equipment-list/index","equipment-info/index","equipment-edit/index","equipment-template-list/index","equipment-template-edit/index","inspection-template-list/index","inspection-template-edit/index","equipment-inspection/index","equipment-inspection-record/index","equipment-inspection-info/index","equipment-group-list/index","equipment-select-list/index","group-select-list/index"]},
    {"root":"subpages/product","name":"pkg-com-product","pages":["index","product-list/index","product-list-new/index","product-edit/index","product-edit-new/index","product-detail/index","product-info/index","product-template-edit/index","product-template-list-new/index","product-shop-list/index","product-select-list/index","template-group-list-product/index","group-select-list/index"]},
    {"root":"subpages/activitys","name":"pkg-com-activitys","pages":["index","activitys-list/index","activitys-list-two/index","activitys-rule/index","activitys-detail/index","activitys-rule-edit/index","activitys-template-edit/index","activitys-turnplate-edit/index","activitys-list-new/index","activitys-manage-list/index","activitys-info/index","template-group-list/index","activitys-select-list/index","group-select-list/index"]},
    {"root":"pages/subpackage/transaction","name":"pkg-com-trans","pages":["index","transaction-rule/index","transaction-rule-edit/index","transaction-detail/index","transaction-refund/index","transaction-refund-request/index","new-list/index"]},
    {"root":"pages/subpackage/coupons","name":"pkg-com-coupons","pages":["index","coupons-rule/index","coupons-list/index","coupons-detail/index","coupons-rule-edit/index","coupons-template-edit/index","coupons-template-list/index","coupons-edit/index","template-group-list/index","coupons-select-list/index"]},
    {"root":"subpages/source","name":"pkg-cnt-source","pages":["index","source-list/index","source-detail/index","source-detail-two/index","source-detail-yxdt/index","source-create/index","content-depot-list/index","source-detailXin/index","source-content-select/index","source-qw2-create/index","source-product-update/index","source-select-list/index","source-wxVideo/index"]},
    {"root":"subpages/content","name":"pkg-cnt-content","pages":["content-create/index","content-group-list/index","content-groupnrk-list/index","content-groupsc-list/index","content-select-list/index","content-select-list-two/index","content-select-listnrk/index","content-select-listsc/index","content-select-listsp-two/index","notice-detail/index","content-staff-list/index","group-select-list/index","content-select-list-source/index"]},
    {"root":"subpages/channel","name":"pkg-cnt-channel","pages":["channel-list/index","channel-detail/index","channel-new-list/index","channel-group-list/index","channel-create/index","channel-two-list/index","channel-chi-list/index","channel-chitwo-list/index","channel-grouping-list/index","channelgrouping-select-list/index","channel-update/index"]}
  ],
  "preloadRule": {"pages/page-tabBar/index":{"network":"all","packages":["pkg-comp","pkg-app-misc"]}},
  "window": {"backgroundTextStyle":"light","navigationBarBackgroundColor":"#fff","navigationBarTitleText":"飞冰互联","navigationBarTextStyle":"black"},
  "permission": {"scope.userLocation":{"desc":"您的位置信息将用于添加收货地址"}},
  "requiredPrivateInfos": ["chooseLocation","getLocation"],
  "plugins": {"contactPlugin":{"version":"2.2.5","provider":"wx5917c8c26f85c588"}},
  "lazyCodeLoading": "requiredComponents",
  "style": "v2",
  "sitemapLocation": "sitemap.json"
}
```

{cols: 26% auto}

| 与 Taro 版 app.config 的差异 | 原因 |
|---|---|
| 去掉 `tabBar`（custom，两项占位） | 壳自绘底栏，不依赖原生 tabBar；`main/two` 不再需要 |
| `pages/page-tabBar/index` 从分包移到主包并作 `pages[0]`，`main/index` 闪屏取消 | 首屏少一次 redirect 与一次分包下载 |
| `pages/subpackage` 拆成多个子 root | 单包体积可控；未合并页路由不变 |
| 只登记可达页 | 不可达 114 页不进包（Taro 版登记 455） |
| 不再有 `native` 分包 | 商品链重写为 `pages/store-product` 3 页，券页并入 80，选门店并入 60 |
| 开启 `lazyCodeLoading` | 按需注入，降低启动耗时 |
| 保留 `permission`、`requiredPrivateInfos`、`plugins.contactPlugin` | 定位与企微开放数据仍需要 |

## 六 · 待确认与规划

{cols: 8% auto 34%}

| # | 产品口径问题 | 建议默认做法 |
|---|---|---|
| U1 | [[待确认: 非企微（普通微信）链路（商城 market、我的）做不做（同 00 总览 U1）]] | 只做"非企微直接进 30 商城"，`pages/me/index` 不回到可达清单 |

已定案：被各模块判为"排除"的页一律不进 app.json（只登记重构后页面）；主包与最大分包体积在原生工程落地后实测，超限按二级目录再拆。

- [[规划: 各模块台账给出"重构后原生页数"后回填第一节"待定"格，并以重构后页面清单重生成 app.json]]
- [[规划: 写一个 `gen-app-json.js`，从各模块台账的重构后页面清单自动生成 app.json 与 `routes.js`，避免手工漂移]]
- [[规划: 原生工程实测主包与最大分包体积，回填 4.2]]
