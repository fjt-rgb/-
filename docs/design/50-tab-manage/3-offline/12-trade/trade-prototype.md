---
title: 交易 原型
subtitle: 交易首页 · 订单列表 · 订单详情 · 订单中心 · 退款（不可达）· 4 个原生页 · 17 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/transaction/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/Filter/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/transaction/transaction-refund/index.tsx, src/pages/subpackage/transaction/transaction-refund-request/index.tsx, src/pages/subpackage/order/order-list/index.tsx, docs/design/_mockups/12-trade/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 › 线下零售网络 › 交易；门店 / 网格详情、商务中心直达订单列表；首页「我的 › 我的订单」进订单中心（标题「订单中心」）。
> **② 主屏** —— taro-base `InfoPage`：橙色自定义头（`backColor` 未设，默认 `#ff7007`）+ 信息头「交易」+ 企业今日订单额 / 交易数据 / 常用工具 / 最新动态；底部 AtTabBar「交易 / 管理」。
> **③ 关键状态** —— 状态 Picker、批量操作确认后「功能开发中」、空状态「暂无数据」、订单码浮层、订单中心「加载中」不关。
> **④ 现状问题** —— 「企业今日订单额」显示门店数并标「元」；交易数据与折线写死；搜索 / 排序 / 标签筛选不进请求；数量写死 x1；详情门店名取 `sellerName`、支付时间取 `modifiedTime`、交易标签只列 `SHOP_TAG`；订单中心请求未 await，列表永远为空。都写在第七节「重构调整」，不画进界面图。
> **⑤ 现状** —— 高保真原型，照源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/12-trade/index.html`。结构见 [交易 架构](trade-architecture.md)。## 一 · 入口与位置

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理 › 线下零售网络 › 交易 | 交易首页 `pages/subpackage/transaction/index` | 管理菜单按职位显示；页内不判权 |
| 交易首页 › 企业今日订单额 › | 订单列表 `transaction/new-list` | — |
| 门店详情 | 订单列表 `?shopId` | 门店 id |
| 网格详情 / 商务中心 | 订单列表 | 不带参数 |
| 首页 › 我的 › 我的订单 | 订单中心 `pages/subpackage/order/order-list/index?type=corp` | 全员 |
| 支付成功页「查看订单」/ `pages/me` | 订单中心（无 `type`） | 走 `tc/v1/me/orders` |

## 二 · 主屏 · 交易首页

**`InfoPage` 两个页签：「交易」是统计看板，「管理」是两项管理入口。**

![fig:ui-trade-01]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头** | `navigationStyle: custom`；InfoPage 头 10vh，`backColor` 未设 → 橙色 `#ff7007`，左下返回箭头，无标题 | — |
| **信息头** | 图标 +「交易」+ 描述「交易是双方或多方之间进行的价值交换行为，通常涉及商品、服务、货币或资产的转移。」；无「创建一个」按钮、无二维码 | 写死 |
| **企业今日订单额 ›** | 大数字 + 单位「元」；下一行「订单总数量 N 单」 | 大数字 = `shop.getList(status=PUBLISHED).total`（已发布门店数）；N = `tc/v1/orders` 的 `total` |
| **交易数据** | 灰底三格：交易总数（= 门店数）·「本月新增」写死「-」·「活跃交易数」写死 0；日期范围标签「近7天 / 近30天 / 自定义」；数据指标 Picker「新增交易 / 交易总数」；折线「新增订单」7 个 0 | 写死 |
| **常用工具** | 嵌在交易数据卡内的 2×2：订单监控 · 订单申述 · 订单数据 · 更多工具 | 无跳转（订单申述只 `console.log`） |
| **最新动态** | taro-base `Trends`：年 › 月 › 日分组，每条「标题 / 操作人 + 动作 / 时间」；无数据时「暂无相关动态信息」 | `footprints?type=LOG&targetType=VINCI_TC_ORDER`，50 条 |
| **管理页签** | 订单分组管理（描述「通过定义不同的场景分组，我们可以结合交易的场景对订单进行分组管理。」）· 订单标签管理（「通过定义订单标签，我们可以更加细分的管理交易。」） | — |
| **底栏** | taro-ui `AtTabBar`：交易 / 管理，图片图标，选中青色 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 企业今日订单额 › | 订单列表 |
| 常用工具四项 | 无反应 |
| 最新动态 › 查看全部 | `/compon/list/trends-list/index?targetType=VINCI_TC_ORDER` |
| 日期范围「自定义」 | 置 `timeLayoutVisible`，但页面未渲染时间选择层，无可见变化 |
| 订单分组管理 | toast「功能开发中」 |
| 订单标签管理 | 公共标签组 `tag/tag-group-list?type=TRANSACTION_TAG` |

| 状态 | 表现 |
|---|---|
| 加载 | 无骨架；数字先显示 0，请求回来再刷新 |
| 每次 `onShow` | 重拉订单数与动态；首次进入还另发 `members`、`common_seller_stat`、两次 `orders`（结果不展示） |

## 三 · 订单列表

