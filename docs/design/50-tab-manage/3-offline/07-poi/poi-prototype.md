---
title: 铺位 原型
subtitle: 铺位首页 · 列表 · 详情 · 表单 · 地图选点 · 分组 · 8 组高保真原型（照原生小程序源码还原；授权为原应用对照）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/poi/index.js, miniprogram/subpages/poi/index.wxml, miniprogram/subpages/poi/list.js, miniprogram/subpages/poi/list.wxml, miniprogram/subpages/poi/components/poi-card/index.wxml, miniprogram/subpages/poi/detail.js, miniprogram/subpages/poi/detail.wxml, miniprogram/subpages/poi/form.js, miniprogram/subpages/poi/form.wxml, miniprogram/subpages/poi/lib.js, miniprogram/services/poi.js, miniprogram/components/info-shell/index.js, miniprogram/components/location-field/index.js, miniprogram/components/location-card/index.wxml, miniprogram/compon/type-list/index.js, miniprogram/subpages/shop/classify.js, miniprogram/subpages/shop/classify.wxml, miniprogram/subpages/shop/picker.js, miniprogram/components/tab-manage/menu.js, docs/design/_mockups/07-poi/index.html, src/subpages/poi/index.tsx, src/subpages/poi/poi-detail/index.tsx, src/subpages/poi/poi-edit/index.tsx, src/subpages/poi/cert-from/index.tsx, src/subpages/poi/template-group-list/index.tsx, docs/design/_legacy/60-shop/shop-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab › 线下零售网络 › 铺位（菜单只对管理员显示）；页内再判，非管理员显示「仅企业管理员可用」。
> **② 主屏** —— `info-shell` 外壳：橙色自定义头 + 头卡 +「创建一个点位 / 商业体」+ 统计卡；底部图片 Tab「点位 / 商业体 / 管理」三个页签（「授权」按 A7 隐藏）。
> **③ 页面** —— 铺位分包只有四页：首页 `index`、列表 `list?kind=poi|pob`、详情 `detail?kind=`、表单 `form?kind=`；选择类型走公共 `compon/type-list`，分组走共用归类页 `subpages/shop/classify?kind=poiGroup|pobGroup`，关联门店走 `subpages/shop/picker`。
> **④ 现状** —— 界面图照当前原生小程序源码还原，示意数据，不是运行截图；只有第八节「授权」是原应用界面，供对照。原应用的缺陷与改法见第九节「重构调整」。原型文件：`docs/design/_mockups/07-poi/index.html`。结构见 [铺位 架构](poi-architecture.md)。

## 一 · 入口与位置

**铺位只有一个入口：管理菜单；建点、选类型、选门店都从首页往下走。**

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 铺位 | `subpages/poi/index` | 菜单组 `root: ['ADMIN']`；页内 `isAdmin()` 再判 |
| 首页 / 列表「创建一个点位 / 商业体」「新增X」 | 公共选择类型页 `compon/type-list/index?mode=pick&type=POI_TYPE_MANAGE/POB_TYPE_MANAGE` → `form?kind=poi/pob&type=`（内置类型与 `gotoUrl` 经 eventChannel 传） | — |
| 首页「企业全部点位数 / 商业体」、点位类型行 | `list?kind=poi/pob`（类型行带 `type`） | — |
| 点位 / 商业体基础 · 管理页签 | 类型管理 `compon/type-list/index?mode=manage&type=POI_TYPE_MANAGE/POB_TYPE_MANAGE`；分组 `subpages/shop/classify?kind=poiGroup/pobGroup`；标签 `pages/subpackage/tag/tag-list/index?type=POI_TAG/POB_TAG` | — |
| 点位小程序码 | `detail?kind=&id=`；只带 `scene` 时经 configs 换回参数 | — |

## 二 · 主屏 · 铺位首页 `subpages/poi/index`

**三个页签：点位、商业体是统计看板（同一骨架），「管理」是六个管理入口。**

