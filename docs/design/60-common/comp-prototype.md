---
title: 公共选择页与组件 原型
subtitle: 分包 compon 6 页：选择员工 · 选择标签 · 类型列表 · 类型详情与添加 · 分类列表 · 所有动态 · 两张组件板 · 8 组高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/compon/staff-picker/**, miniprogram/compon/tag-picker/**, miniprogram/compon/type-list/**, miniprogram/compon/type-form/**, miniprogram/compon/catalog-list/**, miniprogram/compon/trends-list/**, miniprogram/compon/_lib/util.js, miniprogram/utils/nav.js, miniprogram/behaviors/paged-list.js, miniprogram/components/*/index.js, docs/design/_mockups/60-common/index.html, src/compon/staff-select/index.tsx, src/compon/staff-select-list/index.tsx, taro-base/compon/tag-select/index.tsx, src/compon/tag/tag-select-list/index.tsx, src/compon/list/template-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, src/compon/add/template-tool/index.tsx, src/compon/add/template-tool/let.ts, src/compon/add/template-preview/index.tsx, src/compon/list/catalog-list/index.tsx, taro-base/compon/list/trends-list/index.tsx, src/components/BottomBtnGroup/index.tsx, docs/design/_legacy/01-components/comp-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 没有菜单入口，全部由业务页 `navigateTo` 打开（分包 `compon`）。系统导航栏青底白字（选择员工、选择标签、选择类型、所有动态）、白底黑字（类型列表管理模式、分类列表）；类型详情 / 添加类型为自定义导航 `nav-header`（品牌色）。
> **② 6 页** —— `staff-picker`（`variant=exec｜dispatch`）、`tag-picker`（`mode=tree｜flat`）、`type-list`（`mode=manage｜pick`）、`type-form`（`mode=view｜edit`）、`catalog-list`、`trends-list`。第一至六节照原生实现画。
> **③ 回传** —— 一律 eventChannel：打开方 `openPage(url, init)` 发 `init`，选择页 `emitBack` 回 `picked`，表单 / 分类页发 `saved`；标签战区层级在页内下钻 + 面包屑。
> **④ 与原版的差别** —— 原 12 页合并成 6 页，去掉全局变量回传与多层开页，修掉「失败也提示成功」等缺陷，见第八节。第七节两张组件板按设计令牌绘制，对应的原生组件名写在表里。
> **⑤ 性质** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/60-common/index.html`。结构见 [架构](comp-architecture.md)。

## 一 · 入口与位置

{cols: 26% 22% auto}

| 页面 | 导航 | 典型调用方 |
|---|---|---|
| `/compon/staff-picker/index?variant=exec` 选择员工 | 青底白字 | 任务新建 / 编辑、计划新建 / 编辑、巡检的「执行人员」；`init {value, range, task}`，回 `picked(formData)` |
| `/compon/staff-picker/index?variant=dispatch` | 青底白字 | 门店派发任务「执行配置」（可带 `shopId` / `shopName`）；当前源码中没有调用方 |
| `/compon/tag-picker/index?mode=tree&categoryCode=` 选择标签 | 青底白字，可下拉刷新；标题取 `?title=`，默认「选择标签」 | staff-picker 的战区标签（`SELLER_DEFINED`，可下钻）/ 分组标签（`GROUP_TAG`）；`init {selected}` |
| `/compon/tag-picker/index?mode=flat` | 同上 | 门店、商品、铺位、上下游、任务、素材等的「标签」字段；`init {selected, searchParams}`，回 `picked({list, kind})` |
| `/compon/type-list/index?mode=manage&type=` | 白底，标题「{模块名}类型列表」 | 各业务首页 / 列表「类型管理」；`type` 共 16 种模块；`init {extraGroups, basicForm, ruleForm}` |
| `/compon/type-list/index?mode=pick` | 青底白字，标题 `headTitle` 或「选择类型」 | 各业务「新增 X」先选类型；`init {extraGroups, gotoUrl}` |
| `/compon/type-form/index?mode=view&id=` | 自定义导航（品牌色）「类型详情」 | type-list 点类型；只传 `id`，预置类型经 `init.preset` 给整对象 |
| `/compon/type-form/index?mode=edit` | 自定义导航（品牌色）「添加类型」/「编辑类型」 | type-list「新增类型」、类型详情「编辑」；保存发 `saved` |
| `/compon/catalog-list/index?type=` 分类列表 | 白底，可下拉刷新 | type-list「新增分类」；预置分类经 `init.presets` 传入 |
| `/compon/trends-list/index?targetType=&id=` 所有动态 | 青底白字，可下拉刷新 | 门店 / 铺位 / 商品 / 上下游 / 任务详情等的「查看全部（动态）」 |

## 二 · 选择员工 · `compon/staff-picker`

![fig:ui-comp-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **任务执行方式\*** | 一行，点开 `wx.showActionSheet`：人员执行方式 / 门店执行方式（当前项带 ✓；调用方 `range` 不含 `shop` 时只有人员） | `targetType` STAFF / SHOP |
| **人员执行配置** | 按调用方 `range` 显示 通讯录、战区标签、分组标签、全部人员；有值「共N人」/「共N个标签」，否则灰色「请选择」；企业微信外通讯录置灰「仅企业微信可用」 | `staffList` `sellerDefinedTagList` `groupTagList` |
| **门店执行配置** | 「配置的门店列表」，有值「共N家」 | `shops` |
| **最终执行人员 / 门店** | 标题右侧「统计中…」/「预计 N 人」；头像 + `ww-open-data` 姓名，最多 5 个，超出「查看更多」；空时「暂未选择执行人员」/「暂未选择执行门店」 | `userStat`（防抖 300ms） |
| **底栏** | `bottom-bar`：取消 / 保存 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切执行方式 | 已有选择时先确认「切换后将清空已选」，确认后清空 |
| 通讯录 | `wx.qy.selectEnterpriseContact`（人员 + 部门，多选）后按 userid / 部门查员工并去重，覆盖已选并清空标签 |
| 战区 / 分组标签 | `openPage` 打开 tag-picker（`categoryCode=SELLER_DEFINED｜GROUP_TAG`，标题「选择战区标签 / 选择分组标签」），`picked.list` 回填；exec 版与通讯录、门店互斥 |
| 全部人员 | 拉全部员工，覆盖已选 |
| 配置的门店列表 | `openPage('/subpages/shop/picker?kind=shop&mode=multi&filter=area')`，回填门店 |
| 统计人数 | 调 `userStat`，owner 为当前员工，名称 / 时间取调用方任务的实际值 |
| 点头像 | 无标题确认「确定要删除员工X吗？」/「确定要删除门店X吗？」 |
| 保存 | `emitBack` 回 `picked(formData)` 并返回 |

### 查看更多与门店派发版

![fig:ui-comp-02]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 查看更多 | 自建整屏抽屉：每行红色减号、头像、姓名；底部通栏「关闭」 |
| 派发版 · 执行配置 | 门店\*（`/subpages/shop/picker?kind=shop&mode=single` 单选回填）、是否企业内派发\*（`picker` 是 / 否） |
| 派发版 · 是 | `task_mode=DISTRIBUTE`，显示人员执行配置四行；最终执行人员只在非空时显示 |
| 派发版 · 否 | `APPLICATION`，显示报名配置：门店大小\*（占位「例：150平米」）、价格方式\*（体验价 / 优惠价 / 团购价 / 常规价）、价格\*「请输入价格」元 |
| 派发版 · Picker | 是否派发绑 `task_mode`，价格方式绑 `pricingType` |
| 保存校验 | toast「请选择门店」「请选择是否企业内派发」「请选择门店大小」「请选择价格方式」「请输入有效价格」；派发时人数为 0 toast「员工查询失败请重新尝试」 |

## 三 · 选择标签 · `compon/tag-picker`

![fig:ui-comp-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **搜索条**（tree） | `search-bar`「请输入名称」+ 排序图标（`wx.showActionSheet`「按添加时间排序」，再点切升降序） | `nameLike` `sort` |
| **面包屑**（tree） | 下钻后「全部 › 华东战区 …」，点上级回退；导航标题随当前层名 | `path` |
| **行**（tree） | 勾选圈（选中青色实心）· 浅青标签图标 · 名称 · 箭头（仅战区可下钻）；20 条 / 页 | `tags` 分页，顶层 `onlyTop`，下钻 `parentId` |
| **已选卡**（flat） | 「已选」+ 选中标签块，空时「暂无已选择标签」 | — |
| **分组**（flat） | 按分类分组的标签块，选中青底白字；无分类归「未分组」放最后 | `tags` 全量，业务标签按 `type` 查询 |
| **底栏** | 已选灰色小块（带 ×）横滚 + 青色「确定 · N」（flat 为「完成 · N」） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点行（战区） | 同页下钻，已选跨层保留 |
| 点行（分组标签）/ 勾选圈 / 标签块 | 切换选中 |
| 确定 / 完成 | `emitBack` 回 `picked({list, kind})`，单级返回 |
| 无数据 | 「暂无标签」；搜索无结果「没有找到相关标签」；失败可重试 |

## 四 · 类型列表 · `compon/type-list`

![fig:ui-comp-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **manage 标题** | 「{模块名}类型列表」，如「门店类型列表」 | `type` |
| **新增分类** | 白卡「+ 新增分类」 | 打开 catalog-list，预置分组经 `init.presets` 传过去 |
| **分组** | 调用方 `extraGroups` 预置分组在前，再按自建分类，最后「未分类」；空组不显示 | `catalogs` + 各分类 `contents{status:PUBLISHED}` |
| **类型行** | 图标 + 名称 + 箭头；点行打开 type-form 预览（自建只传 `id`） | `body.logo` |
| **底栏** | `bottom-bar` 取消 / 新增类型 | 打开 type-form 编辑 |
| **pick 模式** | 青底导航；分组白卡 + 三列宫格（图标 + 名称）；系统预置分组格子右上角「系统」；置灰为待开放 | `extraGroups` + 自建 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点类型（pick） | 置灰的 toast「该类型待开放」；类型与调用方都没给路径 toast「未配置路径信息」；否则 `openPage(url&type=<id>, 类型对象)` 进创建页 |
| 子页保存 / 增删分类 | 子页发 `saved`，回到本页 `onShow` 时刷新 |
| 下拉刷新 | 重新拉分类与类型 |
| 全空 | 「暂无类型」（pick「暂无可用类型」） |

## 五 · 类型详情与添加类型 · `compon/type-form`

![fig:ui-comp-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **详情头部** | 图标、名称、「已启用」/「已停用」；可编辑的自建类型右侧「···」→ ActionSheet「删除」（红字） | `status` `disabled` |
| **类型 / 规则** | `tabs`；类型页签按调用方 `basicForm` 渲染只读表单（文本、图片、日期、选择…）+「其他配置」卡（`body.control_list`），全空「暂无配置信息」；规则页签按 `ruleForm` 列规则行，空「暂无规则」 | `init.basicForm` `init.ruleForm` |
| **详情底栏** | 取消 / 编辑（预置或禁用时置灰） | 打开 type-form 编辑 |
| **基本信息**（edit） | 类型名称\*（≤6 字）、类型图标\*（`popup`「类型图标」宫格）、类型分类（`picker`，含「未分类」）；设备类型多「巡检模板\*」（选设备巡检模板列表） | `title` `body.logo` `catalogs` |
| **控件配置**（edit） | 「控件配置」标题卡 + 每个控件一张卡：标题输入（占位「请输入控件标题」）+ 说明；⊖ 属性名；上 / 下移（到头变灰）；灰色「设置」 | `body.control_list` |
| **新增控件**（edit） | 虚线按钮，打开 `popup`「控件库」：20 种，只开放文本、图片 | `controls.js` |
| **编辑底栏** | 取消 / 保存（新建与编辑同名），提交中转圈 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 详情 · 删除 | 先确认「确定要删除类型「X」吗？」→ `PUT status:TRASHED` → toast「删除成功」，发 `saved` 后返回 |
| 设置 / 未开放控件 | toast「该功能开发中」/「功能待开放」 |
| 删除控件 | 只剩一个时 toast「至少保留一项」 |
| 新增控件 | 有未命名控件先 toast「请输入控件标题」 |
| 保存 | 校验 toast「请输入类型名称」「请选择类型图标」「请选择巡检模板」「请输入控件标题」；成功 toast「创建成功 / 修改成功」，发 `saved` 立即返回；失败由请求层提示 |
| 直接打开缺参数 | 1.5 秒后「未找到该类型」，不无限转圈 |

## 六 · 分类列表与所有动态

![fig:ui-comp-06]

### 分类列表 · `compon/catalog-list?type=`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 顶部 | 页内灰字说明「左滑回收」 |
| 列表 | 预置分类在前，标「预置」只读；自建分类 20 条 / 页（`paged-list`）；缩略图 + 名称；下拉刷新、触底加载 |
| 点行 | `wx.showModal` 可编辑输入「编辑分类」；预置项 toast「无权限操作」 |
| 左滑「回收」 | 确认（标题「提醒」）「确定要删除X分类吗?」；预置项 toast「无权限删除」 |
| 新增分类 | 底栏 `bottom-bar` 取消 / 新增分类 → 输入弹窗「添加分类」，名称为空 toast「请输入分类名称」 |
| 结果 | 接口成功才 toast「新增成功 / 修改成功 / 删除成功」并发 `saved` |

### 所有动态 · `compon/trends-list`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 分组 | 年 → 月 → 日；日期列显示「今天」或周几；每天最多 20 条 |
| 条目 | 绿色对勾 + 对象名称（按 `target_dto` / `params` / `result` / `metada` 逐个取 name、realName、nickName，都取不到「未查询到相关信息」）；操作人（企业微信内 `ww-open-data`）+ 动作 + 子对象名；时间 HH:MM |
| 点条目 | 只有计划（`plan-detail`）/ 任务（`task-detail`）条目带箭头可点 |
| 数据 | `footprints{type:LOG, targetType, targetId}` 20 条 / 页 |
| 空 / 失败 | 「暂无相关动态信息」；失败可重试，翻页失败「加载失败，点击重试」 |

## 七 · 重构后 · 组件板

**两张板按设计令牌绘制（主色 `#13c2c2`、底部按钮栏 `#4ed1d1`、列表行高 50、卡片圆角 12），图上的名称是设计分类名；原生实现的组件在 `miniprogram/components/`，对应关系见下表，台账见 [架构第五节](comp-architecture.md)。**