![fig:ui-trade-02]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **导航栏** | 默认白底黑字「订单列表」 | — |
| **Filter** | taro-base `Filter`：灰底条内白色搜索框「请输入名称」+ 漏斗图标（排序动作面板「创建时间」/ 取消） | 改 `filterConfig.name` / `sort`，但不触发重拉 |
| **两个选择** | 「全部类型 ⌄」系统 Picker（全部类型 · 待支付 · 已取消 · 超时取消 · 已部分支付 · 已支付 · 支付异常）｜「不限标签 ⌄」进选标签页（标题「选择门店标签」，标签组 `TRANSACTION_TAG`） | 只有状态进请求 `status` |
| **订单卡片** | 圆形门店头像（固定图）+ 门店名 shopName +「订单号：id」，右侧状态名（青绿加粗）；每个商品一行：固定商品图 + 商品名，右侧「¥单价」+「x1」；有 `metadata.tagList` 时青色标签；底行下单时间「YYYY/mm/dd HH:MM」+「共计：￥总价」 | `tc/v1/orders?bizCode=701,501&source=204`，10 条一页 |
| **底栏** | taro-base `Table` 底栏：「批量操作」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | 订单详情 `?id` |
| 切状态 | 回第 1 页重拉 |
| 批量操作 | 卡片左侧出勾选圈，底栏换成「编辑标签 / 回收 / 取消编辑」；有勾选时上方「全选 已选择 N 条数据 取消选择」 |
| 编辑标签 / 回收（未勾选） | toast「请勾选要批量操作的数据」 |
| 编辑标签（已勾选） | showModal「编辑标签提示 / 确定要编辑N条订单标签吗?」→ 确定后 toast「功能开发中」 |
| 回收（已勾选） | showModal「回收提示 / 确定要回收N条订单吗?」→ 无论确定取消都 toast「功能开发中」 |
| 触底 | 续拉下一页 |

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 空 | 筛选条下方 40vh 区域居中 taro-base `Empty`「暂无数据」 |
| 只选 1 个标签 | 读 `filterConfig.shopTagList[0]` 报错（字段名写错） |
| 请求失败 | 页内裸调 `wx.request`，失败无提示，列表保持原样 |

## 四 · 订单详情

![fig:ui-trade-03]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头 + 信息头** | InfoPage `backColor #13c2c2`；标题行「订单号:{id}」、描述为状态名；图标按「已支付 / 已部分支付」与其它两种；右侧二维码 | `sc/v1/sellers/{sellerId}/orders?id` 取 `data[0]` |
| **商品信息** | `taro3-table` 三列「商品 / 数量 / 价格」（价格为元，不带 ¥）；下方「共N项，合计：X，优惠：Y，应付：Z」，应付青色 | `items[]`、`totalFee`、`realFee` |
| **用户信息** | 两列：用户名 · 备注名 · 手机号 · 用户ID | `buyerName`；备注名 / 手机号取 `metadata.customField` 的「姓名」「电话」，无则「-」；`buyerId` |
| **订单信息** | 订单号 · 汇付单号（写死「-」）· 门店名称 · 生成时间 · 订单状态 · 支付时间 · 来源 | 门店名称取 `sellerName`；支付时间取 `modifiedTime`；来源 `sourceName` |
| **交易标签 ›** | 只列 `metadata.code === SHOP_TAG` 的标签；`tags` 为空时「暂无标签」 | — |
| **最新动态** | `Trends`；无数据「暂无相关动态信息」 | `footprints?targetType=task_v2&targetId=id` |
| **管理页签** | 交易分组管理（toast「功能开发中」）· 交易标签管理 | — |
| **底栏** | AtTabBar「订单 / 管理」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 交易标签 › / 交易标签管理 | 选标签页 `tag-select-list?type=TRANSACTION_TAG`，未带回调，选完不保存 |
| 头部二维码 | InfoPage 浮层「订单码」：订单号 + 小程序码 +「扫订单码·分享订单」+ 保存到相册 |
| 查看全部 | `trends-list?targetType=task_v2&id` |

| 状态 | 表现 |
|---|---|
| 加载 | 每次 `onShow` 重拉；数据回来前头部显示「订单号:undefined」 |
| 取不到订单 | `data[0]` 为空，各字段空白 / NaN，无提示 |

## 五 · 订单中心

**首页「我的 › 我的订单」的落点，导航标题「订单中心」：本企业已支付的采购订单（`bizCode=803`）。**

![fig:ui-trade-04]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 实际表现 | `showLoading「加载中」` 后把未 await 的 Promise 当结果，`[...res.data]` 抛错：loading 不关、列表恒空，背后是 taro-base `Empty`「暂无数据」 |
| 代码里的卡片 | taro-ui `AtCard`：复制图标 + 订单号（标题）、右侧下单时间（青色）；每个商品一条 `AtListItem`（图、名称、「¥单价」、`X数量`）；有地址时一条地址行（地址 / 收货人 + 电话）；右下「总计：¥总价」（青色） |
| 数据 | `type=corp` → `tc/v1/orders?bizCode=803&status=21&sellerId=当前企业&append=items,payments,fulfillment,address`；无 `type` → `tc/v1/me/orders`，`shopId` 与企业 id 写死 |
| 复制 | 点卡片 `wx.setClipboardData`，系统提示「内容已复制」 |
| 下拉 / 触底 | 刷新 / 续拉，20 条一页 |

