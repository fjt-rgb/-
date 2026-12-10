---
title: 企业管理 · 安全 · 标签 · 商务 · 团队 总览
subtitle: 管理页"管理和安全"分组的四个中心 + 团队成员页 · 全局职位/权限模型的出处 · 新版本（newVersion）重构范围
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/pages/page-tabBar/index.tsx, src/config/let.ts, src/constants/typeList.ts, src/app.tsx, src/app.config.ts, src/subpages/management/index.tsx, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/pages/subpackage/safety-center/index.tsx, src/pages/subpackage/safety-center/role-list/index.tsx, src/pages/subpackage/safety-center/rule-list/index.tsx, src/pages/subpackage/safety-center/role-rule/index.tsx, src/pages/subpackage/safety-center/app-manage/index.tsx, src/pages/subpackage/safety-center/author-manage/index.tsx, src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-select-list/index.tsx, src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, src/subpages/team/team-staff-list/index.tsx, src/subpages/team/team-invite-member/index.tsx, taro-base/utils/seller.ts, taro-base/utils/index.ts, taro-base/services/uc/login.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/positions.ts]
---

> **一分钟读懂**
> **① 是什么** —— 管理 Tab（newVersion）"管理和安全"分组下的四个入口：**企业管理**、**安全中心**、**标签中心**、**商务中心**，外加被上下游模块借用的两张团队成员页；同时本模块是全局**职位/权限模型**的出处（`ADMIN` / `AREA_MANAGER` / `MANAGER` / `WAITER` + 企业自定义职位配置 `appletCustom`）。
> **② 给谁、什么场景** —— 仅 `ADMIN`（管理员）可见整个分组；企业管理员在企业微信里查看企业版本与席位、维护各类业务标签、配置标签线索规则、查看服务商/商户/席位/退款列表。
> **③ 能做什么** —— 真正读写后端的只有：标签组与标签增删改、标签线索规则保存、商务中心统计与四类列表（服务商 · 商户 · 席位 · 退款）、团队成员移除。企业管理与安全中心绝大部分是**静态原型页**（菜单无跳转、开关不落库、数字写死）。
> **④ 与其它模块的分工** —— 职位的读取与 Tab 裁剪机制归 00，本模块定义职位枚举与写入口；标签**选择器** `compon/tag/tag-select-list` 归 01；商务中心跳出的订单列表归 80、门店列表/详情归 60；团队成员页由 20（上下游）调用。
> **⑤ 现状** —— 新版没有任何支付调用和金额字段（"续费"按钮无事件，"账户余额"写死 `-`）；职位的**写入**只存在于老版本"角色列表"页；管理页"团队"入口已注释，`subpages/team` 下 25 张页面在新版只剩 2 张可达。
>
> 合同见 [企业管理架构](ent-architecture.md)，界面见 [企业管理原型](ent-prototype.md)，进度见 [企业管理台账](ent-implementation.md)。

## 一 · 定位与用户

**本模块回答"企业管理员在手机上能管企业的哪些东西、谁算管理员"。** 它挂在管理 Tab 的第一个分组，四个中心各自是一个独立分包入口。

{cols: 18% auto}

| 项 | 定义 |
|---|---|
| **一句话** | 企业级设置的移动端入口：企业信息、安全与角色、标签、商务（席位/服务商/退款） |
| **入口** | `pages/tool/index` 的 `newList[0]`「管理和安全」（`root: ['ADMIN']`）：企业管理 · 安全中心 · 标签中心 · 商务中心；「集成中心」已注释 |
| **用户** | 只有职位 `ADMIN`；服务商企业（`seller.type = FACILITATOR`）在商务中心看到额外的服务商视图 |
| **规模** | 新版可达并详写 30 页；排除 12 页（老版本/死链/注释入口） |
| **主色** | 导航栏 `#15c2c0`（企业管理系）；InfoPage 头部默认 `#ff7007`，标签详情 `#13c2c2` |

