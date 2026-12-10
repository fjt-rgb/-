---
title: 任务 · 计划 · 巡检 · 原型
subtitle: 22 个重构后页面逐页：入口 · 线框 · 区域 · 交互 · 状态 · 原生要点 · 原行为 → 重构后行为
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/task/index.tsx, src/subpages/task/task-list/index.tsx, src/subpages/task/task-sublist/index.tsx, src/subpages/task/task-detail/index.tsx, src/subpages/task/task-detail/components/list/index.tsx, src/subpages/task/task-detail-b/index.tsx, src/subpages/task/task-detail-b/components/list/index.tsx, src/subpages/task/task-export/index.tsx, src/subpages/task/task-addAndEdit/index.tsx, src/subpages/task/task-form/index.tsx, src/subpages/task/task-form/next.ts, src/subpages/task/task-form/basic-information/index.tsx, src/subpages/task/task-form/setting/index.tsx, src/subpages/task/task-form/registration-form-setting/index.tsx, src/subpages/task/task-form/shop-address/index.tsx, src/subpages/task/inspection/index.tsx, src/subpages/task/inspection/basic-information/index.tsx, src/subpages/task/inspection/registration-form-setting/index.tsx, src/subpages/task/inspection/next.ts, src/subpages/task/addTime/index.tsx, src/subpages/task/template-group-list/index.tsx, src/subpages/task/task-select-list/index.tsx, src/subpages/task/group-select-list/index.tsx, src/subpages/task/task-risk-list/index.tsx, src/subpages/task/plan-list/index.tsx, src/subpages/task/plan-detail/index.tsx, src/subpages/task/plan-addAndEdit/index.tsx, src/subpages/task/plan-group/index.tsx, src/subpages/task/plan-task-list/index.tsx, src/subpages/task/plan-staff-list/index.tsx, src/star-maps/pages/task/addItem/index.tsx, src/constants/typeList.ts, src/config/let.ts, src/compon/staff-select/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/pages/task/addTime/index.tsx, taro-base/pages/task/addItem/index.tsx, taro-base/pages/task/add/components/attachment/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Trends/index.tsx, taro-base/components/Table/index.tsx, taro-base/config/let.ts, taro-base/constants/index.ts]
---

> **一分钟读懂**
> **① 从哪进来** —— 管理页（新版）「组织和协同」→「任务」，只有 ADMIN 可见。门店、POI、客户等模块也会直接打开任务列表或任务/计划详情。
> **② 主屏长什么样** —— 任务首页是一个三 Tab 的信息页（任务 · 计划 · 管理）：头卡带“创建一个任务/计划”按钮，下面是统计卡、类型宫格、工具宫格、最新动态；管理 Tab 是一列管理入口。
> **③ 关键操作** —— 选类型建任务（三套表单）→ 列表筛选、开关、删除 → 详情里审核报名、改分组/标签/计划 → 建计划、建计划内分组、把任务挂进分组。
> **④ 公共与领域** —— 头卡 + 底部 Tab 的信息页、卡片列表 + 批量底栏、类型宫格、选人/选标签/选类型页是公共的；类型路由表、报名项池、佣金结算、审核状态机是任务领域的。
> **⑤ 与现状的差距** —— 原实现有两版详情页、两版报名项设置页，若干占位数据（首页“22”、折线图、导出、详情奖励区）与几处回传/分页缺陷；本页每处写“原行为 → 重构后行为”，原生页面尚未开始。
>
> 合同见 [task-architecture](task-architecture.md)，进度见 [task-implementation](task-implementation.md)。

## 一 · 入口与位置

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理页 newList「组织和协同」→「任务」 | P01 任务首页 | `manager-version=newVersion` 且职位 ADMIN |
| 门店详情 / 门店网格 / POI / 商业体详情 | P02 `task-list?shopId=` | 模块 60/70 |
| 客户、上下游、券、接龙、管理规则的模板分组页 | P03 `task-detail?id=`、P18 `plan-detail?id=`、P14 `task-select-list` | 跨模块 |
| 门店首页“创建”类型宫格 | P06/P07/P08（`type=INSPECT_*` 等） | 模块 60 |
| 扫任务码 / 计划码 | P03 `task-detail?id=` / P18 `plan-detail?id=` | 头卡二维码生成 |

## 二 · 主屏

### 2.1 任务首页 · `/subpages/task/index`

**入口/参数**：管理页「任务」，无参数。每次 `onShow` 刷新统计与动态。

**线框**（三个 Tab 共用自绘导航与底部 Tab）

```
┌ ‹                                         ┐  自绘导航 #ff7007
├ [任务图标] 任务                            ┤  头卡（Tab 任务/计划才有）
│ 任务是协同执行的基本单元，我们通过一个任务…  │
├ ┌ [图标] 创建一个任务                     ┐ ┤
├ 企业全部任务数 ›         128 个              ┤  Tab 任务
│ 目前暂未完成任务数 22 个（原为占位）        │
├ 任务数据  今日新增 | 本月新增 | 任务总数       ┤
│ 日期范围 [近7天][近30天][自定义]            │
│ 数据指标 [新增任务][任务总数]  ～～折线图～～ │
├ 任务类型 [企微][抖音][媒体][项目]           ┤
│ ▢ 企微朋友圈 › ▢ 企微私聊群发 › … 展开更多    │
├ 任务类型（自定义，前5个）… 查看全部 ›         ┤
├ 任务工具 ▢任务分组 ▢任务标签 ▢任务优先级 ▢任务风险级 ┤
├ 最新动态                       查看全部 ›    ┤
│ 2026 · 12月 · 09 今天  ✓ 张三 创建了 xxx      │
└ [任务]    [计划]    [管理]                 ┘  底部 Tab
```

**区域表**

| 区域 | 放什么（字段 ← 来源） | 组件 |
|---|---|---|
| 头卡 | 标题、说明、“创建一个任务/计划”按钮（Tab 0/1） | info-page |
| 任务总数卡 | `total` ← `GET /mc/v2/tasks?sellerId&pageSize=1`；未完成数原为占位 22 | stat-card |
| 任务数据卡 | 今日新增 ← `createdTimeGte=今日0点` 的 total；本月新增 ← `createdTimeGte=本月1日`；任务总数；折线图原为写死数组 | seg-tags、ec-canvas |
| 任务类型卡 | `taskTypeListDefault` 4 组（企微/抖音/媒体/项目），每组前 5 项 + 展开 | tag-tabs、type-row |
| 自定义类型卡 | `GET contents?type=TASK_TYPE_MANAGE&status=PUBLISHED&pageSize=5`：`title`、`body.logo`；空 → Empty | type-row |
| 任务工具 | 任务分组、任务标签、任务优先级、任务风险级 | grid |
| 最新动态 | `GET footprints?type=LOG&targetType=task_v2&pageSize=20` | trends |
| Tab 计划 | 企业全部计划数 ← `GET /mc/v1/plans?pageSize=1`；计划类型（5 组）；计划工具（计划分组、计划标签）；计划动态 `targetType=plan` | 同上 |
| Tab 管理 | 8 行：任务类型管理、任务分组管理、任务标签管理、任务优先级管理、任务风险级管理、计划类型管理、计划分组管理、计划标签管理（图标 + 标题 + 说明 + ›） | menu-list |

**交互表**