![fig:ui-poi-01]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 头（`theme` 默认 `sub`，橙色 `#ff7007`），高取 10vh 与状态栏 + 胶囊行的较大值，左侧返回，无标题 | — |
| **头卡** | 白色图标 + 页签名 + 描述（点位「点位是开店的重要资源，在这里统一维护公司点位开发信息。」/ 商业体「商业体是点位基础主数据之一，在这里统一维护公司商业体开发信息。」）；无二维码 | 写死 |
| **创建一个X** | 白色条：图标 +「创建一个点位 / 商业体」；管理页签不显示头卡与此条 | — |
| **企业全部点位数 ›** | 居中大数字 +「个」；「本月新增点位 N 个」（商业体卡标题为「企业全部商业体」） | `total(kind)` 与 `createdTimeGte=本月1日` 的 total |
| **点位数据** | 三格：本月新增 · 年度新增 · 点位总数；无日期范围、数据指标标签与折线（B1） | 按 `createdTimeGte` 取 total（`pageSize=1`） |
| **商业体数据** | 三格：商业体总数 · 本月新增 · 活跃商业体数（无来源，固定「—」） | 同上 |
| **点位类型** | 分段 主点位 / DTC / O2O / 电商，下列该组类型行（图标 + 名称 + ›），超过 5 个显示「展开更多 / 收起」；空组「暂无该类点位类型」 | 本地常量 `POI_TYPE_TABS` |
| **X基础** | 2 列：点位类型 · 点位分组 · 点位标签（商业体同三项） | — |
| **最新动态** | `trends-feed`，右上「查看全部 ›」；加载中 / 失败可重试 | `footprints?type=LOG&targetType=VINCI_SC_POI / VINCI_SC_POB`，各页签各取一次 |
| **管理页签** | 六张独立白卡：点位类型管理 · 点位分组管理 · 点位标签管理 · 商业体类型管理 · 商业体分组管理 · 商业体标签管理，各带一行说明 | — |
| **底栏** | `info-shell` 底部图片 Tab 点位 / 商业体 / 管理，选中主色 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个点位 / 商业体 | `compon/type-list?mode=pick`（青色导航「选择类型」）→ `form?kind=&type=` |
| 企业全部 › / 类型行 | `list?kind=`；类型行带 `type`，列表预选并把导航标题改为类型名 |
| X基础 / 管理卡 | 类型管理、分组、标签三个落点见第一节 |
| 查看全部 | `compon/trends-list/index?targetType=VINCI_SC_POI / VINCI_SC_POB` |
| 下拉 | 重拉统计与动态 |

## 三 · 首页下滑、选择类型、首屏骨架

![fig:ui-poi-02]

{cols: 26% auto}

| 画面 | 表现（照源码） |
|---|---|
| 点位页签下滑 | 点位类型卡（分段 + 类型行）、点位基础 2 列、最新动态 |
| 选择类型 | `compon/type-list?mode=pick`，青色导航「选择类型」；内置四组（主点位 · DTC点位 · O2O点位 · 电商点位）带「系统」角标，三列宫格（图标 + 类型名）；其后接企业自定义类型；点类型进 `form?kind=poi&type=` |
| 首屏骨架 | 统计返回前大数字为灰色骨架块，本月新增与三格显示「—」，动态「加载中…」 |
| 回到页面 | 比对写操作版本号 `stamp`，有新增 / 修改 / 删除才静默刷新，保留旧数据 |

## 四 · 点位 / 商业体列表 · `list?kind=poi|pob`

**同一页面按 `kind` 换数据源与卡片字段（`poi-card` 组件）。**

![fig:ui-poi-03]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **导航栏** | 默认白底「点位列表 / 商业体列表」；带 `type` 时为类型名 | — |
| **分组格子** | `chart-options`「筛选类型 · 分组」；下方 3 列格子，选中主色底白字，可多选；无分组时整块不显示 | `catalogs?type=POI / POB` → `catalogId` |
| **筛选白卡** | `search-bar`「请输入名称」；「全部类型 ⌄」系统 Picker ｜「不限标签 ⌄」进 `compon/tag-picker?mode=flat` | `nameLike`、`type`、`tagCode` |
| **数量** | 「现有点位N家」/「现有商业体N家」；批量态右侧「全选 · 已选 N · 取消选择」 | — |
| **点位卡** | 现场图（通栏）、名称 + 橙色类型角标；「租金: 租期: 管理费: 递增: 是否建议直营:」；「堂食业绩预估: 外卖业绩预估:」；创建时间；实底标签（只显示本类标签） | `pois`，`sort=createdTime,desc` |
| **商业体卡** | 图片（有才显示）、名称 + 类型角标；「分组:」（无则「未分组」）；「创建人：」+ 创建时间；标签 | `pobs`；`metadata.owner / siteImg` 安全解析 |
| **底栏** | `bottom-bar` 工具栏「⊕ 新增点位 / 批量操作」（商业体为「新增商业体」） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 | `detail?kind=&id=` |
| 新增点位 | 同首页「创建一个点位」 |
| 批量操作 | 卡片前出圆形勾选，底栏换「编辑标签 / 回收 / 取消编辑」；未勾选「请勾选要批量操作的数据」 |
| 回收 | showModal「回收提示 / 确定要回收N条点位吗?」→「删除中...」→「删除成功」；部分失败「N 条删除失败」 |
| 编辑标签 | `tag-picker`（标题「编辑点位标签」，初值取首个勾选项）→ 逐条只替换本类标签写回，提示「操作成功」 |
| 下拉 / 触底 | 刷新 / 续拉；到底「没有更多了」 |

