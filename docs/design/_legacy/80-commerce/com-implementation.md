---
title: 商品 · 交易 · 卡券 · 接龙 实施台账
subtitle: 31 个新版可达旧页 → 20 个重构后页面 · 26 个旧页排除 · 全部未开始
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/product/index.tsx, src/subpages/product/product-detail/index.tsx, src/subpages/product/product-shop-list/index.tsx, src/subpages/product/product-edit-new/index.tsx, src/pages/subpackage/transaction/index.tsx, src/pages/subpackage/transaction/transaction-detail/index.tsx, src/pages/subpackage/transaction/transaction-refund/index.tsx, src/pages/subpackage/coupons/index.tsx, src/pages/subpackage/coupons/coupons-detail/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/native/page/commonpage/navigator/navigator.js, src/native/page/workspace/product/product.js, src/native/page/workcenter/sc/position/list/index.js, src/subpages/activitys/index.tsx, src/subpages/activitys/activitys-detail/index.tsx, src/subpages/activitys/activitys-list-two/index.tsx, src/subpages/activitys/activitys-manage-list/index.tsx, src/subpages/activitys/activitys-list-new/index.tsx, src/subpages/connect/connect-market/index.tsx, src/subpages/shop/shop-detail/index.tsx, src/subpages/poi/poi-detail/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 进度** —— 本模块 20 个重构后页面全部"未开始"；需求已从 31 个新版可达旧页提取完毕（原型页逐页一节）。
> **② 工作量** —— L 级 5 个（商品列表、商品表单、券模板列表、券模板表单、分组管理通用页），其余 M / S。
> **③ 最大风险** —— 商品价格单位口径不一、订单接口绕过请求层且详情接口不确定、两套接龙服务需选一、首页统计全是占位。
> **④ 排除** —— 26 个旧页只在注释掉的入口、老版本或无调用处出现（退款、规则、模板、大转盘、动态页等），不重构；原生 `productAdd` / `takeaway/*` 不属本模块。
> **⑤ 什么算完成** —— 20 页按原型的"重构后行为"实现、接口表每行有调用、第五节待确认清零。

## 一 · 页面清单与状态

### 1.1 重构后页面

{cols: 20% 30% 8% 8% auto}

| 重构后页面 | 承接的旧路由（新版可达） | 复杂度 | 状态 | 说明 |
|---|---|---|---|---|
| 商品首页 | `/subpages/product/index` | M | 未开始 | InfoPage 三 Tab；统计占位隐藏 |
| 商品列表 | `product-list-new` · `product-list` · `product-shop-list` | L | 未开始 | `view=all|menu`，批量模式 |
| 商品表单 | `product-edit-new` · `product-edit` | L | 未开始 | `mode=create|edit|copy` |
| 商品详情 | `product-info` | M | 未开始 | 上下架 / 编辑 / 删除 / 分组 / 标签 |
| 市场商品详情 | `product-detail` | S | 未开始 | 入口在 20 互联；分享、客服 |
| 交易首页 | `/pages/subpackage/transaction/index` | M | 未开始 | 订单统计口径待定 |
| 订单列表 | `new-list` | M | 未开始 | 状态筛选、分 → 元 |
| 订单详情 | `transaction-detail` | M | 未开始 | 单条接口待定 |
| 卡券首页 | `/pages/subpackage/coupons/index` | M | 未开始 | 卡券包 Tab 去留待定 |
| 券模板列表 | 原生 `couponActivity/couponList` · `coupons-list` | L | 未开始 | 迁入卡券分包，`mode=view|choose` |
| 券模板表单 | 原生 `couponActivity/createCoupon` · `coupons-edit` | L | 未开始 | 多档创建、元 ↔ 分 |
| 券模板详情 | `coupons-detail` | M | 未开始 | 标签、总量 / 已领用 / 剩余 |
| 卡券包模板 | `coupons-template-edit` | S | 未开始 | 入口显示"开发中" |
| 接龙首页 | `/subpages/activitys/index` | M | 未开始 | 日历浮层 |
| 接龙列表 | `activitys-list-two` · `activitys-list` | M | 未开始 | 服务二选一 |
| 接龙详情 | `activitys-detail` | M | 未开始 | 分组 / 标签 |
| 接龙数据 | `activitys-info` | S | 未开始 | 改为接龙维度数据 |
| 分组管理（通用） | `template-group-list-product` · `coupons/template-group-list` · `activitys/template-group-list` | L | 未开始 | `kind` 参数化 |
| 挑选对象（通用） | `product-select-list` · `coupons-select-list` · `activitys-select-list` | M | 未开始 | `kind` 参数化 |
| 单选回传（通用） | `product/group-select-list` · `activitys/group-select-list` | S | 未开始 | `source=group|shop` |

