---
title: 商务中心 原型
subtitle: 商务中心（商务中心 | 管理）· 席位管理 · 服务商 / 商户 · 退款管理 · 企业列表 · 店铺列表 · 6 个原生页 · 15 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/pages/customer/shopAll/components/seller-list/index.tsx, docs/design/_legacy/40-enterprise/ent-prototype.md, docs/design/_mockups/04-business/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab ›「管理和安全」› 商务中心（仅 `ADMIN`）。原版企业管理的版本卡没有点击事件，不进这里。
> **② 主屏** —— InfoPage：橙色自定义头只有返回箭头，「商务中心 · 管理人员权限和数据范围」；按 `initApp` 解析出的企业类型分服务商视图（四格统计 + VIP服务商卡）与企业版视图（互通账号到期卡 + 企业版卡），下接商务数据统计与折线；底部「商务中心 | 管理」页签。
> **③ 关键状态** —— 没有加载提示，首屏先按企业版分支渲染出 `undefined` 与空值；续费、查看详情、账户 / 发票 / 提现 / 互通账号点击无反应；列表空状态为公共「暂无数据」。
> **④ 原样画出的问题** —— 席位 / 服务商 / 商户 / 退款 / 店铺页都带着从门店列表拷来的门店类型与标签下拉、「新增门店 / 批量操作」底栏；席位页非服务商只剩「普通商户」页签却显示席位；退款行跳未注册页。重构怎么改见第八节。
> **⑤ 现状** —— 高保真原型按当前源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/04-business/index.html`。结构见 [商务中心 架构](biz-architecture.md)。

## 一 · 入口与位置

{cols: 34% 40% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab ›「管理和安全」› 商务中心 | `pages/subpackage/business-center/index` | 分组 `root: ['ADMIN']` |

页内再进：席位管理 `seat`、服务商 `serviceshop`、商户 `shoplist`、退款管理 `refund-list`、企业列表 `shopall-list`（仅一个写死的平台企业 ID）、店铺列表 `shop-seatlist`（从企业列表点进）。

## 二 · 主屏 · 商务中心

**InfoPage 的两个 children 分别是「商务中心」与「管理」页签的内容。视图按 `getSellerInfo().initApp` 解析出的 `account.seller.type` 判断。**

![fig:ui-biz-01]

{cols: 20% 44% auto}

| 区域 | 画面 | 数据 |
|---|---|---|
| **头部** | `navigationStyle: custom`，橙色 `#ff7007` 自定义头只有白色返回箭头；页签头「商务中心 · 管理人员权限和数据范围」；无「创建一个…」功能卡 | InfoPage `tabList[0]` |
| **商务统计数据**（服务商视图） | 标题 + 箭头；服务商 · 商家 · 门店 · 席位四格，大号数字，名称后带箭头 | `sellers?type=FACILITATOR .total`、`type=DEFAULT .total`、`seller.shopCount`、`coupons?moldId=- .total` |
| **互通账号到期卡**（企业版视图） | AtCardX：「企业互通账号7天过期数：N」，右侧红字「查看详情」+ 箭头，整卡无事件 | `seller.dueList`，`qwExpireGte=今天0点`、`qwExpireLte=7天前`（区间颠倒） |
| **金卡** | 金色渐变卡：徽章图 +「VIP服务商」或「企业版」+ 到期时间；白色内卡：企业名 + 授权区域（服务商）/ 组织ID（企业版）+「续费」按钮 | 服务商到期取 `modifiedTime`（`YYYY-mm-dd HH:MM`）；企业版取 `metadata.verified_end_time`（`YYYY-mm-dd`） |
| **商务数据统计** | 灰底三格：账户余额（写死 `-`）、授权席位、空闲席位 | `coupons .total`、`coupons?status=NORMAL .total` |
| **折线** | 「数据指标」标签：新增门店 / 门店总数；紫色平滑面积折线 | 默认 x 为近 7 天、全 0；返回后换成 `vinci_seller_shop_count_stat {dateType:7}` 的 `month` 与 `shopcount / totalshopcount` |
| **管理页签** | 无页签头；分组标题 + 白卡行（图标、名称、说明、箭头）：商户管理（账户管理、席位管理 + 红字「已购席位 N 个」）· 订单管理（订单管理、发票管理）· 结算管理（退款管理、提现管理）· 企业互通账号（互通账号管理） | 常量；N = 授权席位数 |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 服务商 / 商家 格 | `serviceshop` / `shoplist` |
| 门店 格 | `subpages/shop/shop-list/index?sellerId=` |
| 席位 格 / 席位管理 | `seat` |
| 「商务统计数据」标题 | 仅 `sellerInfo.id` 等于写死的平台企业 ID 时进 `shopall-list`，其他企业无反应 |
| 订单管理 | `transaction/new-list` |
| 退款管理 | `refund-list` |
| 金卡、续费、到期卡、账户 / 发票 / 提现 / 互通账号管理 | 无反应（`navigateTo({url:''})` 或无事件） |
| 切数据指标 | 只换 y 字段，不重新请求；序列名仍是「新增席位 / 席位总数」 |

