---
title: 卡券 原型
subtitle: 原生 5 页 · 9 组高保真原型，照原生源码还原当前界面（首页、优惠券列表与表单、卡券详情、兑换券中心、通用分组与选择），另附 2 组旧版对照（卡券包、Taro 创建卡券）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-manage/menu.js, miniprogram/pages/subpackage/coupons/index.js, miniprogram/pages/subpackage/coupons/index.wxml, miniprogram/pages/subpackage/coupons/coupon-list/index.js, miniprogram/pages/subpackage/coupons/coupon-list/index.wxml, miniprogram/pages/subpackage/coupons/components/coupon-card/index.wxml, miniprogram/pages/subpackage/coupons/coupon-edit/index.js, miniprogram/pages/subpackage/coupons/coupon-edit/index.wxml, miniprogram/pages/subpackage/coupons/coupons-detail/index.js, miniprogram/pages/subpackage/coupons/coupons-detail/index.wxml, miniprogram/pages/subpackage/coupon/coupon-list/index.js, miniprogram/pages/subpackage/group/kinds.js, miniprogram/pages/subpackage/group/group-list/index.js, miniprogram/pages/subpackage/group/pick-list/index.js, miniprogram/services/coupon.js, miniprogram/components/info-shell/index.js, docs/design/_mockups/15-coupon/index.html, src/pages/subpackage/coupons/*/index.tsx, src/pages/subpackage/coupon/coupon-list/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「线上客户网络 › 卡券」（管理员、区域经理）；门店详情「卡券管理」进优惠券列表（带 `shopId`）；门店商品表单「选择卡券」进列表选择模式；我的 › 我的兑换券。
> **② 主屏** —— 卡券首页 `info-shell`：橙色自定义头 + 头卡 +「创建一个卡券」+ 企业全部卡券数 + 卡券数据（未接接口的指标「—」、图表「暂无数据」）+ 卡券类型（带个数）+ 卡券基础 + 最新动态；页内底栏 卡券 · 管理。
> **③ 关键页** —— 优惠券列表 `coupons/coupon-list`、新建 / 修改优惠券 `coupons/coupon-edit`、卡券详情 `coupons/coupons-detail`（青色）、兑换券中心 `coupon/coupon-list`、通用分组 `group/group-list?kind=coupon` 与选择 `group/pick-list`。
> **④ 画的是什么** —— 前 7 组照当前原生源码还原；第 8、9 组是旧版卡券包与 Taro 创建卡券，新版已隐藏 / 下线，仅作对照。原 Taro / 原生旧页与新版的差别列在「十 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，小程序码为示意图形，不是运行截图。原型文件：`docs/design/_mockups/15-coupon/index.html`。结构见 [卡券 架构](coupon-architecture.md)。

## 一 · 入口与位置

{cols: 32% 40% auto}

| 入口 | 落点 | 条件 / 参数 |
|---|---|---|
| 管理 Tab › 线上客户网络 › 卡券 | 卡券首页 `pages/subpackage/coupons/index` | 菜单与页内都校验管理员、区域经理；无权限「暂无权限，请联系管理员」 |
| 门店详情「卡券管理」 | `coupons/coupon-list/index?shopId=` | 按门店过滤；新建时门店固定 |
| 门店商品表单「选择卡券」 | `coupons/coupon-list/index?pageType=choose&radio=1` | 选择模式（单选），事件通道回传 |
| 我的 › 我的兑换券 | 兑换券中心 `pages/subpackage/coupon/coupon-list/index` | 全员 |

## 二 · 主屏：卡券首页

![fig:ui-coupon-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 橙色（`theme=sub`），导航「卡券」带返回 | — |
| **头卡** | 「卡券」「一站式管理营销会员卡和优惠券，包括多渠道优惠券的统一管理和营销成本核算分析。」；只在卡券 Tab | 静态 |
| **创建一个卡券** | 白色条 → `coupon-edit`「新建优惠券」 | — |
| **企业全部卡券数 ›** | N 个 +「共有卡券客户 — 人」 | `molds.count()` |
| **卡券数据** | 卡券总数 N / 本月新增「—」/ 活跃卡券数「—」；日期范围 近7天 · 近30天 · 自定义；数据指标「新增卡券 / 卡券总数」；图表位「暂无数据」 | 仅总数来自接口（B1） |
| **卡券类型** | 现金券 · 折扣券，各带「N个」 | `molds.count({type: CASH｜DISCOUNT})` |
| **卡券基础** | 卡券标签 · 卡券分组 | — |
| **最新动态** | `trends-feed` +「查看全部」；点动态进对应卡券详情 | `footprints?targetType=sellerCouponMold` |
| **管理 Tab** | 卡券类型管理 · 卡券分组管理 · 卡券标签管理，各带说明 | 静态 |
| **页内底栏** | 卡券 · 管理 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 创建一个卡券 | `coupons/coupon-edit/index` |
| 企业全部卡券数 › | `coupons/coupon-list/index`（标题「优惠券（N）」） |
| 现金券 / 折扣券 | `coupon-list?type=CASH｜DISCOUNT`，标题设为类型名（带总数）并过滤 |
| 卡券标签 / 卡券标签管理 | 标签中心 `/pages/subpackage/tag/tag-list/index?type=COUPON_TAG` |
| 卡券分组 / 卡券分组管理 | 通用分组 `/pages/subpackage/group/group-list/index?kind=coupon` |
| 卡券类型管理 | 公共类型页 `/compon/type-list/index?mode=manage&type=COUPONS_TYPE_MANAGE` |
| 查看全部 | `/compon/trends-list/index?targetType=sellerCouponMold` |
| 返回页面 / 下拉 | 返回时重拉数量；下拉重拉数量与动态 |

## 三 · 优惠券列表 · `coupons/coupon-list`

![fig:ui-coupon-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 规则 |
|---|---|---|
| **导航标题** | 「优惠券（N）」，第 1 页拉到后写入总数；按类型进入为「现金券（N）」 | 选择模式「选择卡券」 |
| **搜索** | `search-bar` filter 款（灰底条 + 白色输入框）「请输入卡券名称」 | `name` |
| **两个下拉** | 「卡券类型」：所有类型 / 现金券 / 折扣券 / 兑换券 / 商品券 / 三方券；「不限标签」进标签选择（`COUPON_TAG`，多选显示「X 等N个标签」） | 任一变化回第 1 页 |
| **券卡左侧** | `coupon-card`：现金券「￥{reduceFee÷100}」；折扣券「{discount÷10}折」；「满X元可用」或「无门槛」 | — |
| **券卡右侧** | 右上类型名；券名；有效期「起至止」/「领取后N天生效，M天有效期」/「领取后M天有效」；使用场景（买单 / 点餐 / 外卖）；使用门店；右下「剩余/总量」（剩余 ≤0 时红色） | — |
| **底部** | `bottom-bar` 工具栏「⊕ 新增优惠券」（带 `shopId` 时新建表单固定门店）；选择模式为「确定(n)」 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 首页类型格进入 | 传 `CASH｜DISCOUNT`，标题为类型名（带总数）并过滤 |
| 点券 | `coupons-detail/index?id=`（按 id 跳） |
| 下拉 / 触底 | 回第 1 页 / 续拉，20 条一页，按创建时间倒序 |
| 新建后返回 | 自动刷新 |

![fig:ui-coupon-07]

{cols: 32% auto}

| 状态 | 表现 |
|---|---|
| 选择模式 | 标题「选择卡券」；券卡右侧勾选框，不显示场景与门店；`radio=1` 为单选；预选事件通道传入的券；「确定(n)」回传 `{list}`（原券对象），未选提示「请选择卡券」 |
| 筛选无结果 | 「没有符合条件的优惠券」+「清除筛选」（清空搜索、类型、标签后重拉） |
| 无券 | 「还没有优惠券」+「创建优惠券」；选择模式只写「暂无优惠券」 |
| 失败 | 「加载失败」+「重新加载」 |

## 四 · 新建 / 修改优惠券 · `coupons/coupon-edit`

**自定义导航（品牌色）；分组白卡「标签左 · 值右」，必填红星在标签后，单选在行右侧；底部 取消 / 发布（修改为「保存」）。**

![fig:ui-coupon-03]

{cols: 18% 46% auto}

| 区域 | 字段 | 当前表现 |
|---|---|---|
| **基础信息** | 优惠券名称「请输入优惠券名称」*；优惠券描述（无标签大框） | 修改时卡片标题后加灰字「（仅可以修改发放总量哦）」 |
| **优惠规则 · 优惠券类型** | 现金券 / 折扣券；折扣券时行下灰色提示「用0-100表示折扣百分比，30表示打3折」 | — |
| **使用门槛** | 满额可用 / 无门槛；每档「满 [满减金额] 优惠 [优惠金额] 元」，折扣券为「优惠至 … %」；首档「+」加一档，其余档「✕」删除 | 最多 5 档 |
| **最高优惠(元)** | 仅折扣券，必填 | 存分 |
| **库存量/每张** | 必填 | — |
| **有效期** | 有效期类型：固定时间范围（有效时间「开始日期 至 结束日期 ›」，不早于今天）/ 指定天数（领取后N天生效、有效天数） | — |
| **使用条件 · 可用门店** | 行内「已选 N 家 ›」（未选「请选择」），点进 `/subpages/shop/picker?kind=shop&mode=multi`，已选门店在选择页里增删；带 `shopId` 进入时此行隐藏 | — |
| **适用业务** | 买单（默认勾）+ 所选门店开启的点餐 / 外卖 | 读门店 `dineConfig` / `takeoutConfig` |
| **使用规则** | 不与其他优惠同享（默认）/ 可其他优惠同享 | 与门槛各自独立 |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 校验 | toast：发放总量需大于0 / 请输入优惠券名称 / 优惠金额需大于0 / 折扣需在0-100之间 / 满减金额需大于0 / 满减额度与优惠金额均需大于0 / 优惠金额要小于满减额度 / 请输入最高优惠金额! / 请选择有效时间 / 结束时间不能早于开始时间 / 有效天数需大于0 / 请选择门店 |
| 发布 | 每档串行发一次创建请求，金额 ×100；全部成功「发布成功」后返回；部分失败弹窗「成功N张，失败M张…失败的档位已保留，可修改后重新发布」 |
| 修改（详情「···」修改库存或点「卡券数据」进入） | 标题「修改优惠券」；除库存外全部禁用（只有库存保留红星，有效时间 / 可用门店不带 ›）；面额两位小数回填；库存不能小于已领用数（「发放总量不能小于已领用数量」）；「保存成功」后返回 |
| 无权限 / 券不存在 | 「暂无权限，请联系管理员」/「卡券不存在或已被删除」 |

## 五 · 卡券详情 · `coupons/coupons-detail`

![fig:ui-coupon-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 青色（`theme=brand`），导航「卡券详情」，返回 + 右侧「···」 | — |
| **头卡** | 券名；说明「类型 创建时间」；二维码 | `coupon-molds/{id}` |
| **卡券数据 ›** | 卡券总数 `quantity` · 已领用 `usedQuantity` · 剩余（≤0 标红）；点标题进「修改优惠券」 | D2 口径 |
| **卡券标签 ›** | 标签或「暂无标签」；点卡片进「选择卡券标签」 | `metadata.tagList` |
| **最新动态** | `trends-feed` +「查看全部」 | `footprints?targetType=sellerCouponMold&targetId=券id` |
| **设置 Tab** | 「卡券分组」（右侧显示当前分组，默认「默认分组」）·「卡券标签」，各带说明 | — |
| **页内底栏** | 卡券 · 设置 | — |
| **加载 / 异常** | 骨架；「卡券不存在或已被删除」；「加载失败」可重试；无权限提示 | — |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 「···」 | 动作面板「修改库存」→ `coupon-edit?id=` |
| 选标签 | `/compon/tag-picker/index?categoryCode=COUPON_TAG`，写回 `metadata.tagList` →「修改标签成功」 |
| 卡券分组 | `/pages/subpackage/group/single-select/index?kind=coupon` 单选 →「修改分组成功」 |
| 二维码 | 全屏浮层「卡券码」+ 券名、保存到相册 |

## 六 · 兑换券中心 · `coupon/coupon-list`

![fig:ui-coupon-05]

{cols: 30% auto}

| 项 | 当前表现 |
|---|---|
| 导航 | 原生白色「兑换券中心」；`tabs` 未使用 / 已使用 |
| 卡片 | 标题取权益说明 `metadata.permissionDetail`（缺省取券名，再缺省「兑换券」）；券码；状态（未使用绿、已使用红 + 使用时间）；未使用时显示有效期；右侧复制图标 |
| 范围 | 非管理员按本人 `userId`；管理员看全部；分页 20 条 |
| 空 | 「暂无可用的兑换券」/「暂无已使用的兑换券」 |

## 七 · 卡券分组与选择

![fig:ui-coupon-06]

{cols: 32% auto}

| 页 / 操作 | 当前表现 |
|---|---|
| 一级 `group/group-list?kind=coupon`（标题「卡券分组」） | 分组行；底部「添加分组」；添加 / 编辑用输入弹窗「请输入分组名称」；与 [商品分组](../../3-offline/11-product/product-prototype.md) 同一通用页 |
| 二级 `group-list?kind=coupon&pid=`（标题为分组名） | 「关联卡券」：默认图、券名 + 类型角标、「有效期：」、「描述：」、「使用门店：」、创建时间；底部 添加卡券 · 更多管理 |
| 点券 | 卡券详情 `coupons-detail?id=` |
| 更多管理 | 编辑当前分组 · 移除卡券（组内无券提示「组内暂无卡券」）· 删除该分组（组内卡券先移回默认分组） |
| 选择卡券 `group/pick-list?kind=coupon&catalogId=` | 原生导航「选择卡券」；搜索栏；「加卡券」即点即写分组「添加成功」，已在组内显示「已添加」 |
| 点「已添加」 | 动作面板「移除后，该卡券将不会展示」+ 红色「移除卡券」→ 移回默认分组「移除成功」 |

## 八 · 旧版对照：卡券包与 Taro 创建卡券

**以下两组是旧版界面，新版已随卡券包隐藏（A6）或下线（A31），没有对应页面。**

![fig:ui-coupon-08]

{cols: 30% auto}

| 页 | 旧版表现 |
|---|---|
| `coupons-list`（标题「卡劵列表」） | Filter（搜索 + 排序「创建时间」）；行：券名、「类型：」、创建时间；数据其实是券模板；面额判断拼成 `reduceFree`，永不显示 |
| `coupons-template-edit`（标题「模板管理」） | 模板 / 规则；「填写模板名称」、模板图标「其他」、模板分组「其他」（无选项）、空卡、「添加控件」；底部 预览 / 发布 —— 全部无动作；规则 Tab「标签页二的内容」 |

![fig:ui-coupon-09]

{cols: 30% auto}

| 区域 | 旧版表现 |
|---|---|
| 卡券 Tab | 自定义青色头「创建卡券」；卡券基本信息：卡券封面、卡券名称*、卡券描述、有效期*（固定时间范围 / 指定天数）、卡券库存*；卡券优惠信息：卡券类型*、使用门槛*、档位输入（未绑定字段） |
| 设置 Tab | 卡券标签 / 可用门店 / 适用业务 / 每人每日最多核销（均「未设置」）；可转增 / 可与其他优惠券同享 / 上架 三个开关 |
| 保存 | 底部 SubmitButton 取消 / 保存；校验名称、库存后用空券码查券并调核销接口，再读不存在的地址字段报错，不会创建卡券 |

## 九 · 与实际运行的差距

本稿照原生源码还原，尚未与企业微信内实际运行逐屏核对；适用业务的点餐 / 外卖取决于所选门店详情里 `dineConfig` / `takeoutConfig` 的返回，联调时核对字段。

## 十 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 卡券页分散在 Taro `coupons/*`、原生 `workspace/couponActivity/couponList` · `createCoupon` 三处 | 原生 `pages/subpackage/coupons/index` · `coupon-list` · `coupon-edit` · `coupons-detail`；兑换券中心 `coupon/coupon-list` |
| 门店 / 网格 / 铺位详情都有「卡券」入口；门店商品表单、活动表单「选择卡券」进原生列表 | 只保留门店详情「卡券管理」（`?shopId=`）与门店商品表单「选择卡券」（`pageType=choose&radio=1`） |
| 商品首页 · 菜单 Tab「创建一个菜单」误链到 Taro `coupons-edit` | 改为门店菜单入口，不再进卡券 |
| 首页「共有卡券客户 1000 人 / 500 万」、「活跃商品数」、折线写死；卡券数与卡券包数同一个 total | 卡券总数与各类型个数接真实接口；客户数、本月新增、活跃卡券数显示「—」，图表「暂无数据」（B1） |
| 首页动态先后拉两次，后者覆盖前者；「查看全部」进会员动态 | 只拉券模板动态（`sellerCouponMold`）；「查看全部」进券模板动态列表，点动态进卡券详情 |
| 首页头为 InfoPage 默认橙色 | 保持橙色（`info-shell` `theme=sub`），详情为主色青（`theme=brand`） |
| 首页「卡券类型」只有名称 | 每类显示「N个」 |
| 页内底栏 卡券 · 卡券包 · 管理；管理 Tab 有「卡券包模版管理」 | 卡券包 Tab 与模版管理隐藏（A6），底栏 卡券 · 管理 |
| 类型格传中文「现金券」，列表选项叫「代金券」，现金券入口类型位为空、不过滤 | 传 `CASH｜DISCOUNT`，统一叫「现金券」 |
| 列表类型变化不回第 1 页；触底整页 `push` 致点击取错 id；标签写死「标签1/2/3」 | 回第 1 页；`concat` 并按 id 跳；接 `COUPON_TAG` |
| 列表空态只有「暂无优惠券」 | 筛选无结果「没有符合条件的优惠券」+「清除筛选」，无券「还没有优惠券」+「创建优惠券」，失败「加载失败」可重试 |
| 选择模式勾选框勾不上，「确定」回传空数组；回传前折扣再 ×10 | 可勾选（支持单选 `radio=1`），`{list}` 回传选中券对象，不改写折扣值 |
| 使用规则单选与门槛共用分支，点规则会藏掉满额输入 | 两组单选各自处理 |
| 多档发布失败无提示、已成功不回滚；修改回填丢角分 | 串行提交并汇总成败，失败档留在表单可重发；两位小数回填 |
| 表单缺日期与折扣范围校验；修改库存可小于已领用 | 补「请选择有效时间」「结束时间不能早于开始时间」「折扣需在0-100之间」「发放总量不能小于已领用数量」 |
| 适用业务读本地缓存 `index_dineConfig` / `index_takeOutConfig` | 读所选门店详情的点餐 / 外卖配置 |
| 原生页经 `prePage.setData` 回填门店；原生请求层 | eventChannel；统一请求层 |
| 详情「已核销 / 未核销」与公式对调 | 总量 / 已领用 / 剩余（D2） |
| 详情标签写成 `ACTIVITY_TAG`；空态写「暂无活动标签」；「卡劵」错字 | 写 `COUPON_TAG`；「暂无标签」；统一「卡券」 |
| 详情动态按 `task_v2` 查 | 按 `sellerCouponMold` + 券 id 查 |
| 详情头只有返回，无「...」；点「卡券数据」卡片跳修改表单 | 头部「···」菜单「修改库存」；点「卡券数据」标题同样进修改 |
| 详情设置 Tab 只有「卡券标签」 | 增加「卡券分组」，可改分组 |
| 卡券分组为本模块 `template-group-list?type=COUPONS_GROUP` | 通用 `group/group-list?kind=coupon` 与 `group/pick-list`；删除分组先把组内卡券移回默认分组 |
| 分组二级有效期读不存在的 `deadLine`；点券跳任务详情 | 按券字段计算有效期；跳卡券详情 |
| 选择卡券移除项写「移除活动」 | 改「移除卡券」，移回默认分组 |
| `coupons-list` 列的是券模板，面额判断拼错 | 并入券模板列表 `coupon-list` |
| `coupons-template-edit` 为静态空壳 | 随卡券包隐藏（A6） |
| Taro `coupons-edit` 保存报错不落库，且只能从商品首页错链进入 | 下线；字段需求并入券模板表单（A31） |
| 兑换券中心一次拉全量，空态「暂无数据」 | 分页加载；空态按页签「暂无可用的兑换券 / 暂无已使用的兑换券」 |
| 页面内不判权 | 首页、列表、表单、详情都校验管理员 / 区域经理 |

## 十一 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| D2 | [[待确认: `usedQuantity` 是已领取还是已使用，是否补核销能力；折扣券 `maxReduceFee` 改存分后存量如何兼容。建议默认：按「已领用」显示，本期不做核销；存量由后端一次性换算为分]] |
| A6 | [[待确认: 「卡券包」Tab 是否本期做。建议默认：隐藏]] |
| B1 | [[待确认: 卡券客户数、本月新增、折线接哪个接口。建议默认：接口确定前隐藏]] |
| A31 | [[待确认: `coupons-edit` 中出现而原生表单没有的需求（卡券封面、可转增、上架开关、每人每日最多核销）是否并入。建议默认：本期不并入]] |
