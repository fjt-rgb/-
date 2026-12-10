---
title: 商务中心 原型
subtitle: 商务中心（商务中心 | 管理）· 席位管理 · 服务商 / 商户 · 退款管理 · 企业列表 · 店铺列表 · 6 个原生页 · 15 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/pages/subpackage/business-center/index.wxml, miniprogram/pages/subpackage/business-center/index.js, miniprogram/pages/subpackage/business-center/seat/index.js, miniprogram/pages/subpackage/business-center/seller-list/index.js, miniprogram/pages/subpackage/business-center/components/seller-list-view/index.js, miniprogram/pages/subpackage/business-center/refund-list/index.js, miniprogram/pages/subpackage/business-center/shopall-list/index.js, miniprogram/pages/subpackage/business-center/shop-seatlist/index.js, miniprogram/pages/subpackage/business-center/fmt.wxs, miniprogram/services/biz.js, miniprogram/components/info-shell/index.js, miniprogram/components/menu-group/index.js, miniprogram/components/line-chart/index.js, docs/design/_mockups/04-business/index.html, src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab ›「管理和安全」› 商务中心（仅 `ADMIN`）；企业管理顶部的版本卡也进这里。
> **② 主屏** —— `info-shell`：橙色自定义头「商务中心」+ 头卡「商务中心 · 管理人员权限和数据范围」；按 `sellers/{id}` 的 `type` 分服务商视图（四格统计 + VIP服务商金卡）与企业版视图（互通账号到期卡 + 企业版金卡），下接商务数据统计与门店折线；底部「商务中心 | 管理」页签。
> **③ 关键状态** —— 企业信息到达前骨架、失败可重试；续费、金卡、查看详情、账户 / 发票 / 提现 / 互通账号与退款卡片统一弹「此功能正在开发中，敬请期待」；各列表有加载、空、失败、没有更多四态。
> **④ 与原版的差别** —— 去掉从门店列表拷来的门店下拉、写死格子与「新增门店 / 批量操作」底栏；服务商 / 商户合并为 `seller-list?type=`；席位页签按 key 渲染；到期数区间改正。见第八节。
> **⑤ 现状** —— 高保真原型按新版原生源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/04-business/index.html`。结构见 [商务中心 架构](biz-architecture.md)。

## 一 · 入口与位置

{cols: 34% 40% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab ›「管理和安全」› 商务中心 | `pages/subpackage/business-center/index` | 分组 `root: ['ADMIN']`；页内 `guardAdmin` 再校验 |
| 企业管理 › 顶部版本卡 | 同上 | `ADMIN` |

页内再进：席位管理 `seat`、服务商 / 商户 `seller-list?type=FACILITATOR｜DEFAULT`、退款管理 `refund-list`、企业列表 `shopall-list`（仅平台企业，判定取 `config/index.js` 的 `FB_SELLER_ID`）、店铺列表 `shop-seatlist?id=`（从企业列表点进）。

## 二 · 主屏 · 商务中心

**`info-shell` 两个页签：「商务中心」与「管理」。视图按 `getSellerInfo()`（`GET /sc/v1/sellers/{id}?append=wx_cp_statistics`）的 `type` 判断，支持下拉刷新（强制重取企业信息）。**

![fig:ui-biz-01]

{cols: 20% 44% auto}

| 区域 | 画面 | 数据 |
|---|---|---|
| **头部** | 橙色自定义头（`info-shell` 默认 `theme="sub"`）+ 白色返回箭头 + 标题「商务中心」；头卡默认图标 +「商务中心 · 管理人员权限和数据范围」；无「创建一个…」 | 常量 |
| **商务统计数据**（服务商视图） | 卡头（平台企业带箭头）；服务商 · 商家 · 门店 · 席位四格，大号数字，名称后带小箭头 | `sellers?type=FACILITATOR` / `type=DEFAULT` 的 `total`（非平台企业带 `facilitatorId`）、`seller.shopCount`、`coupons?moldId=-` 的 `total` |
| **互通账号到期卡**（企业版视图） | 「企业互通账号7天过期数：N」，右侧红字「查看详情」+ 箭头 | `sellers/{sellerId}/accounts?type=WX_CP`，区间 [现在, 现在+7天] 的 `total` |
| **金卡** | 金色渐变卡：徽章图 +「VIP服务商」或「企业版」+「{日期} 到期」；白色内卡：企业名 + 授权区域（服务商）/ 组织ID（企业版）+「续费」按钮 | 两种视图到期日都取 `metadata.verified_end_time`（秒级时间戳自动换算，`YYYY-MM-DD`）；授权区域解析 `metadata.location` |
| **商务数据统计** | 灰底三格：账户余额（「—」）、授权席位、空闲席位 | 余额无接口（B1）；`coupons .total`、`coupons?status=NORMAL .total` |
| **折线** | `chart-options`「数据指标」：新增门店 / 门店总数；`line-chart` 单序列，序列名与标签一致；无数据时「暂无门店数据」，加载中「加载中…」 | `POST sellers/{id}/vinci_seller_shop_count_stat/statistics {dateType:7}` 的 `month` 与 `shopcount / totalshopcount` |
| **管理页签** | 无头卡；`menu-group`（cards）四组：商户管理（账户管理、席位管理 + 「已购席位 N 个」）· 订单管理（订单管理、发票管理）· 结算管理（退款管理、提现管理）· 企业互通账号（互通账号管理） | 常量；N = 授权席位数，取到前「—」 |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 服务商 / 商家 格 | `seller-list?type=FACILITATOR` / `seller-list?type=DEFAULT` |
| 门店 格 | `subpages/shop/shop-list/index?sellerId=` |
| 席位 格 / 席位管理 | `seat` |
| 「商务统计数据」卡头 | 仅平台企业进 `shopall-list`，其他企业无箭头、无反应 |
| 订单管理 | `pages/subpackage/transaction/new-list/index` |
| 退款管理 | `refund-list` |
| 金卡、续费、到期卡、账户 / 发票 / 提现 / 互通账号管理 | 弹「提示 · 此功能正在开发中，敬请期待」（A25） |
| 切数据指标 | 只换序列，不重新请求 |

## 三 · 关键状态

![fig:ui-biz-02]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 企业信息到达前显示两张骨架卡（统计卡 + 金卡）；统计数字取到前「—」 |
| 企业信息失败 | 卡内 `empty` 错误态「企业信息加载失败」，可重试 |
| 统计 / 折线失败 | 对应数字「—」；折线显示「暂无门店数据」 |
| 切换指标 | 标签切到「门店总数」，折线换成累计值 |
| 无权限 | 非管理员 `guardAdmin` 弹「仅管理员可使用该功能」并返回 |

## 四 · 席位管理 · `seat`

![fig:ui-biz-03]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | 白色「席位管理」 |
| 页签 | 公共 `tabs`（吸顶）：服务商企业看到 席位 / 服务商 / 普通商户；其他企业只有「席位」，此时不显示页签条 |
| 服务商 / 普通商户页签 | 本分包组件 `seller-list-view`（card 模式），切到时才首次加载 |
| 搜索卡 | `search-bar`「请输入名称」；`chart-options`「席位状态」全部 / 已使用 / 空闲；「现有席位N个」 |
| 席位卡 | 门店名（无则「未使用」）+ 右侧状态「空闲」（`NORMAL` 且无门店）或「已使用」；code、门店、来源、激活时间、到期时间；右侧灰字创建时间 |
| 分页 | `paged-list` 行为，每页 20；触底加载，下拉刷新当前页签；底部「加载中… / 没有更多了」 |
| 空 / 失败 | 「暂无席位」，搜索无结果「没有匹配的席位」；失败 `empty` 错误态可重试 |

## 五 · 服务商 / 商户 · `seller-list?type=`

![fig:ui-biz-04]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | `type=FACILITATOR`「服务商」/ `type=DEFAULT`「商户」 |
| 搜索卡 | `search-bar`「请输入名称」；「现有服务商N家」/「现有商户N家」 |
| 卡片 | 名称；「服务商id / 商家id」、签约商户（`myFacilitator.name`，无则「—」）、签约时间（`corpStatisticsVo.authTime`）；右侧灰字创建时间 |
| 底栏 | 无 |
| 点卡片 | 无反应（A27） |
| 分页 / 空 | 每页 20 正常递增；「暂无数据」，搜索无结果「没有匹配的企业」 |

## 六 · 退款管理 · `refund-list`

![fig:ui-biz-05]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 搜索卡 | `search-bar`「请输入名称」；`chart-options`「退款状态」全部 / 审核中 / 同意退款 / 拒绝退款；「现有退款N个」 |
| 卡片 | 标题 + 状态色字（`PUBLISHED` 同意退款 / `TRASHED` 拒绝退款 / 其他 审核中）；退款申请、买家名称（`creator.nickName`，无则「—」）、申请时间；没有金额 |
| 点卡片 | 弹「开发中」（A26） |
| 空 | 「暂无退款申请」，搜索无结果「没有匹配的退款申请」 |
| 数据 | `contents?type=REFUND_REQUEST`，审核中按 `status=UNPUBLISHED` 筛 |

## 七 · 企业列表与店铺列表（平台企业）

![fig:ui-biz-06]

### 企业列表 · `shopall-list`

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 进页 | 非平台企业弹「仅平台企业可查看企业列表」后返回 |
| 页签 | 吸顶 `tabs`：服务商 / 普通商户 / 全部门店（「全部门店」为不限类型的企业列表） |
| 搜索 + 排序 | `seller-list-view`（row 模式）：「请输入名称」+ 漏斗图标，弹 `wx.showActionSheet`；服务商：按添加时间 / 客户数 / 伙伴数排序；普通商户：按添加时间 / 门店数 / 客户总数 / 昨日新增 / 7日新增排序；全部门店为两者合集；当前项带「↓」 |
| 服务商行 | 方形头像、名称 + 行业标签；名称、伙伴数、客户数、添加时间（到秒） |
| 普通商户行 | 头像、名称 + 行业标签；描述、昨日新增、7日新增、现有门店、客户总数、添加时间 |
| 点行 | `shop-seatlist?id=` |

### 店铺列表 · `shop-seatlist?id=`

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | 「店铺列表」 |
| 筛选卡 | 有区域数据时出现：「筛选类型」城市 / 战区 / 自定义 + 三列格子（名称 + 门店数，按数量降序）；点格子筛选，再点取消 |
| 搜索卡 | `search-bar`「请输入门店名称」+ 门店类型 `picker`（全部类型、餐饮店铺…招聘店铺）；「现有门店N家」 |
| 卡片 | 店名 + 门店类型角标；右侧有效期「正常 / 已到期」（`cert.endTime` 按时间戳比较）；带编码的标签；灰底块：激活时间、到期时间、所属企业 |
| 底栏 | 无 |
| 点店铺 | 门店详情 `subpages/shop/shop-detail/index?id=&fixSellerId=`（门店节点） |
| 空 | 「暂无门店」，有筛选时「没有匹配的门店」 |

## 八 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 企业管理的版本卡没有点击事件 | 版本卡点进商务中心（见 [企业管理 原型](../01-enterprise/ent-prototype.md)） |
| InfoPage 橙色头只有返回箭头 | 保持橙色（`info-shell` 默认），头部加标题「商务中心」 |
| 视图依据存储 `initApp` 解析，缺失时 `JSON.parse` 抛错，画面停在空值 | 读 `sellers/{id}` 的 `type` 与 `metadata`（D4）；失败显示「企业信息加载失败」与重试 |
| 首屏无加载提示，先渲染 `undefined` 与空的金卡 | 企业信息到前显示卡片骨架，到后一次渲染 |
| 到期数在企业信息取到前就发，且 `qwExpireGte=今天 > qwExpireLte=7天前` 区间颠倒 | 取到企业后再请求，区间 [现在, 现在+7天] |
| 服务商到期日取 `modifiedTime` | 取 `metadata.verified_end_time`（秒级时间戳换算毫秒） |
| 「账户余额」写死 `-` | 同位置显示「—」，接口确定前不接（B1） |
| 数据指标标签写「门店」，序列名写「席位」；默认 x 轴近 7 天全 0 | 单序列，序列名与标签一致；无数据显示「暂无门店数据」 |
| 进页另发 license、门店 / 员工 / 标签计数、客户统计等不展示的请求 | 不发 |
| 续费、金卡、查看详情、账户 / 发票 / 提现 / 互通账号管理点击无反应 | 统一弹「此功能正在开发中，敬请期待」 |
| 席位页裁剪页签后按下标渲染：非服务商只剩「普通商户」页签，内容却是席位 | 按 key 渲染；只有一个页签时隐藏页签条 |
| 固定页签压住第一张卡（筛选卡缺席时） | 吸顶 `tabs` 占位，内容从页签下开始 |
| 席位 / 服务商 / 商户 / 退款页带门店类型与标签下拉、写死「正常 / 未使用」格子与筛选卡、「新增门店 / 批量操作」底栏（拷贝遗留） | 去掉；席位按 全部 / 已使用 / 空闲、退款按状态筛选 |
| 卡片右侧状态读不存在的 `statusName`，恒为空 | 席位显示 已使用 / 空闲，企业卡不显示状态 |
| serviceshop、shoplist 两套页面；服务商 `pageNum` 写死 1 | 合并为 `seller-list?type=`（共用组件 `seller-list-view`），正常分页 |
| 列表空状态只有公共「暂无数据」，无失败态、无「没有更多」 | 按场景文案的空状态、错误态可重试、「没有更多了」 |
| 退款行跳未注册的退款详情页 | 弹「开发中」 |
| 「商务统计数据」标题只对页面里写死 ID 的企业可点；企业列表页本身不校验 | 平台企业判定集中在 `services/biz.js` 的 `isPlatform`（`config` 常量，D4）；企业列表进页再校验，非平台企业提示后返回 |
| 企业列表「全部门店」复用客户模块成员列表组件 | 同一 `seller-list-view` 不限类型，排序项合集 |
| 店铺列表 `role` 参数、「新增门店 / 批量操作」底栏 | 去掉 `role`；跨企业列表不提供底栏 |
| 店铺列表点店铺后改导航标题 | 进门店详情 `shop-detail?id=&fixSellerId=` |
| 店铺有效期用格式化字符串比较；另发 `cc/device` 不展示 | 时间戳比较；不发 |
| 列表分页游标是模块级变量，`isRequest` 失败不复位 | `paged-list` 行为，状态在页面 / 组件实例，失败复位 |

## 九 · 与实际运行的差距

本页按新版源码还原，尚未与企业微信中实际运行逐屏核对。待真机确认：`verified_end_time` 的单位与两种视图是否都有值；退款「审核中」按 `UNPUBLISHED` 筛是否与后端一致；店铺列表区域格子是否出现取决于 `shops/count` 返回。老版的 `initApp` 空值、到期数区间颠倒、服务商列表重复第一页等问题已在新版修掉（见第八节）。

## 十 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| D4 | [[待确认: `seller.metadata.initApp` 结构；商务中心能否改读 `sellers/{id}` 的 `type` / `verified_end_time`；席位价格与购买入口。建议默认：改读 `sellers/{id}`，本期无购买]] |
| B1 | [[待确认: 账户余额接哪个接口。建议默认：接口确定前隐藏]] |
| A25 | [[待确认: 续费、账户、发票、提现、互通账号管理是否接支付或外链。建议默认：本期弹「开发中」]] |
| A26 | [[待确认: 退款是否需要详情页与同意 / 拒绝操作、是否有金额字段。建议默认：本期只读列表]] |
| D15 | [[待确认: 席位「已使用」的筛选条件（空闲 = `status:NORMAL`，已使用对应哪个状态）。建议默认：已使用 = 非 `NORMAL` 且已绑定门店；新版现按 `status=CONSUMED` 筛]] |
| A27 | [[待确认: 服务商 / 商户卡片是否进企业详情。建议默认：本期不跳]] |
