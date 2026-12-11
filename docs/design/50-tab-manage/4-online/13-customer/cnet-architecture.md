---
title: 客户 架构
subtitle: 原生路由 · 组件组成 · 接口 · 数据对象与枚举 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/pages/tool/index.tsx, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/inspection-template-list/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/subpages/customer/customer-limit/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, src/pages/subpackage/groupchat/groupchat-detail/index.tsx, src/pages/subpackage/groupchat/groupchat-template-list/index.tsx, src/pages/subpackage/groupchat/groupchat-template-edit/index.tsx, src/pages/subpackage/employee/employee-list/index.tsx, taro-base/services/sc/seller.ts, taro-base/services/mc/activity.ts, taro-base/services/mc/tasks.ts, taro-base/services/sc/configs.ts, taro-base/services/xc/cps.ts, docs/design/_legacy/30-customer/cus-architecture.md, docs/design/_legacy/30-customer/cus-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— `subpages/customer` 分包 8 页 + `pages/subpackage` 下模板 2 页、门店群配置 1 页、员工列表 1 页，共 12 个原生页；客户列表复用 `customer-list` 组件。
> **② 接口** —— 企业与统计（`sellers`、`statistics`）、客户（`members`）、客户群（`sc/v2 activities`）、分组（`catalogs`）、群发（`mc/v1 tasks`）、模板（`configs`）、门店（`shops`）、员工（`staffs`、企微通讯录搜索）、动态（`footprints`）。
> **③ 约束** —— 入口仅管理员 / 区域经理 / 店长；页间回传统一 eventChannel；企微通讯录与插件只能真机验证。

## 一 · 原生路由与组件