| 操作 | 结果 |
|---|---|
| 创建一个任务 | `navigateTo /compon/list/select-type-list/index?type=TASK_TYPE_MANAGE`，eventChannel 传入 `{gotoUrl:'/subpages/task/task-addAndEdit/index?', catalogList}`（类型项 url 追加 `&from=index`） |
| 创建一个计划 | 同上，`type=PLAN_TYPE_MANAGE`，`gotoUrl=/subpages/task/plan-addAndEdit/index?` |
| 企业全部任务数 › | `/subpages/task/task-list/index` |
| 类型行 / 自定义类型行 | `/subpages/task/task-list/index?type={type}&name={name}`，并设标题为类型名 |
| 自定义类型「查看全部」 | `/subpages/task/task-list/index` |
| 任务分组 / 计划分组 | `/subpages/task/template-group-list/index?type=TASK|PLAN` |
| 任务标签 / 计划标签 | `/pages/subpackage/tag/tag-group-list/index?type=TASK_TAG|PLAN_TAG` |
| 任务优先级 / 任务风险级（工具宫格） | `/pages/subpackage/secondMenu/index`，eventChannel `acceptDataFromFirstMenu {title, secondMenu}`（静态三档/四档说明） |
| 日期范围“自定义” | 底部浮层日历（多选区间，≤今天，至少 1 天）→ 确定 |
| 最新动态「查看全部」 | `/compon/list/trends-list/index?targetType=task_v2|plan` |
| 动态条目 | 原行为：一律跳 plan-detail → 重构后：按 `targetType` 跳 P03 或 P18 |
| 计划类型行 | `/subpages/task/plan-list/index?type={type}` |
| 管理 Tab：类型管理 | `/compon/list/template-list/index?type=TASK_TYPE_MANAGE|PLAN_TYPE_MANAGE`（内置类型以 eventChannel 传入，原为 `setBackInfo("OtherTypeList")`） |
| 管理 Tab：优先级 / 风险级管理 | `/subpages/task/task-risk-list/index?type=Task_PROIO_MANAGE|Task_Risk_MANAGE` |

**状态**：加载——统计数字先显示 0；空——自定义类型为空显示 Empty；无分页、无下拉刷新；错误——请求层统一弹窗；权限——非 ADMIN 不可进入（入口层）。

**原生实现要点**：自建 `info-page` 组件（自定义导航 + 头卡 + 底部 3 Tab，内容用三个 `<block wx:if>`）；折线图用 ec-canvas 放本分包。原设计 → 优化后：任务类型 Tab 与计划类型 Tab 原共用一个 `tabCurrent`/`openFold` 状态（切一个另一个跟着变）→ 各自独立；“目前暂未完成任务数”原为占位 → 接 `GET /mc/v2/tasks?status=OPEN&pageSize=1` 的 total 或隐藏（末节 Q3）；工具宫格与管理 Tab 的“优先级/风险级”重复 → 工具宫格直接进 P16。

### 2.2 任务列表 · `/subpages/task/task-list/index`

**入口/参数**：`type`、`name`（类型筛选初值）、`shopId`（→ `execShopId`）、`planId`、`parentId`；`from` 不用。

**线框**

