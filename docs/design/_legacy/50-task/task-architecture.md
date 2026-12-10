---
title: 任务 · 计划 · 巡检 · 架构
subtitle: 页面合同 · 接口合同 · 数据对象 · 类型路由表 · 状态机 · 重构后 22 个原生页面对应源码 24 页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/task/index.tsx, src/subpages/task/task-list/index.tsx, src/subpages/task/task-sublist/index.tsx, src/subpages/task/task-detail/index.tsx, src/subpages/task/task-detail/components/list/index.tsx, src/subpages/task/task-detail-b/index.tsx, src/subpages/task/task-detail-b/components/list/index.tsx, src/subpages/task/task-export/index.tsx, src/subpages/task/task-addAndEdit/index.tsx, src/subpages/task/task-form/index.tsx, src/subpages/task/task-form/next.ts, src/subpages/task/task-form/basic-information/index.tsx, src/subpages/task/task-form/setting/index.tsx, src/subpages/task/task-form/registration-form-setting/index.tsx, src/subpages/task/task-form/shop-address/index.tsx, src/subpages/task/inspection/index.tsx, src/subpages/task/inspection/basic-information/index.tsx, src/subpages/task/inspection/registration-form-setting/index.tsx, src/subpages/task/addTime/index.tsx, src/subpages/task/template-group-list/index.tsx, src/subpages/task/task-select-list/index.tsx, src/subpages/task/group-select-list/index.tsx, src/subpages/task/task-risk-list/index.tsx, src/subpages/task/plan-list/index.tsx, src/subpages/task/plan-detail/index.tsx, src/subpages/task/plan-addAndEdit/index.tsx, src/subpages/task/plan-group/index.tsx, src/subpages/task/plan-task-list/index.tsx, src/subpages/task/plan-staff-list/index.tsx, src/star-maps/pages/task/addItem/index.tsx, src/constants/typeList.ts, src/config/let.ts, src/compon/staff-select/index.tsx, src/compon/list/select-type-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/config/api.ts, taro-base/config/let.ts, taro-base/config/typeList.ts, taro-base/config/methods.ts, taro-base/constants/index.ts, taro-base/constants/rule.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/mc/task_v2.ts, taro-base/services/mc/plan.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/footprints.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/money.ts, taro-base/services/pc/categories.ts, taro-base/services/upload.ts, taro-base/services/xc/miniapps.ts, taro-base/pages/task/addTime/index.tsx, taro-base/pages/task/addItem/index.tsx, taro-base/pages/task/add/components/attachment/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Trends/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— 本模块拥有 `subpages/task` 分包里新版可达的 23 页，加跨分包的附件编辑页 `star-maps/pages/task/addItem`；重构后合并为 22 个原生页面。类型选择、选人、选标签、动态列表等走公共组件（模块 01）。
> **② 后端** —— 两个主对象：任务 `/mc/v2/tasks`（含子任务、成员、开关、审核子状态）与计划 `/mc/v1/plans`（含成员、计划内分组）；辅以 `/sc/v1/sellers/{sellerId}/` 下的 contents（自定义类型）、catalogs（分组/分级）、footprints（动态）、money（余额）。域名 `https://vinci-api.feibing.tech`，`Authorization: bearer <qw-accessToken>`。
> **③ 主干流程** —— 选类型 → 三套表单之一 → `POST /mc/v2/tasks` → `PUT /mc/v2/tasks/open/{id}`；详情里审核报名走 `POST /mc/v2/tasks/updateSubStatus`；计划挂任务走 `PUT /tasks/{id}/plan/{planId}` + `PUT /tasks/{id}/plannedcatalogs/{planId}/{组名}`。
> **④ 数据形态** —— 任务的扩展信息几乎都以 **JSON 字符串**存进 `metadata`（attachments、registration_form、requirements、control_list、shop_address、ip_address、cover…），重构时在一个 `taskCodec` 里集中编解码。
> **⑤ 硬约束** —— 入口只给 ADMIN；人数预估依赖企微 suiteId；附件视频需上传到企微临时素材；页面间回传统一用 `eventChannel`，不再用内存对象 `main_form`。
>
> 总览见 [task-overview](task-overview.md)，界面见 [task-prototype](task-prototype.md)，进度见 [task-implementation](task-implementation.md)。

## 一 · 定义与边界

| 项 | 本模块拥有 | 不拥有（交给谁） |
|---|---|---|
| 页面 | `subpages/task` 下新版可达的 23 页 + `star-maps/pages/task/addItem` | 类型选择/类型管理/动态列表（`/compon/list/*`，01）、选人（`/compon/staff-select`，01）、选门店（`/compon/shop-select`，01）、选标签（`/compon/tag/tag-select-list`，01）、标签组（`/pages/subpackage/tag/*`，40）、二级菜单（`/pages/subpackage/secondMenu`，01） |
| 后端对象 | Task(v2)、SubTask、Plan、计划内分组、任务分组/计划分组（catalog `TASK`/`PLAN`）、风险级/优先级（catalog `Task_Risk_MANAGE`/`Task_PROIO_MANAGE`） | 自定义类型内容（contents `TASK_TYPE_MANAGE`/`PLAN_TYPE_MANAGE` 的编辑归 01 类型管理页，本模块只读） |
| 枚举 | 任务类型 16 种、计划类型 10 种、子任务状态、优先级、提醒、重复、佣金、结算方式、报名项预置池 | 标签 categoryCode（`TASK_TAG`/`PLAN_TAG`）的维护归 40 |
| 执行端 | —— 员工执行、达人报名/交笔记的页面不在本项目（见末节 Q1） | |