{cols: 26% 30% auto}

| 是 | 不是 | 原因 |
|---|---|---|
| 职位枚举与写入口的出处 | 权限判定的运行时 | 判定逻辑（`root` 数组、`getCustomList`）在 00 的壳与各页面里执行 |
| 标签的**定义**（标签组/标签） | 业务对象打标签 | 给门店/客户/任务打标签走 01 的标签选择器，由各业务模块完成 |
| 席位/服务商/退款的**查看** | 采购与支付 | 无下单、无 `wx.requestPayment`；订单列表跳 80 模块 |
| 安全中心"角色/规则/应用授权"的**界面** | 生效的权限规则 | 这些页面全部是静态数据或只改本地 state，不调后端 |

## 二 · 全景图

```
管理 Tab（newVersion，position = ADMIN）
└─ 管理和安全
   ├─ 企业管理 subpages/management/index ──┬─ 设置管理架构 manage-rule（静态部门）
   │                                       ├─ 设置管理员 manage-role（静态）
   │                                       ├─ 通讯录同步 addressbook（静态）
   │                                       ├─ 安全管理 safty-list（静态）
   │                                       ├─ 使用手册 usenode（三项空跳转）
   │                                       └─ 飞冰应用管理 manageapp（弹窗提示）
   ├─ 安全中心 safety-center/index（InfoPage：安全 | 管理）
   │     管理 ─┬─ 成员权限管理 role-rule ── rule-list（静态）
   │           ├─ 角色权限管理 role-list（静态角色）
   │           └─ 应用管理 app-manage ── author-manage（本地开关）
   ├─ 标签中心 tag/index（InfoPage：标签 | 管理）
   │     ├─ 企业全部标签数 → tag-list → tag-info → tag-statis
   │     ├─ 15 种标签类型 → tag-group-list ──→ tag-group-edit（增删改）
   │     └─ 管理 › 配置标签使用规则 tag-rule（保存 contents）
   └─ 商务中心 business-center/index（InfoPage：商务中心 | 管理）
         ├─ [服务商视图] 服务商 serviceshop · 商家 shoplist · 门店(60) · 席位 seat
         │              商务统计数据（仅平台企业）→ shopall-list → shop-seatlist → 门店详情(60)
         └─ 管理 › 席位管理 seat · 订单管理(80) · 退款管理 refund-list

上下游（20 模块）── stream/index ── 邀请成员 team/team-invite-member
                └─ stream-detail ─ 移除成员 team/team-staff-list
客户详情（30）── 打客户标签 ── tag/tag-select-list
```

1. **四个中心是平行入口**，彼此只有一条横向链接：管理页 newList 里没有"团队"，团队成员页只被 20 模块借用。
2. **InfoPage 双页签**（安全中心、标签中心、商务中心、标签详情）是同一个 taro-base 组件：上方彩色头 + 内容，底部 AtTabBar 切"管理"。重构时做成一个公共组件（归 01）。
3. **灰色功能很多**：企业管理六个子页、安全中心五个子页基本没有数据；重构时界面保留为需求参考，所有无目标项统一弹"开发中"，占位数字未定接口前隐藏。

## 三 · 核心能力

