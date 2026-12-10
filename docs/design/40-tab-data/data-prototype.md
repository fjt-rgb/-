---
title: 数据 Tab 原型
subtitle: Tab 壳内组件 tab-data · 五类看板（飞冰平台 / 企业 / 战区 / 个人 / 门店）· 8 组高保真原型（照原生实现还原：管理员 / 区域经理 / 店长视角、空与骨架）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/pages/page-tabBar/index.js, miniprogram/components/tab-data/index.wxml, miniprogram/components/tab-data/index.js, miniprogram/components/tab-data/lib.js, miniprogram/components/tab-data/data-platform/**, miniprogram/components/tab-data/data-corp/**, miniprogram/components/tab-data/corp-base/**, miniprogram/components/tab-data/realtime-card/**, miniprogram/components/tab-data/yday-card/**, miniprogram/components/tab-data/shop-board/**, miniprogram/components/tab-data/rank-list/**, miniprogram/components/tab-data/corp-ops/**, miniprogram/components/tab-data/data-area/**, miniprogram/components/tab-data/data-owner/**, miniprogram/components/tab-data/data-shop/**, miniprogram/services/data.js, docs/design/_mockups/40-tab-data/index.html, src/pages/data/index.tsx, taro-base/pages/data/**, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/components/DataRanking/index.tsx, taro-base/components/ConnectStatis/**]
---

> **一分钟读懂**
> **① 入口** —— 底栏「数据」；Tab 壳 `page-tabBar` 里的组件 `tab-data`，不是独立路由；下拉刷新、触底由壳转发给当前看板。
> **② 主屏** —— 灰色看板头（看板名 ⇄，战区 / 门店另有第二标题 ⇄）+ 企业名与「数据截至 昨日」+ 子页签 + 指标块与图表；默认落点按职位：管理员企业数据、区域经理战区数据、其他个人数据。
> **③ 关键状态** —— 职位未到时骨架、没有负责的战区、未绑定门店、搜索无结果「没有找到「…」相关门店」+ 清除搜索、排行「无人上榜」、卡片内「加载失败，点击重试」、切换看板浮层。
> **④ 与原版的差别** —— 原型照原生实现画：无接口的格子显示「—」、未开放页签显示「暂未开放」、互联数据看板隐藏；与 Taro 原版的差别见「十 · 重构调整」。
> **⑤ 现状** —— 高保真原型，照 `miniprogram/components/tab-data/` 源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/40-tab-data/index.html`。结构见 [数据 Tab 架构](data-architecture.md)。

## 一 · 入口与位置

**数据 Tab 是 Tab 壳里的组件，所有职位可见；看板按职位裁剪，访问过的看板保留不重复请求。**

{cols: 28% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 底栏「数据」 | 数据 Tab，按职位落到默认看板（管理员企业数据、区域经理战区数据、其他个人数据） | 企业微信内 |
| 看板名 ⇄ | `popup`「切换看板」，一行一个看板，当前项打勾、其余右箭头 | 可见看板多于 1 个 |
| 第二标题 ⇄ | `popup`「切换战区」/「切换门店」 | 战区数据、门店数据，且可选项多于 1 个 |
| 门店宫格 | 组件内下钻（省 › 市 › 区 / 一 › 二 › 三级战区）+ 面包屑 | 企业数据 › 门店 / 任务 |
| 门店卡、排行行、任务卡 | `/subpages/shop/shop-detail/index?id={shop_eid}&tab=data&fixSellerId={sellerId}` | 有门店 ID 的行 |
| 门店数据 › 群卡 | `/subpages/customer/groupchat-detail/index?id={群ID}&fixSellerId={sellerId}` | — |

可见看板：管理员 企业 / 战区 / 个人 / 门店数据（白名单里的平台企业另有最前面的「飞冰平台数据」）；区域经理 战区 / 个人数据；店长、店员 个人 / 门店数据。互联数据看板接口确定前不出现。

## 二 · 主屏 · 企业数据（管理员默认）

**`nav-header` 灰底（#f7f7f7），看板名 ⇄ 与胶囊同一行；下方一行企业名 +「数据截至 昨日」；再下是 `data-corp` 的页签行「基础 / 门店 / 排行 / 运营 / 任务」，默认「基础」。**

![fig:ui-data-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **看板头** | 「企业数据」+ ⇄；下行企业名与「数据截至 昨日」 | 登录信息职位、`getSellerInfo` |
| **子页签** | 基础 / 门店 / 排行 / 运营 / 任务，选中青底白字 | — |
| **指标块**（`corp-base`） | 十二格两列：企微总客户数、流失总客户数、客户群人数、客户群总数、今日新增、今日新增（飞冰）（无接口「—」）、昨日新增、昨日新增（飞冰）、7日新增、7日新增（飞冰）、30日新增、30日新增（飞冰） | `sellers/{id}?append=wx_cp_statistics`、`common_seller_stat`、`vinci_rpt_custome_login_stat` |
| **实时访问数据**（`realtime-card`） | 数据类型 扫码次数 / 扫码人数；按小时三条线 当前（只画到当前小时）/ 1天前 / 7天前 | `h5visit_stat_instant` ×3 |
| **昨日数据**（`yday-card`） | 两行四列：扫码人数、新扫码数、新增客户、流失客户；扫码次数、老客户数（「—」）、新增群客户、流失群客户；日 / 周 / 月环比，≥0 绿、<0 红，缺值「—」 | `vinci_connect_operate_data` |
| **客户数据** | 日期范围 近7天 / 近30天；选择指标 新增数 / 流失数 / 客户总数 / 流失总数 / 扫码人数，`line-chart` 单线 | `common_seller_stat`；扫码人数取 `h5visit_num` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点看板名 | 「切换看板」浮层，点一行切换、关闭并回到顶部 |
| 点子页签 | 切换子页；访问过的子页隐藏保留，不重复请求 |
| 切数据类型 / 指标 | 本地换系列；切日期范围重新请求 |
| 下拉刷新 | 只刷新当前看板的当前子页 |
| 卡片请求失败 | 卡片内「加载失败，点击重试」，不影响其他卡片 |

## 三 · 关键状态 · 飞冰平台数据与加载

![fig:ui-data-08]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 进入 | 职位与企业信息未到时，看板头、企业名行、页签与卡片显示骨架；到达后落默认看板 |
| 飞冰平台数据（白名单平台企业管理员） | `tabs` 总览 / 使用统计 / 收入统计 / 合作统计；总览是 `card`「昨日客户数据」（扫码人数、新扫码数、新增客户、流失客户）「昨日商户数据」（新商户数、新门店数、新桌台数、企微好友删除人数「—」）+ 实时访问数据，数据 `connect_platform_data` |
| 使用 / 收入 / 合作统计 | 空状态「{页签名}暂未开放」 |
| 总览加载失败 | 空状态「加载失败，请稍后重试」+「重试」 |
| 只有一个可见看板 | 看板名旁不显示切换图标，点击无反应 |

## 四 · 企业数据 › 门店

**`shop-board`（mode=shop）：区域卡（城市 / 战区宫格，组件内下钻）+ 门店卡（搜索、排序、计数、复制昨日信息、门店类型）。**

![fig:ui-data-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **区域卡** | 筛选类型 城市 / 战区；下钻后出面包屑「全国 › …」；三列宫格，区域名 + 门店数，无下级时「暂无下级区域」 | `shops/count`（`type` 0 城市 / 1 战区；`provinceCode` / `cityCode` / `wxTagId`） |
| **搜索条** | `search-bar`「请输入名称」，右侧排序按钮「昨日新增 ↓」 | — |
| **排序** | `wx.showActionSheet` 12 项「按…排序」（昨日 / 7日 / 30日新增、昨日 / 7日 / 30日扫码、群昨日 / 7日 / 30日新增、客户数、群人数、群总数）；再点同项切升降序 | — |
| **计数行** | 「{全国 / 当前区域}现有门店N家」+ 青底「复制昨日信息」+ 右侧门店类型 `picker`（全部类型、餐饮店铺、社区、水站……；水站企业默认水站） | — |
| **门店卡** | 灰卡：店名；昨日 / 7日 / 30日新增(扫码)(群)；客户数、群人数、群总数 | `vinci_shop_rpt_fb_customer_stat`，20 条 / 页 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点宫格 | 前两级下钻并刷新宫格与列表；第三级选中 / 取消，只刷新列表 |
| 点面包屑 | 回到该级 |
| 点门店卡 | 进门店详情数据页签 `shop-detail?id=&tab=data&fixSellerId=` |
| 搜索 / 排序 / 门店类型 | 变更即重查第一页 |
| 复制昨日信息 | 拉全量门店拼战报写剪贴板，进行中按钮置灰 |
| 触底 | 加载下一页，底部「上拉加载更多 / 没有更多了」 |
| 无结果 | 搜索时「没有找到「…」相关门店」+「清除搜索」；否则「暂无门店数据」 |

## 五 · 企业数据 › 排行 · 运营使用统计 · 任务

![fig:ui-data-03]

### 排行（`rank-list`）

{cols: 24% auto}

| 项 | 说明 |
|---|---|
| 横幅 | champion 背景图；`picker` 下拉 客户总数｜昨日拉新、门店排行｜战区排行｜员工排行、门店类型（门店排行时）、地区 `mode=region`（门店排行时，默认「全国地区」）、一 / 二 / 三级区域（战区排行时）、红榜排行｜黑榜排行；「某某 占领了封面」 |
| 列表 | 「我的排名」行置顶高亮（门店看绑定门店、员工看本人）；前三名金底名次；名称下比例条；员工名用 `ww-open-data`；空时「无人上榜」 |
| 操作 | 门店行进门店详情数据页签；指标 / 红黑榜本地重排（员工排行重新请求）；全量取回后 20 条 / 页本地分页 |
| 数据 | 门店 `rpt_daily_shop_data_stat`、战区 `rpt_daily_area_shop_data_stat`、员工 `rpt_seller_employee_stat`；水站企业 `vinci_shop_level4_rpt_fb_customer_stat`，只有指标 / 地区 / 红黑榜 |

### 运营 › 使用统计（`corp-ops`）

`tabs` 总览 / 使用统计 / 收入统计 / 画像统计；使用统计下 行为 / 来源 / 留存 按钮（拉新评分白名单企业多一个「拉新」）。行为：`card`「行为数据对比」（日期范围 + 对比指标 扫码次数 / 扫码人数，`h5visit_num`）、「每日新增好友」（`common_seller_stat.add_nums`）、「到店次数分布」柱状 1次 / 2次 / 3-5次 / 6-10次 / >10次（`rpt_scancode_stat`）。来源：「整体来源分布」表头 场景 / 打开次数 / 占比 +「暂无来源数据」。拉新：「拉新评分 · 各省战区」按优秀 / 良好 / 及格 / 不及格 / 未拉新列门店。

### 任务（`shop-board` mode=task）

区域卡同门店；「{区域}现有门店N家」（无搜索、排序、类型、复制）；灰卡 昨日 / 7日 / 30日新增与昨日完成任务数、已完成任务、总任务数（`rpt_task_stat_filter_type`，按中文键映射）；卡片可点进门店详情，20 条 / 页本地分页。

## 六 · 企业数据 › 运营

![fig:ui-data-04]

{cols: 22% auto}

| 子页 | 内容 |
|---|---|
| 总览 | `card`「昨日数据」（同基础页，老客户数「—」）+ `card`「实时访问数据」 |
| 使用统计 › 留存 | 「留存趋势」（日期范围 + 1日后留存折线）+「留存数据」表：日期 / 用户数 / 1–7、15、21、30 日后，`scroll-view` 横向滚动，无值「-」（`vinci_rpt_custome_login_stat`） |
| 画像统计 | 「性别分布」：昨日 / 近7天 / 近30天 + 比例条 + 表 性别 / 用户量 / 占比，占比由用户量算出（`scan_gender`） |
| 收入统计 | `card`「整体数据」+ 空状态「收入统计暂未开放」 |

## 七 · 战区数据（区域经理默认）

**`data-area`：第二标题是负责的战区；页签行 客户数据 / 门店数据 / 门店排行 / 任务数据。**

![fig:ui-data-05]

{cols: 18% 46% auto}

| 子页 | 内容 | 数据 |
|---|---|---|
| 客户数据 | 十格：战区总客户数、战区群总客户数、流失总客户数、战区群流失客户数、昨日新增、昨日新增群客户数、7日新增、7日新增群客户数、30日新增、30日新增群客户数（群新增缺字段「—」）；折线标题随指标（新增数 / 流失数 / 客户总数 / 流失总数） | `vinci_seller_date_agg_shop_stat`（`level_name{grade}`） |
| 门店数据 | 无区域卡、无复制；搜索 + 12 项排序 + 门店类型；「{战区}现有门店N家」；灰卡带(群)数字 | `vinci_shop_rpt_fb_customer_stat`（`level{grade}`） |
| 门店排行 | 横幅只有 客户总数｜昨日拉新、红榜｜黑榜 两个下拉；服务端分页，切指标即重排；空时「无人上榜」 | 同上 |
| 任务数据 | 「{战区}现有未执行门店N家」，只列昨日完成数小于昨日新增的门店 | `rpt_task_stat_filter_type` |

区域经理的切换看板只有战区数据 / 个人数据；没有负责的战区时空状态「您还没有负责的战区」+「看个人数据」。战区来自 `myAreaTags(openId)`。

## 八 · 个人数据（店长 / 店员默认）

![fig:ui-data-06]

{cols: 20% 40% auto}

| 页签 | 指标块 | 数据 |
|---|---|---|
| 添加与流失 | 我的客户总数（默认选中）/ 我的新增客户 / 我的流失客户；选中块驱动折线 | `/customer_statistics/c/table_data` 的 `total` / `increase` / `lost` |
| 与客户聊天 | 我的聊天总数 / 我的发送消息数 / 我的已回复聊天占比（%）/ 我的平均首次回复时长（分）；只展示，无折线 | `/user/c/userChatStat` 的 `chatCount` / `conversationCount` / `replyRatio` / `replyMinute` |

`data-owner` 顶部青色胶囊 昨日 / 近7日 / 近30日，下方 `tabs`；选中的指标块浅蓝底蓝字。切时间段重新请求；失败显示「加载失败，点击重试」。店长 / 店员切换看板只有个人数据 / 门店数据。

## 九 · 门店数据

**`data-shop`：第二标题是门店名（多店可切）；门店头 + `tabs` 客户数据 / 渠道数据 / 群数据。**

![fig:ui-data-07]

{cols: 16% 50% auto}

| 页签 | 内容 | 数据 |
|---|---|---|
| 客户数据 | 十格：拉新总数、留存客户、昨日拉新、昨日流失、群数、群总人数、群昨日新增、群总流失、昨日好友入群数、昨日门店好友入群数 | 水站门店 `vinci_shop_level4_rpt_fb_customer_stat`；否则 `rpt_daily_shop_data_stat` |
| 渠道数据 | 每个渠道一张灰卡：名称（客户总数：N）；昨日 / 7日 / 30日扫码与新增；按昨日新增降序；空时「暂无渠道数据」 | `rpt_shop_contact_data_stat` |
| 群数据 | 每个群一张灰卡：群名（无名「未命名群聊」）；昨日 / 7日 / 30日入群与流失；点卡进群详情；空时「暂无群数据」 | 水站 `rpt_shop_group_relate_stat` 分页；否则 `ads_shop_qw_group_cust_day` |

门店头：门店图（缺省默认图）、名称，「联系电话：」「店铺地址：」，缺值「—」。水站门店带四级战区标签时多一个「社区数据」页签，显示「暂无社区数据」。门店来自 `myShops(openId)`；未绑定门店：空状态「您还没有绑定门店哦」。

## 十 · 重构调整

原型照原生实现画；下表是相对 Taro 原版（`taro-base/pages/data/**`）的改动。

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 看板头只有看板名 ⇄，没有企业名与统计截止日 | 看板头下一行企业名与「数据截至 昨日」 |
| 切换看板用 AtFloatLayout + AtListItem 右箭头；页签用 AtTag / AtTabs / AtSegmentedControl | 原生 `popup`「切换看板 / 切换战区 / 切换门店」，当前项打勾；页签用自有 `tabs` 与青底标签行 |
| 门店宫格、门店卡、排行行跳 `/pages/subpackage/shop/shop-info`、`shop-ranking`（未注册，没有反应） | 门店进管理 › 门店 `shop-detail?id={shop_eid}&tab=data&fixSellerId=`；区域格组件内下钻 + 面包屑 |
| 任务卡不可点；任务排行触底不加载 | 可点进门店详情；20 条 / 页，`total` 判结束 |
| 企业 · 客户数据「扫码人数」取 `common_seller_stat.lost_nums`（实为流失数） | 取 `h5visit_num.h5visit_nums`，按日期对齐 |
| 企业 · 「流失群客户」日 / 周环比取 `group_customers_news_*_ratio` | 取 `group_customers_lost_{1,7,30}_ratio` |
| 战区「新增群客户数」取 `group_customers_lost_{1,7,30}` | 取 `group_customers_news_{1,7,30}`（接口不返回则显示「—」） |
| 飞冰平台「扫码人数」环比取 `pv_nums_*_ratio` | 取 `uv_nums_{1,7,30}_ratio` |
| 战区门店排行切指标不重排 | 按所选字段服务端重排 |
| 战区门店数据只有 9 项排序 | 与企业门店同为 12 项，另有门店类型筛选 |
| 门店数据搜索 / 排序要等触底才生效 | 变更即重查第一页 |
| 门店排序是自绘下拉 | 原生 `wx.showActionSheet`，再点同项切升降序 |
| 排行只把本店名次放横幅底部 | 「我的排名」在列表中置顶高亮，前三名金底，列表加比例条 |
| 任务子页结果 `slice(1)` 丢首行 | 按中文键映射；首行是否表头待后端确认，确认前不丢 |
| 互联数据看板（ConnectStatis）数值恒 0、环比恒「-」，二级活动选择不影响内容，「新增桌台数」重复，伙伴 / 客户画像「开发中~」，未加入时「还没有以伙伴的身份加入活动」 | 接口确定前整块隐藏，看板列表不含互联数据 |
| 「今日新增（飞冰）」「老客户数」写死「-」；飞冰「企微好友删除人数」写死 | 保留格子，显示「—」 |
| 飞冰平台使用 / 收入 / 合作统计请求已注释、图表恒空 | 保留页签，空状态「…暂未开放」 |
| 收入统计恒 0；来源分布无接口；社区数据恒空 | 收入「收入统计暂未开放」；来源保留表头 +「暂无来源数据」；社区「暂无社区数据」 |
| 性别占比写死「-」，环形图 | 占比由用户量算出，比例条 + 表 |
| 进入时 `showLoading`「加载中」，职位未到内容空白 | 看板头与卡片骨架 |
| 搜索无结果只有「暂无数据」 | 「没有找到「…」相关门店」+「清除搜索」 |
| 接口失败无提示 | 卡片内「加载失败，点击重试」，不影响其他卡片；支持下拉刷新 |
| 没有负责的战区时第二标题消失、内容空白 | 空状态「您还没有负责的战区」+「看个人数据」 |
| 子页签切换重新挂载、重复请求 | 访问过的看板 / 子页隐藏保留 |
| 个人数据请求 `connect_private_data`（写死测试账号）且不用；门店分页不渲染；读存储 `dataFlag` 不用 | 删除 |
| 分页游标是模块级变量，组件多次挂载共享 | 放组件实例字段，请求带序号防串页 |
| 水站判断用写死企业 ID | 读 `config/whitelist.js` 的水站企业名单（飞冰平台、拉新评分同理） |

## 十一 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；本页差距来自源码（开发者工具服务端口开启后补截图对照）。数据量较大的企业「复制昨日信息」需拉全量门店，上线前用真实企业量级验证耗时。

## 十二 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| B1 | [[待确认: 互联数据看板、飞冰平台使用 / 收入 / 合作统计、企业「今日新增（飞冰）」「老客户数」「来源分布」「收入统计」、门店「社区数据」接哪个接口。当前做法：互联数据隐藏，其余保留入口显示「—」或「暂未开放」（见 [待确认汇总](../99-appendix/decisions.md) B1）]] |
| D13 | [[待确认: 任务统计 `rpt_task_stat_filter_type` 首行是否表头；战区接口是否返回 `group_customers_news_*`。建议默认：联调时向后端确认，确认前不丢首行、缺字段显示「—」]] |
| — | [[规划: 图表组件用裁剪版 echarts 放分包，Tab 组件通过分包异步化挂载；看板 `wx:if` 懒初始化，同屏不超过 3 个画布]] |