```
┌ 任务列表（系统导航，类型名作标题）             ┐
├ 筛选类型 [分组]                              ┤
│ [默认分组][分组A][分组B]                      │  三列单选格
├ 🔍 请输入名称                                ┤
│ 全部类型 ⌄        不限标签 ⌄                  │
│ 现有任务 128 个                               │
├ ┌────┐ 任务名称 [企微朋友圈]        ┌ 3/10 ┐  ┤
│ │封面│ 开始时间：2026.12.01 09:00    │进行中│   │
│ └────┘ 结束时间：…  任务状态：开启   └──────┘   │
│ [标签][标签]                                  │
│ 任务创建人：张三          2026-12-01 09:00:00  │
│                         …   导出   编辑       │
├ … 更多卡片（上拉加载）                         ┤
└ [⊕ 新增任务]          [▦ 批量操作]            ┘  批量态：[编辑标签][回收][取消编辑]
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组格 | `[默认分组 default] + GET catalogs?type=TASK` 的 name；选中 → `catalogId` | grid-radio |
| 搜索 / 类型 / 标签 | `nameLike`；类型 = 全部类型 + `taskTypeAll()` 16 种（branchName）+ 自定义类型；标签多选 → `tagIds` | search-bar、picker |
| 计数 | `现有任务{total}个` | — |
| 卡片 | 封面 `metadata.cover[0]`→`media[COVER].url`→默认图；`name`；类型徽标（#eda150）；`startTime/endTime`（YYYY.mm.dd HH:MM）；状态 `status==='OPEN'?'开启':'关闭'`；右框 `metadata.DONE/metadata.TASKS` 与阶段（B 类按时间：未发布/进行中/已结束；A 类固定“报名”）；`tags[].name`；创建人 `owner.nickName`；`createdTime` | batch-list |
| 底栏 | 新增任务 / 批量操作；批量态：编辑标签 / 回收 / 取消编辑 + “全选 · 已选择N条 · 取消选择” | batch-list |

**交互表**

| 操作 | 结果 |
|---|---|
| 点卡片 | 类型 ∈ {WX_MOMENTS, WX_1V1BATCH, WX_GROUPBATCH, WX_INSPECTION, PDRW, PDGD, PDKF} → P03 `?id`（variant B），其余 → P03 `?id`（variant A） |
| “…” | ActionSheet：关闭/开启（依 status）、删除（红）→ `showModal`（“确认关闭此任务？/关闭后相应任务将会失效/确认关闭”等）→ `PUT /close|open/{id}` 或 `DELETE /mc/v2/tasks/{id}` → toast「操作成功」→ 刷新 |
| 导出 | P05 `?id` |
| 编辑 | WX_INSPECTION → P08 `?id`；在类型表中 → `{url}&id`（P06/P07）；否则 P06 `?type&id` |
| 类型 / 标签 / 分组 / 搜索 | 重置第 1 页重查；标签走 `/compon/tag/tag-select-list/index?title=选择任务标签`（eventChannel `openTagSelectList {categoryCode:'TASK_TAG'}` → `finishTagSelectList`） |
| 新增任务 | 同首页“创建一个任务”，类型 url 追加 `&from=list` |
| 批量编辑标签 | 未勾选 toast「请勾选要批量操作的数据」；确认后打开一次标签页 → 对每个勾选项 `PUT /mc/v2/tasks/{id}/tags` → toast「编辑标签成功」。原行为：每个勾选项各打开一次标签页 → 重构后：只打开一次 |
| 批量回收 | 确认「确定要回收N条任务吗?」→ 逐条 `DELETE /mc/v2/tasks/{id}`。原行为：每条延时 500ms 删除、每删一条刷新一次列表、无提示 → 重构后：并发删除，全部完成后 toast 并刷新 |
| 下拉 / 上拉 | 第 1 页 / 下一页（pageSize 10，`list.length>=total` 结束） |

**状态**：加载 `wx.showLoading('加载中')`；空 Empty（40vh）；分页上拉 + 下拉刷新；错误——原行为：请求失败后 loading 不关、不能再翻页 → 重构后：`finally` 里关 loading 并复位请求锁；权限无。原行为：`onShow` 不重置页码会追加重复数据 → 重构后：`onShow` 只在从编辑/详情返回时刷新第 1 页。

**原生实现要点**：`batch-list` 组件（列表 slot + 固定底栏 + 勾选态）；类型 picker 用 `picker range-key="name"`；“筛选类型”原只剩“分组”一个选项（“状态”已注释）→ 重构后直接显示分组格、去掉单选项的标签行。

### 2.3 任务详情 · `/subpages/task/task-detail/index`（合并 task-detail 与 task-detail-b）

**入口/参数**：`id`。`variant` 由任务 `type` 计算：B = 企微四类 + 项目三类，A = 其余。原行为：两套页面，列表按类型分流，其他入口（分组、计划、扫码）一律进旧版 → 重构后：一个页面，任何入口都按类型显示对应区块；二维码 page 统一为本页。

**线框**（底部 Tab：任务 · 执行 · 数据 · 设置；自绘导航 #13c2c2）

```
Tab 任务                                     Tab 执行
┌ ‹ 任务                           … ┐       ┌ ‹ {任务名}                     … ┐
├ [icon] {name}               [二维码] ┤       ├ [报名][执行][奖励][排行]           ┤ A
│ {描述 media.DOCUMENT.text}          │       │ ([执行][奖励][排行] B)              │
├ 任务数据  执行总数 | 已完成 | 未完成  ┤       ├ 任务状态：全部 ⌄                    ┤
├ 任务内容  文本 / 九宫格 / 视频 / 链接 ┤       ├ (头像) 张三  门店A   [已报名]        ┤
│ 截止 12月20日 23:59 周六             │       │   [报名详情][笔记详情][通过][驳回]    │
├ 任务标签 ›  [标签]…                  ┤       └ …(分页)                           ┘
├ 子任务 (+B)  ▢ 子任务A 2026-12-01    ┤      Tab 数据 / Tab 设置 见区域表
│ 查看全部子任务 ›                     │
├ 任务计划 (+)  ▢ 计划A …  查看全部 ›   ┤
├ 任务动态 ›   trends                  ┤
└ [任务] [执行] [数据] [设置]           ┘
```

**区域表**

| Tab · 区域 | 放什么 | 组件 |
|---|---|---|
| 任务 · 头卡 | `name`；描述 `media[INTRODUCTION,DOCUMENT].text`；二维码 `page=subpages/task/task-detail/index, query=id=` | info-page |
| 任务 · 任务数据 | 执行总数 `childTasks.length`；已完成/未完成——A 原取 `metadata.DONE/UNDONE`，B 原取 `childTasks.length - OPEN子任务total` / `OPEN子任务total` → 重构后统一用子任务统计（末节 Q4） | stat-row |
| 任务 · 任务内容 | `metadata.attachments`：朋友圈类为段落 + 九宫格 + 视频 + 链接卡；其他逐条 text/image/video/link/miniprogram 卡；截止 `endTime`（mm月dd日 HH:MM 周X） | attachment-view |
| 任务 · 标签 | `tags[].name`，空「暂无标签」 | tag |
| 任务 · 子任务 | `GET /mc/v2/tasks/{id}/subTasks?pageSize=5` 前 3 条：封面、名称、createdTime；空「暂无子任务」；B 标题右侧“+” | list |
| 任务 · 任务计划 | `plans[]` 逐个 `GET /mc/v1/plans/{id}`，前 3 条；空「暂无协作计划」；标题“+” | list |
| 任务 · 动态 | `GET footprints?targetType=task_v2&targetId=id`。原行为：A 版另有“评论”页签，内容写死 → 重构后：去掉评论页签 | trends |
| 执行 | 子页签：A = 报名/执行/奖励/排行；B = 执行/奖励/排行（默认执行）。筛选“任务状态”：全部/未完成(OPEN)/已完成(DONE)。列表 `GET subTasks`：报名 `task_mode=APPLICATION`，执行 `task_mode=DISTRIBUTE`（原行为：A 版“执行”也查 APPLICATION → 重构后改 DISTRIBUTE） | sub-task-list |
| 执行 · 行 | 头像 `execStaffs[0].avatar`、姓名、`seller.name`；报名行右侧 subStatus 文案与按钮；执行行右侧 status（CLOSE 已关闭 #999 / OPEN 未完成 red / 其他 已完成 green）；奖励/排行行显示金额 | sub-task-list |
| 数据 | 报名：报名人数 `application_total`、驳回人数（subStatus=FAIL total）、已完成、未完成；执行：派发人数 `distribute_total`、已完成 `distribute_total - distribute_open`、未完成 `distribute_open`；奖励：总奖金 `requirements.fans_info.total_amount/100`、已发放 Σ(FINISH 子任务 task_money/100)、剩余；排行：前三奖牌 + 姓名 + 总奖励；下方：任务执行总数、未完成总数、折线图 | stat-grid |
| 设置 | 执行人头像行（`distribute_list` 前 8，查看全部 N 人 ›）；任务执行方式（STAFF 人员 / 其他 门店，只读）；任务执行时间（只读）；任务计划关联（关联N项/未关联）；任务关注人（N 人）；任务分组 `catalogs[0].name`；任务标签 | menu-list |
| 抽屉 | 任务执行人员：头像、姓名、门店、状态（未完成/已完成），底部「关闭」 | drawer |
| 报名详情抽屉 | `registration_form`：text→值、radio→`select_list[value]`、checkbox→选中项逗号连、image→图、video→视频 | drawer |
| 笔记详情抽屉 | `submit_results`：笔记名称/描述/截图/视频/链接（点链接复制） | drawer |

**交互表**

| 操作 | 结果 |
|---|---|
| 导航“…” | ActionSheet：（B）关闭/开启 · 导出 · 编辑 · 删除。关闭/开启 → 确认 → `PUT /close|open/{id}` → 刷新（原行为：开启后不刷新 → 重构后刷新）。导出 → P05 `?id`；编辑 → 按类型路由表进 P06/P07/P08 `?id`（原行为：一律进 task-addAndEdit → 重构后按类型）；删除 → 确认「确认删除此任务？/删除后相应任务将会永久失效」→ `DELETE` → 1s 后返回 |
| 标签卡 / 设置-任务标签 | `/compon/tag/tag-select-list/index?type=TASK_TAG` → 回传 → `PUT /mc/v2/tasks/{id}/tags`（每项 `metadata.code=TASK_TAG`）→ 刷新 |
| 子任务“+”（B；重构后 A/B 都可） | P06 `?title=创建子任务&taskParentId={id}&type=TASK&source=taskDetail` |
| 查看全部子任务 | P04 `?parentId={id}` |
| 任务计划“+” | P14 `?mode=multi&type=PLAN`，eventChannel `openShopSelectList {selectedIds: planList}`；`finishShopSelectList` → `PUT /mc/v2/tasks/{id}`（`plans` 替换）；B 版另对每个计划：无 `planGroups` 时 `GET /plans/{planId}/create/plannedCatalog/任务分组`，再 `PUT /tasks/{id}/plannedcatalogs/{planId}/{组名}`（重构后 A/B 一致） |
| 计划条目 / 查看全部协作计划 | P18 `?id` / P21 `?taskId={id}`（原传整个计划数组 JSON 拼在 URL 上 → 重构后只传 taskId） |
| 设置-任务分组 | P15 `?checkItemId&checkItemType=TASK`，`chooseOver` → `PUT /mc/v2/tasks/{id}`（catalogs）→ toast「修改分组成功」 |
| 设置-执行人 / 关注人 | 打开执行人员抽屉 |
| 设置-执行方式 / 执行时间 | toast「暂不支持修改执行方式」/「暂不支持修改执行时间」（保留“开发中”行为）。原行为：执行时间显示的是 createdTime → 重构后显示 startTime ~ endTime |
| 报名行：通过 / 驳回 / 审核通过 | `showModal`（原标题恒为“驳回提示” → 重构后按操作显示“通过/驳回确认”）→ 审核通过先 `PUT /done/{subId}` → `POST updateSubStatus {taskId: subId, subStatus}` → 刷新 |
| 排行“查看全部” | toast「完善中」（保留开发中行为） |

**状态**：加载——首屏显示骨架，原无 loading；空——各卡“暂无…”；分页——仅执行 Tab 列表（20/页，下拉刷新）；错误——请求层；权限——无。

**原生实现要点**：一个页面 + 四个 `block`；执行列表抽成 `sub-task-list` 组件（属性 `mode=apply|exec|reward|rank`）；抽屉用 `page-container` 或自建右滑抽屉。原设计 → 优化后：奖励区原 B 版写死“-”、报名统计原为占位 → 统一按 A 版公式计算；截止星期原计算错误（毫秒再乘 1000）→ 改正；图表数据原为客户新增 → 见末节 Q3。

### 2.4 子任务列表 · `/subpages/task/task-sublist/index`

**入口/参数**：`parentId`（来自详情）；`planId`（来自计划详情）。原行为：页面不读 `planId`，计划入口进来显示企业全部任务 → 重构后：有 `planId` 时按 `planId` 过滤。

**线框**

```
┌ 任务列表                         ┐
├ 现有子任务 12 个                  ┤
├ ▢ 子任务名 [抖音实探]   已报名     ┤
│   开始：… 任务结束：…             │
│   任务执行人：张三   2026-12-01…   │
└ …                                ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 卡片 | 封面 `media[COVER]`；名称 + 类型徽标；右侧状态（B 类：OPEN 未完成 / 其他 已完成；A 类：subStatus 文案）；`startTime/endTime`；`tags`；执行人 `execStaffs[0]`；`createdTime` | list |

