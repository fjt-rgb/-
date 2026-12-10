---
title: 客户 · 原型
subtitle: 新版可达 27 个路由 + 客户 tab 内嵌组件 · 逐页线框、区域、交互、状态、原生实现要点 · 重构处理（原行为 → 重构后行为）；重构后合并为 22 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/customer/customer-list/index.tsx, src/pages/tool/index.tsx, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/user-detail-new/manage-list/index.tsx, src/subpages/customer/customer-followup/index.tsx, src/subpages/customer/user-detail-event-list/index.tsx, src/subpages/customer/user-detail-activity-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/customer-limit/index.tsx, src/subpages/customer/inspection-template-list/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/subpages/customer/*/index.config.ts, src/pages/subpackage/groupchat/*/index.tsx, src/pages/subpackage/employee/employee-list/index.tsx, src/pages/subpackage/order/order-list/index.tsx, src/pages/subpackage/coupon/coupon-list/index.tsx, src/pages/subpackage/market/market-list/index.tsx, src/pages/subpackage/market/market-list/Header/index.tsx, src/pages/subpackage/market/market-pay/index.tsx, src/components/TabBar/index.tsx, src/pages/me/index.tsx, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/customer-list/components/user-list/index.tsx, taro-base/pages/customer/customer-list/components/seller-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/user-detail/components/manage-list/index.tsx, taro-base/pages/customer/customer-field/index.tsx, taro-base/pages/customer/follower-list/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, taro-base/pages/groupchat/groupchat-detail/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/filter/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— 企微：TabBar「客户」（内嵌组件，非路由）与 管理 › 线上客户网络 › 客户（`/subpages/customer/index`）；其它模块调用群配置/群画像/员工选择/好友上限。普通微信：启动直达商城。
> **② 主屏长什么样** —— 枢纽页是 InfoPage：橙色自绘头 + 信息头 + 卡片流 + 底部三页签（客户 · 客户群 · 管理）；列表页都是"搜索条 + 筛选 + 卡片"；画像页是头像信息卡 + 若干摘要卡 + 底部「客户/设置」页签。
> **③ 关键操作** —— 筛选客户、企微单聊、写跟进、编辑标签、建/开服务群、客户群分组、商城支付。
> **④ 公共与领域** —— 壳（InfoPage、Filter、Table、选择页 eventChannel）是公共的；客户/群/跟进/服务群是本模块领域。
> **⑤ 重构口径** —— 旧代码即需求：第二节线框/区域/交互描述**原界面行为**（需求来源）；死链、口径错、未 await、字段写错等缺陷不再问"照搬还是修"，第六节逐条写"原行为 → 重构后行为"；重复页合并方案在第四节。未拿到运行截图。

## 一 · 入口与位置