**重构后的页面合并**（依据 doc-spec 三 · 重构原则“合并重复”）：

| 源页面 | 重构后 | 区分方式 |
|---|---|---|
| `task-detail` + `task-detail-b` | `task-detail` | 按任务类型算出 `variant`：`B`（企微四类 + 项目三类）显示开/关操作与执行人行；`A` 显示“报名”Tab |
| `task-form/registration-form-setting` + `inspection/registration-form-setting` | `form-field-setting` | query `scene=talent|inspection` 切换文案与预置池 |
| task-addAndEdit / task-form / inspection 三套表单的“基本信息”卡 | 共用组件 `task-basic-card` | 三个页面仍分开（字段集差异大），共用名称/描述/封面/截止时间/执行范围 |
| select-type-list（公共）+ 首页写入 `main_form.BasicTypeForm` | 类型选择通过 `eventChannel` 传入类型表 | 不再用内存全局对象 |

## 二 · 全景图

```mermaid
flowchart TD
  TOOL[管理页 newList 任务] --> IDX[index 任务首页]
  IDX -->|创建一个任务| STL[/compon/list/select-type-list TASK/]
  STL -->|企微3类·项目3类·自定义| TAE[task-addAndEdit]
  STL -->|抖音4类·媒体3类| TF[task-form]
  STL -->|企微巡检| INS[inspection]
  TAE --> ADT[addTime]
  TF --> ADT
  INS --> ADT
  TAE --> SS[/compon/staff-select/]
  TAE --> AI[star-maps addItem]
  TF --> FFS[form-field-setting]
  INS --> FFS
  TF --> SA[shop-address]
  IDX -->|任务数·类型项| TL[task-list]
  TL --> TD[task-detail 合并A/B]
  TL --> TE[task-export]
  TL -->|编辑| TAE & TF & INS
  TD --> TSL[task-sublist]
  TD --> PTL[plan-task-list]
  TD --> SEL[task-select-list]
  TD --> GSL[group-select-list]
  TD --> TAG[/compon/tag/tag-select-list/]
  TD -->|建子任务| TAE
  TD -->|编辑| TAE
  IDX -->|任务分组·计划分组| TGL[template-group-list]
  TGL --> SEL
  TGL --> TD
  IDX -->|风险级·优先级| RISK[task-risk-list]
  IDX -->|创建一个计划| STP[/select-type-list PLAN/] --> PAE[plan-addAndEdit]
  IDX -->|计划数·类型项| PL[plan-list]
  PL --> PD[plan-detail]
  PD --> PG[plan-group]
  PD --> PSL[plan-staff-list]
  PD --> GSL
  PG --> SEL
  PG --> TD
  PTL --> PD
  TGL --> PD
```

## 三 · 组成

### 3.1 页面表（重构后）

