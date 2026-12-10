---
title: 门店号 总览
subtitle: 线下零售网络 › 门店号 · 桌台码与加好友前置页 · 欢迎语 · 海报与桌贴 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/ip/**, src/store/Ip/**, src/store/IpDesign/**, src/store/Catalogs/**, src/store/Contents/**, taro-base/services/sc/place.ts, taro-base/services/sc/contents.ts, taro-base/services/bc/tools.ts, docs/design/_legacy/70-ip-equipment/ipe-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员（ADMIN）。管理 Tab「线下零售网络」分组只对管理员显示，页面内部不再判职位。
> **② 解决什么** —— 给每张桌台、柜台或分店一个「门店号」：客户扫码先看前置页（未加好友 / 已加好友两张），加员工好友后自动收到欢迎语；同时统一出海报码和桌贴。
> **③ 页面** —— 原 16 个可达页重构为 **13 个原生页**（三个模板列表、两个行选择页各合并为一页，分组管理与「加入分组」选择页改为与设备共用的组件）。
> **④ 最难的** —— 热区设计器（拖动、手柄、百分比坐标 → 生成 H5 片段）与海报 / 桌贴的原图像素坐标模型；成图在服务端合成，前端只做预览叠层。
> **⑤ 去哪看细节** —— 逐屏界面见 [门店号原型](ip-prototype.md)，接口、坐标模型与数据见 [门店号架构](ip-architecture.md)。同组的 [设备](../10-equipment/equip-overview.md) 共用分组与选择组件。

## 一 · 页面树

```text
管理 Tab › 线下零售网络 › 门店号（ADMIN）
└── 门店号首页                       subpages/ip/index（页内 Tab：门店号 · 渠道码 · 管理）
    ├── 门店号列表                   subpages/ip/ip-all-list?code=preQrCode|qrCode[&shopId=]
    │   ├── 门店号详情               subpages/ip/ip-detail?id=&code=
    │   │   └── 选择：模板 / 海报 / 桌贴 → template-list?type=…&mode=select
    │   │       推送方式 → pick-list?kind=pushApp
    │   ├── 编辑门店号               subpages/ip/ip-edit?id=
    │   └── 批量模板 → template-list?type=SHOP_PAGE&mode=select
    ├── 创建门店号（头卡「+」）       subpages/ip/ip-edit?from=index
    │   └── 所属分组 → pick-list?kind=placeGroup
    └── 管理 Tab
        ├── 门店号分组               subpages/ip/catalog-list?kind=place（组内 → member-picker?kind=place）
        ├── 门店号标签 →             管理 › 标签中心（type=IP_TAG）
        ├── 门店号模板               subpages/ip/template-list?type=SHOP_PAGE
        │   ├── 模板预览             subpages/ip/ip-template-preview?id=
        │   └── 模板编辑             subpages/ip/ip-template-edit[?id=]
        │       ├── 模板分组 → pick-list?kind=templateGroup
        │       └── 热区设计器       subpages/ip/ip-template-design?page=stranger|friend
        └── 桌贴模板                 subpages/ip/template-list?type=TABLE_STICKERS
            ├── 桌贴预览             subpages/ip/table-sticker-preview?id=
            └── 桌贴编辑             subpages/ip/table-sticker-edit[?id=]
外部入口：门店列表某门店「门店号」→ ip-all-list?shopId=（见 门店）
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 门店号与渠道码全部能力：总开关、列表、详情、模板、海报 / 桌贴、分组 |
| 区域经理 / 店长 / 店员 | 管理 Tab 不显示「线下零售网络」分组，进不了门店号。门店列表里的「门店号」入口同样只对管理员显示 |

## 三 · 核心能力

{cols: 22% 46% auto}

| 能力 | 用户得到什么 | 原生页 |
|---|---|---|
| 总览 | 门店号总数、累计引流客户、新增门店趋势（近 7 / 30 天 / 自定义）、最新动态；渠道码总数与动态 | `index` |
| 加好友总开关 | 一键关闭 / 开启本企业全部门店号的「必须加好友」 | `index` 管理 Tab |
| 门店号增改 | 名称、关联门店、客服与备选员工、欢迎语（标题 / 描述 / 有效期 / 图 / 附件）、跳转链接或小程序、开关、分组、海报 / 桌贴模板、标签 | `ip-edit` |
| 列表与批量 | 按分组 / 门店 / 关键词筛选；批量编辑标签、批量套模板、批量回收；单条下载桌台码、生成桌贴码、开关加好友、删除 | `ip-all-list` |
| 详情即改 | 门店码、客服切换、备用员工、扫码 / 欢迎语演示、标签、动态；管理 Tab 内开关和选择即改即存 | `ip-detail` |
| 前置页模板 | 非好友页 / 好友页背景 + 热区（加好友二维码、链接、小程序、快捷点餐、欢迎语、微信小店）+ 欢迎语模板；启停 | `template-list`、`ip-template-preview`、`ip-template-edit`、`ip-template-design` |
| 海报与桌贴 | 海报模板只选不建；桌贴模板设置背景、二维码位置大小、桌台号位置 / 字号 / 颜色 / 定位方式；服务端合成成图 | `template-list`、`table-sticker-preview`、`table-sticker-edit` |
| 分组 | 分组增改删、组内门店号加入 / 移出 | `catalog-list`、`member-picker` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| 开一个新桌台码 | 首页头卡「+」→ 填名称、选门店号模板（自动回填欢迎语）、选关联门店与员工 → 设置 Tab 选海报与桌贴模板 → 保存 → 进入门店号列表 |
| 给门店打印桌贴 | 列表卡片「…」→ 下载桌贴码 → 服务端按桌贴模板合成 → 全屏预览，长按保存 |
| 做一套前置页模板 | 管理 Tab › 门店号模板 › 新增 → 名称 / 图标 / 分组 → 上传两张背景 → 前往设置拖热区 → 欢迎语 Tab → 发布 |
| 批量换模板 | 列表「批量操作」勾选 → 批量模板 → 选模板 → 逐条写入模板欢迎语，完成后汇总成功 / 失败条数 |

## 五 · 与其它节点的分工

{cols: 28% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 「线下零售网络 › 门店号」入口与职位过滤 |
| [门店](../08-shop/shop-overview.md) | 门店列表里的「门店号」入口落到本节点列表（`shopId` 固定门店）；关联门店的选择页归门店 |
| [设备](../10-equipment/equip-overview.md) | 共用 `catalog-list` / `member-picker` / `pick-list` 三个组件（`kind` 区分） |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 门店号标签管理页（`IP_TAG`）与标签选择页 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | info-page 头卡、筛选栏、动态时间线、图片上传、员工选择、附件编辑等 |
| [待确认汇总](../../../99-appendix/decisions.md) | A15 未实现入口、A16 海报只选不建、A17 批量下载桌台码由本节点列表承接、B1 扫码类统计隐藏、D7 合成接口字段 |
