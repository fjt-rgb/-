---
title: 门店 总览
subtitle: 管理 › 线下零售网络 › 门店：门店档案、成员、五套归类（标签 · 架构 · 分组 · 网格）、裂变群、三方平台 · 页面树 · 职位差异 · 分工
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/shop/**, src/subpages/poi/radio-list/index.tsx, src/subpages/poi/template-select-list/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/subpages/ip/ip-all-list/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, taro-base/services/sc/shop.ts, docs/design/_legacy/60-shop/shop-overview.md, docs/design/_legacy/60-shop/shop-implementation.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员（`ADMIN`）。店长、店员不从这里进入，他们是被"选进"门店的成员。
> **② 解决什么** —— 按类型建店（核销激活码、地图选点）、维护成员与管理员、给门店打标签 / 挂管理架构 / 归分组 / 划网格、配置一店一群裂变群、绑定三方平台门店、看门店经营与数据。
> **③ 页面** —— 12 个原生页；原 19 个门店页面与铺位的 2 个选择页（共 21 页）归本节点，7 个选择页合并为一个 `picker`，架构 / 分组 / 网格合并为一个 `classify`，数据版门店详情并入门店详情。
> **④ 最难的一点** —— 门店的归类混存在 `tags` / `customTags` / `metadata.shopGridId` 三处，原代码多处改一类丢另一类；重构收口为 `shopClassify` 工具，所有门店 PUT 都经它合并。
> **⑤ 去哪看细节** —— 逐屏界面见 [门店 原型](shop-prototype.md)，接口与数据见 [门店 架构](shop-architecture.md)；铺位见 [铺位 总览](../07-poi/poi-overview.md)。

## 一 · 页面树

```text
管理 Tab › 线下零售网络 › 门店（ADMIN）
└── 门店首页                          subpages/shop/index                 [门店 | 门店网格 | 管理]
    ├── 创建一个门店 →                 公共选类型页 → shop-edit?type=
    ├── 门店列表                       subpages/shop/shop-list             城市 / 战区 / 自定义下钻
    │   ├── 门店详情                   subpages/shop/shop-detail?id=&tab=  [门店 | 经营 | 数据 | 设置]
    │   │   ├── 门店成员               subpages/shop/shop-staff-list?shopId=
    │   │   ├── 第三方平台绑定         subpages/shop/shop-money-list?id=
    │   │   ├── 分组 / 架构选择 →      picker?kind=shopGroup · classify?kind=org&mode=select
    │   │   ├── 门店裂变群 →           客户群列表（客户网络）
    │   │   └── 经营九宫格 →           客户 · 素材 · 活动 · 订单 · 卡券 · 员工 · 任务 · 设备 · 商品
    │   ├── 创建 / 编辑门店            subpages/shop/shop-edit?id=|type=
    │   └── 门店号 →                   门店号节点 ip-all-list?shopId=
    ├── 门店网格 Tab → 网格            subpages/shop/classify?kind=grid
    └── 管理 Tab
        ├── 门店类型管理 →             公共类型管理页
        ├── 门店分组管理               subpages/shop/classify?kind=group
        ├── 门店标签管理 →             标签中心 tag-list?type=SHOP_TAG → 门店标签详情 shop-tag-info?id=
        ├── 门店架构管理               subpages/shop/classify?kind=org
        ├── 门店城市区域管理           subpages/shop/shop-city-list → shop-list?cityCode=
        └── 门店裂变群管理             subpages/shop/shop-group-configuration → shop-group-setup?id=

共用选择页（被多个节点调用）       subpages/shop/picker?kind=shop|poi|pob|shopGroup|joinWay&mode=single|multi
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部功能 |
| 其他职位 | 管理菜单不显示门店；直达时显示「仅企业管理员可用」（原来页内不判断）。`picker` 作为公共选择页，由调用方节点按自身权限打开，不做职位拦截 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 门店首页 | 门店总数、本月新增、折线、最新动态；网格总数与折线；管理菜单六项 |
| 门店列表 | 城市 / 战区 / 自定义分组三级下钻、搜索、类型与标签筛选；单店上下架 / 删除 / 一店一群；批量改标签 / 回收 |
| 门店详情 | 四 Tab：门店（位置、数据、标签、多渠道）· 经营（各模块入口）· 数据（基础 / 渠道 / 群数据 / 任务）· 设置（成员、分组、标签、架构、裂变群、三方平台） |
| 建店 / 改店 | 选类型 → 两页签表单（含类型模板字段）→ 核销激活码 → 建店 |
| 归类 | 管理架构三级树（负责人 + 挂门店）、门店分组（一级）、门店网格（一级）、门店标签 |
| 裂变群 | 以已有群为种子配置自动建群链接，复制链接、预览二维码 |
| 三方平台 | 绑定大众点评、抖音、快手、美团外卖、饿了么、小红书、高德门店 Code |
| 统一选择页 | 选门店 / 点位 / 商业体 / 分组 / 裂变群链接，单选或多选，一次回传 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [铺位](../07-poi/poi-overview.md) | 点位关联门店用 `picker?kind=shop`；点位 / 商业体分组用 `classify?kind=poiGroup/pobGroup`；点位详情的门店数据、成员、三方平台跳本节点页面 |
| [门店号](../09-ip/ip-overview.md) | 列表「门店号」跳 `ip-all-list?shopId=`；门店号筛选门店调 `picker?kind=shop&mode=single`（原 `shop-checked`）；原 `place-list` / `place-edit` 不重构，由门店号节点承接（A17） |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 门店标签组维护；标签列表点门店标签进本节点 `shop-tag-info` |
| [客户](../../4-online/13-customer/cnet-overview.md) | 详情「门店裂变群」进客户群列表；客户群选裂变群链接调 `picker?kind=joinWay`（原 `shop-select-configuration`）；裂变群表单选已有群调客户群选择页 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 选类型 / 类型管理、标签选择、info-page、动态全部 |
| [设备](../10-equipment/equip-overview.md)、[商品](../11-product/product-overview.md)、[交易](../12-trade/trade-overview.md)、[任务](../../2-collab/06-task/task-overview.md)、[素材](../../4-online/14-material/material-overview.md)、[卡券](../../4-online/15-coupon/coupon-overview.md) | 详情经营九宫格的落点，只带 `shopId` |
