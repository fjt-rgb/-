---
title: 管理 Tab 原型
subtitle: Tab 壳内组件 · 新版宫格为唯一菜单 · 按职位过滤 · 旧版列表与版本切换不实现 · 3 组 9 屏高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-manage/index.wxml, miniprogram/components/tab-manage/index.js, miniprogram/components/tab-manage/menu.js, miniprogram/components/tab-manage/index.wxss, miniprogram/assets/icons/manage/*.svg, tools/gen-manage-icons.mjs, miniprogram/pages/page-tabBar/index.json, docs/design/_mockups/50-tab-manage/index.html, src/pages/tool/index.tsx, src/config/let.ts]
---

> **一分钟读懂**
> **① 入口** —— 底栏「管理」；Tab 壳 `page-tabBar` 里的组件 `tab-manage`，不是独立路由。
> **② 主屏** —— `nav-header` 白底黑字「管理」+ 四组白卡宫格，菜单常量在 `components/tab-manage/menu.js`。业主已定**只实现新版**：没有旧版菜单，也没有版本切换行（A19）。
> **③ 关键状态** —— 按职位过滤：管理员四组、区域经理与店长只剩「线上客户网络」的几项；职位未到时骨架，没有可见项时「暂无可用功能」。
> **④ 旧版** —— 原默认的旧版列表式菜单与版本切换只作需求存档，标「旧版，不实现」（第三节）。
> **⑤ 现状** —— 高保真原型，照原生实现 `miniprogram/components/tab-manage/` 还原，示意数据，不是运行截图；与 Taro 原版的差别见「四 · 重构调整」。原型文件：`docs/design/_mockups/50-tab-manage/index.html`。结构见 [管理 Tab 架构](manage-architecture.md)。

## 一 · 入口与位置

**管理 Tab 是 Tab 壳里的最后一个 Tab 组件，所有职位都有底栏入口；内容只按职位过滤。**

{cols: 28% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 底栏「管理」 | 管理 Tab | 企业微信内 |
| 宫格项 | 各子节点首页，`utils/nav` 的 `go(url)`（`url` 见第二节路由表） | 职位命中组与项的 `root` |

## 二 · 主屏 · 新版宫格

**唯一菜单：四张白卡宫格，每行 4 个入口；组职位 ∩ 项职位过滤。**

![fig:ui-tab-manage-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 职位 |
|---|---|---|
| **顶栏** | `nav-header` `theme=white`，白底黑字「管理」，与胶囊对齐 | — |
| **管理和安全** | 企业管理、安全中心、标签中心、商务中心 | 管理员 |
| **组织和协同** | 上下游、任务 | 管理员 |
| **线下零售网络** | 铺位、门店、门店号、设备、商品、交易 | 管理员 |
| **线上客户网络** | 客户（三类职位）、素材（管理员）、卡券 / 接龙（管理员、区域经理） | 管理员 / 区域经理 / 店长 |

白卡圆角 12rpx，组名 26rpx `#666`；每行 4 个，图标 88rpx 本地 SVG（`assets/icons/manage/*.svg`，`tools/gen-manage-icons.mjs` 生成：圆角方块渐变底、白色线性图形，按组取色 管理和安全蓝 / 组织和协同青 / 线下零售橙 / 线上客户绿），文字 26rpx `#333`。过滤后没有项的组整组不显示。不做版本切换、不做企业定制裁剪（C2）。

{cols: 18% auto}

| 宫格项 | 路由 |
|---|---|
| 企业管理 / 安全中心 / 标签中心 / 商务中心 | `/subpages/management/index`、`/pages/subpackage/safety-center/index`、`/pages/subpackage/tag/index`、`/pages/subpackage/business-center/index` |
| 上下游 / 任务 | `/subpages/stream/index`、`/subpages/task/index` |
| 铺位 / 门店 / 门店号 / 设备 / 商品 / 交易 | `/subpages/poi/index`、`/subpages/shop/index`、`/subpages/ip/index`、`/subpages/equipment/index`、`/subpages/product/index`、`/pages/subpackage/transaction/index` |
| 客户 / 素材 / 卡券 / 接龙 | `/subpages/customer/index`、`/subpages/content/index`、`/pages/subpackage/coupons/index`、`/subpages/activitys/index` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点宫格项 | `go(item.url)` 进对应子节点首页 |
| 加载中 | 一张白卡、八个灰色图标骨架 |
| 职位未返回（`getStaffPosition` 失败） | 按空职位过滤，四组都不满足，显示空状态「暂无可用功能」 |
| 店员等其他职位 | 同上，空状态「暂无可用功能」 |

## 三 · 旧版，不实现

**业主决定只实现新版（A19）：原默认的旧版列表式菜单、版本切换条目与「切换中...」流程都不实现，下面两组图只作需求存档。**

![fig:ui-tab-manage-02]

{cols: 30% auto}

| 旧版要点（不实现） | 说明 |
|---|---|
| 版本标记 | 原 `manager-version` 缺省 `oldVersion`，非白名单企业只能看到旧版 |
| 菜单 | 六组列表式菜单（资产 / 客户 / 工具 / 群运营 / 接口付费 / 管理），管理员 13 项、店长 4 项、区域经理与店员 3 项 |
| 行样式 | 高 72px：圆形浅边框图标 + 粗体标题 + 右侧青色圆形箭头 |

![fig:ui-tab-manage-03]

{cols: 30% auto}

| 版本切换（不实现） | 说明 |
|---|---|
| 条目 | 白名单企业管理员在菜单上方多一行「版本切换 · 体验新版 / 回到旧版」 |
| 确认 | `showModal`「确定要进行版本切换吗?」→ `showLoading('切换中...')` 2 秒 → `reLaunch` 后才写标记 |
| 重构 | 不做：没有版本标记读写、没有白名单判断、没有切换入口 |

## 四 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| `manager-version` 缺省 `oldVersion`，非白名单企业只能看到旧版列表菜单 | 只实现新版：四组宫格为唯一菜单，不读写 `manager-version`（A19 已定） |
| 白名单企业管理员可在新旧版本间切换（2 秒等待后 `reLaunch`） | 不做版本切换，没有切换行与确认框；版本切换白名单不迁移 |
| 宫格图标为线上 SVG、无底色，文字 28rpx | 本地 SVG（`tools/gen-manage-icons.mjs` 生成），圆角方块渐变底按分组取企业微信色（蓝 / 青 / 橙 / 绿），文字 26rpx；分组标题仍为 26rpx `#666`，无竖条 |
| 职位未到时整页空白 | 骨架（一张白卡、八个图标位） |
| 店员等职位在新版下整页只有顶栏 | 空状态「暂无可用功能」 |
| 各入口 url 指向 Taro 原路由 | 改为各子节点原生路由（`/subpages/*` 或保留的 `/pages/subpackage/*`），菜单常量集中在 `menu.js` |

## 五 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；新版宫格按 `miniprogram/components/tab-manage/` 还原，第三节旧版两组图按 `src/pages/tool/index.tsx` 与共用的 `pages/index/index.module.scss`（`.pageHeader` `.panelItem` `.manageCard`）还原，只作存档。

## 六 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| A19 | 已定：只实现新版，不做版本切换（见 [待确认汇总](../99-appendix/decisions.md) A19） |
| C2 | [[待确认: 新版管理菜单是否支持企业定制裁剪（`appletCustom`）。建议默认：不支持，菜单常量保留 `customRole` 字段备用（见 [待确认汇总](../99-appendix/decisions.md) C2）]] |
