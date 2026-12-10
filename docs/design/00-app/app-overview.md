---
title: 应用壳 总览
subtitle: 打开小程序到看见第一个 Tab：启动 · 企业微信登录 · 身份与职位 · 自定义底栏 · 版本切换 · 请求层 · 共享工具页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/app.config.ts, src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/tool/index.tsx, src/config/let.ts, taro-base/services/request.ts, taro-base/services/uc/login.ts, taro-base/utils/index.ts, taro-base/utils/seller.ts, taro-base/utils/wx.ts, src/pages/subpackage/attachment/attachment-edit/index.tsx, src/pages/subpackage/success/index.tsx, src/pages/subpackage/template/template-list/index.tsx, src/pages/subpackage/template/template-manage-list/index.tsx, src/pages/subpackage/secondMenu/index.tsx, src/pages/subpackage/sidebar/bind-desk/batch-add/index.tsx, src/pages/subpackage/sidebar/bind-desk/poster/index.tsx, docs/design/_legacy/00-overview/app-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业微信里的全体员工（管理员 ADMIN、区域经理 AREA_MANAGER、店长 MANAGER、店员 WAITER）；重构工程师据此搭工程骨架。
> **② 解决什么** —— 小程序怎么启动、你是谁、你能看到哪些 Tab、请求怎么发出去、各业务页共用的工具页长什么样。
> **③ 页面** —— Tab 壳 1 页（主包首页）+ 共享工具页 4 页（添加附件 · 成功页 · 模板 · 二级菜单）；桌台码 / 海报模版 2 页待定（A17）。
> **④ 去哪看细节** —— 逐屏界面见 [应用壳原型](app-prototype.md)，登录、请求层、存储与约束见 [应用壳架构](app-architecture.md)，全量页面树与分包见 [页面地图与分包](page-map.md)。

## 一 · 页面树

```text
打开小程序（企业微信）
└── Tab 壳                         pages/page-tabBar/index（主包 · pages[0]）
    ├── 启动态 / 登录失败 / 身份取不到（壳内状态，不是页面）
    ├── 自定义底栏：首页 · 互联(仅管理员) · 客户 · 数据 · 管理
    │   ├── 首页 Tab   components/tab-home      → 10 首页 Tab
    │   ├── 互联 Tab   components/tab-connect   → 20 互联 Tab
    │   ├── 客户 Tab   components/tab-customer  → 30 客户 Tab
    │   ├── 数据 Tab   components/tab-data      → 40 数据 Tab
    │   └── 管理 Tab   components/tab-manage    → 50 管理 Tab（含版本切换条目）
    └── 版本切换 → reLaunch 本页 ?key=manager

普通微信打开 → redirectTo 应用商城（客户 Tab 文档，A1）

共享工具页（各业务页 navigateTo 进来，eventChannel 收发）
├── 添加附件       pages/subpackage/attachment/attachment-edit/index
├── 成功页         pages/subpackage/success/index?type=pay
├── 模板           pages/subpackage/template/index?mode=pick|manage
├── 二级菜单       pages/subpackage/secondMenu/index
└── （A17 待定）批量下载桌台码 · 选择海报模版
```

## 二 · 职位差异

{cols: 22% 30% auto}

| 职位 | 底栏 | 壳层其它差异 |
|---|---|---|
| 管理员 `ADMIN` | 首页 · 互联 · 客户 · 数据 · 管理 | 白名单企业的管理员在管理 Tab 看到「版本切换」 |
| 区域经理 `AREA_MANAGER` | 首页 · 客户 · 数据 · 管理 | — |
| 店长 `MANAGER` / 店员 `WAITER` | 首页 · 客户 · 数据 · 管理 | — |
| 企业为职位配置了菜单（`appletCustom.custom=true`） | 只显示配置命中的 Tab，忽略上面的职位限制 | 命中规则：`customRole` 或 `url` 任一匹配 |
| 职位取不到 | 首页 · 客户 · 数据 · 管理 | 内容区显示「未获取到员工身份」可重试，不再静默渲染空页 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 环境分流 | 企业微信里进工作台；普通微信直接进应用商城 |
| 静默登录 | 打开即用，无登录页；启动时主动登录，token 失效自动续上并重放请求 |
| 身份与职位 | 只看到自己职位能用的 Tab 与入口 |
| 自定义底栏 | 图标 + 文字，选中主色；切 Tab 不入栈，切回保留状态与滚动位置；适配 iPhone 底部安全区 |
| 版本切换 | 白名单企业管理员可在新版 / 旧版之间切换，切换后回到管理 Tab |
| 统一请求与报错 | 失败只提示一次、文案按错误码表；企业未安装应用时明确告知 |
| 自动更新 | 新版本就绪后提示重启 |
| 共享工具页 | 添加欢迎语附件、选模板、二级菜单、支付成功页 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [首页 Tab](../10-tab-home/home-overview.md) | 首页 Tab 内容、「我的」与服务指引；壳负责挂载与转发下拉 / 触底 |
| 互联 / 客户 / 数据 Tab | 各自 Tab 组件内容；应用商城（普通微信落地）归客户 Tab |
| 管理 Tab | 四组十六个入口与「版本切换」条目界面；壳负责切换后的 reLaunch 与版本标记 |
| 管理 › 商品 | 原 `src/native` 门店商品三页（列表 / 表单 / 分类）——第一入口在商品，归该节点 |
| 管理 › 卡券 | 原生优惠券列表 / 创建并入卡券模板列表 / 表单 |
| 管理 › 门店 | 统一门店选择页 `subpages/shop/picker`（原 search-city、原生选门店并入） |
| [公共选择页与组件](../60-common/comp-overview.md) | 员工 / 标签 / 类型选择页、基础组件与设计令牌；壳与工具页用它的组件 |
| [页面地图与分包](page-map.md) | 全部节点的页面树与 app.json 分包方案（本节点维护） |
