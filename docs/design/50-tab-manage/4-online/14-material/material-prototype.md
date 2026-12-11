---
title: 素材 原型
subtitle: 素材门户 · 素材列表 · 素材表单（附件 / 内容块 / 选品）· 素材详情（三种视图）· 内容库 · 门店成员 · 频道 · 分组 · 9 组 33 屏高保真原型（照原生源码还原当前界面）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-manage/menu.js, miniprogram/subpages/content/index.js, miniprogram/subpages/content/index.wxml, miniprogram/subpages/content/material-list.js, miniprogram/subpages/content/material-form.js, miniprogram/subpages/content/material-detail.js, miniprogram/subpages/content/space-list.js, miniprogram/subpages/content/space-detail.js, miniprogram/subpages/content/space-form.js, miniprogram/subpages/content/staff-list.js, miniprogram/subpages/content/picker.js, miniprogram/subpages/content/product-picker.js, miniprogram/subpages/content/channel-list.js, miniprogram/subpages/content/channel-node.js, miniprogram/subpages/content/channel-form.js, miniprogram/subpages/content/group-manage.js, miniprogram/subpages/content/components/*, miniprogram/subpages/content/utils/const.js, miniprogram/subpages/content/utils/helper.js, miniprogram/services/content.js, miniprogram/compon/type-list/index.js, docs/design/_mockups/14-material/index.html, src/subpages/source/*/index.tsx, src/subpages/content/*/index.tsx, src/subpages/channel/*/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab › 线上客户网络 › 素材（仅 `ADMIN`）→ `subpages/content/index`。
> **② 主屏** —— 素材门户（同门店首页）：`info-shell` 橙色头（标题「素材」+ 返回）+ 头卡 + 白卡「创建一个内容库 / 素材 / 频道 ›」+ 统计卡；底部图标页签「内容库 / 素材 / 频道 / 管理」。
> **③ 页面** —— 全部在分包 `subpages/content`：素材列表 `material-list`、素材表单 `material-form`（`form=attach / block / product`）、素材详情 `material-detail`（`view=moments / blocks / video`）、内容库列表 / 详情 / 表单 `space-list / space-detail / space-form`、门店成员 `staff-list`、通用选择 `picker?kind=`、选品 `product-picker`、频道 `channel-list / channel-node / channel-form`、分组 `group-manage?kind=`。
> **④ 统计** —— 本月新增、活跃客户数、三张折线没有统计接口（B1），数字位显示「—」，折线不显示；总数取列表 `total`。
> **⑤ 现状** —— 高保真原型，照原生源码还原当前界面，示意数据，不是运行截图。与原 Taro 版的差别写在第十一节「重构调整」。原型文件：`docs/design/_mockups/14-material/index.html`。结构见 [素材 架构](material-architecture.md)。

## 一 · 入口与位置

