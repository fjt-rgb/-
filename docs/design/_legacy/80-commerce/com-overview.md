---
title: 商品 · 交易 · 卡券 · 接龙 总览
subtitle: 管理页新版"线下零售网络 / 线上客户网络"里的四个经营入口 · 四个 InfoPage 首页 + 列表 / 详情 / 分组 · 卡券的创建与列表走原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/product/index.tsx, src/subpages/product/product-list-new/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/subpages/product/product-info/index.tsx, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/coupons/index.tsx, src/pages/subpackage/coupons/coupons-detail/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/subpages/activitys/index.tsx, src/subpages/activitys/activitys-list-two/index.tsx, src/subpages/activitys/activitys-detail/index.tsx, src/constants/typeList.ts, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 这是什么** —— 管理页新版（`manager-version=newVersion`）的四个经营入口：**商品**（商品库 + 分组 + 标签）、**交易**（订单列表 + 订单详情，只读）、**卡券**（券模板的创建 / 列表 / 详情 + 卡券分组）、**接龙**（接龙活动列表 + 详情 + 分组）。
> **② 给谁** —— 商品、交易只对 `ADMIN` 可见；卡券、接龙对 `ADMIN`、`AREA_MANAGER` 可见（入口在 `pages/tool/index.tsx` 的 `newList`，页面内部不再校验职位）。
> **③ 能做什么** —— 商品：建 / 改 / 上下架 / 删 / 打标签 / 归组；交易：看订单与金额（无退款、无改单）；卡券：新建现金券 / 折扣券（原生页）、看领用与"核销"统计、打标签、归组；接龙：浏览、打标签、归组、批量回收（**不能新建接龙**）。
> **④ 页面规模** —— 旧代码新版可达 31 页（29 个 Taro 页 + 2 个原生页 `couponList` / `createCoupon`），按重构原则合并重复页后为 **20 个页面**；另 26 个旧页只在死代码或老入口可达，列入台账排除项。
> **⑤ 最该注意** —— 这是重构不是搬运：旧代码是需求，三套列表 / 分组 / 选择页合并、缺陷直接修；首页统计多为写死占位，接哪个接口待业主定；商品价格"分 / 元"口径不一；退款、交易规则、接龙模板 / 大转盘在新版**都不可达**。

## 一 · 定位与用户

{cols: 16% 22% auto}

| 入口（管理页新版卡片） | 可见职位 | 定位 |
|---|---|---|
| **线下零售网络 › 商品** `/subpages/product/index` | `ADMIN` | 企业商品库：按类型（堂食 / 外卖 / 商场 + 自定义类型）、分组、标签管理商品；"菜单"Tab 是半成品 |
| **线下零售网络 › 交易** `/pages/subpackage/transaction/index` | `ADMIN` | 企业订单的只读看板与列表，订单来自交易中心 `tc` 服务 |
| **线上客户网络 › 卡券** `/pages/subpackage/coupons/index` | `ADMIN` `AREA_MANAGER` | 企业券模板（`coupon-molds`）的建、查、标签、分组；"卡券包"Tab 只有模板入口 |
| **线上客户网络 › 接龙** `/subpages/activitys/index` | `ADMIN` `AREA_MANAGER` | 企业接龙 / 营销活动（14 种类型）的列表、详情、标签、分组；创建在小程序 C 端，不在此 |

用户是企业管理员和区域经理，在企业微信内使用。四个首页都是 `InfoPage` 壳：橙色头部 + 介绍 + "创建一个X"大按钮 + 底部 Tab（业务 Tab / 管理 Tab）。

## 二 · 全景图