![fig:ui-comp-07]

{cols: 24% auto}

| 板上分类 | 原生实现 |
|---|---|
| `list-item` / `list` / `kv` | `cell`（title / note / extra / arrow / icon / required）、`form-item`（表单行，label + 插槽，可竖排）；键值详情由各页自写 |
| `check-list` | 无独立组件，勾选圈由各选择页自写（如 tag-picker） |
| `fb-card` / `doc-header` | `card`（白底圆角，标题 + extra 插槽，可 `link`）；页内说明由各页自写 |
| `tag` / `button` | 无独立组件，用全局样式 |
| `bottom-btn-group` | `bottom-bar`：`variant=button` 取消 / 确定，`loading` 时「提交中…」且禁用；`variant=tool` 列表页「⊕ 新增 / 批量操作」与多项批量态 |
| `search-filter` | `search-bar`（输入防抖 300ms，确认键立即触发，可在插槽放排序按钮）+ `wx.showActionSheet` 排序 |
| `chips` / `filter` / `seg` | `filter-grid`（筛选类型 + 分组格子）、`tabs`（顶部页签，可横滚、吸顶）、`chart-options`（tags / 下拉） |
| `empty` / `paged-list` | `empty`（`type=empty｜error`，可带操作按钮）；`behaviors/paged-list`（`list / loading / finished / empty / error`，`reload` / `loadMore`） |

