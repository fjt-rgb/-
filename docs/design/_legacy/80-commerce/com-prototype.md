---
title: 商品 · 交易 · 卡券 · 接龙 原型
subtitle: 31 个新版可达旧页逐页提取需求 · 合并为 20 个重构后页面 · 源码缺陷写成"原行为 → 重构后行为"
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/product/index.tsx, src/subpages/product/product-list-new/index.tsx, src/subpages/product/product-list/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/subpages/product/product-edit/index.tsx, src/subpages/product/product-info/index.tsx, src/subpages/product/product-detail/index.tsx, src/subpages/product/product-shop-list/index.tsx, src/subpages/product/template-group-list-product/index.tsx, src/subpages/product/product-select-list/index.tsx, src/subpages/product/group-select-list/index.tsx, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/new-list/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/coupons/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.wxml, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.wxml, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/pages/subpackage/coupons/coupons-list/index.tsx, src/pages/subpackage/coupons/coupons-detail/index.tsx, src/pages/subpackage/coupons/coupons-edit/index.tsx, src/pages/subpackage/coupons/coupons-template-edit/index.tsx, src/pages/subpackage/coupons/template-group-list/index.tsx, src/pages/subpackage/coupons/coupons-select-list/index.tsx, src/subpages/activitys/index.tsx, src/subpages/activitys/activitys-list-two/index.tsx, src/subpages/activitys/activitys-list/index.tsx, src/subpages/activitys/activitys-detail/index.tsx, src/subpages/activitys/activitys-info/index.tsx, src/subpages/activitys/template-group-list/index.tsx, src/subpages/activitys/activitys-select-list/index.tsx, src/subpages/activitys/group-select-list/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/filter/index.tsx, taro-base/components/Trends/index.tsx, taro-base/components/CustomGridChecked/index.tsx, taro-base/components/EchartsOptions/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— 管理页新版卡片"商品 / 交易"（ADMIN）与"卡券 / 接龙"（ADMIN、AREA_MANAGER）；另有门店、铺位、客户、互联、商务中心带参数直达各列表 / 详情。
> **② 主屏长什么样** —— 四个首页都是 InfoPage：橙色自绘头 → 白色图标 + 模块名 + 一句介绍 → "创建一个X"白条按钮 → 若干白卡片（企业全部X数、数据图表、类型格、工具格、最新动态）→ 底部 Tab（业务 / 管理）。列表页是"筛选卡 + 卡片列表 + 底部批量 TabBar"；详情页是青色（#13c2c2）InfoPage + "设置"Tab。
> **③ 关键操作** —— 建商品、上下架、改分组 / 标签；看订单；原生页建券；接龙改分组 / 标签 / 批量回收。
> **④ 公共与领域** —— 外壳、筛选、批量、标签选择、动态时间线是公共的（01 模块）；类型枚举、金额换算、券表单是本模块领域。
> **⑤ 与现状的差距** —— 旧代码是需求不是模板：三套列表、三套分组页等合并为通用页（见第二节合并总表）；误删请求、写死门店、类型匹配失败等缺陷直接修，写成"原行为 → 重构后行为"；首页假数标为占位，接哪个接口由业主定。

## 一 · 入口与位置