| # | 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|---|
| P01 | `/subpages/task/index` | 任务（自绘导航） | 三 Tab 看板：任务 / 计划 / 管理 | — | info-page、stat-card、type-grid、trends |
| P02 | `/subpages/task/task-list/index` | 任务列表 | 筛选、分页、开关、删除、批量标签/回收、导出、编辑 | `type,name,shopId,planId,parentId` | grid-checked、filter、table、action-sheet |
| P03 | `/subpages/task/task-detail/index` | 任务详情（自绘导航） | 四 Tab：任务 / 执行 / 数据 / 设置；审核；关联 | `id` | info-page、sub-task-list、drawer |
| P04 | `/subpages/task/task-sublist/index` | 子任务列表 | 某任务的子任务分页 | `parentId`（重构后加读 `planId`） | table |
| P05 | `/subpages/task/task-export/index` | 导出任务 | 选导出条件 | `id` | check-box、draw-select |
| P06 | `/subpages/task/task-addAndEdit/index` | 创建/编辑任务 | 企微/项目/自定义类型表单 | `type,id,taskParentId,planId,stage_name,from` | task-basic-card、attachment、picker |
| P07 | `/subpages/task/task-form/index` | 创建/编辑{类型} | 达人任务：基本信息 + 设置（佣金、结算） | `type,id` | task-basic-card、regions-picker、settle-card |
| P08 | `/subpages/task/inspection/index` | 创建/编辑巡检任务 | 巡检任务：基本信息 + 负责人 + 巡检项 | `type,id` | task-basic-card、staff-selector |
| P09 | `/subpages/task/form-field-setting/index`（合并） | 达人报名信息 / 巡检任务项 | 选预置项、排序、必填、自定义 | `scene`；eventChannel `form_list` | tag-grid、float-layout |
| P10 | `/subpages/task/task-form/shop-address/index` | 门店地址 | 维护多个门店地址文本 | eventChannel `shop_address` | float-layout |
| P11 | `/subpages/task/addTime/index` | 时间设置 | 截止日期时间、提醒、重复、开始时间 | eventChannel `update` | calendar、picker |
| P12 | `/star-maps/pages/task/addItem/index` | 添加任务（附件项） | 编辑网页/小程序/文本附件 | `type=link|miniprogram|text`；eventChannel `update` | image-upload |
| P13 | `/subpages/task/template-group-list/index` | 任务分组 / 计划分组 | 一级分组 CRUD；二级分组内任务/计划增删 | `type=TASK|PLAN,pid,level,name,select` | modal、action-sheet |
| P14 | `/subpages/task/task-select-list/index` | 选择任务 / 选择计划 | 搜索 + 逐条“加/移除”，实时回传 | `type=TASK|PLAN`；eventChannel | search-bar |
| P15 | `/subpages/task/group-select-list/index` | 分组列表 | 单选分组回传 | `checkItemId,checkItemType` | list |
| P16 | `/subpages/task/task-risk-list/index` | 任务风险级 / 任务优先级 | 分级 CRUD（一级） | `type=Task_Risk_MANAGE|Task_PROIO_MANAGE` | modal |
| P17 | `/subpages/task/plan-list/index` | 计划列表 | 筛选、分页、批量标签/回收、新增 | `type,shopId` | grid-checked、filter、table |
| P18 | `/subpages/task/plan-detail/index` | 计划详情（自绘导航） | 三 Tab：计划 / 任务 / 设置 | `id,tabCurrent` | info-page、modal、drawer |
| P19 | `/subpages/task/plan-addAndEdit/index` | 创建/编辑计划 | 计划表单 | `type,id,from` | icon-selector、staff-selector |
| P20 | `/subpages/task/plan-group/index` | 计划内分组 | 某分组下任务的增删、删分组 | `id,pid,level` | action-sheet |
| P21 | `/subpages/task/plan-task-list/index` | 计划任务 | 任务关联的计划卡片列表 | `taskPlanList`（重构后改 `taskId`） | list |
| P22 | `/subpages/task/plan-staff-list/index` | 计划负责人 / 任务负责人 | 成员列表、增删 | `planId,type=PLAN|TASK` | action-sheet |

### 3.2 组件表

| 组件 | 来源 | 用途 | 原生对应 |
|---|---|---|---|
| InfoPage | taro-base/components/InfoPage | 彩色头卡 + 底部 AtTabBar + 二维码浮层 | 自建 `info-page` 组件（slot 按 Tab 切换），二维码走 `POST /xc/v1/miniapps/{appId}/qr-codes/unlimit` |
| Table | taro-base/components/Table | 卡片列表 + 底栏 + 批量勾选态 | 自建 `batch-list`（列表 + 固定底栏 + 勾选模式） |
| Filter / EchartsOptions / CustomGridChecked | taro-base/components | 搜索框、标签切换、三列单选格 | 自建 `search-bar`、`seg-tags`、`grid-radio` |
| ContactPlugin / contactPlugin | taro-base + 原生插件 | 企微通讯录显示姓名 | `<ww-open-data type="userName" openid>`（企微环境） |
| Trends | taro-base/components/Trends | footprints 按日分组 | 自建 `trends`；点击按 `targetType` 跳任务或计划详情 |
| Attachment | taro-base/pages/task/add/components/attachment | 群发/朋友圈内容：文本 + 图/视频/网页/小程序 | 自建 `attachment-editor` |
| ImageUpload | taro-base/components/ImageUpload | 单图上传 | 01 公共 `image-upload` |
| StaffSelector | taro-base/components/StaffSelector | 全部/组织架构/战区标签/分组标签选择 | 01 公共 `staff-selector` |
| BottomBtnGroup / SubmitButton | src/components、taro-base | 底部“取消/保存” | 统一一个 `bottom-bar` |
| IconSelector | src/components/IconSelector | 计划图标（82 个） | 自建 `icon-selector` |
| RegionsPicker | src/components/RegionsPicker | 省市区三列 | `picker mode="multiSelector"` + `GET /pc/v1/categories/regions` |
| CheckBox / DrawSelect | taro-base/components | 横排单选、ActionSheet 单选 | `radio-group` / `wx.showActionSheet` |
| AtCalendar / AtTabs / AtFloatLayout / AtModal / AtActionSheet / AtDrawer / AtTag | taro-ui | 日历、Tab、底部浮层、对话框、动作面板、抽屉、标签 | 自建 `calendar`；`page-container`/自建浮层；`wx.showModal`/`wx.showActionSheet` |
| echarts（CustomEcharts） | taro-base/components/CustomEcharts | 首页与详情折线图 | 放分包按需引入 ec-canvas，或先隐藏（原为占位数据，见末节 Q3） |

