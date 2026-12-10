---
title: 任务 总览
subtitle: 管理 › 组织和协同 › 任务：任务、计划、动态表单、巡检 · 页面树 · 职位差异 · 23 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/task/index.tsx, src/subpages/task/**, src/star-maps/pages/task/addItem/index.tsx, src/pages/subpackage/calendar/action-edit/index.tsx, src/constants/typeList.ts, src/config/let.ts, taro-base/config/typeList.ts, taro-base/services/mc/task_v2.ts, taro-base/services/mc/plan.ts, taro-base/pages/task/addTime/index.tsx, taro-base/pages/task/addItem/index.tsx]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员。入口在管理 Tab「组织和协同 › 任务」，只对管理员显示；被派发的员工、报名的达人不在本小程序里执行（[[待确认: A2]]）。
> **② 解决什么** —— 按类型建任务（企微群发 / 朋友圈、项目、达人招募、门店巡检、企业自定义类型），派发、审核、统计；用计划把多组任务编排成一段时间的工作。
> **③ 页面** —— 任务首页（三 Tab）、任务列表 / 详情 / 子任务 / 导出、三套创建表单与时间、附件、报名项、门店地址四个子页、计划五页、分组与分级四页、新增动作，共 23 个原生页。
> **④ 去哪看细节** —— 逐屏界面见 [任务 原型](task-prototype.md)，路由、接口与数据见 [任务 架构](task-architecture.md)。

## 一 · 页面树

```text
任务首页（三 Tab：任务 · 计划 · 管理）          subpages/task/index
├── 任务 Tab
│   ├── 创建一个任务 → 类型选择（公共页） → 按类型进三套表单之一
│   │   ├── 创建/编辑任务（企微 · 项目 · 自定义）   subpages/task/task-addAndEdit/index
│   │   ├── 创建/编辑达人任务（抖音 · 媒体）        subpages/task/task-form/index
│   │   ├── 创建/编辑巡检任务                       subpages/task/inspection/index
│   │   ├── 时间设置                                 subpages/task/addTime/index
│   │   ├── 附件项（网页 / 小程序 / 文本）           subpages/task/attachment-item/index
│   │   ├── 报名项 / 巡检项设置（scene 区分）        subpages/task/form-field-setting/index
│   │   └── 门店地址                                 subpages/task/shop-address/index
│   ├── 任务列表                                     subpages/task/task-list/index
│   │   └── 任务详情（四 Tab，合并两版）              subpages/task/task-detail/index
│   │       ├── 子任务列表                           subpages/task/task-sublist/index
│   │       ├── 协作计划                             subpages/task/plan-task-list/index
│   │       ├── 导出任务（接口确定前隐藏入口）        subpages/task/task-export/index
│   │       ├── 选择分组                             subpages/task/group-select-list/index
│   │       └── 选择任务 / 计划                      subpages/task/task-select-list/index
│   └── 任务工具：任务分组 → 分组页；任务优先级 / 风险级 → 分级页
├── 计划 Tab
│   ├── 创建/编辑计划                                subpages/task/plan-addAndEdit/index
│   └── 计划列表                                     subpages/task/plan-list/index
│       └── 计划详情（三 Tab）                       subpages/task/plan-detail/index
│           ├── 计划内分组                           subpages/task/plan-group/index
│           ├── 计划 / 任务负责人                    subpages/task/plan-staff-list/index
│           └── 新增动作（仅企微 T35 计划）           subpages/task/action-edit/index
└── 管理 Tab
    ├── 任务分组 / 计划分组                          subpages/task/template-group-list/index
    ├── 任务风险级 / 任务优先级                      subpages/task/task-risk-list/index
    └── 类型管理、标签管理 → 公共页 / 管理 › 标签
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部功能 |
| 区域经理 / 店长 / 店员 | 管理 Tab 不显示「任务」入口；从扫码、分享或其它节点直达时页内显示「仅对企业管理员开放」 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 任务看板 | 任务总数、今日 / 本月新增、类型入口、任务工具、最新动态；计划总数与计划类型 |
| 按类型创建任务 | 16 种内置类型 + 企业自定义类型；类型决定走哪套表单、详情显示哪些区块 |
| 动态表单 | 达人报名项、巡检项：预置项、排序、必填、自定义（文本 / 图片 / 单选 / 多选）；自定义类型的任务拓展字段 |
| 派发与审核 | 详情里看执行人、子任务；达人报名通过 / 驳回 / 审核通过；奖励与排行 |
| 计划 | 建计划、建计划内分组、把任务挂进分组、成员增删；企微 T35 计划可新增运营动作 |
| 分组与分级 | 任务 / 计划分组；企业自定义任务优先级与风险级，创建任务时选用 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 「组织和协同 › 任务」入口与职位过滤 |
| 公共选择页与组件 | 类型选择 / 类型管理、动态列表、选人、选标签、选门店、`info-page`、`batch-list`、`image-upload`、`staff-selector` |
| 管理 › 标签 | 任务标签、计划标签的标签组维护 |
| 管理 › 门店 / 铺位 | 门店详情「任务」进任务列表（`shopId`）；门店首页复用达人 / 巡检表单（`INSPECT_*` 类型） |
| 管理 › 上下游 | 模板分组页进任务 / 计划详情、选择任务 |
| 首页 Tab | 首次进入引导创建朋友圈计划任务，落到本节点的创建表单 |
| 管理 › 素材 | 朋友圈 / 群发文案的附件复用本节点的附件项页 |
