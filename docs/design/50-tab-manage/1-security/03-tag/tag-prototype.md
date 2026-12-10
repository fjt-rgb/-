---
title: 标签中心 原型
subtitle: 标签中心（标签 | 管理）· 标签组列表 · 新建 / 编辑标签组 · 标签详情 · 标签使用规则 · 标签数据 · 7 个原生页 · 15 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, taro-base/components/filter/index.tsx, taro-base/components/empty/index.tsx, taro-base/components/EchartsOptions/index.tsx, taro-base/components/SubmitButton/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/constants/typeList.ts, taro-base/components/InfoPage/index.tsx, docs/design/_legacy/40-enterprise/ent-prototype.md, docs/design/_mockups/03-tag/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab ›「管理和安全」› 标签中心（仅管理员）。
> **② 主屏** —— InfoPage：橙色（`#ff7007`）自定义头「标签」+ 说明，「企业全部标签数」卡 + 15 行标签类型；底部「标签 | 管理」页签。
> **③ 关键操作** —— 新建 / 编辑 / 删除标签组（本节点唯一完整的读写链）；保存标签线索规则。
> **④ 重构要改的** —— 两套标签组列表合并；提交等全部请求完成才提示成功、失败留页；标签详情内容区不渲染的问题；写死的覆盖数隐藏；切换线索类型清空已选标签；类型名统一。见第八节。
> **⑤ 现状** —— 高保真原型，照源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/03-tag/index.html`。结构见 [标签中心 架构](tag-architecture.md)。

## 一 · 入口与位置

{cols: 34% 40% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab ›「管理和安全」› 标签中心 | `pages/subpackage/tag/index` | `ADMIN` |
| 标签码（扫码） | `pages/subpackage/tag/tag-info/index?id=` | 企业微信内 |

## 二 · 主屏 · 标签中心

**公共组件 InfoPage，未传 `backColor`，头部是橙色。标签页签看总数与类型，管理页签只有一项「配置标签使用规则」。**

![fig:ui-tag-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头** | 橙色，只有返回箭头；页头默认图标 +「标签」+「所有的标签可以统一来管理了，无论是门店还是客户等不同类型的标签。」（最多两行）；没有主按钮（`functionPath` 已注释） | 常量 |
| **总数卡** | 「企业全部标签数 ›」；大数字 +「个」；「共有标签类型 15 个」 | `tags?pageSize=1 .total`；15 是本页常量长度 |
| **标签类型** | 15 行（图标 + 名称 + 箭头）：客户、客户群、门店、团队、商品、任务、计划、设备、内容、活动、员工、卡券、动态人群、上下游、点位标签 | 本页常量 |
| **管理页签** | 「配置标签使用规则 · 配置标签使用规则，招商加盟、团餐」 | 常量 |
| **底部页签** | 标签 / 管理 | AtTabBar |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 企业全部标签数 | `tag-list` |
| 点类型 | `tag-group-list?type=&infoPage=`，跳转成功回调里把标题设为类型名 |
| 配置标签使用规则 | `tag-rule` |

数据未返回前总数显示 0，没有骨架。

## 三 · 标签列表 · `tag-list` 与 `tag-group-list`

**两个几乎相同的页面：从总数卡进 `tag-list`（带搜索与类型页签），从类型进 `tag-group-list`（单一类型）。**

![fig:ui-tag-02]

{cols: 22% 44% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 搜索（仅 tag-list） | 公共 Filter「请输入标签组名称」，回车搜索 | `catalogs?type=&nameLike=` |
| 类型页签（仅 tag-list） | 横滑 13 类：客户、客户群、门店、门店号、团队、任务、计划、商品、设备、内容、活动、员工、动态人群；选中加粗 + 青色下划线 | 本页常量，默认客户标签 |
| 添加标签组 | 白卡「⊕ 添加标签组」青色粗体 | — |
| 分组卡 | 灰字组名 + 箭头；组内每个标签一行（图标 + 名称）；tag-list 的标签行带箭头可点，tag-group-list 的不带、不可点 | 每组 `tags?type=&catalogId=&sort=createdTime,asc`（`getAll`） |
| 查看更多（仅 tag-group-list） | `item.total > 100` 时显示，`total` 从未赋值，永不出现 | — |
| 空 | 公共 Empty：插图 +「暂无数据」 | — |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 进页 / `onShow` / 下拉刷新 | `showLoading('加载中')`，先拉分组再并行拉组内标签 |
| 搜索 / 切页签 | 重新拉取 |
| 添加标签组 | `tag-group-edit?type={当前类型}` |
| 点组头 | `tag-group-edit?catalogId=&type=` |
| 点标签（仅 tag-list） | `tag-info?id=`（门店标签也走 `tag-info`，常量里的 `shop-tag-info` 未使用） |

## 四 · 新建 / 编辑标签组 · `tag-group-edit`

![fig:ui-tag-03]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 头 | 自定义（`navigationStyle: custom`），灰底 `#f5f6f7`：返回箭头、标题「新建标签组 / 编辑标签组」、右侧青色「完成」按钮——位置与右上胶囊重叠 |
| 参数 | `type`；`catalogId` 有值（且不是字符串 `"undefined"`）为编辑 |
| 标签组名称 | 灰色小标题 + 白色输入框（placeholder「输入名称」，自动聚焦） |
| 标签 | 每行左侧红色 ⊖ + 输入框（placeholder「输入标签内容」）；点 ⊖ 或左滑露出「删除」（AtSwipeAction，宽 70），只删表单行 |
| 添加标签 | 青色 ⊕「添加标签」追加空行 |
| 删除标签组 | 仅编辑态，红色整宽按钮 |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 完成 · 无组名 / 无标签 | toast「请输入标签组名称」/「至少需要一个标签」 |
| 完成 · 提交 | loading「处理中，请稍后」→ 新建：建组后逐个建标签；编辑：改组名、删去掉的标签，再逐个改名 / 新增——后两步没有 await → 立刻 toast「成功」，2 秒后返回 |
| 删除标签组 | `showModal`「确认要删除该标签组？」+「删除标签组后，会删除组内的全部标签，请谨慎操作」·「取消 / 确认删除」（红）→ 逐个删标签（不等待）同时删组 → toast「操作成功」→ 2 秒后返回 |

