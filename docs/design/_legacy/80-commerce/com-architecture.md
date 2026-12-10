---
title: 商品 · 交易 · 卡券 · 接龙 架构
subtitle: 31 个新版可达旧页的路由、组件、接口、数据对象与约束 · 重构后合并为 20 页 · 服务前缀全部落在 vinci-api.feibing.tech 的 /sc /tc /cc /mc
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/product/index.tsx, src/subpages/product/product-list/index.tsx, src/subpages/product/product-list-new/index.tsx, src/subpages/product/product-edit/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/subpages/product/product-detail/index.tsx, src/subpages/product/product-info/index.tsx, src/subpages/product/product-shop-list/index.tsx, src/subpages/product/product-select-list/index.tsx, src/subpages/product/template-group-list-product/index.tsx, src/subpages/product/group-select-list/index.tsx, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/transaction/transaction-refund/index.tsx, src/pages/subpackage/transaction/transaction-refund-request/index.tsx, src/pages/subpackage/coupons/index.tsx, src/pages/subpackage/coupons/coupons-list/index.tsx, src/pages/subpackage/coupons/coupons-detail/index.tsx, src/pages/subpackage/coupons/coupons-edit/index.tsx, src/pages/subpackage/coupons/coupons-template-edit/index.tsx, src/pages/subpackage/coupons/template-group-list/index.tsx, src/pages/subpackage/coupons/coupons-select-list/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/native/services/workspace/couponActivity/couponActivity.js, src/native/config/vinci.js, src/native/config/pickerOptionData.js, src/native/page/commonpage/navigator/navigator.js, src/subpages/activitys/index.tsx, src/subpages/activitys/activitys-list/index.tsx, src/subpages/activitys/activitys-list-two/index.tsx, src/subpages/activitys/activitys-detail/index.tsx, src/subpages/activitys/activitys-info/index.tsx, src/subpages/activitys/template-group-list/index.tsx, src/subpages/activitys/activitys-select-list/index.tsx, src/subpages/activitys/group-select-list/index.tsx, src/subpages/activitys/activitys-template-edit/index.tsx, src/subpages/activitys/activitys-turnplate-edit/index.tsx, src/constants/typeList.ts, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/products.ts, taro-base/services/sc/products-platform.ts, taro-base/services/sc/couponMolds.ts, taro-base/services/sc/coupons-platform.ts, taro-base/services/sc/activity.ts, taro-base/services/mc/activity.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/shop.ts, taro-base/components/InfoPage/index.tsx, taro-base/components/filter/index.tsx, taro-base/components/Table/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— 4 个首页 + 25 个 Taro 子页 + 2 个原生页（`couponActivity/couponList`、`createCoupon`）；只写 `newVersion` 可达的行为。
> **② 数据从哪来** —— 商品 `sc/v1/sellers/{sellerId}/products` + 平台查询 `sc/v1/products`；订单 `tc/v1/orders`（**页面绕过请求层直接 `wx.request`**）；券模板 `sc/v1/sellers/{sellerId}/coupon-molds`；接龙两套：`sc/v2/sellers/{sellerId}/activities` 与 `mc/v1/activities`；分组统一 `sc/v1/sellers/{sellerId}/catalogs`。
> **③ 状态机** —— 商品 `ON/OFF` 两态；订单状态码 10/11/12/20/21/99 只读展示，本模块无任何改单 / 退款动作；券模板无状态流转（只有新建、编辑）；接龙 `PUBLISHED` / 其它两态只读。
> **④ 金额单位** —— 订单、券（`reduceFee` `leastFee`）一律"分"，显示 `/100`；折扣 `discount` 0–100（30=3 折）；商品 `price` 单位前后矛盾，见第八节。
> **⑤ 重构口径** —— 旧代码是需求：31 个旧页合并为 20 个重构后页面（3.3）；源码缺陷直接写"原行为 → 重构后行为"。**硬约束**：入口按职位过滤（商品 / 交易 ADMIN；卡券 / 接龙 ADMIN + AREA_MANAGER），页面内部不再判权；无 `isQy` 分支（订单请求按 `isQy` 选 token）；无企业白名单 `fix`。

## 一 · 定义与边界

{cols: 20% auto}

| 项 | 内容 |
|---|---|
| **在范围内** | `subpages/product/*`（11 页）、`pages/subpackage/transaction/*`（3 页）、`pages/subpackage/coupons/*`（7 页）+ 原生 `native/page/workspace/couponActivity/couponList`、`createCoupon`、`subpages/activitys/*`（8 页） |
| **借用但不归本模块** | `compon/list/select-type-list`（选类型）、`compon/list/template-list`（类型管理）、`compon/list/trends-list`（动态全量）、`compon/tag/tag-select-list`（选标签）、`pages/subpackage/tag/tag-group-list`（标签管理）、`pages/subpackage/template/template-manage-list`（模板列表）、原生 `workspace/assistantShopList`（选门店） |
| **不在范围内** | 交易规则 / 退款 / 旧订单列表、三模块的"使用范围和管理规则"、接龙模板 / 大转盘 / 选择模板、商品模板、各 `*-dynamic` 页（见台账排除项）；原生 `workspace/productAdd`、`takeaway/*`（本模块不调用） |
| **对外暴露** | `product-info?id` `product-list-new?shopId` `product-shop-list?shopId&shopType` `product-detail?id&copy` `new-list?shopId` `transaction-detail?id` `coupons-detail?id` 原生 `couponList?shopId&type&pageType=choose` `createCoupon?id&shopId` `activitys-list?shopId&type` `activitys-list-two?shopId` `activitys-detail?id&index` |

## 二 · 全景图