### 1.2 旧页可达性核实（mod-80-commerce.txt 44 页）

{cols: 34% 12% 10% auto}

| 旧路由 | 标题 | 新版可达 | 证据 / 去向 |
|---|---|---|---|
| `subpages/product/index` | 接龙（自绘头"商品"） | 是 | 管理页 newList"商品" |
| `subpages/product/product-list-new/index` | 商品列表 | 是 | 商品首页、门店详情 → 商品列表 |
| `subpages/product/product-list/index` | 商品列表 | 是 | 商品首页"查看全部"(index.tsx:382) → 并入商品列表 |
| `subpages/product/product-edit-new/index` | 创建商品 | 是 | 选类型页 / 列表 / 详情 → 商品表单 |
| `subpages/product/product-edit/index` | 创建商品 | 是（跨模块） | `product-detail`"我要上架"(:68) → 并入商品表单 copy |
| `subpages/product/product-detail/index` | 商品详情 | 是（跨模块） | 20 `connect-market`(:97) |
| `subpages/product/product-info/index` | 商品详情 | 是 | 各列表 |
| `subpages/product/product-shop-list/index` | 商品列表 | 是 | 商品首页菜单 Tab(:485)、`shop-grid-detail`、`poi-detail` → 并入商品列表 menu |
| `subpages/product/product-select-list/index` | 任务列表 | 是 | 商品分组"添加商品" → 挑选对象 |
| `subpages/product/template-group-list-product/index` | 上下游分组 | 是 | 商品首页管理 Tab(:851) → 分组管理 |
| `subpages/product/group-select-list/index` | 选择列表 | 是 | 商品表单 / 详情 → 单选回传 |
| `subpages/product/product-template-edit/index` | 模板编辑 | 否 | 见排除项 |
| `subpages/product/product-template-list-new/index` | 商品列表 | 否 | 见排除项 |
| `pages/subpackage/transaction/index` | 交易 | 是 | 管理页 newList"交易" |
| `pages/subpackage/transaction/new-list/index` | 订单列表 | 是 | 交易首页(:347)、`shop-detail`、`business-center` |
| `pages/subpackage/transaction/transaction-detail/index` | 订单详情 | 是 | 订单列表(:301) |
| `pages/subpackage/transaction/transaction-rule/index` | 配置使用范围和管理规则 | 否 | 见排除项 |
| `pages/subpackage/transaction/transaction-rule-edit/index` | 设置管理规则 | 否 | 见排除项 |
| `pages/subpackage/transaction/transaction-refund/index` | 退款申请 | 否 | 见排除项 |
| `pages/subpackage/transaction/transaction-refund-request/index` | 订单详情 | 否 | 见排除项 |
| `pages/subpackage/coupons/index` | 卡劵 | 是 | 管理页 newList"卡券" |
| `pages/subpackage/coupons/coupons-list/index` | 卡劵列表 | 是 | 卡券首页卡券包 Tab(:533) → 并入券模板列表 |
| `pages/subpackage/coupons/coupons-detail/index` | 卡劵详情 | 是 | 原生 couponList(:157)、coupons-list |
| `pages/subpackage/coupons/coupons-edit/index` | 创建卡券 | 是 | 商品首页菜单 Tab"创建一个菜单"(product/index.tsx:225) → 并入券模板表单 |
| `pages/subpackage/coupons/coupons-template-edit/index` | 模板管理 | 是 | 卡券首页 → `template-manage-list?url=` → 卡券包模板（开发中） |
| `pages/subpackage/coupons/template-group-list/index` | 任务分组 | 是 | 卡券首页(:166/:493) → 分组管理 |
| `pages/subpackage/coupons/coupons-select-list/index` | 任务列表 | 是 | 卡券分组 → 挑选对象 |
| `pages/subpackage/coupons/coupons-rule/index` | 配置使用范围和管理规则 | 否 | 见排除项 |
| `pages/subpackage/coupons/coupons-rule-edit/index` | 设置管理规则 | 否 | 见排除项 |
| `pages/subpackage/coupons/coupons-template-list/index` | 卡券模板管理 | 否 | 见排除项 |
| `subpages/activitys/index` | 接龙 | 是 | 管理页 newList"接龙" |
| `subpages/activitys/activitys-list-two/index` | 活动列表 | 是 | 接龙首页(:370)、`shop-detail` |
| `subpages/activitys/activitys-list/index` | 活动列表 | 是 | 接龙首页(:380/:457)、`poi-detail`、`shop-grid-detail` → 并入接龙列表 |
| `subpages/activitys/activitys-detail/index` | 接龙详情 | 是 | 两个接龙列表、分组页、30 `customer-moment` |
| `subpages/activitys/activitys-info/index` | 接龙详情 | 是 | 接龙详情"接龙数据"(:293) |
| `subpages/activitys/template-group-list/index` | 任务分组 | 是 | 接龙首页 → 分组管理 |
| `subpages/activitys/activitys-select-list/index` | 任务列表 | 是 | 接龙分组 → 挑选对象 |
| `subpages/activitys/group-select-list/index` | 分组列表 | 是 | 接龙详情(:647) → 单选回传 |
| `subpages/activitys/activitys-rule/index` | 配置使用范围和管理规则 | 否 | 见排除项 |
| `subpages/activitys/activitys-rule-edit/index` | 设置管理规则 | 否 | 见排除项 |
| `subpages/activitys/activitys-template-edit/index` | 模板编辑 | 否 | 见排除项 |
| `subpages/activitys/activitys-turnplate-edit/index` | 模板编辑（大转盘） | 否 | 见排除项 |
| `subpages/activitys/activitys-list-new/index` | 选择模版 | 否 | 见排除项 |
| `subpages/activitys/activitys-manage-list/index` | 接龙模版 | 否 | 见排除项 |
| 原生 `native/page/workspace/couponActivity/couponList/couponList` | 优惠券 | 是（清单外） | 卡券首页(:344/:733/:741) → 券模板列表 |
| 原生 `native/page/workspace/couponActivity/createCoupon/createCoupon` | 新建优惠券 | 是（清单外） | 卡券首页(:306)、couponList、coupons-detail(:190) → 券模板表单 |