## 五 · 标签详情 · `tag-info`

![fig:ui-tag-04]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 头 | InfoPage，`backColor: #13c2c2`；内容标签图标；「{标签名} ›」；「标签类型：{TYPE_MAP}」（只含 10 类，其余显示 undefined）；右侧白色码图标 |
| 内容区 | InfoPage 渲染 `children[current]`，本页只传一个子节点（不是数组），`children[0]` 为空：写死的「标签覆盖数 9 个 · 比率 20%」、基本信息（标签类型、标签类目「类目」）、使用信息（覆盖数 9、覆盖比率 20%、三个 10）**都不显示** |
| 管理页签 | 无内容 |
| 点标签名 | AtFloatLayout：标签名 + 标签类型、标签分组（无则「未分组」）、创建时间 |
| 点码图标 | 全屏浮层「标签码」：× 关闭；青色卡头「标签码 / {标签名} ›」；小程序码；「扫标签码·分享标签码」；「保存到相册」→ toast「保存成功！」。生成时 loading「生成中」 |
| 请求 | `tag.get`；创建人 `users.get` 没有 await，取不到 |

## 六 · 配置标签规则 · `tag-rule`

![fig:ui-tag-05]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 导航栏 | 白底「配置标签规则」 |
| 基础配置 › | 卡片标题，箭头无事件 |
| 线索跟进 | AtSwitch，禁用、开启（`body.isClues = true`） |
| 线索类型 * | 原生 Picker：企微标签 / 团餐 / 招商加盟，默认企微标签；切换时代码写成 `tabList = []`，已选标签不清空 |
| 选择标签 * | 「已选择N个标签」或灰字「请选择」→ `compon/tag/tag-select-list`（`eventChannel` 传 `searchParams` 与已选） |
| 底部 | SubmitButton：深色「取消」（返回）+ 青色「创建规则」，已有规则时「保存规则」 |
| 提交 | 未选标签 toast「请选择标签」；成功 toast「成功」并返回；失败 toast「失败」也返回 |
| 加载 | 进页取已有规则，无骨架 |