| 操作 | 结果 |
|---|---|
| 点卡片 | P03 `?id` |
| 下拉 / 上拉 | 第 1 页 / 下一页（`GET /mc/v2/tasks?parentId&pageSize=10`） |

**状态**：loading、Empty、分页。原行为：首次进入请求两次 → 重构后一次。**原生要点**：普通 `scroll-view` 列表，无底栏。

### 2.5 导出任务 · `/subpages/task/task-export/index`

**入口/参数**：`id`（任务）。原行为：不读 id。

```
┌ 导出任务                          ┐
├ 导出数据   (●已执行)(○未执行)       ┤
│ 任务类型   请选择 ›                 │
│ 任务状态   请选择 ›                 │
├ 开始时间   请选择 ›   (原文案误写“结束时间”) ┤
│ 结束时间   请选择 ›                 │
│ 包含90天内离职的成员  请选择 ›        │
└            [ 导出任务 ]             ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 条件 | 导出数据 0/1；任务类型 `taskTypeAll()`；任务状态 待完成 OPEN / 已结束 CLOSE；起止日期；离职成员 是/否 | radio-group、action-sheet、picker |

| 操作 | 结果 |
|---|---|
| 各行 | ActionSheet / 日期 picker |
| 导出任务 | 原行为：只 toast「导出成功」（占位）→ 重构后：接导出接口或隐藏入口（末节 Q4） |

**状态**：纯本地。**原生要点**：`wx.showActionSheet` 替代 DrawSelect；第一行文案改“开始时间”。

### 2.6 创建/编辑任务（企微 · 项目 · 自定义）· `/subpages/task/task-addAndEdit/index`

**入口/参数**：类型选择页 `?type&from`；列表/详情编辑 `?type&id`；建子任务 `?taskParentId&type=TASK&title&source=taskDetail`；计划内 `?planId&stage_name`。

```
┌ ‹ 创建{类型名}任务 / 编辑任务          ┐  自绘导航
├ [任务]  [设置]                        ┤
├ 基本信息                               ┤
│ 任务标题*      请输入任务名称           │
│ ┌ 描述（多行，示例占位）              ┐ │
│ 封面          [＋]                     │
│ 任务截止时间*  [今天][明天][其他时间]    │  已选：[2026-12-20 23:59 🔔 ✕]
│ 任务截止时间为整个任务周期…（红字）      │
│ 任务执行方式*        共 36 位员工 ›     │
├ 任务内容（企微/项目类）                  ┤
│ ┌ 可发送产品、活动、节日关怀等信息      ┐ │
│ [图][视频][网页][小程序] 添加图片等附件   │
├ 任务拓展（自定义类型 control_list）      ┤
│ 字段A   请输入字段A                      │
└ [取消]                    [保存]       ┘
Tab 设置：通用分类 › · 关键词 › · 优先级 › · 风险等级 ›
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 基本信息 | `name`；描述 → `media[DOCUMENT].text`；封面 → `cover`（存 `metadata.cover` JSON）；截止时间 `endTime`；执行方式 → 人数 `userLength` | task-basic-card |
| 任务内容 | `attachments`；仅企微五类 + 项目三类；朋友圈类只允许 文本 + ≤9 图 / 1 视频 / 1 网页；其他可加图、视频、网页、小程序，≤10 项 | attachment-editor |
| 任务拓展 | `control_list`：text → 输入框、image → 单图 | form-items |
| 设置 Tab | 通用分类 `catalogs[0]`（`GET catalogs?type=TASK` + 未分类）；关键词 `tags`（TASK_TAG）；优先级 `priority`（滞后/中等/优先，默认中等）；风险等级 `metadata.risk`（无风险/低风险/高风险，默认无风险） | picker、menu-list |

**交互表**

| 操作 | 结果 |
|---|---|
| 今天 / 明天 | `endTime = 今天 23:59:59` / `+24h` |
| 其他时间 / 点已选时间 | P11，eventChannel `update`（传 formData，回传 endTime/startTime/remind/repeat） |
| ✕ | 清空 endTime |
| 任务执行方式 | `/compon/staff-select/index`，eventChannel `StaffSelectConfig {value: formData}` → 回 `formData`（`execStaffs/departments/sellerDefinedTagList/groupTagList/shops/task_mode`）→ 重算人数 |
| 附件“网页/小程序” | P12 `?type=link|miniprogram`，eventChannel `upData` 回传；点已有项 ActionSheet「修改/删除」 |
| 附件“图片/视频” | `wx.chooseMedia` → 图片上传 `/sc/v1/sellers/{sellerId}/files`；视频上传企微临时素材 |
| 关键词 | `/compon/tag/tag-select-list/index?title=选择线索标签`（categoryCode TASK_TAG） |
| 保存 | 校验：名称「请输入任务名称」→ 人数「请选择任务负责人」→ `basicTaskSub`（名称/开始/截止）；组装：`owner`、`seller{id,name,type:'VINCI_UC_USER'}`、`notifyTime`、metadata 各 JSON、`task_mode` 默认 DISTRIBUTE、`shopQo`；朋友圈加 `eventHandler`；编辑 PUT / 子任务 POST subTasks / 新建 POST → 新建后 `PUT open` → 带计划分组时 `editPlanGroup` → `from=index` 时 redirectTo P02，否则返回 |

**状态**：保存按钮 loading；类型/详情加载无 loading（重构后加）；错误——原行为：失败只关 loading → 重构后 toast 失败原因。

**原生实现要点**：`task-basic-card` 共用；原设计 → 优化后：“设置 Tab”只有 4 行 → 并入主页面底部“更多设置”折叠区，取消 Tab；原新建后 `open` 未等待 → await 后再跳转；原“任务负责人”校验文案与“任务执行方式”不一致 → 统一为“请选择任务执行方式”；入群链接四字段（拉群类型已隐藏）不做。

### 2.7 创建/编辑达人任务 · `/subpages/task/task-form/index`

**入口/参数**：`type`（抖音四类、媒体三类，或门店模块的 `INSPECT_DY` 等）、`id`。标题 `创建/编辑{branchName}`。