```mermaid
flowchart LR
  T[管理页 newList] --> PI[商品 index]
  T --> TI[交易 index]
  T --> CI[卡券 index]
  T --> AI[接龙 index]

  PI -->|企业全部商品/类型格| PLN[product-list-new]
  PI -->|查看全部| PL[product-list]
  PI -->|创建一个商品| STL((compon select-type-list))
  STL --> PEN[product-edit-new]
  PLN -->|新增商品| STL
  PLN --> PINFO[product-info]
  PL --> PINFO
  PLN -->|编辑| PEN
  PINFO -->|编辑| PEN
  PEN -->|关联门店/分组| GSL[group-select-list]
  PINFO -->|商品分组| GSL
  PI -->|菜单Tab 企业全部菜单| PSL[product-shop-list] --> PINFO
  PI -->|菜单Tab 创建一个菜单| CE[coupons-edit]
  PI -->|商品分组管理| TGP[template-group-list-product] --> PSEL[product-select-list]
  TGP --> PINFO
  MKT((20 互联 connect-market)) --> PD[product-detail] -->|我要上架| PE[product-edit]

  TI --> NL[new-list] --> TD[transaction-detail]

  CI -->|创建一个卡券| NCC["原生 createCoupon"]
  CI -->|全部卡券数/类型| NCL["原生 couponList"]
  NCL --> CD[coupons-detail]
  NCL -->|新建优惠券| NCC
  CD -->|卡券数据| NCC
  CI -->|卡券包Tab| CL[coupons-list] --> CD
  CI -->|卡券包模板| TML((template-manage-list)) --> CTE[coupons-template-edit]
  CI -->|卡券分组| CTG[coupons/template-group-list] --> CSL[coupons-select-list]
  NCC -->|选择门店| ASL((原生 assistantShopList))

  AI -->|全部接龙活动数| AL2[activitys-list-two]
  AI -->|数字区/类型格| AL[activitys-list]
  AL2 --> AD[activitys-detail]
  AL --> AD
  AD -->|接龙数据| AINFO[activitys-info]
  AD -->|接龙分组| AGS[activitys/group-select-list]
  AI -->|接龙分组| ATG[activitys/template-group-list] --> ASEL[activitys-select-list]
  ATG --> AD
```

## 三 · 组成

### 3.1 页面

