---
title: 首页 · 数据 · 管理 架构
subtitle: 页面与组件组成 · 接口合同（真实路径与服务前缀）· 数据对象 · 存储 · 权限与白名单
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/pages/index/components/activity-card-two/index.tsx, src/pages/index/components/activity-card-three/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, src/pages/data/index.tsx, src/pages/tool/index.tsx, src/config/let.ts, src/pages/subpackage/calendar/action-edit/index.tsx, src/pages/subpackage/calendar/action-record/index.tsx, src/pages/subpackage/calendar/action-detail/index.tsx, src/subpages/task/plan-detail/index.tsx, src/subpages/mission/task-addAndEdit/enclosure-setting/index.tsx, src/subpacket/task/task-form/registration-form-setting/index.tsx, src/subpacket/task/task-form/shop-address/index.tsx, src/star-maps/pages/task/addItem/index.tsx, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/activity.ts, taro-base/services/sc/partners.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/sc/fb.ts, taro-base/services/sc/rpt.ts, taro-base/services/cc/contents.ts, taro-base/services/mc/plan.ts, taro-base/services/mc/task_v2.ts, taro-base/services/upload.ts, taro-base/utils/seller.ts, taro-base/utils/index.ts, taro-base/pages/data/**, taro-base/components/ConnectStatis/**, taro-base/components/DataRanking/index.tsx, taro-base/components/CustomEcharts/index.tsx, taro-base/components/EchartsOptions/index.tsx, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/pages/subpages/task/task-addAndEdit/enclosure-setting/index.tsx, taro-base/pages/subpacket/task/task-form/registration-form-setting/index.tsx, taro-base/pages/subpacket/task/task-form/shop-address/index.tsx, taro-base/pages/task/addItem/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— 本模块 = TabBar 内嵌的首页/数据/管理三个**组件**，加 2 个首页衍生页（我的、服务指引）、1 个日历页（新增动作）；清单里的 4 个任务/素材辅助页经核实 3 页新版不可达、addItem 归 50。重构后 3 个原生页 + 3 个 Tab 组件。
> **② 数据从哪来** —— 几乎全部走 `/sc/v1`：企业与员工（sellers/staffs）、互联（v2 activities、v3 partners）、统计（`POST /sc/v1/sellers/{id}/{api}/statistics`，返回 JSON 字符串）、飞冰数仓（`POST /sc/v1/sellers/{sellerId}/fb/data`，body 带 `api`）；内容走 `/cc/v1/contents`；计划/任务走 `/mc`。
> **③ 权限** —— 职位 `position`（ADMIN / AREA_MANAGER / MANAGER / 其他）决定首页卡片、数据看板和管理宫格；另有若干**写死的 sellerId 白名单**。
> **④ 关键接缝** —— TabBar 宿主（00）、版本开关 `manager-version`（00）、管理宫格出口（20–90）、数据 tab 门店跳转（原断链，重构改指 60 `shop-detail?tab=data`）。
> **⑤ 重构难点** —— echarts 用 `ec-canvas` 原生组件；统计接口返回字符串需 `JSON.parse`；企微 open-data 插件显示姓名；页面级下拉/触底由宿主页转发给 tab 组件。

## 一 · 定义与边界

{cols: 22% auto}

| 项 | 内容 |
|---|---|
| **包含** | 首页 tab、数据 tab、管理 tab（newList）、`/pages/index/me`、`/pages/index/guide`、`/pages/subpackage/calendar/action-edit`、`/subpages/mission/task-addAndEdit/enclosure-setting`、`/subpacket/task/task-form/registration-form-setting`、`/subpacket/task/task-form/shop-address`、`/star-maps/pages/task/addItem` |
| **不包含** | TabBar 宿主与登录（00）；管理宫格落地页（20–90）；互联 tab（20）；客户 tab（30） |
| **新版不可达但在清单** | `calendar/action-record`、`calendar/action-detail`（入口按钮被注释）；`subpages/mission/.../enclosure-setting`、`subpacket/task/task-form/registration-form-setting`、`shop-address`（调用处全在注释块，新版用 50 的同名页）——见台账排除项 |
| **托管说明** | `star-maps/pages/task/addItem` 可达，重构归 50 P12 `attachment-item`；本模块原型 2.10 只保留需求参考 |

## 二 · 全景图

```mermaid
flowchart TD
  TB["/pages/page-tabBar/index"] --> H[首页 tab]
  TB --> D[数据 tab]
  TB --> M[管理 tab · newList]
  H --> ME["/pages/index/me"]
  H --> SD["/subpages/customer/seller-detail (30)"]
  H --> CD["/subpages/connect/connect-detail (20)"]
  H --> CS["/subpages/connect/connect-partners-school (20)"]
  H --> CM["/subpages/connect/connect-market (20)"]
  H --> CR["/subpages/connect/connect-report-list (20)"]
  H --> G["/pages/index/guide"]
  H -.首次安装.-> CE["/subpages/connect/connect-edit (20)"]
  ME --> OL["/pages/subpackage/order/order-list (80)"]
  ME --> CL["/pages/subpackage/coupon/coupon-list (80)"]
  D --> SI["/pages/subpackage/shop/shop-info (未注册)"]
  D --> GD["/pages/subpackage/groupchat/groupchat-detail (30)"]
  M --> X["20/30/40/50/60/70/80/90 模块入口"]
  PD["/subpages/task/plan-detail (20 上下游进入)"] --> AE["/pages/subpackage/calendar/action-edit"]
  AE --> AT["/pages/subpackage/attachment/attachment-edit (01)"]
  AE -.注释掉.-> AR["calendar/action-record"] -.-> AD["calendar/action-detail"]
  TA["/subpages/task/task-addAndEdit (50)"] --> ES["/subpages/mission/.../enclosure-setting"]
  TA --> RF["/subpacket/task/task-form/registration-form-setting"]
  TF["/subpages/task/task-form (50)"] --> SA["/subpacket/task/task-form/shop-address"]
  QW["/subpages/source/source-qw2-create (90)"] --> AI["/star-maps/pages/task/addItem"]
```

## 三 · 组成

### 3.1 页面表

{cols: 26% 10% 24% 18% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| （组件）首页 tab `src/pages/index/index.tsx` | 自绘头：企业名 | 企业卡、互联活动卡、品牌/员工数据、首次安装引导 | 无（`getSellerId(router.params)`） | Card、ItemCardOne/Two/Three、contactPlugin |
| `/pages/index/me/index` | 我的 | 我的订单、我的兑换券入口 | 无 | Card、AtListItem |
| `/pages/index/guide/index` | 内容标题 | 渲染服务指引富文本 | `id` 内容 id | rich-text |
| （组件）数据 tab `src/pages/data/index.tsx` → `taro-base/pages/data` | 自绘头：当前看板名 | 六类看板切换 | 无（读存储 `dataFlag` 但未使用） | AtFloatLayout、PagePlatform、ConnectStatis、PageCorp、PageArea、PageOwner、ShopDataInfo |
| （组件）管理 tab `src/pages/tool/index.tsx` | 自绘头：管理 | 版本切换条目 + newList 宫格 | 无 | AtListItem、宫格 |
| `/pages/subpackage/calendar/action-edit/index` | 新增动作（自绘头"创建任务/编辑任务"） | 新建/编辑计划群发动作并同步建任务 | `id` 动作 id；`planId`、`planName` 计划 | Input、Picker、Switch、AtTextarea、AtActionSheet |
| `/subpages/mission/task-addAndEdit/enclosure-setting/index` | 附件配置 | 编辑任务附件（文本/大图/小图/视频/位置/小程序/网页） | `type` 任务类型；eventChannel `enclosure` | ImageUpload、SubmitButton、AtFloatLayout |
| `/subpacket/task/task-form/registration-form-setting/index` | 达人报名信息（`tips` 覆盖） | 选择/自定义表单项、必填、排序 | `tips`；eventChannel `form_list` | CheckBox、SubmitButton、AtFloatLayout |
| `/subpacket/task/task-form/shop-address/index` | 门店地址 | 维护门店地址文本列表 | eventChannel `shop_address` | SubmitButton、AtFloatLayout、Empty |
| `/star-maps/pages/task/addItem/index` | 添加任务 | 编辑单个附件项（link/miniprogram/text） | `type`；eventChannel `update` | ImageUpload、AtInput、AtTextarea |

### 3.2 组件表

{cols: 26% 30% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| ItemCardOne | src/pages/index/components/activity-card-one | 互联活动卡：伙伴/商户/门店/采购统计、两张折线、服务指引、常用工具 |
| ItemCardTwo | …/activity-card-two | 品牌数据卡（ADMIN） |
| ItemCardThree | …/activity-card-three | 员工数据卡（全员） |
| Card | taro-base/components/Card | 白卡片，可选标题与右侧 extra |
| Empty | taro-base/components/Empty | 空态插画 + 文案（默认"暂无数据"） |
| EchartsOptions | taro-base/components/EchartsOptions | 图表筛选：`tags` 圆角单选 / `options` Picker 下拉 |
| CustomEcharts + lineStyle | taro-base/components/CustomEcharts | 包装 `ec-canvas`；默认 grid/tooltip；`changeOption` 增量 setOption；5 套折线色 + 1 套饼图 |
| Filter | taro-base/components/Filter | 搜索 + 排序 ActionSheet，输出 `filterConfig{name, sort:"field,dir"}` |
| CustomGrid、CitySelector、Loading | taro-base/components | 区域宫格、省市区选择、加载态 |
| taro3-table | 三方 | 来源分布、留存数据表 |
| contactPlugin | 企微插件 `wx5917c8c26f85c588` 经 `/taro-base/contactPlugin` | 显示员工姓名（open-data） |
| PagePlatform / ConnectStatis / PageCorp / PageArea / PageOwner / ShopDataInfo | taro-base/pages/data/components/*、taro-base/components/ConnectStatis、taro-base/pages/shop/shop-data-info | 数据 tab 六个看板 |
| ShopRanking / DataRanking / ShopTaskRanking | taro-base/pages/shop/shop-ranking、components/DataRanking、pages/shop/shop-task-ranking | 企业数据的门店/排行/任务子页 |

## 四 · 运转

{cols: 20% auto}

| 流程 | 步骤 |
|---|---|
| **首页加载** | 1 非企微 → `redirectTo` 商城（不重构）；2 `firstInitApp()`：`seller.metadata.initApp` 无当前 appId → 弹窗；3 `getSellerId` → loading → `getSellerInfo` → `getStaffInfo` → `wx.qy.getAvatar` 成功后回写 `staffs.put(avatar)`；4 拉互联活动第 1 页（5 条），拉满后再拉伙伴活动（5 条/页）；5 停止下拉、hideLoading |
| **首页触底** | 先续拉自己的 CONNECT_SPACE 活动，取完后续拉作为伙伴参与的活动（只保留有 `activity` 的） |
| **首次安装** | 确认 → `redirectTo /subpages/connect/connect-edit/index?type=WECHAT_MOMENTS&init=true`，成功后 `setFirstInitApp`；跳过 → `setFirstInitApp`。写 `PUT …/metadata/initApp` 追加 `{appId, createTime, account}` |
| **数据 tab 初始化** | `getSellerInfo` + `getStaffPosition` → 生成可见看板 → 默认 ADMIN=企业(2)、AREA_MANAGER=战区(3)、其他=个人(4) |
| **数据 tab 二级选择** | 互联(1)：拉自己活动+伙伴活动组成列表；战区(3)：拉本人标签 `tags?staffUserId`；门店(5)：拉本人绑定门店 `shops?wxStaffId&status=PUBLISHED`（100/页） |
| **管理 tab** | 读 `manager-version`（缺省 oldVersion）→ newVersion 渲染 newList；按组 `root`、项 `root`、项 `fix` 过滤；点击：`todo` 弹"功能开发中，敬请期待"，否则 `navigateTo(url)` |
| **版本切换** | 白名单企业 + ADMIN 可见 → 确认 → loading 2s → `reLaunch /pages/page-tabBar/index` 并写 `manager-version` 取反（机制详见 00） |
| **新增动作发布** | 校验 → `fb/data api=/plan/c/addOrUpdate` → 成功后 `POST /mc/v2/tasks` 建任务（plan 关联 planId/planName）→ `navigateBack` |
| **辅助页回传** | 打开方 `navigateTo({events})` + `success` 里 `eventChannel.emit` 下发初值；辅助页保存时 `getOpenerEventChannel().emit` 回传后 `navigateBack`；重构统一事件名 `init` / `saved` |
| **数据 tab 区域下钻（重构）** | 原跳未注册的 shop-ranking；重构为组件内 `path[]` 下钻 + 面包屑，门店卡跳 60 `shop-detail?tab=data` |

## 五 · 数据与归属

### 5.1 请求层约定

{cols: 22% auto}

| 项 | 约定 |
|---|---|
| 域名 | `DOMAIN`（defineConstants，`https://vinci-api.feibing.tech`） |
| 前缀 | `taro-base/config/api.ts`：`SC_BASE=/sc/v1`、`SC_BASE_V2=/sc/v2`、`SC_BASE_V3=/sc/v3`、`CC_BASE=/cc/v1`、`MC_BASE=/mc/v1`、`MC_BASE_V2=/mc/v2`、`BC_BASE=/bc/v1` |
| 头 | `Authorization: bearer <qw-accessToken>`；`X-Group-Encrypted/Iv`（群进入信息） |
| `{sellerId}` | 拦截器用 `data.sellerId` 或 `getSellerId()`（企微取 `storage.account.seller.id`）替换 |
| 成功判定 | HTTP 2xx 且 `code` ∈ {0, 200, 空}，resolve 整个响应体 |
| 统计 `stat(api, body)` | `SellerService.getStatistics(id, api, body)` = `POST /sc/v1/sellers/{id}/{api}/statistics`；`res.data` 为 **JSON 字符串** |
| 数仓 `fb(api, body)` | `SellerService.getCustomerData` 或 `FbService.post` = `POST /sc/v1/sellers/{sellerId}/fb/data`，body 含 `api`；`res.data` 为 JSON 字符串 |

### 5.2 接口表 · 首页与衍生页

{cols: 7% 28% 9% 18% 22% auto}

| 方法 | 路径 | 服务前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | /sc/v1 · SellerService.get | id | `id name description metadata.initApp corpStatisticsVo.*` | 首页、数据 tab |
| GET | `/sc/v1/sellers/{sellerId}/staffs` | /sc/v1 · StaffsService.getList | `wxUserids status=ON wxCpStatus=1` | `data[0].position nickName avatar id` | 首页、数据、管理 |
| PUT | `/sc/v1/sellers/{sellerId}/staffs/{id}` | /sc/v1 · StaffsService.put | 员工对象 + `avatar` | — | 首页 |
| PUT | `/sc/v1/sellers/{sellerId}/metadata/initApp` | /sc/v1 · SellerService.updateMetadata | initApp 数组 | — | 首页（首次安装） |
| GET | `/sc/v2/sellers/{sellerId}/activities` | /sc/v2 · ActivityService.getList | `pageNum pageSize=5 type=CONNECT_SPACE` | `data[].id name sellerId metadata.guideCatalogId/marketShopId/partnerRole/customerRole`、`total` | 首页 |
| GET | `/sc/v3/partners` | /sc/v3 · partners.mcPartners | `activityType=CONNECT_SPACE append=ACTIVITY state=agreed partnerSellerId pageNum pageSize` | `data[].activity.* metadata.role`、`total` | 首页、数据 tab·互联 |
| GET | `/sc/v1/sellers/{sellerId}/partners` | /sc/v1 · partners.getList | `pageSize=999 state=agreed append=ACTIVITY activityId inviterSellerId?` | `data[].activity.metadata.partnerRole/customerRole metadata.role` | 首页·互联卡 |
| GET | `/cc/v1/contents` | /cc/v1 · ContentsService.getList | `catalogId type=SHOUTING sort=order,desc status=PUBLISHED pageSize=6` | `data[].id title`、`total` | 首页·互联卡 |
| GET | `/cc/v1/contents/{id}` | /cc/v1 · ContentsService.get | id | `data.title data.body`(HTML) | 服务指引 |
| POST | `/sc/v1/sellers/{sellerId}/common_seller_stat/statistics` | stat | `startDate=endDate=今天` | `[0].shop_nums seller_add_nums group_nums group_custome_nums` | 首页·品牌数据 |
| POST | `/sc/v1/sellers/{sellerId}/fb/data` | fb `/customer_statistics/c/table_data` | `startTime endTime userId=openId`（时间戳） | `[].date increase total lost` | 首页·员工数据、个人数据 |

### 5.3 接口表 · 数据 tab

{cols: 7% 30% 18% 22% auto}

| 方法 | 路径 / api | 入参 | 关键返回字段 | 看板 |
|---|---|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/tags`（tagsSc.getList） | `staffUserId=openId` | `data[].id name metadata.grade` | 战区（选标签） |
| GET | `/sc/v1/sellers/{sellerId}/shops`（shops.getList） | `wxStaffId status=PUBLISHED pageSize=100` | `data[].id name`、`total` | 门店（选门店）、DataRanking 我的排名 |
| GET | `/sc/v1/sellers/{sid}/shops/{id}`（shop.get） | `id sellerId` | `name media[0].url phone location.address type tags[].metadata.grade/id` | 门店 |
| GET | `/sc/v1/sellers/{sellerId}/shops/count`（shop.shopsCount） | `sellerId type(0城市/1战区) provinceCode? cityCode? wxTagId?` | `id name metadata.count/grade/parentId` | 企业·门店 |
| POST | `/sc/v1/sellers/{sellerId}/shops/province/lx/data`（shop.lxData） | `statDate sellerId=wpV3cNDAAAvsUNlzYH2yxBxy5e3dw9mA` | `provinceName shopCount gradeDatas[].grade/count/shopLxDatas[].shopName/lxNums` | 企业·运营·使用·拉新 |
| GET | `/bc/v1/tags/{id}`（tag.get） | id | `metadata.grade parentId` | 企业·门店（战区下钻） |
| POST | `/sc/v1/rpt/endpoint?api=rpt_task_stat_filter_type`（rpt.getData） | `level{n} corpId` | 数组，中文键：昨日新增/7日新增/30日新增/已完成任务/总任务数/未完成任务/门店/昨日完成任务 | 企业·任务、战区·任务数据 |
| POST | stat `connect_platform_data` | 无 | `[0].uv_nums_1 uv_nums_new_1 add_nums_1 lost_nums_1 seller_nums_* shop_nums_* contact_nums_* *_ratio` | 飞冰·总览 |
| POST | stat `vinci_connect_operate_data` | 无 | `[0].h5visit_nums h5visit_nums_new add_nums lost_nums h5visit_times group_customers_news_1 group_customers_lost_1 及 *_{1,7,30}_ratio` | 企业·基础/运营总览 |
| POST | stat `h5visit_stat_instant` ×3 | `startDate endDate`（`YYYY-mm-dd HH:MM`） | `stat_date pv uv` | 企业·实时访问 |
| POST | stat `common_seller_stat` | `startDate endDate` | `add_nums lost_nums seller_add_nums seller_lost_nums add_nums_fb* add_nums_7_day add_nums_30_day stat_date` | 企业·基础、每日新增好友 |
| POST | stat `vinci_rpt_custome_login_stat` | `startDate endDate` | `stat_date add_nums num0..num7 num15 num21 num30` | 企业·基础、留存 |
| POST | stat `h5visit_num` | `startDate endDate` | `stat_date h5visit_times h5visit_nums` | 企业·行为对比 |
| POST | stat `rpt_scancode_stat` | `{}` | `[0].scan_nums_1/2/3/4/5/6-10/10+` | 企业·到店次数 |
| POST | stat `scan_gender` | `startDate endDate` | `gender size` | 企业·画像 |
| POST | stat `vinci_shop_rpt_fb_customer_stat` | 区域/`level{n}`、`shopName? shopType?`、`ext.query.page{orders,pageNumber(0起),pageSize:20}` | `{list,total}`，行：`shop_eid shop_name lx_add_nums_* visit_num_* group_customers_news_* lx_all_nums group_users group_nums group_retain_custome_nums` | 企业·门店、战区·门店/排行 |
| POST | stat `rpt_daily_shop_data_stat` / `rpt_daily_area_shop_data_stat` / `rpt_seller_employee_stat` / `vinci_shop_level4_rpt_fb_customer_stat` | 地区/层级/`orderField` | 数组：`shop_eid shop_name all_nums lx_add_nums_1 employee_id` 等 | 企业·排行（DataRanking）、门店数据 |
| POST | stat `rpt_shop_contact_data_stat` | `shopId` | `desk_name all_nums visit_num_* lx_add_nums_*` | 门店·渠道 |
| POST | stat `rpt_shop_group_relate_stat` | `level4 shopName? ext.query.page` | `{list,total}` 群行 | 门店·群（水站） |
| POST | `/sc/v1/sellers/{sid}/ads_shop_qw_group_cust_day/statistics`（getCommunityData） | `statDate shopId fixSellerId` | 群行：`group_name lx_group_user_nums_yd/wk/mt lost_group_user_nums_yd/wk/mt group_id` | 门店·群（非水站） |
| POST | stat `vinci_seller_date_agg_shop_stat` | `startDate endDate level_name{grade}=标签名` | `lx_all_nums group_customers user_lost_nums(_all) lx_add_nums_* group_customers_lost* stat_date` | 战区·客户数据 |
| POST | stat `connect_private_data` | `startDate endDate userId="quanchao"`（写死） | 返回未消费 | 个人数据（重构删除此请求） |
| POST | fb `/user/c/userChatStat` | `dateFrom dateTo userId groupType=1` | `[0].all_chat_cnt message_cnt reply_percentage avg_reply_time chatCount conversationCount replyRatio replyMinute` | 个人·聊天 |

### 5.4 接口表 · 日历与辅助页

{cols: 7% 34% 20% 22% auto}

| 方法 | 路径 / api | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|
| POST | fb `/crowd/c/list` | `page=1 pageSize=999 userId` | `list[].id crowdName` | action-edit |
| POST | fb `/plan/c/info?id={id}` | `userId` | `config.executeTime/repeat/repeatType/repeatValue/stopDate/stopRepeat/stopTimes actions.actions[0].value.message(JSON: content, attachments) planName crowdId type id` | action-edit（编辑） |
| POST | fb `/plan/c/addOrUpdate` | `actions config id crowdId planName` | 代码未消费；重构需其返回计划 id（后端确认） | action-edit |
| GET | `/mc/v1/plans/{planId}`（plan.get） | planId | `data`（存 planInfo，未渲染） | action-edit |
| POST | `/mc/v2/tasks`（task_v2.post） | `owner seller name cover type attachments staffPosition catalogs startTime endTime metadate{config,actions} plan{id,name}` 等 | 代码未消费（后端确认） | action-edit |
| POST | fb `/plan/c/planFlow` | `page pageSize=10 planId userId` | `{total,list[].flowId date sent notSent}` | action-record（不可达） |
| POST | fb `/plan/c/groupSendStat?flowId=` | `userId` | `sentCustomer sentUser notFriend unSentCustomer unSentUser exceedLimit` | action-detail（不可达） |
| POST | fb `/plan/c/planFlowItem` / `/plan/c/planFlowUser` | `flowId page pageSize=10` | `{total,list[].memberName followUserName status sent externalUserId}` | action-detail（不可达） |
| UPLOAD | `${DOMAIN}/sc/v1/sellers/{sellerId}/files`（upload） | 视频文件 `type=VIDEO` | `data.url` | enclosure-setting（不重构） |

### 5.5 数据对象表

{cols: 18% 44% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| Staff | `id position nickName avatar` | position：`ADMIN` 管理员 / `AREA_MANAGER` 区域经理 / `MANAGER` 店长 / 其他（WAITER、HR 等） |
| Seller | `id name description metadata.initApp corpStatisticsVo.lxCustomerCount/corpGroupCustomerCount/corpGroupCount/todayIncreaseCustomerCount` | initApp：`[{appId, createTime, account}]` |
| Activity（互联空间） | `id name sellerId metadata.guideCatalogId marketShopId partnerRole customerRole` | type=`CONNECT_SPACE`；`partnerRole/customerRole` 为角色串，`indexOf(role)` 判断 |
| Partner | `activity metadata.role state` | state=`agreed` 已签约 |
| Content | `id title body` | type=`SHOUTING`；status=`PUBLISHED` |
| newList 项 | `id title url icon todo root fix navigateType customRole` | `todo:true` 弹开发中；`root` 职位白名单；`fix` 企业白名单 |
| 计划动作 | `planName crowdId type config{executeTime,repeat,repeatType,repeatValue,stopRepeat,stopTimes,stopDate} actions{actions[{code:GroupSend,name:群发,value{message}}]}` | repeatType：0 每天 / 1 每周 / 2 每月；stopRepeat：1 次数 / 2 日期 |
| 附件（enclosure） | `type value title disabled` | text / max_image / min_image / video / location / miniprogram{name,link_url,appid,image_url} / link{name,link_url,desc,image_url} |
| 表单项 | `id title checked required note form_type select_list disabled` | form_type：text 文本 / image 图片 / radio 单选 / checkbox 多选 |
| 附件项（addItem） | `msgtype` + `{imgUrl title url desc page appid content}` | msgtype：link / miniprogram / text |

### 5.6 本地存储 / 全局状态

{cols: 24% 22% auto}

| 键 | 读写方 | 含义 |
|---|---|---|
| `manager-version` | 管理 tab 读写 | `newVersion` / `oldVersion`（缺省 old）；只重构 newVersion |
| `account` | utils/getAccountInfo | 登录账户；`openId`、`seller.id` |
| `qw-accessToken` | request 拦截器 | 企微 token |
| `environment` | isQy | `wxwork` 为企微 |
| `appletCustom` | getCustomList | 定制企业菜单（新版管理 tab 未使用） |
| `dataFlag` | 数据 tab 读 | 传给 DataPage 的 `flag`，DataPage 未消费（重构删除） |
| 模块级 `connectPageConfig/partnersPageConfig/pageConfig` | 各页 | 分页游标（JS 模块变量）；重构放组件实例字段 |

## 六 · 继承与接缝

{cols: 24% auto}

| 依赖/接缝 | 说明 |
|---|---|
| taro-base utils | `getSellerId getSellerInfo getStaffInfo getStaffPosition getAccountInfo firstInitApp setFirstInitApp isQy getCustomList getOffsetDate getOffSetDateTime dateFormat vaildateData toast copyData` |
| taro-base 组件 | 见 3.2；echarts 原生组件 `/taro-base/echarts/ec-canvas`（宿主页 usingComponents 注册） |
| 企微能力 | `wx.qy.getAvatar`；contactPlugin open-data 显示姓名 |
| 入口（进本模块） | TabBar（00）；plan-detail（20）→ action-edit；task-addAndEdit / task-form（50）→ 三个任务辅助页；source-qw2-create（90）→ addItem |
| 出口（首页） | me；guide；seller-detail（30）；connect-detail / connect-partners-school / connect-market / connect-report-list / connect-edit（20） |
| 出口（数据） | 原 `/pages/subpackage/shop/shop-info|shop-ranking|definedtag-info|shop-task-ranking`（**未注册**）→ 重构：门店 60 `/subpages/shop/shop-detail/index?tab=data`，区域组件内下钻；`/pages/subpackage/groupchat/groupchat-detail`（30）；`/subpages/customer/user-detail`（30，仅 action-detail） |
| 出口（管理 newList） | 见原型 2.5 入口表，按 20–90 归属 |
| 出口（me） | `/pages/subpackage/order/order-list/index?type=corp`、`/pages/subpackage/coupon/coupon-list/index`（80） |
| 出口（action-edit） | `/pages/subpackage/attachment/attachment-edit/index`（00 公共附件编辑；原 eventChannel `addItem`/`updata`，重构统一 `saved`） |

## 七 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| **isQy** | 首页 `!isQy()` → 重定向商城；本模块只在企微内有效 |
| **首页角色** | 企业卡"查看信息"、互联卡、品牌数据仅 `position=='ADMIN'` |
| **数据看板角色** | 飞冰数据：seller=`wwa0eca081a49d28e9` 且 ADMIN；ADMIN：互联/企业/战区/个人/门店；AREA_MANAGER：战区/个人；其他：个人/门店 |
| **管理 newList 角色** | 管理和安全、组织和协同、线下零售网络：组 root `ADMIN`；线上客户网络：组 root `ADMIN/AREA_MANAGER/MANAGER`，素材项 `ADMIN`，卡券/接龙项 `ADMIN/AREA_MANAGER` |
| **fix 白名单** | newList 无任何 `fix` 项；机制：`!item.fix || item.fix.includes(sellerId)` |
| **版本切换白名单** | `versionChangeSeller`（src/config/let.ts，10 个 sellerId，含重复）且 ADMIN |
| **写死 sellerId**（重构集中到 `config/whitelist.js`，规则不变） | `wpV3cNDAAAvsUNlzYH2yxBxy5e3dw9mA`：企业·使用统计多出"拉新"；`wpV3cNDAAA7_b3ws0LuYGv3xQ6eT7nBg`：门店类型默认水站、排行走 level4 接口；`CONNECTID=6173cca2bdc100831077c057`：互联卡显示"活跃补贴报备" |
| **appId 写死** | getSellerInfo 对 3 个 appId 固定 seller（00 负责） |
| **平台限制** | 富文本用 `rich-text`；echarts 需 ec-canvas 且 canvas 层级高于普通视图（弹层遮挡问题）；页面栈 10 层 |

## 八 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| H3 | [[待确认: 新版管理 tab 是否要对 `appletCustom` 定制企业裁剪 newList（当前不裁剪）。建议默认：不裁剪，保留 `customRole` 字段备用]] |
| — | [[规划: 统计类接口统一封装 `stat(api, body)` 与 `fb(api, body)`，内部 `JSON.parse`，由 01 公共层提供；`rpt_task_stat_filter_type` 首行结构、`/plan/c/addOrUpdate` 与 `POST /mc/v2/tasks` 返回字段在联调时向后端确认]] |