{cols: 30% 34% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理页 › 线下零售网络 › 商品 | `/subpages/product/index` | `manager-version=newVersion` 且职位 ADMIN |
| 管理页 › 线下零售网络 › 交易 | `/pages/subpackage/transaction/index` | 同上 |
| 管理页 › 线上客户网络 › 卡券 | `/pages/subpackage/coupons/index` | ADMIN / AREA_MANAGER |
| 管理页 › 线上客户网络 › 接龙 | `/subpages/activitys/index` | ADMIN / AREA_MANAGER |
| 门店详情 `shop-detail` | `product-list-new?shopId` · `new-list?shopId` · `activitys-list-two?shopId` · 原生 `couponList?shopId` | 门店 id |
| 网格详情 `shop-grid-detail` | `product-shop-list` · `new-list` · `activitys-list` · 原生 `couponList` | 无参 |
| 铺位详情 `poi-detail` / `pob-detail` | `product-shop-list?shopId&shopType` · `activitys-list?shopId` · 原生 `couponList?shopId` | 门店 id、门店类型 |
| 商务中心 `business-center` | `new-list` | — |
| 客户朋友圈 `customer-moment` | `activitys-detail?index&id` | 接龙 id |
| 客户详情 `user-detail-new` | 原生 `couponList?thirdUnionId` | 参数未被使用，等同全量 |
| 互联市场 `connect-market` | `product-detail?id&copy` | 20 模块 |

## 二 · 主屏

**重构合并总表**：旧代码有多套同功能页面，按重构原则合并；下文每个旧页仍保留一小节说明其需求，标"并入 X"的不再单独实现。

{cols: 22% 40% auto}

| 重构后页面 | 合并的旧页 | 区分参数 |
|---|---|---|
| 商品列表 | 2.2 product-list-new · 2.3 product-list · 2.8 product-shop-list | `view=all|menu` `type` `shopId` `catalogId` |
| 商品表单 | 2.4 product-edit-new · 2.5 product-edit | `mode=create|edit|copy` `id` `copyFrom` |
| 券模板列表 | 2.16 原生 couponList · 2.18 coupons-list | `mode=view|choose` `type` `shopId` |
| 券模板表单 | 2.17 原生 createCoupon · 2.20 coupons-edit | `id` `shopId` |
| 接龙列表 | 2.25 activitys-list-two · 2.26 activitys-list | `type` `shopId` `catalogId` |
| 分组管理 | 2.9 · 2.22 · 2.29 | `kind=product|coupon|activity` `pid` |
| 挑选对象 | 2.10 · 2.23 · 2.30 | `kind` |
| 单选回传 | 2.11 · 2.31 | `kind` `source=group|shop` `checkedId` |

重构后共 **20** 个页面（4 首页 + 商品列表 / 表单 / 详情 / 市场详情 + 订单列表 / 详情 + 券列表 / 表单 / 详情 + 接龙列表 / 详情 / 数据 + 3 个通用页 + 卡券包模板占位），覆盖旧代码 31 个可达页。


### 2.1 商品首页 · `/subpages/product/index`

**入口/参数**：管理页"商品"卡片；无参。底部三 Tab：商品 · 菜单 · 管理。

**线框**

```
┌ ‹                                   ┐ 橙色自绘头
│ [白色商品图标] 商品                   │
│ 建立一站式标准化从物料、BOM…管理能力。 │
├──────────────────────────────────────┤
│ [图标] 创建一个商品                   │ functionPath.click
├ 企业全部商品 ›                        ┤
│ {total} 个                           │
├ 商品数据 ─────────────────────────────┤
│ 119 商品总数 | 0 本月新增 | 0 活跃商品数│ 写死
│ 日期范围 (近7天)(近30天)(自定义)       │
│ 数据指标 [新增商品 ▾]                 │
│ ~~~~~~~~ 折线图（7 天全 0）~~~~~~~~    │
├ 商品类型 ─────────────────────────────┤
│ [icon] 堂食商品 ›  [icon] 外卖商品 ›   │
│ [icon] 商场商品 ›  [icon] 自定义… ›    │
│                         查看全部 ›    │
├ 商品管理 ─────────────────────────────┤
│ [图] 商品标签                         │
├ 最新动态           查看全部 ›          ┤
│ 2026年 / 12月 / 09 今天 / 条目…        │
└ [商品] [菜单] [管理]                  ┘ AtTabBar
```

菜单 Tab：头部"菜单 / 菜单是商品铺货的分发载体…" → "创建一个菜单" → 企业全部菜单 ›（`{total}` 个，"共发布门店 2300 个"）→ 菜单数据（同商品数据，指标"新增菜单 / 菜单总数"）→ 菜单管理格（菜单模版 · 模板绑定 · 门店菜单）→ 最新动态。

管理 Tab（无头部）：列表三行——商品类型管理 · 商品分组管理 · 商品标签管理（图标 + 标题 + 说明 + ›）。

**区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | 标题"商品"、描述固定文案、白色图标 | InfoPage |
| 企业全部商品 | `total` ← `GET sc/v1/sellers/{sellerId}/products?pageNum=1&pageSize=10` 的 `total` | 自建卡片 |
| 商品数据 | 三个数 **写死** 119 / 0 / 0；图表 x 轴为近 7 天日期、y 全 0 | EchartsOptions ×2 · CustomEcharts |
| 商品类型 | 系统类型 `productTypeListDefault[0].children`（堂食 / 外卖 / 商场）+ `GET sc/.../contents?type=GOODS_TYPE_MANAGE&status=PUBLISHED` 的 `{title, body.logo}` | 自建格 · LookBtn · Empty |
| 商品管理 | 固定一项"商品标签" | 自建格 |
| 最新动态 | `GET sc/.../footprints?type=LOG&targetType=VINCI_SC_PRODUCT&pageSize=50` | Trends |
| 菜单 Tab | `total` 同上；"2300"、119 / 0 / 0 写死 | 同上 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个商品 | `setBackInfo("BasicTypeForm",{gotoUrl:"/subpages/product/product-edit-new/index?from=index",…})` → `navigateTo /compon/list/select-type-list/index?type=GOODS_TYPE_MANAGE` |
| 企业全部商品 › | `product-list-new?redirectUrl=<navigator 编码>` |
| 日期范围 / 数据指标 | 只改选中态；选"自定义"无效（`onChangeCurrent` 屏蔽了 dateCurrent 与 2）；图表不变 |
| 商品类型某格 | `product-list-new?type=<type 或 contents id>&name=<名称>` |
| 查看全部 | `product-list`，并 emit `defaultCatalog([])` |
| 商品标签 | `/pages/subpackage/tag/tag-group-list/index?type=PRODUCT_TAG&infoPage=/pages/subpackage/tag/tag-info/index` |
| 最新动态 › 查看全部 | `/compon/list/trends-list/index?targetType=VINCI_SC_PRODUCT` |
| 菜单 Tab：创建一个菜单 | `/pages/subpackage/coupons/coupons-edit/index`（源码如此） |
| 菜单 Tab：企业全部菜单 › | `product-shop-list?redirectUrl=…` |
| 菜单 Tab：菜单模版 / 模板绑定 | `navigateTo({url:""})`，无反应 |
| 菜单 Tab：门店菜单 | 商品标签管理页（同上 PRODUCT_TAG） |
| 菜单 Tab：查看全部动态 | `trends-list?targetType=INSPECTION`（列表数据却是商品动态） |
| 管理：商品类型管理 | `setBackInfo("OtherTypeList",{catalogList,list})` → `/compon/list/template-list/index?type=GOODS_TYPE_MANAGE` |
| 管理：商品分组管理 | `template-group-list-product?type=PRODUCT_GROUP` |
| 管理：商品标签管理 | 同"商品标签" |

**状态**：加载无 loading；`useDidShow` 时刷新 total 与动态；类型为空时显示 Empty（高 28vh）；无分页；接口失败静默；无权限判断。

**原生实现要点**：`navigationStyle: custom`；InfoPage 做成自定义组件 `info-page`（props `tabs` `current`，具名 slot 按 Tab 切换）；底部 Tab 自绘 `view`；图表放本分包按需引入 `ec-canvas`（裁剪版 echarts）。回传改用 eventChannel：原行为 `setBackInfo('BasicTypeForm')` 写内存全局再由选类型页读取 → 重构后 `wx.navigateTo({url:选类型页, success:res=>res.eventChannel.emit('init',{gotoUrl,catalogList})})`。占位数据：原为写死 119 / 0 / 0 与全 0 图表 → 重构后接真实统计接口，接口未定前隐藏该卡（见第七节）。

**原设计 → 优化后**：菜单 Tab 的"菜单模版 / 模板绑定"原为空链接 → 重构后显示"开发中"角标并 toast；"门店菜单"原跳商品标签管理（错链）→ 重构后跳 2.2 的 `view=menu`；菜单 Tab 动态"查看全部"原 `targetType=INSPECTION` → 重构后与列表一致用 `VINCI_SC_PRODUCT`。

### 2.2 商品列表（重构后合并 2.3 · 2.8） · `/subpages/product/product-list-new/index`

**入口/参数**：首页"企业全部商品"、类型格（`type` `name`）、门店详情（`shopId`）、创建页 `redirectTo`（`from=index`）。`redirectUrl` 不使用。开启下拉刷新。

**线框**

```
┌ 商品列表 ─────────────────────────────┐
│ 筛选类型 (分组)                        │
│ [默认分组][分组A][分组B]               │ 三列格单选
│ [分组C] …                             │
├──────────────────────────────────────┤
│ 🔍 请输入名称                          │
│ [全部类型 ▾]      [不限标签 ▾]          │
├──────────────────────────────────────┤
│ 商品ID:xxxx                   {statusName}│
│ [封面] 名称  类型   ¥{price}           │
│        描述                           │
│        [标签][标签]                    │
│ 所属门店：xxx          2026-12-09 10:00│
│ [...]            [下架]   [编辑]        │
├──────────────────────────────────────┤
│ …                                    │
└ [⊕ 新增商品]          [批量操作]       ┘ Table 底栏
  勾选模式：[编辑标签] [回收] [取消编辑]，顶部"全选 已选择 N 条 取消选择"
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组格 | `GET catalogs?type=PRODUCT_GROUP`（getAll）→ `{label:name,value:id}`；选中写 `catalogId` | EchartsOptions(tags) · CustomGridChecked |
| 搜索 | 回车写 `filterConfig.name` → 请求 `nameLike` | Filter |
| 类型 Picker | "全部类型" + 系统 3 类 + 自定义类型（contents）；请求 `type` | Picker |
| 标签 | 已选标签名 / "X 等 N 个标签" / "不限标签"；请求 `tagCode=code 逗号串` | 自建 |
| 卡片 | `id` `statusName` `media[layout=COVER].url`（缺省图）`name` 类型名（找不到"未知类型"）`price` `description` `tags[].name` `shop.name` `createdTime` | Table 行模板 |

**交互表**

| 操作 | 结果 |
|---|---|
| 点卡片 | `product-info?id` |
| 上架 / 下架 | `status==="OFF"` → `PUT products/{id}/on`，否则 `/off`；toast"操作成功"；立即重拉第 1 页 |
| 编辑 | `product-edit-new?id` |
| … | 弹 ActionSheet"删除"（红）→ 确认框"确认删除此商品？/删除后将会永久失效/确认删除" → `DELETE products/{id}` → 刷新 |
| 标签筛选 | `/compon/tag/tag-select-list/index?title=选择商品标签`，emit `openTagSelectList{categoryCode:PRODUCT_TAG}` |
| 新增商品 | 同首页"创建一个商品"，`gotoUrl` 带 `from=list` |
| 批量操作 → 勾选 → 编辑标签 | 未勾选 toast"请勾选要批量操作的数据"；确认框"确定要编辑N条设备标签吗?" → 选标签 → 逐项 `PUT products/{id}`（tags 带 `eid`）→ toast"编辑标签成功" |
| 批量 → 回收 | 确认框"确定要回收N条设备吗?" → 逐项 `DELETE` → toast"回收成功" |

**状态**：首屏等分组与类型加载完（`isInitialized`）再请求；`showLoading("加载中")`；50 条一页，`total <= 已加载` 视为完；下拉刷新与 `onShow` 都回第 1 页；空列表显示 Empty（40vh）；无错误提示。

**原生实现要点**：Table 做成 `card-table` 组件（`items`、`footerOptions`、`checkedOptions`，勾选模式内部状态，事件 `bind:action`）；行用 `<block wx:for>`，分页游标放页面实例。

**重构合并**：2.2 / 2.3 / 2.8 合并为一个"商品列表"页，参数 `type` `name` `shopId` `catalogId` `view=all|menu`。`view=all` 用本节的筛选（分组格 + 搜索 + 商品类型 + 商品标签）；`view=menu` 把筛选换成门店类型 + 门店标签（2.8 的需求）。卡片统一用本节新样式，旧样式不保留。

**原行为 → 重构后行为**：批量删除 / 上下架原为发出请求后立即刷新（不等返回）→ 重构后 `Promise.all` 完成再刷新并按成败分别 toast；确认框文案"设备"原为拷贝错字 → 重构后改为"商品"；首页"查看全部"原 emit `defaultCatalog` 无人接收 → 重构后直接进本页不带参数。

### 2.3 商品列表旧样式（并入 2.2） · `/subpages/product/product-list/index`

**入口/参数**：首页商品类型区"查看全部"（emit `defaultCatalog`，本页未接收）；`pages/subpackage/success` 的"管理商品"（不属本模块）。参数 `shopId` `type`（有 `type` 时预选类型格）。开启下拉刷新。

**线框**

```
┌ 商品列表 ─────────────────────────────┐
│ 筛选类型 (商品类型)                    │
│ [天猫店铺][京东店铺][抖音店铺]          │ 选中不参与请求
│ [自定义…]                             │
├ 🔍 请输入名称                          ┤
│ [未分类 ▾]          [不限标签 ▾]        │
├──────────────────────────────────────┤
│ 名称                        首个标签 › │
│ [标签][标签]                           │
└──────────────────────────────────────┘
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 类型格 | 写死"天猫 / 京东 / 抖音店铺"（`GOODS_TYPE_MANAGE_1/2/3`），有 `type` 参数时前面拼上自定义类型；选中值**不进请求** | CustomGridChecked |
| 类型 Picker | `''` 未分类 · `dine-product` 堂食商品 · `coupon-product` 卡券商品 · `takeout-product` 外卖商品 · `mall-product` 商城商品 → 请求 `tagCode` | Picker |
| 标签 | 只改显示，不进请求 | 自建 |
| 行 | `name` `tags[0].name` `tags[].name` | 自建 |

**交互表**

| 操作 | 结果 |
|---|---|
| 点行 | `product-info?id` |
| 搜索回车 | `nameLike` 重拉 |
| 类型 Picker | 改 `tagCode` 重拉 |

**状态**：`GET sc/v1/products`，50 条一页，下拉刷新、onShow、触底；空态 Empty。无新增 / 编辑按钮（`gotoAdd` / `gotoEdit` 未挂载）。

**原行为 → 重构后行为**：本页不再单独存在，入口（首页"查看全部"、`success` 页"管理商品"）改指 2.2。原页的类型格（写死"天猫 / 京东 / 抖音店铺"且不进请求）与标签筛选（不进请求）不再保留；原 `tagCode=dine-product…` 旧类型筛选并入 2.2 的商品类型筛选。

### 2.4 商品表单（重构后合并 2.5） · `/subpages/product/product-edit-new/index`

**入口/参数**：选类型页 → `?from=index|list&type=<类型>`；列表 / 详情"编辑" → `?id`。自绘头标题"创建商品" / "编辑商品"。

**线框**

```
┌ ‹            创建商品                  ┐
│ [商品]  [设置]                         │ AtTabs
├ 商品基础信息 ──────────────────────────┤
│ 商品名称*            [请填写        ]   │
│ 商品分类             外卖商品           │ 只读
│ 关联门店*            门店名           › │ 编辑时置灰不可点
│ 商品分组             默认分组         › │
│ 商品描述                                │
│ [多行文本                          ]    │
├ 商品素材信息 ──────────────────────────┤
│ 商品图片*  [+]                         │
│ 商品横幅*  [+]                         │
├ 商品销售信息 ──────────────────────────┤
│ 商品价格*            [数字          ]   │
│ 商品库存             [数字          ]   │
│ 销售单位             个             ›   │ Picker
└ [取消]                    [保存]       ┘ BottomBtnGroup
设置 Tab：[图] 商品标签 / 未设置或标签列表 ›
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 商品名称 | `name` | Input |
| 商品分类 | 类型表（`cc/v1/contents?type=PRODUCT&status=PUBLISHED` + 系统 3 类）中 `id===type` 的 `title` | 文本 |
| 关联门店 | `shopClass[shopCurrent].name`，门店表来自 `GET sc/.../shops` | 选择行 |
| 商品分组 | `catalogs[0].name`，默认"默认分组" | 选择行 |
| 商品描述 | `description` | AtTextarea |
| 商品图片 / 横幅 | `COVER` / `BANNER`（编辑时从 `media` 按 layout 取） | ImageUpload count=1 |
| 商品价格 | `price`（`type=number`，原样提交） | Input |
| 商品库存 | `quantity`（提交进 `metadata.quantity`） | Input |
| 销售单位 | `unit`：STASH 斤 · UNAUDITED 个 · PUBLISHED 颗 · CLOSED 头 · DELETED 包 | Picker |
| 设置 › 商品标签 | `tags[].name` | 自建行 |

**交互表**

| 操作 | 结果 |
|---|---|
| 关联门店 | `group-select-list?choose=true&checkItemId=<分组id>&checkItemType=PRODUCT_GROUP&type=shop`，回传 `chooseOver({item})` → `shopId=item.id` |
| 商品分组 | 同上 `type=group`，回传 → `catalogs=[item]` |
| 商品标签 | `tag-select-list?title=选择商品标签`，回传写 `tags`（每项 `metadata.code=PRODUCT_TAG`） |
| 保存 | 校验依次 toast：请输入商品名称 / 请选择关联门店 / 请上传商品图片 / 请上传商品横幅 / 请输入正确的商品价格；通过后 `POST` 或 `PUT products`，toast"操作成功"；1 秒后跳转（见架构 4.1） |
| 取消 | `navigateBack` |

**状态**：无 loading；编辑回填后门店下标按 `shop.id` 找；提交不等接口返回就定时跳转（失败也会跳走）。

**原生实现要点**：表单 `data.form` + `bindinput`；图片复用 01 `image-upload`；门店 / 分组选择走 2.11 通用单选页 + eventChannel；销售单位用 `picker`。

**重构合并**：2.4 / 2.5 合并为一个"商品表单"，模式 `mode=create|edit|copy`：`copy` 由 2.7"我要上架"带 `copyFrom=<平台商品 id>`，用 `GET sc/v1/products/{id}` 预填名称、描述、图片后走新建。

**原行为 → 重构后行为**：编辑保存时 `shopId` 原被写死为 `681c6b62c3242c083f6959c4`、`catalogs` 被门店名覆盖 → 重构后保留商品原 `shop.id` 与 `catalogs`；原提交不等返回就定时跳转 → 重构后成功才跳、失败 toast 留在页；原"销售单位"枚举借用状态码（STASH=斤…）→ 重构后按页面文案保存，存值口径见第七节；原首屏 `shop.getList` 与 contents 串行 → 重构后并行加载。

### 2.5 复制上架旧表单（并入 2.4） · `/subpages/product/product-edit/index`

**入口/参数**：只从 `product-detail` 的"我要上架"（`?id&type=copy`）进入；本页不读 `id`，`type=copy` 只用于显示分类（找不到则空）。

**线框**

```
┌ ‹            编辑商品                  ┐
│ [商品]  [设置]                         │
├ 商品基础信息 ──────────────────────────┤
│ 商品名称*  [ ]                          │
│ 商品分类*  （空）                        │
│ 商品类别*  暂无类别                      │
│ 关联门店*  第一个门店 ›                  │ Picker，默认选第 0 个
│ 商品描述   [ ]                          │
├ 商品素材信息：商品图片 [+] 商品横幅 [+]  ┤
├ 商品销售信息 ──────────────────────────┤
│ 商品价格* [ ]   商品库存 [ ]             │
│ 商品规格  ⊕ 添加规格                    │ 点了无界面
│ 销售单位  ›                             │
└                 [发布]                  ┘
设置 Tab：商品标签 › · 商品排序 ›（无动作）
```

**区域表**：字段同 2.4，另有"商品类别：暂无类别"静态行、"商品规格 ⊕ 添加规格"（`setItemVisible(true)`，无对应弹层）。

**交互表**

| 操作 | 结果 |
|---|---|
| 关联门店 Picker | 改 `shopId` |
| 发布 | 校验同 2.4（横幅提示为"请上传店铺封面"）；`price*=100`；`tags` 头部插入 `{code:type,name}`；`POST products` → toast → 1 秒后 `navigateBack({delta:2})` |

**状态**：进入即 `GET shops` 并默认第一个门店；无编辑回填。

**原行为 → 重构后行为**：原页不读 `id`，复制上架时什么都不带过来，且"商品类别：暂无类别"、"添加规格"、"商品排序"均无功能 → 重构后由 2.4 的 `mode=copy` 承接（预填源商品信息），这三项不再展示。原页提交前 `price*=100`、`tags` 头部插入 `{code:type,name}` → 重构后与 2.4 用同一价格口径（第七节）。

### 2.6 商品详情 · `/subpages/product/product-info/index`

**入口/参数**：`product-list-new` / `product-list` / 分组页卡片（`?id`）；菜单列表（`?shopId=<商品 id>`，此时页面基本为空，见第六节）。青色自绘头，右上"…"。底部 Tab：商品 · 设置。

**线框**

```
┌ ‹                                 … ┐ #13c2c2
│ [商品图标] {name}            [二维码] │
│ {description | 暂无简介}              │
├ 商品数据 ─────────────────────────────┤
│ {price/100} 元   所属门店：{shop.name} │
├ 商品标签 › ───────────────────────────┤
│ [标签][标签] | 暂无标签                │
├ 常用工具 ─────────────────────────────┤
│ [图] 更多                             │ 无动作
├ 最新动态            查看全部 ›         ┤
└ [商品] [设置]                         ┘
设置 Tab：
│ [图] 商品分组  设置商品分组更好细分管理   {catalogs[0].name} › │
│ [图] 商品标签  设置商品标签更好细分管理   [标签]…            › │
ActionSheet：上架/下架 · 编辑 · 删除(红) · 取消
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `name` `description`；二维码 `subpages/product/product-info/index?id=` | InfoPage(showQrcode) |
| 商品数据 | `price/100` 元、`shop.name` | 自建 |
| 商品标签 | `tags[].name` | 自建 |
| 最新动态 | `footprints?targetType=task_v2&targetId=id&pageSize=20` | Trends |
| 设置 › 商品分组 | `catalogs[0].name` | 自建行 |
| 设置 › 商品标签 | `tags[].name` | 自建行 |

**交互表**

| 操作 | 结果 |
|---|---|
| … → 上架 / 下架 | `PUT products/{id}/on|off` → toast → 1 秒后返回 |
| … → 编辑 | `product-edit-new?id` |
| … → 删除 | 确认框"确认删除此商品？" → `DELETE products/{id}` → 1 秒后返回 |
| 商品标签卡片 / 设置行 | `tag-select-list?title=选择商品标签` → 回传后 `PUT products/{id}` `{id,tags}` → 重新 `GET` |
| 商品分组 | `group-select-list?...&type=group` → 回传 `PUT products/{id}` `{...formData,catalogs:[{id,name}]}` → toast"修改分组成功" |
| 二维码 | 浮层生成并"保存到相册" |
| 查看全部动态 | `trends-list?targetType=task_v2&id=` |

**状态**：进入时 `getInfo(shopId)` 与 `getInfo(id)` 各一次（前者多余）、`get({id})` 一次；动态每次 onShow 刷新；无空态。

**原生实现要点**：二维码浮层在 `info-page` 组件内；"…"菜单用 `wx.showActionSheet({itemList:['上架/下架','编辑','删除']})`，删除再用 `wx.showModal` 红色确认。

**原行为 → 重构后行为**：原进入时多发一次 `getInfo(shopId)` 与重复的 `getInfo(id)`/`get(id)` → 重构后只按 `id` 取一次；原从菜单列表进入时把商品 id 放在 `shopId` 参数里导致空页 → 重构后统一 `?id=`；原上下架 / 删除后不等返回就 1 秒返回 → 重构后成功后返回并通知上一页刷新（eventChannel `changed`）。

### 2.7 商品详情（互联市场） · `/subpages/product/product-detail/index`

**入口/参数**：20 模块 `connect-market` 的 AppList（`?id&copy=true`）；分享卡片（`?id&sid&inviterUserId`）。系统导航栏，标题动态设为商品名。

**线框**

```
┌ {name} ───────────────────────────────┐
│ ┌──────── 横幅轮播 BANNER ──────────┐   │
│ └──────────────────────────────────┘   │
│ {name}                        [分享]   │
│ {description}                          │
├ [详情] ────────────────────────────────┤
│ 图文详情（DETAIL / INTRODUCTION）        │
└              [我要上架]  [联系客服]      ┘ 我要上架仅 copy 参数时
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 轮播 | `media` 中 `BANNER` 的 `url` | Swiper |
| 名称 / 简介 | `name` `description` | 自建 |
| 详情 | `getDescribeDataFormat(DETAIL || INTRODUCTION)` | Exhibition（`@/components/Describe`） |
| 底栏 | 价格位为空（价格已注释） | AtButton |

**交互表**

| 操作 | 结果 |
|---|---|
| 分享 | `onShareAppMessage`：`title=name`，`path=product-detail?id&sid&inviterUserId` |
| 我要上架 | `product-edit?id&type=copy` |
| 联系客服 | `wx.openCustomerServiceChat({extInfo:{url:"https://work.weixin.qq.com/kfid/kfcd7a7ce470acb0174"},corpId:"wwa0eca081a49d28e9"})` |

**状态**：`GET sc/v1/products/{id}`，onShow 每次刷新；无空态。

**原生实现要点**：`swiper` + 自建图文；分享用 `onShareAppMessage`；客服接口需真机测。

**原行为 → 重构后行为**："我要上架"原跳旧表单且不带任何数据 → 重构后跳 2.4 `mode=copy&copyFrom=id`；价格位原为空 → 重构后显示价格（口径同第七节商品价格）；客服 `corpId` 与客服链接原写死 → 重构后由后端配置下发（客服归属见第七节）。

### 2.8 菜单列表（并入 2.2，`view=menu`） · `/subpages/product/product-shop-list/index`

**入口/参数**：商品首页菜单 Tab（`redirectUrl`）；`shop-grid-detail`；`poi-detail` / `pob-detail`（`shopId` `shopType`）。下拉刷新。

**线框**

```
┌ 商品列表 ─────────────────────────────┐
│ 🔍 请输入名称                          │
│ [全部类型 ▾]        [不限标签 ▾]        │ 门店类型 / 门店标签
│ 现有商品{total}件                       │
├──────────────────────────────────────┤
│ {name}                      售价{price/100} │
│ 描述：{description}                    │
│ 商品来源：{shop.name}                 › │
└──────────────────────────────────────┘
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 筛选 | 门店类型 Picker（全部 / 餐饮 / 社区 / 水站 / 外卖 / 商城 / 知识 / 应用 / 招聘）→ 请求 `type`；门店标签 `SHOP_TAG` → `wxTagIds`；搜索 → `nameLike` | Filter · Picker |
| 计数 | `total` | 自建 |
| 行 | `name` `price/100` `description` `shop.name` | 自建 |

**交互表**

| 操作 | 结果 |
|---|---|
| 点行 | `product-info?shopId=<商品 id>`，并把导航栏标题设为商品名 |
| 筛选变化 | 重拉 `GET sc/v1/sellers/{sellerId}/products`（`pageNum` 从 0 起、`pageSize=0`） |
| 门店标签 | `tag-select-list?title=选择门店标签`（`SHOP_TAG`） |

**状态**：首次 onShow 拉列表；同时拉 `shops/count`（结果不展示）与一次 `products?sort=createdTime,desc`（结果不展示）；**带 `shopId` 参数时每次渲染调用 `DELETE products/undefined`**；空态 Empty。

**原行为 → 重构后行为**：本页并入 2.2（`view=menu`）。原带 `shopId` 时每次渲染调用 `products.delete(shopId)`（实际 `DELETE /products/undefined`）→ 重构后删除；原 `shops/count` 与额外的 `products?sort` 请求结果不展示 → 重构后不发；原分页 `page=0,pageSize=0` → 重构后 `pageNum=1`、`pageSize=20`；原门店标签 `wxTagIds` 在 products 接口上是否生效未知 → 重构后保留参数，口径见架构第八节。

### 2.9 分组管理（重构后通用页，合并 2.22 · 2.29） · `/subpages/product/template-group-list-product/index`

**入口/参数**：商品首页管理 Tab"商品分组管理"（`?type=PRODUCT_GROUP`）；自身进二级（`?pid&level=2&select=false&name&type`）。标题一级"商品分组"、二级为分组名。下拉刷新。

**线框**

```
一级（level=1）                      二级（level=2, pid）
┌ 商品分组 ──────────────────┐      ┌ {分组名} ─────────────────────┐
│ [图] 分组A               › │      │ 关联商品                        │
│ [图] 分组B               › │      │ [封面] 名称          类型        │
│                            │      │        描述：… 价格：¥{price}    │
│                            │      │        所属门店：…              │
│                            │      │ 2026-12-09 10:00:00            │
└      [添加分组]            ┘      └ [添加商品]        [更多管理]    ┘
弹窗：添加分组 / 编辑分组 [请输入分组名称] [取消][确定]
更多管理 ActionSheet：编辑当前分组 · 移除商品 · 删除该分组 · 取消
移除模式：卡片右侧多选框，底栏 [取消] [移除]
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组列表 | `GET catalogs?type=PRODUCT_GROUP&sort=desc` 的 `name` | 自建行 |
| 组内商品 | `GET sc/v1/products?catalogId=pid` 的 `media COVER` `name` 类型名 `description` `price` `shop.name` `createdTime` | DocHeader · 自建卡 |

**交互表**

| 操作 | 结果 |
|---|---|
| 添加分组 | 弹窗输入 → `POST catalogs {name,order:"",icon:"",type:"PRODUCT_GROUP"}` → toast"创建成功"；空名 toast"请输入分组名称" |
| 点分组 | 进二级 |
| 添加商品 | `product-select-list?type=PRODUCT_GROUP`，emit `openShopSelectList{selectedIds,catalog}`；收 `finishShopSelectList` → 对新增项 `PUT products/{id}` 设 `catalogs=[当前分组]`；收 `handleRemove` → 该项重置为默认分组 |
| 更多管理 › 编辑当前分组 | 弹窗预填 `name` → `PUT catalogs/{id}` → toast"编辑成功" |
| 更多管理 › 移除商品 | 有商品才进入移除模式 → 勾选 → 移除 → 逐个 `PUT products/{id}` 设默认分组 → toast"移除成功"；未选 toast"请选择需要移除的商品" |
| 更多管理 › 删除该分组 | 确认"请确认是否要删除该分组" → `DELETE catalogs/{id}` → 返回 |
| 点组内商品 | `product-info?id` |

**状态**：组内 10 条一页；一级无分页（触底再拉分组列表）；二级为空显示 Empty；`showLoading("请稍后")`。

**原生实现要点**：一、二级同页用 `level` 区分；新增 / 改名用自建输入弹层；更多管理用 `wx.showActionSheet`。

**重构合并**：2.9 / 2.22 / 2.29 合并为通用"分组管理"页，参数 `kind=product|coupon|activity`，按下表取接口与文案：

{cols: 14% 28% 30% auto}

| kind | 分组 `catalogs.type` | 组内对象接口 | 点对象跳 |
|---|---|---|---|
| product | `PRODUCT_GROUP` | `GET sc/v1/products?catalogId` · `PUT sc/v1/sellers/{sellerId}/products/{id}` | 2.6 商品详情 |
| coupon | `COUPONS_GROUP` | `GET sc/.../coupon-molds?catalogId` · `PUT coupon-molds/{id}` | 2.19 卡券详情 |
| activity | `ACTIVITYS_GROUP` | `GET sc/v2/.../activities?catalogId` · `PUT sc/v2/.../activities/{id}`（同写 `metadata.catalogs`） | 2.27 接龙详情 |

**原行为 → 重构后行为**：标题原为"上下游分组 / 任务分组"再动态改名 → 重构后直接按 kind 设"商品分组 / 卡券分组 / 接龙分组"；原触底时重拉分组列表而非组内对象 → 重构后触底加载组内下一页；添加 / 移除原用 `Promise.all(map(无 return))` 不等结果 → 重构后等全部完成再 toast 与刷新；删除分组原不处理组内对象 → 重构后删除前提示"组内 N 个对象将回到默认分组"并逐个重置。

### 2.10 挑选对象（重构后通用页，合并 2.23 · 2.30） · `/subpages/product/product-select-list/index`

**入口/参数**：商品分组二级"添加商品"；eventChannel `openShopSelectList{selectedIds}`。自绘头"选择商品"。

**线框**

```
┌ ‹          选择商品                    ┐
│ [🔍 搜索                    ] [搜索]   │ AtSearchBar
├──────────────────────────────────────┤
│ [封面] 名称              类型           │
│        描述：… 价格：¥… 所属门店：…     │
│ 2026-12-09 10:00:00         [加商品]   │ 已在组内显示 [已添加]
└──────────────────────────────────────┘
ActionSheet（点已添加）：标题"移除后，该商品将不会展示" · 移除商品
```

**区域表**：列表来自 `GET sc/v1/products?pageNum&pageSize=20&nameLike`，字段同分组页；按钮状态看 `selectedIds` 是否含该 id。

**交互表**

| 操作 | 结果 |
|---|---|
| 搜索 | 回第 1 页重拉 |
| 加商品 | 本地加入已选，emit `finishShopSelectList{selectedIdList,selectedShopList}`（不返回，上一页即刻 PUT） |
| 已添加 → 移除商品 | emit `handleRemove{selectRemoveItem}` |

**状态**：`showLoading("加载中")`；触底 +1 页；无空态。

**原生实现要点**：`onLoad` 取一次 `getOpenerEventChannel()`；按钮即时生效，无"确定"。

**重构合并**：2.10 / 2.23 / 2.30 合并为通用"挑选对象"页，`kind=product|coupon|activity` 决定列表接口（`sc/v1/products` · `coupon-molds` · `mc/v1/activities`）、按钮文案（加商品 / 加卡券 / 加接龙）与卡片字段。

**原行为 → 重构后行为**：事件名原三套不一（`handleRemove` / `onHandleRemove`）、卡券页回传 id 数组被上一页当对象 `PUT` → 重构后统一 emit `add{item}` / `remove{item}`，上一页按对象处理；原已选判断有的比 id、有的比对象 → 重构后统一比 id；ActionSheet 项"移除活动"在卡券页是错字 → 重构后按 kind 显示。

### 2.11 单选回传（重构后通用页，合并 2.31） · `/subpages/product/group-select-list/index`

**入口/参数**：创建 / 编辑商品与商品详情。`checkItemId` 当前选中；`checkItemType=PRODUCT_GROUP`；`type=group|shop`。

**线框**

```
┌ 选择列表 ─────────────────────────────┐
│ [图] 默认分组 / 门店A            ✓     │
│ [图] 分组B                              │
│ 不选择分组 / 不选择关联门店               │
└──────────────────────────────────────┘
```

**区域表**：`type=group` → `GET catalogs?type=PRODUCT_GROUP`（getAll）；`type=shop` → `GET sc/.../shops`；`name`，`id===checkItemId` 显示对勾。

**交互表**

| 操作 | 结果 |
|---|---|
| 点一项 | emit `chooseOver({item})` → 返回 |
| 不选择… | emit `chooseOver({item:""})` → 返回（调用方写入空值） |

**状态**：`showLoading`；列表为空显示 Empty（不显示"不选择"）。

**原生实现要点**：通用"单选回传"页，参数 `kind` + `source=group|shop` + `checkedId`，emit `choose{item}`（`item=null` 表示"不选择"）。

**原行为 → 重构后行为**：原"不选择"回传空字符串，调用方再写入 `shopId=""` / `catalogs=[""]` → 重构后回传 `null`，调用方写回默认分组或清空门店；原列表为空时不显示"不选择"项 → 重构后始终显示。

### 2.12 交易首页 · `/pages/subpackage/transaction/index`

**入口/参数**：管理页"交易"；无参。底部 Tab：交易 · 管理。

**线框**

```
┌ ‹                                   ┐ 橙色
│ [图标] 交易                           │
│ 交易是双方或多方之间进行的价值交换行为…  │
├ 企业今日订单额 › ─────────────────────┤
│ {shopTotal} 元   订单总数量 {count} 单  │
├ 交易数据 ─────────────────────────────┤
│ {shopTotal} 交易总数 | - 本月新增 | 0 活跃交易数 │
│ 日期范围 / 数据指标(新增交易|交易总数) / 折线图 │
│ ┌ 常用工具 ───────────────────────┐    │
│ │ 订单监控 订单申述 订单数据 更多工具 │    │ 均无动作
│ └────────────────────────────────┘    │
├ 最新动态            查看全部 ›         ┤
└ [交易] [管理]                         ┘
管理 Tab：订单分组管理（toast 功能开发中）· 订单标签管理 ›
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 企业今日订单额 | **显示的是** `GET sc/.../shops?status=PUBLISHED&pageSize=1` 的 `total`，单位"元"；订单总数量 = `tc/v1/orders` 列表的 `total` | 自建 |
| 交易数据 | 交易总数同上门店数；"-"、0 写死；图表全 0 | EchartsOptions · CustomEcharts |
| 常用工具 | 四个静态格 | 自建 |
| 最新动态 | `footprints?targetType=VINCI_TC_ORDER&pageSize=50` | Trends |

**交互表**

| 操作 | 结果 |
|---|---|
| 企业今日订单额 › | `new-list` |
| 日期范围选"自定义" | `timeLayoutVisible=true`，但本页没有渲染日历浮层，无反应 |
| 订单申述 | `console.log(1)`（原跳退款列表已注释） |
| 订单分组管理 | toast"功能开发中" |
| 订单标签管理 | `/pages/subpackage/tag/tag-group-list/index?type=TRANSACTION_TAG` |
| 查看全部动态 | `trends-list?targetType=VINCI_TC_ORDER` |

**状态**：首屏另发 `members?status=ON`、`common_seller_stat/statistics`、两次 `tc/v1/orders`（结果未展示）；无 loading、无空态。

**原生实现要点**：同商品首页；订单请求统一走 `request` 封装（bearer + token 选择），不再页内裸调 `wx.request`。

**原行为 → 重构后行为**："企业今日订单额""交易总数"原显示已发布门店数并标"元" → 重构后接订单统计接口，接口未定前隐藏金额只显示订单总数（第七节）；原首屏多发 `members`、`common_seller_stat`、两次 `tc/v1/orders` 且结果不展示 → 重构后不发；"常用工具"四格与"订单分组管理"原无动作 / toast 开发中 → 重构后保留并统一显示"开发中"；日期"自定义"原无日历浮层 → 重构后用 2.24 同款日历浮层。

### 2.13 订单列表 · `/pages/subpackage/transaction/new-list/index`

**入口/参数**：交易首页、门店详情（`shopId`）、网格详情、商务中心。系统导航栏"订单列表"，无下拉刷新配置。

**线框**

```
┌ 订单列表 ─────────────────────────────┐
│ 🔍 请输入名称                    [≡]   │ 排序：创建时间
│ [全部类型 ▾]        [不限标签 ▾]        │
├──────────────────────────────────────┤
│ [店图] {shopName}             {statusName}│
│        订单号：{id}                     │
│ [商品图] {productName}       ¥{unitPrice/100}│
│                                   x1  │ 每个 item 一行
│ [标签][标签]                           │ metadata.tagList
│ 2026/12/09 10:00        共计：￥{totalFee/100}│
└ [批量操作]                             ┘
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 搜索 / 排序 | 写 `filterConfig.name` / `sort`，**不进请求** | Filter |
| 状态 Picker | 全部类型 `''` · 待支付 `10` · 已取消 `11` · 超时取消 `12` · 已部分支付 `20` · 已支付 `21` · 支付异常 `99` → `status` | Picker |
| 标签 | `TRANSACTION_TAG` 选择结果仅显示 | 自建 |
| 卡片 | `shopName` `id` `statusName` `items[].productName` `items[].unitPrice/100`（数量固定显示 x1）`metadata.tagList`(JSON) `createdTime` `totalFee/100`；店图、商品图为固定图片 | Table 行模板 |

**交互表**

| 操作 | 结果 |
|---|---|
| 点卡片 | `transaction-detail?id` |
| 状态 Picker | 回第 1 页重拉 |
| 标签 | `tag-select-list?title=选择门店标签`（`TRANSACTION_TAG`） |
| 批量 → 编辑标签 / 回收 | 未勾选 toast"请勾选要批量操作的数据"；确认后 toast"功能开发中" |

**状态**：10 条一页，触底续拉；onShow 回第 1 页；空态 Empty（40vh）；无 loading。

**原生实现要点**：金额 `/100` 用 wxs 过滤器 `toYuan`（保留两位）。

**原行为 → 重构后行为**：搜索与排序原不进请求 → 重构后搜索传 `nameLike`（字段名以后端为准）、排序传 `sort`；只选 1 个标签时原读 `shopTagList` 报错 → 重构后读所选标签；数量原写死 x1 → 重构后显示 `quantity`；店图 / 商品图原为固定图 → 重构后用商品图字段（订单 items 是否带图见架构第八节，无则用默认图）；批量"编辑标签 / 回收"原确认后才 toast 开发中 → 重构后直接置灰并标"开发中"。

### 2.14 订单详情 · `/pages/subpackage/transaction/transaction-detail/index`

**入口/参数**：订单列表卡片（`?id`）。青色自绘头；底部 Tab：订单 · 管理。

**线框**

```
┌ ‹                                   ┐ #13c2c2
│ [已支付/取消图标] 订单号:{id}  [二维码]│
│ {statusName}                         │
├ 商品信息 ─────────────────────────────┤
│ 商品 | 数量 | 价格                     │ taro3-table
│ xxx  |  2   | 12.5                    │
│ 共N项，合计：X，优惠：Y，应付：Z         │
├ 用户信息 ─────────────────────────────┤
│ 用户名  备注名  手机号  用户ID           │ 两列表头/值
├ 订单信息 ─────────────────────────────┤
│ 订单号 汇付单号(-) 门店名称 生成时间      │
│ 订单状态 支付时间 来源                   │
├ 交易标签 › ───────────────────────────┤
├ 最新动态            查看全部 ›         ┤
└ [订单] [管理]                         ┘
管理 Tab：交易分组管理（开发中）· 交易标签管理 ›
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `id` `statusName`；图标：已支付 / 已部分支付用"已支付"图，否则"取消"图 | InfoPage |
| 商品信息 | `items[].productName` `quantity` `unitPrice/100`；合计 `totalFee/100`、优惠 `(totalFee-realFee)/100`、应付 `realFee/100` | taro3-table |
| 用户信息 | `buyerName`；备注名 = `JSON(metadata).customField` 再 JSON 的"姓名"；手机号 = 同上"电话"；`buyerId` | 自建 |
| 订单信息 | `id`；汇付单号固定"-"；门店名称取 `sellerName`；生成时间 `createdTime`；状态 `statusName`；支付时间取 `modifiedTime`；来源 `sourceName` | 自建 |
| 交易标签 | `tags` 中 `metadata.code==="SHOP_TAG"` 的 `name`；无标签显示"暂无标签" | 自建 |

**交互表**

| 操作 | 结果 |
|---|---|
| 交易标签卡片 / 管理 › 交易标签管理 | `/compon/tag/tag-select-list/index?type=TRANSACTION_TAG`（无回传处理，不落库） |
| 交易分组管理 | toast"功能开发中" |
| 查看全部动态 | `trends-list?targetType=task_v2&id=` |

**状态**：onShow 拉详情（`wx.request GET sc/v1/sellers/{sellerId}/orders?id&append=items,address` 取 `data[0]`）与动态；无 loading、无空态。

**原生实现要点**：表格用 `<view>` flex 自建，不引第三方表格；`metadata` 双层 JSON 用 try/catch。

**原行为 → 重构后行为**：详情原用列表接口 `sc/v1/sellers/{sellerId}/orders?id=` 取 `data[0]` → 重构后改用单条接口（`tc/v1/orders/{id}`，可用性见架构第八节）；"门店名称"原显示 `sellerName` → 重构后显示 `shopName`；"支付时间"原显示 `modifiedTime` → 重构后取支付记录 `payments[].paidTime`（字段见架构）；交易标签原只显示 `SHOP_TAG` 且点了不落库 → 重构后显示 `TRANSACTION_TAG` 并可编辑保存（接口见架构）。

### 2.15 卡券首页 · `/pages/subpackage/coupons/index`

**入口/参数**：管理页"卡券"；无参。底部 Tab：卡券 · 卡券包 · 管理。

**线框**

```
┌ ‹                                   ┐ 橙色
│ [图标] 卡券                           │
│ 一站式管理营销会员卡和优惠券…           │
├ [图标] 创建一个卡券                    ┤
├ 企业全部卡券数 › ─────────────────────┤
│ {total} 个   共有卡券客户 1000 人       │
├ 卡券数据 ─────────────────────────────┤
│ {total} 卡券总数 | 0 本月新增 | 0 活跃商品数 │
│ 日期范围 / 数据指标(新增卡券|卡券总数)     │
│ 折线图 [1,2,4,7,1,0,9]（写死）          │
├ 卡券类型 ─────────────────────────────┤
│ [icon] 现金券 ›   [icon] 折扣券 ›       │
├ 卡券基础 ─────────────────────────────┤
│ [图] 卡券标签   [图] 卡券分组            │
├ 最新动态            查看全部 ›         ┤
└ [卡券] [卡券包] [管理]                 ┘
卡券包 Tab：创建一个卡券包 · 企业全部卡券包数 ›({total} 个 / 500 万) · 卡券包类型（同卡券类型）· 卡券包基础[卡券包模板] · 最新动态
管理 Tab：卡券类型管理 · 卡券分组管理 · 卡券标签管理 · 卡券包模版管理
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 全部卡券数 / 卡券总数 / 卡券包数 | `GET sc/.../coupon-molds` 的 `total`（三处同值） | 自建 |
| 卡券客户数 | 写死 1000 人 / 500 万 | — |
| 卡券类型 | 现金券（`CASH`）、折扣券（`DISCOUNT`）；兑换 / 满减 / 商品 / 三方券已注释 | 自建格 |
| 最新动态 | 先拉 `targetType=sellerCouponMold&pageSize=1`，再拉 `targetType=sellerMember&pageSize=20`，后者覆盖前者 | Trends |

**交互表**

| 操作 | 结果 |
|---|---|
| 创建一个卡券 | 原生 `/native/page/workspace/couponActivity/createCoupon/createCoupon` |
| 企业全部卡券数 › | 原生 `couponList` |
| 现金券 / 折扣券 | 原生 `couponList?type=现金券|折扣券`，并设标题为类型名 |
| 卡券标签 | `tag-group-list?type=COUPON_TAG&infoPage=…tag-info` |
| 卡券分组 | `coupons/template-group-list?type=COUPONS_GROUP&url=…` |
| 卡券包 Tab：创建一个卡券包 | `/pages/subpackage/template/template-manage-list/index?type=SHOP_TEMPLATE&title=创建卡券包&url=/pages/subpackage/coupons/coupons-template-edit/index` |
| 卡券包 Tab：企业全部卡券包数 › | `coupons-list` |
| 卡券包 Tab：卡券包模板 | `/pages/subpackage/template/template-manage-list/index`（无参） |
| 管理：卡券类型管理 | `setBackInfo("OtherTypeList",{catalogList:couponTypeList,…})` → `/compon/list/template-list/index?type=COUPONS_TYPE_MANAGE` |
| 管理：卡券分组管理 | `coupons/template-group-list?type=COUPONS_GROUP` |
| 管理：卡券标签管理 | `tag-group-list?type=COUPON_TAG` |
| 管理：卡券包模版管理 | `template-manage-list?type=COUPON_TEMPLATE&url=…coupons-template-edit` |
| 日期范围"自定义" | 打开状态但日历浮层已注释，无反应 |

**状态**：`total` 只在首次加载；动态每次 onShow；无空态。

**原生实现要点**：同商品首页。

**原行为 → 重构后行为**：三处"卡券总数 / 卡券包数"原同一个 `total`，"共有卡券客户 1000 人 / 500 万""活跃商品数"为占位 → 重构后卡券包数待接口、客户数接口未定前隐藏（第七节）；动态原先后拉 `sellerCouponMold` 与 `sellerMember` 后者覆盖前者 → 重构后只拉 `sellerCouponMold`；"现金券 / 折扣券"格原传中文 `type=现金券` → 重构后传 `type=CASH|DISCOUNT`；"创建一个卡券包"原进模板中心再进静态壳 → 重构后直接显示"开发中"。

### 2.16 券模板列表（重构后合并 2.18） · `/native/page/workspace/couponActivity/couponList/couponList`

**入口/参数**：卡券首页（无参 / `type=现金券|折扣券`）、门店 / 铺位详情（`shopId`）、客户详情（`thirdUnionId`，未用）；`pageType=choose` 进入选择模式（本模块未使用，其它模块用来选券）。下拉刷新，触底距离 50。

**线框**

```
┌ 优惠券 ───────────────────────────────┐
│ 🔍 请输入卡券名称                       │
│ [卡券类型 ▾]          [不限标签 ▾]       │
├──────────────────────────────────────┤
│ ┌ 10元 ┊ 满100元可用 / {name}          ┐ │ 原生 coupon 组件
│ │      ┊ 2026-12-01至2026-12-31        │ │
│ │      ┊ 库存 N  已用 M  点餐·外卖·买单 │ │
│ └──────────────────────────────────┘ │
└          [新建优惠券]                   ┘ 选择模式为 [确定]
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 搜索 | `inputValue` → 请求 `name` | input |
| 类型 picker | 所有类型 `''` · 代金券 `CASH` · 折扣券 `DISCOUNT` · 兑换券 `EXCHANGE` · 商品券 `PRODUCT` · 三方券 `THIRD` | picker |
| 标签 picker | 写死"标签1/2/3"，只改显示 | picker |
| 券卡片 | 面额：CASH `reduceFee/100`，其它 `discount/10`；门槛：`leastFee!=0` → "满{leastFee/100}元可用"，否则"无门槛"；`name`；有效期：`FIX_DAYS` 且 `fixedBeginTerm` → "领取后N天生效，M天有效期"，`FIX_DAYS` → "领取后M天有效"，否则 "开始日至结束日"；`quantity` `usedQuantity` `typeName`；场景 `metadata.scene` → 点餐 / 外卖 / 买单 | `component/coupon/coupon`（`showquantity` `showUse` `itemHeight=306`） |

**交互表**

| 操作 | 结果 |
|---|---|
| 点券 | `/pages/subpackage/coupons/coupons-detail/index?id=`（选择模式下不跳） |
| 类型 / 搜索 | 重拉（**不重置页码**） |
| 新建优惠券 | `createCoupon`（有 `shopId` 时带上） |
| 选择模式：勾选 → 确定 | `eventChannel.emit("selectCoupon",{data:[...折扣券 discount*10]})` → 返回 |

**状态**：`GET sc/v1/sellers/{sellerId}/coupon-molds?pageNum&pageSize=20&type&name&shopId`；下拉回第 1 页；触底时 `total <= pageNum*pageSize` 停止；无 loading、无空态。

**原生实现要点**：原为老式原生页，重构后迁入卡券分包（建议路由 `/pages/subpackage/coupons/coupon-list/index`），券卡片做成组件 `coupon-card`，旧 `component/coupon/coupon` 不再依赖。

**重构合并**：2.16 / 2.18 合并为一个"券模板列表"，参数 `type` `shopId` `mode=view|choose`（choose 供其它模块选券，回传 `select{list}`）。

**原行为 → 重构后行为**：原 `type=现金券` 与选项"代金券"不匹配致类型丢失 → 重构后用枚举值 `CASH` 并统一叫"现金券"；筛选原不重置页码 → 重构后回第 1 页；触底原把整页数组 `push` 进 `netCoupons` 致点击下标错位 → 重构后 `concat` 并按 id 跳详情；标签筛选原写死"标签1/2/3" → 重构后接 `COUPON_TAG` 标签选择；`thirdUnionId` 参数原被忽略 → 重构后不接收（客户维度的券见 30 模块）。

### 2.17 券模板表单（重构后合并 2.20） · `/native/page/workspace/couponActivity/createCoupon/createCoupon`

**入口/参数**：卡券首页"创建一个卡券"、原生列表"新建优惠券"（可带 `shopId`）、卡券详情"卡券数据"（`?id`，修改）。标题动态"新建优惠券" / "修改优惠券"。

**线框**

```
┌ 新建优惠券 ───────────────────────────┐
│ 基础信息（修改时："仅可以修改发放总量哦"）│
│ [请输入优惠券名称              ] 必填   │
│ 优惠券描述 [多行                ]       │
│ 优惠券类型  用0-100表示折扣百分比，30表示打3折 │
│ (●)现金券 ( )折扣券                    │
│ 使用门槛 (●)满额可用 ( )无门槛          │
│ 满[100] 优惠[10] 元  ➕                 │ 折扣券为"优惠至 … %"
│ 满[100] 优惠[10] 元                     │ 附加档（最多 4）
│ 最高优惠金额 [   ] 必填                 │ 仅折扣券
│ 库存量/每张 [   ] 必填                  │
│ 有效期类型 (●)固定时间范围 ( )指定天数   │
│ 有效时间 [选择开始] - [选择结束]          │ 或：领取后N天生效[0] 有效天数[7]
│ 使用条件  可用门店   选择门店 ›          │ 无 shopId 时显示
│   门店A (分店)                    ⊗    │
│ 适用业务 ☑买单 ☑点餐 ☑外卖              │
│ 使用规则 (●)不与其他优惠同享 ( )可其他优惠同享 │
│ [取消]                    [发布]       │
└──────────────────────────────────────┘
```

**区域表**

| 区域 | 放什么（表单 name → 提交字段） | 组件 |
|---|---|---|
| 名称 / 描述 | `name` → `name`；`description` → `description` | input · textarea |
| 类型 | `type` CASH / DISCOUNT | radio-group |
| 门槛 | `threshold` FULL / NONE；`threshold_value`（元）→ `leastFee=round(*100)` | radio-group · input digit |
| 面额 | `couponType_value`：CASH 元 → `reduceFee=round(*100)`；DISCOUNT 0–100 → `discount` | input digit |
| 附加档 | `noneArr[]`（无门槛）/ `thresholdArr[{threshold,coupon}]`（满额），各最多 4 | input + ➕ |
| 最高优惠金额 | `maxReduceFee` → `metadata.maxReduceFee`（元原样） | input number |
| 库存 | `total` → `quantity` | input number |
| 有效期 | `FIX_TIME_RANGE`：`startTime`/`endTime` 日期 → 毫秒；`FIX_DAYS`：`fixedBeginTerm` `periodOfValidity_value` → `fixedTerm` | radio · picker date（起始不早于 `defaultPackDate`） |
| 门店 | `shopList[]` → `shops` | 自建列表 |
| 适用业务 | `businessBox[]` → `metadata.scene` JSON | checkbox-group |
| 使用规则 | `useRule` NONE / SHARE → `shareable` | radio-group |

**交互表**

| 操作 | 结果 |
|---|---|
| 选择门店 | 原生 `/native/page/workspace/assistantShopList/index` → 勾选提交后回填上一页 `shopList` |
| ⊗ | 删除该门店 |
| ➕ | 加一档；第 5 档时 toast"最多创建5张" |
| 发布 | 校验（见架构 4.4，toast 文案：发放总量需大于0 / 请输入优惠券名称 / 优惠金额需大于0 / 满减金额需大于0 / 优惠金额要小于满减额度 / 满减额度与优惠金额均需大于0 / 有效天数需大于0 / 请选择门店 / 请输入最高优惠金额!）→ 每档 `POST coupon-molds`，全部 `code==0` 后返回；修改时 `PUT coupon-molds/{id}` 后返回 |
| 取消 | 返回 |

**状态**：修改模式除库存外全部禁用；无 loading；提交失败无提示（不返回）。

**原生实现要点**：迁入卡券分包（建议 `/pages/subpackage/coupons/coupon-edit/index`）；门店选择改走 60 模块的门店多选页 + eventChannel，替换原 `assistantShopList` 的 `prePage.setData`；`getLimit=1` `dailyLimit=-1` 照旧。

**重构合并**：2.17 / 2.20 合并为一个"券模板表单"；2.20 的"卡券封面""可转增""可与其他优惠券同享""上架"是否要做属产品口径（第七节），未定前不展示。

**原行为 → 重构后行为**：修改回填原 `Math.round(reduceFee/100)` 丢角分 → 重构后 `(reduceFee/100).toFixed(2)`；多档发布原逐个 POST、任一失败无提示且已成功的不回滚 → 重构后串行提交并汇总"成功 N / 失败 M"；折扣券 `maxReduceFee` 原存元原样 → 重构后同样存分（`*100`），存量数据读取兼容口径见架构第八节；表单原以 `form` name 取值、多套数组状态 → 重构后统一 `data.form`。

### 2.18 卡券包 Tab 列表（并入 2.16） · `/pages/subpackage/coupons/coupons-list/index`

**入口/参数**：卡券首页卡券包 Tab"企业全部卡券包数"。下拉刷新。

**线框**

```
┌ 卡劵列表 ─────────────────────────────┐
│ 🔍 请输入名称                    [≡]   │
├──────────────────────────────────────┤
│ {name}                              › │
│ 类型：{typeName}       2026/12/09 10:00│
└──────────────────────────────────────┘
```

**区域表**：`GET sc/.../coupon-molds?{filterConfig}&pageNum&pageSize=10&sellerId`（搜索写 `name`、排序写 `sort`，默认 `createdTime,desc`）；行显示 `name`、`typeName`、`createdTime`（源码还判断了 `reduceFree`，字段名拼错，永不显示）。

**交互表**

| 操作 | 结果 |
|---|---|
| 点行 | `coupons-detail?id`（emit `acceptItemData`，未被接收） |
| 搜索 / 排序 | 回第 1 页重拉 |

**状态**：10 条一页；空态 Empty；请求失败只打日志。

**原行为 → 重构后行为**：本页并入 2.16；原卡片判断 `reduceFree`（拼错）永不显示面额 → 重构后显示面额与门槛；原 emit `acceptItemData` 无人接收 → 重构后不发。"卡券包"作为独立概念未实现，卡券包 Tab 的去留见第七节。

### 2.19 卡券详情 · `/pages/subpackage/coupons/coupons-detail/index`

**入口/参数**：原生 couponList、coupons-list（`?id`）。青色自绘头；底部 Tab：卡劵 · 设置。

**线框**

```
┌ ‹                                   ┐ #13c2c2
│ [图标] {name}                [二维码] │
│ {typeName} 2026-12-09 10:00          │
├ 卡券数据 › ───────────────────────────┤
│ {quantity} 卡券总数 | {quantity-usedQuantity} 已核销 | {usedQuantity} 未核销 │
├ 卡劵标签 › ───────────────────────────┤
│ [标签]… | 暂无活动标签                  │
├ 最新动态            查看全部 ›         ┤
└ [卡劵] [设置]                         ┘
设置 Tab：[图] 卡券标签  设置卡券标签更好细分管理 ›
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `name` `typeName` `createdTime` | InfoPage |
| 卡券数据 | `quantity`、`quantity-usedQuantity`（标"已核销"）、`usedQuantity`（标"未核销"） | 自建 |
| 卡劵标签 | `JSON(metadata.tagList)[].name` | 自建 |
| 最新动态 | `footprints?targetType=task_v2&targetId=id` | Trends |

**交互表**

| 操作 | 结果 |
|---|---|
| 卡券数据 › | 原生 `createCoupon?id`（修改库存） |
| 卡劵标签 / 设置 › 卡券标签 | `tag-select-list?title=选择卡券标签`（`COUPON_TAG`）→ 回传写 `metadata.tagList=JSON`（每项 `metadata.code` 写成 `ACTIVITY_TAG`）→ `PUT coupon-molds/{id}` → 重新 `GET` |
| 查看全部动态 | `trends-list?targetType=task_v2&id=` |

**状态**：首次 `GET coupon-molds/{id}`；无 loading；无核销操作。

**原生实现要点**：同商品详情；`metadata.tagList` 是 JSON 字符串，读写都 `parse/stringify`。

**原行为 → 重构后行为**：标签写入时每项 `metadata.code` 原写成 `ACTIVITY_TAG` → 重构后 `COUPON_TAG`；"已核销 = quantity − usedQuantity / 未核销 = usedQuantity"原文案与公式对不上 → 重构后改为"总量 `quantity` · 已领用 `usedQuantity` · 剩余 `quantity−usedQuantity`"，是否另显示核销数见第七节；"卡券数据 ›"原跳表单改库存 → 重构后改为右上"…"菜单的"修改库存"，卡片本身不可点。

### 2.20 创建卡券半成品（并入 2.17） · `/pages/subpackage/coupons/coupons-edit/index`

**入口/参数**：**只有**商品首页"菜单"Tab 的"创建一个菜单"进入（无参）。自绘头"创建卡券"。

**线框**

```
┌ ‹            创建卡券                  ┐
│ [卡券]  [设置]                         │
├ 卡券基本信息 ──────────────────────────┤
│ 卡券封面 [+]                            │
│ 卡券名称* [ ]                           │
│ 卡券描述 [多行]                          │
│ 有效期*  固定时间范围 ›                  │ 或 指定天数
│ 开始日期 [请选择开始时间 ▾]  结束时间 [▾]  │ 或 领取N天后生效[0] 有效天数*[7]
│ 卡券库存* [ ]                           │
├ 卡券优惠信息 ──────────────────────────┤
│ 卡券类型* 现金券 ›   使用门槛* 无门槛 ›   │
│ 优惠 [10] 元                             │ 输入框未绑定
└ [保存]                                 ┘ SubmitButton
设置 Tab：卡券标签 › · 可用门店 › · 适用业务 › · 每人每日最多核销 › · 可转增 ◯ · 可与其他优惠券同享 ◯ · 上架 ◯
```

**区域表**：`cover` `name` `content` `TIME`（startTime 固定时间 / endTime 指定天数）`startTime` `endTime` `TimeStart` `TimeEnt` `quantity` `CardType`（CASH / DISCOUNT）`types`（"true" 无门槛 / "false" 满额可用）；满额 / 优惠输入框**无 value / onInput**；设置 Tab 的开关无绑定。

**交互表**

| 操作 | 结果 |
|---|---|
| 卡券标签 | `tag-select-list?title=选择门店标签`（`SHOP_TAG`），写 `shopTagList` |
| 可用门店 | `/subpages/shop/shop-select-list/index`，回调为空 |
| 适用业务 | `/subpages/shop/defined-tag-list/index?select=true`，写 `definedTagList` |
| 每人每日最多核销 | 群聊选择页 `groupchat-list?select=true&type=GROUP_CHAT_INNER`，写 `wxGroupChats` |
| 保存 | 校验"请输入卡券名称""请输入卡券库存"；新建时先 `GET sc/v1/coupons?code=undefined` 再 `PUT sc/v1/coupons/{undefined}/activate/sellers/{sellerId}`，随后访问 `formData.location.address` 报错中断，**不会创建任何东西** |

**状态**：无加载；无成功路径。

**原行为 → 重构后行为**：原新建提交会以空参数调用 `GET sc/v1/coupons?code=` 与 `PUT /coupons/undefined/activate/...` 后报错中断，不创建任何东西 → 重构后本页不存在，其字段需求并入 2.17；入口"商品首页 › 菜单 › 创建一个菜单"的去向见第七节。

### 2.21 卡券包模板编辑（静态） · `/pages/subpackage/coupons/coupons-template-edit/index`

**入口/参数**：模板中心 `template-manage-list` 点模板或添加（`?id&type`，本页不读）。系统导航栏"模板管理"，青色。

**线框**

```
┌ 模板管理 ─────────────────────────────┐
│ [模板]  [规则]                         │
│ [填写模板名称                    ]      │
│ 模板图标   其他 ›                       │
│ 模板分组   其他 ›                       │ Picker range=[]
│ [+ 上传图片]                            │
│ ⊕ 添加控件                              │
└ [预览]                    [发布]       ┘ 均无动作
规则 Tab："标签页二的内容"
```

**区域表 / 交互表**：所有控件无数据、无提交；"添加控件""预览""发布"无响应。

**状态**：静态页。

**原行为 → 重构后行为**：原为无数据、无提交的静态壳 → 重构后不做空表单，入口统一显示"开发中"（与 2.15"创建一个卡券包"一致）。

### 2.22 卡券分组（并入 2.9，`kind=coupon`） · `/pages/subpackage/coupons/template-group-list/index`

**入口/参数**：卡券首页"卡券分组"、管理 Tab"卡券分组管理"（`?type=COUPONS_GROUP`）。结构与 2.9 相同，差异如下。

**线框**：同 2.9；二级小标题"关联卡券"，卡片为 [固定图] `name` `typeName` / `deadLine`（字段不存在，空）/ 描述：`description` / 使用门店：`shops[].name` 逗号串 / `createdTime`；底栏"添加卡券""更多管理"。

**区域表**：分组 `GET catalogs?type=COUPONS_GROUP`；组内 `GET coupon-molds?catalogId=pid`；标题一级"卡券分组"、二级分组名。

**交互表**

| 操作 | 结果 |
|---|---|
| 添加分组 / 编辑 / 删除 | 同 2.9（`type=COUPONS_GROUP`） |
| 添加卡券 | `coupons-select-list?mode=multi&type=COUPONS_GROUP`；收 `finishShopSelectList` 后用 `selectedIdList`（id 数组）调用添加（源码把 id 当对象 `PUT`，属缺陷，重构后按对象处理） |
| 移除 | `PUT coupon-molds/{id}` 设 `catalogs=[默认分组]` |
| 点组内卡券 | `/subpages/task/task-detail/index?id=<券 id>`（错链） |

**状态**：同 2.9。

**原行为 → 重构后行为**：并入 2.9（`kind=coupon`）。原点组内卡券跳 `/subpages/task/task-detail`（错链）→ 重构后跳 2.19；原添加回传 id 数组被当对象 `PUT` → 重构后按对象处理；卡片"有效期"原读不存在的 `deadLine` → 重构后按 2.16 规则计算显示。

### 2.23 选择卡券（并入 2.10，`kind=coupon`） · `/pages/subpackage/coupons/coupons-select-list/index`

**入口/参数**：卡券分组二级"添加卡券"；`mode=multi&type=COUPONS_GROUP`；eventChannel `openShopSelectList{selectedIds}`。自绘头。

**线框**：同 2.10；卡片 [固定图] `name` `typeName`、描述、使用门店、`createdTime`，按钮"加卡券" / "已添加"；ActionSheet 标题"移除后，该卡券将不会展示"、项"移除活动"。

**区域表**：`GET coupon-molds?pageNum&pageSize=20&nameLike&sellerId`；已选判断用 `selected.id===item.id`（上一页传入的是对象数组）。

**交互表**：加卡券 → emit `finishShopSelectList`；移除 → emit `onHandleRemove`（上一页监听名为 `handleRemove`，不会生效）。

**状态 / 原生实现要点**：并入 2.10（`kind=coupon`），差异见 2.10 的"原行为 → 重构后行为"。

### 2.24 接龙首页 · `/subpages/activitys/index`

**入口/参数**：管理页"接龙"；无参。底部 Tab：接龙 · 管理。头部**没有**"创建一个接龙"按钮（未配 `functionPath`）。

**线框**

```
┌ ‹                                   ┐ 橙色
│ [图标] 接龙                           │
│ 一站式管理接龙活动                      │
├ 企业全部接龙活动数 › ─────────────────┤
│ {total} 个  涉及活动参与人员 100 万      │ 数字区可点
├ 接龙数据 ─────────────────────────────┤
│ {total} 接龙总数 | {shopTotal} 本月新增 | 0 接龙活动数 │
│ 日期范围 / 数据指标(新增营销|营销总数) / 折线图 │
├ 接龙活动类型 ─────────────────────────┤
│ 答题奖励 › 抽奖接龙 › 领券接龙 › 阅读接龙 › │ 15 格（答题奖励重复）
│ 填表 秒杀 交友 购券 转盘 集五福 邀请有礼   │
│ 群打卡 团购 吃货节 答题奖励               │
├ 接龙活动工具：[活动标签] [接龙分组]        ┤
├ 最新动态            查看全部 ›         ┤
└ [接龙] [管理]                         ┘
管理 Tab：接龙类型管理 · 接龙分组管理 · 接龙标签管理
自定义日期：底部浮层 AtCalendar 多选 + [确定]
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 全部接龙数 / 接龙总数 | `GET sc/v2/sellers/{sellerId}/activities?type=<14 类逗号串>` 的 `total` | 自建 |
| 本月新增 | **实为** `GET sc/.../shops?status=PUBLISHED&pageSize=1` 的 `total` | 自建 |
| 类型格 | 本页常量 15 项（见架构 5.2 枚举；"答题奖励"首尾各一次） | 自建格 |
| 最新动态 | `footprints?targetType=VINCI_SC_ACTIVITY&pageSize=20` | Trends |

**交互表**

| 操作 | 结果 |
|---|---|
| 企业全部接龙活动数 › | `activitys-list-two` |
| 数字区 | `activitys-list` |
| 类型格 | `activitys-list?type=<TYPE>` |
| 活动标签 | `tag-group-list?type=ACTIVITY_TAG&infoPage=…tag-info` |
| 接龙分组 | `activitys/template-group-list?type=ACTIVITYS_GROUP` |
| 日期范围"自定义" | 打开日历浮层；确定时未选 toast"请选择时间范围"，不足 1 天 toast"请至少选择1天"；只改标签文字，图表不变 |
| 管理：接龙类型管理 | `setBackInfo("OtherTypeList",{catalogList:activitysDefault,…})` → `/compon/list/template-list/index?type=ACTIVITYS_TYPE_MANAGE` |
| 管理：接龙分组管理 / 标签管理 | 同"接龙分组" / `tag-group-list?type=ACTIVITY_TAG` |

**状态**：onShow 刷新门店数与动态；接龙总数只首次。

**原生实现要点**：日历浮层用 01 的日期范围组件；其它同商品首页。

**原行为 → 重构后行为**："本月新增"原显示门店数、"涉及活动参与人员 100 万"为占位 → 重构后待接口（第七节），未定前隐藏；类型格原 15 项且"答题奖励"重复 → 重构后 14 项去重；"数字区"与"标题"原分别跳两套列表 → 重构后都进 2.25；选定自定义日期原只改文字不刷新图表 → 重构后按日期重拉统计（随统计接口一起定）。

### 2.25 接龙列表（重构后合并 2.26） · `/subpages/activitys/activitys-list-two/index`

**入口/参数**：接龙首页"企业全部接龙活动数"、门店详情（`shopId`）；`type`（预置类型串）`from`（未用）。下拉刷新。

**线框**

```
┌ 活动列表 ─────────────────────────────┐
│ 筛选类型 (分组)                        │
│ [默认分组][分组A][分组B]               │
├ 🔍 请输入名称                    [≡]   ┤
│ [全部类型 ▾]        [不限标签 ▾]        │
├──────────────────────────────────────┤
│ [封面] {name}  {类型名}  已发布/未发布   │
│        [标签]…                         │
│        浏览人数(100) 参与人数({actors.length}) │
│        接龙时间：2026/12/09             │
│ 接龙创建人：{owner}     2026-12-09 10:00 │
└ [批量操作]                             ┘ 勾选：编辑标签 · 回收 · 取消编辑
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组格 | `GET catalogs?type=ACTIVITYS_GROUP&status=PUBLISHED`；无分组时只有"默认分组" → `catalogId` | CustomGridChecked |
| 搜索 / 类型 / 标签 | `nameLike`；类型 15 项（全部 = 14 类逗号串）；`ACTIVITY_TAG` → `tagCode` | Filter · Picker |
| 卡片 | `media COVER`（缺省图）`name` 类型名 `status` `metadata.tagList` `actors.length` `createdTime` `owner.nickName`；"浏览人数(100)"写死 | Table · ContactPlugin |

**交互表**

| 操作 | 结果 |
|---|---|
| 点卡片 | `activitys-detail?index&id` |
| 批量 → 编辑标签 | 确认"确定要编辑N条接龙标签吗?" → 选标签 → 每项写 `metadata.tagList` → `PUT mc/v1/activities/{id}` → toast"编辑标签成功" |
| 批量 → 回收 | 确认"确定要回收N条接龙活动吗?" → 逐个 `DELETE mc/v1/activities/{id}` → 0.5 秒后刷新 |

**状态**：`GET mc/v1/activities`，20 条一页；有搜索词时首页结果被包成二维数组（源码缺陷，列表会渲染异常）；空态 Empty；无 loading。

**原生实现要点**：同 2.2；分组为空时保留"默认分组"一格。

**重构合并**：2.25 / 2.26 合并为一个"接龙列表"，参数 `type` `shopId` `catalogId`；数据源统一一套（`mc/v1/activities` 与 `sc/v2/sellers/{sellerId}/activities` 二选一，见架构第八节）；卡片采用 2.25 样式，并吸收 2.26 的"参与人前 5 位"摘要。

**原行为 → 重构后行为**：有搜索词时原把结果包成二维数组致渲染异常 → 重构后与无搜索同一分支；分页原以 `total <= pageNum*pageSize` 判断但请求中无防重入 → 重构后加 `loading` 锁；"浏览人数(100)"原写死 → 重构后取 `metadata.view_num`；批量回收原不等返回 0.5 秒后刷新 → 重构后全部完成再刷新。

### 2.26 接龙列表类型版（并入 2.25） · `/subpages/activitys/activitys-list/index`

**入口/参数**：接龙首页数字区与类型格（`type`）、网格详情、铺位详情（`shopId`）。下拉刷新。

**线框**

```
┌ 活动列表 ─────────────────────────────┐
│ 🔍 请输入名称                    [≡]   │
│ [抽奖接龙 ▾]        [不限标签 ▾]        │
├──────────────────────────────────────┤
│ [封面] {name} {类型名} 已发布/未发布      │
│        [标签]… 浏览人数(100) 参与人数(N)  │
│        接龙时间：2026/12/09              │
│ 接龙创建人：{owner}      2026-12-09 10:00 │
│ 1 张三 参与活动                     +1   │ actors 前 5 个
│ 2 李四 参与活动                     +1   │
└ [⊕ 新增接龙]  [批量操作]                ┘ 均无动作
```

**区域表**：`GET sc/v2/sellers/{sellerId}/activities?{filterConfig}&pageNum&pageSize=20&nameLike&type&shopId`；类型 Picker 初始按 `type` 参数定位；标签选中值只显示、不进请求（`filterConfig` 整体展开进参数，含 `shopTagList` 对象数组）；卡片字段同 2.25 + `actors[0..4].nickName`。

**交互表**

| 操作 | 结果 |
|---|---|
| 点卡片 | `activitys-detail?index&id` |
| 类型 / 搜索 / 标签 | 回第 1 页重拉 |
| 新增接龙 / 批量 | Table 底栏，未绑定动作；批量勾选模式下 Table 无数据（未传 `data`） |

**状态**：下拉刷新 0.5 秒后停止；非首页 onShow 续拉一页；空态 Empty。

**原行为 → 重构后行为**：并入 2.25。原底栏"新增接龙""批量操作"无动作（Table 未传 data）→ 重构后用 2.25 的批量能力，"新增接龙"不展示（接龙在 C 端创建）；原把 `filterConfig` 整体（含标签对象数组）展开进请求 → 重构后只传 `tagCode`。

### 2.27 接龙详情 · `/subpages/activitys/activitys-detail/index`

**入口/参数**：两个接龙列表、分组页、客户朋友圈（`?index&id`）。青色自绘头；底部 Tab：接龙 · 设置。

**线框**

```
┌ ‹                                   ┐ #13c2c2
│ [图标] {name}                [二维码] │
│ {catalogs[0].name|暂无营销类型} {类型名} 2026-12-09 │
├ 接龙数据 › ───────────────────────────┤
│ {metadata.view_num} 浏览人数 | {actors.length} 参与人数 │
├ 活动标签 › ───────────────────────────┤
│ [标签]… | 暂无活动标签                  │
├ 最新动态            查看全部 ›         ┤
└ [接龙] [设置]                         ┘
设置 Tab：
│ [图] 接龙分组  设置接龙分组更好细分管理   {metadata.catalogs[0].name} › │
│ [图] 接龙标签  设置接龙标签更好细分管理   [tags]…                   › │
```

**区域表**

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `name`、`catalogs[0].name`、`ACTIVITY_TYPE[type]`、`createdTime`；二维码 `subpages/activitys/activitys-detail/index?id=` | InfoPage |
| 接龙数据 | `metadata.view_num` `actors.length` | 自建 |
| 活动标签 | `JSON(metadata.tagList)[].name` | 自建 |
| 设置 › 接龙分组 | `metadata.catalogs`（读取后 JSON 解析）`[0].name` | 自建行 |
| 设置 › 接龙标签 | `tags[].name`（与卡片区来源不同） | 自建行 |

**交互表**

| 操作 | 结果 |
|---|---|
| 接龙数据 › | `activitys-info`（**不带 id**） |
| 活动标签 / 设置 › 接龙标签 | `tag-select-list?title=选择活动标签`（`ACTIVITY_TAG`）→ `metadata.tagList=JSON` → `PUT mc/v1/activities/{id}` → `GET mc/v1/activities/{id}` 刷新 |
| 设置 › 接龙分组 | `activitys/group-select-list?choose=true&checkItemId&checkItemType=ACTIVITYS_GROUP` → 回传 `PUT` 写 `catalogs` 与 `metadata.catalogs` → `GET .../info` → toast"修改分组成功" |
| 查看全部动态 | `trends-list?targetType=task_v2&id=` |

**状态**：首次 `GET mc/v1/activities/{id}/info`；动态每次 onShow；无 loading。

**原生实现要点**：`metadata.catalogs` / `metadata.tagList` 为 JSON 字符串，读入时统一解析、写出时统一序列化。

**原行为 → 重构后行为**：改标签后原用 `GET {id}` 刷新而改分组后用 `GET {id}/info`，前者不解析 `metadata.catalogs` → 重构后统一 `GET {id}/info` 并解析；设置 Tab 的标签原读 `tags` 而卡片读 `metadata.tagList` → 重构后都读 `metadata.tagList`；"接龙数据 ›"原跳 2.28 不带 id → 重构后带 `id`。

### 2.28 接龙数据 · `/subpages/activitys/activitys-info/index`

**入口/参数**：接龙详情"接龙数据"，无参（源码期待 `id`=门店 id、`fixSellerId`）。

**线框**

```
┌ 接龙详情 ─────────────────────────────┐
│ [门店图] {shop.name}                   │ 全空
│ 联系电话：-   店铺地址：-                │
│ [客户数据] [渠道数据] [群数据]            │
│ 拉新总数 0  留存客户 0  昨日拉新 0 …      │
└──────────────────────────────────────┘
```

**区域表**：客户数据 10 项（拉新总数 · 留存客户 · 昨日拉新 · 昨日流失 · 群数 · 群总人数 · 群昨日新增 · 群总流失 · 昨日好友入群数 · 昨日门店好友入群数）；渠道数据（扫码 / 新增 1·7·30 日）；群数据（入群 / 流失 1·7·30 日，全 0）；`SERVICE_STATION` 时多"社区数据"。数据源 `POST sc/v1/sellers/{sid}/{rpt}/statistics`，无 `id` 时不请求。

**交互表**：切 Tab；群数据项点击跳 `${groupchatUrl}?id…`（`groupchatUrl` 为 undefined）。

**状态**：恒为空壳。

**原行为 → 重构后行为**：原页拷贝自门店数据页，期待门店 id，详情又不传 id，恒为空壳 → 重构后改为接龙维度数据页：顶部 `name` + 浏览人数 `metadata.view_num` + 参与人数 `actors.length`，下方参与人列表 `actors[].nickName`（分页本地切片）；门店客户 / 渠道 / 群三 Tab 不保留。是否需要更多接龙统计见第七节。

### 2.29 接龙分组（并入 2.9，`kind=activity`） · `/subpages/activitys/template-group-list/index`

**入口/参数**：接龙首页"接龙分组"、管理 Tab（`?type=ACTIVITYS_GROUP`）。结构同 2.9。

**线框**：同 2.9；二级小标题"关联接龙"，卡片 [封面] `name` 类型名 等（同接龙列表字段），底栏"添加接龙""更多管理"。

**区域表**：分组 `GET catalogs?type=ACTIVITYS_GROUP`；组内 `GET sc/v2/sellers/{sellerId}/activities?catalogId=pid`；标题一级"接龙分组"。

**交互表**：添加接龙 → `activitys-select-list?mode=multi&type=ACTIVITYS_GROUP`，收 `finishShopSelectList.selectedShopList` → `PUT sc/v2/.../activities/{id}` 写 `catalogs` + `metadata.catalogs`；移除写默认分组；点组内接龙 → `activitys-detail?id`；分组增删改同 2.9。

**状态 / 原生实现要点**：并入 2.9（`kind=activity`）。

### 2.30 选择接龙（并入 2.10，`kind=activity`） · `/subpages/activitys/activitys-select-list/index`

**入口/参数**：接龙分组二级"添加接龙"。系统导航栏"任务列表"（`navigationStyle` 未自定义）。

**线框**：同 2.10；卡片接龙字段，按钮"已添加" / 加入；ActionSheet 标题"移除后，该活动将不会展示"、项"移除活动"。

**区域表**：`GET mc/v1/activities?pageNum&pageSize=20&nameLike`。

**交互表**：加入 → emit `finishShopSelectList`；移除 → emit 移除事件。

**状态 / 原生实现要点**：并入 2.10（`kind=activity`）；原页用系统导航栏、其余两套用自绘头 → 重构后统一系统导航栏。

### 2.31 选择接龙分组（并入 2.11，`kind=activity`） · `/subpages/activitys/group-select-list/index`

**入口/参数**：接龙详情设置 Tab；`checkItemId` `checkItemType=ACTIVITYS_GROUP`。系统导航栏"分组列表"。

**线框 / 区域表**：同 2.11 的 `type=group` 形态，数据 `GET catalogs?type=ACTIVITYS_GROUP`（getList，单页）。

**交互表**：点分组 → emit `chooseOver({item})` → 返回。

**状态 / 原生实现要点**：并入 2.11（`kind=activity` `source=group`）。

## 三 · 关键状态与流程

{cols: 22% auto}

| 状态 / 流程 | 说明 |
|---|---|
| 商品上下架 | `OFF` ⇄ `ON`，按钮文案取反；列表与详情都能切，切后列表立即重拉（不等接口） |
| 订单状态 | 只读：10 待支付 → 21 已支付 / 20 已部分支付 / 11 已取消 / 12 超时取消 / 99 支付异常；本模块无流转按钮，无退款入口 |
| 券模板编辑锁 | 新建可改全部字段；从详情进入修改时 `canNotChangeData=true`，只能改库存 |
| 券多档创建 | 一次发布 = 1 + 附加档数 次 POST；全部成功才返回，任一失败停留在页 |
| 接龙状态 | `PUBLISHED` 显示"已发布"（详情"进行中"），其它"未发布"；本模块不改状态 |
| 批量模式 | Table 底栏"批量操作"→ 勾选模式（全选 / 已选 N 条 / 取消选择）→ 操作按钮；"取消编辑"退出 |
| 分组归属 | 商品 / 卡券 / 接龙对象上的 `catalogs[0]`；"移除"= 写回 `{id:"default",name:"默认分组"}`；删除分组不迁移组内对象 |
| 标签写法 | 商品写 `tags[]`（带 `eid`）；卡券、接龙写 `metadata.tagList` JSON 字符串 |

## 四 · 公共与领域

{cols: 22% 18% auto}

| 元素 | 归属 | 说明 |
|---|---|---|
| InfoPage 首页 / 详情壳 | 公共（01） | 四首页 + 四详情共用 |
| Table 批量列表 | 公共（01） | 商品新列表、订单列表、接龙两列表 |
| Filter / EchartsOptions / CustomGridChecked / Trends | 公共（01） | 筛选与动态 |
| tag-select-list / select-type-list / template-list / trends-list | 公共（01 compon） | 选标签、选类型、类型管理、动态全量 |
| 分组两级页 + 选择页 + 单选回传页 | 本模块内公共 | 商品 / 卡券 / 接龙三套同构，建议一套实现 |
| 商品类型、门店类型、订单状态、券类型、接龙类型 | 领域 | 见架构 5.2 |
| 金额换算（分↔元、折扣 0–100） | 领域 | 订单 / 券为分；商品口径见第七节 |
| 原生 coupon 组件与券表单 | 领域 | 已是原生实现 |

## 五 · 原型与代码的对应

{cols: 26% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 商品首页 | `src/subpages/product/index.tsx` | 可用；统计写死 |
| 商品新列表 / 创建 | `product-list-new/index.tsx` · `product-edit-new/index.tsx` | 可用；编辑有写死 shopId |
| 商品旧列表 / 旧创建 | `product-list/index.tsx` · `product-edit/index.tsx` | 可用；筛选部分摆设 |
| 商品详情 / 市场详情 | `product-info/index.tsx` · `product-detail/index.tsx` | 可用 |
| 菜单 | `product-shop-list/index.tsx` | 可用；带 shopId 误删请求 |
| 商品分组三页 | `template-group-list-product` · `product-select-list` · `group-select-list` | 可用 |
| 交易首页 / 列表 / 详情 | `pages/subpackage/transaction/index.tsx` · `new-list` · `transaction-detail` | 可用；订单额是门店数 |
| 卡券首页 | `pages/subpackage/coupons/index.tsx` | 可用；统计写死 |
| 原生券列表 / 表单 | `src/native/page/workspace/couponActivity/couponList` · `createCoupon` | 可用 |
| 卡券列表 / 详情 | `coupons-list` · `coupons-detail` | 可用；核销文案疑反 |
| 创建卡券 | `coupons-edit` | 半成品，不落库 |
| 卡券包模板 | `coupons-template-edit` | 静态壳 |
| 卡券分组两页 | `coupons/template-group-list` · `coupons-select-list` | 添加链路有缺陷 |
| 接龙首页 / 两列表 / 详情 | `subpages/activitys/index.tsx` · `activitys-list-two` · `activitys-list` · `activitys-detail` | 可用；不能新建 |
| 接龙数据 | `activitys-info` | 空壳 |
| 接龙分组三页 | `activitys/template-group-list` · `activitys-select-list` · `group-select-list` | 可用 |

## 六 · 与实际运行的差距

本节基于源码；尚未与企业微信真机截图逐页核对。按重构原则，源码缺陷不再问"照搬还是修"，统一写成"原行为 → 重构后行为"（各页细节见第二节对应小节，此处汇总）。

{cols: 20% 40% auto}

| 页面 | 原行为 | 重构后行为 |
|---|---|---|
| 四个首页 | 统计数与图表写死（119、2300、1000 人、500 万、100 万、浏览 100）；三个首页"自定义"日期无反应 | 标为"原为占位"：接口定前隐藏对应卡片 / 数字；自定义日期统一用日历浮层 |
| 商品首页 | 菜单 Tab"门店菜单"跳商品标签管理；"菜单模版 / 模板绑定"空链接 | 门店菜单 → 商品列表 `view=menu`；两个空链接显示"开发中" |
| 商品列表（2.2 / 2.3 / 2.8） | 三套列表；旧样式筛选不进请求；菜单列表带 `shopId` 时 `DELETE /products/undefined`；分页 `page=0,size=0` | 合并为一页（`view=all|menu`）；误删请求去掉；分页 1 起 20 条 |
| 商品表单（2.4 / 2.5） | 编辑写死 `shopId`、覆盖 `catalogs`；不等返回就跳转；旧表单复制上架不带数据、价格 ×100 | 合并为一页（`mode=create|edit|copy`）；保留原值；成功才跳；复制预填源商品 |
| 商品详情 | 多余的 `getInfo(shopId)`；以 `shopId` 传商品 id 时空页 | 只按 `id` 取一次；入口统一 `?id=` |
| 交易首页 | 订单额 / 交易总数显示门店数（单位元）；多发 4 个不展示的请求 | 接订单统计（口径待定，见第七节）；删去无用请求 |
| 订单列表 | 搜索 / 排序不生效；单标签时报错；数量写死 x1 | 搜索排序进请求；修正标签读取；显示 `quantity` |
| 订单详情 | 用列表接口取 `data[0]`；门店名 = `sellerName`；支付时间 = `modifiedTime`；标签不落库 | 用单条接口；门店名 = `shopName`；支付时间取支付记录；标签可编辑保存 |
| 券模板列表（2.16 / 2.18） | 中文 `type` 匹配失败；筛选不重置页码；触底 `push` 数组致下标错位；标签写死 | 合并为一页（`mode=view|choose`）；枚举值筛选；修正分页与跳转；接 `COUPON_TAG` |
| 券模板表单（2.17 / 2.20） | 修改回填丢角分；多档失败无提示；`coupons-edit` 新建报错不落库 | 合并为一页；两位小数回填；汇总成败；半成品字段待产品定（第七节） |
| 卡券详情 | 标签写成 `ACTIVITY_TAG`；"已核销 / 未核销"与公式不符 | 写 `COUPON_TAG`；改为总量 / 已领用 / 剩余 |
| 卡券包模板 | 静态空壳 | 入口显示"开发中" |
| 分组（2.9 / 2.22 / 2.29） | 三套同构页；卡券组内点券跳任务详情；回传 id 当对象 PUT；触底拉错列表 | 合并为 `kind` 通用页；跳卡券详情；统一对象回传；触底加载组内下一页 |
| 挑选 / 单选（2.10 / 2.11 / 2.23 / 2.30 / 2.31） | 事件名不一致；"不选择"回传空串 | 合并为两个通用页；统一 `add/remove/choose` 事件；"不选择"回传 `null` |
| 接龙列表（2.25 / 2.26） | 两套列表两套服务；搜索结果二维数组；"浏览人数(100)"写死 | 合并为一页一套服务；修正搜索分支；取 `metadata.view_num` |
| 接龙详情 | 两处标签来源不一；刷新接口不一；进数据页不带 id | 统一 `metadata.tagList` 与 `/info`；带 id |
| 接龙数据 | 拷贝门店数据页，恒为空壳 | 改为接龙维度：浏览 / 参与人数 + 参与人列表 |

## 七 · 待确认与规划

只列产品 / 业务口径问题；技术缺陷已在第六节给出重构后行为。

- [[待确认: 四个首页的占位统计（商品总数 / 本月新增 / 活跃数、交易订单额、卡券客户数、卡券包数、接龙参与人数及各折线图）各接哪个统计接口？接口定之前是否同意隐藏？]]
- [[待确认: 商品价格对外口径：以"元"还是"分"存储（现存数据两种都有），决定列表、详情、菜单统一的显示与录入方式。]]
- [[待确认: 商品"销售单位"可选值是否就是 斤 / 个 / 颗 / 头 / 包 五项，存值用中文还是新枚举？]]
- [[待确认: 商品首页"菜单"Tab 的定位——"创建一个菜单"原跳到卡券表单；菜单（模板、绑定、门店菜单）是否在本期做？不做则整个 Tab 是否隐藏。]]
- [[待确认: 卡券"核销"口径：`usedQuantity` 是已领取还是已使用？详情是否需要单独显示核销数（本模块无核销操作）。]]
- [[待确认: "卡券包"是否本期要做？现状只有模板入口与静态壳；不做则卡券包 Tab 是否隐藏。]]
- [[待确认: `coupons-edit` 里出现但原生表单没有的需求——卡券封面、可转增、可与其他优惠券同享（原生表单有"使用规则"）、上架开关、每人每日最多核销——哪些要并入券表单？]]
- [[待确认: 接龙详情"接龙数据"页除浏览 / 参与人数与参与人列表外，是否还要其它接龙统计？]]
- [[待确认: 商品详情（互联市场）"联系客服"的客服归属——写死的飞冰企业客服是否对所有企业都适用？]]
- [[规划: 需要企业微信真机截图核对四个首页配色、头部高度与底部 Tab 图标。]]
