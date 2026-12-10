---
title: 门店 架构
subtitle: 原生路由 · 组件 · shopClassify 合并规则 · 接口 · 门店对象与五类归类 · 统计 API · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/shop/**, src/subpages/poi/radio-list/index.tsx, src/subpages/poi/template-select-list/index.tsx, src/config/let.ts, taro-base/config/shop.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/bc/tag.ts, taro-base/services/sc/configs.ts, taro-base/services/bc/configs.ts, taro-base/services/sc/activity.ts, taro-base/services/sc/coupon.ts, taro-base/services/sc/contents.ts, taro-base/services/cc/contents.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/footprints.ts, taro-base/services/xc/miniapps.ts, taro-base/utils/wx.ts, docs/design/_legacy/60-shop/shop-architecture.md, docs/design/_legacy/60-shop/shop-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/shop` 12 个原生页（另承载铺位节点的 `group-tag-list`、`tag-detail`）；`picker`、`classify` 被铺位、门店号、客户群等节点复用。
> **② 接口** —— 门店 `/sc/v1/sellers/{sellerId}/shops` REST + `count`、`count/by/location`；归类走 `sc tags`（查）、`bc tags`（增删改）、`sc catalogs`（网格）；激活码 `coupons`；裂变群 `configs`；统计 `/{api}/statistics`。
> **③ 关键规则** —— 门店 PUT 一律"取全量 → `shopClassify.merge` → PUT"；管理员 ⊆ 成员；跨企业门店带 `fixSellerId`，为空回落当前企业。

## 一 · 原生路由与组件

{cols: 40% auto}

| 原生页 | 原页面 |
|---|---|
| `subpages/shop/index` | 同名 |
| `subpages/shop/shop-list?type&level&id&cityCode&redirectUrl` | 同名 |
| `subpages/shop/shop-detail?id&fixSellerId&tab&scene` | `shop-detail` + `shop-info` |
| `subpages/shop/shop-edit?id/type&from&fixSellerId` | 同名 |
| `subpages/shop/shop-staff-list?shopId&fixSellerId&mode=remove` | 同名 |
| `subpages/shop/shop-money-list?id&name` | 同名 |
| `subpages/shop/classify?kind=org/group/grid/poiGroup/pobGroup&mode=manage/select&pid` | `defined-tag-list` + `defined-shopTag-list` + `shop-grid-list` + 铺位 `template-group-list` |
| `subpages/shop/picker?kind=shop/poi/pob/shopGroup/joinWay&mode&selected&context` | `shop-select-list` · `shop-grid-select-list` · `shop-checked` · `group-select-list` · `shop-select-configuration` · 铺位 `radio-list` · `template-select-list` |
| `subpages/shop/shop-city-list` | 同名 |
| `subpages/shop/shop-group-configuration` | 同名 |
| `subpages/shop/shop-group-setup?id` | 同名 |
| `subpages/shop/shop-tag-info?id` | 同名（目录原为 `shop-tag-Info`） |

{cols: 30% auto}

| 组件 / 工具 | 职责 |
|---|---|
| `info-page`（60 公共） | 首页与详情的头卡、底部图片 Tab、小程序码浮层 |
| `shop-card` | 门店列表卡（列表、classify、picker 共用，按场景显隐操作区） |
| `batch-bar` | 批量勾选栏（与铺位共用） |
| `drill-grid` | 城市 / 战区 / 自定义宫格与第 3 级胶囊 |
| `node-page` | classify 的"节点 + 子节点 + 关联对象"骨架 |
| `input-modal` | 新建 / 改名 / 三方 Code 输入弹窗 |
| `location-field` · `location-card` | 选点回填、位置卡（与铺位共用） |
| `ec-chart` | 首页折线、实时访问三线（裁剪版 echarts，放本分包） |
| `utils/shopClassify.js` | 见第二节 |

## 二 · shopClassify 合并规则

**门店身上五类归类混存在三处，任何一类的修改都只替换自己那一类。**

{cols: 18% 34% auto}

| 类 | 存放 | 识别 |
|---|---|---|
| shopTags 门店标签 | `tags[]` | `metadata.code == 'SHOP_TAG'` |
| orgNodes 管理架构 | `tags[]` | 有 `metadata.grade`（1–3）；一个门店只属一个节点 |
| groupTags 历史网格标签 | `tags[]` | `metadata.code == 'GROUP_TAG'`，只保留不编辑 |
| customTag 门店分组 | `customTags[0]` | 单选 |
| gridId 门店网格 | `metadata.shopGridId` | catalog id 或 `''` |

`read(shop)` 拆出五类；`merge(shop, patch)` 按 patch 中出现的类替换，其余原样，生成完整门店对象后 `PUT`。成员同理：`setMembers(shop, ids)` 时 `wxStaffs = wxStaffs ∩ ids`。所有调用点（详情设置、列表批量、classify 挂 / 摘、标签详情、编辑提交）都经它，配单测覆盖每种操作。

## 三 · 接口

服务前缀：`/sc/v1`、`/sc/v2`、`/bc/v1`、`/cc/v1`、`/xc/v1`；`{sellerId}` 由请求层替换（请求数据带 `sellerId` 时优先）。

{cols: 8% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/shops?pageNum&pageSize&nameLike&type&status&wxTagIds&customTagIds&provinceCode&cityCode&areaCode&id&createdTimeGte&createdTimeLte&metadataKey&metadataValue` | 列表、总数、节点 / 网格 / 标签下门店、按 id 批量补查 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/shops[/{id}]` | 详情（跨企业带 `sellerId`）、新建、全量更新、删除 |
| GET | `/sc/v1/sellers/{sellerId}/shops/count?type=0/1/2&provinceCode&cityCode&wxTagId` | 下钻宫格 `{id,name,metadata.count}` |
| GET | `/sc/v1/sellers/{sellerId}/shops/count/by/location` | 城市架构 `{pinyin, city{code,name}, count}` |
| GET | `/sc/v1/sellers/{sellerId}/tags?categoryCode=SELLER_DEFINED/GROUP_TAG/SHOP_TAG&type=CUSTOM_TAG&onlyTop&parentId&pageNum&pageSize` | 架构节点、分组、标签 |
| GET | `/bc/v1/tags?type=CUSTOM_TAG&onlyTop=true` | picker 选分组 |
| POST / PUT / DELETE | `/bc/v1/tags[/{id}]` | 新建节点（`category SELLER_DEFINED`，`metadata{grade,parentId}`，`topLevel`，`syncWithCpWx:false`）/ 分组（`type CUSTOM_TAG`）；改名、负责人 `staffs`；删除 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]?type=SHOPGRID` | 网格 |
| GET | `/cc/v1/contents?type=SHOP_TYPE_MANAGE&status=PUBLISHED`、`/cc/v1/contents/{id}` | 自定义类型与字段模板 `body.control_list` |
| GET | `/sc/v1/sellers/{sellerId}/coupons?moldId=-&status=NORMAL&pageNum&pageSize` | 激活码选择 |
| GET / PUT | `/sc/v1/coupons?code=` · `/sc/v1/coupons/{id}/activate/sellers/{sellerId}` | 核销激活码得 `certId` |
| GET | `/sc/v1/sellers/{sellerId}/staffs?status=ON&pageSize=1` | 员工总数（首页网格卡） |
| POST | `/sc/v1/sellers/{id}/{api}/statistics` | 统计，见第五节 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=sellerShop/VINCI_SC_SHOP/task_v2&targetId` | 动态 |
| GET | `/bc/v1/configs/{scene}` | 小程序码 scene → `id=…&fixSellerId=…` |
| GET / DELETE | `/sc/v1/sellers/{sellerId}/configs[/{id}]?type=GROUP_CHAT_JOIN_WAY` | 裂变群列表 / 删除 |
| POST | `/sc/v1/sellers/{sellerId}/configs/chat/add/join/way` · `/configs/chat/{id}/update/join/way` | 裂变群新建 / 编辑 `{autoCreateRoom:1, chatIdList, remark, roomBaseId, roomBaseName, scene:2, shopId[, configId]}` |
| GET | `/sc/v2/sellers/{sellerId}/activities[/{id}]?type=GROUP_CHAT&status=PUBLISHED` | 种子群名、群关联门店 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 小程序码 |
| GET | 后端逆地址解析代理（新增） | 选点回填，前端不持位置服务 key |

## 四 · 数据对象与枚举

{cols: 14% 50% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| 门店 shop | `id name description type status seller{id} contactName phone location{address,province{code,name},city,area,longitude,latitude} address province city area gps media[]{layout,type,order,url} couponCode tags[] customTags[] wxEmployees[] wxStaffs[] wxGroupChats[] metadata{certId,thirdShopCode,groupLink,thirdBinding,shopGridId,custom} createdTime cert{endTime}` | `status`：PUBLISHED 已上架 · TRASHED 下架 · STASH · UNAUDITED · CLOSED · DELETED · TERMINATION；`media.layout`：COVER 头图 · BANNER 环境照 |
| 门店类型 | 零售 RESTAURANT 实体 · MALL 商城 · KNOWLEDGE 知识；电商 INSPECT_WXXD · INSPECT_JD · INSPECT_TB · INSPECT_TM · INSPECT_PDD · INSPECT_DY；O2O 大众点评 / 抖音 / 美团 / 饿了么；列表另有 WECHAT_STORE；自定义 = contents id | 类型名统一一张映射表（原详情只认 6 个，电商与自定义显示为空） |
| 三方绑定 | `metadata.thirdBinding` JSON 串 `[{code,name,background,thirdCode}]` | 1 大众点评 · 2 抖音 · 3 快手 · 4 美团外卖 · 5 饿了么 · 6 小红书 · 7 高德 |
| 裂变群配置 | `key`(configId) `value`(JSON `join_way{chat_id_list,room_base_id,room_base_name,remark}`) `metadata{qrCode,errCode,shopId,configRes}` | `errCode` 有值 = 关闭 |
| picker 回传 | `picked{added: ids, removed: ids, items: 对象[]}` | — |

## 五 · 统计 API（`POST /sc/v1/sellers/{id}/{api}/statistics`）

{cols: 36% auto}

| api | 用处 |
|---|---|
| `vinci_seller_shop_count_stat` `dateType=7/30` | 首页门店折线 `month shopcount totalshopcount` |
| `vinci_date_shop_group_data_stat` | 首页网格折线 `gridcount totalgridcount` |
| `rpt_daily_shop_data_stat` `shopId` | 详情门店数据 `lx_all_nums group_retain_custome_nums group_nums lx_add_nums_1/7/30` |
| `vinci_shop_level4_rpt_fb_customer_stat` `level4` | 服务站类型门店的统计 |
| `rpt_shop_contact_data_stat` `shopId` | 数据 › 渠道 |
| `ads_shop_qw_group_cust_day` `statDate shopId` | 数据 › 群数据 |
| `rpt_shop_task_stat` | 数据 › 任务（入参待 B1，原写死测试企业） |
| `h5visit_stat_instant` · `vinci_connect_operate_data` · `common_seller_stat` · `vinci_shop_rpt_fb_customer_stat` · `rpt_shop_group_relate_stat` | 数据 › 基础（原 shop-info 的客户数据、实时访问、昨日数据） |

## 六 · 存储与回传

不新增本地存储；原 `setBackInfo`（`BasicTypeForm` / `typeDetail` / `OtherTypeList`）与模块级 `pageConfig` / `levelData` 改为 eventChannel 与页面 data。回传事件统一 `picked`（选择）与 `saved`（表单保存）。

## 七 · 硬约束

{cols: 22% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 入口整组 `root:['ADMIN']`；本节点页面 `onLoad` 再判断（`picker` 除外，由调用方负责） |
| 企业微信 | 选人、姓名 open-data、打开群聊仅企微 |
| 跨企业 | `fixSellerId` 随请求作 `sellerId`；从网格 / 架构 / 标签页进入也带上；为空回落当前企业 |
| 写法 | 门店 PUT 一律取全量 + `merge` |
| 位置 | `requiredPrivateInfos:['chooseLocation']`；逆地址解析走后端 |
| 包体 | echarts 裁剪版在本分包；铺位分包复用同一份需抽共享分包，避免两份 |

## 八 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/shop/index` · `shop-list` · `shop-edit` · `shop-staff-list` · `shop-money-list` · `shop-city-list` · `shop-group-configuration` · `shop-group-setup` | 重构 | 同名 |
| `subpages/shop/shop-detail/index` | 重构 | 同名，`tab=` 参数 |
| `subpages/shop/shop-info/index` | 合并 | `shop-detail?tab=data` |
| `subpages/shop/shop-tag-info/index` | 重构 | 同名，目录小写 |
| `subpages/shop/defined-tag-list/index` | 合并 | `classify?kind=org/group` |
| `subpages/shop/defined-shopTag-list/index` | 不重构 | 选择结果原本无效，分组统一为 CUSTOM_TAG |
| `subpages/shop/shop-grid-list/index` | 合并 | `classify?kind=grid` |
| `subpages/shop/shop-select-list` · `shop-grid-select-list` · `shop-checked` · `group-select-list` · `shop-select-configuration` | 合并 | `picker` |
| `subpages/poi/radio-list/index` · `subpages/poi/template-select-list/index` | 合并 | `picker?kind=shop/poi/pob` |
| `subpages/shop/group-tag-list` · `tag-detail` | 归铺位节点 | 见 [铺位 架构](../07-poi/poi-architecture.md) |
| `subpages/shop/shop-template-edit` · `shop-rule` · `shop-rule-edit` · `shop-event-list` · `shop-ranking` · `shop-task-ranking` · `definedtag-info` · `shop-group-list` | 不重构 | 新版无入口（入口在注释、未渲染列表或已注释分包） |
| 清单外 `group-tag-info` · `group-tag-edit` · `defined-couponCode-list` · `shop-select-option` · `shop-ip` · `shop-grid-detail` | 不重构 | 无外部入口或未注册 |
| `pages/subpackage/place/place-list` · `place-edit` | 不重构 | 新版不可达；由 [门店号](../09-ip/ip-architecture.md) 承接（A17） |
