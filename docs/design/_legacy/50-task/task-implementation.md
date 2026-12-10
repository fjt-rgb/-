---
title: 任务 · 计划 · 巡检 · 实施台账
subtitle: 清单 37 页核实结果 · 详写 23 + 1 页合并为 22 个原生页面 · 排除 40 项（33 个页面 + 2 个老版本入口 + 5 处死文件/死入口）· 组件替代 · 风险
audience: internal
state: 草案
updated: 2026-12-09
sources: [docs/design/99-appendix/page-lists/mod-50-task.txt, src/app.config.ts, src/pages/tool/index.tsx, src/subpages/task/**, src/pages/subpages/task/task-sdAddAndEdit/index.tsx, src/star-maps/pages/task/addItem/index.tsx, src/star-maps/pages/task/detail/index.tsx, src/subpacket/task/task-form/**, src/subpages/mission/task-addAndEdit/enclosure-setting/index.tsx, src/subpages/team/index.tsx, src/constants/typeList.ts, taro-base/config/typeList.ts, taro-base/pages/plan/**, taro-base/pages/task/**, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 清单核实** —— `mod-50-task.txt` 的 37 页里，新版可达 23 页、不可达 14 页；另有 14 个注册在 `subpages/task` 但不在清单里的页面全部不可达；跨分包可达 1 页（`star-maps/pages/task/addItem`）。
> **② 合并后** —— 24 个可达源页面合并为 22 个原生页面：两版任务详情合一，两版报名/巡检项设置合一。
> **③ 进度** —— 原生页面全部“未开始”。复杂度 L 的 4 页：任务首页、任务详情、达人任务表单、计划详情。
> **④ 最大风险** —— 执行端不在本项目（审核流只有管理端一半）；占位数据（首页统计、折线图、导出、任务数）需业主定口径；metadata 里十几个 JSON 字段要集中编解码。
> **⑤ 排除** —— 33 个不可达页面（清单内 14、清单外注册页 14、其它分包 5）、2 个老版本入口、5 处死文件/死入口，共 40 项，逐条写明理由。
>
> 总览见 [task-overview](task-overview.md)，合同见 [task-architecture](task-architecture.md)，界面见 [task-prototype](task-prototype.md)。

## 一 · 页面清单与状态

| # | 路由（重构后） | 源页面 | 标题 | 新版可达 | 复杂度 | 重构状态 |
|---|---|---|---|---|---|---|
| P01 | /subpages/task/index | subpages/task/index | 任务 | 是（管理页直达） | L | 未开始 |
| P02 | /subpages/task/task-list/index | task-list | 任务列表 | 是 | M | 未开始 |
| P03 | /subpages/task/task-detail/index | task-detail + task-detail-b（合并） | 任务详情 | 是 | L | 未开始 |
| P04 | /subpages/task/task-sublist/index | task-sublist | 子任务列表 | 是（详情“查看全部子任务”） | S | 未开始 |
| P05 | /subpages/task/task-export/index | task-export | 导出任务 | 是（列表/详情“导出”） | S | 未开始（导出接口见末节） |
| P06 | /subpages/task/task-addAndEdit/index | task-addAndEdit | 创建/编辑任务 | 是（企微/项目/自定义类型；详情建子任务） | M | 未开始 |
| P07 | /subpages/task/task-form/index | task-form（含 basic-information、setting、next.ts） | 创建/编辑{类型} | 是（抖音 4 类、媒体 3 类） | L | 未开始 |
| P08 | /subpages/task/inspection/index | inspection（含 basic-information、next.ts） | 创建/编辑巡检任务 | 是（企微巡检） | M | 未开始 |
| P09 | /subpages/task/form-field-setting/index | task-form/registration-form-setting + inspection/registration-form-setting（合并） | 达人报名信息 / 巡检任务项 | 是 | M | 未开始 |
| P10 | /subpages/task/task-form/shop-address/index | task-form/shop-address | 门店地址 | 是（云剪/实探/直播/小红书） | S | 未开始 |
| P11 | /subpages/task/addTime/index | addTime → taro-base/pages/task/addTime | 时间设置 | 是 | S | 未开始 |
| P12 | /subpages/task/attachment-item/index（迁入本分包） | star-maps/pages/task/addItem → taro-base/pages/task/addItem | 添加任务（附件项） | 是（企微类附件“网页/小程序”） | S | 未开始 |
| P13 | /subpages/task/template-group-list/index | template-group-list | 任务分组 / 计划分组 | 是（首页工具与管理 Tab） | M | 未开始 |
| P14 | /subpages/task/task-select-list/index | task-select-list | 选择任务 / 计划 | 是（分组二级、详情关联计划、计划分组） | S | 未开始 |
| P15 | /subpages/task/group-select-list/index | group-select-list | 分组列表 | 是（详情/计划详情改分组） | S | 未开始 |
| P16 | /subpages/task/task-risk-list/index | task-risk-list | 任务风险级 / 优先级 | 是（管理 Tab；仅一级） | S | 未开始 |
| P17 | /subpages/task/plan-list/index | plan-list | 计划列表 | 是 | M | 未开始 |
| P18 | /subpages/task/plan-detail/index | plan-detail | 计划详情 | 是 | L | 未开始 |
| P19 | /subpages/task/plan-addAndEdit/index | plan-addAndEdit | 创建/编辑计划 | 是（新建；编辑模式原无入口，重构后从 P18 进入） | M | 未开始 |
| P20 | /subpages/task/plan-group/index | plan-group（level≥2） | 计划内分组 | 是 | M | 未开始 |
| P21 | /subpages/task/plan-task-list/index | plan-task-list | 计划任务 | 是（详情“查看全部协作计划”） | S | 未开始 |
| P22 | /subpages/task/plan-staff-list/index | plan-staff-list | 计划负责人 | 是（计划详情） | S | 未开始 |

计数：清单内可达 23 页（index、addTime、task-export、plan-staff-list、template-group-list、task-list、task-sublist、task-addAndEdit、plan-addAndEdit、task-select-list、task-detail、task-detail-b、plan-list、plan-detail、plan-task-list、plan-group、task-form、task-form/registration-form-setting、task-form/shop-address、task-risk-list、inspection、inspection/registration-form-setting、group-select-list）+ 清单外可达 1 页（star-maps addItem）= 24 个源页面 → 22 个原生页面。

## 二 · 组件依赖与原生替代

| 源组件 | 用在 | 原生替代 | 难度 |
|---|---|---|---|
| taro-base InfoPage | P01、P03、P18 | 01 公共 `info-page`（自定义导航 + 头卡 slot + 底部 Tab + 二维码浮层） | M |
| taro-base Table（AtTabBar 底栏 + 勾选态） | P02、P17 | 01 公共 `batch-list` | M |
| taro-base Filter / EchartsOptions / CustomGridChecked | P01、P02、P17 | `search-bar`、`seg-tags`、`grid-radio` | S |
| taro-base Trends | P01、P03、P18 | 01 公共 `trends`（点击按 targetType 分流） | S |
| ContactPlugin / contactPlugin 插件 | 几乎所有列表 | `<ww-open-data type="userName">` | S |
| taro-base Attachment | P06 | 本模块 `attachment-editor` + `attachment-view` | M |
| taro-base StaffSelector / `/compon/staff-select` | P06、P08、P19 | 01 公共 `staff-selector` 组件与选人页 | M |
| taro-base ImageUpload / upload | P06–P08、P12、P19 | 01 公共 `image-upload`（`wx.chooseMedia` + `wx.uploadFile`） | S |
| 视频上传（企微临时素材） | P06 | `wx.chooseMedia` + `wx.uploadFile` 到 `/xc/v1/cp/{sellerId}/material/temp/{SUITEID}/upload/video` | M |
| src RegionsPicker | P07 | `picker mode="multiSelector"` + 联动 | S |
| src IconSelector | P19 | 本模块 `icon-selector`（82 个图标） | S |
| src BottomBtnGroup / taro-base SubmitButton | 多页 | 统一 `bottom-bar` | S |
| taro-ui AtCalendar | P01、P11 | P11 改用 `picker mode=date`；P01 自定义区间用自建日历或两个 date picker | M |
| taro-ui AtTabs / AtFloatLayout / AtDrawer / AtAccordion / AtTag | 多页 | 自建 tabs、`page-container` 浮层、右侧抽屉、折叠面板、标签 | S |
| taro-ui AtActionSheet / AtModal | 多页 | `wx.showActionSheet` / `wx.showModal`（多输入弹窗自建） | S |
| CustomEcharts（echarts） | P01、P03 | ec-canvas 放本分包；或在统计口径定前先隐藏 | M |
| `selectEnterpriseContact` | P18、P22 | `wx.qy.selectEnterpriseContact` | S |
| `config/methods` 的 `setBackInfo/getBackInfo` | P01、P02、P17 → 类型选择页 | 改为 `eventChannel` 传参 | S |

## 三 · 风险与难点

| # | 风险 / 难点 | 影响 | 处置 |
|---|---|---|---|
| R1 | 执行端缺失：报名、提交笔记（`submit_results`）、员工完成都不在本项目 | 审核流无法端到端验证 | 末节 Q1 由业主定是否补做；联调时用后端造数 |
| R2 | 两份类型枚举（src `constants/typeList` 与 taro-base `config/typeList`、两份 `let.ts`）：url、branchName、企微项都不同 | 标题、路由、类型名可能错位 | 收敛为一张 `TASK_TYPES` 配置（架构页 4.2），标题统一用“小红书品宣”等完整名 |
| R3 | metadata 里 15+ 个 JSON 字符串字段，读写散落各页 | 漏解析、重复序列化 | 写一个 `taskCodec.decode/encode`，页面只用对象 |
| R4 | 金额单位：fans_info ×100 而阶梯项不乘 | 阶梯金额错 100 倍 | 重构后统一 ×100；联调确认后端口径 |
| R5 | 提交体带 UI 临时字段（`copy_*`、`endDate`、`startTIME`…） | 后端脏数据 | 只提交业务字段白名单 |
| R6 | 合并 task-detail / -b 后，统计口径两版不同（DONE/UNDONE vs 子任务数） | 数字与旧版不一致 | 统一用子任务统计；待 Q4 确认 |
| R7 | 达人任务的佣金区大量注释代码（佣金模式选择、自报价、CPS），新建只能常规佣金 | 编辑老阶梯任务时显示复杂 | 新建只做常规佣金；阶梯只读展示 |
| R8 | 预付余额不足的充值页未注册 | 流程断点 | 末节 Q6 |
| R9 | 详情折线图原接客户新增统计 | 误导 | 末节 Q3，口径未定前隐藏 |
| R10 | 视频附件依赖企微 suite 临时素材上传 | 非企微环境不可用 | 仅企微环境开放视频 |
| R11 | 门店模块复用 P07/P08（`INSPECT_*` 类型），报名项池找不到时原页面崩溃 | 跨模块回归 | P09 对空池容错；与模块 60 联调 |

## 四 · 排除项

### 4.1 清单内不可达（14 页）

| 页面 | 理由 |
|---|---|
| subpages/task/task-edit | 唯一入口是首页“任务类型”（模板管理 `TASK_TEMPLATE`），已注释；提交不调任何接口（桩页） |
| subpages/task/task-group-list | 只被 `subpages/team/index` 引用，团队页在管理页 newList 中已注释，全仓无其他入口；taro-base `config/typeList` 里的 url 只用于查类型名 |
| subpages/task/task-sudiAddAndEdit（→ src/pages/subpages/task/task-sdAddAndEdit） | “苏涤”类型组在 `taskTypeListDefault` 中整段注释，无其他跳转 |
| subpages/task/task-template-edit | 唯一入口（首页“任务类型”）已注释 |
| subpages/task/task-template-list | 首页、列表的入口已注释；plan-detail 里的入口在打不开的 ActionSheet 中 |
| subpages/task/task-choose-list | 来源 plan-edit / plan-template-edit / task-package-edit 均不可达 |
| subpages/task/task-package-detail | 只从 task-package 浮层进入（浮层只在 task-group-list 中）；内容为 4 条写死的问答（假数据） |
| subpages/task/task-package-context | 只从 task-package-detail 进入；内容写死 |
| subpages/task/plan-edit | 只从 plan-group-list 经模板列表进入 |
| subpages/task/plan-template-edit | 首页“计划模板”入口已注释 |
| subpages/task/plan-group-list | 首页旧计划类型表（`plan-group-list?type=`）已注释 |
| subpages/task/plan-form-item | 只从 plan-template-edit 进入 |
| subpages/task/plan-add（→ taro-base/pages/plan/plan-add） | 只作为 `editPath` 字符串传给 plan-detail，plan-detail 不读；且组件缺必传参数 |
| subpages/task/planInfo-detail（→ taro-base/pages/plan/plan-detail） | 只作为 `viewPath` 字符串传给 plan-detail，plan-detail 不读；数据 Tab 全是假数据 |

### 4.2 清单外的注册页（全部不可达，14 页）

| 页面 | 理由 |
|---|---|
| subpages/task/staff-select-list | 无任何引用 |
| subpages/task/task-data-detail | 来源 task-day-monents 不可达；加载后不关 loading |
| subpages/task/task-dependent | 无引用；实为门店自定义架构页的复制，与任务无关 |
| subpages/task/task-groups | 无引用；标签数据不渲染 |
| subpages/task/task-group | 只从 task-groups 进入；提交只 `console.log`（桩页） |
| subpages/task/task-group-detail | 无引用；无数据加载（桩页） |
| subpages/task/task-addAndChiEdit（→ task-Chi-addAndEdit） | 无任何 url 指向；详情建子任务走 task-addAndEdit |
| subpages/task/task-sub | 只从 task-group-detail 进入；无接口、无提交（UI 原型） |
| subpages/task/task-sub-list | 无引用（在用的是 task-sublist） |
| subpages/task/task-package-edit | 无引用 |
| subpages/task/task-secondMenu | 来源 task-day-monents 不可达；选日期不保存（首页用的是 `/pages/subpackage/secondMenu`） |
| subpages/task/task-day-monents | 无引用（每日朋友圈任务详情，早期变体） |
| subpages/task/task-user-delete | 无引用；依赖从未设置的内存键，打开即崩溃 |
| subpages/task/inspection/shop-address | 全仓无跳转（巡检无门店地址入口） |

### 4.3 其它分包、老版本与死文件（5 + 2 + 5 项）

| 项 | 理由 |
|---|---|
| subpages/task/task-dynamic | app.config 中已注释；被 `/compon/list/trends-list` 取代 |
| star-maps/pages/task/detail | 调用方（星图首页、sop、workbench 等）全部未注册（与模块 10 重叠，在此记录） |
| subpacket/task/task-form/registration-form-setting · shop-address | 只在注释代码与未渲染的 taro-base subpacket task-form 中引用 |
| subpages/mission/task-addAndEdit/enclosure-setting | 所有调用点（附件配置入口）均已注释 |
| （老版本）管理页 moduleList「计划管理」`/pages/subpackage/plan/plan-type-list` | 只在老版 moduleList，且已注释 |
| （老版本）管理页 moduleList「待办任务」`/pages/subpackage/mission/mission-list` | 同上 |
| subpages/task/task-addAndEdit/setting/ | 页面中 `<Setting>` 已注释，未渲染 |
| subpages/task/task-form/setting/index-old.tsx | 无引用 |
| subpages/task/inspection/setting/ | 无引用 |
| subpages/task/task-package/（组件） | 只被不可达的 task-group-list 使用；“任务包”文案实为知识库问答包 |
| 首页、详情中的死入口：评论页签（写死）、激励发放抽屉、plan-detail 的“新增任务/从已有任务选择”菜单、`infoList` 头卡字段 | 无法打开或不渲染；plan-detail 的编辑/删除在重构后由导航“…”提供（见原型 2.18） |

## 五 · 待确认与规划

| # | 事项 |
|---|---|
| Q1 | [[待确认: 执行端（员工完成、达人报名与提交）是否纳入本次重构范围]] |
| Q2 | [[待确认: 首页/详情统计与折线图、导出、计划任务数这几处占位，重构时接哪些接口或先隐藏（汇总自原型页 Q3–Q5）]] |
| Q3 | [[待确认: 预付余额不足时是提示联系管理员还是补做充值页]] |
| Q4 | [[待确认: 任务风险级/优先级是否改用管理页自定义的分级（catalog），替代表单里写死的三档]] |
| Q5 | [[规划: 任务包（TASK_PACKAGE 内容）与任务模板（TASK_TEMPLATE）、计划模板（PLAN_TEMPLATE）三条老功能线已断入口，如产品要恢复需单独立项]] |