## 六 · 退款（新版不可达）

**唯一入口「订单申述」的跳转已注释，两页代码仍在；没有审批按钮也没有审批接口。**

![fig:ui-trade-05]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 退款申请 `transaction-refund` | 标题「退款申请」；Filter +「全部退款 / 已同意 / 待审批 / 拒绝退款」Picker +「不限标签」（无点击）；「现有退款申请N个」；每条：申请人、状态（待审批青 / 已同意橙 / 拒绝退款红）、退款金额、订单号、日期 |
| 退款详情 `transaction-refund-request` | InfoPage 青色头：申请人 ›（点开属性浮层）+「状态：…」；「客户订单数」写死 9 / 1 / 0；基本信息「商品名称 -」「商品价格」；使用信息五个标签只有四个值，错位一格；管理页签一项「配置使用范围和管理规则」无响应 |
| 数据载体 | `contents`，`type=REFUND_REQUEST`，`body{pay,orderId,reason}`；状态 `UNPUBLISHED` 待审批 · `PUBLISHED` 已同意 · `TRASHED` 拒绝退款 |

## 七 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 「企业今日订单额」大数字显示已发布门店数并标「元」；「交易总数」也是门店数；「本月新增 -」「活跃交易数 0」与折线写死 | 显示订单数（全部 / 已支付）；金额、折线与写死指标在接口确定前隐藏（B1） |
| 常用工具四项（订单监控 / 订单申述 / 订单数据 / 更多工具）都无反应 | 保留「订单列表」「订单标签」两个可用入口；其余标「开发中」或隐藏 |
| 首页多发 4 个结果不展示的请求；每次 `onShow` 重拉 | 不发；仅进入与下拉时请求 |
| 页内不判权，深链可直达 | 首页 / 列表 / 详情校验 `ADMIN`，无权限显示「暂无权限」 |
| 订单列表与详情页内裸调 `wx.request`、按 `isQy` 自选 token；失败静默 | 走统一请求层；失败显示错误态 +「重新加载」 |
| 搜索、排序、标签筛选不进请求；只选 1 个标签时读 `shopTagList` 报错；标签选择页标题「选择门店标签」 | 搜索（订单号 / 商品名）、排序、`TRANSACTION_TAG` 筛选都进请求；标题改「选择交易标签」 |
| 商品数量写死 x1；门店头像、商品图为固定图；金额不带两位小数 | 显示 `quantity`；用商品图字段，无则默认图；金额统一 `¥0.00` |
| 批量操作确认后才提示「功能开发中」；回收弹窗点取消也提示 | 批量能力未做前隐藏「批量操作」 |
| 空状态只有「暂无数据」 | 「暂无 X 的订单」+「查看全部状态」 |
| 详情用列表接口取 `data[0]`；加载中头部显示「订单号:undefined」；取不到时字段空白 | 单条接口（D3）；加载骨架；不存在时「订单不存在或无权查看」 |
| 门店名称取 `sellerName`（企业名）；支付时间取 `modifiedTime`；汇付单号写死「-」 | `shopName`；支付记录时间；汇付单号有字段再显示，否则去掉该行 |
| 交易标签只显示 `SHOP_TAG`；点进选标签页不带回调，选完不保存 | 显示并保存 `TRANSACTION_TAG`（保存接口见 D3） |
| 最新动态按 `targetType=task_v2` 查（任务的类型） | 按订单 `VINCI_TC_ORDER` + 订单 id 查 |
| 详情管理页签「交易分组管理」只提示「功能开发中」 | 未做前隐藏 |
| 订单中心请求未 await，`loading` 不关、列表必为空；`shopId` 与企业 id 写死 | 正确 await；失败关 loading 显示错误态；写死参数移入配置；导航标题统一「我的订单」 |
| 复制订单号只有系统「内容已复制」 | 保持系统提示 |
| 退款两页不可达、无审批；详情「客户订单数」写死、使用信息错位 | 不迁移；A5 定为要做时按「列表分段 + 详情同意 / 拒绝」重新设计 |

## 八 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；订单 `items` 是否带商品图、支付记录字段名、`footprints` 对订单的 `target` 结构需联调确认。界面图里动态标题与操作人为示意。

## 九 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| D3 | [[待确认: 订单单条接口（`tc/v1/orders/{id}`）、`bizCode=701,501` 与 `source=204` 的含义、订单打标签的保存接口。建议默认：用单条接口；列表仍只看这两类业务与来源]] |
| A5 | [[待确认: 退款申请审批是否本期做。建议默认：本期不做，两页不迁移]] |
| B1 | [[待确认: 交易首页订单金额与折线接哪个统计接口。建议默认：接口确定前隐藏]] |
| — | [[规划: 订单分组、订单监控、订单申述随售后一起规划]] |
