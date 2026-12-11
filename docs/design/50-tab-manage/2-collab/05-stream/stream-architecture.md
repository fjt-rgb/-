---
title: 上下游 架构
subtitle: 原生路由 · 组件组成 · 接口 · 数据对象与枚举 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/pages/tool/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/*/index.tsx, src/constants/typeList.ts, src/config/let.ts, taro-base/config/api.ts, taro-base/services/sc/sellerSpace.ts, taro-base/services/sc/seller.ts, taro-base/components/InfoPage/index.tsx, docs/design/_legacy/20-interconnect/ic-architecture.md, docs/design/_legacy/20-interconnect/ic-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/stream` 9 页；其中 `space-form` 也承接互联 Tab 的添加联盟。
> **② 接口** —— 上下游 `spaces`、商家 `sellers`、分组 `catalogs`、类型 `contents`、商家统计、动态 `footprints`。
> **③ 约束** —— 仅管理员；上下游与联盟共用 `spaces`，本节点一律排除联盟类型；页面回传统一 eventChannel。

## 一 · 原生路由与组件

{cols: 42% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/stream/index` | stream 分包 | 同名（原标题「团队」） |
| `subpages/stream/stream-list/index` | stream 分包 | 同名 |
| `subpages/stream/stream-detail/index` | stream 分包 | 同名 |
| `subpages/stream/space-form/index?kind=stream｜union` | stream 分包 | `stream-add` + `subpages/union/union-add` |
| `subpages/stream/group-list/index?kind=stream｜merchant&level=` | stream 分包 | `stream-group-list` + `template-group-list-merchant` |
| `subpages/stream/picker/index?kind=streamGroup｜stream｜seller&mode=` | stream 分包 | `group-select-list` + `template-select-list` |
| `subpages/stream/stream-seller-list/index` | stream 分包 | 同名 |
| `subpages/stream/stream-seller-detail/index` | stream 分包 | 同名 |
| `subpages/stream/pos-add/index` | stream 分包 | 同名 |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `stream-card` | 上下游卡：封面、名称、类型徽标、简介、创建人、时间、标签；可带勾选框 |
| `seller-card` | 商家卡：logo、名称、行业徽标、四项统计、时间；列表、选择页、商家分组共用 |
| 公共 `info-page` | 信息页头 + 底部分区切换 + 小程序码弹层（中枢、详情、商家详情） |
| 公共 `range-calendar` · `ec-chart`（图表分包） | 自定义日期；新增商家 / 商家总数折线 |
| 公共 `input-modal` · `empty` · `upload` · 企微 `contactPlugin` / 选人 | 分组命名、空状态、封面 / logo、管理员 |
| `utils/batch.js` | 批量请求并发执行，汇总成功 / 失败条数 |

**回传约定**：选择页统一 `picked{items, added, removed}`；表单页统一 `saved`；标签页沿用公共约定；不用内存全局对象与 `globalData`。

## 二 · 接口

{cols: 7% 46% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/spaces?pageNum=&pageSize=&notTypes=&nameLike=&type=&tagIds=&catalogId=&sort=` | 总数、列表、分组二级、选择页 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/spaces[/{id}]` | 详情、新建、编辑（管理员 / 标签 / 分组 / actors）、解散 |
| POST | `/sc/v1/sellers/{sellerId}/spaces/{parentId}/add/company` | 新增商家并挂到上下游 |
| GET | `/sc/v1/sellers?wxMiniAppFbContactInstalled=true&append=wx_cp_statistics&facilitatorId=&type=DEFAULT&catalogId=&nameLike=&sort=` | 商家总数、商家列表、商家选择页、商家分组二级 |
| GET | `/sc/v1/sellers?belongSellerId=` | 本月新增（取 `total`） |
| GET / PUT | `/sc/v1/sellers/{id}` | 商家详情；改管理员 / 阶段 / 标签 / 分组（`metadata.*`、`catalogs`） |
| POST | `/sc/v1/sellers` | 无上下游时新增商家（新版入口都带 `parentId`，保留兼容） |
| POST | `/sc/v1/sellers/{id}/common_seller_stat/statistics`（`startDate endDate`） | 折线：`stat_date add_nums seller_add_nums` |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=VINCI_SC_SPACE｜VINCI_SC_SELLER｜task_v2&targetId=` | 中枢两分区与详情的动态 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]?type=STREAM｜MERCHANT_GROUP｜STREAM_TYPE_MANAGE` | 分组增删改查；自定义类型目录 |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=STREAM_TYPE_MANAGE&catalogId=&status=PUBLISHED` | 自定义上下游类型 |
| GET | `/sc/v1/sellers/{sellerId}/members/{id}` · `/members` · `/clues` · `/opportunity` · `/spaces?companyId=` | 商家详情的关联对象 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 商家详情页头小程序码（上下游详情暂不生成，A18） |

## 三 · 数据对象与枚举

{cols: 16% 46% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| 上下游 space | `id type name brief expectNum parentId catalogs tags members actors[].{companyId, name, participants} metadata.{cover, logo, owner} createdTime` | `type`：`STREAM_JOIN` 加盟上下游（零售网络）· `STREAM_SUPPLY` 供应上下游（供应网络）· 或自定义类型的 content id；联盟类型见互联 Tab 架构，本节点排除 |
| 商家 seller | `id type name logo description shopCount catalogs metadata.{owner, stage, tags, corp_industry, corp_sub_industry, members_id} corpStatisticsVo.{yesterdayIncreaseCustomerCount, weekIncreaseCustomerCount, lxCustomerCount} facilitatorSellerCount defaultSellerCount` | `type`：DEFAULT 普通商户 · FACILITATOR 服务商 · 其它；`stage`：INTERNDED_MERCHANTS 意向商户 · FORMAL_SIGNING 正式签约 · OPENED_STORE 已开店 |
| 分组 catalog | `id name type order` | `type`：STREAM 上下游分组 · MERCHANT_GROUP 商家分组 · STREAM_TYPE_MANAGE 上下游类型目录；本地默认项「默认分组」 |
| 标签 | 上下游 `tags[]`；商家 `metadata.tags`（JSON 串，列表批量、详情、新增商家同一格式） | 标签类：`STREAM_TAG` · `MERCHANT_TAG` · `CUSTOME_SELLER` |

## 四 · 存储

本节点不新增本地存储。分页游标放页面实例；跨页数据只走 eventChannel。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 仅 `ADMIN`（管理 Tab「组织和协同」分组 `root:['ADMIN']`）；本节点 9 页 `onLoad` 先 `utils.isAdmin()`，非管理员只显示「仅企业管理员可用」、不发业务请求（同门店做法；`space-form` 只门控 `kind=stream`，`kind=union` 属互联 Tab；A47） |
| 企业微信 | 选人、通讯录名依赖企微能力，企业微信外不进入 |
| 联盟排除 | 总数、列表、选择页都带 `notTypes=<五种联盟>`（D11） |
| 白名单 | 商家列表对一个固定企业不带 `facilitatorId`，企业 id 读 `config/whitelist.js` |
| 写回 | 详情改 actors 时只做增量合并，不整体替换；批量操作并发并汇总 |

## 六 · 原页面去向

{cols: 42% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/stream/index` · `stream-list` · `stream-detail` · `stream-seller-list` · `stream-seller-detail` · `pos-add` | 重构 | 同名路由 |
| `stream-add` | 合并 | `space-form?kind=stream`（另承接互联 Tab 的 `kind=union`） |
| `stream-group-list` · `template-group-list-merchant` | 合并 | `group-list?kind=stream｜merchant` |
| `group-select-list` · `template-select-list` | 合并 | `picker?kind=` |
| `stream-type` · `seller-type` | 不重构 | 入口只在注释中（创建改走公共类型选择页） |
| `staff-select-list` · `stream-select-list` · `merchant-select-list` | 不重构 | 入口在注释中；后者文件头注明废弃 |
| `template-group-list` · `stream-staff-list` · `seller-add` · `pos-add-old` | 不重构 | 无任何入口或未注册 |
| `template-group-list-merchant?type=PLAN` 分支 | 不重构 | 新版只以商家分组进入 |
| 老「上下游」`pages/subpackage/updowngroup*` | 不重构 | 注册已注释、目录不存在 |
| 详情里指向互联活动各页的入口 | 不重构 | 均在注释块中（这些页经互联活动详情可达） |
