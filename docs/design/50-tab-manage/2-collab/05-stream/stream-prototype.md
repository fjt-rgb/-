---
title: 上下游 原型
subtitle: 中枢 · 列表 · 详情 · 添加 / 编辑上下游 · 选择页 · 两级分组 · 商家列表 / 详情 · 添加商家 · 9 组 34 屏高保真原型（照原生源码还原当前界面）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/stream/index.wxml, miniprogram/subpages/stream/index.js, miniprogram/subpages/stream/utils.js, miniprogram/subpages/stream/components/seller-chart/index.js, miniprogram/subpages/stream/components/stream-card/index.wxml, miniprogram/subpages/stream/components/seller-card/index.wxml, miniprogram/subpages/stream/stream-list/index.js, miniprogram/subpages/stream/stream-detail/index.js, miniprogram/subpages/stream/space-form/index.js, miniprogram/subpages/stream/picker/index.js, miniprogram/subpages/stream/group-list/index.js, miniprogram/subpages/stream/stream-seller-list/index.js, miniprogram/subpages/stream/stream-seller-detail/index.js, miniprogram/subpages/stream/pos-add/index.js, miniprogram/services/stream.js, miniprogram/components/info-shell/index.wxml, miniprogram/components/trends-feed/index.js, docs/design/_mockups/05-stream/index.html, src/subpages/stream/index.tsx, src/subpages/stream/stream-detail/index.tsx, src/subpages/stream/stream-add/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「组织和协同 › 上下游」（仅管理员）进中枢 `subpages/stream/index`。
> **② 主屏** —— 公共 `info-shell`：橙色模块头（标题随分区「上下游 / 商家 / 管理」）+ 头卡 + 底部图片页签三个分区。
> **③ 关键状态** —— 自定义日期（起止两个日期）、批量操作、解散确认、各页 `empty` 空状态（「还没有上下游 / 暂无商家 / 还没有分组 / 暂无自定义类型」）与加载失败重试。
> **④ 与原版的差别** —— 图照当前原生实现画：写死的「1000 人」、伙伴总数、活跃数显示「—」，表单 / 选择页 / 分组页已合并；原 Taro 版的行为与缺陷逐条列在第五节「重构调整」。
> **⑤ 现状** —— 高保真原型，照 `miniprogram/subpages/stream` 源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/05-stream/index.html`。结构见 [上下游 架构](stream-architecture.md)。

## 一 · 入口与位置

**唯一入口是管理 Tab 的「上下游」；其它页都从中枢往下走。**

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 › 组织和协同 › 上下游 | 中枢 `subpages/stream/index` | 管理员；各页页内判 `ADMIN`，否则「仅企业管理员可用」（A47） |
| 中枢 › 创建一个上下游 / 列表 › 新增上下游 | 公共类型选择页 `compon/type-list?mode=pick&type=STREAM_TYPE_MANAGE` → `space-form?kind=stream&type=&typeName=`（中枢多带 `from=index`） | 内置类型经 eventChannel `extraGroups` 传入 |
| 中枢 › 企业全部上下游 / 查看全部 / 类型行 | `stream-list`（类型行带 `type=&name=`） | — |
| 中枢 › 企业全部商家 | `stream-seller-list` | — |
| 中枢 › 上下游分组 / 上下游分组管理 | `group-list?kind=stream&level=1` | — |
| 管理分区 › 商家分组管理 | `group-list?kind=merchant&level=1` | — |
| 中枢 › 类型管理 / 标签管理 / 动态查看全部 | `compon/type-list?mode=manage` / `pages/subpackage/tag/tag-list` / `compon/trends-list?targetType=` | — |

## 二 · 主屏 · 上下游中枢

**info-shell 三个分区：上下游看总数、类型、趋势与工具；商家看商家总数与趋势；管理放六行入口。**

![fig:ui-stream-01]

{cols: 18% 46% auto}

| 区域 | 放什么（照当前界面） | 数据 |
|---|---|---|
| **头部** | 橙色 `#ff7007` 自定义头（`info-shell` 默认 `sub` 主题），返回箭头 + 标题，标题随分区为「上下游 / 商家 / 管理」 | — |
| **头卡** | 白色图标、分区名、说明：上下游「品牌商业关系组成的上下游，比如加盟商，供应链。」，商家「挂在上下游里的合作商家，统一查看经营数据与标签」；上下游分区下方白卡「创建一个上下游 ›」，商家分区没有；管理分区无头卡 | 常量 |
| **企业全部上下游 ›** | 「N 个」+「共有合作伙伴 — 人」（接口未定，B1）；加载完成前数字显示「—」 | `countSpaces`：`spaces?pageNum=1&pageSize=1` 的 `total` |
| **上下游类型（内置）** | 灰底分段「零售网络 / 供应网络」，下面一行「加盟上下游」或「供应上下游」；超过 5 行出现「展开更多 / 收起」 | `BUILTIN_GROUPS` 常量 |
| **上下游类型（自定义）** | 标题同样是「上下游类型」；最多 5 行自定义类型 +「查看全部 ›」；加载中骨架，失败「加载失败，请稍后重试」可重试，没有时「暂无自定义类型」 | `catalogs?type=STREAM_TYPE_MANAGE` 各目录下 `PUBLISHED` 的 `contents` |
| **上下游数据** | 伙伴总数「—」/ 本月新增 / 活跃伙伴数「—」；`seller-chart`：「日期范围」近7天 / 近30天 / 自定义 ×「选择指标」新增商家 / 商家总数；折线 | 本月新增：`sellers?belongSellerId=` 的 `total`；折线：`common_seller_stat/statistics` |
| **上下游工具** | 三格：上下游类型、上下游分组、上下游标签 | — |
| **最新动态** | 「查看全部 ›」+ `trends-feed`：按 年 › 月 › 日 分组，每条「✓ 对象名」+ 操作人与动作；为空「暂无相关动态信息」 | `footprints?type=LOG&targetType=VINCI_SC_SPACE` |
| **商家分区** | 企业全部商家（「共有成员 — 人」）、商家数据（商家总数 / 本月新增 / 活跃商家数「—」+ 同一折线）、商家工具「共享内容频道」、最新动态 | `sellers`（带 `facilitatorId`，白名单企业除外）、`VINCI_SC_SELLER` |
| **管理分区** | 六行：上下游类型 / 分组 / 标签管理、商家类型 / 分组 / 标签管理，每行图标 + 一句说明 | 常量 |
| **底部分区** | 图片页签「上下游 / 商家 / 管理」，选中换选中图标、字色主色 `#13c2c2` | — |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 创建一个上下游 | `compon/type-list?mode=pick` 选类型 → `space-form?kind=stream&from=index`；保存后 `redirectTo stream-list` |
| 企业全部上下游 / 查看全部 | `stream-list` |
| 加盟 / 供应 / 自定义类型行 | `stream-list?type=&name=`，列表标题改成类型名 |
| 日期「自定义」 | 底部弹层（3.1） |
| 上下游 / 商家类型管理 | `compon/type-list?mode=manage&type=STREAM_TYPE_MANAGE｜STREAM_SELLER_TYPE_MANAGE`（内置类型作为系统分组带入）；上下游类型保存后刷新自定义类型卡 |
| 上下游分组（工具 / 管理） | `group-list?kind=stream&level=1` |
| 商家分组管理 | `group-list?kind=merchant&level=1` |
| 上下游 / 商家标签管理 | `pages/subpackage/tag/tag-list?type=STREAM_TAG｜MERCHANT_TAG` |
| 动态条目 | 上下游分区进 `stream-detail?id=`，商家分区进 `stream-seller-detail?id=` |
| 动态「查看全部」 | `compon/trends-list?targetType=VINCI_SC_SPACE｜VINCI_SC_SELLER` |
| 共享内容频道 | showModal「共享内容频道 / 该功能的接口待后端确认后开放（D5）」「知道了」 |
| 下拉 / 从下级页返回 | 重拉总数、本月新增与两路动态；下拉同时重拉自定义类型 |