| 状态 | 表现 |
|---|---|
| 首屏加载 | 灰色卡片骨架 |
| 有筛选无结果 | `empty`「没有符合条件的点位」+「清除筛选」 |
| 企业无点位 | `empty`「还没有点位」+「创建一个点位」 |
| 加载失败 | `empty`「加载失败」+ 重试；续拉失败「加载失败，点击重试」 |

## 五 · 点位详情 · `detail?kind=poi`

**`info-shell` 青色头（`theme="brand"`），底部三个页签：点位 / 数据 / 设置；头卡带二维码与「···」。**

![fig:ui-poi-04]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **头卡** | 点位名、省 / 市 / 区（以「/」连接，无则「-」）、白色二维码（点开「点位码」浮层，可保存到相册）、「···」；只在点位页签显示 | `pois/{id}` |
| **点位数据 ›** | 员工数 · 客户数 · 群人数（大数字） | 员工数 = `wxStaffs + wxEmployees` 长度；客户 / 群人数取关联门店 `vinci_shop_rpt_fb_customer_stat`，无则「—」 |
| **点位位置** | `location-card`：静态地图 + 地址 + 省 / 市 / 区 +「导航」 | `location` |
| **点位标签 ›** | 实底标签；无标签「暂无标签」 | 本类 `tags` |
| **最新动态** | `trends-feed` +「查看全部 ›」 | `footprints?targetType=VINCI_SC_POI&targetId=id` |
| **数据页签** | 不显示头卡；「租赁信息」10 格（租金、租期、扣点、管理费、递增、楼层、使用面积、是否建议直营、堂食 / 外卖业绩预估）；「关联门店数据」：门店名 + 8 格（企微总客户数、流失总客户数、客户群人数、客户群总数、昨日 / 7日 / 30日新增、30日新增（飞冰））；未关联时「该点位未关联门店，关联后可查看客户与群数据」 | 点位字段；门店统计 |
| **设置页签** | 点位分组（系统 Picker，右侧当前分组名）· 点位标签（「未设置」或标签名）· 关联门店（「未关联」或门店名）· 创建时间；红色「解散此点位」 | — |
| **状态** | 加载骨架；失败「加载失败」+ 重试；不存在「点位不存在或已删除」 | — |

商业体详情 `detail?kind=pob` 同页：只有「商业体 / 设置」两个页签，无「商业体数据」卡，有图时多一张「商业体图片」卡；设置页签无关联门店，底部「解散此商业体」。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点位数据 › / 数据页签「门店数据 ›」 | `subpages/shop/shop-detail/index?id=shopId&tab=data`；未关联提示「该点位未关联门店」 |
| 点位标签 › / 设置 › 点位标签 | `compon/tag-picker?mode=flat` → 只替换本类标签 `PUT`，提示「操作成功」 |
| 设置 › 点位分组 | Picker 选完即保存，提示「修改分组成功」 |
| 设置 › 关联门店 | `subpages/shop/picker?kind=shop&mode=single` → 只写 `shopId`，提示「操作成功」 |
| 「···」 | 动作单「编辑 / 删除」；编辑进 `form?kind=&id=`，保存返回后刷新详情 |
| 解散此点位 / 删除 | showModal「确认删除此点位吗？ / 回收后相应点位将会永久丢失」，按钮「取消 / 确认回收」（红）→「删除成功」并返回；失败弹「删除失败」，留在详情 |
| 查看全部动态 | `compon/trends-list/index?targetType=VINCI_SC_POI&id=` |

## 六 · 点位表单与地图选点 · `form?kind=poi|pob`

**`nav-header` 青色头（标题「创建点位 / 编辑点位」，带 `title` 参数时用参数）+ `tabs`「点位 / 设置」+ 底部 `bottom-bar`「取消 / 创建」（编辑时「修改」）。**

