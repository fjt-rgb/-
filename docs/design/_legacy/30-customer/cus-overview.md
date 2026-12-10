---
title: 客户 · 总览
subtitle: 企微外部联系人与客户群的统一入口 · 客户 tab（内嵌组件）+ 管理›线上客户网络›客户（subpages/customer）+ 群/员工/订单/兑换券/商城等附属页 · 只写 newVersion
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/customer/customer-list/index.tsx, src/pages/tool/index.tsx, src/main/index/index.tsx, src/app.config.ts, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/pages/subpackage/market/market-list/index.tsx, src/pages/me/index.tsx, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/seller-detail/index.tsx]
---

> **一分钟读懂**
> **① 这是什么** —— 企业微信小程序里"客户"相关的全部页面：企微好友（外部联系人）列表与画像、跟进记录、客户字段、客户群（外部群）列表/分组/详情、客户群模板与群发、服务商/普通商户（企业）列表与详情；外加普通微信里的商城、订单、兑换券。
> **② 给谁用** —— 企业微信内的员工：ADMIN 看全企业客户、服务商/普通商户；其他职位只看自己添加的好友。普通微信用户只进商城/我的。
> **③ 从哪进** —— 企微内：自绘 TabBar「客户」（内嵌 `taro-base` 客户列表组件）与「管理 › 线上客户网络 › 客户」（`/subpages/customer/index`，ADMIN/AREA_MANAGER/MANAGER 可见）。普通微信：启动即 `market-list`。
> **④ 重构范围** —— 新版可达 27 个路由 + 1 个 tab 内嵌组件详写；重构后合并为 **22 个原生页 + 1 个 tab 组件**；老版本入口、孤儿页、注释掉的注册共 17 项列为排除（见台账四节）。
> **⑤ 读完去哪** —— 页面/接口/数据合同看 [cus-architecture](cus-architecture.md)，逐页线框看 [cus-prototype](cus-prototype.md)，重构状态与风险看 [cus-implementation](cus-implementation.md)。

## 一 · 定位与用户

{cols: 18% auto}

| 项 | 说明 |
|---|---|
| **模块定位** | 品牌私域的"客户主数据"入口：企微外部联系人（`member`）+ 外部客户群（`activity type=GROUP_CHAT`）+ 下游企业（`seller`），以及非企微环境下的应用商城与支付 |
| **主要用户** | 企微员工（职位 `getStaffPosition()`：ADMIN / AREA_MANAGER / MANAGER / 其他）；普通微信访客（商城买家） |
| **身份前提** | 企微内需 `qw-accessToken`、`account`（含 `openId`、`seller.id`）；员工信息按 `wxUserids=openId, status=ON, wxCpStatus=1` 查 staffs |
| **新老版本** | 本模块页面本身不读 `manager-version`；新老差别只在入口：新版「管理」页用 `newList` 卡片（含「客户」），老版用 `moduleList`（含群聊列表/创群模板/裂变群模板/好友上限/批量加好友）。只重构新版入口 |
| **两套客户列表并存** | 原：tab「客户」用 `taro-base` 旧版 `UserList`（联系人总览 + 僵尸粉）→ 详情 `user-detail`；管理›客户 用 `subpages` 新版 `UserList`（类型/渠道/标签筛选 + 批量打标签）→ 详情 `user-detail-new`。重构：合并为一个 `customer-list` 组件（`scope=tab/manage`）和一个画像页 `user-detail`，两个入口都保留 |

## 二 · 全景图