## 三 · 关键状态

![fig:ui-biz-02]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 首屏瞬间 | 无加载提示；`sellerInfo` 为空对象，先走企业版分支：「企业互通账号7天过期数：undefined」、金卡只剩「到期」与「组织ID：」、授权 / 空闲席位为空，折线为默认近 7 天全 0 |
| `initApp` 缺失 | `JSON.parse` 抛错，`sellerInfo` 停在空对象，画面停在首屏瞬间的样子 |
| 切换指标 | 标签切到「门店总数」，折线换成累计值 |
| 进页请求 | 另发 `shop / staffs / tags` 计数、`license.codeListInfoBySeller`、客户统计等，结果不展示 |

## 四 · 席位管理 · `seat`

![fig:ui-biz-03]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | 白色「席位管理」 |
| 页签 | `position: fixed` 的 AtTabs，左对齐粗体：服务商企业管理员看到 席位 / 服务商 / 普通商户；`DEFAULT` 企业或非 `ADMIN` 时裁掉前两个，只剩「普通商户」，但按下标 0 渲染的仍是席位列表 |
| 服务商 / 普通商户页签 | 分别渲染 `taro-base` 的 `serviceshoplist` 与 `shoplist` 组件 |
| 筛选卡 | 统计接口有数据时出现：「筛选类型」阶段 / 来源 / 状态 / 我的 / 级；三列格子写死「正常 / 未使用」。没有时第一张卡顶在固定页签下 |
| 搜索卡 | 搜索框「请输入名称」；「全部类型 / 不限标签」两个门店下拉；「现有席位N个」 |
| 席位卡 | 门店名（无则「未使用」）+ 右侧状态（`statusName`，接口无此字段，为空）；code、门店、来源、激活时间、到期时间；右侧灰字创建时间 |
| 底栏 | 固定 AtTabBar「新增门店 / 批量操作」；批量模式卡片左侧出现圆形勾选，选中后上方「全选 已选择 N 条数据 取消选择」，底栏换为 编辑标签 / 批量编辑门店号 / 批量设置欢迎语 / 更多 / 取消编辑 |
| 分页 | 进页 `showLoading「加载中」`；触底加载，下拉刷新 |
| 空 | 卡内 40vh 区域放公共 Empty「暂无数据」 |

## 五 · 服务商 / 商户 · `serviceshop` · `shoplist`

![fig:ui-biz-04]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | 「服务商」/「商户」 |
| 筛选卡 | 统计接口有数据时出现：「筛选类型」城市 / 战区 / 自定义；三列格子显示名称 + 门店数，点格子进门店列表 `subpages/shop/shop-list` |
| 搜索卡 | 搜索框 + 门店类型 / 标签下拉；「现有服务商N家」/「现有商户N家」 |
| 卡片 | 名称 + 状态（为空）；「服务商id / 商家id」、签约商户（`myFacilitator.name`，无则 `-`）、签约时间（`corpStatisticsVo.authTime`）；右侧灰字创建时间 |
| 底栏 | 无 |
| 点卡片 | 无反应 |
| 分页 | 服务商页 `pageNum` 写死 1，触底重复第一页；商户页正常递增 |

## 六 · 退款管理 · `refund-list`

![fig:ui-biz-05]

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 搜索卡 | 无筛选卡；搜索框 + 门店类型 / 标签下拉；「现有退款N个」 |
| 卡片 | 标题 + 状态（`PUBLISHED` 同意退款 / `TRASHED` 拒绝退款 / 其他 审核中）；退款申请、买家名称（`creator.nickName`，无则 `-`）、申请时间；没有金额 |
| 点卡片 | 跳 `business-center/refund-detail`，该页未在 `app.config` 注册，无反应 |
| 空 | 「现有退款0个」+ 公共 Empty「暂无数据」 |

## 七 · 企业列表与店铺列表（平台企业）

![fig:ui-biz-06]

### 企业列表 · `shopall-list`

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 页签 | 固定 AtTabs：服务商 / 普通商户 / 全部门店；`DEFAULT` 企业或非 `ADMIN` 只剩「全部门店」 |
| 搜索 + 排序 | 「请输入名称」+ 漏斗图标，弹 ActionSheet；服务商：按添加时间 / 客户数 / 伙伴数排序；普通商户：按添加时间 / 门店数 / 客户总数 / 昨日新增 / 7日新增排序；当前项带箭头 |
| 服务商行 | 方形头像、名称 + 行业标签（橙色）；名称、伙伴数、客户数、添加时间（到秒） |
| 普通商户行 | 头像、名称 + 行业标签（青色）；描述、昨日新增、7日新增、现有门店、客户总数、添加时间 |
| 全部门店 | 复用客户模块的成员列表组件 |
| 点行 | `shop-seatlist?id=&role=FACILITATOR` |

