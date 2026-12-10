---
title: 客户 Tab 原型
subtitle: 客户 Tab · 两套客户画像 · 客户详情 · 跟进团队 · 添加跟进 · 跟进记录 / 活动列表 · 商户详情 · 9 组 34 屏高保真原型（照源码还原当前界面）
audience: internal
state: 草案
updated: 2026-12-09
sources: [taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/customer-list/components/user-list/index.tsx, taro-base/pages/customer/customer-list/components/seller-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/user-detail/components/manage-list/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/user-detail-new/manage-list/index.tsx, src/subpages/customer/customer-field/index.tsx, src/subpages/customer/follower-list/index.tsx, src/subpages/customer/customer-followup/index.tsx, src/subpages/customer/user-detail-event-list/index.tsx, src/subpages/customer/user-detail-activity-list/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, docs/design/_legacy/30-customer/cus-prototype.md, taro-base/pages/data/components/page-corp/index.tsx, taro-base/components/InfoPage/index.tsx, docs/design/_mockups/30-tab-customer/index.html]
---

> **一分钟读懂**
> **① 入口** —— 底栏「客户」；管理员（且本企业不是普通商户）顶部有服务商 / 普通商户 / 企微好友三段，默认服务商；其他职位只有企微好友。点好友进旧画像，点商户进商户详情。
> **② 主屏** —— 好友段：搜索 → 联系人总览（三格恒为 0）→ 近30日 / 近90日 / 自定义 → 联系人清单（排序、筛选、多选、僵尸粉）→ 好友行（头像、姓名、@微信 / @企业、添加渠道）。
> **③ 关键状态** —— 加载中、暂无数据、多选「敬请期待」、僵尸粉、区间日历、排序面板、标签筛选；画像的切换客服、客户动态浮层、客户码、服务群弹窗；商户详情四个页签。
> **④ 现状问题** —— 两套画像并存（Tab 进旧画像、管理 › 客户进新画像）；旧画像跳客户详情 / 跟进团队 / 添加跟进的链接全是未注册路由；新画像右上「…」被自己的头盖住，删除客户点不到；占位指标恒 0 或冒名。改法见「九 · 重构调整」。
> **⑤ 现状** —— 高保真原型照源码还原当前小程序界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/30-tab-customer/index.html`。结构见 [客户 Tab 架构](customer-architecture.md)。

## 一 · 入口与位置

**客户 Tab 是宿主页 `pages/page-tabBar` 里渲染的组件（`pages/customer/customer-list` → `taro-base/pages/customer/customer-list`），不是独立路由；宿主页是自定义导航，客户 Tab 自己画白色的顶部分段。**

{cols: 28% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 底栏「客户」 | 客户 Tab | 企业微信内，全员 |
| 客户 Tab › 好友行 | 旧画像 `subpages/customer/user-detail/index?id=`（re-export `taro-base/pages/customer/user-detail`） | — |
| 客户 Tab › 商户卡 | 商户详情 `subpages/customer/seller-detail/index?id=&role=FACILITATOR` | 仅管理员能看到商户段 |
| 管理 › 客户 › 客户列表 | 新画像 `subpages/customer/user-detail-new/index` | 见 [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) |
| 门店号详情、任务数据、客诉等 | 旧画像（`id` / `eid` / `uid`，可带 `quick=true`） | 其它节点 |
| 企业微信聊天侧边栏 | 旧画像 `?side=1` | 当前在群聊中时 `redirectTo` 群详情 |

## 二 · 主屏 · 客户 Tab

![fig:ui-customer-01]

{cols: 18% 46% auto}

| 区域 | 放什么（照源码） | 数据 |
|---|---|---|
| **顶部分段** | 白底阴影，AtTabs 左对齐：服务商 / 普通商户 / 企微好友，13px 粗体，选中 #333 + 青色短下划线；本企业 `type=DEFAULT` 或非管理员时只剩「企微好友」；右侧是微信胶囊 | `getSellerInfo`、职位 |
| **商户段 · 搜索** | 灰底 Filter，白色搜索框「请输入名称」（回车按 `nameLike` 查），右侧排序图标 | — |
| **商户卡** | 通栏白卡：logo、名称 + 圆角行业标签（服务商橙 `#eda150`、普通商户青）；灰字第二行名称 / 描述；服务商：伙伴数、客户数、添加时间；普通商户：昨日新增、7日新增、现有门店、客户总数、添加时间 | `sellers?wxMiniAppFbContactInstalled=true&append=wx_cp_statistics&facilitatorId=本企业` |
| **好友段 · 搜索** | 同一 Filter，没有排序图标（按 `realNameLike` 查） | — |
| **联系人总览** | 青色渐变标题；好友 / 流失好友 / 客户群三格，数值与「今日 +」**恒为 0**（`baseStatis` 从未赋值） | — |
| **时间段** | AtSegmentedControl 胶囊「近30日 / 近90日」（默认近30日）+ 描边胶囊「自定义 ⌄」，选定区间后变实心并显示「12.01-12.07」 | `createdTimeGte/Lte` |
| **联系人清单** | 「联系人清单(总数)」；操作行：排序、筛选、多选、僵尸粉（各带小图标） | `members?pageSize=20` |
| **好友行** | 头像（无头像时蓝灰底人形）、姓名、`@微信`（绿）/ `@企业名`（橙，`type=2`）、灰底添加渠道（`ADD_WAY` 枚举，无则「未知来源」）；行与行之间细线 | `wxCpCustomer`、`wxCpCustomerFollower.addWay` |
| **底栏** | 宿主页自绘：首页 / 互联（仅管理员）/ 客户 / 数据 / 管理，12px 文字，选中青色 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切换分段 | 切换服务商 / 普通商户 / 企微好友列表 |
| 点好友行 | 旧画像 `?id=`；多选态下切换勾选 |
| 点商户卡 | 商户详情，两段都传 `role=FACILITATOR` |
| 商户段排序图标 | 动作面板：服务商「按添加时间 / 客户数 / 伙伴数排序」，普通商户「按添加时间 / 门店数 / 客户总数 / 昨日新增 / 7日新增排序」 |
| 好友「排序」 | 动作面板：添加时间 / 修改时间，当前项带 ↑ / ↓，同项再点切升降 |
| 好友「筛选」 | TagSelector 浮层，保存后按 `tagIds` 重查 |
| 好友「多选」 | 进入多选态，见下节 |
| 「僵尸粉」 | 切换 `lost=1`（并强制只查自己名下），同时把排序改成修改时间 |
| 非管理员 | 列表请求带 `staffWxUserid=自己`，只看自己添加的好友 |
| 下拉 / 触底 | 刷新 / 下一页（20 条） |