```
管理页(newVersion)
 ├─ 商品 index ──┬─ 企业全部商品 → product-list-new ─┬─ 卡片 → product-info ─┬─ 编辑 → product-edit-new
 │               │                                   │                       └─ 商品分组 → group-select-list
 │               │                                   └─ 新增商品 → (compon)select-type-list → product-edit-new
 │               ├─ 创建一个商品 → (compon)select-type-list → product-edit-new ─ 关联门店/分组 → group-select-list
 │               ├─ 商品类型格 → product-list-new?type ； 查看全部 → product-list(旧版样式) → product-info
 │               ├─ 菜单Tab: 企业全部菜单 → product-shop-list → product-info?shopId ； 创建一个菜单 → coupons-edit(!)
 │               └─ 管理Tab: 商品分组 → template-group-list-product ─ 添加商品 → product-select-list
 ├─ 交易 index ──── 企业今日订单额 → new-list → transaction-detail
 ├─ 卡券 index ──┬─ 创建一个卡券 → [原生]createCoupon ─ 选择门店 → [原生]assistantShopList
 │               ├─ 企业全部卡券数 / 卡券类型 → [原生]couponList → coupons-detail ─ 卡券数据 → [原生]createCoupon?id
 │               ├─ 卡券包Tab: 全部卡券包数 → coupons-list → coupons-detail ； 卡券包模板 → (template)template-manage-list → coupons-template-edit
 │               └─ 卡券分组 → coupons/template-group-list ─ 添加卡券 → coupons-select-list
 └─ 接龙 index ──┬─ 企业全部接龙活动数 → activitys-list-two ─ 卡片 → activitys-detail ─┬─ 接龙数据 → activitys-info
                 ├─ 数字区 / 活动类型格 → activitys-list ─ 卡片 → activitys-detail       └─ 接龙分组 → activitys/group-select-list
                 └─ 接龙分组 → activitys/template-group-list ─ 添加接龙 → activitys-select-list
```

1. **四个首页同构**：InfoPage 首页 → "企业全部X"进列表 → 卡片进详情（也是 InfoPage）→ 详情第二个 Tab 是"设置"（分组 / 标签）。
2. **卡券的写操作在原生页**：Taro 首页的"创建一个卡券"和"企业全部卡券数"都跳 `src/native/page/workspace/couponActivity/*`，原生列表点卡片再回到 Taro 的 `coupons-detail`。
3. **商品和接龙各有两套列表**：商品 `product-list-new`（新卡片，主列表）与 `product-list`（旧样式，从"查看全部"进）；接龙 `activitys-list-two`（mc 服务、带分组筛选与批量）与 `activitys-list`（sc v2 服务、带参与人摘要）。两套都新版可达；按重构原则各合并为一个列表页（商品另并入菜单列表 `product-shop-list`），见原型第二节合并总表。

## 三 · 核心能力

