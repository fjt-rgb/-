---
title: 客户 原型
subtitle: 客户枢纽 · 客户列表 · 群聊列表 · 客户群详情 · 分组 · 群发 · 模板 · 附属页 · 9 组 35 屏高保真原型（照现网源码还原：弹层、表单、空状态）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/customer/index.tsx, src/subpages/customer/index.module.scss, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/Trends/index.tsx, taro-base/components/CustomGridChecked/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/inspection-template-list/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/subpages/customer/customer-limit/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, src/pages/subpackage/groupchat/groupchat-detail/index.tsx, src/pages/subpackage/groupchat/groupchat-template-list/index.tsx, src/pages/subpackage/groupchat/groupchat-template-edit/index.tsx, src/pages/subpackage/employee/employee-list/index.tsx, docs/design/_legacy/30-customer/cus-prototype.md, docs/design/_mockups/13-customer/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 › 线上客户网络 › 客户，进入客户枢纽（客户 · 客户群 · 管理三页签）；门店、铺位、门店号等节点直接调用门店群配置、员工选择、好友上限。
> **② 主屏** —— 橙色 InfoPage，底部 AtTabBar 客户 / 客户群 / 管理：客户总数与客户数据十格、客户类型、最新动态；客户群总数、趋势与常用工具；五个管理入口。
> **③ 关键状态** —— 自定义日期浮层、客户类型为空；批量编辑标签确认；关联门店确认；选择客户群与移除；分组弹窗与更多管理；群发校验提示；模板删除确认；空状态。
> **④ 与原版的差别** —— 原型主屏照现网画（含写死的 26、「-」、「移除任务」、「团队内部群」等）；重构改动只写在「十一 · 重构调整」。
> **⑤ 现状** —— 高保真原型，照源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/13-customer/index.html`。结构见 [客户 架构](cnet-architecture.md)。

## 一 · 入口与位置

**本节点的主入口只有管理菜单一处；附属页没有自己的菜单入口，由其它节点按参数调用。**

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 › 线上客户网络 › 客户 | 客户枢纽 `subpages/customer/index` | 管理员 / 区域经理 / 店长 |
| 门店详情、铺位详情 | 客户列表 `customer-list?shopId=` | 其它节点 |
| 门店详情 / 编辑、网格详情 | 门店群配置 `groupchat-list?id=&name=` | 其它节点 |
| 铺位、门店号详情、角色、账号 | 企业员工列表 `employee-list?type=&searchValue=` | 其它节点 |
| 门店号首页 | 好友上限列表 `customer-limit` | 其它节点 |
| 门店号详情、门店信息、客户画像、侧边栏 | 客户群详情 `groupchat-detail?id=` | 其它节点 |
| 客户画像「查看全部群聊」 | 群聊列表 `clientele?actorId=` | 客户 Tab 节点 |

## 二 · 主屏 · 客户枢纽 `subpages/customer/index`

**橙色 InfoPage（自绘头 10vh 只有返回箭头）；客户、客户群两页有橙色信息头（图标、标题、两行说明），管理页没有；底部 AtTabBar 客户 / 客户群 / 管理，选中项蓝色。**

![fig:ui-cnet-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **客户 · 总数卡** | 「企业全部客户数 ›」；大号数字 + 个；「今日新增 N 位」 | `sellers/{id}?append=wx_cp_statistics` → `corpStatisticsVo.customerCount / todayIncreaseCustomerCount` |
| **客户 · 客户数据** | 十个灰块：企微总客户数、流失总客户数、今日新增、今日新增（飞冰）（写死「-」）、昨日 / 7日 / 30日新增及各自（飞冰） | `common_seller_stat` + `vinci_rpt_custome_login_stat` |
| **客户 · 客户类型** | 前 5 个内容类型（图标取 `body.logo`，缺省默认图标）+ 青色描边「查看全部 ›」；为空时 Empty | `contents?type=CUSTOMET_TYPE_PATTERN&status=PUBLISHED&pageSize=5` |
| **客户 · 客户基础** | 两列宫格，只有「客户标签」 | — |
| **客户 · 最新动态** | 「查看全部 ›」+ Trends 时间线：年、青色月份、日期 / 星期（今天）、灰底动态卡 | `footprints?targetType=sellerMember` |
| **客户群 · 总数卡** | 「企业全部客户群 ›」；「共有群客户 N 位」 | `sc/v2 activities?type=GROUP_CHAT` 的 `total`；共有群客户取 `seller_add_nums` |
| **客户群 · 客户群数据** | 灰条三格：客户群总数 / 本月新增 / 活跃客户群数（写死 26）；日期范围 近7天 / 近30天 / 自定义；选择指标 社群新增 / 社群总数 / 社群留存 / 社群流失 / 社群留存总数 / 社群流失客户总数；折线 | `vinci_seller_group_data_stat` |
| **客户群 · 常用工具** | 客户群标签、客户群群发、客户群模板 | — |
| **客户群 · 最新动态** | 与客户页同一份客户动态（`taskEvent`）；「查看全部」去 `targetType=selllerGroupChat` | 同上 |
| **管理** | 五张卡：客户类型管理 / 客户标签管理 / 客户群分组管理 / 客户群标签管理 / 客户群模板管理，各带说明与右箭头 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 企业全部客户数 | 客户列表 |
| 客户类型项 / 查看全部 | 客户列表（带类型）/ 客户列表，另发 eventChannel `defaultCatalog` |
| 客户标签、客户群标签 | 标签中心 `tag-group-list?type=CUSTOMER_TAG｜GROUPCHAT_TAG` |
| 点动态 | 任务详情 `/subpages/task/plan-detail?id=`（Trends 组件写死） |
| 企业全部客户群 | 群聊列表 |
| 客户群群发 / 客户群模板 | 群发列表 / 模板列表 |
| 客户类型管理 | 公共类型列表 `template-list?type=CUSTOMET_TYPE_PATTERN`，三个内置类型经 `setBackInfo` 传入 |
| 客户群分组管理 | 客户群分组 `clientele-group-list?type=GROUP_CHAT` |

## 三 · 关键状态

![fig:ui-cnet-02]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 没有加载提示；`onShow` 每次整页重拉 |
| 自定义日期 | 底部浮层：右上「确定」+ AtCalendar 区间；少于 1 天「请至少选择1天」，未选「请选择时间范围」；确定后标签显示所选区间 |
| 客户类型为空 | 卡内 Empty「暂无数据」，不显示查看全部 |
| 没有动态 | 卡片只剩标题与「查看全部」 |
| 失败 | 只打日志，界面不提示 |

## 四 · 客户列表 · `subpages/customer/customer-list/index`

**标准导航「客户列表」；区域卡 + 搜索卡 + Table 卡片 + 底部 AtTabBar「批量操作」。**

![fig:ui-cnet-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **区域卡** | 筛选类型 客户类型 / 客户分组；三列宫格（格高 55px，选中青底白字，再点取消）。「客户分组」页签实际是 12 个添加渠道 | `contents` + 3 个内置（团餐客户、加盟商客户、星图达人）；无参数进入时只有内置 |
| **搜索卡** | Filter「请输入名称」+ 排序（按添加人 / 添加时间 / 姓名）；下拉「全部渠道」（13 项）｜「不限标签」 | `realNameLike`、`sort`、`addWay`、`tagIds` |
| **卡片** | 姓名（粗）+ @微信（绿）/ @企业名（橙）；右侧「由我添加」或「员工 添加」；客户标签、跟进人标签（青色小签）；灰底「所在群列表：」「添加渠道：」；「管理员：」+ 客户本人名字、添加日期；「聊天」「跟进计划」 | `members` |
| **底栏** | 「批量操作」；进入后换成「编辑标签 / 取消编辑」，勾选后上方「全选 已选择 N 条数据 取消选择」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 宫格选类型 | 同时写 `memberType` 与 `addWay` |
| 编辑标签 | 未选「请勾选要批量操作的数据」；确认「编辑标签提示 / 确定要编辑N条客户标签吗?」→ 每个选中客户各开一次标签选择页 |
| 聊天 | 企业微信客户提示「无法与外部联系人聊天」；微信客户打开会话 |
| 跟进计划 | 添加跟进 `customer-followup?type=0` |
| 点卡片 | 客户画像 `user-detail?id=&externalUserId=&unionId=&userId=` |
| 空 / 失败 | Empty；「获取数据失败」 |

## 五 · 群聊列表与选择客户群

**群聊列表 `clientele/index`：标准导航，下拉刷新；选择客户群 `clientele-select-list/index`：青色自绘头。**

![fig:ui-cnet-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **分组宫格** | 筛选类型只有「群分组」；全部分组 +「未分组」；带 `actorId` 时隐藏 | `catalogs?type=GROUP_CHAT`，每次翻页都重取 |
| **搜索卡** | Filter + 排序（创建时间）；「现有群聊N个」 | `nameLike` |
| **群卡片** | 群名（人数）；灰底群公告（无则「暂无群公告」）、「关联门店:」；群主、建群时间；「关联门店」按钮（带 `actorId` 时隐藏） | `sc/v2 activities?type=GROUP_CHAT` |
| **选择客户群** | 搜索栏；卡片：群名、群公告、关联门店、群主、建群时间（到秒）、「加客户群」/「已添加」；没有空状态 | `mc/v1 activities` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点群 | 客户群详情 |
| 关联门店 | 「更改关联门店提示 / 确定要更改关联门店吗?」→ 门店选择页 → 门店 `wxGroupChats` 追加本群 |
| 加客户群 | 每点一次 eventChannel 回传一次 |
| 已添加 | 动作面板「移除后，该客户群将不会展示」› 移除客户群 / 取消 |

## 六 · 客户群详情 · `subpages/customer/groupchat-detail/index?id=`

**青色 InfoPage，底部 客户群 / 设置；右上「...」。**

![fig:ui-cnet-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头** | 群名 + 白色二维码图标（客户群码浮层）；没有说明；`infoList` 的建群时间 / 群主没有渲染 | `sc/v2 activities/{id}` |
| **成员卡** | 前 8 个成员（统一默认头像 + 名字）；「查看全部群成员 N人 ›」 | `actors[]` |
| **群公告** | `brief`，无则「暂无群公告」 | — |
| **最新动态** | Trends + 查看全部 | `footprints?targetType=task_v2&targetId=` |
| **设置页签** | 只有一张成员卡「查看全部客户群成员 N人 ›」 | — |
| **群人数列表** | 标准导航「群人数列表」；全部成员头像 + 名字，不可点 | `customer-base?id=` |

「...」动作面板只有「关联门店」：选门店后「操作成功」并重拉。群标签、常用工具两张卡在源码里已注释。

## 七 · 客户群分组 · `subpages/customer/clientele-group-list/index`

![fig:ui-cnet-06]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 标题 | 配置写「任务分组」，加载后改为「客户群分组」；二级用分组名 |
| 一级 | 分组行：图标、名称、右箭头；底部「添加分组」；没有分组时页面空白 |
| 添加 / 编辑分组 | AtModal「添加分组」/「编辑分组」+「请输入分组名称」+ 取消 / 确定；空名「请输入分组名称」；「创建成功」/「编辑成功」 |
| 二级 | 「关联客户群」+ 群卡片（群公告、关联门店、群主、建群时间）；没有群时 Empty；底部「添加客户群 / 更多管理」 |
| 添加客户群 | 打开选择客户群页；未选提示「请选择需要添加的任务」 |
| 更多管理 | 编辑当前分组 / 移除任务（有群时显示灰色）/ 删除该分组（确认「请确认是否要删除该分组」）/ 取消 |
| 移除 | 卡片出现多选框，底部「取消 / 移除」；未选「请选择需要移除的任务」 |

## 八 · 客户群群发 · `inspection-template-list` 与 `customer-edit`

![fig:ui-cnet-07]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 群发列表 | 标准导航「客户群群发」；搜索 + 排序（创建时间）；行：名称、「创建人：」、日期、右箭头；底部通栏「新增群发」；没有空状态 |
| 设置群发 | 青色自绘头「设置群发」（配置标题是「创建商品」）；群发基础信息：群发名称*、群发描述、群发门店群*（选择器）；欢迎语设置：欢迎语内容*（默认「#用户昵称#，🔥欢迎光临本店🔥」）、欢迎语附件「新增欢迎语附件」；底部「发布」 |
| 校验 | 先「请选择转发门店群」，再「请输入群发名称」 |
| 发布 / 新增附件 | 发布只打日志，不请求、不返回；附件浮层没有内容 |

## 九 · 客户群模板 · `groupchat-template-list` 与 `groupchat-template-edit`

![fig:ui-cnet-08]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 模板列表 | 标准导航「客户群模板」；行：模板名 + 红色「删除」+ 青色「编辑」；底部通栏「新增模板」；空时 Empty |
| 删除 | 无标题弹窗「确认要删除「模板名」模板？」→「删除成功」并刷新 |
| 编辑模板 | 标准导航「编辑模板」；Card：模板名称（必填）、指定客服（头像、姓名、×）、虚线「增加指定客服」；Card：所属人与「指定模板所属人」；底部「保存模板」 |
| 校验 / 保存 | 「模板名称不能为空」「客服人员不能为空」；「编辑成功」/「新建成功」后返回 |

## 十 · 附属页

![fig:ui-cnet-09]

{cols: 30% auto}

| 页面 | 说明 |
|---|---|
| 门店群配置 `groupchat/groupchat-list?id=&name=` | 导航标题「团队内部群」；灰条「门店群配置」、「门店裂变群链接 请选择 ›」、灰条「门店关联社群」、群行（点进群详情）或 Empty；底部「返回 / 关联社群」 |
| 企业员工列表 `employee/employee-list?type=&searchValue=` | 搜索「请输入查询」；「当前员工」（调用方传入）；「企业组织架构」；`checked` 时全选开关；圆形勾选 + 姓名 + 职位；底部深色「取消」+ 青色「确定」；radio 不是 1 人「请勾选一条数据哦」，checked 无人「请勾选员工」 |
| 好友上限列表 `customer-limit` | 「上限好友」+ 员工（头像、姓名）与「关联门店:」；空时 Empty |

## 十一 · 重构调整

原型主屏照现网画；下列改动只在重构实现，不画进主屏。

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 枢纽是橙色自绘头 InfoPage，底部蓝色 AtTabBar 客户 / 客户群 / 管理 | 标准导航栏 + 顶部三页签，内容不变 |
| 枢纽「活跃客户群数」写死 26；「今日新增（飞冰）」写死 `-`；「共有群客户」取今日 `seller_add_nums`（口径存疑） | 接口确定前隐藏（B1） |
| 客户群页「最新动态」显示的是客户动态；动态点击跳任务详情 `plan-detail` | 两页分别请求；点动态按目标类型跳客户画像 / 群详情 |
| 枢纽没有加载态、`onShow` 每次整页重拉、失败只打日志 | 首次骨架，之后静默刷新数字；单卡失败显示「—」与重试 |
| 枢纽向客户列表发 `defaultCatalog`，对方未监听；类型管理用 `setBackInfo` 内存全局对象传参 | 只用 query `type`；类型管理经 eventChannel 传内置类型 |
| 客户列表「客户分组」页签其实是添加渠道；选客户类型时同时把类型 id 写进 `addWay` | 页签改名「添加渠道」；类型写 `memberType`，渠道写 `addWay` |
| 无 `type` 参数时客户类型只有 3 个内置 | 始终加载内容类型 + 内置 |
| 卡片「管理员：」显示客户本人名字 | 去掉该行（添加人已在右上） |
| 批量编辑标签对每个选中客户各开一次标签页 | 只开一次，结果追加到全部选中客户（C8） |
| 客户列表未开下拉刷新 | 开启 |
| 群聊列表每次翻页重复请求分组；`shops` 为空报错；选择页 `onShow` 重拉冲掉分页 | 分组只取一次；判空；只在 `onLoad` 与搜索时重拉 |
| 群聊列表与选择客户群两页；选择页每点一次就回传；选择页无空状态 | 合并 `clientele?mode=pick`，完成时一次回传 `picked{list}`；两种模式都有空状态 |
| 客户群详情、群人数列表、群画像三页；信息头不显示建群时间 / 群主；设置页签只是重复的成员卡；群画像点微信成员跳未注册路由 | 合并为 `groupchat-detail` 概况 / 成员两页签；信息头显示建群时间、群主、今日入 / 退群；`@微信` 成员进客户画像 |
| 列表 / 详情走 `sc/v2 activities`，分组与选择页走 `mc/v1 activities` | 统一 `sc/v2`（D6） |
| 分组页标题配置为「任务分组」；文案「请选择需要添加的任务」「移除任务」；有群时「移除任务」反而置灰；一级无分组时空白 | 标题「客户群分组」；文案改「客户群」；有群时可用；一级空状态 + 添加分组 |
| 群发卡片有箭头但无详情；没有空状态；设置群发配置标题「创建商品」；发布与附件按钮无反应；校验顺序先门店群后名称 | 去箭头、加空状态；标题改正；提示「功能开发中」（A13）；按表单顺序校验 |
| 门店群配置导航标题「团队内部群」；无门店 id 时关联社群 loading 不关 | 标题「门店群配置」；经 eventChannel 回传并关 loading |
| 员工列表 `searchValue` 需配 `search=true` 才生效 | 有 `searchValue` 即预填搜索 |

## 十二 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对（开发者工具服务端口开启后补截图对照）。

## 十三 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A13 | [[待确认: 客户群群发是否接真实群发接口。建议默认：本期保留列表与表单，发布提示「功能开发中」]] |
| B1 | [[待确认: 「活跃客户群数」「今日新增（飞冰）」「共有群客户」接哪个统计接口。建议默认：接口确定前隐藏]] |
| C8 | [[待确认: 批量编辑客户标签是覆盖还是追加。建议默认：追加]] |
| D6 | [[待确认: `sc/v2` 与 `mc/v1` 两套 activities 是否同源、`catalogs` 能否统一走 sc/v2。建议默认：统一 sc/v2，后端确认前分组写入保留 mc/v1]] |
| — | [[规划: `clientele?mode=pick` 的回传合同（`picked` / `removed`）写进公共选择页规范，门店节点的群设置页同步改]] |