![fig:ui-poi-05]

{cols: 22% 46% auto}

| 分区 | 字段（照源码顺序） | 说明 |
|---|---|---|
| 点位基本信息 | 点位名称*、地理位置*（`location-field`，右侧地图图标）、提示「经纬度将根据选择地址自动生成」、经度*、纬度*、楼层、使用面积（m²） | 输入框占位「请填写」；地址占位「请填写或点右侧地图选择」，手输写 `location.address` |
| 租赁信息 | 租金、租期、扣点、管理费、递增、堂食业绩预估、外卖业绩预估、是否建议直营（是 / 否 Picker）、现场图片*（1 张）、评估报告 | — |
| 点位属性 | 点位类型、点位分组、点位渠道（朋友推荐 / 门店广告 / 抖音 / 小红书 / 未知来源）、点位阶段（新点位 / 审核中 / 转点位） | 系统 Picker；类型由选择类型页的 `type` 预选 |
| 设置页签 | 点位标签（「未设置」或「、」连接的标签名）、关联门店*（「未关联」或门店名） | 标签进 `tag-picker`；关联门店进 `subpages/shop/picker?kind=shop&mode=single`，只存 `shopId` |
| 校验 | 依次：「请输入点位名称」「请查询地址信息」「请输入经度」「请输入纬度」「请上传现场图片」「请选择关联门店」 | 出错项标红，切到所在页签并滚动到该行，toast 提示 |
| 提交 | 成功「操作成功」；新建越过选择类型页后 `redirectTo` 新详情，编辑返回并通知详情刷新 | 提交中按钮 loading，防重复 |

![fig:ui-poi-06]

{cols: 26% auto}

| 步骤 / 状态 | 表现（照源码） |
|---|---|
| 点地图图标 | `wx.chooseLocation` 系统选点页（已有经纬度时以其为中心） |
| 选点完成 | 回填地址与经纬度；省 / 市 / 区先走后端逆地址解析，路径未定前按地址串拆出；直辖市的市名写「市辖区」；前端不持地图 key |
| 识别不出省市区 | toast「未能识别省市区，请核对地址」 |
| 未授权位置 | showModal「需要位置权限」，按钮「手动填写 / 去设置」（去设置 → `wx.openSetting`） |
| 取消选点 / 其他失败 | 取消无提示；其他失败 toast「地图选点不可用，请手动填写」 |
| 关联门店 | 统一门店选择页 `picker?kind=shop&mode=single`（标题「选择门店」，单选圈 + 名称 + 地址） |
| 商业体表单 `form?kind=pob` | 头「创建商业体」；商业体基本信息：商业体名称*、商业体激活码、地理位置* + 经纬度*、商业体图片*（最多 9 张）；商业体属性：商业体类型、商业体分组；设置页签只有商业体标签 |

## 七 · 点位 / 商业体分组 · `subpages/shop/classify?kind=poiGroup|pobGroup`

**与门店架构 / 分组 / 网格共用的归类页；点位分组只有一级，节点下挂点位。**

![fig:ui-poi-07]

{cols: 30% auto}

| 画面 / 操作 | 结果（照源码） |
|---|---|
| 一级 | 导航「点位分组」（商业体「商业体分组」）；分组行（图标 + 名称 + ›），不列默认分组；底部只有「添加分组」 |
| 进入分组 | 导航改为分组名；面包屑「全部 › 分组名」；「关联点位（N）」+ 点位行（名称 + 地址，点进详情）；底部「添加点位 / 更多管理」 |
| 添加分组 | 可编辑 showModal「添加分组」，占位「请输入分组名称」；空值「请输入分组名称」，同名「已存在同名分组」，成功「创建成功」 |
| 更多管理 | 动作单：编辑当前分组 · 移除点位（组内有点位才出现）· 删除该分组 |
| 编辑当前分组 | 可编辑 showModal「编辑分组」，成功「编辑成功」 |
| 删除该分组 | showModal「提示 / 请确认是否要删除该分组」→ `DELETE /catalogs/{id}`，「删除成功」后回上一级；组内点位回默认分组按 D16 由后端级联 |
| 移除点位 | 行首出勾选框，底部「取消 / 移除(N)」，成功「移除成功」（点位改回默认分组） |
| 添加点位 | `subpages/shop/picker?kind=poi&mode=multi`（「选择点位」）→「添加成功」；未选「请选择需要添加的点位」 |
| 空状态 | 一级「暂无分组」+「添加分组」；组内「暂无关联点位」；加载失败可重试 |