![fig:ui-comp-08]

{cols: 24% auto}

| 板上分类 | 原生实现 |
|---|---|
| `action-sheet` | `wx.showActionSheet`，当前项用「✓」或「↑ / ↓」标在文字里 |
| `modal` / `toast` | `wx.showModal`（含 `editable` 输入）、`input-modal`（分组 / 门店分类的输入弹窗）、`utils/util` 的 `toast` / `confirm` |
| `bottom-popup` | `popup`（标题 + 关闭 + 内容插槽，点遮罩关闭），如切换看板、类型图标、控件库 |
| `image-upload` | `image-upload`：`value` URL 数组 + `max`，选图即逐张上传 |
| `grid-checked` / `stage` | `filter-grid`；进度段无独立组件 |
| `icon-selector` | type-form 内 `popup`「类型图标」宫格 |
| `chart-options` / `ec-chart` | `chart-options`；`line-chart`（canvas 2d 折线 / 柱状，替代 echarts，无第三方包） |
| `rank` | 数据 Tab `rank-list`（名次 + 比例条 + 数值，前三名金底） |
| `info-page` | `info-shell`：品牌色自定义头 + 头卡（小程序码、「…」）+「创建一个 X」+ 内容插槽 + 底部图片 Tab |
| 其它 | `nav-header`（自定义导航，`theme=brand｜white｜sub`）、`swipe-action`（左滑操作）、`menu-group`（菜单分组）、`location-field` / `location-card`（地址选点 / 位置卡） |