{cols: 30% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| TabBar「客户」 | 内嵌 `taro-base` CustomerList（2.1） | 企微内；所有职位可见 |
| 管理 › 线上客户网络 › 客户 | `/subpages/customer/index`（2.4） | `manager-version=newVersion`；职位 ADMIN/AREA_MANAGER/MANAGER |
| 门店详情/编辑、铺位详情 | `groupchat-list`（2.21）、`employee-list`（2.23）、`customer-list?shopId=`（2.5） | 40 模块 |
| 门店号首页 / 门店号详情 | `customer-limit`（2.19）/ `groupchat/groupchat-detail`（2.22）、`employee-list?searchValue=`、`user-detail-new` | 70 模块 |
| 互联、任务、日历、客诉 | `seller-detail`（2.3）、`user-detail`（2.2，含 `eid`/`uid`/`quick=true`） | 其他模块 |
| 普通微信启动 | `market-list`（2.26）→ TabBar → `pages/me` → `order-list`（2.24）/`coupon-list`（2.25） | `!isQy()` |
| 商品详情「购买」 | `market-pay`（2.27） | 60 模块 |

## 二 · 主屏

### 2.1 客户 tab · （内嵌组件，`pages/customer/customer-list` → `taro-base/pages/customer/customer-list`）

- **入口/参数**：page-tabBar 切到 key=`customer` 时渲染；外层 `marginTop: 12rpx`；无 query。
- **线框**

```
┌──────────────────────────────┐
│ [服务商] [普通商户] [企微好友] │ ← AtTabs；非 ADMIN 或本企业 DEFAULT 时只剩 [企微好友]
├──────────────────────────────┤
│ 🔍 请输入名称            ⇅    │ ← Filter
│ ┌ 联系人总览 ───────────────┐ │ (企微好友段)
│ │ 好友 0 | 流失好友 0 | 客户群 0│ │
│ │ 今日+0   今日+0     今日+0  │ │
│ └───────────────────────────┘ │
│ [近30日|近90日]  自定义 ▾      │
│ 联系人清单(N)  排序 筛选 多选 僵尸粉│
│ ○头像 姓名 @企业/微信            │
│       添加渠道                   │
│ …                                │
│ [删除] [转让]  (多选时)           │
├──────────────────────────────┤
│ 首页 · 互联 · 客户 · 数据 · 管理 │ ← 自绘 TabBar
└──────────────────────────────┘
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 顶部 tab | 服务商 → SellerList(type=FACILITATOR)；普通商户 → SellerList(type=DEFAULT)；企微好友 → UserList | AtTabs |
| 商户卡 | logo、`name||description`、行业标签 `metadata.corp_sub_industry||corp_industry`；服务商：伙伴数 `facilitatorSellerCount`、客户数 `defaultSellerCount`、添加时间；普通：昨日新增/7日新增/现有门店 `shopCount`/客户总数 `lxCustomerCount`、添加时间 | AtAvatar、AtTag |
| 联系人总览 | `baseStatis.*`——源码从未赋值，恒为 0 | 自建 |
| 时间段 | 近30日 `createdTimeGte=-30天`、近90日、自定义（日历区间≥1天） | AtSegmentedControl、AtFloatLayout+AtCalendar |
| 好友行 | 头像 `wxCpCustomer.avatar||user.avater`、`realName`、`@corpName??微信`（type=2 橙/否则绿）、`ADD_WAY[addWay]` | AtAvatar |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点商户 | `navigateTo /subpages/customer/seller-detail/index?id={id}&role=FACILITATOR`（两段都带 FACILITATOR） |
| 商户排序 | 服务商：添加时间/客户数/伙伴数；普通：添加时间/门店数/客户总数/昨日新增/7日新增 |
| 点好友 | `navigateTo /subpages/customer/user-detail/index?id={id}`；多选态则切换勾选 |
| 排序 | ActionSheet：添加时间 `createdTime`、修改时间 `modifiedTime`，同字段再点切换升降 |
| 筛选 | TagSelector 浮层 → `tagIds` |
| 僵尸粉 | 切换 `lost=1` 并强制按自己 `staffWxUserid`，排序切到 modifiedTime |
| 多选 → 删除/转让 | toast「敬请期待」（保留开发中行为） |
| 下拉/触底 | 刷新 / 下一页（20 条） |

- **状态**：加载 `showLoading('加载中')`；空 `Empty`；分页 `total<=list.length` 停止；错误无处理；非 ADMIN 不见商户段、只看自己好友。
- **原生实现要点**：tab 内容在 page-tabBar 同页渲染，用自定义组件 `customer-tab` 并把 `onPullDownRefresh/onReachBottom` 由页面转发给组件；AtTabs → 自建 tab 条；AtCalendar 区间选择需自建或用两次 `picker mode=date`。**重构**：企微好友段改用与 2.5 共用的 `customer-list` 组件（`scope=tab`：带时间段、僵尸粉；无类型网格与批量标签）；点好友进合并画像；商户行按实际 `type` 传 `role`；联系人总览原为占位（恒 0），接口待定前隐藏（第七节）。

### 2.2 客户画像（旧） · `subpages/customer/user-detail/index`

- **入口/参数**：tab 好友行、task/connect/日历/客诉。`id`（member id）或 `uid`(thirdUnionId)/`eid`(externalUserId，查不到再按 `metadataKey=new_eid`)；`side` 侧边栏模式；`quick=true` 自动打开建群浮层。
- **线框**

```
┌ ‹  客户画像 ──────────────────┐  自绘头
│ [头像+微信/企微角标] 名称 ›   [码]│
│ 备注名：xxx                      │
│ 所属客服：<姓名>      [切换客服] │
│ 客户全部客服数 ›   N个 / 共M个群聊│
│ 客户标签 ›  [tag][tag] / 该客服未设置标签│
│ 客户动态：行为轨迹›扫码记录›成交信息›│
│          跟进记录›填表记录›参与活动›拥有卡券›│
├──────────────────────────────┤
│        客户   |   管理          │ AtTabBar
└──────────────────────────────┘
管理页：跟进计划 › 跟进记录 › 编辑信息 › 前往聊天 › 服务群聊 ›
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 信息头 | 头像（member→scrm `avatar`）、角标 type==1 微信/否则企微、`wxCpCustomer.name||scrm.remark`、备注 `wxCpCustomerFollower.remark` | AtAvatar |
| 所属客服 | `contactPlugin(openid=staffSelcted)` | 插件 |
| 客服数 | `staffList.length`、`groupList.length` | — |
| 标签 | `/customer/c/get_tag` 扁平化 `tagName` | — |
| 动态浮层 | 7 个记录组件（行为轨迹/跟进记录 listV2；扫码 h5visitRecord；成交 tc orders `buyerId`；填表 detailV2；活动 participants；卡券 coupons） | AtFloatLayout |
| 客户码浮层 | `https://ercode.feibing.tech/connect-mobile/qrcode?page=pages/subpackage/customer/user-detail/index?id=` | Button share、保存相册 |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点名称（有 thirdUnionId） | `navigateTo /pages/subpackage/customer/customer-field/index…` → **未注册，跳转失败** |
| 切换客服 | 底部浮层列 `staffList`，选中重拉标签 |
| 客服数卡 | `/pages/subpackage/customer/follower-list/index` → **未注册** |
| 客户标签（当前客服=自己） | `/pages/subpackage/tag/tag-select-list`（source=third）→ `/customer/c/edit_tag` → 成功后 `tags.getList(ids)` 回显 |
| 动态项 | 打开对应记录浮层 |
| 管理 › 跟进计划/跟进记录 | `/pages/subpackage/customer/customer-followup/index?type=0|1` → **未注册** |
| 管理 › 编辑信息 | 同 customer-field → **未注册** |
| 管理 › 前往聊天 / 服务群聊 | 见架构 6.1（逻辑同 2.6 设置页） |
| 侧边栏（side） | 按当前外部联系人加载；若在群聊中 `redirectTo /pages/subpackage/groupchat/groupchat-detail?id=chatId` |

- **状态**：加载遮罩；客户既非 type1+unionId 也无 eid 时不拉 SCRM 数据；无客服显示「无相关绑定客服人员」；下拉刷新。
- **原生实现要点**：自绘头需 `navigationStyle: custom` 并按 `statusBarHeight` 留白。**重构**：本页与 2.6 合并为一个原生画像页 `subpages/customer/user-detail`（第四节），死链全部改指 subpages 对应页（第六节）；7 类记录浮层改为画像"客户动态"卡 + `record-list` 页。

### 2.3 商户详情 · `subpages/customer/seller-detail/index`（re-export `taro-base/pages/customer/seller-detail`）

- **入口/参数**：tab SellerList、connect 页；`id` 商户 id；`firstIndex/secondIndex/thirdIndex` 只改未使用的内部状态；`role`、`hide` 未读。
- **线框**

```
┌ ‹ ───────────────(青色 #13c2c2)┐
│ [logo] 名称(状态)            [码]│  ← 仅"商家""数据"页签有信息头
│ 描述  行业                       │
├──────────────────────────────┤
│ 商家页：商家数据›  客户数|门店数|员工数 │
│        商家门店数据› 门店总数|本月新增|活跃门店数│
│        [近7天|近30天|自定义] [新增门店|门店总数]│
│        ~~~~ 折线图 ~~~~               │
│        商家私域数据› (空)  商家动态› [任务执行|任务提醒](空)│
│ 门店页：ShopRankings                   │
│ 数据页：PageCorp（默认打开此页）        │
│ 设置页：飞冰星图版本总开关  [开关]      │
├──────────────────────────────┤
│  商家 | 门店 | 数据 | 设置            │
└──────────────────────────────┘
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 信息头 | `logo`、`(FACILITATOR? description||name : name)(statusName)`、描述行 | InfoPage |
| 商家数据 | `corpStatisticsVo.customerCount`、`shops.total`、`staffs.total` | — |
| 门店数据 | 门店总数、本月新增（`createdTimeGte=本月1日`）、"活跃门店数"=已发布门店数 `shopStatis.count` | — |
| 图表 | `vinci_seller_shop_count_stat {dateType:7}` → x=`month`，y=`shopcount|totalshopcount`；日期 tab 不影响请求 | CustomEcharts |
| 设置 | 开关 `metadata.qyVersion` | AtSwitch |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 | 非 ADMIN → `switchTab /pages/index/index`（失败，停留空页） |
| 商家数据卡 | `navigateTo` 自身（同 id，叠一层） |
| 自定义日期 | 日历浮层，≥1 天 |
| 开关 | `PUT /sellers/{id}/metadata/qyVersion` = 布尔 |
| 码 | InfoPage 二维码，page=`subpages/task/task-detail/index`（与商户无关） |

- **状态**：加载遮罩、下拉刷新；"商家私域数据/商家动态"恒为空态；触底仅打印日志。
- **原生实现要点**：InfoPage 做成通用 Component（slot 按页签切换）；"门店""数据"页签复用 60/10 模块组件。**重构**：非 ADMIN 进入提示无权限并返回；商家数据卡不再跳自身；日期区间参与图表请求；二维码指向本页（第六节）；设置页签去留见第七节。

### 2.4 客户枢纽 · `subpages/customer/index`

- **入口/参数**：管理 newList 卡片；无参数。每次 `onShow` 全量重拉。
- **线框**

```
┌ ‹ ───────────(橙 #ff7007)──────┐
│ [icon] 客户                        │
│ 品牌一站式管理客户多维度信息的统一入口…│
├──────────────────────────────┤
│ 企业全部客户数 ›   1234 个          │
│                    今日新增 12 位    │
│ 客户数据  企微总客户数 | 流失总客户数 | │
│          今日新增 | 今日新增(飞冰) - |  │
│          昨日新增 | 昨日(飞冰) | 7日 | 7日(飞冰)│
│          30日 | 30日(飞冰)             │
│ 客户类型  [logo] 团餐客户 ›  … (≤5) [查看全部]│
│ 客户基础  [客户标签]                   │
│ 最新动态  查看全部 ›  <Trends>          │
├──────────────────────────────┤
│   客户  |  客户群  |  管理            │
└──────────────────────────────┘
客户群页：企业全部客户群 › N个 / 共有群客户 M 位
         客户群数据 客户群总数|本月新增|活跃客户群数(写死26)
         [近7天|近30天|自定义] [社群新增|社群总数|社群留存|社群流失|留存总数|流失客户总数] 折线图
         常用工具 [客户群标签][客户群群发][客户群模板]
         最新动态 查看全部 ›
管理页：客户类型管理 › 客户标签管理 › 客户群分组管理 › 客户群标签管理 › 客户群模板管理 ›
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么（字段 → 来源） | 组件 |
|---|---|---|
| 客户总数卡 | `sellerData.corpStatisticsVo.customerCount`、`todayIncreaseCustomerCount`（`sellers/{id}?append=wx_cp_statistics`） | 自建 |
| 客户数据 10 格 | 流失 `seller_lost_nums`、昨日 `add_nums_last_day`、7/30 日 `add_nums_7_day/30_day`、飞冰口径 `add_nums_fb/fb7/fb30`（`common_seller_stat` 昨→今 + `vinci_rpt_custome_login_stat` 昨日 合并）；"今日新增（飞冰）"写死 `-` | 自建 |
| 客户类型 | `contents type=CUSTOMET_TYPE_PATTERN, PUBLISHED, pageSize=5`；图标 `JSON.parse(body).logo`，缺省标签图标 | LookBtn、Empty |
| 最新动态（两页共用） | `footprints targetType=sellerMember` | Trends |
| 客户群总数卡 | `activity GROUP_CHAT total`、`共有群客户`=`common_seller_stat` 今日 `seller_add_nums`（口径存疑） | — |
| 客户群数据 | 总数、本月新增（`createdTimeGte=本月1日`）、活跃客户群数**写死 26** | — |
| 群趋势图 | `vinci_seller_group_data_stat {startDate,endDate,corpId,dateType:10}`，按 `date` 对齐 | EchartsOptions、CustomEcharts |
| 管理页 | 5 个菜单项（标题、说明、图标） | 自建列表 |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 企业全部客户数卡 | `/subpages/customer/customer-list/index` |
| 客户类型项 | `customer-list?type={id}`，eventChannel 发 `BaseData`（对方未监听） |
| 查看全部（类型） | `customer-list`，发 `defaultCatalog`（未监听） |
| 客户标签 / 客户群标签 | `/pages/subpackage/tag/tag-group-list/index?type=CUSTOMER_TAG|GROUPCHAT_TAG` |
| 客户群群发 | `/subpages/customer/inspection-template-list/index` |
| 客户群模板 | `/pages/subpackage/groupchat/groupchat-template-list/index` |
| 动态查看全部 | `/compon/list/trends-list/index?targetType=sellerMember`；客户群页为 `selllerGroupChat`（三个 l，源码原样） |
| 企业全部客户群卡 | `/subpages/customer/clientele/index` |
| 日期「自定义」 | 浮层日历 ≥1 天，否则 toast |
| 管理 › 客户类型管理 | `setBackInfo('OtherTypeList', {list:[通用分组含 3 个内置类型 disabled]})` → `/compon/list/template-list/index?type=CUSTOMET_TYPE_PATTERN` |
| 管理 › 客户群分组管理 | `/subpages/customer/clientele-group-list/index?type=GROUP_CHAT` |

- **状态**：无显式 loading；类型为空显示 Empty（28vh）；接口失败 console；客户页图表数据（`changeOption`）计算了但客户页未放图表。
- **原生实现要点**：InfoPage 三页签用 `wx:if` 切换；`ec-canvas` 需 `usingComponents`（放分包）。**重构**：客户页与客户群页的"最新动态"分别请求（`sellerMember` / 群动态），不再共用一份数据；客户类型 eventChannel 改为只传 query `type`（第六节）。

### 2.5 客户列表（新） · `subpages/customer/customer-list/index`

- **入口/参数**：枢纽页；`shop-detail`/`poi` 带 `shopId`（`shopIds=[shopId]`）；`shop-grid-detail` 带 `id`（未读取）；`type`=客户类型 id（预选，延时 500ms）。
- **线框**

```
┌ 客户列表 ──────────────────────┐
│ 筛选类型 [客户类型][客户分组]         │
│ [团餐客户][加盟商客户][星图达人]      │ ← 三列网格单选
├──────────────────────────────┤
│ 🔍 请输入名称                 ⇅    │
│ [全部渠道 ▾]      [不限标签 ▾]      │
├──────────────────────────────┤
│ 姓名 @企业/微信        由我添加/<员工>添加│
│ [标签][标签]                         │
│ [企微标签]                           │
│ 所在群列表：a/b   添加渠道：扫描二维码 │
│ 管理员：姓名            2025/01/01    │
│                   [聊天] [跟进计划]   │
│ …                                    │
├──────────────────────────────┤
│           [批量操作]                  │ ← Table 底栏；切换为 [编辑标签][取消编辑]
└──────────────────────────────┘
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 筛选类型 | 客户类型：`typeOptios`（有 `type` 参数时 = contents 全部 + 3 内置；否则仅 3 内置）；客户分组：12 项 addWay | EchartsOptions + CustomGridChecked |
| 搜索/排序 | `realNameLike`；排序：添加人 `wxCpCustomerFollower.userId`、添加时间、姓名 `wxCpCustomer.name` | Filter |
| 渠道 | Picker 13 项（含全部渠道）→ `addWay` | picker |
| 标签 | 标签选择页回填 `filterConfig.tags` → `tagIds` | 自建 |
| 卡片 | 见线框：`realName`、`corpName`、添加人（openId 相同显示"由我添加"）、`tags[].name`、`wxCpCustomerFollower.tags[].tag_name`、`definedTagList[].name`、`ADD_WAY`、"管理员：realName"、`createdTime` | Table template |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | `/subpages/customer/user-detail-new/index?id&externalUserId&unionId&userId={user.id}` |
| 聊天 | type==1 → toast「无法与外部联系人聊天」；否则 `openEnterpriseChat('', externalUserId)` |
| 跟进计划 | `/subpages/customer/customer-followup/index?unionId&externalUserId&type=0`（实际为"添加跟进记录"） |
| 网格选中 | `gardValue`：`addWay=gardValue.value` 恒写入，客户类型页签下再加 `memberType`；再点取消 |
| 不限标签 | `/compon/tag/tag-select-list/index?title=选择客户标签&type=CUSTOMER_TAG`，emit `openTagSelectList{searchParams:{categoryCode},selectedTagList}` |
| 批量操作 → 勾选 → 编辑标签 | 未选 toast；确认弹窗 →（对每个选中项各开一次标签页）→ `member.put` 全部 → toast 成功并刷新 |
| 触底 | 下一页 20 条 |

- **状态**：loading；错误 toast「获取数据失败」；空 Empty（30vh）；非 ADMIN 只看自己；页面未开 `enablePullDownRefresh`，下拉无效。
- **原生实现要点**：Table 组件改为 `customer-card` 列表 + 页面级多选状态；底栏两态切换；标签选择页按 eventChannel 合同对接。**重构**：与 tab 内 UserList 合并为一个 `customer-list` 组件（第四节）；批量编辑只开一次标签页、结果统一应用到所有选中客户；客户类型不再写入 `addWay`（第六节）。

### 2.6 客户画像（新） · `subpages/customer/user-detail-new/index`

- **入口/参数**：customer-list、ip-detail；`id`、`userId`（群列表 actorId）、`externalUserId`、`unionId`（跟进事件、字段用）；兼容 `uid/eid/side/quick`。
- **线框**

```
┌ ‹ 客户画像 ─────────────────────┐ 自绘
│ (InfoPage 头，右上 "...")            │
│ [头像] 名称（备注） ›          [码]  │
│ 加入时间：2025-01-01                 │
│ 所属客服：<姓名>          [切换客服]  │
│ 客户全部客服数 ›                      │
│   N 天 最近30天活跃 | M 元 最近30天订单金额│
│ 客户标签 ›  [tag]… / 该客服未设置标签 │
│ 群聊列表  群名（人数）加群时间 ×3  查看全部群聊›│
│ 活动列表  [图]活动名 参与时间 ×3  查看全部活动›│
│ 卡券列表  券名 创建时间 状态 ×3  查看全部卡券› │
│ 跟进记录 [+]  内容 时间 ×3  查看全部跟进记录› │
├──────────────────────────────┤
│        客户   |   设置               │
└──────────────────────────────┘
设置：跟进计划 › 跟进记录 › 客户信息 › 前往聊天 › 服务群聊 ›
"..." → ActionSheet [删除]
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 信息卡 | 头像/角标同 2.2；`name||remark（follower.remark）`；加入时间 `createdTime` | AtAvatar |
| 客服卡 | `contactPlugin(staffSelcted)`；"最近30天活跃 N 天"实际显示**跟进客服人数** `staffCount`；"订单金额"见第六节 | — |
| 标签 | `wxCpCustomerFollower.tags[].tag_name` | — |
| 群聊列表 | `sc activity GROUP_CHAT actorId=userId` 前 3：`name（realNum）`、`createdTime` | — |
| 活动/卡券 | participants / coupons 前 3；卡券状态 `endTime>now` 有效期内/已过期 | — |
| 跟进记录 | listV2 前 3：`JSON.parse(content).value.explain`、`createTime` | — |
| 建群浮层 | 群聊名称（必填）、预设类型 Picker（模板>1 时）、客服列表 + 增加指定客服、取消/创建 | AtFloatLayout |
| 客户码 | `qr-codes/unlimit` page=`subpages/customer/user-detail-new/index` query `id=` | 转发、分享到微信（无动作）、保存相册 |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 名称 | `/subpages/customer/customer-field/index?unionId&externalUserId`（需 unionId/new_eid/eid 之一） |
| 客服数卡 | `/subpages/customer/follower-list/index?unionId={thirdUnionId}&externalUserId={new_eid||eid}` |
| 客户标签 | 当前客服≠自己 → toast「非好友不可编辑」；否则标签页 → `member.put`（`realName` 被写成 "murphy"）→ 刷新 |
| 查看全部群聊 | `/subpages/customer/clientele/index?actorId={userId}&type=GROUP_CHAT` |
| 查看全部活动 | `/subpages/customer/user-detail-activity-list/index?thirdUnionId=` |
| 查看全部卡券 | `/native/page/workspace/couponActivity/couponList/couponList?thirdUnionId=` |
| 跟进记录 [+] | `customer-followup?unionId={wxCpCustomer.unionId}&externalUserId&type=0` |
| 查看全部跟进 | `/subpages/customer/user-detail-event-list/index?unionId&externalUserId` |
| 设置 › 跟进计划 | `customer-followup?…&type=0` |
| 设置 › 跟进记录 | `user-detail-event-list` |
| 设置 › 客户信息 | `customer-field` |
| 设置 › 前往聊天 | `openEnterpriseChat('', externalUserId)`，缺 id toast |
| 设置 › 服务群聊 | 见架构四节"服务群" |
| "..." › 删除 | 确认「确认删除此客户？删除后相应客户将会永久失效」→ `member.delete` → toast → 1s 后返回 |

- **状态**：loading；各摘要卡空态文案（暂无群聊/活动/卡券/跟进记录）；下拉刷新（配置未开，实际不触发）；`客户动态` 卡已注释。
- **原生实现要点**：本页一次进入并发 8+ 请求，原生版按卡片懒加载但保持顺序依赖（customerInfo → follower → tag）；建群浮层与 2.2 的 ManageList 逻辑相同，抽一个 `service-chat` Component。**重构**：本页即合并后的画像页（路由取 `subpages/customer/user-detail`，兼容 `id/userId/externalUserId/unionId/uid/eid/side/quick` 全部入参）；改标签不改写 `realName`；30 天订单金额按客户 + 30 天窗口；开启下拉刷新（第六节）。

### 2.7 客户字段 · `subpages/customer/customer-field/index`

- **入口/参数**：`unionId`、`externalUserId`。
- **线框**

```
┌ 客户详情 ─────────────┐
│展示│ 头像        [img] │
│填写│ 名称        xxx   │
│    │ 性别        男/女 │
│    │ 来源        addWay│
│    │ 渠道        state/暂无渠道│
│    │ ─────────────     │
│    │ 字段A       值  › │
└──────────────────────┘
填写：取消            保存
      [ 输入框 ]
```

- **区域表**：基础信息 ← `/customer/c/info`（`gender==1` 男否则女）；字段列表 ← `get_temp_config` 字段名 × `getInfo` 值（无值补空）。组件 AtTabs vertical、AtList。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点字段 | 切到"填写"页签，标题改「编辑 {字段名}」 |
| 保存 / 键盘确认 | `/customer/field/c/add_or_update {fields:[editConfig]}` → 回"展示"并重拉 |
| 取消 | 回展示 |

- **状态**：loading；下拉刷新；无空态。
- **原生实现要点**：竖向 tab 可简化为同页两态；`input` 的 `selection-start` 设为文本长度。

### 2.8 跟进团队 · `subpages/customer/follower-list/index`

- **入口/参数**：`unionId`（为空则不请求）、`externalUserId`。
- **线框**：`[头像] 姓名 已流失/已加好友 来源 ／ 添加时间  已开启/未开启会话存档` 列表。
- **区域表**：`avatar`、`name`、`lost`（红/青）、`addWay`、`createTime`、`chatArchivesOpen`（绿/橙）← `/customer/c/get_follower_list`。
- **交互表**：无点击。
- **状态**：空 Empty；配置开了下拉刷新但无处理函数。
- **原生实现要点**：静态列表；unionId 缺失直接空态。

### 2.9 添加跟进 · `subpages/customer/customer-followup/index`

- **入口/参数**：`unionId`、`externalUserId`、`type`（0=记录，标题「添加跟进记录」；1=计划，标题「添加跟进计划」）。
- **线框**

```
┌ 添加跟进记录 ─────────┐
│ 本次跟进内容            │  (type=1: 下次跟进计划)
│ [ 多行文本 ≤1000 ]      │
│ 跟进完成日期        ›   │
│ 附件        点击上传 ⤒  │
│ [图] 文件名 ×           │
├──────────────────────┤
│ [取消]        [提交]    │ BottomBtnGroup
└──────────────────────┘
```

- **区域表**：`explain`、`date`（picker date）、`imgList`（上传返回 `{id,url,name}`）。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点击上传 | `chooseImage` → 逐张 `uploadFile` → 追加（实际为覆盖为本次选择） |
| × | 移除该图 |
| 提交 | 校验「内容不能为空」「日期不能为空」→ `addEvent` → `navigateBack` |

- **状态**：无 loading；接口失败无提示。
- **原生实现要点**：校验规则（内容、日期必填）保留；content 必须序列化为字符串。**重构**：多次上传为追加而非覆盖；提交加 loading 与失败提示，成功后经 eventChannel 通知画像刷新。

### 2.10 跟进记录 · `subpages/customer/user-detail-event-list/index`

- **入口/参数**：`unionId`、`externalUserId`（两者都有才请求）。导航标题代码设为「跟进记录」（配置写「活动列表」）。
- **线框**：卡片 `[首图] 跟进内容 / 跟进完成日期：createTime`。
- **区域表**：listV2（pageSize 500）`content.value.imgList[0]`（无图用默认图）、`explain`、`createTime`（注意显示的是创建时间而非 `value.date`）。
- **交互表**：下拉刷新重拉。
- **状态**：空 Empty。
- **原生实现要点**：**重构**：与 2.11 合并为 `subpages/customer/record-list?kind=event|activity|…`；改为分页（20 条/页）；日期显示 `value.date`（跟进完成日期），创建时间作次要信息。

### 2.11 活动列表 · `subpages/customer/user-detail-activity-list/index`

- **入口/参数**：`thirdUnionId`。
- **线框**：卡片 `[活动图] 活动名 / 创建时间：createdTime`。
- **区域表**：participants `append=ACTIVITY` pageSize 999：`activity.media[0].url`、`activity.name`、`createdTime`。
- **交互表**：下拉刷新。
- **状态**：无空态。
- **原生实现要点**：**重构**：并入 `record-list?kind=activity`，分页加载，补空态。

### 2.12 群聊列表 · `subpages/customer/clientele/index`

- **入口/参数**：枢纽页客户群卡、user-detail-new（`actorId`、`type=GROUP_CHAT`）；`shopId`、`select=true` 选择模式（`openChatList` / `finishChatSelectList`，本模块内无调用方）。
- **线框**

```
┌ 群聊列表 ──────────────────┐
│ 筛选类型 [群分组]               │ (actorId 时隐藏)
│ [分组A][分组B][未分组]          │
│ 🔍 请输入名称              ⇅   │
│ 现有群聊 N 个                   │
│ 群名（人数）                    │
│  群公告/暂无群公告               │
│  关联门店: [门店][门店]          │
│ 群主：<姓名>     2025-01-01 10:00│
│                    [关联门店]    │ (actorId 时隐藏)
└──────────────────────────┘
```

- **区域表**：分组 ← `catalogs.getAll type=GROUP_CHAT` + 「未分组 default」；列表 ← `sc activity`（`catalogId`、`shopId`、`actorId`、`nameLike`）：`name`、`realNum`、`brief`、`shops[].name`、`owner.id`、`createdTime`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点群 | `/subpages/customer/groupchat-detail/index?id=` |
| 关联门店 | 确认弹窗 → `/subpages/shop/shop-select-list?isBack=true` → 选中门店 → `shop.put({wxGroupChats: 门店原有+本群})` → 刷新 |
| 分组格 / 搜索 / 排序 | 重拉第一页 |
| 选择模式 确认 | emit `finishChatSelectList` 已选项 → 返回 |

- **状态**：loading；下拉刷新；触底分页；`onShow` 每次重拉；空态仅选择模式有。
- **原生实现要点**：**重构**：与 2.18 合并为同一页，`mode=pick` 为选择模式（第四节）；分组只在进入时请求一次；`shops` 判空；回传统一 eventChannel。

### 2.13 客户群详情 · `subpages/customer/groupchat-detail/index`

- **入口/参数**：clientele、clientele-group-list、groupchat-list；`id`、`fixSellerId`。
- **线框**

```
┌ ‹ ───────(青 #13c2c2)────── ... ┐
│ [icon] 群名                  [码] │
├──────────────────────────────┤
│ (头像)名 (头像)名 …×8            │
│ 查看全部群成员          N人 ›    │
│ 群公告  xxx / 暂无群公告          │
│ 最新动态  查看全部 ›  <Trends>    │
├──────────────────────────────┤
│        客户群  |  设置            │
└──────────────────────────────┘
设置页：成员头像×8 + 查看全部客户群成员 N人 ›
"..." → [关联门店]
```

- **区域表**：`actors[0..8].metadata.name`（头像固定默认图）、`actors.length`、`brief`；动态 ← footprints `targetType=task_v2,targetId=id`；二维码 page=`subpages/customer/groupchat-detail/index?id=`。`infoList`（建群时间/群主）传给 InfoPage 但不渲染。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 查看全部群成员 | `/subpages/customer/customer-base/index?id=` |
| 查看全部动态 | `/compon/list/trends-list/index?targetType=task_v2&id=` |
| ... › 关联门店 | 同 2.12，成功后重拉群信息 |

- **状态**：loading；无空态（动态为空由 Trends 处理）。
- **原生实现要点**：客户群标签、常用工具两卡已注释，不重构。**重构**：与 2.14、2.22 合并为一个群详情页（成员页签取代 customer-base；补充群画像的建群时间/群主/今日入退群/群标签/成员流失标记）。

### 2.14 群人数列表 · `subpages/customer/customer-base/index`

- **入口/参数**：`id`。
- **线框**：网格 `(头像) 成员名` 全部 actors。
- **区域表**：`sc activity.get` → `actors[].metadata.name`。
- **交互表**：无。
- **状态**：loading；无空态；配置开下拉但无处理。
- **原生实现要点**：**重构**：并入群详情页"成员"页签，不单独建页。

### 2.15 客户群群发 · `subpages/customer/inspection-template-list/index`

- **入口/参数**：枢纽页常用工具；`choose=true` 选择模式（本模块无调用方）。
- **线框**：`🔍 搜索 ⇅` + 卡片 `名称 / 创建人：<姓名>  2025/01/01 ›` + 底部「新增群发」。
- **区域表**：`mc tasks type=GROUP pageSize=10`：`name`、`owner.nickName`、`createdTime`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | **无动作**（onClick 已注释）；choose 模式下也因此无法选择 |
| 新增群发 | `/subpages/customer/customer-edit/index` |
| 触底 | 重拉第 1 页（无分页） |

- **状态**：无 loading、无空态。
- **原生实现要点**：**重构**：触底改为真分页；卡片去掉箭头（无详情页），`choose` 选择模式无调用方，不做。群发是否真正落库见第七节。

### 2.16 设置群发 · `subpages/customer/customer-edit/index`

- **入口/参数**：无。
- **线框**

```
┌ ‹ 设置群发 ─────────────┐ 自绘
│ 群发基础信息               │
│ 群发名称*   [请填写]        │
│ 群发描述    [多行]          │
│ 群发门店群* [picker: 群名]  │
│ 欢迎语设置                 │
│ 欢迎语内容* [#用户昵称#，🔥欢迎光临本店🔥]│
│ 欢迎语附件  ⊕ 新增欢迎语附件 │
├──────────────────────────┤
│            [发布]          │
└──────────────────────────┘
```

- **区域表**：门店群候选 ← `sc activity GROUP_CHAT pageSize=100`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 新增欢迎语附件 | 设置内部状态，无界面响应 |
| 发布 | 校验「请选择转发门店群」「请输入群发名称」→ 组装数据后**不调用接口**、不返回 |

- **状态**：无。
- **原生实现要点**：**重构**：表单保留；"发布"与"新增欢迎语附件"按"开发中"处理——点击 toast「功能开发中」，不再静默无反应；是否接真实群发接口见第七节。

### 2.17 客户群分组 · `subpages/customer/clientele-group-list/index`

- **入口/参数**：枢纽管理页 `type=GROUP_CHAT`；二级由本页进入：`pid`、`level=2`、`name`、`select`、`selectedIds`。
- **线框**

```
一级（标题"客户群分组"）           二级（标题=分组名）
┌──────────────────┐            ┌──────────────────┐
│ [图] 分组A        › │            │ 关联客户群           │
│ [图] 分组B        › │            │ 群名                 │
│                    │            │ 群公告：…  关联门店：…│
│                    │            │ 群主：<名> 时间   [☐] │
├──────────────────┤            ├──────────────────┤
│     [添加分组]      │            │ [添加客户群][更多管理] │
└──────────────────┘            └──────────────────┘
```

- **区域表**：一级 ← `catalogs.getList type=GROUP_CHAT`；二级 ← `mc activity GROUP_CHAT catalogId=pid`（10 条/页）+ `catalogs.get(pid)`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点分组 | 进二级（同路由） |
| 添加分组 | AtModal 输入 → `catalogs.post {name,order:'',icon:'',type}` → toast → 1s 后刷新 |
| 二级 点群 | `groupchat-detail?id=`；移除态下切换勾选 |
| 添加客户群 | 2.18，回传后逐个 `mc activity.put catalogs:[当前分组]` |
| 更多管理 › 编辑当前分组 | Modal 改名 → `catalogs.put` |
| 更多管理 › 移除任务 | 有群时进入移除态 → [取消][移除] → `put catalogs:[{name:'默认分组',id:'default'}]` |
| 更多管理 › 删除该分组 | 确认 → `catalogs.delete` → 返回 |
| select=true 模式 | 一级可勾单选 → 确认 emit `finishDefinedSelectList` 并 `navigateBack(level)`（本模块无调用方） |

- **状态**：loading；二级空 Empty；下拉刷新、触底分页。
- **原生实现要点**：`level!=1` 新建分组的 `metadata.parentId` 分支当前 UI 不触发，不做。**重构**："任务/门店"误用文案改为"客户群"（"请选择需要添加的客户群""移除客户群"）；一级/二级用 query `level` 区分但分页状态放各自 Page data，消除同路由串扰；`select=true` 模式无调用方，不做。

### 2.18 选择客户群 · `subpages/customer/clientele-select-list/index`

- **入口/参数**：clientele-group-list、groupchat-list、shop-group-setup；`isBack`（单选即返回）、`shopId`；收 `openShopSelectList{selectedIds}`。
- **线框**

```
┌ ‹ 选择客户群 ─────────────┐ 自绘
│ [🔍 搜索              搜索]  │
│ 群名                         │
│ 群公告：…  关联门店：[..]     │
│ 群主：<名>  时间   [加客户群]/[已添加]/[选择]│
└──────────────────────────┘
```

- **区域表**：`mc activity GROUP_CHAT nameLike shopId` 20 条/页。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 加客户群 / 选择 | emit `finishShopSelectList{selectedIdList, selectedShopList}`；`isBack` 时只含本项并返回 |
| 已添加（非 isBack） | ActionSheet「移除后，该客户群将不会展示」› 移除客户群 → emit `handleRemove` |
| 搜索 | 重拉 |

- **状态**：loading；无空态；`onShow` 重拉会冲掉已加载分页。
- **原生实现要点**：按钮态由 `selectedIds` 决定。**重构**：本页并入 2.12 `clientele?mode=pick`；`onShow` 不再重拉冲掉分页；回传事件统一为 `picked{list}` / `removed{item}`，调用方（2.17、2.21、60 模块 shop-group-setup）同步改。

### 2.19 好友上限列表 · `subpages/customer/customer-limit/index`

- **入口/参数**：`ip/index`（新版）、老版管理页（排除）。
- **线框**：DocHeader「上限好友」+ 行 `[头像] <员工名> ／ 关联门店:xxx`。
- **区域表**：`statistics rpt_employee_customer_limit_stat` → `employee_id`、`shops`（直接拼接显示）。
- **交互表**：无。
- **状态**：空 Empty。
- **原生实现要点**：`contactPlugin showAvatar`。

### 2.20 客户群模板 · `pages/subpackage/groupchat/groupchat-template-list/index`

- **入口/参数**：枢纽页（客户群常用工具、管理页）。
- **线框**：行 `模板名  [删除][编辑]`，底部「新增模板」。
- **区域表**：`configs type=GROUP_CHAT_TEMPLATE`（全员可见，不按 owner）：`key`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 删除 | 确认「确认要删除「key」模板？」→ `configs.delete` → `startPullDownRefresh` |
| 编辑 / 新增模板 | `groupchat-template-edit?id=` / 无 id |

- **状态**：loading；空 Empty；下拉、触底。
- **原生实现要点**：删除按钮红色背景 `#ff0000c7`。

### 2.21 门店群配置 · `pages/subpackage/groupchat/groupchat-list/index`（配置标题「团队内部群」）

- **入口/参数**：shop-detail/shop-grid-detail（`id` 门店、`name`、`type=GROUP_CHAT_JOIN_WAY`）、shop-edit（无 id，`select=false`）；`level`。eventChannel 收 `openChatList{shopInfo,selectedList,metadata}`。
- **线框**

```
┌ 团队内部群 ──────────────┐
│ 门店群配置                  │
│ 门店裂变群链接   房间名/请选择 ›│
│ 门店关联社群                │
│ 群名                     ›  │
│ … / 空态                   │
├──────────────────────────┤
│ [返回]          [关联社群]   │
└──────────────────────────┘
```

- **区域表**：链接候选 ← `configs.getAll type`：`metadata.configRes.join_way.room_base_name/config_id`；已关联群 ← eventChannel `selectedList`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 门店裂变群链接 | `/subpages/shop/shop-select-configuration?isBack=true` → 有 id：`shop.put({metadata.groupLink: join_way JSON})`；无 id：emit `finishChatSelectList` 给上一级 |
| 群行 | `/subpages/customer/groupchat-detail/index?id=` |
| 关联社群 | `clientele-select-list` → 回传后 `shop.put({wxGroupChatIds, wxGroupChats})`（无 id 时直接 return，loading 不关闭） |

- **状态**：下拉、触底；空 Empty（40vh）。
- **原生实现要点**：业务归属门店，但路由在本模块。**重构**：无门店 id 时"关联社群"把结果经 eventChannel 回传上一级并关闭 loading；选择裂变群链接改调 60 模块合并后的 `picker?kind=joinWay`。

### 2.22 群画像 · `pages/subpackage/groupchat/groupchat-detail/index`

- **入口/参数**：ip-detail、shop-info、definedtag-info、user-detail 侧边栏；`id`、`fixSellerId`、`masterId`。
- **线框**

```
┌ 群画像 ───────────────────┐
│ 群名                         │
│ 建群时间：…  建群群主：<名>    │
│  N 全部成员 | x 今日入群 | y 今日退群│
│ 群标签  [tag] / 未设置标签     │
│ [成员]                        │
│ (头像) 名 @企业微信/@微信 流失 群主│
│   入群时间 / 退群时间          │
└──────────────────────────┘
```

- **区域表**：`sc activity.get`：`name`、`startTime||createdTime`、`owner`、`realNum`、按 `metadata.joinTime/exitTime` 统计今日、`tags[].tagName`、actors 列表。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点微信成员（type='2'，无 fixSellerId） | `member.getList(externalUserId)` → 有：`/pages/subpackage/customer/user-detail/index?id=`（**未注册**）；无：toast「未添加该客户」 |

- **状态**：loading；成员空 Empty。
- **原生实现要点**：TagSelector 挂载但永不打开，不重构。**重构**：本页并入 2.13 群详情页；点微信成员改跳 `subpages/customer/user-detail?id=`（原指未注册路由）。

### 2.23 企业员工列表 · `pages/subpackage/employee/employee-list/index`

- **入口/参数**：poi/pob 详情、ip-detail、roles、account；`type`=`radio`(默认)/`checked`；`search`+`searchValue` 预填搜索（ip-detail 只传 `searchValue`，不生效）；收 `staffList`（已选员工）。
- **线框**

```
┌ 企业员工列表 ─────────────┐
│ 🔍 请输入查询                │
│ 当前员工 (有预选时)           │
│ ◉ <姓名>          职位        │
│ 企业组织架构                  │
│ 全选 [开关]  (checked 模式)   │
│ ○ <姓名>          职位        │
├──────────────────────────┤
│ [取消]            [确定]      │
└──────────────────────────┘
```

- **区域表**：无搜索 ← `staffs.getList status=ON wxCpStatus=1 nameLike`；有搜索 ← `cps token/contact/search` → 每个 userid 再查 staffs；行 `contactPlugin(nickName)`、`positionName`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点行 | radio 互斥 / checked 多选 |
| 全选开关 | 全选/全不选 |
| 确定 | 合并预选与新选（按 nickName 去重）；radio 必须恰好 1 条「请勾选一条数据哦」；checked 至少 1 条「请勾选员工」→ emit `staffList` → 返回 |

- **状态**：loading；空 Empty；触底分页。
- **原生实现要点**：搜索走企微通讯录搜索接口（姓名隐私），保留两段式查询。**重构**：只要带 `searchValue` 即预填并搜索（不再依赖 `search=true`）。

### 2.24 订单中心 · `pages/subpackage/order/order-list/index`

- **入口/参数**：`pages/me`「我的订单」（无参数）、`pages/index/me`（`type=corp`）、`success`「查看订单」。
- **线框**：AtCard `订单号(可复制)  时间` / 商品行 `[图] 商品名 ¥单价 xN` / 地址 / `总计：¥`。
- **区域表**：直连 `tc/v1/me/orders`（`shopId=60a3ae…, sellerId=CORPID`）或 `tc/v1/orders`（corp：当前企业），`bizCode=803,status=21,append=items,payments,fulfillment,address`。
- **交互表**：点卡片复制订单号；下拉/触底。
- **状态**：见第六节——请求 Promise 未 await，列表渲染必抛错。
- **原生实现要点**：**重构**：去掉直连，走统一请求层（URL 含 order 时用 `wx-accessToken` 的规则保留在请求层）；请求正确 await，失败关闭 loading 并显示错误态；写死的 `shopId`/`CORPID` 移入配置。

### 2.25 兑换券中心 · `pages/subpackage/coupon/coupon-list/index`

- **入口/参数**：`pages/me`、`pages/index/me`。
- **线框**：`[未使用|已使用]` + 卡片 `权限说明 / 券码 / 状态  [复制]`。
- **区域表**：`coupons status=NORMAL|CONSUMED moldId=-`；企微非 ADMIN `userId=account.user.id`，非企微 `userId=storage.user.id`：`metadata.permissionDetail`、`code`、`statusName`。
- **交互表**：切 tab 重拉；复制券码。
- **状态**：loading；空 Empty；下拉、触底。
- **原生实现要点**：两个 tab 内容相同模板，合成一个列表。

### 2.26 应用商城 · `pages/subpackage/market/market-list/index`

- **入口/参数**：非企微启动 `redirectTo`；`star-maps`、`connect-detail` 的 `redirectTo`；底栏 TabBar。
- **线框**

```
┌ (状态栏)                       ┐ 自绘
│ [logo] 企业名/星图广场          │
│        上海飞冰科技有限公司 ◇    │
│ ┌[封面] 标题                  ┐│
│ │       描述/暂无描述          ││ ×N
├──────────────────────────────┤
│        首页   |   我的         │ TabBar（非企微）
└──────────────────────────────┘
详情抽屉：‹ 透明导航 / Banner / 标题 描述 / 创建人 时间 /
          [吸顶 tab 区块标题…] / 区块内容(previewDescribe)
```

- **区域表**：头 ← `getSellerInfo()`：`name||"星图广场"`、`logo`、`description=='飞冰科技'` 时副标题；卡片 ← `contents catalogId=676143a9… sellerId=CORPID`：`metadata.cover`、`title`、`description`；详情 ← `contents/{id}`：`metadata.blockList` → `titleList`、`contentList[].INTRODUCTION`。产品列表 `products` 请求了但不渲染。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | 拉详情 → 打开全屏 AtDrawer |
| 详情 tab | `pageScrollTo('#content-i', offsetTop=-(状态栏+44))` |
| 滚动 | 计算吸顶与当前区块高亮 |
| 底栏 | 非企微 `redirectTo /pages/me/index`；企微 `switchTab` |

- **状态**：loading；无内容 Empty；`currentDetailItem` 为空时滚动回调会报错（未打开详情时）。
- **原生实现要点**：抽屉用 `page-container` 或固定定位层。**重构**：区块内容直接用原生组件 `previewDescribe` 并在页面 json 声明（Taro 版未声明，可能未渲染）；不再请求不展示的产品列表；未打开详情时滚动回调判空。

### 2.27 购买 · `pages/subpackage/market/market-pay/index`

- **入口/参数**：`product-detail` 的 eventChannel `acceptDataFromOpenerPage{appInfo, shareInfo{sellerId,inviterUserId}}`；标题改「购买{appInfo.name}」。
- **线框**

```
┌ 购买xxx ───────────────────┐
│ 请确认购买的项目               │
│ [商品]  单价  [- 1 +]          │
│ 请填写信息 (非企微)            │
│ 联系人  [      ]               │
│ 联系电话[      ] [获取手机号]   │
│ 所在地区[省市区…]  📍           │
│ 详细地址 / 公司名称 / 店名品牌  │
├──────────────────────────┤
│       [支付¥xx]              │
└──────────────────────────┘
```

- **区域表**：`appInfo.name/price/shop.id/seller.id/metadata.permissions`；表单 `receiverName, phone, addition, gps, address, company, brands`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 获取手机号 | `open-type=getPhoneNumber` → `bind-phone` → 回填 |
| 所在地区 | `chooseLocation` → `addition`、`gps=lng,lat` |
| 支付 | 非企微校验 6 项 → 订阅消息（成功失败都继续）→ 下单 → 支付 → `requestPayment` → `redirectTo success?type=pay`；任一失败 toast「购买失败」 |

- **状态**：无 loading；企微内不显示表单、不校验。
- **原生实现要点**：按钮金额 `getPriceFormat(price)*count`；`CORPID`/`APPID` 放配置。**重构**：支付期间加 loading 与防重复点击。

## 三 · 关键状态与流程

{cols: 24% auto}

| 状态/流程 | 说明 |
|---|---|
| **分页锁** | 全模块统一 `pageConfig{pageNum,isComplete,isRequest}` 模块级变量；`isComplete = total <= list.length` |
| **选中客服 staffSelcted** | 画像页：自己在跟进人中 → 自己；否则主跟进人 `wxCpCustomerFollower.userId`；决定标签读取与可编辑 |
| **服务群状态机** | 非好友 → 提示终止；有 `serviceChatId` → 打开；打开失败 -100 → 可解绑；无 → 建群浮层 → 成功写字段 |
| **客户群分组归属** | `activity.catalogs`：入组 = `[分组]`，出组 = `[{id:'default',name:'默认分组'}]` |
| **商城双分支** | `isQy()` 决定：顶部 tab（企微仅服务商或第 3 项"飞冰软件商城"；非企微"飞冰商城"）、查询参数、表单显示与校验 |

## 四 · 公共与领域

{cols: 24% auto}

| 类 | 内容 |
|---|---|
| **公共（交 01/00 统一实现）** | InfoPage、Filter、Table（批量操作底栏）、CustomGridChecked、EchartsOptions、CustomEcharts、Trends、ContactPlugin、Empty、TabBar；标签选择页、门店选择页、员工选择页的 eventChannel 合同；分页锁 behavior |
| **领域（本模块）** | 客户卡片、客户画像信息卡、服务群 Component、跟进表单、客户群卡片、分组管理、客户字段编辑、商城内容详情 |

**合并方案（重构后 22 个原生页 + 1 个 tab 组件）**

{cols: 30% 34% auto}

| 原页面 | 重构后 | 区分方式 |
|---|---|---|
| tab 内 `UserList`（taro-base）+ `subpages/customer/customer-list` | 一个 `customer-list` 组件；页面 `subpages/customer/customer-list` 与 tab 共用 | `scope=tab`（时间段、僵尸粉）/ `scope=manage`（类型网格、渠道、批量标签）；`shopId`、`type` 照收 |
| `user-detail`（旧画像）+ `user-detail-new`（新画像） | `subpages/customer/user-detail` | 以新画像为底；旧画像独有的行为轨迹/扫码/成交/填表记录进"客户动态"卡；兼容全部旧入参；`user-detail-new` 调用方（customer-list、70 ip-detail）改路由 |
| `user-detail-event-list` + `user-detail-activity-list` | `subpages/customer/record-list` | `kind` = event / activity / track / scan / order / form |
| `clientele` + `clientele-select-list` | `subpages/customer/clientele` | `mode` = list / pick；pick 时可带 `selectedIds`、`single` |
| `subpages/customer/groupchat-detail` + `customer-base` + `pages/subpackage/groupchat/groupchat-detail`（群画像） | `subpages/customer/groupchat-detail` | 页签：客户群（概况/公告/动态）· 成员（含入/退群、流失、点击跳画像）；70 ip-detail、60 shop-info 调用方改路由 |
| 其余 17 页 | 各自保留 | — |

## 五 · 原型与代码的对应

{cols: 30% 40% auto}

| 原型元素 | 源文件 | 现状（缺陷均在第六节"重构后行为"中修正） |
|---|---|---|
| 客户 tab | `taro-base/pages/customer/customer-list/*` | 可用；总览恒 0 |
| 旧画像 | `taro-base/pages/customer/user-detail/*` | 部分链接死链 |
| 新画像 + 设置 | `src/subpages/customer/user-detail-new/{index,manage-list}` | 可用；统计口径错误 |
| 枢纽页 | `src/subpages/customer/index.tsx` | 可用；部分写死值 |
| 客户列表 | `src/subpages/customer/customer-list/index.tsx` | 可用；参数缺陷 |
| 客户群链 | `src/subpages/customer/{clientele,groupchat-detail,customer-base,clientele-*}` | 可用 |
| 群发 | `src/subpages/customer/{inspection-template-list,customer-edit}` | 仅展示，发布无效 |
| 模板 | `src/pages/subpackage/groupchat/groupchat-template-*` | 可用 |
| 商户详情 | `taro-base/pages/customer/seller-detail` | 可用；非 ADMIN 跳转失败 |
| 商城/订单/兑换券/支付 | `src/pages/subpackage/{market,order,coupon}` | 商城可用；订单列表异常 |

## 六 · 与实际运行的差距

本节为源码推断的运行差异（尚未用真机截图核对）及重构处理：左列是原行为，右列是原生重写后的行为，不再逐条询问"照搬还是修"。标"需后端确认"的只确认接口参数，不改变处理方向。

{cols: 16% 38% auto}

| 位置 | 原行为 | 重构后行为 |
|---|---|---|
| 旧画像死链 | 点名称、客服数卡、管理›跟进计划/跟进记录/编辑信息跳 `/pages/subpackage/customer/{customer-field,follower-list,customer-followup}`，均未注册，点击无反应 | 改指 `subpages/customer/` 对应页；旧画像本身并入合并画像（第四节） |
| 群画像死链 | 点微信成员跳 `/pages/subpackage/customer/user-detail`（未注册） | 跳 `subpages/customer/user-detail?id=`；群画像并入群详情页 |
| 客户码 | 旧画像客户码 page 指向未注册路由；新画像用 query `id=` 生成 | 统一指向合并画像，用 `qr-codes/unlimit` 的 `scene` 参数（`id`），画像 `onLoad` 解析 `options.scene` |
| 新画像·改标签 | `member.put` 时把 `realName` 写成 "murphy" | 以接口返回的原 member 为底只替换 `wxCpCustomerFollower.tags`，不写 `realName`（保留原值） |
| 新画像·30 天订单金额 | 用旧 state 计算（首次恒 0）；请求全企业 `tc/v1/orders`，`createdTimeGe=now-30*86400ms`（约 43 分钟） | 时间窗按 30 天（`now - 30×24×3600×1000`），并限定当前客户（`buyerId` 或 `thirdUnionId`，需后端确认参数）；用本次返回值计算 |
| 新画像·"最近30天活跃" | 显示的是跟进客服人数 `staffCount` | 原为占位：标签改为"跟进客服 N 人"如实显示；活跃天数接口待定（第七节） |
| 新画像·下拉刷新 | 配置未开，不触发 | 开启，刷新全部卡片 |
| 新客户列表·类型筛选 | 选客户类型同时把类型 id 写进 `addWay` | 类型只写 `memberType`，渠道只写 `addWay` |
| 新客户列表·类型来源 | 无 `type` 参数时只有 3 个内置类型 | 始终加载 contents 类型 + 3 内置 |
| 新客户列表·批量标签 | 对每个选中客户各打开一次标签页 | 只打开一次，选中结果应用到全部选中客户（覆盖/追加口径见第七节） |
| 新客户列表·下拉 | 未开 `enablePullDownRefresh` | 开启 |
| 枢纽页·eventChannel | 发 `BaseData`/`defaultCatalog`，对方未监听 | 删除，只用 query `type` |
| 枢纽页·动态 | 客户群页"最新动态"显示客户动态；动态人群数据取回未用 | 两页分别请求；不再请求未展示的人群数据 |
| 枢纽页·占位 | 活跃客户群数写死 26；"今日新增（飞冰）"写死 `-`；"共有群客户"取今日 `seller_add_nums` | 原为占位：接口确定前隐藏或显示"—"（第七节） |
| 枢纽页·类型管理 | `setBackInfo('OtherTypeList')` 内存全局对象传参 | 经 eventChannel 传内置类型列表 |
| tab 联系人总览 | `baseStatis` 从未赋值，三格恒 0 | 原为占位：接口确定前隐藏（第七节） |
| tab 商户 | 服务商、普通商户都带 `role=FACILITATOR` | 按商户实际 `type` 传 |
| seller-detail | 非 ADMIN `switchTab('/pages/index/index')` 失败停留空页；商家数据卡 `navigateTo` 自身；日期区间不影响图表；二维码指向任务详情 | 非 ADMIN 提示无权限并返回；数据卡无跳转；日期区间作为图表请求参数（需后端确认 `vinci_seller_shop_count_stat` 支持区间）；二维码指向本页 `scene=id` |
| 跟进 | 多次上传覆盖前次；无 loading、失败无提示；记录列表显示 `createTime` 而非跟进日期 | 追加；加 loading/失败提示；列表显示 `value.date` |
| 记录列表 | 跟进 500 条、活动 999 条一次全量 | 分页 20 条/页 |
| 群聊列表 | 每次翻页重复请求分组；`shops` 为空时报错 | 分组只取一次；判空 |
| 选择客户群 | `onShow` 重拉冲掉已加载分页 | 只在 `onLoad` 与搜索时重拉 |
| 客户群分组 | 文案"请选择需要添加的任务""移除任务" | 改为"客户群" |
| 客户群接口 | 列表/详情走 `sc/v2 activities`，分组页、选择页走 `mc/v1 activities` | 统一 `sc/v2`（需后端确认 `catalogs` 写入在 sc/v2 生效） |
| 群发 | 卡片不可点；触底重拉第 1 页；发布不调接口、附件按钮无反应 | 去掉卡片箭头；真分页；发布/附件 toast「功能开发中」（是否落库见第七节） |
| 门店群配置 | 无门店 id 时"关联社群"直接 return，loading 不关闭 | 经 eventChannel 回传上一级并关闭 loading |
| employee-list | ip-detail 传 `searchValue` 但缺 `search=true`，预填不生效 | 有 `searchValue` 即预填并搜索 |
| 订单中心 | `res` 为未 await 的 Promise，`[...res.data]` 抛错，loading 不关闭，列表永远为空；直连 `vinci-api` 自拼 token | 正确 await；走统一请求层；失败关 loading 显示错误态 |
| 商城 | 产品列表请求但不展示；未打开详情时滚动读 `currentDetailItem.contentList` 报错；`previewDescribe` 未在 json 声明 | 不请求产品列表；判空；json 声明原生组件 |
| 跟进团队 / 群人数 | 开了下拉但无处理函数 | 跟进团队实现下拉刷新；群人数并入群详情 |

## 七 · 待确认与规划

只列产品/业务口径；纯技术缺陷已在第六节按"原行为 → 重构后行为"处理。

{cols: 6% 52% auto}

| # | 问题 | 建议默认做法 |
|---|---|---|
| Q1 | [[待确认: 占位指标接哪个统计接口——tab 联系人总览（好友/流失/客户群）、枢纽"活跃客户群数""今日新增（飞冰）""共有群客户"、画像"最近30天活跃天数"]] | 接口确定前隐藏这些格子（画像改显示"跟进客服 N 人"） |
| Q2 | [[待确认: 客户群群发是否在本次重构接真实群发接口（原发布不落库）]] | 保留列表与表单，发布/附件提示「功能开发中」 |
| Q3 | [[待确认: tab 多选"删除/转让"客户是否本次实现（原 toast「敬请期待」）]] | 保留"开发中"提示，不实现 |
| Q4 | [[待确认: 批量编辑客户标签是覆盖客户原有标签还是追加]] | 追加（保留原有标签，只增不删） |
| Q5 | [[待确认: 旧画像独有的行为轨迹/扫码记录/成交信息/填表记录是否在合并画像中保留]] | 保留，作为"客户动态"卡入口，进 `record-list` |
| Q6 | [[待确认: 商户详情设置页"飞冰星图版本总开关"（`metadata.qyVersion`，全仓无读取方）是否保留]] | 不做，隐藏设置页签 |
| Q7 | [[待确认: 侧边栏入口（`side`）是否仍在企微后台配置使用]] | 保留 `side` 解析，后台 URL 改指合并画像 |
| — | [[规划: 真机截图（企微 + 开发者工具）核对第二节线框与第六节原行为。]] | — |
