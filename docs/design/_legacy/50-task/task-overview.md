---
title: 任务 · 计划 · 巡检 · 总览
subtitle: 管理页「组织和协同」里的「任务」入口 · 任务首页三 Tab（任务 · 计划 · 管理）· 类型驱动的四套创建表单 · 只写新版本
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/task/index.tsx, src/constants/typeList.ts, src/config/let.ts, src/subpages/task/task-list/index.tsx, src/subpages/task/task-detail/index.tsx, src/subpages/task/task-detail-b/index.tsx, src/subpages/task/task-addAndEdit/index.tsx, src/subpages/task/task-form/**, src/subpages/task/inspection/**, src/subpages/task/plan-*/**, src/subpages/task/template-group-list/index.tsx, src/subpages/task/task-risk-list/index.tsx, src/compon/list/select-type-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/config/let.ts, taro-base/config/typeList.ts, taro-base/services/mc/task_v2.ts, taro-base/services/mc/plan.ts, taro-base/pages/task/addTime/index.tsx, taro-base/pages/plan/**]
---

> **一分钟读懂**
> **① 是什么** —— 管理页（新版 `newList`）「组织和协同」分组里的**任务**入口 `/subpages/task/index`。一个分包 `subpages/task` 同时承载三件事：**任务**（`/mc/v2/tasks`，协同执行的基本单元，按人派发或达人报名）、**计划**（`/mc/v1/plans`，由多组任务组成的工作清单）、**巡检**（任务类型 `TASK_TYPE_WX_INSPECTION`，配一张巡检项表单）。
> **② 给谁** —— 分组 `root: ['ADMIN']`，只有管理员看得到这个入口。被派发任务的员工、报名任务的达人不在本小程序里执行，执行端不在本模块。
> **③ 能做什么** —— 看任务和计划的统计与动态；按 16 种内置类型或企业自定义类型**创建任务**（企微/项目类走通用表单，抖音/媒体类走达人任务表单，企微巡检走巡检表单）；列表筛选、开关、删除、批量改标签；在详情里看执行人、审核报名、关联计划、改分组和标签；建计划、建计划内分组并把任务挂进去；管理任务/计划分组和任务风险级/优先级。
> **④ 边界** —— 类型管理和类型选择页（`/compon/list/*`）、标签中心（`/pages/subpackage/tag/*`）、选人页（`/compon/staff-select`）属于公共组件模块；导出任务只弹 toast，没有接口；首页图表和“目前暂未完成任务数 22”是写死的数据。
> **⑤ 最难重构的** —— 类型 → 表单的路由表（同一个 `type` 在 src 与 taro-base 有两份枚举，重构时收为一张类型配置表）、达人任务的“报名项 + 佣金 + 结算”组合表单、任务详情四个 Tab（任务/执行/数据/设置）里的子任务审核状态机。重构按业主 2026-12-09 定的原则：旧代码是需求，`task-detail` / `task-detail-b` 合并为一个详情页，两个报名项设置页合并为一个，三套创建表单共用一个“基本信息”组件。
>
> 架构见 [task-architecture](task-architecture.md)，界面见 [task-prototype](task-prototype.md)，进度见 [task-implementation](task-implementation.md)。

## 一 · 定位与用户

| 项 | 说明 |
|---|---|
| **入口** | 自绘 TabBar「管理」→ `pages/tool/index` 的 `newList` →「组织和协同」（`root: ['ADMIN']`、`customRole: 'upDown'`）→「任务」`/subpages/task/index` |
| **老版本** | 老版 `moduleList` 中的「计划管理」`/pages/subpackage/plan/plan-type-list` 与「待办任务」`/pages/subpackage/mission/mission-list` 已整段注释；老版没有任务入口，本模块只写新版 |
| **主要用户** | 企业管理员（ADMIN）：建任务、建计划、审核报名、维护分组/标签/风险级 |
| **不在本端的用户** | 被派发的员工（企微端执行）、报名的达人（报名表单与提交凭证）——本小程序注册页里找不到执行端 |
| **规模** | 清单 37 页：详写 23 页、排除 14 页；另有 14 个注册但不在清单、全部不可达的页（列入台账排除项）；跨分包详写 1 页 `star-maps/pages/task/addItem`（附件项编辑，由企微任务表单打开） |
| **分包** | `subpages/task`（50 页注册）；`star-maps/pages` 只注册了 `task/addItem`、`task/detail` 两页；`subpacket` 与 `subpages/mission` 里的任务页均不可达 |
| **状态管理** | 不用 redux；页面间传参全靠 `navigateTo` 的 `events` + `eventChannel`，以及 taro-base `config/methods` 的内存对象 `main_form`（`setBackInfo/getBackInfo`） |

## 二 · 全景图

```
管理页 newList「组织和协同」(ADMIN)
 └─ 任务 /subpages/task/index  (InfoPage 三 Tab)
     ├─ Tab 任务
     │   ├─ 头部「创建一个任务」→ /compon/list/select-type-list?type=TASK_TYPE_MANAGE
     │   │     ├─ 企微朋友圈/私聊群发/群聊群发 · 项目任务/工单/客服 · 自定义类型 → task-addAndEdit
     │   │     │     ├→ addTime（截止时间）   ├→ /compon/staff-select（执行方式）
     │   │     │     └→ star-maps/pages/task/addItem（网页/小程序附件）
     │   │     ├─ 抖音云剪/实探/直播/品宣 · 小红书/视频号/大众点评品宣 → task-form
     │   │     │     ├→ task-form/registration-form-setting   └→ task-form/shop-address
     │   │     └─ 企微巡检 → inspection → inspection/registration-form-setting
     │   ├─ 企业全部任务数 / 任务类型项 → task-list ─┬→ task-detail-b（企微四类+项目三类）
     │   │                                         ├→ task-detail（其余）
     │   │                                         ├→ task-export
     │   │                                         └→ 编辑：按类型回到三套表单
     │   ├─ 任务工具：任务分组 → template-group-list?type=TASK → 二级 → task-select-list
     │   └─ 最新动态 → /compon/list/trends-list?targetType=task_v2
     ├─ Tab 计划
     │   ├─ 头部「创建一个计划」→ select-type-list?type=PLAN_TYPE_MANAGE → plan-addAndEdit
     │   ├─ 企业全部计划数 / 计划类型项 → plan-list → plan-detail
     │   │        plan-detail ├→ plan-group（计划内分组的任务）→ task-select-list
     │   │                    ├→ plan-staff-list（计划负责人）
     │   │                    └→ group-select-list（计划分组）
     │   └─ 计划工具：计划分组 → template-group-list?type=PLAN
     └─ Tab 管理：类型管理(/compon/list/template-list) · 分组管理 · 标签管理 · task-risk-list(风险级/优先级)
 任务详情(-b) ├→ task-sublist（子任务） ├→ plan-task-list（协作计划） ├→ task-select-list?type=PLAN
            ├→ group-select-list ├→ /compon/tag/tag-select-list ├→ task-addAndEdit?taskParentId（建子任务，仅 -b）
```

读图要点：

1. **类型决定表单。** 创建流程统一先到公共页 select-type-list，再按类型项自带的 `url` 去三套表单之一；自定义类型（内容 `TASK_TYPE_MANAGE`）没有 `url`，一律走 task-addAndEdit。
2. **类型决定详情。** 列表点卡片时，企微朋友圈/私聊群发/群聊群发/巡检和项目三类进 `task-detail-b`，其余进 `task-detail`；其他来源页（分组、计划、扫码）一律进 `task-detail`。
3. **计划与任务的连接**不是外键表，而是任务上的 `plans[]` 加 `metadata.PlanGroup`（计划内分组名）；计划自己只存 `planGroups: string[]`。

## 三 · 核心能力

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 任务看板 | 任务总数、今日/本月新增、类型入口、最新动态；计划总数、计划类型入口、计划动态 | index |
| 按类型创建任务 | 16 种内置类型 + 企业自定义类型；三套表单分别处理企微群发内容、达人招募、巡检项 | task-addAndEdit、task-form、inspection、addTime、addItem |
| 达人报名表单 | 按平台预置的报名项（账号、粉丝数、收款码…），可勾选、排序、改必填、自定义 | task-form/registration-form-setting、task-form/shop-address |
| 巡检任务项 | 门店名称、物料拍摄等巡检项，可自定义 | inspection/registration-form-setting |
| 任务列表与运维 | 分组/类型/标签/名称筛选；开启/关闭/删除；批量改标签/回收；导出（假实现） | task-list、task-export |
| 任务详情 | 内容、子任务、协作计划、动态；执行人列表；报名审核（通过/驳回/审核通过）；奖励与排行；改分组/标签/计划 | task-detail、task-detail-b、task-sublist、plan-task-list |
| 计划 | 建计划（类型、分组、负责人、起止时间、封面）；计划内分组；把任务挂进分组；成员增删 | plan-list、plan-detail、plan-addAndEdit、plan-group、plan-staff-list |
| 分组与分级 | 任务/计划分组（catalog `TASK`/`PLAN`）；任务风险级/优先级（catalog `Task_Risk_MANAGE`/`Task_PROIO_MANAGE`） | template-group-list、group-select-list、task-select-list、task-risk-list |

## 四 · 典型场景

| 场景 | 步骤 | 结果 |
|---|---|---|
| 给门店员工发一条朋友圈任务 | 首页「创建一个任务」→ 企微朋友圈 → 填标题、描述、封面 → 截止时间“明天” → 任务执行方式选「门店执行方式」或员工 → 任务内容里加文字和最多 9 张图 → 保存 | `POST /mc/v2/tasks` 后自动 `PUT /open/{id}`；回到 task-list |
| 招募抖音探店达人 | 创建 → 抖音实探 → 填名称/描述/截止时间 → 报名表单勾选“探店时间”等 → 设置页填任务金与人数、选“线上预付结算”并勾协议 → 保存 | 余额不足时提示充值（充值页未注册） |
| 发起门店巡检 | 创建 → 企微巡检 → 选负责人范围 → 巡检内容项勾“门店名称/物料拍摄”或自定义 → 保存 | 回到类型选择页（delta 1） |
| 审核达人报名 | task-list → 抖音类任务 → task-detail「执行」Tab「报名」→ 看报名详情/笔记详情 → 通过 / 驳回 / 审核通过 | `POST /mc/v2/tasks/updateSubStatus`；审核通过先 `PUT /done/{id}` |
| 建一个门店营建计划 | 计划 Tab「创建一个计划」→ 门店营建计划 → 名称/封面/分组/负责人/起止时间 → 保存 → plan-list → plan-detail「任务」Tab「添加任务组」→ 进分组「添加任务」 | 任务被 `PUT /plan/{planId}` 和 `PUT /plannedcatalogs/{planId}/{组名}` 挂入 |
| 整理任务分组 | 首页「任务分组」→ 添加分组 → 进分组「添加任务」从全部任务中选 | 任务 `catalogs` 被改写 |

## 五 · 与其它模块的分工

| 模块 | 关系 | 交接点 |
|---|---|---|
| 01 公共组件 | 类型选择、类型管理、动态列表、选人、选门店、选标签、InfoPage、Table、Filter、ImageUpload、StaffSelector 全部来自公共层；本模块只写调用方式 | `/compon/list/select-type-list`、`/compon/list/template-list`、`/compon/list/trends-list`、`/compon/staff-select`、`/compon/tag/tag-select-list` |
| 40 企业 | 管理页入口归 00/40；标签中心 `/pages/subpackage/tag/tag-group-list?type=TASK_TAG/PLAN_TAG`；`/pages/subpackage/secondMenu` | 首页任务工具「任务标签」「任务优先级」「任务风险级」 |
| 60 门店 | 门店首页 `shopTypeListDefault` 复用本模块的 inspection / task-form / task-addAndEdit 表单（type 为 `INSPECT_*`）；门店详情跳 task-list?shopId | 表单页同一份代码，类型集不同 |
| 10 首页数据 · star-maps | 星图分包只剩 `task/addItem`（本模块详写，作为附件编辑器）与 `task/detail`（不可达） | 重叠部分在本模块写 |
| 30 客户 / 20 互联 / 80 商务 | customer、stream、activitys、coupons、management 下若干模板分组页跳 task-detail / plan-detail / task-select-list | 详情页按 `?id=` 打开，均进 task-detail（不分流） |

## 六 · 待确认与规划

| # | 事项 |
|---|---|
| Q1 | [[待确认: 员工/达人的执行端（报名、提交笔记 `submit_results`、上传凭证）在哪个小程序或页面，使用哪个接口；本项目注册页里找不到]] |
| Q2 | [[待确认: 主任务状态枚举全集——页面只区分 OPEN 与“其余”，列表另出现 CLOSED/PROCESSING，首页统计用 DONE]] |
| Q3 | [[待确认: 首页“目前暂未完成任务数”（原为占位 22）与任务数据折线图（原为占位数组）重构时接哪个统计接口，或先隐藏]] |
| Q4 | [[待确认: 导出任务原为占位（只 toast「导出成功」）；重构时接哪个后端导出接口、导出到哪里（企微文件/邮件），或先隐藏入口]] |
| Q5 | [[待确认: 任务风险级/优先级——管理页可自定义（catalog `Task_Risk_MANAGE`/`Task_PROIO_MANAGE`），但创建表单用写死的三档；重构后表单是否改用自定义的分级]] |
| Q6 | [[规划: 合并 task-detail 与 task-detail-b 为一个详情页，按类型显示“报名”Tab 与开/关操作（已按重构原则定）]] |