```
┌ 创建抖音实探                          ┐  #13c2c2
├ [基本信息]  [设置]                     ┤
├ 基本信息                               ┤
│ 任务名称*     例：达人招募              │
│ ┌ 商家名称:xxx / 时间 / 拍摄要求…      ┐ │
│ 任务截止时间*  [今天][明天][其他时间]    │
│ 报名后是否反选*  (●需要)(○不需要) 只读    │
│ 直播类型*   (●直播)(○代播)   (仅直播)    │
├ 报名表单  达人报名信息   已设置2项 ›      ┤
│ 达人等级/粉丝数                         │
├ ▸ 其他设置 联系二维码/分享设置/达人IP要求/门店地址/封面图 ┤
└ [取消]                    [保存]       ┘
Tab 设置
├ 佣金设置  佣金模式*  常规佣金（只读）      ┤
│ 设置金额与人数*  任务金[0.00]元 需要[0]人  │
├ 结算方式  [线上预付][线上后付][线下自行]   ┤
├ ☑ 点击创建即代表阅读同意《任务发布须知》   ┤  仅预付
│ 预付款 ¥ 0.00          展开明细 ⌄        │
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 基本信息 | `name`；描述 `media[DOCUMENT].text`；`endTime`；`metadata.reverse_selection`（只读“需要”）；直播类 `metadata.streaming_type` | task-basic-card、radio-group |
| 报名表单 | `metadata.registration_form`：“已设置N项”+ 各项 title 用 / 连接 | cell |
| 其他设置（折叠） | 联系二维码 `media[BIG_IMAGE].url`；分享设置 `metadata.setting_share`（所有人 / 仅允许创建者/管理员分享）；达人IP要求 `metadata.ip_address`（省市区）；门店地址 `metadata.shop_address`（仅云剪/实探/直播/小红书）；封面 `media[COVER].url` | collapse、image-upload、regions-picker |
| 设置 · 佣金 | `requirements.commission_model`（新建固定“0 常规佣金”，只读）；`fans_info.task_money`、`need_people`；编辑老任务时可能出现等级阶梯（Lv）/粉丝阶梯行 | form-items |
| 设置 · 结算 | 三张卡：线上预付结算（招募员加速招募，高效·省心·保障）、线上后付结算（平台协助招募，快捷·安全）、线下自行结算（自行分享招募）→ `requirements.balance` | settle-card |
| 设置 · 预付面板 | 协议勾选 `metadata.agree`；合计 = 任务金 × 人数；展开明细 | bottom-panel |

**交互表**

| 操作 | 结果 |
|---|---|
| 切到“设置” | 校验名称「请填写任务名称」、截止时间「请选择任务截止时间」 |
| 达人报名信息 | P09 `?scene=talent`，eventChannel 传 `{registration_form, pool}`（pool = 该类型的预置报名项），回传 `registration_form` |
| 门店地址 | P10，eventChannel `shop_address` |
| 分享设置 | 底部浮层单选，确定写入 |
| 《任务发布须知》 | `showModal` 长文案，同意/不同意写 `agree` |
| 保存 | 校验：名称；截止时间不早于今天 0 点「任务截止时间不能小于当前时间」；`isRquest`（佣金模式、粉丝基数、金额人数「请补全空缺项」、阶梯、结算方式「请选择结算方式」、预付需勾协议「请勾选任务支付创建任务协议」）；在基本信息页保存且设置不全时跳到设置页；预付时 `GET /sc/v1/sellers/{sellerId}/money` 比较余额，不足弹「余额不足」→ 充值；金额 ×100；`metadata.requirements` 序列化；编辑 PUT / 新建 POST + open → toast「创建成功」→ 返回两级 |

**状态**：保存 loading；编辑回显金额 ÷100。原行为 → 重构后：余额比较是“字符串 < 数字” → 数值比较；阶梯里的金额未 ×100 → 与 fans_info 一致 ×100；提交体带上 `copy_*`、`endDate` 等临时字段 → 只提交业务字段；充值页 `/subpages/hf/recharge/index` 未注册 → 余额不足时提示联系管理员充值（末节 Q6）；新建后 `open` 未等待 → await。

**原生实现要点**：佣金区原有“佣金模式选择浮层”“达人要求”“自报价”等已注释，新建时不可达 → 只做“常规佣金”；编辑老的阶梯任务时只读展示阶梯。结算卡用 `radio` 语义的自建卡片。

### 2.8 创建/编辑巡检任务 · `/subpages/task/inspection/index`

**入口/参数**：`type`（TASK_TYPE_WX_INSPECTION；门店模块 INSPECT_TASK/WXXD/JD）、`id`。原行为：列表“编辑”进来不带 type → 重构后编辑时以任务返回的 `type` 为准。

```
┌ 创建巡检任务                          ┐  #13c2c2
├ 基本信息                               ┤
│ 任务名称*      例：设备巡检             │
│ ┌ 任务描述：例：拍摄要求…             ┐ │
│ 任务截止时间*  [今天][明天][其他时间]    │
│ 任务负责人*            36位员工 ›        │
├ 巡检表单  巡检内容项   已设置2项 ›        ┤
│ 门店名称/物料拍摄                        │
└ [取消]                    [保存]       ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 基本信息 | `name`、描述、`endTime`、负责人人数（`count_expect_send`） | task-basic-card |
| 负责人浮层 | 全部 / 组织架构（INSPECT_TASK 时隐藏）/ 战区标签 / 分组标签 → `execStaffs/departments/sellerDefinedTagList/groupTagList` | staff-selector |
| 巡检表单 | `metadata.registration_form` | cell |

| 操作 | 结果 |
|---|---|
| 任务负责人 | 打开 staff-selector 浮层，保存后重算人数（防抖） |
| 巡检内容项 | P09 `?scene=inspection` |
| 保存 | 校验名称、截止时间；新建：`seller{id,name,logo}`、metadata 加 `groupTagList/sellerDefinedTagList/shopQo` → POST + open → 返回一级；编辑 PUT |

**状态**：原行为：人数统计在每次渲染都触发 → 重构后只在范围变化时触发。原行为：负责人为空也能提交 → 重构后与 P06 一致校验“请选择任务负责人”。**原生要点**：与 P06/P07 共用 `task-basic-card`；“分享权限”浮层原无入口 → 不做。

### 2.9 报名项 / 巡检项设置 · `/subpages/task/form-field-setting/index`（合并）

**入口/参数**：`scene=talent`（标题“达人报名信息”）或 `scene=inspection`（标题“巡检任务项”）；eventChannel `form_list` 传入 `{registration_form, pool}`，确定时回传 `registration_form`。

```
┌ 达人报名信息                          ┐
├ 点击选择报名项                         ┤
│ [抖音账号][抖音昵称][达人等级🔒][粉丝数🔒]… │
├ 达人报名时需填写的信息                   ┤
│ 达人等级  [必填]                         │
│ 上移  下移                  编辑  删除   │
│ 抖音账号  [必填] …                       │
├      没找到合适的? 请添加                ┤
└ [取消]                    [确定]       ┘
浮层「自定义报名选项」：报名类型(文本/图片/单选/多选) · 报名项名称 · 报名项描述 · 报名选项(单/多选，≥2) · 确定
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 预置池 | 按类型过滤 `childTypeArr`（见 4.2 报名项池）；锁定项（达人等级、粉丝数）不可取消 | tag-grid |
| 已选列表 | 每项 title、必填徽标（可切换，锁定项不可）、上移/下移/编辑/删除 | list |
| 自定义浮层 | `form_type`、`title`、`note`、`select_list` | float-layout |

| 操作 | 结果 |
|---|---|
| 点预置项 | 切换选中并加入/移出已选列表 |
| 上移 / 下移 / 删除 / 切必填 | 调整数组 |
| 添加选项 / 删选项 | 至少两项「至少保留两项」；有空项「请先填写空缺项」 |
| 自定义确定 | 新项 `id` 为 30 位随机串；编辑按 id 替换 |
| 确定 | 回传 `registration_form` → 返回 |

**状态**：空——两个列表都空时 Empty。原行为 → 重构后：编辑项后原地改数组不触发刷新 → 用新数组 setData；巡检场景浮层仍写“报名”文案 → 巡检场景改为“巡检项类型/巡检项名称…”；registration_form 为空（门店模块类型）时页面崩溃 → 按空数组处理；预置“直播时间”无 id → 补固定 id。

**原生要点**：`scene` 决定标题、卡片标题与浮层文案；预置池由打开方传入，本页不读全局枚举。

### 2.10 门店地址 · `/subpages/task/task-form/shop-address/index`

**入口/参数**：eventChannel `shop_address`（`[{id,name}]`）。

```
┌ 门店地址                     ┐
├ 成都市高新区…   编辑  删除    ┤
├ …（空：暂无门店数据）          ┤
└ [保存]            [新增]     ┘
浮层：多行输入「请输入门店详细地址如:成都市高新区天府大道188号…」[取消][确定]
```

| 操作 | 结果 |
|---|---|
| 新增 / 编辑 | 浮层输入，空「请输入门店信息」 |
| 删除 | 移除 |
| 保存 | 回传并返回 |

**原生要点**：原底栏左“保存”右“新增”主次颠倒 → 重构后“新增”做为列表末行按钮，底栏只留“保存”。同样修正原地改数组不刷新的问题。

### 2.11 时间设置 · `/subpages/task/addTime/index`

**入口/参数**：eventChannel `update`（打开方 formData）。

```
┌ 时间设置                         ┐
├ ‹  2026年12月  ›                  ┤
│ 日 一 二 三 四 五 六  （日历）      │
├ 截止时间              23:59 ⌄     ┤
│ 提醒时间              立即提醒 ⌄   │
│ 设置重复              不重复 ⌄     │
│ 开始日期（选填）      2026/12/09 ⌄ │
│ 开始时间（选填）      00:00 ⌄      │
└            [ 确定 ]               ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 日历 | 截止日期 `endDate` | calendar |
| 列表 | 截止时间、提醒（10 档）、重复（6 档，底部浮层单选）、开始日期、开始时间 | picker |