## 八 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 12 个页面：staff-select / staff-selectTwo、tag-select / tag-select-list、template-list / select-type-list、template-preview / template-tool 各两套 | 合并成 6 页：staff-picker（`variant=exec｜dispatch`）、tag-picker（`mode=tree｜flat`）、type-list（`mode=manage｜pick`）、type-form（`mode=view｜edit`）、catalog-list、trends-list |
| 导航栏青底白字、白底黑字、自绘顶栏三种混用；自绘顶栏的「完成」「...」压在胶囊上 | 系统导航栏（管理类型列表、分类列表白底，其余青底白字），类型详情 / 添加类型为自定义导航（品牌色）；「完成」挪到底栏，「···」挪进详情头部 |
| staff-select 切执行方式直接清空，不提示 | 与原值不同时先提示「切换后将清空已选」 |
| 派发版门店经 search-city 加全局变量回填 | 门店 picker `/subpages/shop/picker?kind=shop&mode=single`，用 `picked` 回填 |
| 类型预览删除不确认 | 先确认再删除 |
| 预览页由上一页传整个对象（`BaseData`） | 只收 `id`，自己 `GET contents/{id}` |
| 回传三种机制混用：eventChannel、模块级 `main_form`（setBackInfo / getBackInfo）、`onShow` 读全局 | 一律 eventChannel：`init` 入，`picked` / `saved` 出 |
| tag-select、shop-select 每深一级开一页，`navigateBack({delta: level})` | 页内下钻 + 面包屑，单级返回 |
| 模块级变量（`txl`、`levelData`、`pageConfig`）跨页面实例共享 | 放页面 data；分页用 `behaviors/paged-list` |
| 选择员工人数统计伪造 `owner` / `name` / 时间 | 用当前员工与表单实际值 |
| 企业微信外点通讯录直接报错 | 置灰，显示「仅企业微信可用」 |
| 派发版 Picker 绑错 `priority` | 绑 `task_mode` / `pricingType` |
| 浮层版员工选择从不回传结果 | 不做浮层，改开 staff-picker |
| 平铺标签把 `categoryCode` 改名 `type` 查询；无分类标签报错 | 保留改名 `type`（V3 实测：接口按 `categoryCode` 过滤业务标签类型恒返回 0 条）；无分类归「未分组」 |
| 类型预览 `onShow` 注册并无条件 `JSON.parse(body)` | 收 `id` 自取；字符串才 parse |
| 类型编辑「规则」栏是空壳；保存 1 秒后写全局 `reload` | 编辑态不显示；`saved` 立即返回 |
| 分类失败也提示成功 | 成功才提示 |
| 动态任何条目都进计划详情 | 只有计划 / 任务类可点，分别进 `plan-detail` / `task-detail` |
| staff-select 进页始终从「人员执行方式」开始 | 按传入的 `targetType` 回显 |
| 最终执行人员 / 门店为空时 Empty「暂无数据」 | 「暂未选择执行人员」/「暂未选择执行门店」；标题右侧显示「统计中… / 预计 N 人」 |
| 查看更多用 AtDrawer；底栏用 BottomBtnGroup | 自建整屏抽屉；底栏用 `bottom-bar` |
| 战区 / 分组标签经 `setBackInfo("TagSelectList")` 传已选，`useDidShow` 读全局回填 | `openPage` 打开 tag-picker，`init.selected` 传入、`picked.list` 回填 |
| tag-select 用 Filter 组件，搜索无结果只有 Empty | `search-bar` + 排序按钮；无结果「没有找到相关标签」 |
| select-type-list 选中后 `setBackInfo("typeDetail")` 再跳创建页 | `openPage(url&type=<id>, 类型对象)`，经 `init` 交给创建页 |
| 类型列表返回时 `onShow` 读全局 `reload` | 子页发 `saved` 标记，回到本页 `onShow` 时才刷新 |
| 类型预览自绘青色顶栏无标题，页签用 AtTabs；图标与控件库用 AtFloatLayout | 系统导航「类型详情」/「添加类型」/「编辑类型」；`tabs` 与 `popup` |
| 预览页缺参数时一直加载 | 1.5 秒后显示「未找到该类型」 |
| 分类编辑 / 添加用 AtModal + 输入框；顶部 DocHeader；列表 AtListItem | `wx.showModal({editable})`；页内说明「左滑回收」；预置分类标「预置」 |
| 动态操作人用 contactPlugin 显示 | 企业微信内 `ww-open-data`，否则显示账号名 |

## 九 · 与实际运行的差距

第一至六节按原生源码（`miniprogram/compon/**` 的 WXML、WXSS、JS、JSON）还原，尚未与企业微信中的实际运行逐屏核对。`staff-picker?variant=dispatch` 在当前源码中没有调用方（门店派发任务入口未接），派发版只能按源码核对。通讯录选择与 `ww-open-data` 姓名只能在企业微信真机或开发者工具企业微信模式验证。

## 十 · 待确认与规划

本节点没有待确认的产品口径。原有问题已按重构原则定案：非企业微信下通讯录置灰，不做批量工具模式，规则栏只读展示调用方的配置。

- [[规划: 重构版完成后取 6 个选择页在企业微信内的运行截图，补第九节]]
- [[规划: 选择页按调用量顺序做：tag-picker → trends-list → type-list → type-form / catalog-list → staff-picker]]