## 二 · 组件依赖与原生替代

{cols: 22% 26% auto}

| 旧组件 | 原生替代 | 备注 |
|---|---|---|
| InfoPage（taro-base） | 01 公共组件 `info-page`（Component + 具名 slot） | 四首页、四详情；含二维码浮层（`xc/v1/miniapps/{appId}/qr-codes/unlimit`） |
| Table（taro-base） | 01 `card-table`：列表 + 底部操作栏 + 勾选模式 | 商品列表、订单列表、接龙列表 |
| Filter / EchartsOptions / CustomGridChecked | 01 `search-bar` · `chip-group` / `picker` · `grid-radio` | 筛选区 |
| CustomEcharts + ec-canvas | 分包内按需引入裁剪版 echarts | 只在四首页；统计接口未定前隐藏图表 |
| Trends | 01 `trends` | 动态时间线 |
| ImageUpload / BottomBtnGroup / SubmitButton | 01 `image-upload` · `bottom-bar` | 表单 |
| ContactPlugin | 企微 `open-data` / 通讯录插件（沿用 01 方案） | 接龙创建人、动态条目姓名 |
| taro-ui AtTabs / AtActionSheet / AtModal / AtTextarea / AtSearchBar / AtFloatLayout+AtCalendar | 自建 tabs、`wx.showActionSheet`、自建输入弹层、`textarea`、自建搜索栏、01 日期范围浮层 | — |
| taro3-table | `view` flex 自建表格 | 订单明细 |
| 原生 `component/coupon/coupon` | 新 `coupon-card` 组件 | 券列表、选择模式 |
| `compon/list/select-type-list` · `template-list` · `trends-list` · `compon/tag/tag-select-list` | 01 同名公共页，传参改 eventChannel | `setBackInfo` 全局内存传参不再使用 |
| 原生 `workspace/assistantShopList` | 60 模块门店多选页 + eventChannel | 替换 `prePage.setData` |
| 统一请求 | 00 `request` 封装（`{sellerId}` 替换、bearer、按 `isQy` 选 token） | 订单页不再裸调 `wx.request`；原生页不再用 `native/utils/util.js` |

