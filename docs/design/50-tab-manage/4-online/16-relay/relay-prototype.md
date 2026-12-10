---
title: 接龙 原型
subtitle: 原生 4 页 + 1 个旧路由壳 · 7 组高保真原型，照原生源码还原当前界面（首页、合并后的活动列表与带参进入、详情、接龙数据、通用分组、选择接龙、选择列表）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-manage/menu.js, miniprogram/subpages/activitys/index.js, miniprogram/subpages/activitys/index.wxml, miniprogram/subpages/activitys/activitys-list-two/index.js, miniprogram/subpages/activitys/activitys-list-two/index.wxml, miniprogram/subpages/activitys/activitys-list/index.js, miniprogram/subpages/activitys/activitys-detail/index.js, miniprogram/subpages/activitys/activitys-detail/index.wxml, miniprogram/subpages/activitys/activitys-info/index.js, miniprogram/subpages/activitys/activitys-info/index.wxml, miniprogram/services/relay.js, miniprogram/pages/subpackage/group/kinds.js, miniprogram/pages/subpackage/group/group-list/index.js, miniprogram/pages/subpackage/group/pick-list/index.js, miniprogram/pages/subpackage/group/single-select/index.js, miniprogram/components/info-shell/index.js, docs/design/_mockups/16-relay/index.html, src/subpages/activitys/*/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「线上客户网络 › 接龙」（管理员、区域经理）；门店详情「活动管理」进活动列表（带 `shopId`）。
> **② 主屏** —— `info-shell`：橙色自定义头 + 头卡「一站式管理接龙活动」（无创建条，接龙在 C 端创建）+ 企业全部接龙活动数 + 接龙数据（接龙总数 / 本月新增「—」/ 进行中，图表「暂无数据」）+ 14 项接龙活动类型 + 接龙活动工具 + 最新动态；页内底栏 接龙 · 管理。
> **③ 关键页** —— 合并后的活动列表 `activitys-list-two`（分组、筛选、参与人摘要、批量；旧 `activitys-list` 只做重定向）、接龙详情 `activitys-detail`（青色）、接龙数据 `activitys-info`、通用分组 `group/group-list?kind=activity`、选择接龙 `group/pick-list`、选择列表 `group/single-select`。
> **④ 画的是什么** —— 每一屏都照当前原生源码还原；未接接口的统计显示「—」。原 Taro 版的写死数字、重复类型、两套列表、拷贝来的数据页等差别，列在「九 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，小程序码为示意图形，不是运行截图。原型文件：`docs/design/_mockups/16-relay/index.html`。结构见 [接龙 架构](relay-architecture.md)。

## 一 · 入口与位置

{cols: 32% 40% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理 Tab › 线上客户网络 › 接龙 | 接龙首页 `subpages/activitys/index` | 菜单与页内都校验管理员、区域经理；无权限「暂无权限，请联系管理员」 |
| 首页「企业全部接龙活动数」标题 / 数字、「接龙总数」 | `activitys-list-two/index` | — |
| 首页「进行中」 | `activitys-list-two/index?status=PUBLISHED` | — |
| 首页接龙活动类型行 | `activitys-list-two/index?type=` | — |
| 门店详情「活动管理」 | `activitys-list-two/index?shopId=` | — |
| 旧路由 `activitys-list/index` | 带原参数 `redirectTo` 到 `activitys-list-two` | 外部老链接兼容 |

## 二 · 主屏：接龙首页

![fig:ui-relay-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 橙色（默认 `theme=sub`），带返回 | — |
| **头卡** | 「接龙」「一站式管理接龙活动」；无「创建一个接龙」；只在接龙 Tab | 静态 |
| **企业全部接龙活动数 ›** | N 个 +「涉及活动参与人员 —」；标题与数字都进活动列表 | `relay.count()`（`mc/v1` 活动列表 `total`，14 类逗号串） |
| **接龙数据** | 接龙总数 N / 本月新增「—」/ 进行中 N（可点）；日期范围 近7天 · 近30天；数据指标「新增营销 / 营销总数」；图表位「暂无数据」 | 进行中 = `count({status: PUBLISHED})`（B1） |
| **接龙活动类型** | 14 行：抽奖接龙、领券接龙、阅读接龙、填表接龙、秒杀接龙、交友接龙、购券接龙、转盘接龙、集五福、邀请有礼、群打卡、团购、吃货节、答题奖励 | `services/relay.js` `TYPES` |
| **接龙活动工具** | 活动标签 · 接龙分组 | — |
| **最新动态** | `trends-feed` +「查看全部」；点动态进接龙详情 | `footprints?targetType=VINCI_SC_ACTIVITY` |
| **管理 Tab** | 接龙类型管理 · 接龙分组管理 · 接龙标签管理，各带说明 | 静态 |
| **页内底栏** | 接龙 · 管理 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 日期范围 / 数据指标 | 选项可切换，图表位仍为「暂无数据」（B1） |
| 活动标签 / 接龙标签管理 | 标签中心 `/pages/subpackage/tag/tag-list/index?type=ACTIVITY_TAG` |
| 接龙分组 / 接龙分组管理 | 通用分组 `/pages/subpackage/group/group-list/index?kind=activity` |
| 接龙类型管理 | 公共类型页 `/compon/type-list/index?mode=manage&type=ACTIVITYS_TYPE_MANAGE`，系统 14 类只读 |
| 查看全部 | `/compon/trends-list/index?targetType=VINCI_SC_ACTIVITY` |
| 返回页面 / 下拉 | 返回时重拉数量；下拉重拉数量与动态 |

## 三 · 活动列表 · `activitys-list-two`

![fig:ui-relay-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 规则 |
|---|---|---|
| **导航** | 原生白色「活动列表（N）」，第 1 页拉到后写入总数 | 替代计数行 |
| **分组区** | `filter-grid`：筛选类型「分组」+ 分组格子，首格固定「默认分组」，其后为已建分组；再点已选格取消 = 全部 | 选中带 `catalogId` |
| **筛选** | `search-bar` filter 款（灰底条 + 白色输入框）「请输入名称」；「全部类型」下拉（14 项）；「不限标签」→ 选择接龙标签（多选显示「X 等N个标签」） | `nameLike` `type` `tagCode` |
| **进行中标签** | 从首页「进行中」进入时显示「仅看进行中 ×」，点 × 取消 | `status=PUBLISHED` |
| **卡片** | 封面（无则默认横幅）、名称（空为「未命名接龙」）+ 类型角标 + 已发布 / 未发布、标签、「浏览人数(N) 参与人数(N)」、「接龙时间：…」（无则「暂无开始时间」）；前 5 位参与人「n 昵称 参与活动」+「+n」；「接龙创建人：」+ 时间 | 浏览人数 `metadata.view_num` |
| **底栏** | `bottom-bar` 工具样式「批量操作」；批量模式：顶部「全选 / 已选择 n 条数据 / 取消选择」，底栏 编辑标签 · 回收 · 取消编辑 | 无新增按钮 |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | 接龙详情 `activitys-detail/index?id=`；返回后刷新 |
| 批量 › 编辑标签 | 未勾选 toast「请勾选要批量操作的数据」；「编辑标签提示」「确定要编辑N条接龙标签吗?」→ 只开一次标签页，选中标签追加到每项 `metadata.tagList`（按 id 去重）→「编辑标签成功」，部分失败弹窗汇总 |
| 批量 › 回收 | 「回收提示」「确定要回收N条接龙活动吗?」→ 全部完成后「回收成功」或汇总成败，再刷新 |
| 下拉 / 触底 | 回第 1 页 / 续拉，20 条一页，有加载锁 |
| 加载 / 空 / 失败 | 骨架；有筛选（搜索 / 分组 / 类型 / 标签 / 仅看进行中）时「没有符合条件的接龙」+「清除筛选」，无筛选「还没有接龙」（接龙在 C 端创建，无创建入口）；「加载失败」+「重新加载」 |

## 四 · 活动列表 · 带参进入与旧路由 `activitys-list`

![fig:ui-relay-05]

{cols: 30% auto}

| 项 | 当前表现 |
|---|---|
| 仅看进行中 | 首页「进行中」→ `?status=PUBLISHED`，列表上方「仅看进行中 ×」 |
| 按类型进入 | 首页类型行 → `?type=`，类型下拉定位到该类型并过滤 |
| 旧路由 | `activitys-list/index` 不再有界面，带原参数 `redirectTo` 到本列表 |
| 叫法 | 首页、列表角标、详情头卡统一用 `TYPES` 的名称（如「群打卡」「团购」） |
| 空 | 无筛选「还没有接龙」；带筛选「没有符合条件的接龙」+「清除筛选」 |

## 五 · 接龙详情 · `activitys-detail`

![fig:ui-relay-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 青色（`theme=brand`），带返回，无「···」 | — |
| **头卡** | 名称；说明「分组名（无则「默认分组」） 类型 接龙日期」；二维码 | `mc` `activities/{id}/info` |
| **接龙数据 ›** | 标题右侧「已发布 / 未发布」；浏览人数 `metadata.view_num` · 参与人数；点卡片进 `activitys-info?id=` | — |
| **活动标签 ›** | `metadata.tagList` 或「暂无活动标签」；点卡片进「选择活动标签」 | — |
| **最新动态** | `trends-feed` +「查看全部」 | `footprints?targetType=VINCI_SC_ACTIVITY&targetId=接龙id` |
| **设置 Tab** | 接龙分组「设置接龙分组更好细分管理」，右侧当前分组名；接龙标签，有标签显示标签，无则「设置接龙标签更好细分管理」 | 与活动标签同源 `metadata.tagList` |
| **页内底栏** | 接龙 · 设置 | — |
| **加载 / 异常** | 骨架；「接龙不存在或已被删除」；「加载失败，请稍后重试」 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 改分组 | `group/single-select?kind=activity&source=group` 单选回传 → 写 `catalogs` 与 `metadata.catalogs` → 用 `/info` 刷新，toast「修改分组成功」 |
| 改标签 | `/compon/tag-picker/index?categoryCode=ACTIVITY_TAG` → 写 `metadata.tagList` → 用 `/info` 刷新，toast「修改标签成功」 |
| 二维码 | 全屏浮层「接龙码」+ 名称、保存到相册 |
| 查看全部 | `/compon/trends-list/index?targetType=VINCI_SC_ACTIVITY&id=` |

## 六 · 接龙数据 · `activitys-info`

![fig:ui-relay-06]

{cols: 30% auto}

| 项 | 当前表现 |
|---|---|
| 导航 | 原生白色「接龙数据」 |
| 概览卡 | 「接龙」标识 + 名称；浏览人数 · 参与人数 |
| 数据页签 | `tabs` 客户数据 / 渠道数据 / 群数据；客户数据 10 格（拉新总数、留存客户、昨日拉新…）数值均「—」；渠道数据「暂无渠道数据」；群数据「暂无群数据」 |
| 参与人 | 「参与人 共 N 人」；序号、头像、昵称、参与时间；本地每页 20 条，触底续显；无则「暂无参与人」 |
| 异常 | 无权限 / 「接龙不存在或已被删除」/「加载失败，请稍后重试」 |

## 七 · 接龙分组、选择接龙与选择列表

![fig:ui-relay-04]

{cols: 32% auto}

| 页 / 操作 | 当前表现 |
|---|---|
| 一级 `group/group-list?kind=activity`（标题「接龙分组」） | 分组行；底部「添加分组」；添加 / 编辑用输入弹窗；与 [商品分组](../../3-offline/11-product/product-prototype.md) 同一通用页 |
| 二级 `group-list?kind=activity&pid=`（标题为分组名） | 「关联接龙」：封面、名称 + 类型角标、「浏览人数(N) 参与人数(N)」、接龙时间、「接龙创建人：」+ 时间；点卡进接龙详情；底部 添加接龙 · 更多管理（编辑当前分组 / 移除接龙 / 删除该分组） |
| 移除 / 删除 | 移除的接龙回到默认分组；删除分组前先把组内接龙移回默认分组 |
| 选择接龙 `group/pick-list?kind=activity&catalogId=` | 原生导航「选择接龙」；搜索栏；「加接龙」即点即写分组「添加成功」，已在组内显示「已添加」 |
| 点「已添加」 | 动作面板「移除后，该接龙将不会展示」+ 红色「移除接龙」→ 移回默认分组「移除成功」 |

![fig:ui-relay-07]

{cols: 30% auto}

| 项 | 当前表现 |
|---|---|
| 导航 | 原生白色「选择列表」（`group/single-select?kind=activity&source=group`） |
| 列表 | 首行固定「默认分组」，其后为已建分组；当前分组右侧打勾；点任一项回传并返回 |
| 无已建分组 | 只有「默认分组」，可把接龙移回默认分组 |

## 八 · 与实际运行的差距

本稿照原生源码还原，尚未与企业微信内实际运行逐屏核对；合并后列表统一走 `mc/v1/activities`（D3），联调时核对与原 `sc/v2` 列表返回是否等价。

## 九 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 两套同名列表两套服务（`mc/v1` 与 `sc/v2`），首页标题与数字区分别进两套 | 合为 `activitys-list-two` 一套服务（D3），首页入口统一；`activitys-list` 只做带参重定向 |
| 网格详情 / 铺位详情「接龙」进 `activitys-list`；客户朋友圈进接龙详情 | 新版源码中只有门店详情「活动管理」进列表，未见网格、铺位、客户朋友圈入口 |
| 类型格 15 项，「答题奖励」首尾重复；「群打卡 / 群接龙」「团购接龙 / 团购」叫法不一 | 14 项去重，全站一套类型名 |
| 「本月新增」显示门店数；「参与人员 100 万」、「接龙活动数 0」、折线全 0 写死 | 本月新增、参与人员显示「—」，图表「暂无数据」（B1）；第三格改为真实「进行中」，可点进列表只看进行中 |
| 自定义日期弹 AtFloatLayout 多选日历，只改标签文字 | 日期范围只留「近7天 / 近30天」，图表待接口 |
| 首页头为 InfoPage 默认橙色 | 保持橙色（`info-shell` 默认 `theme=sub`），详情为主色青（`theme=brand`） |
| 首页动态无点击跳转 | 点动态进接龙详情；「查看全部」进动态列表 |
| 卡片「浏览人数(100)」写死 | 取 `metadata.view_num` |
| 有分组时「默认分组」从宫格消失 | 始终保留「默认分组」，再点已选格回到全部 |
| 有搜索词时结果被包成二维数组 | 与无搜索同一分支 |
| 批量编辑标签按条数各开一次标签页、回显第一条，选完覆盖 | 只开一次，结果追加到每项（按 id 去重） |
| 批量回收不等返回 0.5 秒后刷新；`activitys-list-two` 无加载锁 | 全部完成再刷新并汇总成败；加载锁 |
| `activitys-list` 底栏「新增接龙」「批量操作」无动作 | 不显示新增（接龙在 C 端创建）；批量用合并后列表的能力；参与人摘要并入合并后的卡片 |
| 详情两处标签来源不一（`tagList` / `tags`）、刷新接口不一（`/info` / `get`） | 统一 `metadata.tagList` 与 `/info` |
| 详情头卡无分组时写「暂无营销类型」 | 写「默认分组」 |
| 详情动态按 `task_v2` 查 | 按 `VINCI_SC_ACTIVITY` + 接龙 id 查 |
| 「接龙数据」页是拷贝来的门店数据页，不带 id，恒为 0；导航与详情同名「接龙详情」 | 带 id；导航「接龙数据」；浏览 / 参与人数 + 参与人列表，原客户数据格显示「—」（A32） |
| 分组页为本模块 `template-group-list?type=ACTIVITYS_GROUP` | 通用 `group/group-list?kind=activity`、`group/pick-list`、`group/single-select` |
| 分组二级创建人按 `owner.login` 查 | 与列表一致按 `nickName` |
| 选择活动每加一个就全部回传、分组页逐个重写 | 「加接龙」即点即写该项分组，不整体回传 |
| 「已添加」动作面板选项写「移除活动」，列表有数据时灰色 | 「移除接龙」，红色，移回默认分组 |
| 分组列表无「默认分组」与「不选择」，无法清除 | 首行固定「默认分组」，可回到默认 |
| 选择页一个系统导航栏、一个自绘青色头 | 统一系统导航栏 |
| 页面内不判权 | 首页、列表、详情、数据页都校验管理员 / 区域经理 |

## 十 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| D3 | [[待确认: 接龙列表 `mc/v1/activities` 与 `sc/v2/sellers/{sellerId}/activities` 返回是否等价，合并后用哪一个。建议默认：用 `mc/v1`（带 `tagCode`、`catalogId` 筛选与 `/info`）]] |
| B1 | [[待确认: 接龙首页统计（本月新增、参与人员、折线）接哪个接口。建议默认：接口确定前隐藏]] |
| A5 | [[待确认: 接龙模板、大转盘、「使用范围和管理规则」是否本期做。建议默认：本期不做]] |
| A32 | [[待确认: 接龙数据页除浏览 / 参与人数与参与人列表外是否还要其它统计。建议默认：本期只做这两项]] |