{cols: 30% 40% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线上客户网络 › 素材 | `subpages/content/index` | 菜单 `root: ['ADMIN']`（`components/tab-manage/menu.js`）；各页页内判 `ADMIN`，否则「仅企业管理员可用」（A47） |
| 门户「创建一个内容库」/ 内容库列表「+ 新增内容库」 | 公共选择类型页 `/compon/type-list/index?mode=pick&type=CONTENT_TYPE_MANAGE` → `space-form?typeId&typeTitle` | 门户创建成功后进 `space-list` |
| 门户「创建一个素材」/ 素材列表「+ 新增素材」 | `type-list?mode=pick&type=FILE_TYPETWO_MANAGE` → `material-form?form=attach|block&typeId` | 选视频号不进表单（A12） |
| 门户「创建一个频道」 | `channel-form`，保存后进 `channel-list` | — |
| 企业全部内容库 › / 内容库类型行 | `space-list`（类型行带 `type`、`title`） | — |
| 企业全部素材数 / 常用素材类型行 | `material-list`（类型行带 `type`、`name`） | — |
| 企业全部频道数 › | `channel-list` | — |
| 管理页签七项 | 类型管理 `type-list?mode=manage`；分组 `group-manage?kind=space|material|channel`；标签 `/pages/subpackage/tag/tag-list/index?type=CONTENT_TAG|MATERIALG_TAG` | — |

## 二 · 主屏 · 素材门户 `subpages/content/index`

**四个页签：内容库、素材、频道三个是统计看板，「管理」是七个管理入口。**

![fig:ui-material-01]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **自定义头 / 头卡** | `info-shell`（theme=sub）：橙色 `#ff7007` 头「素材」带返回；头卡为图标 + 页签名 + 描述（「通过内容库把内容素材更好的组织起来。」/「一站式创建和管理不同类型的内容素材。」/「通过频道作为内容的输出窗口」）；管理页签不显示头卡与创建行 | 写死 |
| **创建一个X** | 白卡「创建一个内容库 / 素材 / 频道 ›」 | — |
| **企业全部内容库 ›** | 总数 +「个」；「共有内容素材N个」 | `countSpaces` / `countMaterials`，均取列表 `total` |
| **内容库类型** | 系统类型「图片库 / 知识库」+ 企业自定义类型，默认 3 行，多于 3 个显示「展开更多 / 收起」；加载中「加载中…」，无类型 `empty` | `listCustomTypes('CONTENT_TYPE_MANAGE')` |
| **内容库数据** | 灰底两格：内容库总数 · 本月新增「—」；无日期 / 指标 / 折线 | B1 |
| **最新动态** | 「查看全部 ›」+ `trends-feed`，只在内容库页签；失败可重试 | `listFootprints('VINCI_CC_SPACE', 20)` |
| **素材页签** | 单层卡片「企业全部素材数 ›」；常用素材类型分段「文案 / AI / 知识 / 场景 / 文件 / 模板」（名称截两字）+ 类型行（默认 3 行 + 展开更多）；素材数据两格：素材总数 · 本月新增「—」 | 类型表 `SOURCE_TYPES`（`utils/const.js`） |
| **频道页签** | 企业全部频道数 ›；频道数据三格：频道总数 · 本月新增「—」· 活跃客户数「—」 | `listCatalogs('CONTENT_CHANNEL_MANAGE').total` |
| **管理页签** | 内容库类型管理 · 内容库分组管理 · 内容库标签管理 · 素材类型管理 · 素材分组管理 · 素材标签管理 · 频道分组管理，各带一行描述 | — |
| **底栏** | `info-shell` 图标页签 内容库 / 素材 / 频道 / 管理（未选 / 选中两套图片图标） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切页签 | 回到页顶；各页签内容独立 |
| 查看全部 | `/compon/trends-list/index?targetType=VINCI_CC_SPACE` |
| 返回页面（`onShow`） | 重拉三个总数与动态；下拉刷新另重拉内容库类型 |
| 创建一个X | 选类型 → 表单，保存回传 `saved` 后进对应列表 |

## 三 · 素材列表 · `material-list`

**原生导航「素材（N）」，N 为列表总数（从类型行进时为「类型名（N）」），分组宫格 + 白卡搜索 + 类型 / 标签筛选，分页加载。**

![fig:ui-material-02]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **分组宫格** | `catalog-grid`：「筛选类型」+「分组」；3 列宫格单选；加载中骨架，无分组「暂无分组」 | `listCatalogs('FILE_GROUP_MANAGE')` |
| **筛选** | 一张白卡 `.lf-box`：灰底搜索框 `search-bar variant=filter`「请输入名称」；下行「全部类型 ⌄」系统 picker ｜「不限标签 ⌄」进标签选择（多选显示「X等N个标签」），已筛选时变主色 | 类型进请求参数 |
| **数量** | 写在导航标题「素材（N）」，无单独计数行 | `total` |
| **素材卡** | `material-card`：左封面（无封面取首张图片附件，再无用默认图）；标题 + 类型角标；标签；描述（无则「暂无描述」）；「创建人：」+ 时间；底部灰底按钮「···」· 预览 · 编辑 | `listMaterials` |
| **底栏** | `bottom-bar variant=tool` 图标栏「⊕ 新增素材 / 批量操作」 | — |
| **空 / 失败** | 无筛选「还没有素材」+「创建素材」；有筛选「没有符合条件的素材」+「清除筛选」；失败「加载失败」+「重新加载」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡片 / 预览 | `material-detail?id&view=`，`view` 由 `routeForContent` 定：附件型 `moments`、内容块型 `blocks`、视频号 `video` |
| 编辑 | `material-form?id&form=`：附件型 `attach`、内容块型 `block`、选品 `product`；视频号无表单，进详情；保存后刷新列表 |
| 「···」 | 动作面板只有红色「回收」→ showModal「确认回收此素材？ / 删除后素材将会删除」「取消 / 确认回收」→「操作成功」 |
| 批量操作 | 勾选模式（卡片前圆形勾选、去掉卡片按钮），图标底栏「编辑标签 / 回收 / 取消编辑」；未勾选「请勾选要批量操作的数据」 |
| 编辑标签 | 确认「编辑标签提示 / 确定要编辑N条素材标签吗?」→ 选标签一次（预选第一条的标签）→ 批量写回「编辑标签成功」 |
| 回收 | 确认「回收提示 / 确定要回收N条素材吗?」→「回收成功」 |
| 无数据 / 失败 | `empty`；失败「加载失败」+「重试」；到底「没有更多了」 |

## 四 · 创建素材 · 选择类型与附件型表单 `material-form?form=attach`

![fig:ui-material-03]

{cols: 22% 46% auto}

| 区域 | 画的是什么（照源码） | 说明 |
|---|---|---|
| **选择类型** | 公共选择类型页 `type-list`，标题「选择类型」；六组宫格：文案（8）· AI（4）· 知识内容（4）· 场景二维码（3）· 文件素材（4）· 模板（4），其后接企业自定义类型 | 类型表 `SOURCE_TYPES`；附件型 = 文案 · AI · 文件 · 模板 · 门店号码 · 渠道码 |
| **头部** | 自定义导航 `nav-header theme=brand`（品牌色）「创建素材」（编辑时「编辑素材」）+ `tabs`「素材 / 设置」（吸顶在导航下） | — |
| **基本信息** | 标题 *（「请输入文案标题」）、简介「素材简介：描述素材的场景等信息」、封面（1 张）、关联门店（「请选择」）、分组（「请选择」） | 提示词 `AI_TSC` 隐藏关联门店与分组；指定企业另有绑定商品 / 商品分类 / 创建人昵称（C3） |
| **内容信息** | `attachment-editor`：文本框「可发送产品、活动、节日关怀等信息」≤500 字；附件排在「+」前，最多 9 个；只有文本时「+」旁写「添加图片等附件」 | 无「AI助手」入口 |
| **添加附件浮层** | 图片 · 视频 · 网页 · 小程序 +「取消」；网页 / 小程序在浮层内录入（图片、名称、链接 / APPID、简介）；视频 ≤60 秒 | 点已有附件：「预览 / 修改」+「删除」 |
| **选择器** | 关联门店 → `/subpages/shop/picker?kind=shop&mode=single`；分组 → `picker?kind=group&catalogType=FILE_GROUP_MANAGE&mode=single` | 事件通道回传 |
| **底栏** | `bottom-bar`「取消 / 保存」（新建、编辑同一文案） | — |
| **校验与提交** | 只校验「请输入文案标题」；成功「创建成功 / 保存成功」，0.8 秒后回传 `saved` 并返回 | 失败由请求层提示 |

## 五 · 内容块型表单、设置页签、选品素材

![fig:ui-material-04]

{cols: 22% auto}

| 页面 | 说明（照源码） |
|---|---|
| `form=block`（专题 / 知识 / 公告 / 话术 / 点评码 / 自定义类型） | 同样的品牌色自定义导航与「素材 / 设置」页签；标题旁可点选图标（`icon-popup`「素材图标」）；标题「请输入素材标题」、简介「素材简介：描述素材库的场景等信息」；封面、关联门店、分组；「内容信息」下若干「内容块」卡：右侧「请编辑内容块名称」（弹输入框），内嵌 `block-editor`（每项可上移 / 下移 / 删除，类型行「大图 / 文字 / 视频 / 更多」，更多浮层「+小图 / +位置」）；多于一块时「删除内容块」；底部「新增内容块」；校验「请输入素材名称」 |
| 设置页签 | 只有「素材标签」一行，未选「未设置」；进标签选择（`MATERIALG_TAG`） |
| `form=product`（选品，仅编辑） | 无页签；标题、简介、封面、绑定商品（`product-picker?mode=bind`）；底栏多「预览」：保存后转到详情 |

## 六 · 素材详情 · `material-detail`

![fig:ui-material-05]

{cols: 26% auto}

| 视图 | 说明（照源码） |
|---|---|
| `view=moments`（附件型 / 选品） | 白色原生导航，标题 = 素材名；头像 + 创建人（`ww-open-data`）+ 创建时间；正文、九宫格图片（点开预览）、视频、网页卡（点复制链接）、小程序卡；全空「暂无内容」 |
| `view=blocks`（内容块型） | 白色原生导航；封面横幅；标题、简介、创建人、修改时间；分隔线；内容块名称做横向锚点，滚动时高亮当前块；每块用 `block-preview` 渲染 |
| `view=video`（视频号） | 导航「视频号素材」；视频号ID *、视频号链接，两项都是禁用输入框；无底栏 |
| 通用 | 只收 `id`、页内 `getContent` 取数；失败「加载失败」+ 重试；可转发小程序卡片 |

## 七 · 内容库列表与详情 · `space-list` / `space-detail`

![fig:ui-material-06]

{cols: 18% 46% auto}

| 区域 | 画的是什么（照源码） | 数据 |
|---|---|---|
| **内容库列表** | 原生导航「内容库（N）」（从类型行进时为「类型名（N）」）；`catalog-grid` 分组宫格（加载中骨架）；白卡 `.lf-box`：灰底搜索「请输入名称」+ 全部类型 / 不限标签；图标底栏「⊕ 新增内容库 / 批量操作」；空「还没有内容库」+「创建内容库」/ 有筛选「没有符合条件的内容库」+「清除筛选」/「加载失败」+「重新加载」 | `listSpaces`；分组 `CONTENT_GROUP_MANAGE` |
| **内容库卡** | 通栏封面；标题 + 类型角标；简介；修改日期 + 首个分组；标签；右侧「浏览数」；底部灰底按钮「···」· 编辑 | 浏览数 = `metadata.viewNumber` |
| **详情头** | `portal-head` 青色 `#13c2c2` 自定义导航（标题 = 内容库名，右侧「···」）；内容库页签显示信息头：封面图标、标题 + 类型角标、简介、右侧二维码 | `getSpace` |
| **内容库页签** | 内容库看板（素材数 · 成员数）；内容库标签卡（点进标签选择，无则「暂无标签」）；最新动态 +「查看全部」 | 动态 `VINCI_SC_SPACE` |
| **素材页签** | 分组宫格（内容库分组）；「现有内容素材N个」；素材卡带类型角标；右下圆形「+」 | 素材取自内容库 `metadata.contents` |
| **底栏** | `portal-tabbar` 内容库 / 素材 / 设置 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 详情「···」 | 动作面板「编辑 / 删除」；编辑 → `space-form?id`；删除确认「确认删除此内容库？ / 删除后此内容库将会永久失效」「取消 / 确认删除」→「操作成功」1 秒后返回 |
| 列表「···」 | 动作面板只有红色「删除」，同上确认后刷新 |
| 二维码 | `qrcode-popup`「内容库码」，可「保存到相册」 |
| 右下「+」 | `picker?kind=material&mode=multi`（预选已有素材），「完成」回传后写回内容库「保存成功」 |
| 点素材卡 | 同素材列表，`routeForContent` 分流到 `material-detail` |
| 列表批量 | 图标底栏 编辑标签（只开一次标签页）/ 回收（`spaces_batch_delete`）/ 取消编辑 |

## 八 · 内容库设置、创建内容库、门店成员、选择素材

![fig:ui-material-07]

{cols: 22% auto}

| 页面 | 说明（照源码） |
|---|---|
| 详情 · 设置页签 | 无信息头；`staff-grid` 成员宫格（头像 + 昵称 + 管理员 / 店员标签）+「+」，有成员时多一个「−」；「门店成员 N人 ›」；内容库分组（无则「设置内容库内分组更好管理素材」）；内容库标签（无则「设置内容库标签更好细分内容库」） |
| (+) / (−) | (+) 调企业微信选人（预选已有成员），管理员只保留仍在成员里的；(−) 进 `staff-list?id&remove=1` 勾选移除 |
| 内容库分组 | `picker?kind=group&catalogType=CONTENT_GROUP_MANAGE&mode=single` →「修改分组成功」 |
| `space-form` | 自定义导航（品牌色）「创建内容库 / 编辑内容库」；`tabs`「内容库 / 设置」；标题 *「请输入内容库标题」（旁可选图标，「内容库图标」浮层）、简介「内容库简介：描述内容库的场景等信息」、封面、分组；设置页签：成员宫格 + 门店成员（`staff-list?local=1` 本页编辑）、内容库标签；底栏「取消 / 保存」 |
| `staff-list` | 青色原生导航「门店成员」；每行头像、昵称、`@管理员` / `@店员`、「设为管理」开关（即时保存）；底栏「删除成员 / 新增成员」，删除态行首出勾选、底栏「取消 / 确认移除」；表单内编辑时底栏「新增成员 / 删除成员 / 完成」；无成员「暂无成员」 |
| `picker?kind=material` | 自定义导航（品牌色）「选择素材」；`search-bar`「请输入素材名称」；行首圆形勾选（`.g-check`，单选为 `.g-radio`）、封面、标题 + 类型角标、描述；点「确定」时若取消了原有素材先确认「移除 N 个素材？ / 移除后，该素材将不会展示」；底栏「取消 / 确定（N）」 |

## 九 · 频道 · `channel-list` / `channel-node` / `channel-form`

![fig:ui-material-08]

{cols: 22% auto}

| 页面 / 操作 | 说明（照源码） |
|---|---|
| 频道列表 | 原生导航「频道列表」；「现有频道N个」；按频道分组（`CHANNEL_GROUPING_MANAGE`）列出组名 + 数量，可折叠，组内频道行（图标、名称、「系统」角标、描述），再列「未分组」；底栏「频道分组 / 添加频道」 |
| 首次为空 | 自动创建「飞冰星图」分组与 13 个系统频道（热销商品、高佣商品、低价商品…最新资讯两个）；本地锁 + 写前复查防重复 |
| 点频道 | `channel-node?id`；视频类频道提示「视频频道暂不支持查看分组内容」后返回 |
| 频道节点 | 原生导航 = 频道名；头部图标、名称 +「系统」/「商品」角标、描述；面包屑逐级下钻（页内，不开新页）；「子频道 n」列表；「关联内容 n」素材卡（灰底按钮「···」移除内容 · 预览 · 编辑，编辑按素材类型进表单）；底栏「更多管理 / 添加子频道 / 添加内容」（商品频道「添加商品」→ `product-picker?mode=channel`） |
| 添加子频道 | 输入框「新增子频道」→「创建成功」 |
| 更多管理 | 编辑当前频道（子级为「重命名当前频道」）· 移除内容 · 删除该频道；系统频道编辑 / 删除提示「系统频道不可修改」；删除前确认，并从所在分组摘除 |
| `channel-form` | 自定义导航（品牌色）「创建频道」（带 id「编辑频道」）；标题 *「请输入频道标题」、简介「频道简介：描述频道的场景概要」、设置封面、设置频道ID「请输入频道ID」；底栏「取消 / 保存」；编辑走更新接口；系统频道进入即提示返回 |

## 十 · 分组管理 · 素材分组 `group-manage?kind=material`

**三类分组（内容库 `kind=space`、素材 `kind=material`、频道 `kind=channel`）共用一页 `group-manage`，以素材分组为例。**

![fig:ui-material-09]

{cols: 30% auto}

| 画面 / 操作 | 结果（照源码） |
|---|---|
| 一级 | 原生导航「素材分组」；分组行（图标 + 名称 + ›）；底栏「添加分组」 |
| 添加分组 | 输入弹窗「添加分组」+「请输入分组名称」→「添加成功」 |
| 二级 | `group-manage?kind&id`，导航改为分组名；「关联内容 n」+ 素材卡（灰底「···」· 预览 · 编辑）；底栏「更多管理 / 添加素材」 |
| 添加素材 | `picker?kind=material&mode=multi` 预选组内素材，增删一次写完 →「保存成功」 |
| 更多管理 | 动作面板：编辑当前分组 · 移除素材 · 删除该分组；组内无内容时点「移除素材」提示「该分组暂无素材」 |
| 移除素材 | 卡片出勾选，底栏「取消 / 移除」；未勾选「请选择需要移除的内容」→「移除成功」（只解除关联） |
| 删除该分组 | 确认「提示 / 请确认是否要删除该分组」→「操作成功」后返回 |
| 无数据 | `empty`「暂无数据」 |

## 十一 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 原页面分散在 `source` / `content` / `channel` 三个分包（`source-list`、`content-depot-list`、`source-detailXin`、`content-create`、`content-staff-list`、`source-select-list`、`channel-two-list`、`channel-group-list`、`channel-create` 等） | 统一进分包 `subpages/content`：`index` · `material-*` · `space-*` · `staff-list` · `picker` · `product-picker` · `channel-*` · `group-manage` |
| 首页用 taro-base `InfoPage` + AtTabBar；内容库详情同 | 首页用公共 `info-shell`（同门店首页）；内容库详情用本节点组件 `portal-head` + `portal-tabbar` |
| 4 套素材表单 + 3 套详情，分流散在各页；附件型的门店号码 / 渠道码 / 文件 / 模板预览进内容块详情，正文为空 | `routeForContent(item)` 统一决定 `material-form?form=` 与 `material-detail?view=`；附件型一律 `view=moments` |
| 频道 / 分组「移除」有分支调删除接口，删的是素材本体 | 只解除关联后保存素材 |
| 内容库成员 (+)(−) 都是覆盖重选，并清空管理员 | (+) 预选并保留管理员交集；(−) 进门店成员勾选移除 |
| 门店成员「确认移除」读错字段抛错 | 读 `metadata.wxStaffs`，成员与管理员一并移除 |
| 门店成员页头右「...」里「新增成员 / 删除成员」 | 底栏「删除成员 / 新增成员」 |
| 内容库分组二级卡片跳设备详情 | 跳内容库详情 |
| 通用选择页只在素材类型下取数，任务 / 企业模块传入的类型列表恒空 | `picker` 按 `kind` 取数，分类类走 `catalogs?type=` |
| 内容块表单新建的门店写在顶层被覆盖为空；分组选择器绑 id 回显错；失败提示用成功图标 | 写 `metadata.shopId/shopName`；分组按 id 回显；失败由请求层提示原因 |
| 附件型表单「内容信息」右上「AI助手 ›」，指向的 `pages/subpackage/ai-tags` 在原工程未注册 | 入口不保留 |
| 详情页依赖上一页内存对象，时间恒空 | 只收 `id`，页内取数 |
| 长图文详情用透明 AtNavBar 压在封面上，下滑变白；视频号详情为青色自定义头 | 原生白色导航（标题 = 素材名 /「视频号素材」） |
| 类型筛选前端过滤 + 递归翻页 | 类型进请求；后端不支持「两键或」查询则后端补（D8） |
| 子频道 ⇄ 分组无限开新页，撞 10 层页面栈 | `channel-node` 页内面包屑下钻 |
| 系统频道初始化无防重 | 本地锁 + 写前复查；后端补幂等接口（D8） |
| 系统频道保存被拦截，提示却是「不可被删除」 | 更多管理里编辑 / 删除提示「系统频道不可修改」；`channel-form` 打开系统频道同样提示并返回 |
| 内容库列表批量编辑标签对每条勾选项各开一次标签页 | 只开一次，批量写入 |
| 页间传参靠内存对象（`itm`、`typeDetail`、`group` 等） | 只传 `id` 等 query；回传一律事件通道 `picked` / `saved` |
| 附件网页 / 小程序跳任务模块的附件项页 | 浮层内录入 |
| 指定企业 ID、商品 appid 写在页面里 | 集中到 `config/whitelist.js`，规则不变 |
| 门户总数拉全量再数长度 | 取列表 `total` |
| 素材列表、内容库列表、频道列表、频道节点为自定义导航，头部被注释，没有导航栏与返回键，内容压在胶囊下 | 原生导航栏，带标题与返回 |
| 三个统计页签共用一份日期 / 指标状态；内容库页签指标写「新增商家 / 商家总数」，折线沿用门店统计 | 日期、指标、折线在 B1 定接口前都不显示 |
| 「本月新增」「活跃客户数」写死 0 | 显示「—」（B1） |
| 「共有内容素材N个」取 `SHOUTING` 类型条数 | 取全部素材 `total` |
| 素材页签「企业全部素材数」卡片里套卡片 | 单层卡片 |
| 内容库列表分组宫格先显示写死的 6 个分组，接口返回后再替换 | 只用 `CONTENT_GROUP_MANAGE` 接口结果，加载中显示骨架 |
| 内容库列表「浏览数 0/N」，前一个数写死 0 | 只显示 `metadata.viewNumber` |
| 内容库详情「内容库数据」日期 + 指标 + 折线 | 隐藏（B1） |
| 内容库详情素材卡角标固定写「类型字段」 | 显示素材类型名 |
| 内容库成员状态用 `#eeff05` 黄字，白底上几乎看不见 | 统一用标签样式区分管理员 / 店员 |
| 频道列表底部只有「添加频道」，分组不可折叠 | 显示「现有频道N个」；分组可折叠；底栏「频道分组 / 添加频道」 |
| 频道节点 DocHeader 三段「绑定成员」「子频道」「关联内容」 | 只有「子频道」「关联内容」两段，新版未实现「绑定成员」 |
| 频道节点内容卡「编辑」一律进选品编辑页 | 按素材类型进对应表单 |
| 「系统」角标名单与自动初始化的频道 pdId 不一致，初始化的频道不显示角标 | 后端 `metadata.system` 优先，其次两份 pdId 名单，初始化频道也显示角标 |
| `channel-create` 带 id 也调新建接口 | 编辑走更新接口 |
| 表单底栏新建时也显示「保存」；提交失败不提示 | 新建、编辑统一「保存」（同门店编辑页）；失败提示原因 |
| 三套分组页 `content-groupnrk-list` / `content-groupsc-list` / `channel-new-list`，添加分组用 AtModal | 合并为 `group-manage?kind=`；添加 / 编辑分组用输入弹窗 |
| 选择素材页配置标题「任务列表」；分组与选择页的「移除」项有内容时反而置灰 | 标题「选择素材」；无内容时点「移除」给出提示 |

## 十二 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对（本次未取得运行截图）。界面图照原生源码还原：门户为橙色 `info-shell` 头、内容库详情为青色自定义头，三张表单与选择页为品牌色自定义导航，其余页为原生导航；图标为示意（源码用 CDN 图片）。

## 十三 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| B1 | [[待确认: 门户「本月新增」、频道「活跃客户数」、三张折线与内容库详情「内容库数据」接哪个统计接口。建议默认：接口确定前隐藏，只保留列表 total 得到的总数]] |
| A10 | [[待确认: 是否在素材详情新增「发送到客户 / 群」。建议默认：本期不做，保留转发小程序卡片]] |
| A11 | [[待确认: 渠道码素材是否生成企业微信「联系我」活码。建议默认：不生成，保持普通附件型素材]] |
| A12 | [[待确认: 视频号素材是否增加创建入口。建议默认：不加，只读]] |
| C3 | [[待确认: 指定企业字段（绑定商品 / 商品分类 / 创建人昵称、小店选品）是否继续只对名单内企业开放。建议默认：保持，名单移到配置]] |
| D8 | [[规划: 后端补素材按类型筛选（`scType` 或 `typee`）与系统频道幂等初始化接口；联调前核对动态与小店商品接口返回字段]] |
