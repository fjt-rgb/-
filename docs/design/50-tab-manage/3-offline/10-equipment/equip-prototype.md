---
title: 设备 原型
subtitle: 9 个原生页 + 3 个壳页 · 13 组高保真原型，照源码还原当前界面（首页、列表、详情与设备码、新建、填写巡检、记录、巡检模板、分组）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/equipment/index.tsx, src/subpages/equipment/equipment-list/index.tsx, src/subpages/equipment/equipment-info/index.tsx, src/subpages/equipment/equipment-edit/index.tsx, src/subpages/equipment/equipment-Inspection/index.tsx, src/subpages/equipment/equipment-inspection-record/index.tsx, src/subpages/equipment/equipment-inspection-info/index.tsx, src/subpages/equipment/inspection-template-list/index.tsx, src/subpages/equipment/inspection-template-edit/index.tsx, src/subpages/equipment/equipment-group-list/index.tsx, src/subpages/equipment/equipment-select-list/index.tsx, src/subpages/equipment/group-select-list/index.tsx, src/components/BottomBtnGroup/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/Trends/index.tsx, taro-base/compon/list/select-type-list/index.tsx, docs/design/_mockups/10-equipment/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「线下零售网络 › 设备」（仅管理员）；门店 / 铺位详情「设备」；素材分组里点设备；各动态页的巡检条目。
> **② 主屏** —— 设备首页是 InfoPage：橙色自定义头 + 头卡 +「创建一个设备」+ 企业全部设备数 + 设备类型 + 设备工具 + 最新动态，页内底部 Tab（设备 · 管理）。
> **③ 关键页** —— 设备列表（分组宫格、筛选、批量）、设备详情（状态、统计、设备码）、创建设备、填写巡检、检查记录、巡检模板、设备分组。
> **④ 画的是什么** —— 每一屏都照当前源码还原（含写死的「10 种」、空白的设备名、「不选择分组」这类原样问题），示意数据只换动态值；要改的地方都列在「十 · 重构调整」，不画进主屏。
> **⑤ 现状** —— 高保真原型，示意数据，小程序码为示意图形，不是运行截图。原型文件：`docs/design/_mockups/10-equipment/index.html`。结构见 [设备架构](equip-architecture.md)。

## 一 · 入口与位置

**管理入口只给管理员；门店详情、素材分组、动态页按页面落点进入。**