```
企微启动 main/index ──isQy──▶ pages/page-tabBar  (自绘 TabBar)
   │                          ├─ 客户 tab ─▶ [内嵌] taro-base CustomerList
   │                          │     ├─ 服务商/普通商户 (仅 ADMIN 且本企业非 DEFAULT) ─▶ subpages/customer/seller-detail
   │                          │     └─ 企微好友 ─▶ subpages/customer/user-detail (旧画像)
   │                          └─ 管理 tab ─▶ newVersion 卡片「线上客户网络›客户」
   │                                         └─▶ subpages/customer/index (InfoPage: 客户|客户群|管理)
   │                                               ├─ 客户 ─▶ customer-list ─▶ user-detail-new ─┬─ customer-field
   │                                               │                                          ├─ follower-list
   │                                               │                                          ├─ customer-followup
   │                                               │                                          ├─ user-detail-event-list / -activity-list
   │                                               │                                          └─ clientele?actorId (该客户所在群)
   │                                               ├─ 客户群 ─▶ clientele ─▶ groupchat-detail ─▶ customer-base
   │                                               │          ├─ inspection-template-list ─▶ customer-edit
   │                                               │          └─ groupchat-template-list ─▶ groupchat-template-edit
   │                                               └─ 管理 ─▶ clientele-group-list ─▶ (二级) ─▶ clientele-select-list
   │                                                          + 标签/类型 (跨模块 tag、compon)
   │   其它模块进入本模块: shop/poi/ip ─▶ groupchat-list(门店群配置) / groupchat-detail(群画像) / employee-list / customer-limit
普通微信 main/index ──!isQy──▶ market/market-list ◀─TabBar─▶ pages/me ─▶ order-list / coupon-list
                                   product-detail(60 模块) ─▶ market/market-pay ─▶ success
```

**读图要点**

1. 同一个"客户"概念有两条链：tab 链（旧组件、旧画像 `user-detail`，其中"编辑信息/跟进团队/跟进"指向未注册路由，是死链）与管理链（新列表、新画像 `user-detail-new`，可用）。重构后两链汇到同一个列表组件与画像页，死链改指 `subpages/customer/*`。
2. 客户群数据其实是 `activity`（type=`GROUP_CHAT`）：列表/详情走 `sc v2 activities`，但"客户群分组"页与"选择客户群"页走 `mc v1 activities`，两套服务前缀不同。
3. 普通微信分支与企微分支在 `main/index` 一分为二；商城页面在两边共用，但按 `isQy()` 改变顶栏、查询参数、表单与支付校验。

## 三 · 核心能力

