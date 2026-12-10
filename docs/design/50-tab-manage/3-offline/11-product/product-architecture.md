---
title: 商品 架构
subtitle: 原生路由与组件 · 接口 · 数据对象与枚举 · 存储 · 硬约束 · 18 个原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/product/*/index.tsx, src/native/page/commonpage/navigator/navigator.js, src/native/page/workspace/product/product.js, src/native/page/workspace/productAdd/productAdd.js, src/native/page/workspace/takeaway/catalogs_ta/catalogs_ta.js, src/native/config/shop.js, taro-base/services/sc/products.ts, taro-base/services/sc/products-platform.ts, taro-base/config/api.ts, docs/design/_legacy/80-commerce/com-architecture.md, docs/design/_legacy/00-overview/app-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— 商品分包 5 页 + 通用分组分包 3 页 + 门店商品分包 3 页，共 11 个原生页。
> **② 接口** —— 商品 `sc/v1/sellers/{sellerId}/products` 与平台查询 `sc/v1/products`；分组 `catalogs`；类型 `contents`；动态 `footprints`。
> **③ 约束** —— 仅 `ADMIN`；价格口径待定（D1）；通用三页以 `kind` 参数化，被卡券、接龙复用。

## 一 · 原生路由与组件

{cols: 40% 16% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/product/index` | 商品分包 | `subpages/product/index` |
| `subpages/product/product-list-new/index` | 商品分包 | `product-list-new` · `product-list` · `product-shop-list` |
| `subpages/product/product-edit-new/index` | 商品分包 | `product-edit-new` · `product-edit` |
| `subpages/product/product-info/index` | 商品分包 | `product-info` |
| `subpages/product/product-detail/index` | 商品分包 | `product-detail` |
| `pages/subpackage/group/group-list/index` | 通用分组分包 | 商品 / 卡券 / 接龙 三个 `template-group-list*` |
| `pages/subpackage/group/pick-list/index` | 通用分组分包 | `product-select-list` · `coupons-select-list` · `activitys-select-list` |
| `pages/subpackage/group/single-select/index` | 通用分组分包 | `product/group-select-list` · `activitys/group-select-list` |
| `pages/store-product/list/index` | 门店商品分包 | 原生 `navigator` · `workspace/product` |
| `pages/store-product/form/index` | 门店商品分包 | 原生 `productAdd` · `productUnitChoice` · `productNorm` · `productAttr` |
| `pages/store-product/catalog/index` | 门店商品分包 | 原生 `takeaway/catalogs_ta` |

旧路由保留重定向，兼容门店、铺位、互联节点已有的跳转。

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `module-home`（公共） | 头部 + 创建按钮 + 内部 Tab 的首页壳，四个经营节点共用（原 InfoPage） |
| `detail-head`（公共） | 详情头部：图标 / 封面、标题、副标题、二维码浮层、「…」 |
| `card-table`（公共） | 卡片列表 + 底部操作栏 + 勾选模式；分页游标放页面实例 |
| `product-card` | 商品卡片：封面、名称、价格（`toYuan` wxs）、状态、标签、操作 |
| `trends`（公共） | 动态时间线 |
| `spec-sheet` / `attr-sheet` / `unit-sheet` | 门店商品表单内的三个底部弹层 |
| `input-modal`（公共） | 新建 / 改名输入弹层（分组、门店分类共用） |

传参统一 eventChannel：选类型 `init{gotoUrl,catalogList}`；单选 `choose{item|null}`；挑选 `add{item}` / `remove{item}`；详情变更 `changed`。不再用 `setBackInfo` 内存全局与 `getCurrentPages().setData`。

## 二 · 接口

{cols: 8% 46% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/products?sellerId&pageNum&pageSize=50&nameLike&type&catalogId&tagCode&shopId` | 商品列表、组内商品、挑选列表 |
| GET | `/sc/v1/sellers/{sellerId}/products?pageNum&pageSize=20&nameLike&type&wxTagIds` | 菜单视图（`type` 为门店类型；`type`、`wxTagIds` 是否生效待后端确认） |
| GET | `/sc/v1/sellers/{sellerId}/products?shopId&type&status&sort=order,desc` | 门店商品分页 |
| GET | `/sc/v1/sellers/{sellerId}/products/{id}?append=goods_list` | 商品详情、编辑回填 |
| POST / PUT | `/sc/v1/sellers/{sellerId}/products[/{id}]` | 新建 / 编辑；改分组、改标签也是整对象 PUT |
| PUT | `/sc/v1/sellers/{sellerId}/products/{id}/on` · `/off` · `/sold-out` | 上架 / 下架 / 售罄 |
| DELETE | `/sc/v1/sellers/{sellerId}/products/{id}` | 删除、批量回收 |
| GET | `/sc/v1/products/{id}` | 平台商品（市场详情、复制上架） |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=GOODS_TYPE_MANAGE&status=PUBLISHED` | 自定义商品类型 |
| GET | `/cc/v1/contents?type=PRODUCT&status=PUBLISHED` | 表单「商品分类」名称表 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]?type=` | 企业分组（`PRODUCT_GROUP` 等）与门店分类（`scopeId` `scopeType=VINCI_SC_SHOP`） |
| GET | `/sc/v1/sellers/{sellerId}/shops` | 关联门店（经门店节点选择页） |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType&targetId` | 最新动态 |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | 详情二维码 |

## 三 · 数据对象与枚举

{cols: 16% auto}

| 对象 | 关键字段 |
|---|---|
| Product | `id name type status price description media[{layout,type,order,url}] catalogs[{id,name}] tags[{id,code,name,eid,metadata.code}] shop{id,name} metadata{quantity} unit specs attrs order sellerId createdTime` |
| type | `PRODUCT_TYPE_TS` 堂食 · `PRODUCT_TYPE_WM` 外卖 · `PRODUCT_TYPE_SC` 商场 · 其它 = 自定义类型 contents id（找不到显示「未知类型」） |
| status | `ON` 上架 · `OFF` 下架 · `SOLD_OUT` 售罄（门店商品） |
| media.layout | `COVER` 商品图 · `BANNER` 横幅 · `DETAIL` / `INTRODUCTION` 图文 |
| 门店类型 | `RESTAURANT` 餐饮 · `VILLAGE` 社区 · `SERVICE_STATION` 水站 · `TAKEOUT` 外卖 · `MALL` 商城 · `KNOWLEDGE` 知识 · `APPLICATION` 应用 · `POSITION` 招聘 |
| Catalog | `id name type order icon scopeId scopeType`；「默认分组」= 本地常量 `{id:"default",name:"默认分组"}` |
| 规格 / 属性 | `specs[{sid,name,price}]`（价格分）；`attrs[{name,type:"TASTE",values[]}]` |

价格：订单与门店商品一律存分；企业商品库的 `price` 现存两种口径（新表单按元原样、旧表单 ×100、详情 `/100`），统一口径见 D1，页面统一用 `toYuan` 过滤器显示。

## 四 · 存储

本节点不新增本地存储。原模块级 `pageConfig` / `productTypeList` / `shopTypeList` 改放页面实例；`setBackInfo("BasicTypeForm" | "OtherTypeList")` 改 eventChannel。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 入口与页面都只对 `ADMIN`；通用分组页按 `kind` 判：product 仅 `ADMIN`，coupon / activity 含 `AREA_MANAGER` |
| 分页 | 企业商品 50 / 页；菜单视图 20 / 页；组内对象 10 / 页；门店商品 20 / 页 |
| 自绘导航 | 首页、详情用 `navigationStyle: custom` + `detail-head`；其余系统导航栏 |
| 客服 | `wx.openCustomerServiceChat` 需企业微信客服配置，客服参数后端下发 |
| 二维码 | 需小程序 appId；生成失败提示重试 |

## 六 · 原页面去向

{cols: 42% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/product/index` | 重构 | 商品首页（菜单 Tab 隐藏，A6） |
| `subpages/product/product-list-new/index` | 重构 | 商品列表 `view=all` |
| `subpages/product/product-list/index` | 合并 | 商品列表 |
| `subpages/product/product-shop-list/index` | 合并 | 商品列表 `view=menu` |
| `subpages/product/product-edit-new/index` | 重构 | 商品表单 |
| `subpages/product/product-edit/index` | 合并 | 商品表单 `mode=copy` |
| `subpages/product/product-info/index` | 重构 | 商品详情 |
| `subpages/product/product-detail/index` | 重构 | 市场商品详情 |
| `subpages/product/template-group-list-product/index` | 合并 | 通用分组管理 `kind=product` |
| `subpages/product/product-select-list/index` | 合并 | 通用挑选对象 |
| `subpages/product/group-select-list/index` | 合并 | 通用单选回传 |
| `subpages/product/product-template-edit/index` · `product-template-list-new/index` | 不重构 | 新版不可达 |
| 原生 `commonpage/navigator/navigator` · `workspace/product/product` | 合并 | 门店商品列表 |
| 原生 `workspace/productAdd/productAdd` | 重构 | 门店商品表单 |
| 原生 `productUnit/productUnitChoice` · `productNorm` · `productAttr` | 合并 | 门店商品表单内弹层 |
| 原生 `takeaway/catalogs_ta/catalogs_ta` | 重构 | 分类设置 |
| 原生 `productUnit/productUnitEdit` · `takeaway/productAdd_ta` | 不重构 | 入口已注释 / 无登记入口 |
| 原生 `workspace/assistantShopList` | 移交 | 门店节点多选页 |
