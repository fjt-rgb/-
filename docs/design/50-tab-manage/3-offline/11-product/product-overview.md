---
title: 商品 总览
subtitle: 管理 › 线下零售网络 › 商品：企业商品库、门店商品与分类、互联市场商品 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/product/index.tsx, src/subpages/product/product-list-new/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/subpages/product/product-info/index.tsx, src/subpages/product/product-detail/index.tsx, src/subpages/product/template-group-list-product/index.tsx, src/native/page/workspace/product/product.js, src/native/page/workspace/productAdd/productAdd.js, src/native/page/workspace/takeaway/catalogs_ta/catalogs_ta.js, docs/design/_legacy/80-commerce/com-overview.md, docs/design/_legacy/00-overview/app-prototype.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员（入口只对 `ADMIN` 显示，重构后页面内也判权）。
> **② 解决什么** —— 建一个企业级商品库：按类型、分组、标签管理商品，上下架、删除、批量改标签；再到具体门店维护堂食 / 外卖 / 商城菜单（分类、规格、属性、单位）。
> **③ 页面** —— 旧代码 18 个可达页（11 个 Taro 页 + 7 个原生页）合并为 11 个原生页；其中 3 个通用页（分组管理 / 挑选对象 / 单选回传）同时服务卡券、接龙。
> **④ 去哪看细节** —— 逐屏界面见 [商品 原型](product-prototype.md)，接口与数据见 [商品 架构](product-architecture.md)。

## 一 · 页面树

```text
管理 › 线下零售网络 › 商品        subpages/product/index（商品 / 管理 两个内部 Tab）
├── 商品列表                      subpages/product/product-list-new/index?view=all|menu&type&shopId&catalogId
│   ├── 商品详情                  subpages/product/product-info/index?id
│   └── 新增商品 → 选商品类型（公共页）→ 商品表单
├── 商品表单                      subpages/product/product-edit-new/index?mode=create|edit|copy
│   ├── 关联门店 → 门店单选（门店节点公共选择页）
│   └── 商品分组 → 单选回传（通用页）
├── 商品分组管理（通用）           pages/subpackage/group/group-list/index?kind=product&pid
│   └── 挑选对象（通用）           pages/subpackage/group/pick-list/index?kind=product
├── 单选回传（通用）               pages/subpackage/group/single-select/index?kind&source=group|shop
├── 门店菜单 → 选门店 → 门店商品  pages/store-product/list/index?shopId&shopType
│   ├── 门店商品表单              pages/store-product/form/index?mode&id&shopId（规格 / 属性 / 单位为页内弹层）
│   └── 分类设置                  pages/store-product/catalog/index?shopId&catalogType
└── 跨节点进入
    ├── 互联商城 › 市场商品详情   subpages/product/product-detail/index?id&copy → 我要上架 → 商品表单 mode=copy
    └── 门店 / 网格 / 铺位详情 → 商品列表（shopId 或 view=menu）
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部页面与操作 |
| 区域经理 / 店长 / 店员 | 管理 Tab 不显示「商品」；深链或从其它节点带参进入时显示「暂无权限」（原页面内不判权，可直达） |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 商品建档 | 名称、类型、关联门店、分组、描述、商品图、横幅、价格、库存、销售单位、标签 |
| 商品检索 | 按分组、类型、标签、名称搜，50 条一页；菜单视图按门店类型、门店标签筛 |
| 商品运营 | 上架 / 下架、删除、批量编辑标签（追加）、批量回收、改分组 |
| 分组 | 建 / 改名 / 删分组，组内加 / 移商品；同一套页面服务卡券、接龙分组 |
| 门店菜单 | 某门店按堂食 / 外卖 / 商城分段，左分类右商品；上下架、售罄 / 置满；门店分类新建、改名、删除；规格、属性、单位 |
| 复制上架 | 互联商城里看到平台商品，一键带入商品表单新建 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| 管理 Tab | 入口卡片与职位过滤 |
| [交易](../12-trade/trade-overview.md) | 商品被下单后的订单在交易节点看 |
| [卡券](../../4-online/15-coupon/coupon-overview.md) | 门店商品表单「选卡券」打开券模板列表 `mode=choose`；卡券分组用本节点的通用分组页 |
| [接龙](../../4-online/16-relay/relay-overview.md) | 接龙分组用本节点的通用分组页 |
| 门店 / 铺位 | 门店详情带 `shopId` 进商品列表；网格、铺位详情进菜单视图；门店单选 / 多选页归门店节点 |
| 互联 Tab | 互联商城列表在互联 Tab，点平台商品进本节点的市场商品详情 |
| 公共选择页与组件 | 选商品类型、选标签、类型管理、动态全量页 |