| 操作 | 结果 |
|---|---|
| 确定 | 合成 `endTime`、`startTime`（毫秒）；开始晚于截止 toast「开始时间不能晚于结束时间」；回传 `update {endTime,startTime,remind,repeat}` → 返回 |

**状态**：本地。原行为 → 重构后：回传整份 formData（含 endDate/startTIME 等临时键）→ 只回传 4 个业务字段；重复浮层“取消/确定”都只是关闭 → 取消恢复原值；确定后 1s 延迟返回 → 立即返回。**原生要点**：日历可用 `picker mode=date` 替代整月日历以简化（原设计 → 优化后：日历 + 时间两步 → 一个 date picker + 一个 time picker）。

### 2.12 附件项编辑 · `/star-maps/pages/task/addItem/index`

**入口/参数**：`type=link|miniprogram|text`；编辑时 eventChannel `update`。

```
┌ 添加任务                       ┐
├ 图片   [＋]                     ┤  link / miniprogram
│ 名称   ______                  │
│ 链接   ______                  │
│ ┌ 请输入简介 ┐   (link)          │
│ APPID  ______   (miniprogram)  │
└        [ 确定 ]                ┘
```

| 操作 | 结果 |
|---|---|
| 确定 | 校验：图片「请上传图片」、名称「请填写名称」；link 链接需为合法 URL「请填写正确链接」；miniprogram 链接「请填写链接」、APPID「请填写APPID」；text 只校验内容「请填写文本」→ 回传 `upData {msgtype, [type]: item}` → 返回 |

**原生要点**：重构后移入本分包 `subpages/task/attachment-item/index`，不再依赖 star-maps 分包。

### 2.13 任务分组 / 计划分组 · `/subpages/task/template-group-list/index`

**入口/参数**：`type=TASK|PLAN`；二级 `pid,level=2,name`；`select=true` 为选择模式。

```
一级                                    二级（分组内）
┌ 任务分组                     ┐        ┌ 任务分组                         ┐
├ ▣ 分组A                    › ┤        ├ 关联任务                          ┤
├ ▣ 分组B                    › ┤        ├ ▢ 任务名 [类型]   未完成   (☐)     ┤
└        [ 添加分组 ]          ┘        └ [添加任务]        [更多管理]       ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 一级 | `GET catalogs?type=TASK|PLAN`：name | list |
| 二级 | 任务：`GET /mc/v2/tasks?catalogId=pid`；计划：`GET /mc/v1/plans?catalogId=pid`；卡片同列表 | list |
| 弹窗 | 添加分组/编辑分组（输入名称） | modal |

| 操作 | 结果 |
|---|---|
| 一级行 | 本页 `?pid&level=2&name&type` |
| 添加分组 | 空「请输入分组名称」→ `POST catalogs {name,type}` →「创建成功」 |
| 更多管理 | 编辑当前分组（`PUT catalogs/{id}`）/ 移除任务（进入勾选态）/ 删除该分组（确认后 `DELETE catalogs/{pid}` → 返回） |
| 添加任务/计划 | P14 `?type=TASK|PLAN`；`finishShopSelectList` → 每项 PUT `catalogs:[本组]` →「添加成功」；`onHandleRemove` → 该项改回默认分组 |
| 移除 | 每项 PUT `catalogs:[默认分组 default]` →「移除成功」 |
| 卡片 | 任务 → P03；计划 → P18 |

**状态**：loading、Empty。原行为 → 重构后：二级列表不带分页参数 → 加分页；计划卡片误显示“未通过” → 计划卡不显示子状态；“触底”重拉分组 → 去掉。**原生要点**：一级与二级可拆成两个页面，或同页按 `level` 切换。

### 2.14 选择任务 / 计划 · `/subpages/task/task-select-list/index`

**入口/参数**：`type=TASK|PLAN`；eventChannel 收 `openShopSelectList {selectedIds}`，发 `finishShopSelectList {selectShopList}`、`onHandleRemove {selectRemoveList, selectRemoveItem}`。

```
┌ ‹ 选择任务                       ┐
├ 🔍 搜索                          ┤
├ ▢ 任务名 [类型]  未完成           ┤
│   开始/结束时间  创建人  时间  [加任务] ┤  已选：[已添加]
└ …（上拉加载）                     ┘
```

| 操作 | 结果 |
|---|---|
| 加任务/加计划 | 追加并立即回传 `finishShopSelectList` |
| 已添加 | ActionSheet「移除后，该任务/计划将不会展示」→ 移除 → 回传 `onHandleRemove` |
| 搜索 / 上拉 | `GET /mc/v2/tasks` 或 `/mc/v1/plans`，`nameLike`，pageSize 20 |

**状态**：loading、Empty、分页。原行为 → 重构后：每次 onShow 自定义类型重复追加 → 只拉一次。**原生要点**：自建导航可改系统导航。

### 2.15 选择分组 · `/subpages/task/group-select-list/index`

**入口/参数**：`checkItemId`、`checkItemType=TASK|PLAN`；回传 `chooseOver {item}`。

```
┌ 分组列表                 ┐
├ ▣ 分组A              ✓  ┤
├ ▣ 分组B                 ┤
├ 不选择分组               ┤
└                          ┘
```

| 操作 | 结果 |
|---|---|
| 点行 | 回传 `chooseOver {item}`（“不选择分组”回传空）→ 返回 |

**状态**：loading、Empty。**原生要点**：可与 P13 选择模式合并为一个“选分组”页（`select=true`）。

### 2.16 任务风险级 / 优先级 · `/subpages/task/task-risk-list/index`

**入口/参数**：`type=Task_Risk_MANAGE`（任务风险级）或 `Task_PROIO_MANAGE`（任务优先级）。

```
┌ 任务风险级                       ┐
├ [图标] 高风险                      ┤
│        危险任务，专业人士完成       │
├ [图标] 低风险 …                    ┤
└        [ 添加风险级 ]              ┘
弹窗「添加」：名称 · 简介 · 取消/确定
```

| 操作 | 结果 |
|---|---|
| 添加 | 空「请输入名称」→ `POST catalogs {name, description, type}` →「创建成功」 |
| 行 | 原行为：无点击（二级“关联内容”入口已注释）→ 重构后：点行可编辑名称与简介（`PUT catalogs/{id}`）、删除（`DELETE`） |

**状态**：loading、Empty。原行为：编辑不提交 description → 重构后一并提交。二级“关联内容库/素材”功能不可达，不做。**原生要点**：简单列表 + `wx.showModal` 不支持多输入 → 自建双输入弹窗。

### 2.17 计划列表 · `/subpages/task/plan-list/index`

**入口/参数**：`type`（计划类型）、`shopId`。

```
┌ 计划列表                          ┐
├ 筛选类型 [分组][状态]              ┤
│ [默认分组][分组A]… / [开启][关闭]   │
├ 🔍 请输入名称                      ┤
│ 全部类型 ⌄       不限标签 ⌄         │
│ 现有计划 8 个                       │
├ ┌────┐ 计划名 [门店营建计划]          ┤
│ │封面│ 描述（富文本，三行）           │
│ └────┘ 2026.12.01 09:00 创建人:张三   │
│ [标签]                    任务数 0/0 │  原为占位
└ [⊕ 新增计划]       [▦ 批量操作]      ┘
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 筛选 | 分组（默认分组 + catalogs `PLAN`）或状态（开启 OPEN / 关闭 CLOSED） | seg-tags、grid-radio |
| 类型 | 全部类型 + `planTypeListDefault` + 自定义 `PLAN_TYPE_MANAGE` | picker |
| 卡片 | `metadata.cover`、`name`、类型徽标、`description`、`modifiedTime`、创建人、`tags`；任务数原为占位 0/0 | batch-list |