### 店铺列表 · `shop-seatlist`

{cols: 22% auto}

| 项 | 画面 |
|---|---|
| 导航栏 | 固定「店铺列表」（点店铺时才改标题） |
| 筛选卡 | 城市 / 战区 / 自定义 + 格子 |
| 搜索卡 | 搜索 + 门店类型 / 标签下拉；「现有门店N家」 |
| 卡片 | 店名 + 橙色门店类型角标；右侧有效期「正常 / 已到期」（`cert.endTime` 与当前时间按格式化字符串比较）；带编码的标签；灰底块：激活时间、到期时间、所属企业 |
| 底栏 | 「新增门店 / 批量操作」 |
| 点店铺 | 门店详情 / 编辑（门店节点） |

## 八 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 企业管理的版本卡没有点击事件 | 版本卡点进商务中心（见 [企业管理 原型](../01-enterprise/ent-prototype.md)） |
| 视图依据存储 `initApp` 解析，缺失时 `JSON.parse` 抛错，画面停在空值 | 读 `sellers/{id}` 的 `type` 与 `metadata`（D4 建议默认）；失败显示空状态与重试 |
| 首屏无加载提示，先渲染 `undefined` 与空的金卡 | 企业信息到前显示卡片骨架，到后一次渲染 |
| 到期数在企业信息取到前就发，且 `qwExpireGte=今天 > qwExpireLte=7天前` 区间颠倒 | 取到企业后再请求，区间 [现在, 现在+7天] |
| 服务商到期日取 `modifiedTime` | 取 `metadata.verified_end_time` |
| 「账户余额」写死 `-` | 不显示 |
| 数据指标标签写「门店」，序列名写「席位」 | 序列名与标签一致 |
| 进页另发 license、门店 / 员工 / 标签计数、客户统计等不展示的请求 | 不发 |
| 续费、金卡、查看详情、账户 / 发票 / 提现 / 互通账号管理点击无反应 | 统一弹「此功能正在开发中，敬请期待」 |
| 席位页裁剪页签后按下标渲染：非服务商只剩「普通商户」页签，内容却是席位 | 按 key 渲染；只有一个页签时隐藏页签条 |
| 固定页签压住第一张卡（筛选卡缺席时） | 页签占位，内容从页签下开始 |
| 席位 / 服务商 / 商户 / 退款页带门店类型与标签下拉、写死「正常 / 未使用」格子、「新增门店 / 批量操作」底栏（拷贝遗留） | 去掉；席位按 全部 / 已使用 / 空闲、退款按状态筛选 |
| 卡片右侧状态读不存在的 `statusName`，恒为空 | 席位显示 已使用 / 空闲，企业不显示状态 |
| serviceshop、shoplist 两套页面；服务商 `pageNum` 写死 1 | 合并为 `seller-list?type=`，正常分页 |
| 退款行跳未注册的退款详情页 | 弹「开发中」 |
| 「商务统计数据」标题只对写死 ID 的企业可点 | 平台企业判定改为配置或企业属性（D4） |
| 店铺有效期用格式化字符串比较；另发 `cc/device` 不展示 | 时间戳比较；不发 |
| 列表分页游标是模块级变量，`isRequest` 失败不复位 | 页面实例字段，失败复位 |

## 九 · 与实际运行的差距

本页按源码还原，尚未与企业微信中实际运行逐屏核对。源码推断的疑点：`initApp` 缺失时整页停在首屏空值；企业版到期数因区间颠倒可能恒为 0；服务商列表触底重复第一页；席位页非服务商时页签名与内容不符；筛选卡是否出现取决于统计接口返回。

## 十 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| D4 | [[待确认: `seller.metadata.initApp` 结构；商务中心能否改读 `sellers/{id}` 的 `type` / `verified_end_time`；席位价格与购买入口。建议默认：改读 `sellers/{id}`，本期无购买]] |
| B1 | [[待确认: 账户余额接哪个接口。建议默认：接口确定前隐藏]] |
| A25 | [[待确认: 续费、账户、发票、提现、互通账号管理是否接支付或外链。建议默认：本期弹「开发中」]] |
| A26 | [[待确认: 退款是否需要详情页与同意 / 拒绝操作、是否有金额字段。建议默认：本期只读列表]] |
| D15 | [[待确认: 席位「已使用」的筛选条件（空闲 = `status:NORMAL`，已使用对应哪个状态）。建议默认：已使用 = 非 `NORMAL` 且已绑定门店]] |
| A27 | [[待确认: 服务商 / 商户卡片是否进企业详情。建议默认：本期不跳]] |