## 八 · 授权页签与授权表单（原应用，重构隐藏）

**新小程序按 A7 不提供「授权」页签与 `cert-from`；下图按同一组件层画出原应用界面，供对照。**

![fig:ui-poi-08]

{cols: 26% auto}

| 页面 | 原应用表现 |
|---|---|
| 授权页签 | 「创建一个授权」→ 模板管理 `template-list?type=CERT_TEMPLATE`；「企业全部授权数」= 门店网格 `GROUP_TAG` 标签数，点进门店节点 `group-tag-list`；「本月新增授权」显示的是点位总数；授权数据两格：授权总数 · 本月新增（写死 0）；日期 / 指标标签（新增授权 / 授权总数）+ 折线；最新动态 |
| 授权表单 `cert-from` | 商业体表单的副本：未传 `title` 时头部显示「编辑商业体」，页签「商业体 / 设置」，写商业体接口 |
| 新小程序 | 首页只有「点位 / 商业体 / 管理」三个页签；门店网格见 [门店 原型](../08-shop/shop-prototype.md) `classify?kind=grid` |

## 九 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页「本月新增点位」读不存在的 `new` 字段，恒 0 | 按 `createdTimeGte=本月1日` 的 `total` |
| 点位折线复用门店统计 `vinci_seller_shop_count_stat` | 按 B1 接口确定前隐藏折线 |
| 商业体「本月新增」写死 0；「授权」统计取网格标签数、「本月新增授权」显示点位总数 | 商业体按创建时间计算；授权按 A7 隐藏 |
| 商业体「活跃商业体数」无来源，显示 0 | 显示「—」，接口按 B1 |
| 三次 footprints 请求后到者覆盖，三个 Tab 动态相同 | 各 Tab 按自身 `targetType` 各取一次 |
| 日期范围「近7天 / 近30天 / 自定义」与数据指标切换不重新请求；「自定义」用 AtFloatLayout + AtCalendar | 随折线一起隐藏（B1） |
| 「商业体标签」url 末尾多一个 `"` | 去掉 |
| 创建经 `setBackInfo` 内存传参 | eventChannel（`openPage` 的 init） |
| 选择类型走 `compon/list/select-type-list?type=` | 公共 `compon/type-list?mode=pick`，内置类型带「系统」角标 |
| 类型管理走 `compon/list/template-list?type=POI_TYPE_MANAGE/POB_TYPE_MANAGE` | `compon/type-list?mode=manage&type=…` |
| 标签管理走 `tag-group-list?type=POI_TAG/POB_TAG` | `pages/subpackage/tag/tag-list/index?type=POI_TAG/POB_TAG` |
| 首页外壳为 taro-base `InfoPage`，底部 AtTabBar 四个页签 | 原生组件 `info-shell`，底部图片 Tab 三个页签 |
| 点位列表调不存在的 `poi.shopsCount` | 删除调用 |
| `poiType` 只过滤本地类型下拉 | 直接作为 `type` 查询并预选 |
| 商业体列表 `JSON.parse(metadata.owner / siteImg)` 遇脏数据整页报错 | 安全解析，失败按空 |
| 「点位数据 ›」跳 `shop-info?id=点位id` | 跳关联门店 `shop-detail?id=shopId&tab=data`；未关联提示 |
| 「数据」页签的企业子页签依赖从未赋值的 `sellerInfo`，页签条为空；下方企业数据组件与拉新指标多为 0 | 只保留租赁信息、业绩预估与关联门店客户 / 群指标卡 |
| 详情只列经度、纬度数字 | 位置卡 `location-card`（静态地图 + 导航） |
| 详情小程序码的 `scene` 解析被注释，扫码打不开 | 只带 `scene` 时经 configs 换回 `kind / id` |
| 详情设置页签只有分组、标签 | 增加关联门店（单选改 `shopId`）与创建时间 |
| 表单提交后一律 `navigateBack(2)` | 新建 `redirectTo` 详情；编辑返回 1 层并刷新详情 |
| 手输地址写进 `name` | 写 `location.address` |
| 关联门店存整门店 JSON 字符串 `shop` 再解析 `shopId` | 只存 `shopId`，提交时删去 `shop` |
| 腾讯位置服务 key 写在前端 | 前端不持 key；逆地址解析走后端代理（路径未定前按地址串拆省市区） |
| 点位 / 商业体 / 授权三套表单（授权为商业体副本） | 一个表单页 `form?kind=poi/pob`；授权按 A7 不做 |
| 分组删除调 `DELETE /bc/v1/tags/{pid}`（删错资源）；「编辑成员」写标签接口 | `DELETE /catalogs/{id}`；点位分组无成员，去掉该项 |
| 分组走 `template-group-list?type=POI/POB`，二级页 `navigateBack` 多级返回 | 共用归类页 `subpages/shop/classify?kind=poiGroup/pobGroup`，页内面包屑下钻 |
| 分组内对象查询无分页 | 正常分页 |
| 添加分组用 AtModal + 输入框 | 可编辑 showModal |
| 页内不判断职位 | 非管理员显示「仅企业管理员可用」 |
| 首页无骨架，数字先显示 0；每次 `onShow` 全部重拉 | 首屏骨架；回到页面有写操作才静默刷新，保留旧数据 |
| 首页「授权」页签照常显示，统计与创建都是借用 | 按 A7 隐藏「授权」页签（连带 `cert-from`） |
| 点位 / 商业体列表、详情、表单各是一套独立页面（`poi-list`/`pob-list`、`poi-detail`/`pob-detail`、`poi-edit`/`pob-from`） | 列表 `list?kind=`、详情 `detail?kind=`、表单 `form?kind=` 各一页 |
| 列表筛选用 taro-base `Filter`、底栏用 `Table` | `search-bar` + 系统 Picker + `tag-picker`；底栏 `bottom-bar` 工具栏 |
| 分组格子单选 | 保留「筛选类型 · 分组」外观，格子改为可多选 |
| 列表空状态只有「暂无数据」 | 筛选无结果「没有符合条件的点位」+ 清除筛选；企业无点位「还没有点位」+ 创建一个点位 |
| 详情编辑 / 删除动作面板打不开（InfoPage 不接 `openAction`），编辑入口实际不存在 | 头卡「···」动作单：编辑 → 表单（返回后刷新）· 删除 |
| 解散点位删除失败也提示「操作成功」并返回 | 成功「删除成功」并返回；失败弹「删除失败」，留在详情 |
| 详情最新动态按 `task_v2` 查 | 按 `VINCI_SC_POI` / `VINCI_SC_POB` + id |
| 表单校验只 toast，不定位到项 | 标红、切到所在页签并滚到该行；提交全程 loading |
| 关联门店进「单选列表」页 `radio-list?type=shop`（青色导航，CheckBox） | 统一门店选择页 `picker?kind=shop&mode=single` |
| 选点取消、位置未授权无处理；解析失败 `toast(new console.error())` | 未授权引导去设置或手动填写；识别不出省市区提示核对，保留经纬度 |
| 分组二级页标题仍是「点位分组」；动作面板写「移除门店」；默认分组可改可删 | 标题用分组名；文案「移除点位 / 商业体」；默认分组不在列表中，不可改不可删 |
| 「移除门店」在无点位时置灰仍显示 | 组内有点位才出现「移除点位」 |
| 添加分组空值以外不校验 | 同名提示「已存在同名分组」 |

## 十 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对。界面图照原生小程序源码还原，示意数据；第八节为原应用界面。逆地址解析的后端代理路径（`location-field` 的 `GEOCODER_PATH`）尚为空，运行时省 / 市 / 区由地址串拆出，可能识别不全。图标为示意（源码用 CDN 图片）。

## 十一 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A7 | [[待确认: 「授权」Tab 接 `/certs` 独立对象并新建授权表单，还是隐藏（连带网格列表、网格详情）。建议默认：隐藏（新源码已按默认隐藏）]] |
| C5 | [[待确认: 入口与页内统一叫「铺位」还是「点位」。建议默认：入口与首页标题叫「铺位」，对象仍叫「点位」「商业体」]] |
| B1 | [[待确认: 点位折线、商业体活跃数与折线接哪个统计接口。建议默认：接口确定前隐藏]] |
| D16 | [[待确认: 删除分组时「组内对象回默认分组」由前端逐个改还是后端级联。建议默认：后端级联]] |
| — | [[待确认: 逆地址解析后端代理路径与返回字段（`province / city / district / adcode`）]] |
| — | [[规划: 点位列表增加「地图模式」（原生 map 多标记，按分组着色）——原代码没有，本期不做]] |