{cols: 26% 10% 24% 18% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `/subpages/product/index` | 接龙（自绘头） | 商品首页：商品 / 菜单 / 管理三 Tab | — | InfoPage · EchartsOptions · CustomEcharts · LookBtn · Trends · Empty |
| `/subpages/product/product-list-new/index` | 商品列表 | 主商品列表：分组格 + 搜索 + 类型 + 标签 + 批量 | `type` `name` 预选类型；`shopId`；`redirectUrl` `from`（未用） | EchartsOptions · CustomGridChecked · Filter · Picker · Table · AtActionSheet |
| `/subpages/product/product-list/index` | 商品列表 | 旧样式列表，按 tagCode 筛 | `shopId` `type` | EchartsOptions · CustomGridChecked · Filter · Picker |
| `/subpages/product/product-edit-new/index` | 创建商品（自绘头） | 新建 / 编辑商品 | `type` 商品类型；`id` 编辑；`from=index/list` | AtTabs · Input · AtTextarea · ImageUpload · Picker · BottomBtnGroup |
| `/subpages/product/product-edit/index` | 创建商品（自绘头） | 旧版创建（复制上架） | `type` `name`；`id` `type=copy`（不读 id） | AtTabs · ImageUpload · Picker |
| `/subpages/product/product-info/index` | 商品详情（自绘头） | 商品详情 + 上下架 / 编辑 / 删除 + 分组 / 标签 | `id`；或 `shopId`（菜单列表传入，实为商品 id） | InfoPage · Trends · AtActionSheet |
| `/subpages/product/product-detail/index` | 商品详情 | 互联市场里的应用 / 商品展示页，可分享 | `id` `copy` `sid` `inviterUserId` | Swiper · AtTabs · Exhibition · AtButton |
| `/subpages/product/product-shop-list/index` | 商品列表 | 菜单（企业全部商品按门店类型 / 标签筛） | `shopId` `shopType` `sellerId` `type` `level` `redirectUrl` | Filter · Picker · Empty |
| `/subpages/product/template-group-list-product/index` | 上下游分组（动态改为"商品分组"） | 商品分组两级页：分组列表 / 组内商品 | `type=PRODUCT_GROUP` `pid` `level` `name` `select` | DocHeader · AtModal · AtActionSheet |
| `/subpages/product/product-select-list/index` | 任务列表（自绘头"选择商品"） | 给分组挑商品，逐个加入 / 移除 | `type=PRODUCT_GROUP`；eventChannel `openShopSelectList` | AtSearchBar · AtActionSheet |
| `/subpages/product/group-select-list/index` | 选择列表 | 单选分组或门店并回传 | `checkItemId` `checkItemType` `type=group/shop` `choose` | Empty |
| `/pages/subpackage/transaction/index` | 交易（自绘头） | 交易首页：交易 / 管理两 Tab | — | InfoPage · EchartsOptions · CustomEcharts · Trends |
| `/pages/subpackage/transaction/new-list/index` | 订单列表 | 订单卡片列表 + 状态筛 + 批量（均开发中） | `shopId` | Filter · Picker · Table · Empty |
| `/pages/subpackage/transaction/transaction-detail/index` | 订单详情（自绘头） | 商品明细表 + 用户信息 + 订单信息 | `id` | InfoPage · taro3-table · Trends |
| `/pages/subpackage/coupons/index` | 卡劵（自绘头） | 卡券首页：卡券 / 卡券包 / 管理三 Tab | — | InfoPage · EchartsOptions · CustomEcharts · Trends |
| `/native/page/workspace/couponActivity/couponList/couponList` | 优惠券 | 原生券模板列表 + 类型筛 + 选择模式 | `type`（中文类型名）`shopId` `pageType=choose` `thirdUnionId`（未用） | 原生 `component/coupon/coupon` · picker |
| `/native/page/workspace/couponActivity/createCoupon/createCoupon` | 新建 / 修改优惠券 | 原生券模板表单（新建可一次多档） | `id` 编辑；`shopId` 固定门店 | form · radio-group · picker · checkbox-group |
| `/pages/subpackage/coupons/coupons-list/index` | 卡劵列表 | 卡券包 Tab 的列表（实为券模板） | — | Filter · Empty |
| `/pages/subpackage/coupons/coupons-detail/index` | 卡劵详情（自绘头） | 券模板详情 + 标签 | `id` | InfoPage · Trends |
| `/pages/subpackage/coupons/coupons-edit/index` | 创建卡券（自绘头） | 半成品卡券表单（新建不落库） | `id` `templateId` `CardType` `types` `TIME` | AtTabs · ImageUpload · Picker · Switch · SubmitButton |
| `/pages/subpackage/coupons/coupons-template-edit/index` | 模板管理 | 静态模板编辑壳（无数据） | `id` `type`（来自 template-manage-list，未用） | AtTabs · ImageUpload |
| `/pages/subpackage/coupons/template-group-list/index` | 任务分组（动态改为"卡券分组"） | 卡券分组两级页 | `type=COUPONS_GROUP` `pid` `level` `name` | 同商品分组页 |
| `/pages/subpackage/coupons/coupons-select-list/index` | 任务列表（自绘头） | 给分组挑券 | `mode=multi` `type=COUPONS_GROUP` | AtSearchBar |
| `/subpages/activitys/index` | 接龙（自绘头） | 接龙首页：接龙 / 管理两 Tab | — | InfoPage · EchartsOptions · CustomEcharts · AtFloatLayout+AtCalendar · Trends |
| `/subpages/activitys/activitys-list-two/index` | 活动列表 | 主接龙列表（mc）：分组 + 类型 + 标签 + 批量 | `shopId` `type` `from` | EchartsOptions · CustomGridChecked · Filter · Table · ContactPlugin |
| `/subpages/activitys/activitys-list/index` | 活动列表 | 接龙列表（sc v2）：类型 + 标签 + 参与人摘要 | `shopId` `type` | Filter · Picker · Table（仅按钮壳） · ContactPlugin |
| `/subpages/activitys/activitys-detail/index` | 接龙详情（自绘头） | 接龙数据 + 标签 + 动态；设置 Tab 改分组 / 标签 | `id` `index` `fixSellerId` | InfoPage · ContactPlugin · Trends |
| `/subpages/activitys/activitys-info/index` | 接龙详情 | 拷贝自门店数据页的统计 Tab（无 id 时空壳） | `id`（详情未传） `fixSellerId` | AtListItem · AtTabs · Filter |
| `/subpages/activitys/template-group-list/index` | 任务分组（动态改为"接龙分组"） | 接龙分组两级页 | `type=ACTIVITYS_GROUP` `pid` `level` `name` | 同商品分组页 |
| `/subpages/activitys/activitys-select-list/index` | 任务列表 | 给分组挑接龙 | `mode=multi` `type=ACTIVITYS_GROUP` | AtSearchBar |
| `/subpages/activitys/group-select-list/index` | 分组列表 | 单选接龙分组并回传 | `checkItemId` `checkItemType=ACTIVITYS_GROUP` | Empty |

### 3.3 重构后页面

按重构原则合并重复页、旧原生页迁入卡券分包；路由为建议值，旧路由保留重定向以兼容其它模块的入口。

{cols: 18% 34% 30% auto}

| 重构后页面 | 建议路由 | 合并的旧页 | 关键参数 |
|---|---|---|---|
| 商品首页 / 交易首页 / 卡券首页 / 接龙首页 | 沿用旧路由 | 各 index | — |
| 商品列表 | `/subpages/product/product-list-new/index` | product-list-new · product-list · product-shop-list | `view=all|menu` `type` `shopId` `catalogId` |
| 商品表单 | `/subpages/product/product-edit-new/index` | product-edit-new · product-edit | `mode=create|edit|copy` `id` `copyFrom` `type` |
| 商品详情 | `/subpages/product/product-info/index` | product-info | `id` |
| 市场商品详情 | `/subpages/product/product-detail/index` | product-detail | `id` `copy` |
| 订单列表 / 订单详情 | 沿用 `new-list` / `transaction-detail` | — | `shopId` / `id` |
| 券模板列表 | `/pages/subpackage/coupons/coupon-list/index` | 原生 couponList · coupons-list | `mode=view|choose` `type` `shopId` |
| 券模板表单 | `/pages/subpackage/coupons/coupon-edit/index` | 原生 createCoupon · coupons-edit | `id` `shopId` |
| 券模板详情 | `/pages/subpackage/coupons/coupons-detail/index` | coupons-detail | `id` |
| 卡券包模板 | 入口显示"开发中" | coupons-template-edit | — |
| 接龙列表 | `/subpages/activitys/activitys-list-two/index` | activitys-list-two · activitys-list | `type` `shopId` `catalogId` |
| 接龙详情 / 接龙数据 | 沿用 `activitys-detail` / `activitys-info` | — | `id` |
| 分组管理（通用） | 建议放公共分包 `/pages/subpackage/group/group-list/index` | template-group-list-product · coupons/template-group-list · activitys/template-group-list | `kind` `pid` `name` |
| 挑选对象（通用） | `/pages/subpackage/group/pick-list/index` | product-select-list · coupons-select-list · activitys-select-list | `kind` |
| 单选回传（通用） | `/pages/subpackage/group/single-select/index` | product/group-select-list · activitys/group-select-list | `kind` `source=group|shop` `checkedId` |

### 3.2 组件

{cols: 22% 30% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| InfoPage | `taro-base/components/InfoPage` | 四个首页和商品 / 订单 / 卡券 / 接龙详情的壳：自绘返回头、彩色头部（icon + 标题 + 描述 + 可选二维码）、"创建一个X"按钮（`functionPath` 为字符串 / `{url}` / `{click}`）、底部 `AtTabBar`；二维码走 `xc/v1/miniapps` 生成 |
| Table | `taro-base/components/Table` | 卡片列表 + 底部 TabBar；`FooterOptions` 中 `value:"all_edit"` 切到勾选模式，换成 `footerCheckedList`（编辑标签 / 回收 / 取消编辑）；行数据 `{id,data,template}` |
| Filter | `taro-base/components/filter` | 搜索框（回车写入 `filterConfig[searchFiledName]`）+ 排序 ActionSheet（写入 `sort="字段,asc|desc"`） |
| EchartsOptions | `taro-base/components/EchartsOptions` | `type=tags` 胶囊单选 / `type=options` Picker；首页日期范围与指标、列表"筛选类型" |
| CustomEcharts | `taro-base/components/CustomEcharts` | ec-canvas 折线图；首页图表（数据写死） |
| CustomGridChecked | `taro-base/components/CustomGridChecked` | 三列格子单选，再点取消；分组筛选 |
| Trends | `taro-base/components/Trends` | footprints 按年 / 月 / 日分组时间线，每天最多 20 条；点条目跳 `/subpages/task/plan-detail?id=`（各模块都这样） |
| ImageUpload | `taro-base/components/ImageUpload` | 单图上传（`count=1`，grid） |
| BottomBtnGroup / SubmitButton | `@/components/BottomBtnGroup`、`taro-base/components/SubmitButton` | 底部"取消 / 保存"按钮条 |
| ContactPlugin | `taro-base/components/ContactPlugin` | 企微通讯录姓名展示（`openid` → 姓名） |
| LookBtn / Empty / DocHeader | `taro-base/components/*` | "查看全部 >"、空态图、分组页小标题 |
| coupon（原生） | `src/native/component/coupon/coupon` | 原生券卡片列表：面额 / 门槛 / 有效期 / 库存 / 已用 / 场景，`itemClick` `singleSelected` 事件 |
| taro3-table | npm `taro3-table` | 订单详情商品明细表（商品 · 数量 · 价格） |

## 四 · 运转

### 4.1 商品新建与编辑

{cols: 8% 30% auto}

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 首页"创建一个商品"或列表"新增商品" | 原行为 `setBackInfo("BasicTypeForm",{gotoUrl:"/subpages/product/product-edit-new/index?from=index|list", catalogList, data})` 后跳 `/compon/list/select-type-list/index?type=GOODS_TYPE_MANAGE` → 重构后经 eventChannel 传 `gotoUrl` |
| 2 | 选择类型页点一个类型 | 跳 `gotoUrl&type=<类型 id>`（系统类型 `PRODUCT_TYPE_TS/WM/SC` 或自定义 contents id） |
| 3 | 创建页加载 | 取 sellerId；`GET shops` 得门店列表；`GET cc/v1/contents?type=PRODUCT&status=PUBLISHED` + 系统类型拼出类型表，"商品分类"只读显示 `type` 对应名称；`GET catalogs?type=PRODUCT_GROUP` |
| 4 | 选关联门店 / 商品分组 | 跳 `group-select-list?type=shop|group`，回传 `chooseOver({item})`；门店写 `shopId`，分组写 `catalogs=[item]`（默认 `[{name:"默认分组",id:"default"}]`） |
| 5 | 保存校验 | 名称、门店、商品图、横幅、价格 >0，缺一 toast |
| 6 | 组装 | `media=[{layout:COVER,type:IMAGE,order:0,url},{layout:BANNER,...}]`；`metadata.quantity=库存`；`price` 原样字符串（不乘 100） |
| 7 | 提交 | 无 id `POST products`，有 id `PUT products/{id}`；1 秒后：编辑→返回；新建且 `from=index`→`redirectTo product-list-new`；否则返回 |

### 4.2 商品上下架 / 删除 / 分组

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 列表卡片"上架/下架" | `status==="OFF"` → `PUT products/{id}/on`，否则 `PUT .../off`；随即刷新（不等返回） |
| 2 | 列表卡片"…" → 删除 | 确认框"确认删除此商品？" → `DELETE products/{id}` |
| 3 | 批量"回收" | 逐个 `DELETE products/{id}` |
| 4 | 批量"编辑标签" | 选 `PRODUCT_TAG` → 对每项 `PUT products/{id}`，`tags=[{...tag,eid:tag.id,metadata:{code:"PRODUCT_TAG"}}]` |
| 5 | 详情"商品分组" | 选组 → `PUT products/{id}` 带 `catalogs=[{id,name}]` |
| 6 | 分组页"添加商品 / 移除商品" | `PUT products/{id}` 把 `catalogs` 设为当前分组 / 重置为默认分组 |

### 4.3 订单（只读）

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 列表加载 | `wx.request GET https://vinci-api.feibing.tech/tc/v1/orders`，固定 `bizCode=701,501` `source=204` `append=items,payments,fulfillment,address` `sort=createdTime,desc`，`pageSize=10` |
| 2 | 状态筛 | Picker 改 `status`（见 5.2 订单状态），重置第 1 页 |
| 3 | 详情 | `wx.request GET /sc/v1/sellers/{sellerId}/orders?id=&append=items,address`，取 `data[0]` |
| 4 | 批量编辑标签 / 回收 | 确认后 toast"功能开发中"，无请求 |

**交易状态机**：本模块无任何改变订单状态的按钮；状态码只用于筛选与展示，`statusName` 由服务端返回。退款流程见 4.6（新版不可达）。

### 4.4 卡券（券模板）新建

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 首页"创建一个卡券"或原生列表"新建优惠券" | 跳原生 `createCoupon`（列表带 `shopId` 时透传） |
| 2 | onShow | 新建时适用业务默认 `[买单 CONSUME]`；若本地存储 `index_dineConfig.enabled` 加"点餐 DINE"，`index_takeOutConfig.enabled` 加"外卖 TAKEOUT" |
| 3 | 选择门店 | 跳原生 `assistantShopList`，勾选后 `prePage.setData({shopList})` 回填 |
| 4 | 发布校验 | 库存 >0；名称；面额 >0；满额时门槛 >0 且面额 < 门槛；附加档同规则；FIX_DAYS 有效天数 >0；必须选门店；折扣券必填最高优惠金额 |
| 5 | 转换 | 现金券 `reduceFee=round(元*100)`；折扣券 `discount=Number(输入)`（0–100）；`leastFee=round(门槛元*100)`（满额时）；`FIX_TIME_RANGE` → `startTime=当天 0:00`、`endTime=当天 23:59:59`（毫秒）；`FIX_DAYS` → `fixedTerm` `fixedBeginTerm`；`dailyLimit=-1`；`getLimit=1`；`shareable=useRule==="SHARE"`；`metadata={scene:JSON 串, maxReduceFee:原样}` |
| 6 | 多档 | 主档 1 个 + 附加档最多 4 个（"最多创建5张"），每档单独 `POST coupon-molds`，全部返回后 `navigateBack` |
| 7 | 编辑 | `createCoupon?id`：`GET coupon-molds/{id}` 回填，`canNotChangeData=true`（只能改库存）→ `PUT coupon-molds/{id}` |

### 4.5 接龙分组与标签

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 详情"接龙分组" | `group-select-list?checkItemType=ACTIVITYS_GROUP` 回传 → `PUT mc/v1/activities/{id}`，同时写 `catalogs=[{id,name}]` 与 `metadata.catalogs=JSON 串` |
| 2 | 详情"活动标签" | 选 `ACTIVITY_TAG` → `metadata.tagList=JSON 串` → `PUT mc/v1/activities/{id}` |
| 3 | 列表批量"编辑标签" | 每个勾选项改 `metadata.tagList` 后 `PUT mc/v1/activities/{id}` |
| 4 | 列表批量"回收" | 逐个 `DELETE mc/v1/activities/{id}` |
| 5 | 分组页添加 / 移除 | `PUT sc/v2/sellers/{sellerId}/activities/{id}` 写 `catalogs` 与 `metadata.catalogs` |

### 4.6 退款流程（新版不可达，仅记录现状）

| 步 | 现状 |
|---|---|
| 数据载体 | 退款申请不是订单子资源，而是 `sc/v1/sellers/{sellerId}/contents`，`type=REFUND_REQUEST` |
| 状态 | `UNPUBLISHED` 待审批 · `PUBLISHED` 已同意 · `TRASHED` 拒绝退款 |
| 内容 | `body` JSON：`pay` 退款金额（单位不明，见第八节退款条）、`orderId`、`reason` |
| 页面 | `transaction-refund` 列表（状态筛）→ `transaction-refund-request?id` 详情；**没有同意 / 拒绝按钮，没有发起退款入口** |
| 入口 | 唯一入口在交易首页"订单申述"上，已被注释为 `console.log(1)` |

### 4.7 活动规则配置结构（新版不可达，仅记录现状）

接龙模板 `activitys-template-edit` 与大转盘 `activitys-turnplate-edit` 只从 `activitys-list-new` / `activitys-manage-list` 进入，而这两页的唯一入口在 `activitys-detail` 中已注释。现状字段：

{cols: 22% auto}

| 页 | 字段与行为 |
|---|---|
| activitys-template-edit | `name` `cover[]` `text`（描述）`startTime/triggerTime` `endTime/enTime` `stopping` `Copywriting`（按钮文案，默认"我要参与"）`share[]` `location` `definedTagList` `tags`；提交 `POST / PUT sc/v2/sellers/{sellerId}/activities`；成功后 `redirectTo activitys-list-two?from=index` |
| activitys-turnplate-edit | `name` `cover` `content` `startTime/endTime` `branchNames`（有效期）`quantity`（库存）`Limit`（`daily` 每日 / `total` 总）参与次数、每人参与次数开关与数值、`Copywriting` `share`；**没有奖品 / 概率 / 关联券字段**；数据源误用 `sc/coupons`，新建时只调用 `coupons-platform` 激活接口，不落库 |

## 五 · 数据与归属

所有 Taro 请求经 `taro-base/services/request.ts`：`DOMAIN=https://vinci-api.feibing.tech`，URL 中 `{sellerId}` 由 `getSellerId()` 替换，头 `Authorization: bearer <qw-accessToken|wx-accessToken>`；URL 含 `pay` / `order` 时强制用 `wx-accessToken`。原生页经 `src/native/utils/util.js` `request`，根 `ApiRootUrl`（`env='pre'` → `https://vinci-api.feibing.tech`），`$sellerId` 替换。列表返回统一 `{code, data[], total}`。

### 5.1 接口表

{cols: 6% 30% 8% 22% 18% auto}

| 方法 | 路径 | 服务前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/products` | sc | `pageNum` `pageSize` `sellerId` `sort` | `total` `data[].{id,name,price,description,shop.name}` | product index（只取 total）· product-shop-list |
| GET | `/sc/v1/products` | sc | `sellerId` `pageNum` `pageSize` `nameLike` `type` `catalogId` `tagCode` `shopId` | `data[].{id,name,type,status,statusName,price,description,media[],tags[],shop.name,createdTime}` `total` | product-list-new · product-list · template-group-list-product · product-select-list |
| GET | `/sc/v1/products/{id}` | sc | — | `name` `description` `media[]`（COVER/BANNER/DETAIL/INTRODUCTION）`metadata` `createdTime` | product-detail |
| GET | `/sc/v1/sellers/{sellerId}/products/{id}` | sc | — | `name` `type` `status` `price` `description` `media[]` `tags[]` `catalogs[]` `shop.{id,name}` `metadata.quantity` `createdTime` | product-info · product-edit-new |
| POST | `/sc/v1/sellers/{sellerId}/products` | sc | 见 5.3 商品 | — | product-edit-new · product-edit |
| PUT | `/sc/v1/sellers/{sellerId}/products/{id}` | sc | 整个商品对象（含改后的 `tags` / `catalogs`） | — | product-edit-new · product-list-new · product-info · template-group-list-product |
| PUT | `/sc/v1/sellers/{sellerId}/products/{id}/on` · `/off` | sc | `id` | — | product-list-new · product-info |
| DELETE | `/sc/v1/sellers/{sellerId}/products/{id}` | sc | `id` | — | product-list-new · product-info · product-shop-list（缺陷，见第八节） |
| GET | `/sc/v1/sellers/{sellerId}/contents` | sc | `type=GOODS_TYPE_MANAGE` `status=PUBLISHED`（getAll，100 条一页并发拉全） | `data[].{id,title,body(JSON:logo)}` | product index · product-list-new · product-list · product-select-list · template-group-list-product |
| GET | `/cc/v1/contents` | cc | `type=PRODUCT` `status=PUBLISHED` | `data[].{id,title,body,metadata.inspectionTemplate}` | product-edit-new |
| GET | `/sc/v1/sellers/{sellerId}/catalogs` | sc | `type=PRODUCT_GROUP/COUPONS_GROUP/ACTIVITYS_GROUP` `sort` `status` | `data[].{id,name}` | 三个分组页 · product-list-new · product-edit-new · product-info · activitys-list-two · activitys-detail · 两个 group-select-list |
| GET/POST/PUT/DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | sc | POST `{name,order:"",icon:"",type}`；PUT `{...catalog,name}` | `id` `name` | 三个分组页 |
| GET | `/sc/v1/sellers/{sellerId}/shops` | sc | `sellerId` 或 `pageNum=1&pageSize=1&status=PUBLISHED` | `data[].{id,name}` `total` | product-edit-new · product group-select-list · 交易 index · 接龙 index |
| GET | `/sc/v1/sellers/{sellerId}/shops/count` | sc | `type=0/1` `sellerId` | `data[].{id,name,metadata.count}` | product-shop-list（结果不渲染） |
| GET | `/sc/v1/sellers/{sellerId}/members` | sc | `pageNum=1&pageSize=1&status=ON` | `total`（未展示） | 交易 index |
| POST | `/sc/v1/sellers/{sellerId}/common_seller_stat/statistics` | sc | `startDate` `endDate` | `data`(JSON 串)`[0].seller_add_nums`（未展示） | 交易 index |
| GET | `/sc/v1/sellers/{sellerId}/footprints` | sc | `type=LOG` `pageNum` `pageSize` `targetType` `targetId` `sellerId` | `data[].{createdTime,target.{id,name,metadata},user.{login,nickName},sellerId}` | 各首页（`VINCI_SC_PRODUCT` `VINCI_TC_ORDER` `sellerCouponMold`+`sellerMember` `VINCI_SC_ACTIVITY`）· 各详情（`task_v2` + id） |
| GET | `https://vinci-api.feibing.tech/tc/v1/orders`（`wx.request`） | tc | `pageNum` `pageSize=10` `sellerId` `sort` `append` `bizCode=701,501` `source=204` `status` `shopId` | `data[].{id,shopName,statusName,items[].{productName,unitPrice},totalFee,metadata.tagList,createdTime}` `total` | 交易 index · new-list |
| GET | `https://vinci-api.feibing.tech/sc/v1/sellers/{sellerId}/orders`（`wx.request`） | sc | `id` `append=items,address` | `data[0].{id,statusName,items[].{productName,quantity,unitPrice},totalFee,realFee,buyerName,buyerId,metadata(JSON:customField(JSON:姓名,电话)),sellerName,createdTime,modifiedTime,sourceName,tags[]}` | transaction-detail |
| GET | `/sc/v1/sellers/{sellerId}/coupon-molds` | sc | `pageNum` `pageSize` `type` `name` `shopId`（原生）；`name` `sort`（coupons-list）；`catalogId`（分组）；`nameLike`（选择页） | `data[].{id,name,type,typeName,reduceFee,discount,leastFee,expireType,startTime,endTime,fixedTerm,fixedBeginTerm,quantity,usedQuantity,shops[],description,metadata.scene,createdTime}` `total` | 卡券 index（total）· 原生 couponList · coupons-list · coupons/template-group-list · coupons-select-list |
| GET | `/sc/v1/sellers/{sellerId}/coupon-molds/{id}` | sc | — | 同上 + `getLimit` `shareable` `metadata.{maxReduceFee,tagList}` | coupons-detail · 原生 createCoupon |
| POST | `/sc/v1/sellers/{sellerId}/coupon-molds` | sc | 见 5.3 券模板 | `code` | 原生 createCoupon · coupons-edit（仅有 id 时，实际不会走到） |
| PUT | `/sc/v1/sellers/{sellerId}/coupon-molds/{id}` | sc | 整个券模板 | — | 原生 createCoupon · coupons-detail（标签）· coupons/template-group-list |
| GET | `/sc/v1/coupons` | sc | `code` | `data[0].id` | coupons-edit（新建提交时） |
| PUT | `/sc/v1/coupons/{couponId}/activate/sellers/{sellerId}` | sc | — | `data.id`（写入 `metadata.certId`） | coupons-edit（新建提交时） |
| GET | `/sc/v1/sellers/{sellerId}/shops/{id}` | sc | — | 门店对象 | 原生 createCoupon（`shopId` 入参时） |
| GET | `/sc/v1/sellers/{sellerId}/shops`（原生） | sc | `pageNum` `pageSize` | `data[].{id,name,branchName}` | 原生 assistantShopList |
| GET | `/sc/v2/sellers/{sellerId}/activities` | sc v2 | `type`（逗号串）`pageNum` `pageSize` `nameLike` `shopId` `catalogId` `sort` | `data[].{id,name,type,status,media[],metadata.tagList,actors[].nickName,owner.nickName,sellerId,createdTime}` `total` | 接龙 index（total）· activitys-list · activitys/template-group-list |
| PUT | `/sc/v2/sellers/{sellerId}/activities/{id}` | sc v2 | 整个接龙 + `catalogs` + `metadata.catalogs` | — | activitys/template-group-list |
| GET | `/mc/v1/activities` | mc | `sellerId` `type` `pageNum` `pageSize` `nameLike` `shopId` `tagCode` `catalogId` | 同 sc v2 列表 | activitys-list-two · activitys-select-list |
| GET | `/mc/v1/activities/{id}/info` | mc | — | `name` `type` `status` `catalogs[]` `metadata.{view_num,tagList,catalogs}` `actors[]` `owner.nickName` `sellerId` `createdTime` `tags[]` | activitys-detail |
| GET | `/mc/v1/activities/{id}` | mc | — | 同上 | activitys-detail（改标签后刷新） |
| PUT | `/mc/v1/activities/{id}` | mc | 整个接龙 | — | activitys-detail · activitys-list-two |
| DELETE | `/mc/v1/activities/{id}` | mc | `id` | — | activitys-list-two |
| POST | `/sc/v1/sellers/{sellerId}/{rpt}/statistics` | sc | `rpt_daily_shop_data_stat` 等 | `data`(JSON 串) | activitys-info（无 id 时不调） |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | xc | `page` `query` `thirdAppId` | `data.url` | InfoPage 二维码（各详情） |

### 5.2 数据对象

{cols: 14% 44% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| 商品 Product | `id` `name` `type` `status` `statusName` `price` `description` `media[{layout,type,order,url}]` `catalogs[{id,name}]` `tags[{id,code,name,eid,metadata.code}]` `shop{id,name}` `shopId` `metadata{quantity,address,contact}` `isPackage` `unit` `sellerId` `createdTime` | `type`：`PRODUCT_TYPE_TS` 堂食商品 · `PRODUCT_TYPE_WM` 外卖商品 · `PRODUCT_TYPE_SC` 商场商品 · 其它 = 自定义类型 contents id（"未知类型"兜底）；`status`：`ON` 上架 · `OFF` 下架；`unit`（销售单位）：`STASH` 斤 · `UNAUDITED` 个 · `PUBLISHED` 颗 · `CLOSED` 头 · `DELETED` 包（源码注释"前缀未更改"）；`media.layout`：`COVER` 商品图 · `BANNER` 横幅 |
| 旧版商品类型（product-list / product-edit） | `tagCode` 筛选值 | `''` 未分类 · `dine-product` 堂食 · `coupon-product` 卡券 · `takeout-product` 外卖 · `mall-product` 商城；旧版提交 `tags.unshift({code:type,name})` |
| 门店类型（product-shop-list 筛选） | `type` | `RESTAURANT` 餐饮店铺 · `VILLAGE` 社区 · `SERVICE_STATION` 水站 · `TAKEOUT` 外卖店铺 · `MALL` 商城店铺 · `KNOWLEDGE` 知识店铺 · `APPLICATION` 应用店铺 · `POSITION` 招聘店铺 |
| 订单 Order（tc） | `id` `shopName` `status` `statusName` `items[{productName,quantity,unitPrice}]` `totalFee` `realFee` `buyerName` `buyerId` `sellerName` `sourceName` `metadata`(JSON) `tags[]` `createdTime` `modifiedTime` | `status`：`10` 待支付 · `11` 已取消 · `12` 超时取消 · `20` 已部分支付 · `21` 已支付 · `99` 支付异常；金额全部"分"：合计 `totalFee/100`，优惠 `(totalFee-realFee)/100`，应付 `realFee/100`，单价 `unitPrice/100`；`bizCode` 701/501、`source` 204 含义见第八节 |
| 退款申请（contents） | `id` `status` `body{pay,orderId,reason}` `creator.nickName` `createdTime` | `UNPUBLISHED` 待审批 · `PUBLISHED` 已同意 · `TRASHED` 拒绝退款（新版不可达） |
| 券模板 CouponMold | `id` `name` `type` `typeName` `reduceFee` `discount` `leastFee` `quantity` `usedQuantity` `expireType` `startTime` `endTime` `fixedTerm` `fixedBeginTerm` `dailyLimit` `getLimit` `shops[]` `shareable` `description` `catalogs[]` `metadata{scene,maxReduceFee,tagList,certId}` `sellerId` `sellerName` `createdTime` | `type`：`CASH` 现金券（原生筛选里叫"代金券"）· `DISCOUNT` 折扣券 · `EXCHANGE` 兑换券 · `PRODUCT` 商品券 · `THIRD` 三方券（后三种只在筛选里，创建只支持前两种）；`reduceFee` `leastFee` 单位分，`leastFee=0` 显示"无门槛"；`discount` 0–100，30=3 折，显示 `discount/10` 折；`maxReduceFee` 存元原样；`expireType`：`FIX_TIME_RANGE` 固定时间（毫秒）· `FIX_DAYS` 领取后 `fixedBeginTerm` 天生效、`fixedTerm` 天有效；`metadata.scene` JSON 数组：`CONSUME` 买单 · `DINE` 点餐 · `TAKEOUT` 外卖；`getLimit` 固定 1，`dailyLimit` 固定 -1 |
| 接龙 Activity | `id` `name` `type` `status` `media[]` `catalogs[]` `tags[]` `actors[{nickName}]` `owner{nickName}` `metadata{view_num,tagList(JSON),catalogs(JSON)}` `sellerId` `createdTime` | `type`：`SELLER_LUCKY_DRAW` 抽奖接龙 · `NEWCOMER_GIFT` 领券接龙 · `PLATFORM_READ` 阅读接龙 · `PLATFORM_FORM` 填表接龙 · `PLATFORM_SECKILL` 秒杀接龙 · `SOCIAL_FORM` 交友接龙 · `PAID_FOR_COUPON` 购券接龙 · `BLIND_BOX_COUPON` 转盘接龙 · `WU_FU` 集五福接龙 · `SHARED_GIFT` 邀请有礼 · `TASK_CHECKIN` 群接龙（详情页叫"群打卡"）· `GROUP_BUYING` 团购 · `PLATFORM_COUPON` 吃货节 · `QUESTION_REWARD` 答题奖励；`status`：`PUBLISHED` 已发布 / 进行中，其它 未发布 |
| 分组 Catalog | `id` `name` `type` `order` `icon` `metadata.parentId` | `PRODUCT_GROUP` · `COUPONS_GROUP` · `ACTIVITYS_GROUP`；"默认分组" = `{id:"default"}` 本地常量 |
| 动态 Footprint | `createdTime` `target{id,name,metadata{target_dto,params,result}}` `user{login,nickName}` `sellerId` | `targetType`：`VINCI_SC_PRODUCT` 商品 · `VINCI_TC_ORDER` 订单 · `sellerCouponMold` / `sellerMember` 卡券 · `VINCI_SC_ACTIVITY` 接龙 · `task_v2` 详情页 |
| 标签分类 | `categoryCode` | `PRODUCT_TAG` 商品 · `TRANSACTION_TAG` 交易 · `COUPON_TAG` 卡券 · `ACTIVITY_TAG` 接龙 · `SHOP_TAG` 门店（product-shop-list、coupons-edit） |

### 5.3 提交载荷

{cols: 16% auto}

| 场景 | 载荷 |
|---|---|
| 商品（新） | `{sellerId, name, type, shopId, catalogs:[{id,name}], description, media:[{layout:"COVER",type:"IMAGE",order:0,url},{layout:"BANNER",...}], COVER, BANNER, price:"<字符串>", quantity, unit, tags:[...], metadata:{address:false,contact:"",quantity}, isPackage:false}`；编辑时另带 `id`。原行为：`shopId` 被写死为 `681c6b62c3242c083f6959c4`、`catalogs` 被改成 `[{name:门店名,id:门店 id}]` → 重构后保留商品原 `shop.id` 与所选 `catalogs` |
| 商品（旧） | 同上但 `type:"DISH"` 起始、`price*=100`、`tags` 头部插入 `{code:type,name}`，只会 `POST` |
| 券模板 | `{sellerId, sellerName, type, name, quantity, reduceFee|discount, expireType, startTime, endTime | fixedTerm, fixedBeginTerm, dailyLimit:-1, getLimit:1, leastFee?, shops:[门店对象], shareable, metadata:{scene:"[\"CONSUME\",...]", maxReduceFee}, description}` |

### 5.4 本地存储与全局状态

{cols: 26% 16% auto}

| 键 | 读 / 写 | 用途 |
|---|---|---|
| `manager-version` | 读（管理页） | `newVersion` 才渲染 `newList` 卡片 |
| `qw-accessToken` / `wx-accessToken` | 读 | 订单 `wx.request` 按 `isQy()` 选 token |
| `index_takeOutConfig` / `index_dineConfig` | 读（原生 createCoupon） | `.enabled` 为真时适用业务追加"外卖" / "点餐" |
| `account` / `user` | 读（product-detail） | 分享时 `sellerId` / `inviterUserId` 兜底 |
| `main_form["BasicTypeForm"]`（`setBackInfo`） | 写（商品首页 / 列表） | 原行为：内存全局传 `gotoUrl` 与类型树 → 重构后改 eventChannel `init` 传参 |
| `main_form["OtherTypeList"]` | 写（三个首页管理 Tab） | 给 `compon/list/template-list` 传系统类型 |
| 模块级 `pageConfig` / `pagingData` / `productTypeList` / `shopTypeList` | 页内 | 原行为：分页游标与类型表放模块变量，跨页面实例共享 → 重构后放页面实例 |

## 六 · 继承与接缝

{cols: 26% auto}

| 依赖 / 接缝 | 说明 |
|---|---|
| taro-base 请求层 | `request.ts` 拦截器（`{sellerId}` 替换、bearer token、成功码 0/200）；`ServiceBase` 的 `get/post/put/delete/getList/getAll`（getAll 先拉第一页再并发拉余页） |
| taro-base 工具 | `getSellerId` `getOffsetDate` `dateFormat` `copyData` `toast` `getMediaDataFormatByLayout` `setBackInfo` `getEventChannel` `getOpenerEventChannel` `selectEnterpriseContact`（只在死代码里用） |
| eventChannel 约定 | 标签：emit `openTagSelectList{searchParams:{categoryCode},selectedTagList}` / 收 `finishTagSelectList(list)`；分组单选：收 `chooseOver({item})`（item 为 `""` 表示"不选择"）；分组挑选：emit `openShopSelectList{selectedIds,catalog}` / 收 `finishShopSelectList{selectedIdList,selectedShopList}`、`handleRemove{selectRemoveItem}`（卡券页 emit 的是 `onHandleRemove`，名称不一致）；列表 → 详情 emit `acceptItemData{itemData}`（详情未接收） |
| 跨模块入口 | 20 互联 `connect-market` → product-detail；30 客户 `customer-moment` → activitys-detail、`user-detail-new` → couponList；60 门店 `shop-detail` / `shop-grid-detail` / `poi-detail` / `pob-detail` → 各列表（带 `shopId`）；40 `business-center` → new-list |
| 跨模块出口 | `pages/subpackage/tag/tag-group-list`（4 类标签管理）· `compon/list/template-list`（类型管理）· `compon/list/trends-list` · `pages/subpackage/template/template-manage-list` · `/subpages/task/plan-detail`（Trends 条目点击）· `/subpages/task/task-detail`（卡券分组里点券，错链） |
| 原生分包 | `src/native` 是原生页面分包，`couponList` 用原生组件 `component/coupon/coupon`；原生请求 `native/utils/util.js`、地址表 `native/config/vinci.js`（`Url_CouponMolds` `Url_Coupons` `Url_Coupons_Mc` `Url_Shops`） |

## 七 · 硬约束

{cols: 22% auto}

| 约束 | 内容 |
|---|---|
| 权限角色 | 入口：商品 / 交易 `root:['ADMIN']`（所在卡片"线下零售网络"也是 ADMIN）；卡券 / 接龙 `root:['ADMIN','AREA_MANAGER']`（卡片"线上客户网络"含 MANAGER，但子项排除 MANAGER）。页面内无职位判断，深链可直达 |
| `isQy` | 仅订单 `wx.request` 用它选 token；无其它企微 / 微信分支 |
| 企业白名单 `fix` | 本模块入口无 `fix`；`product-detail` 联系客服写死 `corpId: wwa0eca081a49d28e9` |
| 平台限制 | `wx.openCustomerServiceChat`（product-detail）需企业微信客服配置；二维码 `qrCodesUnlimit` 需小程序 appId；`ec-canvas` 图表需原生组件 |
| 自绘导航 | 首页与各详情 `navigationStyle: custom`，返回键由 InfoPage / 页头自绘 |
| 分页 | 商品 50 / 页；订单 10 / 页；券 20 / 页（原生）、10 / 页（coupons-list）；接龙 20 / 页；分组内 10 / 页 |

## 八 · 待确认与规划

技术缺陷不在此列（已在本页 5.3 与原型第六节写成"原行为 → 重构后行为"，例如编辑时写死 `shopId`、`product-shop-list` 误调删除、订单页裸调 `wx.request`）。以下是产品口径与读不到的接口事实：

- [[待确认: 商品 `price` 存储口径——新版创建按"元"原样、商品详情与菜单列表按"分"`/100`、旧版创建 `*100`，现存数据两种都有。重构统一用哪一种？是否需要后端清洗？]]
- [[待确认: 订单固定筛选 `bizCode=701,501`、`source=204` 的业务含义，重构后的订单列表是否仍只看这两类业务与这一来源？]]
- [[待确认: 订单单条接口：是否可用 `GET tc/v1/orders/{id}`（返回含 `items` `payments` `address`）替代现用的 `sc/v1/sellers/{sellerId}/orders?id=` 取 `data[0]`；支付时间、订单商品图对应哪个字段？]]
- [[待确认: 订单打标签的保存接口（原 `sc/.../orders` PUT 未接通、批量为"开发中"）。]]
- [[待确认: 接龙列表现分别用 `mc/v1/activities` 与 `sc/v2/sellers/{sellerId}/activities`，两者返回是否等价？重构合并后用哪一个？]]
- [[待确认: 菜单视图按门店类型 / 门店标签筛商品时，`sc/v1/sellers/{sellerId}/products` 是否支持 `type`（门店类型）与 `wxTagIds` 参数？]]
- [[待确认: 卡券"核销"口径：`usedQuantity` 是已领取还是已使用？是否有核销数字段？本模块无任何核销操作，是否需要补？]]
- [[待确认: 折扣券 `metadata.maxReduceFee` 现存为"元"原样，重构后改存"分"时存量数据如何兼容？]]
- [[待确认: 退款（`REFUND_REQUEST` 内容型申请，无审批接口）、交易 / 卡券 / 接龙"使用范围和管理规则"（静态 mock）、接龙模板与大转盘（无奖品 / 概率结构）在新版均不可达——本期是否要做？若做需给出接口。]]
- [[规划: 统计类卡片（四个首页）的接口由业主统一确定后再接入，未定前隐藏。]]