| 操作 | 结果 |
|---|---|
| 卡片 | P18 `?id` |
| 新增计划 | 类型选择页 `PLAN_TYPE_MANAGE` → P19 `?type` |
| 批量编辑标签 / 回收 | 同任务列表（`PUT /mc/v1/plans/{id}/tags`、`DELETE /mc/v1/plans/{id}`）；原行为每项打开一次标签页 → 重构后一次 |
| 筛选 / 搜索 / 上拉 / 下拉 | `GET /mc/v1/plans`（pageSize 10） |

**状态**：loading、Empty、分页。原行为 → 重构后：任务数 0/0 → 用 `GET /mc/v2/tasks?planId&pageSize=1` 的 total 或隐藏；description 以富文本注入 → `rich-text`。

### 2.18 计划详情 · `/subpages/task/plan-detail/index`

**入口/参数**：`id`、`tabCurrent`（0 计划 / 1 任务 / 2 设置）。

```
Tab 计划                                 Tab 任务
┌ ‹                                 ┐    ┌ ‹                                   ┐
├ [icon] {name}            [二维码]  ┤    ├ ⊕ 添加任务组                          ┤
│ {分组名} {createdTime}              │    ├ 分组A ›                               ┤
├ 计划负责人  (头像)(头像)…           ┤    │ ▢ 任务名 [类型] 开始/结束 创建人 子任务:2 │
│ 查看全部负责人 10人 ›               │    │ 展开更多                              │
├ 计划标签 › [标签]                   ┤    ├ 分组B › 暂无任务                       ┤
├ 计划动态 › trends                   ┤    └ [计划]   [任务]   [设置]             ┘
Tab 设置：成员（头像 + ＋ − + 查看全部计划成员 N人）· 计划分组 › · 计划标签 › · 计划模版（只读）
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡 | `name`、`catalogs[0].name`、`createdTime`；二维码 `page=subpages/task/plan-detail/index` | info-page |
| 负责人 | `members` 前 10 | avatar-row |
| 任务 Tab | `planGroups[]`，每组 `GET /mc/v2/tasks?planId&metadataKey=PlanGroup&metadataValue=组名&pageSize=20`，默认显示 3 条 | group-card |
| 设置 | 成员、计划分组、计划标签、计划模版（类型名，只读） | menu-list |

| 操作 | 结果 |
|---|---|
| 查看全部负责人 | P22 `?planId&type=PLAN` |
| 添加任务组 | 弹窗「添加分组」→ 空「请输入分组名称」→ `GET /plans/{id}/create/plannedCatalog/{name}` →「创建成功」 |
| 分组标题 | P20 `?id&pid=组名&level=2` |
| 任务行 | P03 `?id`（原行为：按类型名前两字“企微”分流 → 重构后统一进合并后的 P03） |
| 设置-成员 ＋ / − | `wx.qy.selectEnterpriseContact` 多选 → `POST /plans/{id}/members` / 逐个 `DELETE members/{memberId}` |
| 设置-计划分组 | P15 `?checkItemType=PLAN` → `PUT /mc/v1/plans/{id}` |
| 标签 | tag-select-list `PLAN_TAG` → `PUT /plans/{id}/tags` |
| 计划模版 | toast「暂不支持修改计划模版」（保留开发中行为） |

**状态**：原无 loading → 加骨架；原“展开更多”所有分组共用一个开关 → 每组独立。原行为：右上“…”（编辑/删除）与“新增任务/从已有任务选择”菜单打不开 → 重构后提供导航“…”：编辑（P19 `?id`）、删除（`DELETE /mc/v1/plans/{id}`）。原行为：每次 onShow 对 `metadata.actionIds` 逐个调 fb 接口但结果不用 → 去掉。

### 2.19 创建/编辑计划 · `/subpages/task/plan-addAndEdit/index`

**入口/参数**：`type`（计划类型或自定义内容 id）、`id`、`from`。

```
┌ ‹ 创建计划                        ┐
├ [计划] [设置]                      ┤
├ 基本信息                           ┤
│ 名称*  请输入计划名称        [✈]    │  图标选择
│ ┌ 计划简介：描述计划的场景等信息 ┐   │
│ 封面*  [＋]                        │
│ 计划类型      门店营建计划 ⌄        │
│ 所属分组*     默认分组 ⌄            │
├ 计划执行                           ┤
│ 计划负责人*          12人 ›         │
│ 开始日期* ⌄  开始时间* ⌄            │
│ 结束日期* ⌄  结束时间* ⌄            │
└ [取消]                 [保存]     ┘
Tab 设置：计划标签 › 
```

| 区域 | 放什么 | 组件 |
|---|---|---|
| 基本信息 | `name`、`metadata.icon`、`description`、`metadata.cover`、`type`（PLAN_T35 只读“客户旅程计划”）、`catalogs` | icon-selector、image-upload、picker |
| 计划执行 | 负责人 → `members[{eid,name}]`，人数 `count_expect_send`；起止日期时间 → `startTime/endTime` | staff-selector、picker |
| 设置 | 计划标签（PLAN_TAG） | cell |

| 操作 | 结果 |
|---|---|
| 保存 | 校验：名称「请输入计划名称」→ 负责人「请选择计划负责人」→ 开始日期/时间 → 封面「请上传封面图」→ 结束；`owner`、`seller`、`metadata{icon,cover}`；PUT/POST → toast「操作成功」→ `from=index` 时 redirectTo P17，否则返回 |

**状态**：保存 loading。原行为 → 重构后：未选负责人时先抛异常 → 先校验；开始日期 picker 的 `end` 写成当前开始日期（只能往前选）→ 去掉该限制；保存时 `metadata` 整体覆盖丢失其他键 → 合并；类型 picker 用的是页内另一份类型表（PLAN_T35 名称不同）→ 统一用 `planTypeListDefault`。原设计 → 优化后：“设置 Tab”只有标签一行 → 并入主表单。

### 2.20 计划内分组 · `/subpages/task/plan-group/index`

**入口/参数**：`id`（计划）、`pid`（组名）、`level=2`。标题为组名。

```
┌ 分组A                              ┐
├ 对应任务                            ┤
├ ▢ 任务名 [类型] 开始/结束 创建人 (☐)  ┤
└ [添加任务]            [更多管理]    ┘  移除态：[取消] [移除]
```

| 操作 | 结果 |
|---|---|
| 添加任务 | P14 `?type=TASK` → 回传后：不在本计划的任务 `PUT /tasks/{id}/plan/{planId}`，全部 `PUT /tasks/{id}/plannedcatalogs/{planId}/{pid}` →「添加成功」 |
| 更多管理 | 移除任务（勾选态）/ 删除该分组（确认后 `DELETE /plans/{id}/remove/plannedCatalog/{pid}`，并清空组内任务的 `PlanGroup` → 返回）；重构后加“编辑分组”（`POST /plans/{id}/update/plannedCatalog {beforeName,laterName}`） |
| 移除 | 空「请选择需要移除的任务」；每项 `PUT /mc/v2/tasks/{id}`（plans 去掉本计划、`PlanGroup=""`）→「移除成功」 |
| 任务卡 | P03 `?id` |

**状态**：loading、Empty。`level=1` 的分组列表模式与选择模式不可达 → 不做（分组列表在 P18 任务 Tab 已有）。

### 2.21 计划任务（协作计划）· `/subpages/task/plan-task-list/index`

**入口/参数**：原 `taskPlanList`（计划数组 JSON 直接拼进 URL）→ 重构后 `taskId`，页内 `GET /mc/v2/tasks/{taskId}` 取 `plans[]` 再逐个取计划。

```
┌ 计划任务                       ┐
├ 现有计划 2 个                   ┤
├ ▢ 计划名 [类型] 描述 时间 创建人 ┤
└                                ┘
```

| 操作 | 结果 |
|---|---|
| 卡片 | P18 `?id` |

**状态**：Empty。任务数原为占位 0/0 → 同 P17 处理。

### 2.22 计划负责人 / 任务负责人 · `/subpages/task/plan-staff-list/index`

**入口/参数**：`planId`（计划或任务 id）、`type=PLAN|TASK`、`deleteStaff=true`（直接进删除态）。

```
┌ ‹ 计划负责人                     … ┐
├ (头像) 张三                        ┤
├ (头像) 李四                     ✓  ┤  删除态
└           [ 确认移除 ]             ┘
```

| 操作 | 结果 |
|---|---|
| “…” | 新增成员 / 删除成员 |
| 新增成员 | 企业通讯录多选 → PLAN `POST /mc/v1/plans/{id}/members`，TASK `POST /mc/v2/tasks/{id}/members` →「操作成功」→ 刷新 |
| 确认移除 | PLAN/TASK 对应 `DELETE .../members/{memberId}` →「删除成功」→ 返回 |

**状态**：Empty。原行为 → 重构后：新增时无条件多调一次计划接口（TASK 类型也调）→ 只按 type 调一次；新增后不刷新 → 刷新；删除态只能单选 → 多选。

## 三 · 关键状态与流程

| 流程 | 状态 / 步骤 |
|---|---|
| 主任务开关 | OPEN ⇄ 非 OPEN（列表与详情的“…”菜单）；新建即 OPEN |
| 子任务审核 | SIGN →（通过）PROGRESS →（执行端提交）FINISH →（审核通过）done；SIGN/FINISH →（驳回）FAIL；仅在 status ∉ {CLOSE, DONE} 时可驳回 |
| 表单回传链 | 表单页 →（eventChannel）addTime / staff-select / form-field-setting / shop-address / addItem → 回传写回表单数据 → 保存 |
| 类型选择 | 首页/列表 → select-type-list（内置类型 + 自定义类型）→ 按类型路由表进表单；类型 query 原会重复出现两次 `type` → 重构后只拼一次 |
| 计划挂任务 | 建组 → 进组 → 选任务 → `plan/{planId}` + `plannedcatalogs/{planId}/{组名}` |
| 保存后回跳 | 任务：来自首页 → redirectTo 列表；其余 → 返回。达人任务原返回两级、巡检原返回一级 → 重构后统一按 `from` 处理 |

## 四 · 公共与领域

| 元素 | 归属 | 说明 |
|---|---|---|
| info-page（自绘导航 + 头卡 + 底部 Tab + 二维码） | 公共（01） | P01、P03、P18 |
| batch-list（卡片列表 + 底栏 + 勾选态） | 公共（01） | P02、P17 |
| 类型选择页、类型管理页、动态列表、选人、选标签、选门店 | 公共（01） | 本模块只约定 eventChannel 键 |
| task-basic-card（名称/描述/封面/截止时间/执行范围） | 任务领域 | P06、P07、P08 共用 |
| attachment-editor / attachment-view | 任务领域 | P06 编辑、P03 展示 |
| sub-task-list（报名/执行/奖励/排行） | 任务领域 | P03 |
| 类型路由表、报名项池、结算方式、佣金规则 | 任务领域 | 常量集中在 `config/task-types.js` |

eventChannel 键统一（重构后）：`update`（时间）、`staffChange`（执行范围，原 `StaffSelectConfig`/`formData`）、`fieldsChange`（报名/巡检项，原 `form_list`/`registration_form`）、`addressChange`（原 `shop_address`）、`attachmentItem`（原 `update`/`upData`）、`tagsChange`（原 `openTagSelectList`/`finishTagSelectList`，公共页仍按 01 约定）、`selectChange`/`selectRemove`（原 `openShopSelectList`/`finishShopSelectList`/`onHandleRemove`）、`groupChoose`（原 `chooseOver`）。

## 五 · 原型与代码的对应

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| P01 任务首页 | src/subpages/task/index.tsx | 可达；统计“22”与折线图为占位 |
| P02 任务列表 | src/subpages/task/task-list/index.tsx | 可达 |
| P03 任务详情（合并） | src/subpages/task/task-detail/index.tsx、task-detail-b/index.tsx、各 components/list | 两版均可达，重构合并 |
| P04 子任务列表 | src/subpages/task/task-sublist/index.tsx | 可达 |
| P05 导出 | src/subpages/task/task-export/index.tsx | 可达；导出为占位 |
| P06 企微/项目/自定义表单 | src/subpages/task/task-addAndEdit/index.tsx（`setting/` 子目录未渲染） | 可达 |
| P07 达人表单 | src/subpages/task/task-form/{index,next,basic-information,setting}（`setting/index-old.tsx` 无引用） | 可达 |
| P08 巡检表单 | src/subpages/task/inspection/{index,next,basic-information}（`setting/` 无引用） | 可达 |
| P09 报名/巡检项 | task-form/registration-form-setting、inspection/registration-form-setting | 两版均可达，重构合并 |
| P10 门店地址 | task-form/shop-address | 可达 |
| P11 时间设置 | taro-base/pages/task/addTime | 可达 |
| P12 附件项 | taro-base/pages/task/addItem（经 star-maps 包装） | 可达 |
| P13 分组 | src/subpages/task/template-group-list/index.tsx | 可达 |
| P14 选择任务/计划 | src/subpages/task/task-select-list/index.tsx | 可达 |
| P15 选分组 | src/subpages/task/group-select-list/index.tsx | 可达 |
| P16 风险级/优先级 | src/subpages/task/task-risk-list/index.tsx | 可达（仅一级） |
| P17–P22 计划 | src/subpages/task/plan-{list,detail,addAndEdit,group,task-list,staff-list} | 可达；plan-addAndEdit 编辑模式原无入口 |

## 六 · 与实际运行的差距

| 项 | 说明 |
|---|---|
| 运行核对 | 本轮未取得企业微信内的运行截图，以下均为源码推断，待运行核对后补（见末节 Q7） |
| 推断 1 | 从首页创建达人任务成功后返回两级，会回到任务首页而不是任务列表 |
| 推断 2 | 计划详情右上无“…”（InfoPage 不支持 `openAction`），计划无法在小程序内编辑或删除 |
| 推断 3 | 星图包的附件编辑页标题显示“添加任务” |

## 七 · 待确认与规划

| # | 事项 |
|---|---|
| Q1 | [[待确认: 员工/达人执行端是否纳入本次重构（报名、提交笔记、上传凭证）]] |
| Q2 | [[待确认: 主任务需要展示的状态集合（开启/关闭之外是否有“进行中/已结束/已完成”）；列表右框的阶段原按时间计算（未发布/进行中/已结束/报名中），是否保留]] |
| Q3 | [[待确认: 首页“目前暂未完成任务数”、首页折线图、详情“数据”折线图原为占位或接错接口，重构后接哪个任务统计接口，或先隐藏]] |
| Q4 | [[待确认: 导出任务原为占位，接哪个导出接口、导出到哪里，或先隐藏入口]] |
| Q5 | [[待确认: 计划列表/计划任务卡片上的“任务数”原为占位 0/0，是否展示]] |
| Q6 | [[待确认: 预付结算余额不足时的去向——充值页 `/subpages/hf/recharge/index` 未注册；改为提示联系管理员，还是补做充值页]] |
| Q7 | [[待确认: 取得企业微信内运行截图，核对第六节三条推断]] |
| Q8 | [[待确认: 设置页“任务执行方式/执行时间/计划模版”原为不可修改（toast 暂不支持），重构后是否开放修改]] |
| Q9 | [[规划: “企微加好友/企微新人拉群”类型原在类型表中注释，表单里的入群链接字段保留为需求记录，待产品重新开放时实现]] |