## 四 · 运转

### 4.1 创建任务（统一主干）

| 步 | 动作 | 接口 / 跳转 |
|---|---|---|
| 1 | 首页或 task-list 点“创建/新增任务” | 打开 `/compon/list/select-type-list?type=TASK_TYPE_MANAGE`，经 eventChannel 传入内置类型表（重构后；原为 `setBackInfo("BasicTypeForm")`） |
| 2 | 类型页拉自定义类型 | `GET /sc/v1/sellers/{sellerId}/catalogs?type=TASK_TYPE_MANAGE`，每组 `GET .../contents?type=TASK_TYPE_MANAGE&catalogId&status=PUBLISHED` |
| 3 | 选类型 → 按类型路由表进表单 | 见 4.2；自定义类型进 task-addAndEdit，`type=<内容 id>`，并带出 `body.control_list` |
| 4 | 表单内子页 | addTime（截止时间）、staff-select（执行范围）、addItem（附件）、form-field-setting（报名/巡检项）、shop-address |
| 5 | 预估人数 | 有门店：`POST /mc/v2/tasks_user_stat`；否则 `GET /sc/v1/sellers/{sellerId}/count_expect_send?wxTagIds&wxDepartmentIds&wxUserIds&suiteId=wwea4c678c8ab6e780` |
| 6 | 保存 | 新建 `POST /mc/v2/tasks`；子任务 `POST /mc/v2/tasks/{parentId}/subTasks`；编辑 `PUT /mc/v2/tasks/{id}` |
| 7 | 新建后开启 | `PUT /mc/v2/tasks/open/{id}`（重构后 await 后再回跳） |
| 8 | 关联计划分组（带 `planId`+`stage_name` 时） | `PUT /mc/v2/tasks/{id}/plannedcatalogs/{planId}/{stage_name}` |
| 9 | 回跳 | 来自首页（`from=index`）→ `redirectTo task-list`；否则 `navigateBack` |

### 4.2 类型路由表（重构后唯一一张 `TASK_TYPES` 配置）

| 分组 | type | 名称 | 表单 | 详情 variant | 特有字段 |
|---|---|---|---|---|---|
| 企微 | TASK_TYPE_WX_MOMENTS | 企微朋友圈 | task-addAndEdit | B | 任务内容（文本 + ≤9 图 或 1 视频 或 1 网页）；`metadata.eventHandler=friendMomentHandler` |
| 企微 | TASK_TYPE_WX_1V1BATCH | 企微私聊群发 | task-addAndEdit | B | 任务内容（文本 + 图/视频/网页/小程序，≤10 项） |
| 企微 | TASK_TYPE_WX_GROUPBATCH | 企微群聊群发 | task-addAndEdit | B | 同上 |
| 企微 | TASK_TYPE_WX_INSPECTION | 企微巡检 | inspection | B | 负责人、巡检项 |
| 抖音 | TASK_TYPE_DY_CLOUD_SCISSORS | 抖音云剪 | task-form | A | 报名项池 A、门店地址 |
| 抖音 | TASK_TYPE_DY_EXPLORE | 抖音实探 | task-form | A | + 探店时间；门店地址 |
| 抖音 | TASK_TYPE_DY_DIRECT_SEEDING | 抖音直播 | task-form | A | + 直播类型（直播/代播）、直播时间、切片内容(video)；门店地址 |
| 抖音 | TASK_TYPE_DY_PIN_XUAN | 抖音品宣 | task-form | A | 报名项池 A；无门店地址 |
| 媒体 | TASK_TYPE_XHS_PIN_XUAN | 小红书品宣 | task-form | A | 报名项池 B；门店地址；佣金模式无“等级阶梯” |
| 媒体 | TASK_TYPE_SPH_PIN_XUAN | 视频号品宣 | task-form | A | 报名项池 C；佣金模式无“等级阶梯” |
| 媒体 | TASK_TYPE_DZDP_PIN_XUAN | 大众点评品宣 | task-form | A | 报名项池 D |
| 项目 | TASK_TYPE_PDRW / PDGD / PDKF | 任务 / 工单 / 客服 | task-addAndEdit | B | 任务内容（同私聊群发） |
| 自定义 | `<contents.id>` | 内容 title | task-addAndEdit | A | `control_list`（text/image 扩展字段） |
| 隐藏 | TASK_TYPE_WX_FRIEND、TASK_TYPE_WX_GROUPINVITE | 企微加好友、企微新人拉群 | （类型表里已注释） | — | 拉群任务的入群链接四字段仍在表单代码里，仅保留需求记录 |

“任务内容”卡只在 `_isqy_task`（企微五类 + 项目三类）显示。task-form 的类型名取 taro-base `taskTypeAll().branchName`。

### 4.3 任务状态机

