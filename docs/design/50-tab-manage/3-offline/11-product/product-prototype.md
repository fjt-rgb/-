---
title: 商品 原型
subtitle: 7 个商品页 + 3 个通用分组页 + 3 个门店商品页 · 12 组高保真原型，照新版原生源码画当前界面（首页、列表与菜单视图、表单、详情、市场商品、分组、选择、门店商品）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/product/index.js, miniprogram/subpages/product/product-list-new/index.js, miniprogram/subpages/product/product-list/index.js, miniprogram/subpages/product/product-shop-list/index.js, miniprogram/subpages/product/product-edit-new/index.js, miniprogram/subpages/product/product-info/index.js, miniprogram/subpages/product/product-detail/index.js, miniprogram/pages/subpackage/group/group-list/index.js, miniprogram/pages/subpackage/group/pick-list/index.js, miniprogram/pages/subpackage/group/single-select/index.js, miniprogram/pages/subpackage/group/kinds.js, miniprogram/pages/store-product/list/index.js, miniprogram/pages/store-product/form/index.js, miniprogram/pages/store-product/catalog/index.js, miniprogram/services/product.js, miniprogram/components/info-shell/index.js, docs/design/_mockups/11-product/index.html, src/subpages/product/index.tsx, src/subpages/product/product-list-new/index.tsx, src/subpages/product/product-shop-list/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/subpages/product/product-info/index.tsx, src/subpages/product/template-group-list-product/index.tsx, src/native/page/workspace/product/product.js, src/native/page/workspace/productAdd/productAdd.js]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「线下零售网络 › 商品」（仅管理员）；门店详情「商品管理」带 `shopId` 进商品列表；首页「菜单」Tab 的「门店菜单 / 创建一个菜单」→ 选门店 → 门店商品 `pages/store-product/list`。
> **② 主屏** —— 商品首页是 `info-shell`：橙色头 + 头卡 +「创建一个商品」+ 企业全部商品 + 商品数据卡（总数取接口，本月新增 / 活跃数为「—」，图表位「暂无数据」）+ 商品类型 + 商品管理 + 最新动态；页内底栏 商品 · 菜单 · 管理。
> **③ 关键页** —— 商品列表 `product-list-new`（企业商品库 / 菜单视图两种 `view`，旧 `product-list`、`product-shop-list` 重定向到这里）、创建 / 编辑 / 复制商品、商品详情（`info-shell` 青色）、市场商品详情、通用分组三页、门店商品与表单。
> **④ 画的是什么** —— 每一屏都照新版原生源码画当前实现；与旧 Taro 版的差别（写死统计、错链、价格元分混用、批量文案「设备」、原生页标题「WeChat」等）列在「十 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，小程序码为示意图形，不是运行截图。原型文件：`docs/design/_mockups/11-product/index.html`。结构见 [商品 架构](product-architecture.md)。

## 一 · 入口与位置

**所有商品页都在页内校验管理员，非管理员显示「暂无权限，请联系管理员」（市场商品详情除外）。**

