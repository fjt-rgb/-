---
title: 客户 原型
subtitle: 客户枢纽 · 客户列表 · 群聊列表 · 客户群详情 · 分组 · 群发 · 模板 · 附属页 · 9 组高保真原型（照新版原生源码画当前界面：弹层、表单、空状态）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/customer/index/index.js, miniprogram/subpages/customer/customer-list/index.js, miniprogram/subpages/customer/components/customer-list/index.js, miniprogram/subpages/customer/components/customer-card/index.js, miniprogram/subpages/customer/components/group-card/index.wxml, miniprogram/subpages/customer/components/date-range/index.js, miniprogram/subpages/customer/clientele/index.js, miniprogram/subpages/customer/groupchat-detail/index.js, miniprogram/subpages/customer/clientele-group-list/index.js, miniprogram/subpages/customer/inspection-template-list/index.js, miniprogram/subpages/customer/customer-edit/index.js, miniprogram/subpages/customer/customer-limit/index.js, miniprogram/pages/subpackage/groupchat/groupchat-list/index.js, miniprogram/pages/subpackage/groupchat/groupchat-detail/index.js, miniprogram/pages/subpackage/groupchat/groupchat-template-list/index.js, miniprogram/pages/subpackage/groupchat/groupchat-template-edit/index.js, miniprogram/pages/subpackage/employee/employee-list/index.js, miniprogram/services/cnet.js, miniprogram/components/info-shell/index.js, docs/design/_mockups/13-customer/index.html, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, docs/design/_legacy/30-customer/cus-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 管理 › 线上客户网络 › 客户，进入客户枢纽 `subpages/customer/index/index`（客户 · 客户群 · 管理三页签）；门店、门店号、客户画像等节点直接调用门店群配置、员工选择、好友上限、客户群详情。
> **② 主屏** —— 橙色 `info-shell`，底部图片 Tab 客户 / 客户群 / 管理：客户总数与客户数据十格、客户类型、最新动态；客户群总数与本月新增、折线与常用工具、群动态；五个管理入口。无接口的格子显示「—」。
> **③ 关键状态** —— 首次骨架、单卡失败重试；「选择时间范围」底部弹层；客户类型为空；批量编辑标签确认；关联门店确认；`clientele?mode=pick` 多选一次回传；分组 `showModal` 输入与更多管理；群发校验与「功能开发中」；模板删除确认；空状态。
> **④ 画的是什么** —— 每一屏都照新版原生源码画当前实现；与旧 Taro 版的差别（写死的 26、「管理员：」显示客户本人、「移除任务」、选择页逐次回传等）列在「十一 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/13-customer/index.html`。结构见 [客户 架构](cnet-architecture.md)。

## 一 · 入口与位置

**本节点的主入口只有管理菜单一处；附属页没有自己的菜单入口，由其它节点按参数调用。枢纽及全企业数据页页内判职位（管理员 / 区域经理 / 店长），店员显示「暂无权限，请联系管理员」（A47）。**

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 › 线上客户网络 › 客户 | 客户枢纽 `subpages/customer/index/index` | 管理员 / 区域经理 / 店长 |
| 门店详情「客户管理」 | 客户列表 `customer-list?shopId=` | 其它节点 |
| 门店详情（群设置 / 群配置） | 门店群配置 `pages/subpackage/groupchat/groupchat-list?id=&name=&type=GROUP_CHAT_JOIN_WAY` | 其它节点 |
| 门店号详情（换负责人） | 企业员工列表 `employee-list?type=radio&searchValue=` | 其它节点 |
| 门店号首页「检查员工好友扩容」 | 好友上限 `customer-limit` | 其它节点 |
| 门店详情群卡、客户画像、枢纽动态 | 客户群详情 `subpages/customer/groupchat-detail?id=`（门店跨企业查看带 `fixSellerId`，只读） | 其它节点；旧路由 `groupchat/groupchat-detail` 重定向到这里 |
| 客户画像「查看全部群聊」 | 群聊列表 `clientele?actorId=` | 客户 Tab 节点 |
| 门店群设置、客户群分组、门店群配置 | 选择客户群 `clientele?mode=pick`（门店群设置带 `single=1&shopId=`） | 其它节点 |

## 二 · 主屏 · 客户枢纽 `subpages/customer/index/index`

**`info-shell` 默认橙色头（只有返回）；客户、客户群两页有头卡（图标、标题、说明），管理页没有；底部图片 Tab 客户 / 客户群 / 管理。`onShow` 只刷新当前页签，首次骨架、之后静默刷新。**

![fig:ui-cnet-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **客户 · 总数卡** | 「企业全部客户数 ›」；大号数字 + 个；「今日新增 N 位」 | `sellers/{id}?append=wx_cp_statistics` → `corpStatisticsVo.customerCount / todayIncreaseCustomerCount` |
| **客户 · 客户数据** | 十格：企微总客户数、流失总客户数、今日新增、今日新增（飞冰）「—」、昨日 / 7日 / 30日新增及各自（飞冰）；全部失败时「加载失败 · 重试」 | `common_seller_stat` + `vinci_rpt_custome_login_stat` |
| **客户 · 客户类型** | 前 5 个内容类型（图标取 `body.logo`，缺省默认图标）+「查看全部 ›」；为空「暂无客户类型」；失败可重试 | `contents?type=CUSTOMET_TYPE_PATTERN&status=PUBLISHED&pageSize=5` |
| **客户 · 客户基础** | 一格「客户标签」 | — |
| **客户 · 最新动态** | 「查看全部 ›」+ `trends-feed`；无数据「暂无相关动态信息」 | `footprints?targetType=sellerMember` |
| **客户群 · 总数卡** | 「企业全部客户群 ›」；数字 + 个；「共有群客户 — 位」 | `sc/v2 activities?type=GROUP_CHAT` 的 `total` |
| **客户群 · 客户群数据** | 三格：客户群总数 / 本月新增 / 活跃客户群数「—」；`chart-options` 日期范围 近7天 / 近30天 / 自定义，选择指标 社群新增 / 社群总数 / 社群留存 / 社群流失 / 社群留存总数 / 社群流失客户总数；`line-chart` 折线 | 本月新增按 `createdTimeGte=本月1日` 取 `total`；折线 `vinci_seller_group_data_stat` |
| **客户群 · 常用工具** | 客户群标签、客户群群发、客户群模板 | — |
| **客户群 · 最新动态** | 群动态，独立请求；「查看全部」去 `targetType=selllerGroupChat` | `footprints?targetType=selllerGroupChat` |
| **管理** | 五张卡：客户类型管理 / 客户标签管理 / 客户群分组管理 / 客户群标签管理 / 客户群模板管理，各带说明与右箭头 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 企业全部客户数 / 客户类型「查看全部」 | 客户列表 `customer-list` |
| 客户类型项 | `customer-list?memberType=` |
| 客户标签、客户群标签 | 标签中心 `pages/subpackage/tag/tag-list?type=CUSTOMER_TAG｜GROUPCHAT_TAG` |
| 点动态 | 目标类型含 group → 客户群详情，否则客户画像 `user-detail?id=` |
| 动态「查看全部」 | `compon/trends-list?targetType=sellerMember｜selllerGroupChat` |
| 企业全部客户群 | 群聊列表 `clientele` |
| 客户群群发 / 客户群模板 | 群发列表 `inspection-template-list` / 模板列表 `groupchat-template-list` |
| 客户类型管理 | 公共类型页 `compon/type-list?mode=manage&type=CUSTOMET_TYPE_PATTERN&headTitle=客户类型`，三个内置类型经 eventChannel 以「通用」分组传入 |
| 客户群分组管理 | `clientele-group-list` |

## 三 · 关键状态

![fig:ui-cnet-02]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 首次数字与格子为骨架；之后切页签 / 返回时静默刷新 |
| 自定义日期 | `date-range` 底部弹层「选择时间范围」：开始日期 / 结束日期两个原生日期选择 + 底部「确定」；未选完「请选择时间范围」，结束早于开始「请至少选择1天」；确定后标签显示所选区间 |
| 客户类型为空 | 卡内「暂无客户类型」，不显示查看全部 |
| 没有动态 | 「暂无相关动态信息」 |
| 失败 | 单卡显示「加载失败」+「重试」，其余卡不受影响 |

## 四 · 客户列表 · `subpages/customer/customer-list/index`

**系统导航「客户列表（N）」（第 1 页回来后写入总数），下拉刷新；页面只是壳，内容是 `customer-list` 组件（`scope=manage`）：筛选宫格卡 + 搜索卡 + 客户卡片 + 底部「批量操作」。**

![fig:ui-cnet-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **筛选宫格** | `filter-grid` 页签 客户类型 / 添加渠道；客户类型 = 内容类型 + 3 个内置（团餐客户、加盟商客户、星图达人）；添加渠道 12 项；再点取消 | 类型写 `memberType`，渠道写 `addWay` |
| **搜索卡** | `search-bar variant=filter`（灰底条、白色 8rpx 圆角框）「请输入名称」（输入防抖 300ms），排序图标（40rpx）放在其插槽里（按添加人 / 添加时间 / 姓名，同项再点切升降）；下拉「全部渠道」（13 项）｜「不限标签」 | `realNameLike`、`sort`、`addWay`、`tagIds` |
| **计数** | 写进导航标题「客户列表（N）」，卡外不再有「共 N 位客户」行 | `total` |
| **卡片** | `customer-card`：姓名 + @微信 / @企业名；右侧「由我添加」或「员工 添加」；标签；灰底「所在群列表：」「添加渠道：」；日期；「聊天」「跟进计划」 | `members?status=ON`，20 条一页；非管理员只看自己添加的 |
| **底栏** | `bottom-bar`「批量操作」；进入后卡片左侧勾选，上方「全选 已选择 N 条数据 取消选择」，底栏「编辑标签 / 取消编辑」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 编辑标签 | 未选「请勾选要批量操作的数据」；确认「编辑标签提示 / 确定要编辑N条客户标签吗?」→ 打开一次「客户标签」选择页 → 追加到全部选中客户 →「编辑成功」或「n条保存失败」 |
| 聊天 | 微信客户（`type=1`）提示「无法与外部联系人聊天」；缺企微标识「缺少客户企微标识，无法聊天」；否则打开会话 |
| 跟进计划 | `customer-followup?type=1` |
| 点卡片 | 客户画像 `user-detail?id=&externalUserId=&unionId=&userId=` |
| 空 / 失败 | 有筛选（搜索 / 标签 / 类型 / 渠道）时「没有符合条件的客户」+「清除筛选」；无客户「还没有客户」（客户由企微添加，无操作）；失败「加载失败」+「重新加载」 |

## 五 · 群聊列表与选择客户群 · `subpages/customer/clientele/index`

**同一页两种模式：列表（标题「群聊列表」）与 `mode=pick`（标题「选择客户群」）；系统导航，下拉刷新，20 条一页。**

![fig:ui-cnet-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **分组宫格** | `filter-grid` 页签只有「群分组」；全部分组 +「未分组」；带 `actorId` 时隐藏 | `catalogs?type=GROUP_CHAT`，只取一次 |
| **搜索卡** | `search-bar variant=filter`（灰底条、白色圆角框）「请输入名称」，排序图标放插槽（按创建时间排序 ↑↓）；「现有群聊N个」，pick 时右侧「已选 n」 | `nameLike`、`catalogId`、`actorId`、`shopId` |
| **群卡片** | `group-card`：群名（人数）；灰底群公告（无则「暂无群公告」）、「关联门店：」；群主、建群时间；列表模式右下「关联门店」（带 `actorId` 时隐藏）；pick 模式右上勾选图标 | `sc/v2 activities?type=GROUP_CHAT` |
| **pick 底栏** | 取消 / 确认(n)；`single` 时单选 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点群（列表模式） | 客户群详情 |
| 关联门店 | 「更改关联门店提示 / 确定要更改关联门店吗?」→ 统一选择页 `subpages/shop/picker?kind=shop&mode=single` → 门店 `wxGroupChats` 追加本群 →「操作成功」；未选「请选择需要添加的门店」 |
| 确认（pick） | 一次回传 `picked{list}`；预选里被取消的逐个回传 `removed{item}` |
| 空 | 有筛选（搜索 / 分组）时「没有符合条件的客户群」+「清除筛选」；无群「还没有客户群」（由企微建群，无创建入口）；失败「加载失败」+「重新加载」 |

## 六 · 客户群详情 · `subpages/customer/groupchat-detail/index?id=`

**`info-shell theme="brand"` 青色，底部 客户群 / 设置；头卡右上「···」与客户群码。**

![fig:ui-cnet-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头卡** | 群图标 + 群名（无名「未命名群聊」）+ 白色二维码（客户群码浮层） | `sc/v2 activities/{id}` |
| **成员卡** | 前 8 个成员（默认头像 + 名字）；「查看全部群成员 N人 ›」；无成员「暂无群成员」 | `actors[]`，人数取 `realNum` |
| **群公告** | `brief`，无则「暂无群公告」 | — |
| **最新动态** | `trends-feed` + 查看全部；无数据「暂无相关动态信息」 | `footprints?targetType=task_v2&targetId=` |
| **设置页签** | 一张成员卡「查看全部客户群成员 N人 ›」 | — |
| **全部群成员** | 底部弹层「群成员（N）」：群主、建群时间、全部成员 · 今日入群 · 今日退群、群标签；成员行：名字 + @企业微信 / @微信 + 流失、入群时间、退群时间 | 原 `customer-base` 页 |
| **异常** | 无 id / 不存在「客户群不存在或已解散」+ 返回；失败可重试 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 「···」 | 动作面板只有「关联门店」→ 选门店 →「操作成功」并重拉；跨企业只读时不显示 |
| 点 @微信 成员 | 按 `externalUserId` 查客户档案 → 客户画像；查不到「未找到该客户档案」 |
| 动态「查看全部」 | `compon/trends-list?targetType=task_v2&id=` |

## 七 · 客户群分组 · `subpages/customer/clientele-group-list/index`

![fig:ui-cnet-06]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 标题 | 一级「客户群分组」；二级（`?id=&name=`）用分组名 |
| 一级 | 分组行：图标、名称、右箭头；底部「添加分组」；没有分组时「还没有客户群分组」+「添加分组」 |
| 添加 / 编辑分组 | 可输入的 `wx.showModal`「添加分组」/「编辑分组」，占位「请输入分组名称」；空名「请输入分组名称」；「创建成功」/「编辑成功」 |
| 二级 | 「关联客户群（N）」+ `group-card` 群卡片，20 条一页；没有群「该分组还没有客户群」；底部「添加客户群 / 更多管理」 |
| 添加客户群 | 打开 `clientele?mode=pick`，组内已有群预勾；新勾选入组、取消勾选移回默认分组；无变化「请选择需要添加的客户群」 |
| 更多管理 | 编辑当前分组 / 移除客户群 / 删除该分组；组内无群时点移除「暂无可移除的客户群」 |
| 移除 | 卡片出现勾选，底部「取消 / 移除(n)」；未选「请选择需要移除的客户群」；移回默认分组后汇总成败 |
| 删除分组 | 无标题确认「请确认是否要删除该分组」→「删除成功」→ 返回 |

## 八 · 客户群群发 · `inspection-template-list` 与 `customer-edit`

![fig:ui-cnet-07]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 群发列表 | 系统导航「客户群群发」；白卡内灰底搜索 + 排序（创建时间）；行：名称、「创建人：」、日期，无箭头（`choose=true` 时有箭头并回传所选）；底部「新增群发」；空「还没有群发」 |
| 设置群发 | 自定义导航（品牌色，`nav-header theme=brand`）「设置群发」；群发基础信息：群发名称*、群发描述（无标签大文本框 `.ef-ta.lg`，占位「群发描述：说明本次群发的目的、对象等」，上限 200，无计数）、群发门店群*（客户群 Picker，最多 100 个，空时「暂无客户群」）；欢迎语设置：欢迎语内容*（默认「#用户昵称#，🔥欢迎光临本店🔥」）、⊕「新增欢迎语附件」；底部「发布」 |
| 校验 | 按表单顺序：「请输入群发名称」→「请选择转发门店群」→「请输入欢迎语内容」 |
| 发布 / 新增附件 | 均提示「功能开发中」（A13） |

## 九 · 客户群模板 · `groupchat-template-list` 与 `groupchat-template-edit`

![fig:ui-cnet-08]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 模板列表 | 系统导航「客户群模板」；行：模板名 + 红色「删除」+ 青色「编辑」；底部「新增模板」；空「还没有客户群模板」 |
| 删除 | 无标题弹窗「确认要删除「模板名」模板？」→「删除成功」并刷新 |
| 编辑模板 | 标题「编辑模板 / 新增模板」；卡 1：模板名称*「请输入模板名称」、指定客服（头像、姓名、×）、「＋增加指定客服」；卡 2：模板所属人与「＋指定模板所属人」；选人走企业微信通讯录；底部「保存模板」 |
| 校验 / 保存 | 「模板名称不能为空」「客服人员不能为空」；「编辑成功」/「新建成功」后返回 |

## 十 · 附属页

![fig:ui-cnet-09]

{cols: 30% auto}

| 页面 | 说明 |
|---|---|
| 门店群配置 `groupchat/groupchat-list?id=&name=` | 导航标题「团队内部群」；灰条「门店群配置」、「门店裂变群链接」Picker（选后即写门店）、灰条「门店关联社群」、群行（点进群详情）或「还没有关联社群」；底部「返回 / 关联社群」→ `clientele?mode=pick` → 写门店；无门店 id 时经 eventChannel 回传不写接口 |
| 企业员工列表 `employee/employee-list?type=&searchValue=` | 自定义导航（品牌色）「选择员工」；灰底搜索条「请输入查询」（`search-bar variant=filter`，有 `searchValue` 即预填）；「当前员工」（调用方传入，默认勾选）；「企业组织架构」，`checked` 时全选开关；勾选 + 姓名 + 职位；底部「取消 / 确定（n）」；radio 不是 1 人「请勾选一条数据哦」，checked 无人「请勾选员工」 |
| 好友上限 `customer-limit` | 系统导航「好友上限员工」；「上限好友」说明 + 员工（头像、姓名）与「关联门店：」；空「暂无达到好友上限的员工」 |

## 十一 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 枢纽是橙色自绘头 InfoPage，底部蓝色 AtTabBar 客户 / 客户群 / 管理 | 保留橙色头与底部三页签，改用 `info-shell`（图片 Tab） |
| 枢纽路由 `subpages/customer/index` | 原生路由 `subpages/customer/index/index` |
| 枢纽「活跃客户群数」写死 26；「今日新增（飞冰）」写死 `-`；「共有群客户」取今日 `seller_add_nums`（口径存疑） | 三处显示「—」（B1）；客户群「本月新增」改按本月创建时间取总数 |
| 客户群页「最新动态」显示的是客户动态；动态点击跳任务详情 `plan-detail` | 两页分别请求（`sellerMember` / `selllerGroupChat`）；点动态按目标类型跳客户画像 / 群详情 |
| 枢纽没有加载态、`onShow` 每次整页重拉、失败只打日志 | 首次骨架，之后只刷新当前页签；单卡失败显示「加载失败」与重试 |
| 自定义日期用 AtCalendar 区间浮层 | `date-range` 底部弹层，开始 / 结束两个原生日期选择，校验文案不变 |
| 枢纽向客户列表发 `defaultCatalog`，对方未监听；类型管理用 `setBackInfo` 内存全局对象传参 | 只用 query `memberType`；类型管理经 eventChannel 传内置类型 |
| 客户列表「客户分组」页签其实是添加渠道；选客户类型时同时把类型 id 写进 `addWay` | 页签改名「添加渠道」；类型写 `memberType`，渠道写 `addWay` |
| 无 `type` 参数时客户类型只有 3 个内置 | 始终加载内容类型 + 内置 |
| 卡片「管理员：」显示客户本人名字 | 去掉该行（添加人已在右上）；总数写进导航标题「客户列表（N）」 |
| 「跟进计划」带 `type=0` | 改传 `type=1` |
| 批量编辑标签对每个选中客户各开一次标签页 | 只开一次，结果追加到全部选中客户（C8），汇总失败条数 |
| 客户列表未开下拉刷新 | 开启；搜索防抖 300ms |
| 群聊列表每次翻页重复请求分组；`shops` 为空报错；选择页 `onShow` 重拉冲掉分页 | 分组只取一次；判空；只在 `onLoad` 与筛选变化时重拉 |
| 群聊列表与选择客户群两页；选择页青色自绘头、每点一次就回传、无空状态 | 合并 `clientele?mode=pick`（系统导航「选择客户群」），确认时一次回传 `picked{list}`、取消的预选回传 `removed`；两种模式都有空状态 |
| 关联门店走旧门店选择页 | 走统一选择页 `subpages/shop/picker?kind=shop&mode=single` |
| 客户群详情、群人数列表 `customer-base`、群画像三页；信息头不显示建群时间 / 群主；群画像点微信成员跳未注册路由 | 合为 `subpages/customer/groupchat-detail`，保留 客户群 / 设置 两页签；「查看全部」改底部弹层，显示群主、建群时间、今日入 / 退群、群标签、成员入退群时间与流失；`@微信` 成员进客户画像；旧路由 `groupchat/groupchat-detail` 重定向 |
| 跨企业查看群详情无只读区分 | 带 `fixSellerId` 时只读，不显示「···」、成员不可点 |
| 列表 / 详情走 `sc/v2 activities`，分组与选择页走 `mc/v1 activities` | 读取统一 `sc/v2`；分组写入（`setGroupCatalog`）仍走 `mc/v1`，待 D6 确认 |
| 分组页标题配置为「任务分组」；文案「请选择需要添加的任务」「移除任务」；有群时「移除任务」反而置灰；一级无分组时空白；分组弹窗为 AtModal | 标题「客户群分组」；文案改「客户群」；有群时可用、无群时提示；一级空状态 + 添加分组；弹窗改可输入的 `wx.showModal` |
| 分组添加客户群：选择页逐个回传，只能加不能减 | 预勾组内已有群，一次回传；取消勾选即移回默认分组 |
| 群发卡片有箭头但无详情；没有空状态；设置群发配置标题「创建商品」、自绘青色头；群发门店群为空选择器；发布与附件按钮无反应；校验顺序先门店群后名称 | 去箭头、加空状态；自定义导航（品牌色）「设置群发」；门店群改客户群 Picker；发布与附件提示「功能开发中」（A13）；按表单顺序校验并补欢迎语内容校验 |
| 门店群配置导航标题「团队内部群」；无门店 id 时关联社群 loading 不关 | 标题仍为「团队内部群」；无门店 id 时经 eventChannel 回传并关 loading |
| 员工列表 `searchValue` 需配 `search=true` 才生效 | 有 `searchValue` 即预填搜索；确定按钮显示已选人数 |

## 十二 · 与实际运行的差距

本稿照新版原生源码画，尚未与企业微信中实际运行逐屏核对；门店群配置的源码注释写「标题改『门店群配置』」，但页面配置仍为「团队内部群」，以配置为准。

## 十三 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A13 | [[待确认: 客户群群发是否接真实群发接口。新版保留列表与表单，发布提示「功能开发中」]] |
| B1 | [[待确认: 「活跃客户群数」「今日新增（飞冰）」「共有群客户」接哪个统计接口。新版接口确定前显示「—」]] |
| C8 | [[待确认: 批量编辑客户标签是覆盖还是追加。新版按追加实现]] |
| D6 | [[待确认: `sc/v2` 与 `mc/v1` 两套 activities 是否同源、`catalogs` 能否统一走 sc/v2。新版读取走 sc/v2，分组写入保留 mc/v1]] |
| — | [[待确认: 门店群配置标题是否改为「门店群配置」（源码注释与页面配置不一致）]] |
| — | [[规划: `clientele?mode=pick` 的回传合同（`picked` / `removed`）写进公共选择页规范]] |