## 三 · 风险与难点

{cols: 24% 40% auto}

| 风险 | 影响 | 处理 |
|---|---|---|
| 商品价格单位不一 | 列表 / 详情 / 菜单金额可能差 100 倍 | 待业主定口径（第五节）；前端只保留一处换算 wxs |
| 订单接口 | 页面绕过请求层；详情用列表接口取 `data[0]`；`bizCode/source` 含义不明 | 统一请求封装；单条接口待后端确认 |
| 两套接龙服务 | `mc/v1/activities` 与 `sc/v2/.../activities` 返回可能不等价；分组写 sc、标签写 mc | 合并列表前对比两接口字段；写操作统一到一套 |
| 首页统计全是占位 | 上线即显示假数 | 原为占位 → 未定接口前隐藏 |
| 原生券页迁移 | 旧原生页依赖 `$sellerId` 替换、`index_dineConfig` 等本地存储、`assistantShopList` 回填 | 迁入卡券分包后改用统一请求与 eventChannel；适用业务的本地开关来源需与 00 对齐 |
| 多档券创建 | 一次发布多次 POST，部分失败无回滚 | 串行提交 + 汇总结果；是否需要后端批量接口随口径确认 |
| JSON 字符串字段 | `metadata.tagList` `metadata.catalogs` `metadata.scene` `order.metadata.customField` 双层 JSON | 统一在数据层 parse / stringify，带容错 |
| 通用页合并 | 三类对象接口、字段、跳转不同 | `kind` 配置表集中描述（原型 2.9 表） |
| 跨模块入口带参 | 门店、铺位、客户、互联、商务中心直达本模块页面 | 旧路由保留或重定向；参数名（`shopId` `type` `id`）不变 |
| 包体 | echarts 体积 | 只放模块分包，按需裁剪 |

## 四 · 排除项

{cols: 36% auto}