{cols: 32% 40% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 商品 | 商品首页 `subpages/product/index` | 管理员 |
| 门店详情「商品管理」 | 商品列表 `product-list-new?shopId=` | 按门店过滤 |
| 商品首页 · 企业全部商品 / 商品类型「查看全部」 | `product-list-new` | — |
| 商品首页 · 企业全部菜单 | `product-list-new?view=menu` | — |
| 旧路由 `product-list` / `product-shop-list` | 重定向 `product-list-new?view=all&grid=type` / `?view=menu`，其余参数原样带过去 | 外部老链接兼容 |
| 市场商品 | `product-detail?id=`（带 `copy` 时显示「我要上架」） | 平台商品 id；新版源码内未见调用方 |
| 首页菜单 Tab · 门店菜单 / 创建一个菜单 | 选门店 `subpages/shop/picker?kind=shop&mode=single` → `pages/store-product/list?shopId=&shopType=&shopName=` | 取代原生工作台「店铺资源 › 商品」 |

## 二 · 主屏：商品首页

![fig:ui-product-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 默认 `theme="sub"` 橙色，只有左侧返回 | — |
| **头卡** | 商品白色图标、「商品」、「建立一站式标准化从物料、BOM、产品、商品的全体系管理能力。」；「创建一个商品」条 | 静态 |
| **企业全部商品** | 总数「N 个」，点标题进列表 | `listPlatform(pageSize=1).total`，失败显示「—」 |
| **商品数据** | 三格：商品总数（同上 N）/ 本月新增「—」/ 活跃商品数「—」；`chart-options` 日期范围 近7天 · 近30天 · 自定义，数据指标 新增商品 / 商品总数（可切换）；图表位「暂无数据」 | 统计接口未定（B1） |
| **商品类型** | 系统 3 类（堂食商品 / 外卖商品 / 商场商品）+ 企业自定义类型（图标取 `body.logo`）；底部「查看全部」 | `contents(GOODS_TYPE_MANAGE, PUBLISHED)` |
| **商品管理** | 一格「商品标签」 | — |
| **最新动态** | 「查看全部 ›」+ `trends-feed`（加载 / 失败重试 / 空） | `footprints(VINCI_SC_PRODUCT)` |
| **菜单 Tab** | 头卡「菜单」「菜单是商品铺货的分发载体，我们通过菜单快速将商品在渠道门店上下架。」+「创建一个菜单」；企业全部菜单 N 个 +「共发布门店 — 个」；菜单数据卡（三格标签沿用「商品总数 / 本月新增 / 活跃商品数」，指标 新增菜单 / 菜单总数，图表「暂无数据」）；菜单管理：菜单模版 · 模板绑定 · 门店菜单；最新动态 | N 取 `products(pageSize=1).total` |
| **管理 Tab** | 不显示头卡；商品类型管理 · 商品分组管理 · 商品标签管理，各带一行说明 | 静态 |
| **页内底栏** | `info-shell` 图片 Tab：商品 · 菜单 · 管理 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 创建一个商品 | 公共类型页 `compon/type-list?mode=pick&type=GOODS_TYPE_MANAGE`「选择商品类型」（预置「基本商品」3 类）→ `product-edit-new?from=index&type=` |
| 企业全部商品 › / 商品类型「查看全部」 | `product-list-new` |
| 商品类型行 | `product-list-new?type=&name=`，导航标题为类型名，类型下拉预选 |
| 商品标签 / 商品标签管理 | `pages/subpackage/tag/tag-list?type=PRODUCT_TAG` |
| 商品类型管理 | `compon/type-list?mode=manage&type=GOODS_TYPE_MANAGE` |
| 商品分组管理 | `pages/subpackage/group/group-list?kind=product` |
| 企业全部菜单 › | `product-list-new?view=menu` |
| 创建一个菜单 / 门店菜单 | 选门店（单选）→ 门店商品 `store-product/list` |
| 菜单模版 / 模板绑定 | toast「功能开发中，敬请期待」 |
| 动态「查看全部」/ 点动态 | `compon/trends-list?targetType=VINCI_SC_PRODUCT`；动态带商品 id 时进 `product-info?id=` |

## 三 · 商品列表 · `product-list-new`

**系统导航「商品列表（N）」（N = 接口总数，随筛选刷新，不另设计数行；从类型行进入时为「类型名（N）」）；分组宫格 + 搜索 + 类型 / 标签筛选；卡片带上下架与编辑；底栏 新增商品 · 批量操作。**

![fig:ui-product-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **筛选类型** | `filter-grid` 商品分组宫格（默认分组在首），单选，再点取消 | `catalogs(PRODUCT_GROUP)` → `catalogId` |
| **搜索 / 下拉** | `search-bar variant="filter"`（老版 Filter：灰底条 + 白色 8rpx 圆角输入框）「请输入名称」；类型 Picker（全部类型 / 系统 3 类 / 自定义类型）；「不限标签」（多选后「首个标签 等N个标签」） | `nameLike`、`type`、`tagCode`、`shopId` |
| **卡片** | 「商品ID:xxx」+ 状态（按 `status` 映射 上架 / 下架 / 售罄）；封面；名称 + 类型角标（找不到时「未知类型」）+ ¥价格（分→元）；描述（去富文本标签）；标签；「所属门店：x」+ 创建时间；「···」· 下架 / 上架 · 编辑 | `listPlatform`，50 条一页 |
| **底栏** | `bottom-bar` 工具栏：⊕ 新增商品 · 批量操作 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | `product-info?id=`，返回时刷新 |
| 下架 / 上架 | `PUT products/{id}/off｜on` 成功后只改该卡片状态，toast「操作成功」 |
| 编辑 | `product-edit-new?mode=edit&id=` |
| 「···」→ 删除 | 动作面板只有红色「删除」→「确认删除此商品？」「删除后将会永久失效」，确认删除 `#ff7875` → toast「操作成功」→ 重拉 |
| 新增商品 | 公共类型页 → `product-edit-new?from=list&type=`（列表带 `shopId` 时一并传入，表单预填门店） |
| 下拉 / 触底 | 下拉回第 1 页；触底每次翻一页（`paged-list` 加载锁）；底部「上拉加载更多 / 没有更多了」 |

### 列表状态与批量

![fig:ui-product-11]

{cols: 32% auto}

| 状态 / 操作 | 表现 |
|---|---|
| 类型 Picker | 原生滚轮，首项「全部类型」 |
| 无结果 | 有筛选时「没有符合条件的商品」+「清除筛选」（清空分组、类型、标签、搜索后重拉）；无筛选时「还没有商品」+「创建商品」（同「新增商品」；菜单视图无此按钮）；加载失败「加载失败」+「重新加载」 |
| 批量模式 | 卡片左侧勾选圈；已选择条「全选 / 取消全选 · 已选择 n 条数据 · 取消选择」；底栏 编辑标签 · 回收 · 取消编辑 |
| 批量 · 未勾选 | toast「请勾选要批量操作的数据」 |
| 批量 · 编辑标签 | 「编辑标签提示」「确定要编辑n条商品标签吗?」→ 打开一次「选择商品标签」→ 按商品追加并去重 → 全成功「编辑标签成功」，有失败弹「成功x条，失败y条」 |
| 批量 · 回收 | 「回收提示」「确定要回收n条商品吗?」→ 并发删除，等全部结束 → 「回收成功」或「成功x条，失败y条」→ 退出批量并重拉 |

## 四 · 企业全部菜单与旧商品列表

![fig:ui-product-03]

{cols: 30% auto}

| 页 | 当前表现 |
|---|---|
| 菜单视图 `product-list-new?view=menu`（标题「商品列表（N）」） | 一张白卡内：灰底搜索「请输入名称」+ 门店类型 Picker（全部类型 / 餐饮店铺 / 社区 / 水站 / 外卖店铺 / 商城店铺 / 知识店铺 / 应用店铺 / 招聘店铺）+「不限标签」（选门店标签 `SHOP_TAG`）；「现有商品N件」；行：名称 +「售价{分→元，整数不补 .00}」、「描述：」、「商品来源：门店名」+ 箭头；点行进 `product-info?id=`；`products` 接口 20 条一页；无批量底栏 |
| 类型宫格视图 `product-list-new?view=all&grid=type`（旧路由 `product-list` 重定向进入） | 筛选格换成「商品类型」：自定义类型 + 天猫店铺 / 京东店铺 / 抖音店铺，点选即按 `type` 过滤并与类型下拉同步；其余同企业商品库 |

## 五 · 创建 / 编辑商品 · `product-edit-new`

**`nav-header` 青色头「创建商品 / 编辑商品」；`tabs` 商品 · 设置；底部 `bottom-bar` 取消 / 保存。`?mode=create|edit|copy`。**

![fig:ui-product-04]

{cols: 18% 46% auto}

| 区域 | 字段 | 当前表现 |
|---|---|---|
| **商品基础信息** | 商品名称*「请填写」· 商品分类 · 关联门店* · 商品分组 · 商品描述（无标签大文本框 `.ef-ta.lg` 300rpx，占位「商品描述：介绍商品的卖点、规格等信息」，不显示字数，上限 500） | 商品分类显示所选类型名（无则「—」）；商品分组默认「默认分组」 |
| **商品素材信息** | 商品图片* · 商品横幅*（`image-upload` 各 1 张） | 图片统一为 URL 数组 |
| **商品销售信息** | 商品价格*「请填写（元）」· 商品库存 · 销售单位 | 价格按元录入、按分提交；单位 Picker 斤 / 个 / 颗 / 头 / 包 / 杯，存中文 |
| **设置 Tab** | 商品标签：已选标签或「未设置」 | `compon/tag-picker?categoryCode=PRODUCT_TAG` |
| **编辑态** | 标题「编辑商品」；关联门店置灰不可点 | 回显原门店、原分组、原图片 |
| **加载态** | 骨架屏；商品不存在「商品不存在或已被删除」；失败可重试 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 关联门店 | 统一选择页 `subpages/shop/picker?kind=shop&mode=single`「选择门店」，按门店 id 回显已选 |
| 商品分组 | `group/single-select?kind=product&source=group&none=1`：首项默认分组，末尾「不选择分组」（回传 `null`，表单回到默认分组） |
| 保存校验 | 依次 toast：请输入商品名称 / 请选择关联门店 / 请上传商品图片 / 请上传商品横幅 / 请输入正确的商品价格 / 请输入正确的商品库存 |
| 提交 | `POST` / `PUT` 成功后 toast「操作成功」，0.6 秒后：编辑 → 回传 `saved` 返回；新建自首页 → 退过类型页后打开商品列表；其它 → 返回。失败留页 |
| 复制（`mode=copy`） | 读平台商品预填名称、描述、图片、价格、单位，门店与分组置空，按新建提交 |

## 六 · 商品详情 · `product-info`

![fig:ui-product-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell theme="brand"` 青色；头卡右上「···」 | — |
| **头卡** | 商品图标、名称、简介（空时「暂无简介」）、白色二维码图标 | `products/{id}?append=goods_list` |
| **商品数据** | 价格（分→元，整数不补 .00）+「元」；「所属门店：x」 | — |
| **商品标签** | 标签或「暂无标签」；点卡片进选标签，选完 `PUT` → 「修改标签成功」 | `tags[]` |
| **常用工具** | 「更多」一格，打开与「···」相同的动作面板 | — |
| **最新动态** | 「查看全部 ›」+ `trends-feed` | `footprints(VINCI_SC_PRODUCT, targetId=id)` |
| **设置 Tab** | 不显示头卡；商品分组「设置商品分组更好细分管理」+ 分组名；商品标签「设置商品标签更好细分管理」+ 首个标签（多个时「等n个」）或「未设置」 | — |
| **页内底栏** | 商品 · 设置 | — |
| **异常** | 无 `id`「参数缺失，商品不存在」；404「商品不存在或已被删除」；失败可重试 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 「···」/ 更多 | 动作面板：下架（已下架为上架）· 编辑 · 删除 |
| 上架 / 下架 | 成功后 toast「操作成功」并原页刷新 |
| 编辑 | `product-edit-new?mode=edit&id=`，返回后刷新 |
| 删除 | 「确认删除此商品？」「删除后将会永久失效」→ toast「操作成功」→ 0.8 秒后返回 |
| 改分组 | `group/single-select?kind=product&source=group&checkId=` → `PUT` → 「修改分组成功」 |
| 二维码 | `info-shell` 浮层「商品码」：小程序码（`product-info?id=`）、保存到相册 |
| 动态「查看全部」 | `compon/trends-list?targetType=VINCI_SC_PRODUCT&id=` |

## 七 · 市场商品详情 · `product-detail`

![fig:ui-product-06]

{cols: 30% auto}

| 项 | 当前表现 |
|---|---|
| 导航 | 系统导航，标题设为商品名 |
| 内容 | 横幅轮播（无横幅用封面）、名称、简介、分享按钮（`open-type="share"`）；卡片内单个「详情」Tab + 图文 / 视频；无图文「暂无详情」 |
| 底栏 | 「¥价格」（分→元）；带 `copy` 参数时「我要上架」+「联系客服」，否则只有「联系客服」 |
| 联系客服 | `wx.openCustomerServiceChat`，客服链接 / 企业 id 优先读商品 `metadata.kfUrl / kfCorpId`，缺省回落平台客服链接与 `CORPID` |
| 我要上架 | `product-edit-new?mode=copy&id=`，用平台商品预填后按新建提交 |
| 异常 | 「商品不存在或已下架」；失败可重试 |

## 八 · 商品分组与选择

**三页为商品 / 卡券 / 接龙共用，`kind=product` 时名词为「商品」、分组类型 `PRODUCT_GROUP`。**

![fig:ui-product-07]

{cols: 32% auto}

| 页 / 操作 | 当前表现 |
|---|---|
| 一级 `group-list?kind=product`（标题「商品分组」） | 分组行：图标 + 名称 + 箭头；底部通栏「添加分组」 |
| 二级 `group-list?kind=product&pid=&name=`（标题为分组名） | 「关联商品」：封面、名称 + 类型角标、描述、「价格： ¥{分→元}」、「所属门店：x」、创建时间；10 条一页，触底翻页；底部 添加商品 · 更多管理 |
| 添加 / 编辑分组 | `input-modal`「添加分组 / 编辑分组」，「请输入分组名称」，空名提示同文案；成功「创建成功 / 编辑成功」 |
| 更多管理 | 动作面板 编辑当前分组 · 移除商品 · 删除该分组；组内无商品时点「移除商品」toast「组内暂无商品」 |
| 点商品 | `product-info?id=` |

![fig:ui-product-08]

{cols: 32% auto}

| 页 / 操作 | 当前表现 |
|---|---|
| 选择商品 `group/pick-list?kind=product&catalogId=` | 系统导航「选择商品」；`search-bar`「搜索」；行同二级，20 条一页；「加商品」即把该商品改到当前分组 → toast「添加成功」，只向上一页回传该商品；已在组内为「已添加」 |
| 点「已添加」 | 动作面板提示「移除后，该商品将不会展示」，红色「移除商品」→ 移回默认分组 → toast「移除成功」 |
| 移除勾选模式 | 组内商品左侧勾选；底部 取消 / 移除(n)；未勾选「请选择需要移除的商品」；确认「移除n个商品？」「移除后商品将回到默认分组」→ 汇总成败 |
| 选择分组 `group/single-select` | 系统导航「选择列表」；首项「默认分组」，当前项打勾；末尾「不选择分组」（带 `none=1` 时） |

![fig:ui-product-12]

{cols: 32% auto}

| 状态 | 表现 |
|---|---|
| 删除该分组 | 「提示」：组内有商品时「组内N个商品将移回默认分组」，否则「请确认是否要删除该分组」；确认删除 `#ff4d4f` → 先把组内商品移回默认分组，全部成功才删分组 →「操作成功」→ 返回；有失败则提示并不删 |
| 二级无商品 | 「暂无数据」 |
| 一级无分组 | `empty`「暂无分组」+「添加分组」按钮 |

## 九 · 门店商品

![fig:ui-product-09]

{cols: 30% auto}

| 页 | 当前表现 |
|---|---|
| 门店商品 `store-product/list?shopId=&shopType=` | 按门店类型过滤可用商品类型（餐饮：堂食 / 外卖 / 商城商品…），多于一类时顶部 `tabs` 分段；标题为当前类型名；无可用类型「~暂无门店商品~」 |
| 列表 | 左分类（按分类 `order` 倒序，无分类归「未分类」）右商品：封面、名称、「价格：x.xx」（分→元）、按钮 编辑 / 下架（下架后为上架）/ 售罄（售罄后为置满）；只改该商品状态；20 条一页分页加载 |
| 底栏 | 三段：全部商品（动作面板 全部 / 上架 / 售罄 / 下架商品）· 分类管理 · 新建商品 |
| 空 | 「商品在哪里」插图 |
| 分类设置 `store-product/catalog` | 标题「{类型名}分类设置」；分类行：图标、名称、描述、箭头；点行动作面板 修改名称 / 删除（「删除「x」？」「删除后该类目下的商品将显示为未分类」）；底部「新建类目」弹 `input-modal`；无分类「类目在哪里」 |

![fig:ui-product-10]

{cols: 30% auto}

| 页 | 当前表现 |
|---|---|
| 门店商品表单 `store-product/form` | 标题「新建{类型名} / 编辑{类型名}」；封面「点 击 更 换 商 品 图 片」；名称「必填」；商品横幅；商品价格（元）「必填」；商品描述；选择分类 Picker（「未选择」，无分类时「暂无分类，请先在分类管理中新建」）；排序；卡券类商品多「卡券」；菜品规格 / 菜品属性「未设置 · 编辑」；销售单位「未选择」；编辑态多 上下架设置、售罄设置、「删 除」；底部 取消 / 保存 |
| 菜品规格 / 菜品属性 / 销售单位 | 页内 `popup` 底部弹层：规格「规格名 请输入 如:大份」+「价格（元）」+「删除该规格」，底部 新增规格 / 保存；属性「属性名称 如:辣度」+ 取值胶囊 +「输入属性」，底部 新增属性 / 保存；单位 份 / g / 件 / 斤 / 袋 / 个 / 杯 单选，底部「保存」 |

## 十 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页「商品数据」「菜单数据」统计写死 119 / 0 / 0、折线全 0；菜单卡标签仍写「商品」 | 商品总数 / 菜单数取接口总数，本月新增 / 活跃数显示「—」，图表位「暂无数据」（B1）；菜单卡三格标签仍沿用「商品…」 |
| 首页「共发布门店 2300 个」写死 | 数值显示「—」 |
| 菜单 Tab：「创建一个菜单」跳卡券编辑页；菜单模版 / 模板绑定空链；门店菜单跳商品标签；动态查 INSPECTION | 菜单 Tab 保留；创建一个菜单 / 门店菜单 → 选门店 → 门店商品；菜单模版 / 模板绑定提示「功能开发中，敬请期待」；动态统一查 `VINCI_SC_PRODUCT` |
| 商品首页头为 InfoPage 默认橙色 | 保留橙色（`info-shell theme="sub"`），详情页为主色青 |
| 首页商品类型「查看全部」进旧 `product-list` | 进 `product-list-new`；旧路由 `product-list` 重定向到 `?view=all&grid=type` |
| 首页无数据的商品类型显示空状态 | 系统 3 类恒在，自定义类型加载失败只显示系统类型 |
| 商品列表三套（新列表 / 旧 `product-list` / `product-shop-list`），旧页类型格与标签不进请求 | 合为 `product-list-new`（`view=all｜menu`，`grid=type`），旧两路由重定向；筛选全部进请求 |
| 列表状态位读 `statusName`，前端不映射 | 按 `status` 映射 上架 / 下架 / 售罄 |
| 列表触底页码加两次，第 2 页被跳过 | 每次触底只翻一页，加载锁防重入 |
| 上下架不等结果即重拉列表 | 成功后只更新该卡片状态 |
| 列表无结果只有「暂无数据」 | 区分「没有符合条件的商品 + 清除筛选」/「还没有商品 + 创建商品」，加载失败「重新加载」 |
| 批量编辑标签：每勾一条开一次选标签页，覆盖成同一组；确认框写「设备」 | 只开一次选标签页，按商品追加去重（C8），完成后汇总成败；文案改「商品」 |
| 批量回收不等结果，每条都提示成功；确认框写「设备」 | 等全部完成再刷新并汇总「成功 N / 失败 M」；文案改「商品」 |
| `product-shop-list` 带 `shopId` 每次渲染发删除请求；点行把商品 id 放进 `shopId`，详情空页；`pageSize=0` | 删除该请求；点行进 `product-info?id=`；20 条一页 |
| 表单「商品分类」从门店列表里找，永远空白 | 显示所选商品类型名 |
| 关联门店走 `group-select-list?type=shop`，拿分组 id 比对，门店永不打勾 | 走统一选择页 `subpages/shop/picker?kind=shop&mode=single`，按门店 id 回显 |
| 编辑回显 `shopId` 写死、`catalogs` 被门店名覆盖 | 保留商品原门店与分组 |
| 编辑回显图片为数组，保存总提示「请上传商品图片」 | 图片统一为 URL 数组，已有图片直接通过校验 |
| 表单提交不等返回 1 秒后跳转，失败也跳 | 成功才跳，失败留页；新增库存数值校验 |
| 价格：新表单按元原值提交，详情 ÷100 显示，分组页 / 选择页显示原值，菜单列表 ÷100 | 统一存分、页面按元录入与显示（D1） |
| 销售单位借用状态码（STASH=斤…），回显取 `status` | 单位独立字段存中文，多「杯」；旧状态码回显时转中文（C15） |
| 「我要上架」进旧表单 `product-edit?type=copy`，不读 id、内容全空 | 进 `product-edit-new?mode=copy&id=` 预填平台商品 |
| 市场商品价格位为空；客服链接与企业 id 写死 | 显示价格；客服优先读商品元数据，缺省回落平台客服（C16） |
| 商品详情「...」在胶囊下方；常用工具「更多」无动作；动态按 `task_v2` 查 | 「···」在头卡内；「更多」打开同一动作面板；动态按商品 id 查 |
| 上下架 / 删除不等结果 1 秒后返回 | 上下架成功后原页刷新；删除成功后返回，列表回到前台时刷新 |
| 分组页为商品专用 `template-group-list-product`，自定义青色头 | 商品 / 卡券 / 接龙共用 `group-list?kind=`，系统导航 |
| 分组：组内有商品时「移除商品」置灰、无商品时反而可见不可用 | 无商品时点「移除商品」提示「组内暂无商品」 |
| 分组触底重拉分组列表；删除分组不处理组内商品；一级无分组空白 | 触底加载组内下一页；删除前把组内商品移回默认分组，全部成功才删；一级「暂无分组」+ 添加 |
| 选择商品每次点击回传全部已选，上一页重复 `PUT`；「不选择分组」回传空串；选择页无「默认分组」 | 选择页直接改分组，只回传变化的对象；「不选择」回传 `null`；单选页首项「默认分组」 |
| 原生门店商品：`navigator` + `product` 两页、递归拉全；规格 / 属性 / 单位各开一页、标题「WeChat」、经 `globalData` 回写；分类设置死链；新建表单标题停在「堂食设置」 | 合为 `store-product/list`（类型分段）20 条分页；三项改页内弹层；分类页内新建 / 改名 / 删除；标题按类型名 |
| 原生门店商品入口在工作台「店铺资源 › 商品」 | 入口改为商品首页菜单 Tab「门店菜单 / 创建一个菜单」→ 选门店 |
| 页面内不判权，深链可直达 | `onLoad` 校验管理员，否则显示无权限 |

## 十一 · 与实际运行的差距

本稿照新版原生源码画，尚未与企业微信内实际运行逐屏核对；`listPlatform` 与 `products` 两个口径的总数是否一致、菜单视图按门店类型传 `type` 是否被接口识别，需联调确认。

## 十二 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| D1 | [[待确认: 商品价格以「元」还是「分」存储，存量数据是否清洗。新版已按存分、按元录入与显示实现，待后端确认清洗存量]] |
| A6 | [[待确认: 商品「菜单」Tab 是否本期做。新版保留菜单 Tab，门店菜单走选门店 → 门店商品；菜单模版 / 模板绑定为开发中]] |
| B1 | [[待确认: 商品首页统计（本月新增、活跃数、折线）接哪个接口。新版接口确定前显示「—」/「暂无数据」]] |
| C15 | [[待确认: 销售单位可选值与存值（原借用状态码 STASH=斤…）。新版：斤 / 个 / 颗 / 头 / 包 / 杯，存中文]] |
| C16 | [[待确认: 市场商品详情「联系客服」的客服归属。新版优先读商品元数据 `kfUrl / kfCorpId`，字段待后端确认]] |
| — | [[待确认: 市场商品详情 `product-detail` 在新版内无调用方，互联商城入口是否保留]] |
| — | [[规划: 菜单卡三格标签改为菜单口径（菜单总数等）]] |