## 三 · 关键状态

### 3.1 中枢的自定义日期与无数据

![fig:ui-stream-02]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 自定义日期 | 公共 `popup`「自定义日期」：开始日期 ~ 结束日期两个系统日期选择（最晚到今天）+ 底部「确定」；缺一项 toast「请选择时间范围」，起晚于止 toast「开始日期不能晚于结束日期」 |
| 区间标签 | 选定后第三个标签显示「12.01 ~ 12.07」，三处图表拼法统一 |
| 图表加载 / 失败 | 「加载中…」；失败「图表加载失败，点击重试」 |
| 新企业 | 总数 0 个；内置类型照常；自定义类型卡「暂无自定义类型」；最新动态「暂无相关动态信息」 |

## 四 · 其余页面

### 4.1 上下游列表 · `subpages/stream/stream-list/index`

![fig:ui-stream-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 头部 | 白色系统头「上下游列表」（从类型行进来时换成类型名） | — |
| 分组筛选 | `filter-grid`「筛选类型：分组」+ 分组格，单选，再点取消 | `catalogs?type=STREAM` → `catalogId` |
| 搜索与排序 | `search-bar`（占位「请输入名称」）+ 右侧排序图标，菜单只有「按添加时间排序 ↓/↑」，点一次切换升降序 | `nameLike`、`sort=createdTime,desc｜asc` |
| 类型 / 标签 | 「全部类型 ▾」（系统选择器，内置 + 自定义）、「不限标签 ▾」（`compon/tag-picker`，多个显示「X等N个标签」） | `type`、`tagId(s)` |
| 数量 | 「现有上下游N个」，N 取接口 `total` | — |
| 上下游卡 | `stream-card` 大图卡：通栏封面、名称 + 类型徽标、简介（缺省「暂无简介」）、创建人、创建时间、标签；底部「···」与「编辑」 | `metadata.cover‖logo`、`brief`、`metadata.owner`、`tags` |
| 底栏 | `bottom-bar` tool「新增上下游 / 批量操作」；批量时换成「编辑标签 / 回收 / 取消编辑」，上方「全选 已选择N条数据 取消选择」 | — |
| 空状态 | 无筛选「还没有上下游」+「新增上下游」；有搜索 / 分组 / 类型 / 标签筛选「没有符合条件的上下游」+「清除筛选」；失败「加载失败」+「重新加载」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点卡 | `stream-detail?id=` |
| 编辑 | `space-form?kind=stream&id=`，回传 `saved` 后重拉 |
| 「···」› 删除 | 操作菜单只有红色「删除」→ showModal「确认解散此上下游？」「解散后相应上下游将会永久失效」「确认解散」→ toast「操作成功」并重拉 |
| 批量 › 编辑标签 | 未勾选 toast「请勾选要批量操作的数据」；直接进标签选择页 → 并发 `PUT spaces`，toast「编辑标签成功」或「编辑标签成功N条，失败M条」 |
| 批量 › 回收 | 确认「回收提示 / 确定要回收N条上下游吗？解散后将永久失效」→ 并发 `DELETE`，汇总提示 |
| 新增上下游 | 类型选择页 → `space-form?kind=stream`，保存后返回并重拉 |
| 分页 / 返回 | 下拉刷新 + 触底加载，每页 20 条；每次回到本页重拉 |

### 4.2 上下游详情 · `subpages/stream/stream-detail/index`

![fig:ui-stream-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 头部 | `info-shell` 青色 `brand` 头，标题「上下游 / 设置」随分区 | — |
| 头卡 | 图标、名称、简介；右侧「···」；不显示二维码（A18） | `name`、`brief` |
| 上下游企业数 | 企业数、员工数 | `actors.length`、各 `actors.participants` 合计 |
| 上下游数据 | 同中枢的 `seller-chart`（企业维度新增商家 / 商家总数） | `common_seller_stat/statistics` |
| 上下游标签 › | 青色标签，或「暂无标签」 | `tags` |
| 管理人员 | 前 8 位头像 + 企微姓名；「查看全部管理人员 N人」在卡内展开 / 收起全部名单；没有时「暂无管理人员」 | `members` |
| 下游管理 + | 前 3 家：logo、名称、「加入时间：」（有字段才显示，D12）；超过 3 家「查看更多商家 ›」；没有时「暂无商家」 | `actors` |
| 最新动态 | 「查看全部 ›」+ `trends-feed` | `footprints?targetType=VINCI_SC_SPACE&targetId=` |
| 设置分区 | 无头卡；管理人员 chips（每个带「×」）+「+」；上下游分组（右侧当前分组名，缺省「未分组」）；上下游标签（右侧标签，缺省「未设置」）；红色「解散此上下游」 | — |
| 加载 / 失败 | 「加载中…」；失败「上下游不存在或已解散」可重试 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 「···」 | 操作菜单「编辑 / 删除」；编辑 → `space-form?kind=stream&id=`；删除 → 解散确认 → toast「操作成功」后返回 |
| 下游「+」 | 操作菜单「新增商家」→ `pos-add?parentId=`；「选择已有商家」→ `picker?kind=seller&mode=multi`（已在下游的预先勾选） |
| 选择已有商家回传 | 按 `added / removed` 与原 `actors` 合并后一次 `PUT spaces`，toast「操作成功」 |
| 下游行 / 查看更多商家 | `stream-seller-detail?id=<companyId>` / `stream-seller-list?parentId=` |
| 动态条目 | 指向其它上下游时进对应 `stream-detail` |
| 管理人员「+」 / 「×」 | 企微选人（带已选）→ `PUT`；「×」确认「移除管理员」，只剩一位时 toast「至少保留一位管理员」 |
| 分组 | `picker?kind=streamGroup&mode=single` → 回传后 `PUT`，toast「修改分组成功」 |
| 标签 | `compon/tag-picker`（`STREAM_TAG`）→ `PUT spaces` |
| 解散此上下游（设置） | 同上解散确认 |
| 下拉 / 返回 | 下拉刷新；从表单 / 新增商家返回时重拉 |

### 4.3 添加 / 编辑上下游 · `subpages/stream/space-form/index?kind=stream`

![fig:ui-stream-05]

{cols: 22% 44% auto}

| 区域 | 放什么 | 规则 |
|---|---|---|
| 头部 | 自定义导航 `nav-header`（品牌色）「添加上下游 / 编辑上下游」 | — |
| 页签 | 公共 `tabs`「基本信息 / 设置」，吸顶在导航下 | — |
| 基本信息 | 卡片标题「基本信息」；上下游名称*（占位「请填写」）、上游（有 `parentId` 时只读）、所属分组（缺省「未分组」，进分组选择页）、期望参与人数*（数字）、简介*（文本框，占位「请填写上下游简介」）、封面*（`image-upload` 1 张） | — |
| 设置 | 管理员*（「选择 ›」带已选打开企微选人，每人「×」单个移除，空时「未选择」）；上下游标签（缺省「未设置」）；编辑时多一个红色「解散此上下游」 | — |
| 底部 | `bottom-bar`「取消 / 保存」 | 保存时按钮 loading |
| 加载 | 编辑态先「加载中…」，失败可重试 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 保存 | 依次 toast：请输入上下游名称 / 请输入正确的期望人数 / 请输入上下游简介 / 请上传上下游封面 / 请选择管理员；缺项切到所在页签 |
| 成功 | toast「保存成功」，回传 `saved`；新建且 `from=index` 时 `redirectTo stream-list`，其它返回 |
| 解散此上下游（编辑） | 确认「确认解散此上下游？」→ `DELETE` → toast「操作成功」，回传 `saved{removed}` 后返回 |

### 4.4 选择页 · `subpages/stream/picker/index`

![fig:ui-stream-06]

{cols: 26% auto}

| 页面 | 内容与规则 |
|---|---|
| 头部 | 自定义导航 `nav-header`（品牌色），标题按 `kind`「选择分组 / 选择上下游 / 选择商家」 |
| 选择分组 `kind=streamGroup` | 标题「选择分组」；分组行，当前分组右侧打勾，点行切换勾选；末行「不选择分组」点后立即回传空；没有分组「还没有分组」 |
| 选择上下游 `kind=stream` | 标题「选择上下游」+ 搜索栏；`stream-card` 可勾选（封面、名称 + 类型徽标、简介、创建人、时间） |
| 选择商家 `kind=seller` | 标题「选择商家」；只列普通商户（`type=DEFAULT`）；`seller-card` 带昨日新增 / 7日新增 / 现有门店 / 客户总数；已在下游的预先勾选 |
| 确定 | 底栏「取消 / 确定（N）」（单选时「取消 / 确定」）一次回传 `picked{items, added, removed}`；空列表「暂无数据」 |

### 4.5 上下游分组 / 商家分组 · `subpages/stream/group-list/index`

![fig:ui-stream-07]

一页两用：`kind=stream`（分组目录 `STREAM`，组员是上下游）与 `kind=merchant`（`MERCHANT_GROUP`，组员是商家）；商家分组二级说明行「关联商家」、按钮「添加商家」、移除项「移除商家」。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 一级：列表 | 系统头「上下游分组 / 商家分组」；每行图标 + 分组名 + 组内数量 + 箭头；没有分组时「还没有分组」+「添加分组」 |
| 一级：添加分组 | 底部「添加分组」→ 可输入 showModal「添加分组」（占位「请输入分组名称」）；空名 toast「请输入分组名称」，成功 toast「创建成功」 |
| 一级：点行 | 同页 `level=2&pid=&name=`，标题换成分组名 |
| 二级：列表 | 说明行「关联上下游（N）」+「更多管理」；`stream-card` 卡（封面、名称 + 类型徽标、简介、创建人、时间）；为空「暂无数据」 |
| 二级：添加上下游 | 底栏「添加上下游」→ `picker?kind=stream&mode=multi`，按 `added` 并发写入本组，汇总 toast「添加成功」 |
| 二级：更多管理 | 「编辑当前分组 / 移除上下游 / 删除该分组」；组内无数据时显示「移除上下游（暂无）」且不可用；移除进入勾选，底栏「取消 / 移除（N）」，移到默认分组 |
| 二级：编辑当前分组 | 可输入 showModal「编辑分组」，成功 toast「编辑成功」并改标题 |
| 二级：删除分组 | showModal「删除分组」：组内有数据时「组内N个上下游将移到默认分组，确认删除该分组？」，否则「请确认是否要删除该分组」→ 先移出再删 → toast「操作成功」后返回 |
| 商家分组二级卡 | `seller-card`：logo、名称 + 行业、四项统计、添加时间，没有创建人；点卡进 `subpages/customer/seller-detail?id=` |

### 4.6 商家列表 · `subpages/stream/stream-seller-list/index`

![fig:ui-stream-08]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 搜索与排序 | 吸顶搜索栏 + 排序图标；5 项排序（添加时间 / 门店数 / 客户总数 / 昨日新增 / 7日新增），再点当前项切换升降序；下方一行「按X排序 ↓」+「共N家」 | `nameLike`、`sort` |
| 商家卡 | `seller-card`：logo、名称 + 行业圆角标签（服务商橙色）、简介、昨日新增 / 7日新增 / 现有门店 / 客户总数、添加时间；服务商显示伙伴数 / 客户数 | `corpStatisticsVo.*`、`shopCount`、`facilitatorSellerCount`、`defaultSellerCount` |
| 底栏 | `bottom-bar` tool「批量操作」；批量时「编辑标签 / 取消编辑」+「全选 已选择N条数据 取消选择」 | — |
| 空状态 | 「暂无商家」；失败可重试 | — |

点卡进客户 › 企业详情 `subpages/customer/seller-detail?id=&role=DEFAULT`。批量编辑标签走 `compon/tag-picker`（`MERCHANT_TAG`），替换各商家 `metadata.tags` 里的商家标签，并发写回并汇总提示。

从上下游详情「查看更多商家」带 `parentId` 进来时：标题「下游商家」，只列该上下游 `actors` 里的商家（逐个取详情，搜索在前端过滤），不显示排序，点卡进 `stream-seller-detail`。

### 4.7 商家详情 · 添加商家

![fig:ui-stream-09]

**商家详情** `stream-seller-detail?id=`：

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 头部 / 头卡 | `info-shell` 青色头「商家 / 设置」，没有「···」；logo、名称、添加日期、二维码图标（有码预览大图，无码 toast「暂未查询到商户二维码」） | `name`、`createdTime`、`metadata.qrcode` |
| 商家管理员 | 「商家管理员：」企微姓名（无则「未设置」）+ 青色「切换管理员」 | `metadata.owner` |
| 商机阶段 | 「当前阶段：X」+「n/3 ›」+ 三段进度（意向商户 → 正式签约 → 已开店），点行系统选择器 | `metadata.stage` |
| 商家标签 › | 标签或「暂无标签」 | `metadata.tags` |
| 商家门店 | 固定「暂无门店信息（非该企业成员无法查看门店详情）」 | — |
| 商户动态 | 可横滑子页签：基础信息 / 关联商机 / 关联客户 / 关联线索 / 关联上下游；基础信息「商户信息」列 11 项（手机号、微博、抖音、头条固定「-」）；关联项只读，空时「暂无关联商机 / 暂无关联客户 / 暂无关联线索 / 暂无关联上下游」 | `members/{metadata.members_id}`、`opportunity / members / clues / spaces?companyId=` |
| 设置分区 | 一行「商家标签 · 设置商家标签更好细分管理」 | — |

切换管理员：企微单选 → 写 `metadata.owner`，toast「切换成功」；改阶段 toast「修改成功」；标签走 `compon/tag-picker`（`MERCHANT_TAG`）。支持下拉刷新。

**添加商家** `pos-add?parentId=`：自定义导航（品牌色）「添加商家」；`tabs`「商家 / 设置」（吸顶在导航下）；「基本信息」卡：商家名称*、上游（带 `parentId` 时只读）、商家简介*（文本框，占位「请填写商家简介」）、logo*、商家分组（系统选择器，缺省「默认分组」）；设置里管理员（「选择 ›」+ 单个移除）与商家标签（「未设置」）。保存依次 toast：请输入商家名称 / 请输入商家简介 / 请上传logo，并切回「商家」页签；带 `parentId` 时调 `sellerSpace/{parentId}/add/company` 挂到上下游，否则只新建商家；成功 toast「添加成功」，回传 `saved` 后返回。

## 五 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 中枢橙色自定义头只有返回、没有标题（配置标题「团队」不显示） | 保留 info-shell 橙色模块头，标题随分区显示「上下游 / 商家 / 管理」 |
| 说明文案「品牌商业关系组成的下上游，比如加盟商，供应链。」两个分区共用 | 上下游分区改为「品牌商业关系组成的上下游，比如加盟商，供应链。」；商家分区换成「挂在上下游里的合作商家，统一查看经营数据与标签」 |
| 内置类型卡与自定义类型卡标题都是「上下游类型」 | 两卡标题照原版保留「上下游类型」；自定义类型卡空状态改「暂无自定义类型」，加载失败可重试 |
| InfoPage 底部分区选中字色是 taro-ui 默认蓝 `#6190E8` | info-shell 图片页签，选中字色用主色 `#13c2c2` |
| 「创建一个上下游」与类型管理经内存全局对象传参（`setBackInfo("BasicTypeForm")`），落到公共 `select-type-list` | 用 `compon/type-list`（`mode=pick / manage`），经 eventChannel 传入内置类型分组并回传所选类型 |
| 总数请求参数名拼错，拉 10 条只为取 total；总数、列表、选择页都混入联盟 | `pageNum=1&pageSize=1` 取 total；不传 `notTypes`（后端带此参数报错），列表 / 选择页 / 分组计数按 `metadata.isUnion` 与五种联盟类型在前端剔除；中枢总数仍是接口原始 total（见 D11） |
| 「共有合作伙伴 / 成员 1000 人」、伙伴总数、活跃写死 | 接口确定前显示「—」（B1） |
| 两个分区的动态写同一状态，后到覆盖 | 各存各的 |
| 自定义日期用多选日历（AtFloatLayout + AtCalendar）拼区间；图表失败只打日志 | 公共 popup 起止两个日期选择并校验；失败「图表加载失败，点击重试」 |
| 区间标签三处拼法不一：上下游分区「 ~ 」、商家分区「-」、上下游详情直接连写 | 统一「12.01 ~ 12.07」（共用 `seller-chart`） |
| 最新动态为空时卡片留白；动态条目一律跳任务计划详情 `subpages/task/plan-detail` | 显示「暂无相关动态信息」；按分区跳 `stream-detail` / `stream-seller-detail` |
| 商家工具「共享内容频道」进团队邀请成员页（写入对象与接口有误） | 先弹「该功能的接口待后端确认后开放（D5）」 |
| 上下游 / 商家标签管理进公共标签分组页 | 进 `pages/subpackage/tag/tag-list?type=STREAM_TAG｜MERCHANT_TAG` |
| 列表数量显示已加载条数 | 显示接口 `total` |
| 列表批量编辑标签前先确认「确定要编辑N条上下游标签吗?」 | 直接进标签选择页，选完即批量写回 |
| 上下游详情右上「…」与胶囊按钮位置重合 | 「···」移到头卡右侧 |
| 批量编辑标签 / 回收逐条串行，失败无提示 | 并发，汇总成功 / 失败条数 |
| 详情「选择已有商户」回传的添加处理被注释，添加不落库，只有移除生效 | 选择页回传 `added / removed`，与原 `actors` 合并后一次写回（不整体替换，避免丢已有下游） |
| 下游「创建时间」显示当前时间 | 显示「加入时间」；接口无此字段则不显示（D12） |
| 详情「上下游数据」折线写死 | 恢复为与中枢相同的企业维度 `seller-chart`（新增商家 / 商家总数） |
| 详情最新动态取 `targetType=task_v2` | 取本上下游 `VINCI_SC_SPACE` + `targetId` |
| 详情「查看全部管理人员」打开右侧全宽抽屉 | 在卡内展开 / 收起全部名单 |
| 详情文案「新增商户 / 选择已有商户 / 查看更多商户 / 暂无商户」 | 统一为「新增商家 / 选择已有商家 / 查看更多商家 / 暂无商家」 |
| 「查看更多商户」带 `parentId`，商家列表忽略，显示全企业商家 | 商家列表支持 `parentId`：标题「下游商家」，只列该上下游的下游商家 |
| 「不选择分组」写入 `catalogs:[{id:undefined}]` | 写 `catalogs: []` |
| 详情二维码把上下游 id 当互联活动 id 生成活动码 | 先隐藏二维码（A18） |
| 详情加载时额外请求父级、子级、分组，结果不用；无下拉刷新 | 删除多余请求；开下拉刷新，从表单 / 新增商家返回时刷新；加载失败「上下游不存在或已解散」可重试 |
| 上下游表单与联盟表单两套同构页（`stream-add` / `union-add`），青色自定义头；管理员 + / − 都是重新选 | 合并 `space-form`（`kind=stream｜union`），自定义导航（品牌色）；管理员「选择」带已选、可单个移除 |
| 表单简介文本框没有标题 | 加「简介 *」标题与「基本信息」卡片标题 |
| 编辑页「解散此上下游」不确认，直接删除 | 与详情相同的「确认解散此上下游？」确认 |
| 添加 / 编辑上下游成功没有提示；校验时不切到缺项所在 Tab | toast「保存成功」；缺项切到对应 Tab |
| 选择上下游卡的类型徽标只认两种内置类型，自定义类型显示「未知类型」 | 读完整类型表 |
| 分组单选页（`group-select-list`）与选择上下游 / 商户页（`template-select-list`）各一套，事件名 `chooseOver / finishShopSelectList / handleRemove` 不一致；选择页点「加」立即回传不返回 | 合并 `picker`，勾选式，底部确定一次回传 `picked` |
| 分组列表页点行即回传并返回 | 点行切换勾选，底部「确定」回传；「不选择分组」仍立即回传 |
| 上下游分组、商家分组两套同构页（`stream-group-list` / `template-group-list-merchant`）；商家分组添加读错字段报错、移除事件名不一致无效 | 合并 `group-list`（`kind=stream｜merchant`）；统一读 `picked.added`，移除即移到默认分组 |
| 添加分组用 AtModal 输入框 | 可输入的 `wx.showModal` |
| 删除分组后组内上下游去向未处理 | 先提示并移到默认分组再删 |
| 分组一级不显示数量、没有分组时页面留白 | 每行显示组内数量；空状态「还没有分组」+ 添加分组 |
| 「更多管理」里「移除上下游 / 商家」在组内有数据时反而灰字 | 无数据时显示「（暂无）」且不可用 |
| 商家列表没有底栏，批量编辑标签进不去；无数据时没有空状态 | 恢复「批量操作」入口；无数据显示「暂无商家」 |
| 商家列表排序菜单列 7 项（客户数 / 伙伴数两项只在服务商分支，实际不可达） | 列可达的 5 项；当前项带方向箭头，再点切换升降序 |
| 添加商家的必填项（名称、简介、logo）没有星号 | 必填项加星号 |
| 商家详情关联项跳未注册页面，报「页面不存在」；跟进记录恒空；点门店标题才提示无权查看 | 关联项只读；跟进记录子页签先隐藏；门店卡行内说明「非该企业成员无法查看门店详情」 |
| 商家详情二维码弹层 | 有码时 `previewImage` 预览，无码仍 toast「暂未查询到商户二维码」 |
| 新增商家的标签写在一处、提交读另一处，标签丢失；带 parentId 成功提示「修改成功」；`title / option_type` 参数无用 | 标签写入 `metadata.tags`；提示「添加成功」并回传 `saved`；调用方不再传无用参数 |
| 选择商户页列全部商家 | 只列普通商户 `type=DEFAULT`（同原 `template-select-list?type=SELLER`） |
| 商家列表对某一固定企业去掉服务商过滤 | 规则保留，企业 id 读 `config` 的 `FB_SELLER_ID` |

## 六 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对。上线前真机优先核对：选择已有商家的写回、商家分组添加 / 移除、新增商家的标签、下游「加入时间」字段是否存在（D12）。

## 七 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| A18 | [[待确认: 上下游详情二维码扫码后落到哪里（原误开互联活动详情）。建议默认：先隐藏二维码，定了落地页（如申请加入上下游）再开]] |
| B1 | [[待确认: 中枢「合作伙伴 / 成员人数」「伙伴总数」「活跃」、商家详情「跟进记录」接哪个接口。建议默认：接口确定前显示「—」或隐藏]] |
| D5 | [[待确认: 商家工具「共享内容频道」原落在团队邀请成员页，该页写入的对象与接口有误。现状：入口保留，点后提示待开放；随企业管理节点的结论处理]] |
| D11 | [[待确认: 后端 `spaces` 带 `notTypes` 会报错（原版已注释），现按 `metadata.isUnion` 与联盟类型在前端过滤当前页；中枢总数仍含联盟。建议默认：后端支持排除联盟后再改为服务端过滤]] |
| D12 | [[待确认: 上下游 `actors` 有无加入时间字段（现取 `joinTime / createdTime / metadata.joinTime`）。建议默认：有则显示，无则不显示时间]] |
