---
title: 交易 原型
subtitle: 交易首页 · 订单列表 · 订单详情 · 订单中心 · 退款（不可达）· 4 个原生页 · 17 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/pages/subpackage/transaction/index.wxml, miniprogram/pages/subpackage/transaction/index.js, miniprogram/pages/subpackage/transaction/new-list/index.js, miniprogram/pages/subpackage/transaction/transaction-detail/index.js, miniprogram/pages/subpackage/order/order-list/index.js, miniprogram/services/trade.js, miniprogram/components/info-shell/index.js, miniprogram/components/trends-feed/index.js, miniprogram/compon/tag-picker/index.js, docs/design/_mockups/12-trade/index.html, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/transaction/transaction-refund/index.tsx, src/pages/subpackage/transaction/transaction-refund-request/index.tsx, src/pages/subpackage/order/order-list/index.tsx, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 › 线下零售网络 › 交易；门店详情、商务中心直达订单列表；「我的 › 我的订单」进订单中心（标题「订单中心」）。
> **② 主屏** —— `info-shell`：橙色自定义头「交易」+ 头卡「交易」与说明 + 企业今日订单额 / 交易数据 / 常用工具 / 最新动态；底部「交易 / 管理」页签。首页、列表、详情只对管理员开放。
> **③ 关键状态** —— 金额与趋势无接口显示「—」/「暂无数据」；状态 `picker` 筛选、空状态「暂无 X 的订单」+「查看全部状态」、错误态可重试；订单码浮层；无权限「暂无权限，请联系管理员」。
> **④ 与原版的差别** —— 原版把门店数当订单额、搜索 / 排序 / 标签不进请求、数量写死 x1、详情字段取错、订单中心请求未 await 列表恒空，新版都已修正，见第七节「重构调整」。
> **⑤ 现状** —— 高保真原型，照新版原生源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/12-trade/index.html`。结构见 [交易 架构](trade-architecture.md)。

## 一 · 入口与位置

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理 › 线下零售网络 › 交易 | 交易首页 `pages/subpackage/transaction/index` | 分组 `root: ['ADMIN']`；页内再校验 `ADMIN` |
| 交易首页 › 企业今日订单额 › / 常用工具「订单列表」 | 订单列表 `transaction/new-list` | — |
| 门店详情 › 订单管理 | 订单列表 `?shopId=` | 门店 id |
| 商务中心 › 管理 › 订单管理 | 订单列表 | 不带参数 |
| 我的 › 我的订单（`pages/me`） | 订单中心 `pages/subpackage/order/order-list/index?type=corp` | 全员 |
| 支付成功页「查看订单」 | 订单中心（无 `type`，`redirectTo`） | 走 `tc/v1/me/orders` |

## 二 · 主屏 · 交易首页

**`info-shell` 两个页签：「交易」是统计看板，「管理」是两项管理入口。非管理员只显示橙色 `nav-header` +「暂无权限，请联系管理员」。**

![fig:ui-trade-01]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 默认 `theme="sub"` 橙色头，白色返回箭头 + 标题「交易」 | — |
| **头卡** | 图标 +「交易」+ 描述「交易是双方或多方之间进行的价值交换行为，通常涉及商品、服务、货币或资产的转移。」；无「创建一个」、无二维码 | 常量 |
| **企业今日订单额 ›** | 大数字「—」+ 单位「元」；下一行「订单总数量 N 单 · 已支付 M 单」 | 金额无接口（B1）；N / M = `tc/v1/orders` 全部 / `status=21` 的 `total`（固定 `bizCode=701,501`、`source=204`） |
| **交易数据** | 灰底三格：交易总数（= 订单总数）· 本月新增「—」· 活跃交易数「—」；`chart-options` 日期范围「近7天 / 近30天 / 自定义」；数据指标下拉「新增交易 / 交易总数」；图表位置「暂无数据」 | 选项只切高亮（B1） |
| **常用工具** | 独立卡，两项：订单列表 · 订单标签 | — |
| **最新动态** | 卡头「最新动态 · 查看全部 ›」；`trends-feed`：年 › 月 › 日分组；无数据「暂无相关动态信息」，失败可重试 | `footprints?type=LOG&targetType=VINCI_TC_ORDER`，50 条 |
| **管理页签** | 订单分组管理（「通过定义不同的场景分组，我们可以结合交易的场景对订单进行分组管理。」）· 订单标签管理（「通过定义订单标签，我们可以更加细分的管理交易。」） | 常量 |
| **底栏** | `info-shell` 页签：交易 / 管理，图片图标，选中主色 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 企业今日订单额 › / 订单列表 | 订单列表 |
| 订单标签 / 订单标签管理 | `pages/subpackage/tag/tag-list/index?type=TRANSACTION_TAG` |
| 最新动态 › 查看全部 | `/compon/trends-list/index?targetType=VINCI_TC_ORDER` |
| 点动态条目 | 有 `target.id` 时进订单详情 |
| 日期范围 / 数据指标 | 只切选中项，图表仍「暂无数据」 |
| 订单分组管理 | toast「功能开发中」 |

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 数字先显示「—」，回来再刷新；动态有加载态 |
| 请求时机 | 仅进入与下拉刷新时拉订单数与动态，不在 `onShow` 重拉 |
| 无权限 | 「暂无权限，请联系管理员」 |

## 三 · 订单列表

![fig:ui-trade-02]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **导航栏** | 默认白底黑字「订单列表（N）」（N = 接口总数，随筛选刷新；不另设计数行） | `total` |
| **搜索** | 公共 `search-bar variant="filter"`（老版 Filter：灰底条 + 白色 8rpx 圆角输入框）「请输入订单号 / 商品名」，右侧排序按钮「最新 / 最早 ⌄」 | `nameLike`、`sort=createdTime,desc｜asc` |
| **两个下拉** | 状态 `picker`（全部类型 · 待支付 · 已取消 · 超时取消 · 已部分支付 · 已支付 · 支付异常）｜「不限标签 ⌄」进公共选标签页 `compon/tag-picker?mode=flat&categoryCode=TRANSACTION_TAG`（标题「选择交易标签」），选后显示「X 等N个标签」 | `status`、`tagCode` 都进请求 |
| **订单卡片** | 圆形门店头像（固定图）+ 门店名 `shopName` +「订单号：id」，右侧状态名；每个商品一行：商品图（`goodsPic`，无则默认图）+ 商品名，右侧「¥单价」+「x数量」；有标签时显示标签；底行下单时间「YYYY/MM/DD HH:mm」+「共计：¥总价」（两位小数） | `tc/v1/orders?bizCode=701,501&source=204&sellerId=`（`paged-list`） |
| **底栏** | 无（批量操作已隐藏） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | 订单详情 `?id=` |
| 搜索 / 切状态 / 选标签 | 回第 1 页重拉 |
| 排序 | 动作面板「创建时间（降序）/ 切换为升序」，切换后重拉 |
| 触底 | 续拉下一页；底部「上拉加载更多 / 加载中… / 没有更多了」 |

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 空（选了状态） | 「暂无{状态}的订单」+ 按钮「查看全部状态」 |
| 空（全部） | 「暂无订单」 |
| 请求失败 | 错误态「加载失败，请稍后重试」可重试 |
| 无权限 | 「暂无权限，请联系管理员」 |

## 四 · 订单详情

![fig:ui-trade-03]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头 + 头卡** | `info-shell` `theme="brand"` 主色头「订单详情」；头卡标题「订单号:{id}」、描述为状态名；图标按「已支付 / 已部分支付」与其它两种；右侧二维码 | `GET tc/v1/orders/{id}?append=items,payments,address`（D3） |
| **商品信息** | 三列「商品 / 数量 / 价格」（价格带 ¥）；无商品「暂无数据」；下方「共N项，合计：¥X，优惠：¥Y，应付：¥Z」，应付主色 | `items[]`、`totalFee`、`realFee`（优惠 = 两者差） |
| **用户信息** | 用户名 · 备注名 · 手机号（脱敏 `138****0000` 式）· 用户ID | `buyerName`；备注名 / 手机号取 `metadata.customField` 的「姓名」「电话」，无则「-」；`buyerId` |
| **订单信息** | 订单号 · 汇付单号 · 门店名称 · 生成时间 · 订单状态 · 支付时间 · 来源 | 汇付单号取支付记录（无则「-」）；门店名称 `shopName`；支付时间取支付记录；来源 `sourceName` |
| **交易标签 ›** | 列 `TRANSACTION_TAG` 标签；无标签「暂无标签」 | `tags` |
| **最新动态** | `trends-feed`；无数据「暂无相关动态信息」 | `footprints?targetType=VINCI_TC_ORDER&targetId=id` |
| **管理页签** | 交易标签（「设置交易标签更好细分管理」）· 交易标签管理 | — |
| **底栏** | 页签「订单 / 管理」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 交易标签 › / 管理页签「交易标签」 | 公共选标签页（`TRANSACTION_TAG`，带已选）→ 回传后 `PUT tc/v1/orders/{id}` 保存（D3）→ toast「修改标签成功」并重拉 |
| 交易标签管理 | `tag/tag-list/index?type=TRANSACTION_TAG` |
| 头部二维码 | `info-shell` 浮层「订单码」：订单号 + 小程序码 +「扫订单码·分享订单码」+ 保存到相册 |
| 查看全部 | `compon/trends-list/index?targetType=VINCI_TC_ORDER&id=` |
| 下拉刷新 | 重拉详情与动态 |

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 主色 `nav-header`「订单详情」+ 骨架 |
| 取不到订单 / 404 / 403 | 「订单不存在或无权查看」 |
| 其他失败 | 「加载失败」可重试 |
| 无权限 | 「暂无权限，请联系管理员」 |

## 五 · 订单中心

**「我的 › 我的订单」的落点，导航标题「订单中心」：本企业已支付的采购订单（`bizCode=803`）。**

![fig:ui-trade-04]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 卡片 | 白卡：复制图标 + 订单号、右侧下单时间「YYYY-MM-DD HH:mm」；每个商品一行（图、名称、「¥单价」、`X数量`）；有地址时一行地址（地址 / 收货人 + 电话）；右下「总计：¥总价」 |
| 数据 | `type=corp` → `tc/v1/orders?bizCode=803&status=21&sellerId=当前企业&append=items,payments,fulfillment,address`；无 `type` → `tc/v1/me/orders`，平台门店 id 取 `config/whitelist.js`（A1） |
| 复制 | 点卡片 `wx.setClipboardData`，系统提示「内容已复制」 |
| 状态 | 首屏「加载中…」；空为全屏「暂无数据」；失败「加载失败，请稍后重试」可重试 |
| 下拉 / 触底 | 刷新 / 续拉，20 条一页 |

## 六 · 退款（新版不可达）

**原唯一入口「订单申述」的跳转已注释；新版不注册这两页（`app.json` 交易分包只有首页、订单列表、订单详情）。图为老版页面留档。**

![fig:ui-trade-05]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 退款申请 `transaction-refund`（老版） | 标题「退款申请」；Filter +「全部退款 / 已同意 / 待审批 / 拒绝退款」Picker +「不限标签」（无点击）；「现有退款申请N个」；每条：申请人、状态（待审批青 / 已同意橙 / 拒绝退款红）、退款金额、订单号、日期 |
| 退款详情 `transaction-refund-request`（老版） | InfoPage 青色头：申请人 ›（点开属性浮层）+「状态：…」；「客户订单数」写死 9 / 1 / 0；基本信息「商品名称 -」「商品价格」；使用信息五个标签只有四个值，错位一格；管理页签一项「配置使用范围和管理规则」无响应 |
| 数据载体 | `contents`，`type=REFUND_REQUEST`，`body{pay,orderId,reason}`；状态 `UNPUBLISHED` 待审批 · `PUBLISHED` 已同意 · `TRASHED` 拒绝退款。新版商务中心「退款管理」以只读列表读同一数据 |

## 七 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 「企业今日订单额」大数字显示已发布门店数并标「元」；「交易总数」也是门店数；「本月新增 -」「活跃交易数 0」与折线写死 | 金额显示「—」元，下行「订单总数量 N 单 · 已支付 M 单」；交易总数 = 订单总数；本月新增、活跃交易数「—」，图表「暂无数据」（B1） |
| 自定义日期「自定义」置 `timeLayoutVisible` 却无时间选择层 | 只切选中项，不弹层 |
| 常用工具四项（订单监控 / 订单申述 / 订单数据 / 更多工具）都无反应，嵌在交易数据卡里 | 独立卡，只保留「订单列表」「订单标签」两个可用入口 |
| 最新动态为 taro-base `Trends`，条目不可点 | 公共 `trends-feed`，有加载 / 失败态；条目点进订单详情 |
| 订单标签管理进 `tag/tag-group-list?type=TRANSACTION_TAG` | 进合并后的 `tag/tag-list?type=TRANSACTION_TAG` |
| 首页多发 4 个结果不展示的请求；每次 `onShow` 重拉 | 不发；仅进入与下拉时请求 |
| 页内不判权，深链可直达 | 首页 / 列表 / 详情校验 `ADMIN`，无权限显示「暂无权限，请联系管理员」 |
| 订单列表与详情页内裸调 `wx.request`、按 `isQy` 自选 token；失败静默 | 走统一请求层（`services/trade.js`）；失败显示错误态 + 重试 |
| 搜索、排序、标签筛选不进请求；只选 1 个标签时读 `shopTagList` 报错；标签选择页标题「选择门店标签」 | 搜索（订单号 / 商品名）、排序、`TRANSACTION_TAG` 筛选都进请求；改用公共 `compon/tag-picker`，标题「选择交易标签」 |
| 排序动作面板只有「创建时间」一项 | 搜索框右侧「最新 / 最早」，面板可切换升降序 |
| 商品数量写死 x1；门店头像、商品图为固定图；金额不带两位小数 | 显示 `quantity`；商品图取 `goodsPic`，无则默认图（门店头像仍为固定图）；金额统一 `¥0.00` |
| 批量操作确认后才提示「功能开发中」；回收弹窗点取消也提示 | 批量能力未做前隐藏「批量操作」 |
| 空状态只有「暂无数据」 | 「暂无 X 的订单」+「查看全部状态」；全部为空时「暂无订单」 |
| 详情用列表接口取 `data[0]`；加载中头部显示「订单号:undefined」；取不到时字段空白 | 单条接口（D3）；加载骨架；不存在时「订单不存在或无权查看」 |
| 详情每次 `onShow` 重拉 | 进入与下拉刷新时拉取 |
| 商品表格价格不带 ¥；手机号明文 | 价格带 ¥；手机号脱敏 |
| 门店名称取 `sellerName`（企业名）；支付时间取 `modifiedTime`；汇付单号写死「-」 | `shopName`；支付记录时间；汇付单号取支付记录，无则「-」 |
| 交易标签只显示 `SHOP_TAG`；点进选标签页不带回调，选完不保存 | 显示并保存 `TRANSACTION_TAG`，成功 toast「修改标签成功」（保存接口见 D3） |
| 最新动态按 `targetType=task_v2` 查（任务的类型） | 按订单 `VINCI_TC_ORDER` + 订单 id 查 |
| 详情管理页签「交易分组管理」只提示「功能开发中」 | 隐藏；改为「交易标签」「交易标签管理」两项 |
| 订单中心请求未 await，`loading` 不关、列表必为空；`shopId` 与企业 id 写死 | 正确 await；失败显示错误态；写死参数集中到 `services/trade.js` / `config`；导航标题保持「订单中心」 |
| 订单中心卡片为 taro-ui `AtCard` + `AtListItem` | 原生白卡，结构同老版 |
| 复制订单号只有系统「内容已复制」 | 保持系统提示 |
| 退款两页不可达、无审批；详情「客户订单数」写死、使用信息错位 | 不迁移、不注册路由；A5 定为要做时按「列表分段 + 详情同意 / 拒绝」重新设计 |

## 八 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；订单 `items` 的商品图字段（新版读 `goodsPic`）、支付记录的时间与汇付单号字段名（新版依次尝试 `paidTime / payTime / createdTime` 与 `hfSeqId / outTradeNo / tradeNo`）、`footprints` 对订单的 `target` 结构、`tagCode` 筛选参数名需联调确认。另：`tag-list` 只认 16 类标签常量，`?type=TRANSACTION_TAG` 会被当作无效类型、回落到客户标签并显示类型页签，「订单标签 / 交易标签管理」入口实际打开的是客户标签组列表。界面图里动态标题与操作人为示意。

## 九 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| D3 | [[待确认: 订单单条接口（`tc/v1/orders/{id}`）、`bizCode=701,501` 与 `source=204` 的含义、订单打标签的保存接口。建议默认：用单条接口；列表仍只看这两类业务与来源]] |
| A5 | [[待确认: 退款申请审批是否本期做。建议默认：本期不做，两页不迁移]] |
| B1 | [[待确认: 交易首页订单金额与折线接哪个统计接口。建议默认：接口确定前隐藏]] |
| — | [[规划: 订单分组、订单监控、订单申述随售后一起规划]] |