## 三 · 关键状态

![fig:ui-customer-02]

{cols: 26% auto}

| 状态 | 表现（照源码） |
|---|---|
| 加载 | 每次请求 `showLoading`「加载中」，无骨架 |
| 空 | 清单区居中 taro-base Empty：插图 +「暂无数据」（不区分原因） |
| 多选 | 清单上方「已选择(n)」「取消选择」（青色），行尾圆形勾选；底部固定栏「删除」（描边）「转让」（实心）盖住底栏，点了都只 toast「敬请期待」 |
| 僵尸粉 | 文字与图标变青色；无数据同样「暂无数据」 |
| 自定义时间段 | AtFloatLayout：右上「确定」+ AtCalendar 区间选择；未选完 toast「请选择时间范围」，不足 1 天 toast「请至少选择1天」 |
| 分页 | `total <= 已加载数` 时停止，没有「没有更多了」提示 |
| 失败 | 无处理（loading 不关、无提示） |

![fig:ui-customer-08]

{cols: 26% auto}

| 弹层 | 表现 |
|---|---|
| 好友排序 | AtActionSheet：添加时间 / 修改时间 + 取消，14px 居中 |
| 标签筛选 | TagSelector：顶部搜索「请输入名称」；按标签分类（分类名灰字）列出 AtTag，选中实心青色；底部取消 / 保存 |
| 商户排序 | Filter 内置 AtActionSheet，文案带「按…排序」，当前项带箭头 |

## 四 · 客户画像（Tab 入口）· 旧画像 `subpages/customer/user-detail/index`