{cols: 18% 40% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| **企业总览菜单** | 一屏看到组织管理、接口付费、企业设置、安全、服务、应用六组入口；未开发项弹"开发中/请前往PC端/企业微信后台" | `subpages/management/index` |
| **标签组管理** | 按 15 种标签类型分别维护标签组（catalog）和组内标签，新建/改名/删除 | `tag/index` · `tag-group-list` · `tag-group-edit` · `tag-list` |
| **标签详情** | 标签名、类型、分组、创建时间、小程序码（覆盖数等为写死数字） | `tag-info` · `tag-statis` |
| **标签线索规则** | 选线索类型（企微标签/团餐/招商加盟）+ 选标签，保存为企业级规则 | `tag-rule` |
| **商务概览** | 企业版到期日、授权/空闲席位数、门店新增曲线；服务商企业看服务商/商家/门店/席位四个数 | `business-center/index` |
| **席位/服务商/商户/退款列表** | 搜索 + 列表 + 批量操作底栏（多数操作无实效） | `seat` · `serviceshop` · `shoplist` · `refund-list` |
| **平台企业看全网** | 平台企业（`wwa0eca081a49d28e9`）按服务商/商户/全部门店浏览，再看某企业的店铺授权有效期 | `shopall-list` · `shop-seatlist` |
| **团队成员移除** | 从一个"店铺"的成员中勾选并移除 | `team/team-staff-list` |
| **安全/角色/应用授权界面** | 系统角色、角色规则、应用功能开关的界面样子（不生效） | `safety-center/*` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 过程 |
|---|---|
| **管理员新建一组客户标签** | 管理 › 标签中心 › 标签类型「客户标签」→ 标签管理页「添加标签组」→ 输入组名、逐个添加标签 → 完成：先建 catalog，再逐个 POST 标签 → 返回列表刷新 |
| **服务商查看席位** | 管理 › 商务中心（服务商企业显示服务商视图）→ 点「席位」→ 席位列表（code、门店、来源、激活/到期时间）|
| **配置招商加盟线索规则** | 标签中心 › 管理 › 配置标签使用规则 → 线索类型选「招商加盟」→ 选择标签 → 创建规则（写 `contents` 类型 `CONTENTS_TYPE_TAG_RULE`）|
| **查看退款申请** | 商务中心 › 管理 › 退款管理 → 列表显示审核中/同意/拒绝；点行跳退款详情（页面未注册，跳转失败）|
| **上下游里移除成员** | 上下游详情（20）成员区「－」→ 团队成员页勾选 → 确认移除 |

## 五 · 与其它模块的分工

{cols: 18% auto}

| 模块 | 关系 |
|---|---|
| **00 应用壳** | 管理页 `newList`、Tab 裁剪、`getStaffPosition()`、`appletCustom` 写入（登录时）都在 00；本模块提供职位枚举、职位写入接口与自定义职位的数据来源说明（见架构页第七节） |
| **01 公共组件** | InfoPage、Filter、Table、CustomGrid、EchartsOptions/CustomEcharts、Empty、DocHeader、AtCardX、contactPlugin、标签选择器 `compon/tag/tag-select-list`、类型选择 `compon/list/select-type-list` |
| **20 互联（上下游）** | 调用本模块 `team-invite-member`、`team-staff-list` |
| **30 客户** | 客户详情复用 taro-base 页面，打标签时跳本模块 `tag/tag-select-list` |
| **50 任务** | 安全中心"创建一个账户"按钮实际进入任务类型选择（源码从任务中心拷来，重构后隐藏）；`taro-base/pages/subpages/task/task-manage-detail` 也引用 `team-staff-list`，但本 App 未注册/未复用该页，不算入口 |
| **60 门店** | 商务中心「门店」→ `subpages/shop/shop-list`；店铺行 → `subpages/shop/shop-detail`；席位批量操作 → `subpages/shop/shop-batch/shop-batch-download` |
| **80 商务交易** | 「订单管理」→ `pages/subpackage/transaction/new-list` |

## 六 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| 1 | [[待确认: 安全中心/企业管理的角色、规则、应用授权、安全设置是否要做成真正生效的功能（需后端接口），还是长期作为说明性静态页]] |
| 2 | [[待确认: 新版本没有任何修改员工职位的界面（老版本 roles-list 才有），重构后管理员如何设管理员/店长/督导]] |
| 3 | [[待确认: 商务中心"续费""账户管理""互通账号管理""发票管理""提现管理"是否需要接支付或外链；当前全部无动作]] |
| 4 | [[规划: 团队（subpages/team）整套在新版不可达；若产品要恢复团队入口，需单独立项，数据走 uc/teams]] |