{cols: 18% 42% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| **客户总览** | 企业客户总数、今日/昨日/7日/30日新增（含"飞冰"口径）、客户类型入口、最新动态 | `subpages/customer/index`（客户页） |
| **客户列表与筛选** | 按客户类型/添加渠道/标签/姓名搜索；排序；批量编辑客户标签；一键企微聊天、写跟进 | `subpages/customer/customer-list`、tab 内嵌 `UserList` |
| **客户画像** | 头像、备注、所属客服切换、客服数、30 天订单金额、客户标签、所在群、活动、卡券、跟进记录、二维码 | `user-detail-new`、`user-detail`（tab 链） |
| **客户运营动作** | 跟进记录/计划、客户字段编辑、前往单聊、服务群（打开或新建企微群聊）、删除客户 | `customer-followup`、`customer-field`、`user-detail-new` 设置页 |
| **客户群管理** | 群总数/本月新增、新增趋势图、群列表（按分组筛）、关联门店、群成员、群公告、群动态 | `subpages/customer/index`（客户群页）、`clientele`、`groupchat-detail`、`customer-base` |
| **客户群分组** | 建/改/删分组，向分组添加/移除客户群 | `clientele-group-list`、`clientele-select-list` |
| **客户群模板与群发** | 建群预设客服模板（供"服务群"建群用）；群发列表与"设置群发"表单（发布不落库） | `groupchat-template-*`、`inspection-template-list`、`customer-edit` |
| **企业（商户）视图** | 服务商/普通商户列表；商户详情（商家数据、门店数据图表、门店排行、版本开关） | tab 内嵌 `SellerList`、`seller-detail` |
| **附属页（被其他模块调用）** | 门店群配置、群画像、员工选择、好友上限 | `groupchat-list`、`groupchat/groupchat-detail`、`employee-list`、`customer-limit` |
| **普通微信商城** | 品牌介绍内容卡片 + 详情抽屉；我的订单、我的兑换券；产品购买与微信支付 | `market-list`、`order-list`、`coupon-list`、`market-pay` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| **店员看自己的新好友并写跟进** | 客户 tab → 企微好友 → 近 30 日列表（非 ADMIN 只看 `staffWxUserid=自己`）→ 点客户进 `user-detail` 旧画像 → 查看行为轨迹等浮层 |
| **管理员按类型找客户并聊天** | 管理 › 客户 → 客户页「客户类型」某项 → `customer-list?type=…` 自动选中该类型 → 卡片「聊天」调 `wx.qy.openEnterpriseChat` |
| **为客户建服务群** | `user-detail-new` → 设置 › 服务群聊 → 非好友提示；无绑定群则弹"是否创建" → 填群名、选预设模板或自定义客服（≥2 人）→ `openEnterpriseChat(groupName, externalUserId, userIds)` → 成功后写字段 `serviceChatId` |
| **把客户群归到分组** | 管理 › 客户 › 管理 › 客户群分组管理 → 添加分组 → 进分组 → 添加客户群 → 在 `clientele-select-list` 点「加客户群」→ 回到分组页逐个 `activity.put(catalogs)` |
| **普通微信用户买软件** | 启动进商城 → 产品详情（60 模块）→ `market-pay` 填联系人/地址/公司 → 订阅消息 → 下单 → 汇付支付 → `requestPayment` → `success` |

## 五 · 与其它模块的分工

{cols: 18% 40% auto}

| 模块 | 本模块用它什么 | 它用本模块什么 |
|---|---|---|
| **00 应用壳** | 启动分流、自绘 TabBar、请求层、`account`/token 存储 | 客户 tab 的内嵌组件 |
| **01 公共组件** | InfoPage、Filter、Table、TagSelector、CustomGridChecked、EchartsOptions、CustomEcharts、Trends、ContactPlugin、Empty、LookBtn、DocHeader、Card、BottomBtnGroup、TabBar | — |
| **标签（归属待 00/01 决定）** | `/compon/tag/tag-select-list`、`/pages/subpackage/tag/tag-group-list`（客户标签、客户群标签） | — |
| **10 首页与数据** | `taro-base/pages/data/components/page-corp`（商户详情"数据"tab） | `pages/index/me` → `order-list?type=corp`、`coupon-list` |
| **20 互联** | — | `connect-*` 页 → `seller-detail`；`connect-clue` → `user-detail` |
| **40 企业/门店** | `shop-select-list`、`shop-select-configuration`、`shop-list_1`（门店排行）、`shop-info`、`definedtag-info` | `shop-detail`/`shop-edit`/`poi-*` → `groupchat-list`、`employee-list`、`customer-list?shopId=`、`clientele-select-list` |
| **50 任务** | `task` footprints（群动态 `targetType=task_v2`） | `task-data-detail` → `user-detail` |
| **60 商品/交易** | — | `product-detail` → `market-pay` |
| **70 门店号/设备** | — | `ip/index` → `customer-limit`；`ip-detail` → `groupchat/groupchat-detail`、`employee-list`、`user-detail-new` |
| **80/90 内容、日历、客诉** | `compon/list/trends-list`、`compon/list/template-list` | 日历人群、客诉 → `user-detail?eid=&uid=&quick=true` |

## 六 · 待确认与规划

只列产品/业务口径（全文见原型第七节 Q1–Q7）；死链、口径错误等技术缺陷已按"原行为 → 重构后行为"写在原型第六节，两套客户列表/画像已定为合并。

- [[待确认: 占位指标（联系人总览、活跃客户群数、今日新增（飞冰）、共有群客户、画像活跃天数）接哪个统计接口。建议默认：接口确定前隐藏。]]
- [[待确认: 客户群群发是否接真实群发接口；tab 多选"删除/转让"是否实现。建议默认：都保留"功能开发中"提示。]]
- [[待确认: 旧画像独有的行为轨迹/扫码/成交/填表记录是否保留。建议默认：保留为合并画像"客户动态"入口。]]
- [[待确认: 侧边栏入口（`side`）是否仍在用。建议默认：保留解析，后台 URL 改指合并画像。]]
- [[规划: 普通微信分支（商城/订单/兑换券）与企微客户业务耦合很弱，原生版拆成独立分包。]]
