---
title: 任务 架构
subtitle: 原生路由与组件 · 类型路由表 · 接口 · 数据对象与枚举 · 状态机 · 存储与回传 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/task/**, src/star-maps/pages/task/addItem/index.tsx, src/pages/subpackage/calendar/action-edit/index.tsx, src/constants/typeList.ts, src/config/let.ts, taro-base/config/api.ts, taro-base/config/let.ts, taro-base/config/typeList.ts, taro-base/config/methods.ts, taro-base/constants/index.ts, taro-base/services/mc/task_v2.ts, taro-base/services/mc/plan.ts, taro-base/pages/task/addTime/index.tsx, taro-base/pages/task/addItem/index.tsx, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/task` 23 个原生页（源 25 页：两版详情合一、两版报名项设置合一，附件项与新增动作迁入）。
> **② 接口** —— 任务 `/mc/v2/tasks`、计划 `/mc/v1/plans` 两个主对象；辅以企业级 contents、catalogs、footprints、money、count_expect_send；新增动作另调 fb 代理。
> **③ 数据** —— 任务扩展信息以 JSON 字符串存在 `metadata`，统一由 `taskCodec` 编解码；类型表收为一张 `TASK_TYPES`。
> **④ 约束** —— 仅管理员；视频附件与人数预估依赖企微；金额前端元、提交分；回传统一 eventChannel。

## 一 · 原生路由与组件

{cols: 34% 26% auto}

| 原生页（`subpages/task/`） | 标题 | 原页面 |
|---|---|---|
| `index` | 任务（三 Tab） | `subpages/task/index` |
| `task-list/index` | 任务列表 | `task-list` |
| `task-detail/index` | 任务详情（四 Tab） | `task-detail` + `task-detail-b`（合并） |
| `task-sublist/index` | 子任务 | `task-sublist` |
| `task-export/index` | 导出任务 | `task-export` |
| `task-addAndEdit/index` | 创建 / 编辑任务 | `task-addAndEdit` |
| `task-form/index` | 创建 / 编辑{类型名} | `task-form`（含 basic-information、setting、next） |
| `inspection/index` | 创建 / 编辑巡检任务 | `inspection`（含 basic-information、next） |
| `form-field-setting/index` | 达人报名信息 / 巡检任务项 | `task-form/registration-form-setting` + `inspection/registration-form-setting` |
| `shop-address/index` | 门店地址 | `task-form/shop-address` |
| `addTime/index` | 时间设置 | `addTime` → taro-base `pages/task/addTime` |
| `attachment-item/index` | 编辑网页 / 小程序附件 | `star-maps/pages/task/addItem` → taro-base `pages/task/addItem` |
| `template-group-list/index` | 任务分组 / 计划分组 | `template-group-list` |
| `task-select-list/index` | 选择任务 / 计划 | `task-select-list` |
| `group-select-list/index` | 选择分组 | `group-select-list` |
| `task-risk-list/index` | 任务风险级 / 优先级 | `task-risk-list` |
| `plan-list/index` | 计划列表 | `plan-list` |
| `plan-detail/index` | 计划详情（三 Tab） | `plan-detail` |
| `plan-addAndEdit/index` | 创建 / 编辑计划 | `plan-addAndEdit` |
| `plan-group/index` | 计划内分组 | `plan-group` |
| `plan-task-list/index` | 协作计划 | `plan-task-list` |
| `plan-staff-list/index` | 计划 / 任务负责人 | `plan-staff-list` |
| `action-edit/index` | 新增动作 | `pages/subpackage/calendar/action-edit` |

{cols: 26% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（公共） | 自绘导航 + 头卡 + 页内底栏 + 二维码浮层；首页、任务详情、计划详情 |
| `batch-list`（公共） | 卡片列表 + 底栏 + 勾选态；任务列表、计划列表 |
| `task-basic-card` | 名称 / 描述 / 封面 / 截止时间 / 执行范围；三套表单共用 |
| `attachment-editor` / `attachment-view` | 任务内容附件编辑与展示 |
| `sub-task-list` | 详情执行 Tab 的报名 / 执行 / 奖励 / 排行（`mode`） |
| `trends`（公共） | 动态按日分组，点击按 `targetType` 分流 |
| `icon-selector` | 计划图标 |
| `bottom-bar` | 取消 / 保存底栏 |
| `staff-selector`、`image-upload`（公共） | 选人范围、单图上传 |

## 二 · 类型路由表（`config/task-types.js`，唯一一张）

{cols: 10% 30% 16% 18% 8% auto}

| 分组 | type | 名称 | 表单 | 详情 | 特有 |
|---|---|---|---|---|---|
| 企微 | `TASK_TYPE_WX_MOMENTS` | 企微朋友圈 | task-addAndEdit | B | 文本 + ≤9 图 / 1 视频 / 1 网页；`eventHandler=friendMomentHandler` |
| 企微 | `TASK_TYPE_WX_1V1BATCH` / `_GROUPBATCH` | 企微私聊 / 群聊群发 | task-addAndEdit | B | 附件 ≤10 项 |
| 企微 | `TASK_TYPE_WX_INSPECTION` | 企微巡检 | inspection | B | 负责人、巡检项 |
| 抖音 | `TASK_TYPE_DY_CLOUD_SCISSORS` / `_EXPLORE` / `_DIRECT_SEEDING` / `_PIN_XUAN` | 云剪 / 实探 / 直播 / 品宣 | task-form | A | 报名项池；门店地址（品宣除外）；直播类型 |
| 媒体 | `TASK_TYPE_XHS_PIN_XUAN` / `_SPH_` / `_DZDP_` | 小红书 / 视频号 / 大众点评品宣 | task-form | A | 各自报名项池 |
| 项目 | `TASK_TYPE_PDRW` / `PDGD` / `PDKF` | 任务 / 工单 / 客服 | task-addAndEdit | B | 同私聊群发 |
| 自定义 | `<contents.id>` | 内容 title | task-addAndEdit | A | `control_list` |

B = 显示开关操作与执行人行；A = 显示「报名」子页签。计划类型 `planTypeListDefault`：招商 PLAN_VESTMENT · 营销 PLAN_T35 / PLAN_FRIENDS_CIRCLE / PLAN_GROUPCHAT · 店务 PLAN_QSCV / PLAN_CONSTRUCTION / PLAN_INSPECT · 培训 PLAN_LIVE_BROADCAST / PLAN_OKR_TRAIN · OKR PLAN_OKR。

## 三 · 接口

请求层见应用壳；`{sellerId}` 由请求层替换。

{cols: 9% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/mc/v2/tasks` | 列表与计数：`pageNum pageSize type catalogId status planId execShopId parentId nameLike tagIds createdTimeGte metadataKey metadataValue` |
| GET · POST · PUT · DELETE | `/mc/v2/tasks[/{id}]` | 任务读、建、改、删 |
| PUT | `/mc/v2/tasks/open/{id}` · `/close/{id}` · `/done/{id}` | 开启、关闭、结束（审核通过） |
| GET · POST | `/mc/v2/tasks/{id}/subTasks` | 子任务列表；建子任务 |
| PUT | `/mc/v2/tasks/{id}/tags` | 改标签（`metadata.code=TASK_TAG`） |
| POST · DELETE | `/mc/v2/tasks/{id}/members[/{memberId}]` | 任务成员 |
| PUT | `/mc/v2/tasks/{id}/plan/{planId}` | 挂到计划 |
| PUT | `/mc/v2/tasks/{id}/plannedcatalogs/{planId}/{name}` | 归入计划内分组 |
| POST | `/mc/v2/tasks/updateSubStatus` | 子任务审核 `{taskId, subStatus}` |
| POST | `/mc/v2/tasks_user_stat` | 按门店执行的人数预估 |
| GET · POST · PUT · DELETE | `/mc/v1/plans[/{id}]` | 计划列表、读、建、改、删 |
| PUT | `/mc/v1/plans/{id}/tags` | 计划标签 |
| POST · DELETE | `/mc/v1/plans/{id}/members[/{memberId}]` | 计划成员 |
| GET | `/mc/v1/plans/{id}/create/plannedCatalog/{name}` | 建计划内分组 |
| POST | `/mc/v1/plans/{id}/update/plannedCatalog` | 改组名 `{beforeName, laterName}` |
| DELETE | `/mc/v1/plans/{id}/remove/plannedCatalog/{name}` | 删计划内分组 |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=TASK_TYPE_MANAGE｜PLAN_TYPE_MANAGE&status=PUBLISHED` | 自定义类型 |
| GET · POST · PUT · DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | 分组 `TASK / PLAN`；分级 `Task_Risk_MANAGE / Task_PROIO_MANAGE` |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=task_v2｜plan` | 动态 |
| GET | `/sc/v1/sellers/{sellerId}/count_expect_send` | 执行范围人数预估（企微 suiteId） |
| GET | `/sc/v1/sellers/{sellerId}/money` | 预付余额（分） |
| upload | `/sc/v1/sellers/{sellerId}/files` | 图片上传 |
| upload | `/xc/v1/cp/{sellerId}/material/temp/{suiteId}/upload/video` | 附件视频（企微临时素材） |
| GET | `/pc/v1/categories/regions?scope=PROVINCE_CITY_AREA` | 达人 IP 要求省市区 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 任务 / 计划二维码 |
| POST | fb `/crowd/c/list` · `/plan/c/info` · `/plan/c/addOrUpdate` | 新增动作：人群、回填、保存运营计划 |

## 四 · 数据对象与枚举

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| Task | `id name type status startTime endTime owner seller catalogs tags plans priority media execStaffs departments shops childTasks`；`media`：COVER 封面、DOCUMENT 描述、BIG_IMAGE 联系二维码 |
| Task.metadata | JSON 串：`cover attachments registration_form requirements control_list shop_address ip_address shopQo groupTagList sellerDefinedTagList`；标量：`risk task_mode reverse_selection streaming_type setting_share agree eventHandler PlanGroup TASKS DONE UNDONE` |
| SubTask | `status`：OPEN 未完成 / DONE 已完成 / CLOSE 已关闭；`subStatus`：SIGN 已报名 / PROGRESS 进行中 / FINISH 已完成 / FAIL 未通过；`metadata.task_mode`：DISTRIBUTE / APPLICATION |
| attachments[] | `text{content}`（第 0 项）· `image{imgUrl}` · `video{mediaid,url}` · `link{imgUrl,title,url,desc}` · `miniprogram{imgUrl,title,page,appid}` |
| registration_form[] | `id title form_type(text/image/radio/checkbox/video) required checked disabled note select_list` |
| requirements | `commission_model`（0 常规）· `fans_info{task_money,need_people,total_amount}`（分）· `balance`（结算方式 id） |
| Plan | `id name description type status startTime endTime catalogs tags members planGroups[] metadata{icon,cover}` |
| Catalog | `id name description type`；默认分组 `{id:"default", name:"默认分组"}` |

{cols: 18% auto}

| 枚举 | 取值 |
|---|---|
| 提醒 | 立即、截止时、截止前 5 / 15 / 30 分钟、1 / 2 小时、1 / 2 天、1 周 |
| 重复 | 不重复、每天、每周、每月、每年、每周工作日 |
| 主任务状态 | OPEN 开启；其余显示关闭（全集待 D9） |
| 计划状态 | OPEN 开启 / CLOSED 关闭 |

**状态机**：主任务 OPEN ⇄ 关闭（新建即开启）。子任务审核：SIGN →通过→ PROGRESS →执行端提交→ FINISH →审核通过（先 done 再改子状态）；SIGN / FINISH →驳回→ FAIL；子任务已关闭或已结束不可驳回。

## 五 · 存储与回传

本节点不新增本地存储。页面间回传一律 `wx.navigateTo` 的 eventChannel，打开方 emit `init` 下发初值，子页 emit 下列事件后 `navigateBack`：

{cols: 30% auto}

| 事件 | 用途（原键） |
|---|---|
| `timeChange` | 时间设置回传 `{endTime,startTime,remind,repeat}`（原 `update` 整份表单） |
| `staffChange` | 执行范围（原 `StaffSelectConfig` / `formData`） |
| `fieldsChange` | 报名 / 巡检项（原 `form_list` / `registration_form`） |
| `addressChange` | 门店地址（原 `shop_address`） |
| `saved` | 附件项 `{index?, item}`（原 `upData` / `addItem` / `updata`） |
| `selectChange` / `selectRemove` | 选择任务 / 计划（原 `openShopSelectList` / `finishShopSelectList` / `onHandleRemove`） |
| `groupChoose` | 选择分组（原 `chooseOver`） |
| 类型表 | 首页 / 列表 → 类型选择页经 eventChannel 传入（原内存对象 `main_form.BasicTypeForm`） |

## 六 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 入口 `root: ['ADMIN']`；首页 `onLoad` 校验职位，非管理员显示无权限 |
| 企业微信 | 附件视频上传、人数预估（suiteId）、姓名 open-data、通讯录选人依赖企微环境 |
| 平台 | 朋友圈：文本 + ≤9 图或 1 视频或 1 网页，不可发小程序；附件 ≤10 项 |
| 金额 | 前端元，提交 ×100 存分，回显 ÷100 |
| 时间 | 毫秒时间戳；截止不早于今天 0 点；开始不晚于截止 |
| 编解码 | `taskCodec.decode/encode` 统一处理 metadata JSON；提交只带业务字段白名单 |
| 包体 | 统计图表口径未定前不引入 echarts |

## 七 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/task/` 下 21 个可达页 | 重构 | 同名原生页（见第一节） |
| `task-detail-b` | 合并 | `task-detail` |
| `inspection/registration-form-setting` | 合并 | `form-field-setting?scene=inspection` |
| `star-maps/pages/task/addItem` | 迁入 | `attachment-item` |
| `pages/subpackage/calendar/action-edit` | 迁入 | `action-edit`（入口改为 T35 计划详情） |
| `calendar/action-record`、`action-detail` | 不重构 | 入口不恢复（A9） |
| `subpages/mission/task-addAndEdit/enclosure-setting` | 不重构 | 调用全在注释中；附件改由 `attachment-editor` |
| `subpacket/task/task-form/registration-form-setting`、`shop-address` | 不重构 | 只被未渲染的旧表单引用；功能在 `form-field-setting`、`shop-address` |
| `task-edit`、`task-template-*`、`task-choose-list`、`task-package-*`、`plan-edit`、`plan-template-edit`、`plan-group-list`、`plan-form-item`、`plan-add`、`planInfo-detail`、`task-group-list`、`task-sudiAddAndEdit` | 不重构 | 入口已注释或只从不可达页进入 |
| 清单外注册页（`staff-select-list`、`task-data-detail`、`task-dependent`、`task-groups`、`task-group`、`task-group-detail`、`task-addAndChiEdit`、`task-sub`、`task-sub-list`、`task-package-edit`、`task-secondMenu`、`task-day-monents`、`task-user-delete`、`inspection/shop-address`） | 不重构 | 无引用或为桩页 |
| `star-maps/pages/task/detail`、`task-dynamic` | 不重构 | 调用方未注册 / 已被公共动态列表取代 |