## 七 · 标签数据 · `tag-statis`

![fig:ui-tag-06]

白底：「日期范围」近7天 / 近30天标签；「数据指标」下拉「覆盖人数 / 覆盖率」；折线写死 7 个 0（蓝色）。不发请求。入口是标签详情「标签覆盖数 ›」卡，该卡不渲染，所以实际到不了。

## 八 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| InfoPage 未传 `backColor`，标签中心头部是橙色，标签详情是青色 | 统一主色头 |
| `tag-list` 与 `tag-group-list` 两套页面；后者标签不可点、无搜索 | 合并为 `tag-list?type=`：带 `type` 时隐藏类型页签、标题为类型名，标签都可进详情 |
| `tag-list` 类型页签 13 类、首页 15 类（「点位标签」）、详情 `TYPE_MAP` 10 类，多份常量 | 统一一份 15 类常量（「铺位标签」口径见 POI 节点） |
| 标签类型跳转在上一页 success 回调里设标题 | 目标页 `onLoad` 设标题 |
| 组内无标签时分组卡只有标题 | 显示「组内暂无标签」；空状态「还没有{类型}组」+ 添加按钮，搜索无结果「没有匹配的标签组」 |
| 「查看更多」条件 `total > 100` 永不成立 | 用 `getAll` 全量拉取，去掉该入口 |
| 标签组编辑页自定义头，「完成」与胶囊重叠 | 原生导航栏，「完成」放底部按钮 |
| 标签组提交：子请求未 await 即 toast「成功」，失败无提示；删组不等标签删完 | 全部完成后 toast「保存成功」；任一失败提示原因并留页；删组先等组内标签全部删除 |
| 有未保存修改时直接返回 | 确认「放弃修改？」 |
| 标签详情内容区因 InfoPage 单子节点整块不渲染；覆盖数、使用次数写死 | 具名 slot 渲染内容；写死的数字隐藏（B1），保留基本信息：标签类型、标签分组（无则「未分组」）、创建人、创建时间 |
| 标签详情创建人请求未 await，不显示 | await 后在基本信息与属性浮层显示创建人 |
| 标签详情「管理」页签为空白 | 去掉 |
| 切换线索类型误写 `tabList=[]`，已选标签不清空 | 清空 `tagList` |
| 规则提交失败也返回 | 提示原因并留页 |
| 线索跟进开关禁用、看不出含义；「基础配置 ›」箭头无事件 | 旁注「默认开启」；去掉无事件箭头 |
| 规则进页无加载态 | 取到前表单显示骨架 |
| 标签数据页恒 0、入口实际不可达 | 暂不上线（B1） |
| 列表分页游标是模块级变量 | 页面实例字段 |

## 九 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；图标为 CDN 图片，图中用套件图标近似。标签详情按源码画为内容区不渲染（InfoPage 单子节点），需真机确认；不影响重构后行为。

## 十 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| B1 | [[待确认: 标签覆盖数、覆盖率、使用 / 透视 / 筛选次数与标签数据曲线接哪个接口。建议默认：接口确定前隐藏，标签数据页暂不上线]] |
| D14 | [[待确认: 标签组删除是否需要后端提供「删组连带删标签」的单一接口（现在逐个删，网络中断会留下孤儿标签）。建议默认：前端先逐个删并全部完成后再删组]] |
| — | [[规划: 门店标签的详情仍走 `subpages/shop/shop-tag-info`（`tag-list` 的门店标签入口在用，该页归 [门店](../../3-offline/08-shop/shop-overview.md)）；其余类型进 `tag-info`。两页是否合并在门店节点实现时再定]] |