{cols: 34% 38% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 设备 | 设备首页 `subpages/equipment/index` | 管理员 |
| 门店 / 铺位详情「设备」 | 设备列表 `equipment-list?shopId=` | 按门店过滤；网格详情进入不带 shopId |
| 素材分组点设备 | 设备详情 `equipment-info?id=` | — |
| 各动态页巡检条目 | 巡检记录 `equipment-inspection-info?id=` | — |
| 设备类型编辑「巡检模板」 | `inspection-template-list?choose=true&checkItemId=` | — |
| 微信扫设备码 | 设备详情（码里带 `query: id=`） | 见重构调整：当前扫码拿不到 id |

## 二 · 主屏：设备首页

![fig:ui-equip-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | 橙色 `#ff7007`、高 10vh，只有左侧返回；无标题 | InfoPage 默认色 |
| **头卡** | 设备白色图标、「设备」、说明「对门店各种物理设备统一管理，一站式巡检、监控各种类型的数字化设备。」 | 静态文案 |
| **创建一个设备** | 白色条，图标 +「创建一个设备」 | — |
| **企业全部设备数** | 设备总数「N 个」+「共有设备类型 10 种」（10 写死） | `device(pageSize=1).total` |
| **设备类型** | 前 5 个企业自定义类型：图标 + 名称 + 箭头；有数据时「查看全部」描边按钮；无数据时空状态「暂无数据」 | `contents(EQUIPMENT_TEMPLATE_TYPE, PUBLISHED, pageSize=5)` |
| **设备工具** | 2×2：设备类型 · 设备分组 · 设备标签 · 设备巡检 | — |
| **最新动态** | 「查看全部 ›」；Trends 时间轴：年 → 月 → 日，条目为图标 + 摘要、操作人 + 设备名、时间；无数据「暂无相关动态信息」 | `footprints(LOG, VINCI_CC_DEVICE, pageSize=20)` |
| **管理 Tab** | 不显示头卡；四张卡：设备类型管理 / 设备分组管理 / 设备标签管理 / 巡检模板管理，各带一句说明 | 静态 |
| **页内底栏** | AtTabBar：设备 · 管理（图标 + 14px 标题，选中青色） | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 创建一个设备 | 公共「选择类型」页（`setBackInfo("BasicTypeForm")` 传固定类型）→ `equipment-edit?from=index&type=` |
| 企业全部设备数 / 查看全部 | 设备列表 |
| 设备类型行 | 设备列表 `?type=<类型 id>`（列表把它当分组 catalogId 用，见重构调整） |
| 设备工具 · 设备类型 / 管理 · 设备类型管理 | 公共类型模板页 `template-list?type=EQUIPMENT_TEMPLATE_TYPE` |
| 设备分组 / 设备标签 | `equipment-group-list?type=EQUIPMENT_GROU_MANAGE` / 标签中心 `EQUIPMENT_TAG` |
| 设备巡检 / 巡检模板管理 | 巡检模板列表 |
| 动态「查看全部」 | 公共动态列表 `trends-list?targetType=VINCI_CC_DEVICE` |
| 动态条目 | 跳 `subpages/task/plan-detail`（任务计划详情，见重构调整） |

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 无骨架；`useDidShow` 每次回到页面都重新请求 |
| 无设备 / 无类型 | 设备数 0；类型卡只剩空状态，不显示「查看全部」 |
| 无动态 | 「暂无相关动态信息」 |

## 三 · 设备列表 · `equipment-list`

**白色导航栏「设备列表」；分组宫格 + 搜索 + 类型 / 标签筛选；大图卡片；底栏 新增设备 · 批量操作。**

![fig:ui-equip-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **筛选类型** | 「筛选类型」+ 唯一的标签「分组」；下面 3 列宫格列出设备分组，点选青底、再点取消 | `catalogs(EQUIPMENT_GROU_MANAGE)` → `catalogId` |
| **搜索** | 灰底搜索框「请输入名称」，回车搜索 | `name` |
| **类型 / 标签** | 「全部类型 ▾」原生 Picker；「不限标签 ▾」进标签选择，1 个显示名称，多个「xx 等 N 个标签」 | `type`、`tagId / tagIds` |
| **现有设备 N 个** | 17px 计数 | `total` |
| **卡片** | 封面大图（无图用默认 banner）、名称 + 橙色类型角标、时钟 + 创建时间、「管理员：」创建人、青色标签；右侧「巡检状态」正常（绿）/ 异常（红）+ 状态图；底部「...」与「填写巡检」 | `device` 每页 20 条 |
| **底栏** | Table 的 AtTabBar：新增设备 · 批量操作（12px 灰字） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 卡片 | 设备详情 `equipment-info?id=&shopId=` |
| 填写巡检 | `equipment-inspection?id=` |
| 「...」 | AtActionSheet 只有红色「删除」→ 确认弹窗 → `DELETE` → toast「操作成功」→ 刷新 |
| 新增设备 | 选择类型页 → `equipment-edit?shopId=&from=list&type=` |
| 批量操作 | 卡片左侧出现勾选圈；勾选后底栏上方「全选 已选择 n 条数据 取消选择」；底栏换成 编辑标签 · 回收 · 取消编辑 |
| 下拉 / 触底 | 刷新 / 续拉下一页 |

### 列表状态

![fig:ui-equip-03]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 类型 Picker | 选项为固定的 茶饮机 / 制冰机 / 咖啡机 + 企业自定义类型；没有「全部类型」，选过就退不回去 |
| 删除确认 | 「确认删除此设备？」「删除后相应设备码将会永久失效」，按钮 取消 /「确认删除」（`#ff7875`） |
| 无设备 | 「现有设备0个」+ 空状态「暂无数据」 |
| 从门店进入 | 只多带 `shopId` 过滤，界面与普通列表相同 |
| 加载 | `showLoading「加载中」`；没有失败处理 |

### 批量操作

![fig:ui-equip-13]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 编辑标签 | 「编辑标签提示」「确定要编辑n条设备标签吗?」→ 标签选择页 → 每条设备都用所选标签覆盖原标签，每条一个 toast「编辑标签成功」 |
| 回收 | 「回收提示」「确定要回收n条设备吗?」→ 逐条删除，每条 toast「回收成功」 |
| 未勾选 | toast「请勾选要批量操作的数据」 |

## 四 · 设备详情 · `equipment-info`

**自定义青色头；一屏看状态、最新一条巡检、标签与巡检项异常次数；设备信息与设备码用浮层。**

![fig:ui-equip-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | 青色 10vh；左返回；右「...」（落在胶囊按钮下面，基本点不到） | — |
| **头部** | 设备名（23px 白字）、「查看设备信息 ›」、右上白框「设备码」 | `GET /cc/v1/devices/{id}` |
| **当前设备状态** | 正常（绿底）/ 异常（红底）；没有记录也显示「正常」 | `scannerdevice(deviceId, pageSize=20)` 的第一条（未排序） |
| **最新动态** | 「巡检·正常 / 异常」、时间、执行人（读 `metadata.executorId`，为空）；有记录才有「查看全部 ›」；无记录「暂无巡检动态」 | 同上 |
| **设备标签** | 灰字标题 + 青色标签；无标签「暂无标签」 | `tags` |
| **巡检项目统计** | 模板里每一项：「近20次出现过 n 次异常」；无记录时「近20次未出现异常」 | 近 20 条 `additionalProp1[i].status===false` 计数 |
| **底部** | 灰底青字「填写巡检」 | — |
| **设备信息浮层** | 顶部标题读 `title`（设备只有 `name`，实际空白）；所属门店（无则「未绑定门店」）、巡检模板（「未绑定巡检模板」）、责任人、类型自定义字段（文本 / 50px 图片） | metadata 各 JSON |
| **设备码浮层** | 全屏：✕ +「设备码」；青色卡头「设备码」+ 设备名（读 `title`，空白）；小程序码；「扫码设备码·开始巡检」；「保存到相册」 | `xc qr-codes/unlimit` `query: id=` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 查看全部 | 检查记录 `equipment-inspection-record?id=&shopId=` |
| 最新动态条目 | 巡检记录 `equipment-inspection-info?id=` |
| 设备标签 | 标签选择 → `PUT /cc/v1/devices/{id}` → toast「操作成功」 |
| 保存到相册 | 保存小程序码 → toast「保存成功！」 |
| 「...」 | AtActionSheet 只有红色「删除」→ 确认 → toast「操作成功」→ 1 秒后返回 |
| 填写巡检 | `equipment-inspection?id=` |

### 详情状态

![fig:ui-equip-05]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 无巡检记录 | 状态仍是「正常」；「暂无巡检动态」；统计各项「近20次未出现异常」 |
| 无标签 | 「暂无标签」 |
| 删除 | 与列表同一组确认文案 |
| 设备不存在 | 页面留白（无提示） |

## 五 · 创建设备 · `equipment-edit`

![fig:ui-equip-06]

{cols: 18% 46% auto}

| 区域 | 放什么 | 说明 |
|---|---|---|
| **选择类型** | 公共 `select-type-list`（标题「选择类型」）：系统分类「生产设备」三类（带「系统」角标），其后按企业类型分类、「未分类」 | 点类型 → 带 `type` 进创建页 |
| **自定义头** | 青色 10vh，标题「创建」 | — |
| **Tab** | AtTabs：设备 · 设置 | — |
| **基本信息** | 设备名称*、设备类型*（进「选择列表」）、所属门店*（带 shopId 时不显示）、设备封面*（单图上传） | — |
| **责任人** | 标题行右侧显示所选人 + 箭头；说明「添加班组长、维修人员等，设备异常时将通知他们」 | 企业微信通讯录单选 → `executor` |
| **其他配置** | 只在企业自定义类型时出现：类型定义的文本 / 图片字段（必填图片带 *） | `control_list`；巡检模板随类型带出 |
| **设置 Tab** | 设备分组（「设置设备分组更好细分设备」）、设备标签（「设置设备标签精细化管理设备」，多个用「-」连接） | — |
| **底栏** | BottomBtnGroup：取消 · 保存 | — |

![fig:ui-equip-11]

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 设备类型 | 「选择列表」`group-select-list?type=type`：固定 7 类 + 自定义类型，当前项带勾，末行「不选择分组」 |
| 设备分组 | 同一页 `type=group`：分组列表 + 「不选择分组」 |
| 所属门店 | 门店选择页（eventChannel） |
| 保存 | 依次校验 toast「请输入设备名称」「请选择所属门店」「请上传设备图片」→ `POST /cc/v1/device` → toast「操作成功」→ 首页进入的 `redirectTo` 设备列表，列表进入的返回 |
| 失败 | toast「请求异常」 |

编辑设备（`id` 分支）入口已注释，本期只做新建。

## 六 · 填写巡检 · `equipment-inspection`

**白底整页；逐项 ✓ / ✗，再选上报状态；全部选完才能提交。**

![fig:ui-equip-07]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **顶部** | 设备名（读 `title`，实际空白，只留出 26px 空位） | 设备详情 |
| **检查项目** | 「1. 项目名」+ ✓ / ✗ 两个灰块，选中后青 / 红浅底 | 优先模板 `inspectionList`，否则设备自带 |
| **上报设备状态为** | 正常 / 异常 两个大块 | `normal` / `abnormity` |
| **备注** | 单行输入「请填写巡检备注」 | 只存在页面里，不提交 |
| **提交** | 青色整宽；未选完时 50% 透明、点了无反应 | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 提交 | `POST /cc/v1/scannerdevice` → toast「操作成功」（成功图标）→ 2 秒后返回 |
| 无巡检项 | 只需选上报状态 |

## 七 · 检查记录与巡检记录

![fig:ui-equip-08]

{cols: 26% auto}

| 页面 / 状态 | 说明 |
|---|---|
| 检查记录 `equipment-inspection-record` | 青色导航栏「设备检查记录」；按 月 → 日 分组（不显示年），日期旁「今天 / 周几」；条目「巡检·正常 / 异常」（异常红字）、时间、执行人（`creator.name`）；只取第一页，没有触底加载 |
| 巡检记录 `equipment-inspection-info` | 青色导航栏「巡检记录」；AtCard：执行人（读 `metadata.executorId`，为空）+「填写的巡检任务」、时间、设备名 ›、大号状态（判 `adnormity`，异常也显示「正常」）、「巡检项目」逐项 ✓ / ✗ |
| 无记录 | 整页留白 |

## 八 · 巡检模板

![fig:ui-equip-09]

{cols: 30% auto}

| 页面 / 操作 | 说明 |
|---|---|
| 列表 | 「巡检模板列表」；搜索（`titleLike`）+ 排序图标（创建时间）；行：图标 + 模板名；底部只有「新增模版」；20 条一页 |
| 选择模式 `choose=true` | 标题改「请选择巡检模板」；当前模板带勾；末行「不选择巡检模版」；选中回传并返回 |
| 编辑 | 「添加巡检模板」；模板名称；巡检项：红色 ⊖ 或左滑出「删除」、▼ ▲ 图标（无功能）、「新增巡检项」；默认一条空项；底部 取消 / 保存 |
| 保存 | 校验「请输入模板名称」「至少需要一个巡检项」→ `POST` / `PUT /contents` → toast「操作成功」→ 返回 |
| 空 | 空状态「暂无数据」 |

## 九 · 设备分组与选择设备

![fig:ui-equip-10]

{cols: 30% auto}

| 页面 | 行为 |
|---|---|
| `equipment-group-list` 一级 | 标题「设备分组」；行：图标 + 分组名 + 箭头；底部「添加分组」 |
| 组内（`pid`，标题为分组名） | 「关联内容」下设备卡：封面、名称 + 类型角标、巡检状态、管理员、创建时间；点卡进设备详情；底部 添加设备 · 更多管理；无设备显示空状态 |
| `equipment-select-list` | 自定义青色头「选择设备」；AtSearchBar；卡片右下「加设备」/「已添加」，点即写入分组；点「已添加」弹「移除后，该设备将不会展示」+「移除设备」 |

![fig:ui-equip-12]

{cols: 30% auto}

| 状态 | 行为 |
|---|---|
| 更多管理 | 编辑当前分组 · 移除设备 · 删除该分组；组内有设备时「移除设备」是灰字（仍可点） |
| 移除设备 | 卡片右侧多选框；底部 取消 / 移除 → 设备改回 `默认分组` → toast「移除成功」 |
| 添加 / 编辑分组 | AtModal：「添加分组」/「编辑分组」+ 输入框；空名 toast「请输入分组名称」；成功「创建成功」/「编辑成功」 |
| 删除该分组 | 「提示」「请确认是否要删除该分组」→ toast「操作成功」→ 返回 |

## 十 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 设备码 `unlimit` 传 `query: id=…`，扫码进入拿不到 id | 传 `scene=<id>`、`page=subpages/equipment/equipment-info`；详情页先取 `options.id`，否则解析 scene（id 超 32 字符需后端给短码） |
| 巡检记录详情判 `adnormity`，异常记录显示「正常」 | 按 `normal / abnormity`，`statusText()` 共用 |
| 巡检备注只存在页面里不提交 | 提交带 `metadata.remark`（需后端确认字段），记录详情显示备注 |
| 详情「最新动态」与记录详情的执行人读从未写入的 `metadata.executorId` | 读 `creator.name` |
| 设备信息浮层标题、设备码卡片、填写巡检顶部都读 `title`，设备只有 `name`，三处空白 | 统一读 `name` |
| 详情右上「...」放在胶囊按钮下面，基本点不到 | 「...」移到头部内容区（或改用页面底部更多） |
| 检查记录只取第一页 | 触底分页，取尽显示「没有更多了」；无记录显示空状态「还没有巡检记录」+「填写巡检」（原整页留白） |
| 当前状态取未排序列表的第一条；无记录也显示「正常」 | `sort=createdTime,desc&pageSize=1`（需后端确认参数）；无记录显示「暂无巡检」 |
| 首页「共有设备类型 10 种」写死 | 取类型列表长度 |
| 首页类型行带 `type` 进列表，列表把它当分组 `catalogId` 过滤 | 按 `type` 过滤并选中对应类型筛选 |
| 首页跳列表时 emit 的 `defaultCatalog` / `BaseData` 无人监听 | 删除，改用 URL 参数 |
| 首页动态条目点击跳任务计划详情 `subpages/task/plan-detail` | 设备动态跳设备详情 / 巡检记录 |
| 设备工具「设备巡检」实际进巡检模板 | 文案改「巡检模板」 |
| 首页无设备类型时只有「暂无数据」 | 空状态 +「去添加设备类型」 |
| 列表类型 Picker 没有「全部类型」，选过退不回去 | 选项首项「全部类型」 |
| 列表请求失败无处理（loading 不关、页面卡住）；详情查不到设备留白 | 失败显示原因 +「重新加载」；「设备不存在或已被删除」说明页 |
| 列表从门店进入只按 shopId 过滤，界面无提示 | 顶部「<门店>的设备」；无设备时空状态带「新增设备」（带 shopId） |
| 批量编辑标签：确认后按勾选条数各打开一次标签选择页；每条用所选标签覆盖原标签，每条一个 toast | 只开一次标签选择；追加（C8 口径）；汇总成功 / 失败条数 |
| 批量回收每条一个 toast | 汇总一条结果 |
| 巡检模板上移 / 下移是死图标 | 实现排序 |
| 「选择列表」选设备类型时末行也叫「不选择分组」 | 类型必填，不提供清空项；分组模式保留「不选择分组」 |
| 组内「更多管理」有设备时「移除设备」反而灰字 | 无设备时置灰不可点，有设备时正常 |
| 填写巡检未选完时「提交」只是半透明，点了无提示 | 按钮置灰并提示「还有 n 项未检查」/「请选择设备状态」；有 ✗ 而选「正常」时二次确认 |
| 创建设备保存失败统一 toast「请求异常」 | toast 后端 message；缺项标红 |
| 「新增模版」「不选择巡检模版」等「模版 / 模板」混用 | 统一「模板」 |
| 设备分组、选择设备、行选择页与门店号各一套 | 共用 `catalog-list` / `member-picker` / `pick-list` 组件（`kind=device…`） |
| 回传混用 `setBackInfo/getBackInfo` 与 eventChannel | 统一 eventChannel（公共选类型页同步改） |
| 配置标题错用「接龙」「内容库分组」「任务列表」；目录 `equipment-Inspection` 大写 | 标题改「设备」「设备分组」「选择设备」；路由统一小写 |

## 十一 · 与实际运行的差距

原型按源码还原，尚未与企业微信中实际运行逐屏核对；CDN 图标用色块代替，动态条目摘要按 Trends 取值规则推断为「未查询到相关信息」，以实测为准。设备码 scene 方案需真机扫码回归。

## 十二 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A30 | [[待确认: 设备首页是否需要「今日巡检数 / 异常设备数」等统计。建议默认：本期不加，只显示总数与类型数]] |
| D20 | [[待确认: 巡检备注的提交字段名。建议默认：`metadata.remark`]] |
| D21 | [[待确认: 设备 id 是否可能超过小程序码 scene 的 32 字符上限。建议默认：直接用 id；超长时由后端给短码]] |
| D22 | [[待确认: 设备列表与巡检记录接口是否支持 `type` 过滤与 `sort=createdTime,desc`。建议默认：按此调用]] |
| — | [[规划: 巡检支持拍照上传与异常自动通知责任人；本期不做]] |