| 层 | 状态 | 进入 | 可做操作 |
|---|---|---|---|
| 主任务 `status` | `OPEN` 开启 | 新建后 `PUT /open/{id}`；手动开启 | 关闭（`PUT /close/{id}`）、导出、编辑、删除 |
| 主任务 `status` | 非 OPEN（列表显示“关闭”；枚举全集见末节 Q2） | `PUT /close/{id}` | 开启（`PUT /open/{id}`）、编辑、删除 |
| 子任务 `status` | `OPEN` 未完成 / `DONE` 已完成 / `CLOSE` 已关闭 | 后端生成 | — |
| 子任务 `subStatus`（仅 `task_mode=APPLICATION`） | `SIGN` 已报名 → `PROGRESS` 进行中 → `FINISH` 已完成（待审）→ 审核通过；`FAIL` 未通过 | 报名/提交由执行端写入（见末节 Q1） | SIGN：通过→PROGRESS、驳回→FAIL；FINISH：审核通过（先 `PUT /done/{id}`，再 `updateSubStatus FINISH`）、驳回→FAIL |
| 子任务 `metadata.task_mode` | `DISTRIBUTE` 派发 / `APPLICATION` 报名 | 表单默认 DISTRIBUTE；达人任务由执行端报名产生 APPLICATION | 决定出现在“执行”还是“报名”列表 |

### 4.4 计划挂任务

| 步 | 动作 | 接口 |
|---|---|---|
| 1 | plan-detail「添加任务组」输入组名 | `GET /mc/v1/plans/{id}/create/plannedCatalog/{name}` |
| 2 | 进组（plan-group?pid=组名&level=2）点「添加任务」→ task-select-list?type=TASK | — |
| 3 | 回传选中任务；对不在本计划的任务 | `PUT /mc/v2/tasks/{taskId}/plan/{planId}` |
| 4 | 全部任务归入该组 | `PUT /mc/v2/tasks/{taskId}/plannedcatalogs/{planId}/{组名}` |
| 5 | 读取组内任务 | `GET /mc/v2/tasks?planId&metadataKey=PlanGroup&metadataValue=<组名>&pageNum=1&pageSize=20` |
| 6 | 移出 / 删组 | `PUT /mc/v2/tasks/{id}`（plans 去掉本计划、`metadata.PlanGroup=""`）；删组 `DELETE /mc/v1/plans/{id}/remove/plannedCatalog/{name}` |

任务详情“任务计划 +”也能从任务侧挂计划：`PUT /mc/v2/tasks/{id}`（`plans` 改为所选）；B 版还会给无分组的计划补建“任务分组”并 `editPlanGroup`。

### 4.5 报名审核

| 步 | 动作 | 接口 |
|---|---|---|
| 1 | 详情「执行」Tab「报名」列表 | `GET /mc/v2/tasks/{id}/subTasks?metadataKey=task_mode&metadataValue=APPLICATION&status&pageNum&pageSize=20` |
| 2 | 看报名详情 / 笔记详情 | 读子任务 `metadata.registration_form`、`metadata.submit_results`（JSON） |
| 3 | 通过 / 驳回 / 审核通过 | `wx.showModal` 确认 → （审核通过时）`PUT /mc/v2/tasks/done/{subId}` → `POST /mc/v2/tasks/updateSubStatus {taskId: subId, subStatus}` → 刷新列表 |

## 五 · 数据与归属

### 5.1 接口表

请求层：`DOMAIN=https://vinci-api.feibing.tech` + 路径；`{sellerId}` 由请求层替换（`data.sellerId` 优先，否则当前企业）；头 `Authorization: bearer <qw-accessToken>`（企微环境），另带 `X-Group-Encrypted`/`X-Group-Iv`；`code ∈ {0,200,空}` 为成功，返回 `{code,data,total}`。

**任务 `/mc/v2/tasks`（taro-base/services/mc/task_v2.ts，前缀 MC_BASE_V2）**

| 方法 | 路径 | 入参 | 关键返回 | 调用页面 |
|---|---|---|---|---|
| GET | `/mc/v2/tasks` | `pageNum,pageSize,sellerId,type,catalogId,status,planId,execShopId,parentId,nameLike,tagIds,createdTimeGte,metadataKey,metadataValue` | `data[]`、`total` | P01（只取 total）、P02、P04、P13、P14、P18、P20 |
| GET | `/mc/v2/tasks/{id}` | — | 见 5.2 Task | P03、P06、P07、P08、P22 |
| POST | `/mc/v2/tasks` | Task 全量 | `data.id` | P06、P07、P08 |
| PUT | `/mc/v2/tasks/{id}` | Task 全量 | — | P03（改分组/计划）、P06、P07、P08、P13、P20 |
| DELETE | `/mc/v2/tasks/{id}` | — | — | P02、P03 |
| PUT | `/mc/v2/tasks/open/{id}` · `/close/{id}` · `/done/{id}` | `{id}` | — | P02、P03、P06–P08；done 用于审核通过 |
| GET | `/mc/v2/tasks/{id}/subTasks` | `pageNum,pageSize,status,subStatus,metadataKey,metadataValue,execStaffId,nameLike,type,tags` | 子任务 `data[]`、`total` | P03 |
| POST | `/mc/v2/tasks/{parentId}/subTasks` | Task | `data.id` | P06（建子任务） |
| PUT | `/mc/v2/tasks/{id}/tags` | `{tags:[{...tag, metadata:{code:"TASK_TAG"}}]}` | — | P02（批量）、P03 |
| POST · DELETE | `/mc/v2/tasks/{id}/members` · `/members/{memberId}` | `[{id,name,metadata:{}}]` | — | P22（type=TASK） |
| PUT | `/mc/v2/tasks/{id}/plan/{planId}` | — | — | P20 |
| PUT | `/mc/v2/tasks/{id}/plannedcatalogs/{planId}/{name}` | — | — | P03(B)、P06、P20 |
| POST | `/mc/v2/tasks/updateSubStatus` | `{taskId, subStatus}` | — | P03 |
| POST | `/mc/v2/tasks_user_stat` | Task 草稿（含 `metadata.shopQo`） | `data`（人数） | P06（按门店执行） |