| 旧页 / 能力 | 理由 |
|---|---|
| `subpages/product/product-template-edit/index` | 唯一入口在 `product/index.tsx:268-283` 的"常用工具"注释块内 |
| `subpages/product/product-template-list-new/index` | 唯一入口是 `product/index.tsx:176/224` 已注释的 `functionPath` |
| `subpages/product/product-template-list/index` | 无任何调用方（清单外） |
| `subpages/product/product-dynamic/index` | 无任何调用方（清单外） |
| `pages/subpackage/transaction/transaction-rule/index` | 入口 `transaction/index.tsx:476`、`transaction-detail:317` 均在注释块；页面本身为静态 mock（"飞冰科技""黄亚鹏"） |
| `pages/subpackage/transaction/transaction-rule-edit/index` | 只被 transaction-rule 调用；"完成"只 `console.log` |
| `pages/subpackage/transaction/transaction-refund/index` | 唯一入口 `transaction/index.tsx:433` 已注释（"订单申述"改为 `console.log(1)`）；需求记录见架构 4.6 |
| `pages/subpackage/transaction/transaction-refund-request/index` | 只被 transaction-refund 调用；无审批动作 |
| `pages/subpackage/transaction/list` · `transaction-list` · `transaction-itemList` · `transaction-edit` · `transaction-refund-Details` | 无任何调用方（清单外，旧订单页） |
| `pages/subpackage/coupons/coupons-rule/index` | 入口 `coupons/index.tsx:186` 已注释；静态 mock |
| `pages/subpackage/coupons/coupons-rule-edit/index` | 只被 coupons-rule 调用 |
| `pages/subpackage/coupons/coupons-template-list/index` | 入口 `coupons/index.tsx:280/323` 已注释 |
| `pages/subpackage/coupons/coupons-dynamic/index` | 无任何调用方（清单外） |
| `subpages/activitys/activitys-rule/index` | 入口 `activitys-detail:166` 已注释；静态 mock |
| `subpages/activitys/activitys-rule-edit/index` | 只被 activitys-rule 调用 |
| `subpages/activitys/activitys-manage-list/index` | 入口 `activitys-detail:174` 已注释 |
| `subpages/activitys/activitys-list-new/index` | 只被 activitys-manage-list 调用 |
| `subpages/activitys/activitys-template-edit/index` | 只被 activitys-list-new / manage-list 调用；`activitys/index.tsx:330`、`activitys-list-two:592` 的入口已注释；字段需求记录见架构 4.7 |
| `subpages/activitys/activitys-turnplate-edit/index` | 只被 activitys-list-new 调用；无奖品 / 概率结构、新建不落库；记录见架构 4.7 |
| `subpages/activitys/activitys-edit-new` · `activitys-tag-list` · `activitys-dynamic` | 无任何调用方（清单外） |
| 老版本入口 `pages/tool/index.tsx:86` `/subpages/product/product-list/index` | 老版本 moduleList 中且已注释；新版经商品首页进入 |
| 原生 `workspace/productAdd` · `takeaway/productAdd_ta` · `takeaway/catalogs_ta` | 经"菜单"链路间接调用：`product-shop-list` → `shop-list`（读 `redirectUrl`）→ `navigator?shopId=` 进原生门店商品页；"企业全部商品"链路的 `redirectUrl` 未被读取。重构后菜单链路的门店选择用 60 的 `picker`，选中后进 00 的 `pages/store-product`；三页只被原生 `workspace/product/product.js` 与 `workcenter/sc/position/list` 调用（归 00 / 其它模块） |
| `activitys/assets/*.svg`（美团 / 抖音 / 饿了么 / 快手 / 大众点评） | 全仓无引用 |

## 五 · 待确认与规划

- [[待确认: 商品价格以"元"还是"分"存储，存量数据是否清洗。]]
- [[待确认: 四个首页占位统计各接哪个接口；未定前是否同意隐藏。]]
- [[待确认: 商品"菜单"Tab、卡券"卡券包"Tab 是否本期做；不做是否隐藏。]]
- [[待确认: 退款、三模块"使用范围和管理规则"、接龙模板 / 大转盘是否确认本期不做（本页排除）。]]
- [[待确认: 卡券核销口径（`usedQuantity` 含义）与是否补核销能力。]]
- [[待确认: 订单单条接口、`bizCode/source` 含义、订单打标签接口、接龙两套服务取舍——由后端给出（详见架构第八节）。]]
- [[规划: 分组管理 / 挑选对象 / 单选回传三个通用页放公共分包，后续 50 任务模块的计划分组可复用 `kind=plan`。]]
