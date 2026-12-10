---
title: 标签中心 原型
subtitle: 标签中心（标签 | 管理）· 标签组列表 · 新建 / 编辑标签组 · 标签详情 · 标签使用规则 · 5 个原生页（原标签数据页暂不上线）· 15 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/pages/subpackage/tag/index.wxml, miniprogram/pages/subpackage/tag/index.js, miniprogram/pages/subpackage/tag/tag-types.js, miniprogram/pages/subpackage/tag/tag-list/index.js, miniprogram/pages/subpackage/tag/tag-group-edit/index.js, miniprogram/pages/subpackage/tag/tag-info/index.js, miniprogram/pages/subpackage/tag/tag-rule/index.js, miniprogram/components/info-shell/index.js, miniprogram/components/swipe-action/index.js, miniprogram/components/bottom-bar/index.js, miniprogram/compon/tag-picker/index.js, miniprogram/services/tag.js, docs/design/_mockups/03-tag/index.html, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab ›「管理和安全」› 标签中心（仅管理员）；标签码扫码直达标签详情。
> **② 主屏** —— `info-shell`：橙色自定义头「标签中心」+ 头卡「标签」与说明，「企业全部标签数」卡 + 16 行标签类型；底部「标签 | 管理」页签。
> **③ 关键操作** —— 新建 / 编辑 / 删除标签组（本节点唯一完整的读写链），列表里左滑删单个标签；保存标签线索规则。
> **④ 与原版的差别** —— 两套标签组列表合并为 `tag-list`；提交等全部请求完成才提示成功、失败留页；标签详情内容区正常渲染、写死数字改「—」；切换线索类型清空已选标签；类型统一 16 类。见第八节。
> **⑤ 现状** —— 高保真原型，照新版原生源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/03-tag/index.html`。结构见 [标签中心 架构](tag-architecture.md)。

## 一 · 入口与位置

{cols: 34% 40% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab ›「管理和安全」› 标签中心 | `pages/subpackage/tag/index` | `ADMIN`（`guardAdmin`） |
| 标签码（扫码） | `pages/subpackage/tag/tag-info/index?id=`（或 `scene` 里的 `id`） | 只读，不校验职位 |

## 二 · 主屏 · 标签中心

**公共组件 `info-shell`（默认 `theme="sub"`，橙色头）。标签页签看总数与类型，管理页签只有一项「配置标签使用规则」。支持下拉刷新。**

![fig:ui-tag-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头** | 橙色自定义头，返回箭头 + 标题「标签中心」；头卡默认图标 +「标签」+「所有的标签可以统一来管理了，无论是门店还是客户等不同类型的标签。」（最多两行）；没有「创建一个」按钮 | 常量 |
| **总数卡** | 「企业全部标签数 ›」；大数字 +「个」（加载中为骨架块，失败「—」）；「共有标签类型 16 个」 | `GET sc/tags?pageSize=1` 的 `total`；16 = `tag-types.js` 长度 |
| **标签类型** | 16 行（图标 + 名称 + 箭头）：客户、客户群、门店、门店号、团队、商品、任务、计划、设备、内容、活动、员工、卡券、动态人群、上下游、铺位标签 | `tag-types.js` 的 `TAG_TYPES`（唯一一份） |
| **管理页签** | `menu-group`（cards）一项：「配置标签使用规则 · 配置标签使用规则，招商加盟、团餐」 | 常量 |
| **底部页签** | 标签 / 管理 | `info-shell` |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 企业全部标签数 | `tag-list`（不带 `type`） |
| 点类型 | `tag-list?type=`，目标页 `onLoad` 设标题为类型名 |
| 配置标签使用规则 | `tag-rule` |
| 返回本页 / 下拉刷新 | 重新拉总数 |

## 三 · 标签组列表 · `tag-list`

**原 `tag-list` 与 `tag-group-list` 合并为一页：不带 `type` 时有搜索与类型页签（默认客户标签）；带 `type` 时隐藏页签、标题为类型名。**

![fig:ui-tag-02]

{cols: 22% 44% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| 搜索 | 灰底白色搜索框「请输入标签组名称」，输入防抖 300ms、确认键立即搜，有字时显示 × 清空；带 `type` 时也显示 | `catalogs?type=&nameLike=`（`getAll` 全量） |
| 类型页签（仅不带 `type`） | 横滑 16 类，选中加粗 + 主色下划线 | `TAG_TYPES` |
| 添加标签组 | 白卡「⊕ 添加标签组」 | — |
| 分组卡 | 组名 + 箭头；组内每个标签一行（标签图标 + 名称 + 箭头），可点、可左滑删除（`swipe-action`）；组内无标签显示「组内暂无标签」，组内标签拉取失败显示「标签加载失败，下拉刷新重试」 | 每组并行 `tags?type=&catalogId=&sort=createdTime,asc`（`getAll`） |
| 加载 / 空 / 失败 | 两张骨架卡；无组 `empty`「还没有{类型}组」+「添加标签组」；搜索无结果「没有匹配的标签组」；失败 `empty` 错误态可重试 | — |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 进页 / 下拉刷新 | 先拉分组再并行拉组内标签；旧请求结果按序号丢弃 |
| 搜索 / 切页签 | 重新拉取 |
| 添加标签组 | `tag-group-edit?type={当前类型}`，保存后经 `eventChannel` 回传 `saved` 再刷新 |
| 点组头 | `tag-group-edit?type=&catalogId=`，同上回传刷新 |
| 点标签 | `tag-info?id=`（所有类型，含门店标签） |
| 左滑「删除」 | 确认「删除标签？· 删除「X」后，已打上该标签的对象将不再显示该标签」→ `DELETE bc/tags/{id}` → toast「已删除」 |

## 四 · 新建 / 编辑标签组 · `tag-group-edit`

![fig:ui-tag-03]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 头 | 自定义导航 `nav-header`（品牌色），标题「新建{类型}标签组 / 编辑{类型}标签组」（如「编辑客户标签组」）；返回键拦截未保存修改，弹「放弃修改？」 |
| 参数 | `type`；`catalogId` 有值（且不是字符串 `"undefined"`）为编辑，进页拉组与组内标签，加载为骨架、失败可重试 |
| 基础信息 | 白卡（门店编辑页式 `.ef-card`）：「标签组名称 *」左标签、右输入（placeholder「请输入名称」，新建时自动聚焦，最多 30 字） |
| 标签 * | 白卡，卡头「标签 *」；每行左侧红色 ⊖ + 输入框（placeholder「输入标签内容」，最多 30 字）；点 ⊖ 只删表单行 |
| 添加标签 | ⊕「添加标签」追加空行并聚焦 |
| 删除标签组 | 仅编辑态，白底红字整宽按钮 |
| 底部 | `bottom-bar`「完成」，提交中 loading |

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 完成 · 校验 | toast「请输入标签组名称」/「至少需要一个标签」/「标签「X」重复」/ 已有标签清空时「标签内容不能为空，删除请点左侧按钮」 |
| 完成 · 提交 | loading「处理中，请稍后」→ 新建：建组后并行建标签；编辑：改组名 → 删去掉的、改名的、新增的并行执行；全部完成 toast「保存成功」→ 回传 `saved` → 返回 |
| 部分失败 | 弹「部分标签未保存」+ 原因，重新载入留页（新建时已建的组转为编辑态） |
| 有未保存修改时返回 | `wx.enableAlertBeforeUnload` 提示「放弃修改？」 |
| 删除标签组 | `showModal`「确认要删除该标签组？」+「删除标签组后，会删除组内的全部标签，请谨慎操作」·「取消 / 确认删除」（红）→ loading「删除中」→ 先删完组内标签再删组 → toast「操作成功」后返回；失败弹「删除失败」并重新载入 |

## 五 · 标签详情 · `tag-info`

![fig:ui-tag-04]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 头 | `info-shell` `theme="brand"`（主色）标题「标签详情」；内容标签图标；「{标签名} ›」；「标签类型：{类型名}」（未知类型显示「其他标签」）；右侧白色码图标 |
| 标签覆盖数 | 卡头「标签覆盖数」（无箭头）；大数字「—」、「比率 —」（B1） |
| 基本信息 | 标签类型、标签分组（无则「未分组」）、创建人（取到前「…」）、创建时间 |
| 使用信息 | 覆盖数、覆盖比率、总使用次数、透视次数、筛选次数，值都为「—」 |
| 点标签名 | `popup`「标签属性」：标签名 + 标签类型、标签分组、创建人、创建时间 |
| 点码图标 | `info-shell` 全屏浮层「标签码」：× 关闭；主色卡头「标签码 / {标签名}」；小程序码（生成中 / 生成失败）；「扫标签码·分享标签码」；「保存到相册」 |
| 加载 / 异常 | 主色 `nav-header` + 骨架；无 `id` 显示「参数缺失，标签不存在」；失败「标签不存在或加载失败」可重试 |
| 请求 | `GET bc/tags/{id}`；有 `createdBy` 时再 `uc/users/{id}` 取创建人 |

## 六 · 配置标签规则 · `tag-rule`

![fig:ui-tag-05]

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 导航栏 | 白底「配置标签规则」 |
| 基础配置 | 卡片标题（无箭头） |
| 线索跟进 | 原生 `switch`，禁用、开启，旁注「默认开启」 |
| 线索类型 * | 原生 `picker`：企微标签 / 团餐 / 招商加盟，默认企微标签；切换后清空已选标签 |
| 选择标签 * | `form-item`「已选择N个标签」或「请选择」→ 公共选择页 `compon/tag-picker/index?mode=flat`（团餐 / 招商加盟带 `categoryCode`），`eventChannel` 传已选与 `searchParams` 并回传 |
| 底部 | `bottom-bar`：「取消」（返回）+「保存」 |
| 提交 | 未选标签 toast「请选择标签」；成功 toast「保存成功」后返回；失败由请求层提示原因并留页 |
| 加载 | 进页取已有规则（`contents?type=CONTENTS_TYPE_TAG_RULE` 第一条），取到前骨架，失败可重试 |

## 七 · 标签数据 · `tag-statis`（暂不上线）

![fig:ui-tag-06]

图为老版页面：白底「日期范围」近7天 / 近30天；「数据指标」下拉「覆盖人数 / 覆盖率」；折线写死 7 个 0，不发请求。新版不注册此路由，标签详情「标签覆盖数」卡不带箭头、无入口；接口确定后恢复（B1）。

## 八 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| InfoPage 未传 `backColor`，标签中心头部是橙色，标签详情是青色 | 保持原配色：标签中心橙色（`info-shell` 默认 `theme="sub"`），标签详情主色（`theme="brand"`）；头部加标题 |
| 首页总数取到前显示 0，无骨架 | 骨架块，失败「—」；返回本页与下拉刷新时重拉 |
| `tag-list` 与 `tag-group-list` 两套页面；后者标签不可点、无搜索 | 合并为 `tag-list?type=`：带 `type` 时隐藏类型页签、标题为类型名，保留搜索，标签都可进详情 |
| `tag-list` 类型页签 13 类、首页 15 类（「点位标签」）、详情 `TYPE_MAP` 10 类（其余显示 undefined），多份常量 | 统一一份 `tag-types.js` 16 类：加入门店号标签（A33），「点位标签」改称「铺位标签」；未知类型显示「其他标签」 |
| 标签类型跳转在上一页 success 回调里设标题 | 目标页 `onLoad` 设标题 |
| 列表在 `onShow` 每次重拉，`showLoading('加载中')` | 骨架加载；新建 / 编辑经 `eventChannel` 回传 `saved` 才刷新 |
| 组内无标签时分组卡只有标题 | 显示「组内暂无标签」；空状态「还没有{类型}组」+ 添加按钮，搜索无结果「没有匹配的标签组」 |
| 列表里无法删除单个标签 | 标签行左滑删除，确认后 toast「已删除」 |
| 「查看更多」条件 `total > 100` 永不成立 | 用 `getAll` 全量拉取，去掉该入口 |
| 门店标签点击走常量 `shop-tag-info`（实际未使用，仍进 `tag-info`） | 标签中心所有类型统一进 `tag-info` |
| 标签组编辑页自定义头，「完成」与胶囊重叠；左滑删除行（AtSwipeAction） | 自定义导航（品牌色）+ 门店式分组白卡，「完成」放底部 `bottom-bar`；只用 ⊖ 删行 |
| 标签组提交：子请求未 await 即 toast「成功」，失败无提示；删组不等标签删完 | 全部完成后 toast「保存成功」；任一失败弹「部分标签未保存」并留页；删组先等组内标签全部删除（D14） |
| 无重名、空行校验 | 校验重复标签名与清空的已有标签 |
| 有未保存修改时直接返回 | 确认「放弃修改？」 |
| 标签详情内容区因 InfoPage 单子节点整块不渲染；覆盖数、使用次数写死；「标签类目」写死「类目」 | 内容区正常渲染；覆盖数、比率、使用信息显示「—」（B1）；基本信息：标签类型、标签分组（无则「未分组」）、创建人、创建时间 |
| 标签详情创建人请求未 await，不显示 | await 后在基本信息与属性浮层显示创建人 |
| 标签详情「管理」页签为空白 | 去掉 |
| 标签详情无加载 / 异常态 | 骨架；缺参与加载失败分别提示，可重试 |
| 切换线索类型误写 `tabList=[]`，已选标签不清空 | 清空 `tagList` |
| 规则选标签走 `compon/tag/tag-select-list` | 走公共 `compon/tag-picker/index?mode=flat` |
| 规则提交成功 toast「成功」，失败 toast「失败」也返回 | 成功「保存成功」后返回；失败提示原因并留页 |
| 线索跟进开关禁用、看不出含义；「基础配置 ›」箭头无事件 | 旁注「默认开启」；去掉无事件箭头 |
| 规则进页无加载态 | 取到前表单显示骨架 |
| 标签数据页恒 0、入口实际不可达 | 暂不上线（B1） |
| 列表分页游标是模块级变量 | 页面实例字段 |

## 九 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；图标为 CDN 图片，图中用套件图标近似。标签详情按新版源码画为内容区正常渲染、无接口数字显示「—」；老版内容区不渲染的问题未在真机核对。

## 十 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| B1 | [[待确认: 标签覆盖数、覆盖率、使用 / 透视 / 筛选次数与标签数据曲线接哪个接口。建议默认：接口确定前隐藏，标签数据页暂不上线]] |
| D14 | [[待确认: 标签组删除是否需要后端提供「删组连带删标签」的单一接口（现在逐个删，网络中断会留下孤儿标签）。建议默认：前端先逐个删并全部完成后再删组]] |
| — | [[规划: 门店节点内的门店标签详情仍走 `subpages/shop/shop-tag-info`（归 [门店](../../3-offline/08-shop/shop-overview.md)）；标签中心 `tag-list` 所有类型都进 `tag-info`。两页是否合并在门店节点再定]] |