**计划 `/mc/v1/plans`（taro-base/services/mc/plan.ts，前缀 MC_BASE）**

| 方法 | 路径 | 入参 | 关键返回 | 调用页面 |
|---|---|---|---|---|
| GET | `/mc/v1/plans` | `pageNum,pageSize,sellerId,type,id(=shopId),catalogId,status,nameLike,tagIds` | `data[]`、`total` | P01（total）、P13、P14、P17 |
| GET | `/mc/v1/plans/{id}` | — | 见 5.2 Plan | P03（逐个取关联计划）、P18、P19、P20、P22 |
| POST · PUT · DELETE | `/mc/v1/plans` · `/{id}` · `/{id}` | Plan | `data.id` | P19；P13（改分组）；P17（回收） |
| PUT | `/mc/v1/plans/{id}/tags` | `{tags}` | — | P17、P18 |
| POST · DELETE | `/mc/v1/plans/{id}/members` · `/members/{memberId}` | `[{id,name,metadata:{}}]` | — | P18、P22 |
| GET | `/mc/v1/plans/{id}/create/plannedCatalog/{name}` | — | — | P18、P20 |
| POST | `/mc/v1/plans/{id}/update/plannedCatalog` | `{beforeName, laterName}` | — | （入口已注释，重构后在 P20 提供“编辑分组”） |
| DELETE | `/mc/v1/plans/{id}/remove/plannedCatalog/{name}` | — | — | P20 |

**企业级 `/sc/v1/sellers/{sellerId}/…`（前缀 SC_BASE）与其它**