**页面 re-export `taro-base/pages/customer/user-detail`，自定义导航：青色自绘头「客户画像」+ 返回；底部 AtTabBar「客户 / 管理」（taro-ui 默认选中色 #6190E8，蓝色）。src 没有传入跳转地址，客户详情 / 跟进团队 / 添加跟进三处都指向未注册的 `/pages/subpackage/customer/*`。**

![fig:ui-customer-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头** | 青色底：头像（右下角微信 / 企微小图标）、名称 ›、「备注名：…」；右侧白色二维码图标 | `members/{id}`、SCRM `/customer/c/info` |
| **所属客服** | 「所属客服：姓名」+ 青色「切换客服」 | `/customer/c/get_follower_list` |
| **客户全部客服数 ›** | 大号人数 +「个」；下方「共 N 个群聊」 | 跟进客服、`/customer/c/get_group_chat_list` |
| **客户标签** | 当前客服打的标签（青底白字），当前客服是自己时标题带 › 可编辑；无标签「该客服未设置标签」 | `/customer/c/get_tag` |
| **客户动态** | 行为轨迹、扫码记录、成交信息、跟进记录、填表记录、参与活动、拥有卡券七行（同一个二维码小图标） | — |
| **管理页签** | 跟进计划、跟进记录、编辑信息、前往聊天、服务群聊五张白卡 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点名称 / 「客户全部客服数」 | 跳未注册路由，没有反应 |
| 切换客服 | 底部浮层（圆角）列出跟进客服，当前项打勾；无客服「无相关绑定客服人员」 |
| 客户标签 › | 标签选择页 `tag-select-list`（标题「客户标签」）→ `/customer/c/edit_tag` → toast 返回信息 |
| 客户动态任一行 | 全屏浮层：返回 + 标题，内容为对应记录组件（跟进记录 / 行为轨迹为 AtTimeline；无数据「暂无数据」） |
| 管理 › 跟进计划 / 跟进记录 / 编辑信息 | 跳未注册路由，没有反应（跟进计划传 `type=0`、跟进记录传 `type=1`，与名称相反） |
| 管理 › 前往聊天 | `openEnterpriseChat`；无 externalUserId toast「无客户externalUserId」 |
| 管理 › 服务群聊 | 见下节 |
| 下拉刷新 | 重拉客户信息 |

![fig:ui-customer-04]

{cols: 26% auto}

| 状态 / 弹层 | 表现 |
|---|---|
| 客户码 | 全屏圆角浮层：× +「客户码」；青色卡片「客户码 / 客户名」、二维码（`ercode.feibing.tech` 生成，路径 `pages/subpackage/customer/user-detail/index?id=`，未注册）、「扫客户码·分享客户」；转发到聊天 / 分享到微信（无动作）/ 保存到相册 |
| 服务群 · 已绑定 | 直接打开群聊；`errCode=-100` 弹「客户已退出群聊或群聊已不存在，是否需要移除群聊绑定？」，确定后 toast「已移除群聊」 |
| 服务群 · 未绑定 | showModal「该客户还没有服务群，是否需要创建？」 |
| 创建服务群 | AtFloatLayout：群聊名称*（预填「@企业名」，`quick=true` 时「客户回访@企业名」并选第 2 个模板）、预设类型*（有模板时，含「自定义」）；自定义时列出客服 +「增加指定客服」（虚线框）；取消 / 创建。校验 toast「客服人员不能少于两人」「请输入服务群昵称」 |
| 非好友 | showModal（无取消）「该客户还不是您的好友，不能执行当前操作」 |
| 加载 | `showLoading`「加载中」 |

## 五 · 客户画像（管理入口）· 新画像 `subpages/customer/user-detail-new/index`

**页面自绘青色头「客户画像」（z-index 100），内容包在 InfoPage 里；InfoPage 自己的橙色头和右上「…」被盖住，所以「…」→ 删除客户点不到。底部 AtTabBar「客户 / 设置」（图片图标，选中蓝色）。**

![fig:ui-customer-09]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头** | 头像、「名称（备注）」›、「加入时间：日期」、二维码图标 | `members/{id}` |
| **所属客服** | 同旧画像 | — |
| **客户全部客服数 ›** | 两格：「N 天 / 最近30天活跃」（实际是跟进客服人数）、「N 元 / 最近30天订单金额」 | `get_follower_list`、`tc/v1/orders` |
| **客户标签 ›** | `wxCpCustomerFollower.tags`；当前客服不是自己时点了 toast「非好友不可编辑」 | — |
| **群聊列表** | 前 3：「群名（人数）」「加群时间：」；「查看全部群聊 ›」；无「暂无群聊」 | `activities?type=GROUP_CHAT` |
| **活动列表 / 卡券列表** | 前 3：活动图 + 名称 +「参与时间：」/ 卡券名 +「创建时间：」「卡券状态：有效期内 / 已过期」；查看全部；无「暂无活动」「暂无卡券」 | `participants`、`coupons` |
| **跟进记录** | 标题右侧「+」；前 3：内容 + 时间；「查看全部跟进记录 ›」；无「暂无跟进记录」 | `/customer/event/c/listV2` |
| **设置页签** | 跟进计划、跟进记录、客户信息、前往聊天、服务群聊 | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 名称 › / 设置 › 客户信息 | 客户详情页 |
| 客户全部客服数 › | 跟进团队页 |
| 查看全部群聊 / 活动 / 卡券 / 跟进记录 | 群聊列表 `clientele?actorId=&type=GROUP_CHAT` / 活动列表 / 原生卡券列表 / 跟进记录列表 |
| 跟进记录「+」 | 添加跟进 `type=0` |
| 设置 › 跟进计划 | 添加跟进 `type=0`（应为计划） |
| 设置 › 跟进记录 | 跟进记录列表 |
| 设置 › 服务群聊 | 同旧画像的服务群弹窗与浮层 |
| 二维码 | 浮层标题「用户码」，卡片仍写「客户码」；图片地址是页面路径字符串，图位为空 |

## 六 · 客户详情与跟进团队

![fig:ui-customer-05]

### 客户详情 · `subpages/customer/customer-field/index?unionId=&externalUserId=`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 标题 | 「客户详情」（配置与 `setNavigationBarTitle` 一致），编辑态改为「编辑 字段名」 |
| 展示态 | 两组 AtList：头像、名称、性别（`gender==1` 男，否则女）、来源、渠道（无则「暂无渠道」）；企业自定义字段，无值右侧留空 |
| 填写态 | 竖向 AtTabs 隐藏页头，点字段切到第二页：顶部「取消 / 保存」行 + 单行输入；保存 `add_or_update` 后回展示并重拉 |
| 加载 / 刷新 | `showLoading`；下拉刷新 |

### 跟进团队 · `subpages/customer/follower-list/index?unionId=&externalUserId=`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 行 | 头像、姓名、已加好友（青）/ 已流失（红）、灰底添加渠道；第二行添加时间、会话存档「已开启会话存档 / 未开启会话存档」 |
| 空 | 缺 `unionId` 或无数据「暂无数据」 |
| 刷新 | 配置开了下拉刷新，但页面没有处理函数 |

## 七 · 添加跟进与记录列表

![fig:ui-customer-06]

### 添加跟进 · `subpages/customer/customer-followup/index?unionId=&externalUserId=&type=0|1`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 标题 | `type=0`「添加跟进记录」，否则「添加跟进计划」 |
| 字段 | 「本次跟进内容 / 下次跟进计划」文本框（≤1000 字）；日期行两种 type 都叫「跟进完成日期」；「附件 · 点击上传」与已选图片（缩略图、文件名、删除） |
| 校验 | toast「内容不能为空」「日期不能为空」 |
| 图片 | `chooseImage` 后整体替换已选列表（多次上传后选覆盖前选） |
| 底栏 | BottomBtnGroup：取消（浅灰底青字）/ 保存（`#4ed1d1` 底），保存带按钮 loading；成功后返回，失败 toast「提交失败」 |

### 跟进记录 · `subpages/customer/user-detail-event-list/index`，活动列表 · `user-detail-activity-list/index`

{cols: 26% auto}

| 页 | 说明 |
|---|---|
| 跟进记录 | 标题「跟进记录」；卡片：有图片时左侧首图，内容，「跟进完成日期：」后显示的是创建时间；一次请求 500 条；无数据「暂无数据」 |
| 活动列表 | 标题「活动列表」；卡片：活动图、活动名（名后一块空的橙色角标）、「创建时间：」；一次请求 999 条；无数据时页面空白 |

## 八 · 商户详情 · `subpages/customer/seller-detail/index?id=`

**re-export `taro-base/pages/customer/seller-detail`，InfoPage 四个底部页签：商家 / 门店 / 数据 / 设置，默认打开「数据」（`pageCurrent=2`）。青色头只有返回，无标题。**

![fig:ui-customer-07]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头**（商家 / 数据页签） | logo、「名称(状态)」（服务商优先描述）、名称 / 描述 + 行业、右侧二维码（指向 `subpages/task/task-detail/index`） | `sellers/{id}?append=wx_cp_statistics` |
| **数据页签** | 数据 Tab 的企业看板组件（基础 / 门店 / 排行 / 运营 / 任务），见 [数据 Tab](../40-tab-data/data-prototype.md) | — |
| **商家页签** | 商家数据 ›：客户数 / 门店数 / 员工数；商家门店数据 ›：门店总数 / 本月新增 / 活跃门店数 + 日期范围（近7天 / 近30天 / 自定义）+ 数据指标（新增门店 / 门店总数）+ 折线；商家私域数据 ›（恒「暂无数据」）；商家动态 ›：任务执行动态 / 任务提醒动态 +「暂无数据」 | `shops`、`staffs`、`vinci_seller_shop_count_stat` |
| **门店页签** | 门店列表组件：筛选类型（城市 / 战区 / 自定义）+ 宫格、搜索、门店类型 / 标签、「现有门店N家」、门店卡（门店号 / 一店一群） | — |
| **设置页签** | 「飞冰星图版本总开关 / 飞冰星图2.0新版本切换总开关」开关，写 `metadata.qyVersion` | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 非管理员进入 | `switchTab('/pages/index/index')`（不是 Tab 页）失败，停在空页 |
| 商家数据卡 | `navigateTo` 本页自己（叠一层，无 id 以外参数） |
| 切日期 / 指标 | 日期只改选中态，图表请求固定 `dateType: 7`；指标切换折线 |
| 下拉 | 重拉商户信息 |

## 九 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 客户 Tab 用 taro-base 旧列表、管理 › 客户列表用新列表，两套筛选、两套卡片 | 一个 `customer-list` 组件，`scope=tab`（时间段、僵尸粉、多选）/ `scope=manage`（类型网格、渠道、批量标签） |
| 好友行只有头像、姓名、@微信 / @企业、添加渠道 | 好友卡片补充标签、添加人（由我添加 / 某某添加）、添加日期与「聊天 / 写跟进」快捷操作（设计优化） |
| 联系人总览三格恒 0 | 隐藏（B1） |
| 空列表一律「暂无数据」；加载只有 `showLoading` | 首屏卡片骨架；空状态按条件给文案（如「近 30 日没有流失的好友」） |
| 多选底栏 `position:fixed` 盖住 Tab 底栏，删除 / 转让提示「敬请期待」 | 底栏放在 Tab 底栏之上；删除 / 转让本期提示「功能开发中」（A14） |
| 分页到底无提示，请求失败 loading 不关、无提示 | 显示「没有更多了」；失败 toast「加载失败，下拉重试」并保留已有数据 |
| 商户卡片两段都传 `role=FACILITATOR` | 按实际 `type` 传 |
| 两套画像：Tab 进旧画像（客户详情 / 跟进团队 / 添加跟进跳未注册的 `/pages/subpackage/customer/*`，点击无反应），管理链进新画像 | 合并为 `subpages/customer/user-detail`，以新画像为底，入参全部兼容，链接全部指向 `subpages/customer/` 对应页 |
| 画像底部「客户 / 管理（设置）」两页签，AtTabBar 选中色为 taro-ui 默认蓝 | 底栏写跟进 · 服务群 · 聊天，其余收进右上「更多」（写跟进计划、客户信息、前往聊天、服务群聊、删除客户）；配色统一品牌青 |
| 新画像右上「…」（删除客户）被页面自己的头盖住，点不到 | 「更多」菜单可点，删除二次确认后返回并通知列表刷新 |
| 「跟进计划」打开的是 `type=0`（旧画像「跟进记录」反而传 `type=1`） | 跟进计划传 `type=1`，跟进记录传 `type=0` |
| 改标签 `member.put` 把 `realName` 写成 "murphy" | 以原 member 为底只替换跟进人标签 |
| 30 天订单金额：全企业订单、时间窗约 43 分钟、用旧 state 计算首次恒 0 | 限定当前客户、窗口 30×24×3600×1000 ms、用本次返回值计算（客户过滤参数待后端，D6） |
| 「最近30天活跃 N 天」显示的是跟进客服人数 | 如实显示「跟进客服 N 人」；活跃天数接口确定前不显示（B1） |
| 旧画像客户码指向未注册路由；新画像「用户码」图片地址是页面路径，图位为空 | 统一「客户码」：`qr-codes/unlimit` 指向合并画像，`scene=id`，`onLoad` 解析 `options.scene` |
| 旧画像「客户动态」七个入口在浮层里展示记录；新画像只显示群聊 / 活动 / 卡券 / 跟进前 3 条 | 合并画像保留群聊 / 活动 / 卡券 / 跟进记录卡片，另设「客户动态」入口（行为轨迹 / 扫码 / 成交 / 填表，C9） |
| 画像下拉刷新（新画像）未开、无客户时渲染空白卡片 | 开启下拉刷新；查不到客户显示「客户不存在或已被删除」+ 返回 |
| 商户详情非管理员 `switchTab('/pages/index/index')` 失败停在空页；二维码指向任务详情；日期区间不影响图表；「私域数据 / 商家动态」恒为空；商家数据卡跳自己 | 无权限页；二维码指向本页；区间参与请求；恒空卡片隐藏；数据卡无跳转；「设置」页签（版本总开关）不做（A21） |
| 商户详情默认打开「数据」页签 | 默认打开「商家」页签 |
| 添加跟进：多次上传覆盖、计划的日期行也叫「跟进完成日期」 | 图片追加（最多 9 张）；计划改为「计划跟进日期」；成功经 eventChannel 通知画像 / 列表刷新 |
| 跟进记录 / 活动列表两页，全量请求（500 / 999 条），跟进记录把创建时间标成「跟进完成日期」，活动列表无空状态、名后空角标 | 合并 `record-list?kind=`，20 条一页，显示真实跟进日期，统一空状态 |
| 跟进团队配置了下拉但无处理函数 | 实现下拉刷新 |
| 客户详情（customer-field）用竖向 AtTabs 隐藏页头模拟两态 | 同页展示 / 编辑两态，无值显示「未填写」 |

## 十 · 与实际运行的差距

本版原型按源码（`taro-base` 与 `src/subpages/customer`）逐屏还原，尚未与开发者工具 / 真机截图核对（`_mockups/_real/` 暂无本节点截图）；`contactPlugin` 显示的员工姓名、ECharts 图表细节以真机为准。

## 十一 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A14 | [[待确认: 客户 Tab 多选「删除 / 转让」是否本次实现。建议默认：保留「功能开发中」提示]] |
| B1 | [[待确认: 联系人总览（好友 / 流失 / 客户群）与画像「最近 30 天活跃天数」接哪个统计接口。建议默认：接口确定前隐藏]] |
| C9 | [[待确认: 旧画像独有的行为轨迹 / 扫码 / 成交 / 填表记录是否保留。建议默认：保留为画像「客户动态」入口]] |
| C10 | [[待确认: 聊天侧边栏入口 `side` 是否仍在企微后台配置。建议默认：保留解析，后台 URL 改指合并画像]] |
| A21 | [[待确认: 商户详情「飞冰星图版本总开关」（写 `metadata.qyVersion`，全仓无读取方）是否保留。建议默认：不做，隐藏设置页签]] |
| D6 | [[待确认: SCRM 代理各 api 完整返回字段；30 天订单按客户过滤用 `buyerId` 还是 `thirdUnionId`。建议默认：后端给出前按 `thirdUnionId` 联调]] |
| — | [[规划: 服务群逻辑抽成 `service-chat` 组件，画像与侧边栏共用]] |