{cols: 44% 14% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/customer/index` | 客户分包 | 同名 |
| `subpages/customer/customer-list/index` | 客户分包 | 同名（`scope=manage`） |
| `subpages/customer/clientele/index` | 客户分包 | `clientele` + `clientele-select-list`（`mode=pick`） |
| `subpages/customer/groupchat-detail/index` | 客户分包 | `subpages/customer/groupchat-detail` + `customer-base` + `pages/subpackage/groupchat/groupchat-detail`（群画像） |
| `subpages/customer/clientele-group-list/index` | 客户分包 | 同名（一级 / 二级） |
| `subpages/customer/inspection-template-list/index` | 客户分包 | 同名 |
| `subpages/customer/customer-edit/index` | 客户分包 | 同名（设置群发） |
| `subpages/customer/customer-limit/index` | 客户分包 | 同名 |
| `pages/subpackage/groupchat/groupchat-template-list/index` | 公共分包 | 同名 |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | 公共分包 | 同名 |
| `pages/subpackage/groupchat/groupchat-list/index` | 公共分包 | 同名（门店群配置） |
| `pages/subpackage/employee/employee-list/index` | 公共分包 | 同名 |

{cols: 26% auto}

| 组件 | 职责 |
|---|---|
| `customer-list`（与客户 Tab 共用） | `scope=manage`：类型 / 渠道网格、渠道与标签下拉、批量编辑标签底栏 |
| `seg-tabs` | 枢纽三页签、群详情两页签（原 InfoPage 底部页签） |
| `group-card` | 群卡片：群名人数、公告、关联门店、群主时间、操作位 / 勾选位 |
| `grid-radio` | 三列网格单选，再点取消（原 CustomGridChecked） |
| `trend-list`（公共） | 动态时间线（原 Trends） |
| `ec-chart`、`date-range-sheet`（公共） | 群趋势折线、区间日历 |
| 企微插件 `contactPlugin` | 员工姓名 |

## 二 · 接口

服务前缀：`SC=/sc/v1`、`SC2=/sc/v2`、`MC=/mc/v1`、`XC=/xc/v1`；统计接口 `POST /sc/v1/sellers/{id}/{api}/statistics` 的 `data` 为 JSON 字符串，统一在请求层解析。

{cols: 9% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | 企业客户总数、今日新增 |
| POST | `/sc/v1/sellers/{id}/common_seller_stat/statistics` | 客户新增 / 流失、飞冰口径 |
| POST | `/sc/v1/sellers/{id}/vinci_rpt_custome_login_stat/statistics` | 昨日（飞冰） |
| POST | `/sc/v1/sellers/{id}/vinci_seller_group_data_stat/statistics`（`dateType=10, corpId, startDate, endDate`） | 客户群趋势 |
| POST | `/sc/v1/sellers/{id}/rpt_employee_customer_limit_stat/statistics` | 好友上限员工 |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=CUSTOMET_TYPE_PATTERN&status=PUBLISHED` | 客户类型 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=&targetId=` | 客户 / 客户群 / 单群动态 |
| GET · PUT | `/sc/v1/sellers/{sellerId}/members[/{id}]?memberType&addWay&tagIds&shopIds&realNameLike&sort&staffWxUserid` | 客户列表；批量追加标签 |
| GET · PUT | `/sc/v2/sellers/{sellerId}/activities[/{id}]?type=GROUP_CHAT&catalogId&shopId&actorId&nameLike&createdTimeGte&sort` | 客户群列表、详情、写分组（统一 sc/v2，见 D6） |
| GET · POST · PUT · DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]`（`type=GROUP_CHAT`） | 客户群分组 |
| PUT | `/sc/v1/sellers/{sellerId}/shops/{id}`（`wxGroupChatIds, wxGroupChats` 或 `metadata.groupLink`） | 关联门店、门店社群、裂变群链接 |
| GET | `/sc/v1/sellers/{sellerId}/configs?type=GROUP_CHAT_JOIN_WAY` | 门店裂变群链接候选 |
| GET | `/mc/v1/tasks?type=GROUP&sellerId&nameLike&sort&pageNum&pageSize=10` | 群发列表 |
| GET · POST · PUT · DELETE | `/sc/v1/sellers/{sellerId}/configs[/{id}]`（`type=GROUP_CHAT_TEMPLATE`） | 客户群模板 |
| GET | `/sc/v1/sellers/{sellerId}/staffs?status=ON&wxCpStatus=1&wxUserids&nameLike&pageNum&pageSize` | 员工列表；企微选人后换员工 |
| POST | `/xc/v1/cps/token/contact/search`（`queryWord, sellerId`） | 员工姓名搜索（企微通讯录） |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 群二维码 |

## 三 · 数据对象与枚举

{cols: 20% auto}

| 对象 | 关键字段 / 枚举 |
|---|---|
| 客户群 Activity | `id name realNum brief shops[] owner{id,nickName} createdTime startTime catalogs[] tags[] actors[{id,metadata{name,type,joinTime,exitTime,userId}}]`；`type=GROUP_CHAT` |
| actor.metadata.type | `'1'` @企业微信 · `'2'` @微信（可跳客户画像）；`exitTime` 有值 = 已流失 |
| 分组归属 | 入组 `catalogs:[分组]`；出组 `catalogs:[{id:'default',name:'默认分组'}]` |
| 群动态 changeType | create 创建群 · delete 解散群 · update + change_name / change_notice / change_owner / add_member / del_member |
| memberType 客户类型 | 内容 `CUSTOMET_TYPE_PATTERN` 的 `id`；内置 `MEMBER_TYPE_GROUPON` 团餐客户 · `MEMBER_TYPE_FRANCHISEE` 加盟商客户 · `MEMBER_TYPE_CHANNEL` 星图达人 |
| addWay | 同 [客户 Tab 架构](../../../30-tab-customer/customer-architecture.md) |
| 模板 Config | `id key value(客服 JSON 数组) metadata{ownerList,ownerIds}`；`ownerIds` 为员工 `nickName` 逗号串 |
| 裂变群链接 Config | `metadata.configRes`（JSON）`join_way{config_id,room_base_name}` |
| `common_seller_stat` | `stat_date add_nums lost_nums seller_add_nums seller_lost_nums add_nums_last_day add_nums_7_day add_nums_30_day add_nums_fb add_nums_fb7 add_nums_fb30` |
| `vinci_seller_group_data_stat` | `date group_customers_news group_users_news_all group_customers_retain group_customers_lost group_customers_retain_all group_customers_lost_all` |

## 四 · 页间回传与存储

{cols: 34% auto}

| 合同 | 内容 |
|---|---|
| `clientele?mode=pick` | 收 `selectedIds`、`single`；发 `picked{list}`、`removed{item}`（原 `finishShopSelectList` / `handleRemove` / `finishChatSelectList`） |
| `employee-list` | 收 / 发 `staffList` |
| `groupchat-list` | 收 `openChatList{shopInfo,selectedList,metadata}`；无门店 id 时发回结果 |
| 标签选择页 | 发 `openTagSelectList{searchParams:{categoryCode},selectedTagList}`，收 `finishTagSelectList` |
| 门店选择页 | `shop-select-list?isBack=true`，收 `finishShopSelectList` |

本节点不新增本地存储；分页状态放各自 Page data（原模块级 `pageConfig` 在一级 / 二级分组页之间串扰）。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 管理菜单「客户」仅 `ADMIN / AREA_MANAGER / MANAGER`；客户列表非管理员强制 `staffWxUserid=自己`。全企业数据页 `onLoad` 先 `lib/me.canManage()`（同上三职位），店员只显示「暂无权限，请联系管理员」、不发业务请求：枢纽 `index`、群聊列表 `clientele`（带 `actorId` 的客户画像入口除外）、客户群分组、客户群群发、设置群发、好友上限（A47）。客户列表（已按本人过滤）、客户画像 / 群详情 / 商户详情等店员从客户 Tab 可达的页不门控 |
| 企业微信 | 模板编辑选人用 `selectEnterpriseContact`（`mode=multi, type=['user'], fromDepartmentId=0`）；员工姓名只能经插件显示，无法按姓名排序 |
| 回传 | 一律 `wx.navigateTo({events})` + `getOpenerEventChannel`，不用 `setBackInfo` 等内存全局对象 |
| 包体 | `ec-chart` 只在客户分包引入 |

## 六 · 原页面去向

{cols: 44% 14% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/customer/index` · `customer-list` · `clientele-group-list` · `inspection-template-list` · `customer-edit` · `customer-limit` | 重构 | 同名 |
| `subpages/customer/clientele` + `clientele-select-list` | 合并 | `clientele?mode=list｜pick`；门店节点群设置等调用方改路由 |
| `subpages/customer/groupchat-detail` + `customer-base` + `pages/subpackage/groupchat/groupchat-detail` | 合并 | `subpages/customer/groupchat-detail`；门店号详情、门店信息、侧边栏改路由，过渡期旧路由 `redirectTo` |
| `pages/subpackage/groupchat/groupchat-template-list` · `groupchat-template-edit` · `groupchat-list` | 重构 | 同名 |
| `pages/subpackage/employee/employee-list` | 重构 | 同名 |
| 老版管理页入口（群聊列表、创群模板、裂变群模板、好友上限、批量加好友） | 不重构 | 只在 `oldVersion` 渲染 |
| `groupchat/fission-list` · `groupchat-edit` · `groupStaff-select-list` · `customer/groupchat-dynamic` · `template-inspection-info` · `inspection-template-edit` · `customer/tag-group-list` · `customer-tag-edit` · `customer-add` | 不重构 | 老版入口、孤儿页或注册已注释 |
| 旧「客户」模块里的 `order/order-list`、`coupon/coupon-list` | 移出 | 归 [交易](../../3-offline/12-trade/trade-overview.md) / [卡券](../15-coupon/coupon-overview.md) |
| 旧「客户」模块里的 `market/market-list`、`market/market-pay`（普通微信商城） | 移出 | 归 [应用壳](../../../00-app/app-overview.md)（A1） |
