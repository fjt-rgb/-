---
title: 数据 Tab 架构
subtitle: Tab 壳内组件 · 子组件 · 统计接口 · 数据对象 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/data/index.tsx, taro-base/pages/data/index.tsx, taro-base/pages/data/components/**, taro-base/components/ConnectStatis/**, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/components/DataRanking/index.tsx, taro-base/components/CustomEcharts/index.tsx, taro-base/config/api.ts, taro-base/services/sc/seller.ts]
---

> **一分钟读懂**
> **① 组成** —— Tab 壳里的组件 `tab-data` + 五个看板子组件；不新增原生页。
> **② 接口** —— 绝大多数是统计封装 `stat(api, body)`（`POST /sc/v1/sellers/{id}/{api}/statistics`）与数仓封装 `fb(api, body)`，返回体是 JSON 字符串，由公共层解析。
> **③ 约束** —— 看板按职位裁剪；平台企业、拉新评分企业、水站企业三份名单集中到 `config/whitelist.js`。

## 一 · 原生路由与组件

{cols: 32% 14% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `components/tab-data`（Tab 壳内） | 主包（看板子组件与图表走分包异步化） | `src/pages/data/index` → `taro-base/pages/data/index` |

{cols: 30% auto}

| 子组件 | 职责 |
|---|---|
| `data-head` | 看板名 ⇄、二级选择 ⇄、切换弹层；职位未到显示骨架 |
| `data-platform` | 飞冰平台数据 · 总览（原 PagePlatform） |
| `data-corp` | 企业数据五个子页：基础 / 门店 / 排行 / 运营 / 任务（原 PageCorp + ShopRanking + DataRanking + ShopTaskRanking） |
| `data-area` | 战区数据四个子页（原 PageArea） |
| `data-owner` | 个人数据（原 PageOwner） |
| `data-shop` | 门店数据三个页签（原 ShopDataInfo） |
| `region-drill`（data-corp / data-area 内） | 区域卡 + 面包屑，维护 `path[]{level,type,id,name}` |
| `shop-stat-card` | 门店卡（门店 / 任务 / 战区门店共用） |
| `rank-list` | 冠军卡 + 筛选 + 我的排名 + 列表 |
| 公共（60） | `chart`（ec-canvas 封装：`init(option)`、`setOption(patch)`）、`seg-tags`、`search-sort-bar`、`city-picker`、`empty`、`skeleton`、横滚表格 |

宿主页的 `onPullDownRefresh` / `onReachBottom` 经 `selectComponent` 转调 `tab-data` 的 `refresh()` / `loadMore()`，再分派给当前子组件。互联数据看板（原 ConnectStatis）接口未定前不挂载。

## 二 · 接口

{cols: 7% 36% auto}

| 方法 | 路径 / api | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | 企业信息与 `corpStatisticsVo`（企微总客户数、客户群人数 / 总数、今日新增） |
| GET | `/sc/v1/sellers/{sellerId}/staffs?wxUserids=&status=ON&wxCpStatus=1` | 职位 |
| GET | `/sc/v1/sellers/{sellerId}/tags?staffUserId=` | 负责的战区标签 `id name metadata.grade` |
| GET | `/sc/v1/sellers/{sellerId}/shops?wxStaffId=&status=PUBLISHED&pageSize=100` | 绑定的门店；排行「我的排名」 |
| GET | `/sc/v1/sellers/{sid}/shops/{id}` | 门店头：图、名称、电话、地址、类型、标签 |
| GET | `/sc/v1/sellers/{sellerId}/shops/count` | 区域卡：`type` 0 城市 / 1 战区，`provinceCode cityCode wxTagId` |
| GET | `/bc/v1/tags/{id}` | 战区下钻取 `grade parentId` |
| POST | `/sc/v1/sellers/{sellerId}/shops/province/lx/data` | 拉新评分 · 各省战区（仅拉新评分企业） |
| POST | `/sc/v1/rpt/endpoint?api=rpt_task_stat_filter_type` | 任务统计（中文键，前端映射） |
| POST | stat `connect_platform_data` | 飞冰平台 · 昨日客户 / 商户数据与环比 |
| POST | stat `vinci_connect_operate_data` | 企业 · 运营总览昨日数据与环比 |
| POST | stat `h5visit_stat_instant` ×3 | 实时访问：当前 / 1 天前 / 7 天前，`pv uv` |
| POST | stat `common_seller_stat` | 新增 / 流失 / 飞冰渠道新增 / 每日新增好友 |
| POST | stat `vinci_rpt_custome_login_stat` | 留存 `num0..num7 num15 num21 num30` |
| POST | stat `h5visit_num` | 行为对比、客户数据「扫码人数」 |
| POST | stat `rpt_scancode_stat` | 到店次数分布 |
| POST | stat `scan_gender` | 性别画像 |
| POST | stat `vinci_shop_rpt_fb_customer_stat` | 门店列表 `{list,total}`，`ext.query.page{orders,pageNumber(0 起),pageSize:20}` |
| POST | stat `rpt_daily_shop_data_stat` / `rpt_daily_area_shop_data_stat` / `rpt_seller_employee_stat` / `vinci_shop_level4_rpt_fb_customer_stat` | 排行；门店数据客户数据 |
| POST | stat `rpt_shop_contact_data_stat` | 门店 · 渠道数据 |
| POST | stat `rpt_shop_group_relate_stat` / `/sc/v1/sellers/{sid}/ads_shop_qw_group_cust_day/statistics` | 门店 · 群数据（水站 / 非水站） |
| POST | stat `vinci_seller_date_agg_shop_stat` | 战区 · 客户数据 |
| POST | fb `/customer_statistics/c/table_data` | 个人 · 添加与流失 `[].date increase total lost` |
| POST | fb `/user/c/userChatStat` | 个人 · 与客户聊天 |

删除的请求：stat `connect_private_data`（写死测试账号、结果不用）、个人数据里的门店分页。

## 三 · 数据对象与枚举

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| 看板 | `key`：`platform` 飞冰平台 / `connect` 互联（隐藏）/ `corp` 企业 / `area` 战区 / `owner` 个人 / `shop` 门店 |
| 职位 | `ADMIN` 管理员 / `AREA_MANAGER` 区域经理 / `MANAGER` 店长 / 其他 |
| 区域节点 | `level`（0 全国、1 省 / 一级、2 市 / 二级、3 三级）`type`（0 城市 / 1 战区）`id name metadata.count` |
| 门店统计行 | `shop_eid shop_name lx_add_nums_{1,7,30} visit_num_{1,7,30} group_customers_news_{1,7,30} lx_all_nums group_users group_nums` |
| 排序 | `field,dir`，默认 `lx_add_nums_1,desc` |
| 门店类型 | 全部 / 餐饮 / 社区 / 水站 / 外卖 / 商城 / 知识 / 应用 / 招聘 |
| 任务统计（中文键映射） | 昨日新增 → `add_1`、7 日新增 → `add_7`、30 日新增 → `add_30`、昨日完成任务 → `done_1`、已完成任务 → `done`、总任务数 → `total`、未完成任务 → `undone`、门店 → `shop` |
| 环比 | `*_{1,7,30}_ratio`，≥0 绿、<0 红；缺失显示「—」 |

## 四 · 存储

不新增本地存储。原读取的 `dataFlag` 删除；分页游标与下钻路径放组件实例字段，组件 `attached` 时重置，切看板不清空已拉数据。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 看板可见性 | 平台企业管理员：平台 + 企业 / 战区 / 个人 / 门店；管理员：企业 / 战区 / 个人 / 门店；区域经理：战区 / 个人；其他：个人 / 门店 |
| 默认落点 | 管理员 → 企业；区域经理 → 战区；其他 → 个人 |
| 平台企业 | `config/whitelist.js` 平台企业名单（原页面写死企业 ID） |
| 拉新评分 | `config/whitelist.js` 拉新评分企业名单：使用统计多出「拉新」页签 |
| 水站门店 | `config/whitelist.js` 水站企业名单：门店类型默认水站、排行与门店数据走四级标签接口 |
| 统计返回 | `stat` / `fb` 的 `data` 为 JSON 字符串，公共层统一 `JSON.parse`，失败按空数据 |
| 图表 | ec-canvas 层级高于普通视图：弹层打开时隐藏画布或用 `type="2d"` |

## 六 · 原页面去向

{cols: 40% 12% auto}

| 原页面 / 视图 | 状态 | 去向 |
|---|---|---|
| `src/pages/data/index` → `taro-base/pages/data/index` | 重构 | `components/tab-data` |
| PagePlatform / PageCorp / PageArea / PageOwner / ShopDataInfo | 重构 | 五个看板子组件 |
| ConnectStatis（互联数据） | 暂不显示 | 接口确定后恢复（B1） |
| `/pages/subpackage/shop/shop-info`（未注册） | 合并 | 管理 › 门店 `shop-detail?tab=data` |
| `shop-ranking` · `shop-task-ranking`（未注册） | 合并 | 本组件内下钻 |
| `definedtag-info` | 删除 | 只作为属性传入，从未跳转 |
| taro-base `page-corp-new`、`corp-tab`、`*_1` 旧组件 | 不重构 | 新版未引用 |
