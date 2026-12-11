---
title: 素材 总览
subtitle: 管理 › 线上客户网络 › 素材（仅管理员）· 内容库 · 素材 · 频道三类内容资产 · 32 个原页面合并为 14 个原生页
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/pages/tool/index.tsx, src/subpages/source/index.tsx, src/subpages/source/constants.ts, src/subpages/source/source-list/index.tsx, src/subpages/source/content-depot-list/index.tsx, src/subpages/source/source-detailXin/index.tsx, src/subpages/channel/channel-two-list/index.tsx, src/subpages/channel/channel-group-list/index.tsx, docs/design/99-appendix/page-lists/mod-90-content.txt]
---

> **一分钟读懂**
> **① 是什么** —— 企业内部的内容资产后台：**素材**（文案、知识、海报模板等 25 种系统类型 + 自定义类型）、**内容库**（装素材的容器，配门店成员）、**频道**（素材对外输出的位置，对接小程序 C 端）。
> **② 给谁用** —— 只有管理员能从管理 Tab 进入；店员只出现在内容库的成员名单里。
> **③ 能做什么** —— 建 / 改 / 回收素材；建内容库并挂素材、配成员与标签；建频道、子频道并挂素材或商品；三套分组管理。
> **④ 重构要点** —— 32 个可达原页面里大量是同一模板的拷贝，合并为 14 个参数化原生页；误删素材本体、误跳设备详情、成员覆盖清空管理员、选择页恒空等缺陷直接修。
> **⑤ 去哪看细节** —— 逐屏界面见 [素材 原型](material-prototype.md)，接口与数据见 [素材 架构](material-architecture.md)。

## 一 · 页面树

```text
管理 › 线上客户网络 › 素材（仅管理员）
└── 门户                         subpages/content/index        四页签
    ├── [内容库]
    │   ├── 企业全部内容库 / 类型 →  内容库列表   subpages/content/space-list
    │   │   └── 内容库详情                         subpages/content/space-detail?id=
    │   │       ├── 素材 + →  选择素材              subpages/content/picker?kind=material
    │   │       └── 设置 › 门店成员                 subpages/content/staff-list?id=
    │   └── 创建一个内容库 → 选择类型（公共）→ 内容库表单  subpages/content/space-form
    ├── [素材]
    │   ├── 企业全部素材 / 常用类型 → 素材列表     subpages/content/material-list
    │   │   ├── 预览 → 素材详情                   subpages/content/material-detail?id=&view=moments|blocks|video
    │   │   └── 编辑 → 素材表单                   subpages/content/material-form?id=&form=attach|block|product
    │   └── 创建一个素材 → 选择类型（公共）→ 素材表单
    ├── [频道]
    │   ├── 企业全部频道 → 频道列表                subpages/content/channel-list
    │   │   └── 频道节点（子频道页内下钻）         subpages/content/channel-node?id=
    │   │       └── 添加内容 → 选择素材 / 选择商品  picker?kind=material · product-picker?mode=channel
    │   └── 创建一个频道 → 频道表单                subpages/content/channel-form
    └── [管理]
        ├── 内容库 / 素材 / 频道分组管理 →         subpages/content/group-manage?kind=space|material|channel
        └── 类型管理、标签管理 →                    公共页（类型模板、标签分组）
```

**14 个原生页**：index · material-list · material-form · material-detail · space-list · space-detail · space-form · staff-list · channel-list · channel-form · channel-node · group-manage · picker · product-picker。

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 管理 Tab 的「素材」入口与全部页面 |
| 区域经理 / 店长 / 其他 | 无入口；直达任一页显示「仅企业管理员可用」（A47）；可能作为内容库成员出现在名单里 |
| 指定企业 | 素材表单多出绑定商品 / 商品分类 / 创建人昵称；商品选择多出「小店选品」页签（名单在 `config/whitelist.js`） |

## 三 · 核心能力

{cols: 20% auto}

| 能力 | 用户得到什么 |
|---|---|
| 素材库 | 按分组 / 类型 / 标签 / 标题筛素材；预览、编辑、单条或批量回收、批量改标签 |
| 素材创建 | 附件型（文案、AI、门店号码、渠道码、文件、模板）：首条文本 + 最多 9 个附件；内容块型（专题、知识、公告、话术、点评码、自定义）：多个内容块 |
| 素材详情 | 朋友圈式（附件型）、长图文带锚点（内容块型）、视频号只读；可转发小程序卡片 |
| 内容库 | 建库、挂素材、配门店成员与管理员、分组、标签、生成内容库小程序码 |
| 频道 | 建频道并填频道 ID（对接 C 端位置）；系统频道一键初始化；子频道多级；挂素材或商品 |
| 分组管理 | 内容库 / 素材 / 频道三套分组：建组、改名、删组、加入 / 移出 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 「素材」入口，仅管理员 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 选择类型页、标签选择页、类型模板管理、动态列表、图片上传、内容块编辑 / 预览 |
| [门店](../../3-offline/08-shop/shop-overview.md) | 关联门店选择 |
| [任务](../../2-collab/06-task/task-overview.md) · [企业管理](../../1-security/01-enterprise/ent-overview.md) · [设备](../../3-offline/10-equipment/equip-overview.md) | 复用本节点的 `picker`（原 content-select-list / -listsc，调用方改路由） |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 内容库标签、素材标签两类分类的维护 |
