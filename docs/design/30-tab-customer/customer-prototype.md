---
title: 客户 Tab 原型
subtitle: 客户 Tab · 客户画像 · 客户详情 · 跟进团队 · 添加跟进 · 客户记录 · 商户详情 · 9 组 34 屏高保真原型（照新版原生源码还原）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-customer/index.js, miniprogram/components/tab-customer/seller-list/index.js, miniprogram/subpages/customer/components/customer-list/index.js, miniprogram/subpages/customer/components/customer-card/index.wxml, miniprogram/subpages/customer/components/date-range/index.wxml, miniprogram/subpages/customer/components/service-chat/index.js, miniprogram/subpages/customer/user-detail/index.js, miniprogram/subpages/customer/user-detail/index.wxml, miniprogram/subpages/customer/customer-field/index.js, miniprogram/subpages/customer/follower-list/index.js, miniprogram/subpages/customer/customer-followup/index.js, miniprogram/subpages/customer/record-list/index.js, miniprogram/subpages/customer/seller-detail/index.js, miniprogram/components/info-shell/index.wxml, miniprogram/services/customer.js, docs/design/_mockups/30-tab-customer/index.html, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/user-detail-event-list/index.tsx, src/subpages/customer/user-detail-activity-list/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, docs/design/_legacy/30-customer/cus-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 底栏「客户」（`tab-customer` 组件）；管理员（且本企业不是普通商户）顶部有服务商 / 普通商户 / 企微好友三段，默认服务商；其他职位只有企微好友。点好友进客户画像 `user-detail`，点商户进商户详情 `seller-detail`。
> **② 主屏** —— 好友段：搜索 → 近30日 / 近90日 / 自定义 → 联系人清单（排序、筛选、多选、僵尸粉）→ 好友卡（头像、姓名、@微信 / @企业、添加人、渠道、标签、聊天 / 写跟进）。
> **③ 关键状态** —— 骨架、按条件的空态、多选「功能开发中」、僵尸粉、自定义时间段浮层、排序菜单、标签选择页；画像的切换客服、客户码、服务群、「···」菜单、客户不存在；商户详情三个页签。
> **④ 与原版的差别** —— 图画的是当前原生实现：两套画像已合并为一页，占位指标隐藏或如实改名。原版 → 新版的差别见「九 · 重构调整」。
> **⑤ 现状** —— 高保真原型照 `miniprogram/` 源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/30-tab-customer/index.html`。结构见 [客户 Tab 架构](customer-architecture.md)。

## 一 · 入口与位置

**客户 Tab 是宿主页 `pages/page-tabBar/index` 里渲染的组件 `tab-customer`，不是独立路由；宿主页是自定义导航，客户 Tab 自己画白色的顶部分段。**

{cols: 28% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 底栏「客户」 | 客户 Tab | 企业微信内，全员 |
| 客户 Tab › 好友卡 | 客户画像 `subpages/customer/user-detail/index?id=&externalUserId=&unionId=&userId=` | — |
| 客户 Tab › 商户卡 | 商户详情 `subpages/customer/seller-detail/index?id=&role=FACILITATOR｜DEFAULT` | 仅管理员能看到商户段 |
| 管理 › 客户 › 客户列表 | 同一客户画像 `user-detail/index` | 见 [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) |
| 门店号详情、任务数据、客诉等 | 客户画像（`id` / `eid` / `uid` / `externalUserId` / `unionId`，可带 `quick=true`） | 其它节点 |
| 客户码 | 客户画像 `?scene=<id>` | 扫码 |
| 企业微信聊天侧边栏 | 客户画像 `?side=1` | 当前在群聊中时 `redirectTo` 群详情 `groupchat-detail` |

## 二 · 主屏 · 客户 Tab

![fig:ui-customer-01]

{cols: 18% 46% auto}

| 区域 | 放什么（照源码） | 数据 |
|---|---|---|
| **顶部分段** | 白底，高度与胶囊对齐，左对齐：服务商 / 普通商户 / 企微好友，选中黑字 + 青色短下划线；本企业 `type=DEFAULT` 或非管理员时只剩「企微好友」；状态栏黑字 | `getSellerInfo`、`getStaffPosition` |
| **商户段 · 搜索** | `seller-list`：灰底条，`search-bar`「请输入名称」（按 `nameLike` 查），右侧排序图标 | — |
| **商户卡** | 白卡：logo、名称 + 行业胶囊（服务商橙、普通商户青）；灰字第二行名称 / 描述；服务商：伙伴数、客户数、添加时间；普通商户：昨日新增、7日新增、现有门店、客户总数、添加时间 | `sellers?wxMiniAppFbContactInstalled=true&append=wx_cp_statistics&facilitatorId=本企业` |
| **好友段 · 搜索** | `customer-list scope=tab`：`search-bar`「请输入名称」，无排序图标（按 `realNameLike` 查） | — |
| **时间段** | 胶囊分段「近30日 / 近90日」（默认近30日）+ 描边胶囊「自定义 ⌄」，选定区间后变实心并显示「12.01-12.07」 | `createdTimeGte/Lte` |
| **联系人清单** | 「联系人清单(总数)」；操作行：排序、筛选（选了标签显示数量）、多选、僵尸粉（各带小图标） | `members?pageSize=20` |
| **好友卡** | `customer-card`：头像（无头像为默认人形）、姓名、`@微信` / `@企业名`；「由我添加」或某员工「添加」+ 添加渠道（无则「未知来源」）；标签；「添加于 日期」+「聊天 / 写跟进」 | `wxCpCustomer`、`wxCpCustomerFollower` |
| **底栏** | Tab 壳 `tab-bar`：首页 / 互联（仅管理员）/ 客户 / 数据 / 管理 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切换分段 | 切换服务商 / 普通商户 / 企微好友列表并回到顶部 |
| 点好友卡 | 客户画像；多选态下切换勾选 |
| 好友卡「聊天 / 写跟进」 | 打开企业微信会话 / 添加跟进 `customer-followup?type=0` |
| 点商户卡 | 商户详情，按商户实际 `type` 传 `role` |
| 商户段排序图标 | 原生操作菜单：服务商「按添加时间 / 客户数 / 伙伴数排序」，普通商户「按添加时间 / 门店数 / 客户总数 / 昨日新增 / 7日新增排序」；当前项带 ↑ / ↓，同项再点切升降 |
| 好友「排序」 | 原生操作菜单：添加时间 / 修改时间，当前项带 ↑ / ↓，同项再点切升降 |
| 好友「筛选」 | 标签选择页 `compon/tag-picker?mode=flat&categoryCode=CUSTOMER_TAG`，回传后按 `tagIds` 重查 |
| 好友「多选」 | 进入多选态，见下节 |
| 「僵尸粉」 | 切换 `lost=1`（并只查自己名下），同时把排序改成修改时间 |
| 非管理员 | 列表请求带 `staffWxUserid=自己`，只看自己添加的好友 |
| 下拉 / 触底 | 壳转调当前列表刷新 / 下一页（20 条） |

## 三 · 关键状态

![fig:ui-customer-02]

{cols: 26% auto}

| 状态 | 表现（照源码） |
|---|---|
| 加载 | 首屏骨架；分段就绪前四行骨架 |
| 空 | 按条件给文案：「近 30 日没有新增好友」「近 30 日没有流失的好友」「…没有带所选标签的好友」「没有找到「关键词」相关的客户」；商户段「还没有服务商 / 还没有普通商户」 |
| 多选 | 清单上方「全选 / 已选择(n) / 取消选择」，卡片右侧圆形勾选；底部「删除」（描边）「转让」（实心）浮在 Tab 底栏之上，点了都 toast「功能开发中」（A14） |
| 僵尸粉 | 文字与图标变青色；无数据「近 30 日没有流失的好友」 |
| 自定义时间段 | `date-range` 浮层：开始日期 / 结束日期两行原生日期选择（不晚于今天）+「确定」 |
| 分页 | 底部「加载中… / 上拉加载更多 / 没有更多了」 |
| 失败 | toast「加载失败，下拉重试」并保留已有数据；无数据时「加载失败 · 重试」 |

![fig:ui-customer-08]

{cols: 26% auto}

| 弹层 | 表现 |
|---|---|
| 好友排序 | `wx.showActionSheet`：添加时间 / 修改时间 |
| 标签筛选 | 标签选择页（标题「客户标签」）：已选区 + 按分类的标签块 +「完成 · n」 |
| 商户排序 | `wx.showActionSheet`，文案带「按…排序」，当前项带箭头 |

## 四 · 客户画像（Tab 入口）· 旧画像 `subpages/customer/user-detail/index`

**两套画像已合并为一页（以原新画像为底）：自定义导航，`info-shell theme=brand` 青色头「客户画像」+ 返回；底部图片页签「客户 / 设置」。**

![fig:ui-customer-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头** | 青色底：头像（右下角微信 / 企微小图标）、「名称（备注）」›、「加入时间：日期」；右侧二维码图标与「···」 | `members/{id}`（或按 `thirdUnionId` / `externalUserId` / `new_eid` 查） |
| **所属客服** | 「所属客服：」企微名（是自己时带「我」）+ 青色「切换客服」 | SCRM `/customer/c/get_follower_list` |
| **客户全部客服数 ›** | 两格：「N 人 / 跟进客服」、「N 元 / 最近30天订单金额」 | 跟进客服、`tc/v1/orders`（本客户 `thirdUnionId`，近 30 天） |
| **客户标签 ›** | 所选客服打的标签（青底）；无标签「该客服未设置标签」 | SCRM `/customer/c/get_tag` |
| **设置页签** | 跟进计划、跟进记录、客户信息、前往聊天、服务群聊五行（图标 + 标题 + 箭头） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点名称 › / 设置 › 客户信息 | 客户详情 `customer-field?unionId=&externalUserId=` |
| 客户全部客服数 › | 跟进团队 `follower-list?unionId=&externalUserId=` |
| 切换客服 | `popup`「切换客服」列出跟进客服（已流失标红、当前项打勾），选中后改显示该客服的标签；无客服 toast「无相关绑定客服人员」 |
| 客户标签 › | 当前客服是自己：标签选择页（标题「客户标签」）→ 只替换跟进人标签 `member.put` → toast「操作成功」；否则 toast「非好友不可编辑」 |
| 设置 › 跟进计划 | 添加跟进 `type=1`，回传 `saved` 后刷新跟进记录 |
| 设置 › 跟进记录 | 客户记录 `record-list?kind=follow` |
| 设置 › 前往聊天 | `openEnterpriseChat`；无 externalUserId toast「无客户externalUserId」 |
| 设置 › 服务群聊 | 见下表 |
| 下拉刷新 | 重拉客户信息 |

![fig:ui-customer-04]

{cols: 26% auto}

| 状态 / 弹层 | 表现 |
|---|---|
| 客户码 | 遮罩白卡：× +「客户码」+ 客户名、二维码（`qr-codes/unlimit`，页面 `subpages/customer/user-detail/index`，`scene=id`；生成中「生成中…」，失败「生成失败」）、「扫客户码 · 分享客户」；「转发到聊天」（`open-type=share`）/「保存到相册」 |
| 服务群 · 已绑定 | `service-chat` 直接打开群聊；群已不存在弹「客户已退出群聊或群聊已不存在，是否需要移除群聊绑定？」，确定后 toast「已移除群聊」 |
| 服务群 · 未绑定 | showModal「该客户还没有服务群，是否需要创建？」 |
| 创建服务群 | `popup`「创建服务群」：群聊名称*（`quick=true` 时进页即打开，「客户回访@企业名」并选第 2 个模板）、预设类型*（有模板时）；自定义时「指定客服（至少两人）」列表 +「+ 增加指定客服」；取消 / 创建。校验 toast「客服人员不能少于两人」「请输入服务群昵称」 |
| 非好友 | showModal（无取消）「该客户还不是您的好友，不能执行当前操作」 |
| 加载 | 青色头 + 骨架卡片 |

## 五 · 客户画像（管理入口）· 新画像 `subpages/customer/user-detail/index`

**管理 › 客户列表也进同一页；客户页签下滑是群聊 / 活动 / 卡券 / 跟进记录 / 客户动态，信息头「···」打开操作菜单。**

![fig:ui-customer-09]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **群聊列表** | 前 3：「群名（人数）」「加群时间：」；「查看全部群聊 ›」；无「暂无群聊」 | `activities?type=GROUP_CHAT&actorId=` |
| **活动列表 / 卡券列表** | 前 3：活动图 + 名称 +「参与时间：」/ 卡券名 +「创建时间：」「卡券状态：有效期内 / 已过期」；查看全部；无「暂无活动」「暂无卡券」 | `participants`、`coupons`（按 unionId） |
| **跟进记录** | 标题右侧「+」；前 3：类型 + 内容、「跟进日期 / 计划跟进日期：」；「查看全部跟进记录 ›」；无「暂无跟进记录」 | SCRM `/customer/event/c/listV2` |
| **客户动态** | 行为轨迹、扫码记录、成交信息、填表记录四行 | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 点群聊行 / 查看全部群聊 | 群详情 `groupchat-detail?id=` / 群聊列表 `clientele?actorId=` |
| 查看全部活动 / 卡券 / 跟进记录 | 客户记录 `record-list?kind=activity｜coupon｜follow` |
| 跟进记录「+」 | 添加跟进 `type=0` |
| 客户动态任一行 | 客户记录 `record-list?kind=track｜scan｜order｜form` |
| 「···」 | `wx.showActionSheet`：写跟进计划 / 客户信息 / 前往聊天 / 服务群聊 / 客户码 / 删除客户 |
| 删除客户 | showModal「确认删除此客户？」「删除后相应客户将会永久失效」、红色「确认删除」→ toast「删除成功」，回传 `saved{deleted}` 并返回 |
| 查不到客户 | 空态「客户不存在或已被删除」+「返回」（无上一页时回客户 Tab） |
| 加载失败 | 「加载失败 · 重试」 |
| 右上角转发 | 标题「客户：名称」，路径本页 `?id=` |

## 六 · 客户详情与跟进团队

![fig:ui-customer-05]

### 客户详情 · `subpages/customer/customer-field/index?unionId=&externalUserId=`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 标题 | 「客户详情」，编辑态改为「编辑 字段名」 |
| 展示态 | 两组白卡：头像、名称、性别（`gender==1` 男，否则女）、来源（无则「未知来源」）、渠道（无则「暂无渠道」）；「企业自定义字段」，无值「未填写」，带箭头 |
| 编辑态 | 字段名 + 单行输入（≤100 字）；底部 `bottom-bar`「取消 / 保存」；保存 `add_or_update` → toast「保存成功」，回展示态并重拉 |
| 加载 / 刷新 | 骨架行；下拉刷新；失败「加载失败 · 重试」 |

### 跟进团队 · `subpages/customer/follower-list/index?unionId=&externalUserId=`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 行 | 头像、姓名（无名称时企微 open-data）、已加好友（青）/ 已流失（红）、灰底添加渠道；第二行添加时间、「已开启会话存档 / 未开启会话存档」 |
| 空 | 缺 `unionId` 与 `externalUserId` 或无数据「暂无数据」 |
| 刷新 | 骨架加载；下拉刷新；失败「加载失败 · 重试」 |

## 七 · 添加跟进与记录列表

![fig:ui-customer-06]

### 添加跟进 · `subpages/customer/customer-followup/index?unionId=&externalUserId=&type=0|1`

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 标题 | `type=0`「添加跟进记录」，`type=1`「添加跟进计划」 |
| 字段 | 「本次跟进内容 / 下次跟进计划」*文本框（≤1000 字，右下计数）；日期行 `type=0`「跟进完成日期」（默认今天，不晚于今天）/ `type=1`「计划跟进日期」（不早于今天）；「附件」`image-upload` 最多 9 张 |
| 校验 | toast「缺少客户信息」「内容不能为空」「日期不能为空」 |
| 底栏 | `bottom-bar`「取消 / 保存」，保存带 loading；成功 toast「保存成功」、回传 `saved` 后返回；失败 toast「提交失败」 |

### 跟进记录 · 活动列表 · `subpages/customer/record-list/index?kind=`

{cols: 26% auto}

| 页 | 说明 |
|---|---|
| 一页多用 | `kind`：follow 跟进记录 · activity 活动列表 · coupon 卡券列表 · track 行为轨迹 · scan 扫码记录 · form 填表记录 · order 成交信息；标题随 kind |
| 跟进记录 | 卡片：类型、内容、图片、跟进人、真实跟进日期 |
| 活动列表 | 卡片：活动图、活动名、参与时间 |
| 分页与空态 | 20 条一页；空态按 kind：「暂无跟进记录」「暂未参与活动」「暂无卡券」等 |

## 八 · 商户详情 · `subpages/customer/seller-detail/index?id=`

**`info-shell theme=brand` 青色头「商户详情」+ 返回；底部图片页签：商家 / 门店 / 数据，默认打开「商家」；「设置」页签不做（A21）。仅管理员可进。**

![fig:ui-customer-07]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **信息头**（商家 / 数据页签） | logo、「名称(状态)」（服务商优先简称）、全称 / 简称 + 行业、右侧商户码（指向本页） | `sellers/{id}?append=wx_cp_statistics` |
| **商家页签** | 「商家数据」：客户数 / 门店数 / 员工数；「商家门店数据」：门店总数 / 本月新增 / 活跃门店数（已发布门店数）+ 日期范围（近7天 / 近30天 / 自定义）+ 数据指标（新增门店 / 门店总数）+ 折线；「商家私域数据」空态「暂无数据」；「商家动态」空态「暂无相关动态信息」 | `corpStatisticsVo`、`shops`、`staffs` 计数、`vinci_seller_shop_count_stat` |
| **门店页签** | 门店分包 `shop-list` 只读嵌入，限定该商户 | — |
| **数据页签** | 数据 Tab 的企业看板组件 `data-corp`，见 [数据 Tab](../40-tab-data/data-prototype.md) | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 非管理员进入 | 空态「仅管理员可查看商户详情」+「返回」 |
| 商家数据卡 | 无跳转 |
| 切日期 / 指标 | 日期区间参与请求重画折线（自定义走 `date-range` 浮层）；指标只换折线；无数据为「暂无数据」 |
| 下拉 / 触底 | 商家页签重拉商户信息；门店 / 数据页签转调组件刷新与分页 |
| 加载 / 失败 | 骨架卡片；「加载失败 · 重试」 |

## 九 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 客户 Tab 用 taro-base 旧列表、管理 › 客户列表用新列表，两套筛选、两套卡片 | 一个 `customer-list` 组件，`scope=tab`（时间段、僵尸粉、多选）/ `scope=manage`（类型网格、渠道、批量标签） |
| 好友行只有头像、姓名、@微信 / @企业、添加渠道 | 好友卡片补充标签、添加人（由我添加 / 某某添加）、添加日期与「聊天 / 写跟进」快捷操作（设计优化） |
| 联系人总览三格（好友 / 流失好友 / 客户群）与「今日 +」恒 0（`baseStatis` 从未赋值） | 隐藏（B1） |
| 空列表一律 taro-base Empty「暂无数据」；每次请求 `showLoading`「加载中」 | 首屏卡片骨架；空状态按条件给文案（如「近 30 日没有流失的好友」「还没有服务商」） |
| 多选底栏 `position:fixed` 盖住 Tab 底栏，删除 / 转让提示「敬请期待」 | 底栏放在 Tab 底栏之上；删除 / 转让本期提示「功能开发中」（A14） |
| 分页到底无提示，请求失败 loading 不关、无提示 | 显示「没有更多了」；失败 toast「加载失败，下拉重试」并保留已有数据 |
| 商户卡片两段都传 `role=FACILITATOR` | 按实际 `type` 传 |
| 两套画像：Tab 进旧画像（客户详情 / 跟进团队 / 添加跟进跳未注册的 `/pages/subpackage/customer/*`，点击无反应），管理链进新画像 | 合并为 `subpages/customer/user-detail`，以新画像为底，入参全部兼容，链接全部指向 `subpages/customer/` 对应页 |
| 画像底部「客户 / 管理（设置）」两页签，AtTabBar 选中色为 taro-ui 默认蓝 | 保留「客户 / 设置」图片页签（`info-shell`，品牌青）；信息头加「···」操作菜单（写跟进计划、客户信息、前往聊天、服务群聊、客户码、删除客户） |
| 新画像右上「…」（删除客户）被页面自己的头盖住，点不到 | 「···」菜单可点，删除二次确认后回传 `saved{deleted}` 并返回 |
| 「跟进计划」打开的是 `type=0`（旧画像「跟进记录」反而传 `type=1`） | 跟进计划传 `type=1`，跟进记录传 `type=0` |
| 改标签 `member.put` 把 `realName` 写成 "murphy" | 以原 member 为底只替换跟进人标签 |
| 30 天订单金额：全企业订单、时间窗约 43 分钟、用旧 state 计算首次恒 0 | 限定当前客户、窗口 30×24×3600×1000 ms、用本次返回值计算（客户过滤参数待后端，D6） |
| 「最近30天活跃 N 天」显示的是跟进客服人数 | 如实显示「跟进客服 N 人」；活跃天数接口确定前不显示（B1） |
| 旧画像客户码指向未注册路由；新画像「用户码」图片地址是页面路径，图位为空 | 统一「客户码」：`qr-codes/unlimit` 指向合并画像，`scene=id`，`onLoad` 解析 `options.scene` |
| 旧画像「客户动态」七个入口在全屏浮层里展示记录（AtTimeline）；新画像只显示群聊 / 活动 / 卡券 / 跟进前 3 条 | 合并画像保留群聊 / 活动 / 卡券 / 跟进记录卡片，另设「客户动态」四行（行为轨迹 / 扫码 / 成交 / 填表，C9），进 `record-list` 页而非浮层 |
| 画像下拉刷新（新画像）未开、无客户时渲染空白卡片 | 开启下拉刷新；查不到客户显示「客户不存在或已被删除」+ 返回 |
| 商户详情非管理员 `switchTab('/pages/index/index')` 失败停在空页；二维码指向任务详情；日期区间不影响图表（固定 `dateType: 7`）；「私域数据 / 商家动态」恒为空；商家数据卡跳自己 | 「仅管理员可查看商户详情 · 返回」；商户码指向本页；区间参与请求；两块保留为空态「暂无数据 / 暂无相关动态信息」；数据卡无跳转；「设置」页签（版本总开关）不做（A21） |
| 商户详情默认打开「数据」页签 | 默认打开「商家」页签 |
| 添加跟进：多次上传覆盖、计划的日期行也叫「跟进完成日期」 | 图片追加（最多 9 张）；计划改为「计划跟进日期」；成功经 eventChannel 通知画像 / 列表刷新 |
| 跟进记录 / 活动列表两页，全量请求（500 / 999 条），跟进记录把创建时间标成「跟进完成日期」，活动列表无空状态、名后空角标 | 合并 `record-list?kind=`，20 条一页，显示真实跟进日期，统一空状态 |
| 跟进团队配置了下拉但无处理函数 | 实现下拉刷新 |
| 客户详情（customer-field）用竖向 AtTabs 隐藏页头模拟两态，编辑态顶部「取消 / 保存」行；无值右侧留空 | 同页展示 / 编辑两态，编辑态底部 `bottom-bar`「取消 / 保存」；无值显示「未填写」 |
| 客户 Tab 为 taro-base 组件，顶部 AtTabs 分段、灰底 Filter 搜索 | 原生组件 `tab-customer` + `seller-list` / `customer-list`，自绘分段、`search-bar` |
| 好友排序 AtActionSheet；商户排序 Filter 内置 AtActionSheet | 统一 `wx.showActionSheet`，当前项带 ↑ / ↓，同项再点切升降 |
| 标签筛选为 TagSelector 浮层（顶部搜索 + AtTag，底部取消 / 保存） | 进公共标签选择页 `compon/tag-picker?mode=flat`，回传后重查 |
| 自定义时间段为 AtFloatLayout + AtCalendar 区间选择，未选完 toast「请选择时间范围」、不足 1 天 toast「请至少选择1天」 | `date-range` 浮层两行原生日期选择（开始 / 结束，不晚于今天）+「确定」 |
| 旧画像青色自绘头，信息头只有「备注名：…」，「客户全部客服数」显示人数 +「共 N 个群聊」 | 合并画像 `info-shell` 头：「名称（备注）」+「加入时间」；客服数卡为「跟进客服 N 人 / 最近30天订单金额」，群聊改为下方群聊列表 |
| 旧画像切换客服为圆角底部浮层，无客服「无相关绑定客服人员」 | `popup`「切换客服」，已流失标红、当前项打勾；无客服 toast 同文案 |
| 旧画像客户码为全屏圆角浮层，二维码由 `ercode.feibing.tech` 生成；「分享到微信」无动作 | 遮罩白卡，`qr-codes/unlimit` 生成；「转发到聊天」走页面分享，「保存到相册」 |
| 服务群逻辑在两套画像各写一份；创建浮层为 AtFloatLayout | 抽成 `service-chat` 组件；浮层 `popup`「创建服务群」 |
| 改标签成功 toast 接口返回信息 | toast「操作成功」并重拉 |
| 跟进团队无加载态、失败无处理 | 骨架加载，失败「加载失败 · 重试」；无名称时用 `ww-open-data` |
| 商户详情青色头只有返回、无标题；四个页签 | 头部标题「商户详情」；三个页签（无「设置」） |

## 十 · 与实际运行的差距

本版原型按新版源码（`components/tab-customer` 与 `subpages/customer`）逐屏还原，尚未与开发者工具 / 真机截图核对（`_mockups/_real/` 暂无本节点截图）；`ww-open-data` 显示的员工姓名、`line-chart` 图表细节以真机为准。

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