| 方法 | 路径 | 入参 | 关键返回 | 调用页面 |
|---|---|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/contents` | `type=TASK_TYPE_MANAGE|PLAN_TYPE_MANAGE, status=PUBLISHED, pageNum,pageSize` | `id,title,type,body(JSON: logo, control_list),metadata.inspectionTemplate` | P01、P02、P03、P06、P13、P14、P17、P18、P20、P21 |
| GET · POST · PUT · DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | `type=TASK|PLAN|Task_Risk_MANAGE|Task_PROIO_MANAGE`，`name,description,order,icon` | `id,name,description` | P02、P06、P13、P15、P16、P17、P19 |
| GET | `/sc/v1/sellers/{sellerId}/footprints` | `type=LOG,targetType=task_v2|plan,targetId,pageNum,pageSize=20` | `data[]`（`createdTime,target{id,name,metadata.type}`…） | P01、P03、P18 |
| GET | `/sc/v1/sellers/{sellerId}/count_expect_send` | `wxTagIds,wxDepartmentIds,wxUserIds,suiteId` | `data`（人数） | P06、P08、P19 |
| GET | `/sc/v1/sellers/{sellerId}/money` | — | `data.balance`（分） | P07（预付校验） |
| POST | `/sc/v1/sellers/{sellerId}/{api}/statistics` | `api=common_seller_stat, startDate,endDate` | `data`（JSON 字符串，`add_nums`） | P03（原为客户新增统计，与任务无关，重构后见末节 Q3） |
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | — | 企业信息 | P06–P08（拼 seller） |
| GET | `/sc/v1/sellers/{sellerId}/staffs` | `nickName` | `data[0]`（owner） | P06–P08 |
| upload | `/sc/v1/sellers/{sellerId}/files`（`name=part`） | `type=IMAGE,catalogId` | `url` | 所有上传 |
| upload | `/xc/v1/cp/{sellerId}/material/temp/{SUITEID}/upload/video` | 视频 | `mediaid,url` | P06 附件视频 |
| GET | `/pc/v1/categories/regions` | `scope=PROVINCE_CITY_AREA` | 树 `[{code,name,childs}]` | P07 达人 IP 要求 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | `page,query,thirdAppId` | 二维码图片 | P03、P18（头卡二维码） |

### 5.2 数据对象表

| 对象 | 关键字段 | 枚举 / 说明 |
|---|---|---|
| **Task** | `id,name,type,status,startTime,endTime(ms),createdTime,owner{nickName,login},seller{id,name,type:"VINCI_UC_USER"},catalogs[{id,name}],tags[],plans[],priority,media[],execStaffs[],departments[],shops[],childTasks[],notifyTime,fixRateType,scoreRule{type,score,rule}` | `priority`: Low 滞后 / Middle 中等 / High 优先；`media` 三项：COVER 封面、INTRODUCTION+DOCUMENT 描述 `text`、INTRODUCTION+BIG_IMAGE 联系二维码 |
| Task.metadata（字符串值） | `cover(JSON)`、`attachments(JSON)`、`registration_form(JSON)`、`requirements(JSON)`、`control_list(JSON)`、`shop_address(JSON)`、`ip_address(JSON)`、`shops(JSON)`、`shopQo(JSON)`、`groupTagList(JSON)`、`sellerDefinedTagList(JSON)`、`crowdLink(JSON)`、`smart_forms(JSON)`、`remind`、`risk`、`task_mode`、`reverse_selection`、`streaming_type`、`setting_share`、`agree`、`isQW`、`eventHandler`、`PlanGroup`、统计 `TASKS/DONE/UNDONE` | `risk`: Low 无风险 / Middle 低风险 / High 高风险；`reverse_selection`: "0" 需要 / "1" 不需要；`streaming_type`: "0" 直播 / "1" 代播；`setting_share`: "0" 所有人 / "1" 仅创建者/管理员 |
| **SubTask** | `id,status,subStatus,execStaffs[{id,nickName,avatar}],seller.name,metadata.task_mode,metadata.registration_form,metadata.submit_results,metadata.money,requirements.fans_info.task_money` | subStatus: SIGN 已报名 #13c2c2 / PROGRESS 进行中 #ff7007 / FINISH 已完成 green / FAIL 未通过 red |
| attachments[] | `{msgtype:'text',text:{content}}`（第 0 项固定）· `image{imgUrl}` · `video{mediaid,url}` · `link{imgUrl,title,url,desc}` · `miniprogram{imgUrl,title,page,appid}` | ≤10 项；提交时删 `video.mediaid` |
| registration_form[]（Field） | `id,title,form_type,required,checked,disabled,note,select_list[],childTypeArr[]` | form_type: text / image / radio / checkbox / video（video 仅预置“切片内容”） |
| requirements | `fans,offer,interval,grade_option[],fans_options[],balance,commission_model,fans_info{task_money,need_people,min_money,max_money,total_amount},grade_total_amount,fans_total_amount` | commission_model: "0" 常规 / "1" 等级阶梯 / "2" 粉丝阶梯；balance 为结算方式 id（线上预付 `qaDuvqrz…`、线上后付 `IOoERpB6…`、线下自行 `FD6whUNU…`）；金额单位分（fans_info 提交时 ×100） |
| submit_results[] | `name,note,image_url,video_url,work_url,platform` | 由执行端写入，管理端只读 |
| control_list[] | `{type:'text'|'image', name, value}` | 来自自定义类型 `body.control_list` |
| **Plan** | `id,name,description,type,status,startTime,endTime,createdTime,modifiedTime,owner,seller,sellerId,catalogs[0],tags[],members[{id/eid,name}],planGroups:string[],metadata{icon,cover,actionIds}` | type 见 5.3；列表筛选 status: OPEN 开启 / CLOSED 关闭 |
| Catalog | `id,name,description,type,order,icon` | 默认分组 `{id:"default", name:"默认分组"}`（任务也出现“未分类”） |
| Footprint | `createdTime,target{id,name,metadata.type}` | metadata.type：CREATE / PUT / DELETE / PUT_NAME / ADD_MEMBERS / REMOVE_MEMBERS / PUT_STARTTIME / PUT_ENDTIME / ADD_TAGS / createPlannedCatalog / removePlannedCatalog |

### 5.3 枚举表

| 枚举 | 取值 | 来源 |
|---|---|---|
| 计划类型 `planTypeListDefault` | 招商：PLAN_VESTMENT 品牌招商计划 · 营销：PLAN_T35 企微T35计划、PLAN_FRIENDS_CIRCLE 朋友圈运营计划、PLAN_GROUPCHAT 社群运营计划 · 店务：PLAN_QSCV 门店管理计划（原 url 写成 PLAN_SOP）、PLAN_CONSTRUCTION 门店营建计划、PLAN_INSPECT 门店巡检计划 · 培训：PLAN_LIVE_BROADCAST 直播培训计划、PLAN_OKR_TRAIN OKR培训计划 · OKR：PLAN_OKR OKR执行计划 | src/constants/typeList.ts:821 |
| 计划类型（旧，仅老页面） | PLAN_SOP、PLAN_INSPECT、PLAN_COMPETION 大赛计划、PLAN_MANAGER 营销计划、PLAN_LEARN | taro-base/constants/index.ts:124；不重构 |
| 提醒 | 立即提醒、任务截止时、截止前5/15/30分钟、1/2小时、1/2天、1周 ↔ 分钟 0,1,5,15,30,60,120,1440,2880,10080 | taro-base/constants/index.ts:82-83 |
| 重复 | 不重复、每天、每周、每月、每年、每周工作日重复 | 同上:84 |
| 达人等级 | Lv.0 … Lv.7（键名原为 `lable`） | config/let.ts grade_options |
| 报名项类型 | 文本 text、图片 image、单选 radio、多选 checkbox | LET.form_setting_options |

### 5.4 本地存储 / 全局状态

| 键 | 位置 | 用途 | 重构后 |
|---|---|---|---|
| `qw-accessToken` / `wx-accessToken` | storage | 请求鉴权 | 沿用（模块 00） |
| `main_form.BasicTypeForm` | taro-base config/methods 内存 | 首页/列表 → 类型选择页传类型表 | 改为 eventChannel 传入 |
| `main_form.typeDetail` | 内存 | 类型页记录所选类型 | 改为跳转 query + eventChannel |
| `main_form.selectShopList` | 内存 | 选门店回传后清理 | 改为 eventChannel |
| eventChannel 键 | 页面间 | `update`、`form_list`、`registration_form`、`shop_address`、`formData`、`StaffSelectConfig`、`openTagSelectList`/`finishTagSelectList`、`openShopSelectList`/`finishShopSelectList`/`onHandleRemove`、`chooseOver`、`upData` | 统一一套命名（见原型第四节） |

## 六 · 继承与接缝

| 方向 | 对象 | 说明 |
|---|---|---|
| 依赖 taro-base | services（task_v2、plan、contents、catalogs、footprints、seller、money、upload）、utils（getSellerId/getSellerInfo/getStaffInfo、selectEnterpriseContact、dateFormat、copyData、vaildateData）、config（api、let、typeList、methods）、constants（priorityMap、remindPickerRange、basicTaskSub） | 原生侧以模块 01 的 `services/`、`utils/` 为准 |
| 依赖 taro-base 页面 | `pages/task/addTime`（P11）、`pages/task/addItem`（P12） | 原生重写为本模块页 |
| 入口（进） | 管理页 newList → P01；门店详情/网格/POI → P02 `?shopId`；客户/上下游/券/活动/管理规则模板分组页 → P03、P18、P14 | 跨模块进入时都只带 `id` |
| 入口（进，复用表单） | 门店首页 `shopTypeListDefault` → P06/P07/P08（`type=INSPECT_*` 等） | 模块 60 的类型；P07/P08 找不到报名项池时须容错 |
| 出口 | `/compon/list/select-type-list`、`/compon/list/template-list`、`/compon/list/trends-list`、`/compon/staff-select`、`/compon/tag/tag-select-list`、`/pages/subpackage/tag/tag-group-list`、`/pages/subpackage/secondMenu` | 01 / 40 |

## 七 · 硬约束

| 约束 | 内容 |
|---|---|
| 权限 | 入口在 `newList`「组织和协同」，`root: ['ADMIN']`；模块内各页无二次权限判断。重构时进入 P01 前校验 `getStaffPosition()==='ADMIN'` |
| `isQy` | owner 取员工信息（企微）或用户信息（非企微）；视频附件上传依赖企微 suite；姓名显示依赖企微 open-data |
| 企业白名单 | 本模块无 `fix` 白名单 |
| 平台限制 | 朋友圈类型：文本 + 最多 9 图或 1 视频或 1 网页，不可发小程序；视频最长 60s；附件最多 10 项 |
| 金额 | 前端以元输入，提交 ×100 存分；回显 ÷100 |
| 时间 | 全部毫秒时间戳；截止时间不得早于今天 0 点；开始时间不得晚于截止时间 |
| 包体 | echarts 只在 P01/P03 使用，放分包或按需裁剪 |

## 八 · 待确认与规划

| # | 事项 |
|---|---|
| Q1 | [[待确认: 执行端（员工完成、达人报名与提交 submit_results）的页面与接口不在本项目；是否需要在本次重构中补做]] |
| Q2 | [[待确认: 主任务 status 全集（OPEN 之外有 CLOSE / CLOSED / DONE / PROCESSING 各出现一次），产品上应展示哪几种状态]] |
| Q3 | [[待确认: 详情“数据”Tab 的折线图原接企业级客户新增统计（`common_seller_stat`），与任务无关；重构后接哪个任务统计接口或隐藏]] |
| Q4 | [[待确认: `/mc/v2/tasks` 列表返回的 `metadata.TASKS/DONE/UNDONE` 与 `childTasks` 是否始终存在；详情统计以哪个为准]] |
| Q5 | [[待确认: 计划 status 的真实枚举（列表筛选用 OPEN/CLOSED），计划详情是否需要开/关操作（plan 服务有 open/close 接口但无页面调用）]] |
| Q6 | [[规划: 类型表 `TASK_TYPES` 由前端常量迁为后端配置，与 TASK_TYPE_MANAGE 自定义类型合并下发]] |