{cols: 18% 42% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 商品建档 | 名称、类型、关联门店、分组、描述、封面图、横幅图、价格、库存、销售单位、标签 | product-edit-new（新）· product-edit（互联市场"我要上架"复制） |
| 商品检索 | 按分组、类型、标签、名称搜，50 条一页，下拉刷新 + 触底加载 | product-list-new · product-list · product-shop-list |
| 商品运营 | 上架 / 下架、删除、批量改标签、批量回收、改分组 | product-list-new · product-info |
| 商品分组 | 建 / 改名 / 删分组，组内添加 / 移除商品 | template-group-list-product · product-select-list · group-select-list |
| 订单看板 | 订单列表（按状态筛）、订单详情（商品明细、合计 / 优惠 / 应付、买家、来源） | transaction index · new-list · transaction-detail |
| 券模板创建 | 现金券（元→分）/ 折扣券（0–100），满额或无门槛，一次最多 5 档面额，固定日期或领取后 N 天，适用门店与业务场景 | 原生 createCoupon |
| 券模板查看 | 列表按类型 / 名称筛，详情看总量、已领用、标签 | 原生 couponList · coupons-list · coupons-detail |
| 卡券分组 / 标签 | 建分组、组内加 / 移券；给券打 `COUPON_TAG` | coupons/template-group-list · coupons-select-list · coupons-detail |
| 接龙浏览 | 14 类接龙按类型 / 分组 / 标签 / 门店筛，看参与人数、创建人 | activitys-list-two · activitys-list · activitys-detail |
| 接龙分组 / 标签 | 建分组、组内加 / 移接龙；改单个接龙的分组；批量打 `ACTIVITY_TAG`；批量回收 | activitys/template-group-list · activitys-select-list · group-select-list · activitys-list-two |
| 动态 | 四个首页与各详情的"最新动态"时间线（footprints 日志） | 各 index / detail |

## 四 · 典型场景

{cols: 20% auto}

| 场景 | 步骤 |
|---|---|
| 管理员新建一个外卖商品 | 商品首页 → "创建一个商品" → 选择类型页点"外卖商品" → 创建商品页填名称、选关联门店、上传封面与横幅、填价格 → 保存 → 跳回商品列表 |
| 给一批商品换标签 | 商品列表 → 底部"批量操作" → 勾选 → "编辑标签" → 标签选择页选 `PRODUCT_TAG` → 完成，列表刷新 |
| 查今天的订单 | 交易首页 → "企业今日订单额" → 订单列表按"已支付"筛 → 点订单看明细与应付金额 |
| 发一张满 100 减 10 的现金券 | 卡券首页 → "创建一个卡券" → 原生新建优惠券页：名称、现金券、满额可用、满 100 优惠 10、库存、有效期、选择门店 → 发布 |
| 把门店的接龙归组 | 接龙首页 → 管理 Tab → 接龙分组管理 → 添加分组 → 进分组 → 添加接龙 → 在选择列表里点加入 |

## 五 · 与其它模块的分工

{cols: 22% 26% auto}

| 模块 | 关系 | 说明 |
|---|---|---|
| 00 应用壳 | 入口 | 管理页 `newList` 卡片与职位过滤；原生分包 `src/native` 的注册与请求层（00 也会提到 `couponActivity`，以本模块为准） |
| 01 公共组件 | 依赖 | `InfoPage` `Table` `Filter` `EchartsOptions` `CustomEcharts` `CustomGridChecked` `Trends` `ImageUpload` `Empty` `LookBtn`；`compon/list/select-type-list` `compon/list/template-list` `compon/list/trends-list` `compon/tag/tag-select-list` |
| 20 互联 | 入口 | `connect-detail` / 首页活动卡 → `connect-market` → 本模块 `product-detail` →（我要上架）`product-edit` |
| 30 客户 | 入口 | `customer-moment` → `activitys-detail`；`user-detail-new` → 原生 `couponList?thirdUnionId`（参数未被使用） |
| 60 门店 / 铺位 | 入口 | `shop-detail` → `product-list-new?shopId` / `new-list?shopId` / `activitys-list-two?shopId` / 原生 `couponList?shopId`；`shop-grid-detail`、`poi-detail`、`pob-detail` → `product-shop-list` / `activitys-list` / `couponList` / `new-list` |
| 40 企业管理（商务中心 / 标签中心） | 出入口 | `business-center` → `new-list`；本模块的标签管理跳 `pages/subpackage/tag/tag-group-list?type=PRODUCT_TAG / TRANSACTION_TAG / COUPON_TAG / ACTIVITY_TAG` |
| 模板中心 `pages/subpackage/template` | 出入口 | 卡券包模板走 `template-manage-list?type=COUPON_TEMPLATE / SHOP_TEMPLATE&url=coupons-template-edit` |
| 原生 `workspace/productAdd`、`takeaway/*` | **间接调用** | "企业全部商品"传给 `product-list-new` 的 `redirectUrl` 未被读取；但"菜单"链路 `product-shop-list` 会把 `redirectUrl` 继续传给 `/subpages/shop/shop-list`，后者点门店时跳 `navigator?shopId=&shopType=` 进入原生门店商品页（源码 `product-shop-list/index.tsx:123`、`shop/shop-list/index.tsx:507`），重构后对应 00 模块的 `pages/store-product`；`productAdd` / `productAdd_ta` / `catalogs_ta` 只被原生 `workspace/product/product` 与 `workcenter/sc/position/list` 调用，不属本模块 |

## 六 · 待确认与规划

只列产品口径；技术缺陷的"原行为 → 重构后行为"见原型第六节。

- [[待确认: 商品价格以"元"还是"分"为准（现存数据两种都有）。]]
- [[待确认: 四个首页的占位统计（商品数、订单额、卡券客户数、卡券包数、接龙参与人数、各折线图）接哪个统计接口；未定前是否同意隐藏。]]
- [[待确认: 商品"菜单"Tab（创建菜单原跳卡券表单、菜单模版与模板绑定为空链接）与卡券"卡券包"Tab 是否本期要做；不做是否隐藏整个 Tab。]]
- [[待确认: 退款、交易 / 卡券 / 接龙"使用范围和管理规则"、接龙模板与大转盘在新版均不可达，是否确认本期不做。]]
- [[待确认: 卡券"核销"口径与是否补核销能力（本模块现无任何核销操作）。]]
- [[规划: 三套分组页、三套挑选页、两套单选页合并为 `kind` 参数化的通用页，可供其它模块（如计划分组）复用。]]
