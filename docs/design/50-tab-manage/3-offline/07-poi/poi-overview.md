---
title: 铺位 总览
subtitle: 管理 › 线下零售网络 › 铺位：点位与商业体的档案、分组与地图选点 · 页面树 · 职位差异 · 与门店的分工
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/poi/index.tsx, src/subpages/poi/poi-list/index.tsx, src/subpages/poi/poi-detail/index.tsx, src/subpages/poi/poi-edit/index.tsx, src/subpages/poi/pob-list/index.tsx, src/subpages/poi/pob-detail/index.tsx, src/subpages/poi/pob-from/index.tsx, src/subpages/poi/cert-from/index.tsx, src/subpages/poi/template-group-list/index.tsx, src/subpages/shop/group-tag-list/index.tsx, src/subpages/shop/tag-detail/index.tsx, src/config/let.ts, docs/design/_legacy/60-shop/shop-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员（`ADMIN`）。管理 Tab「线下零售网络」整组只对管理员显示。
> **② 解决什么** —— 登记候选铺位（点位）与所在商业体：位置（地图选点）、租赁条件、业绩预估、现场图与评估报告，按分组与标签管理，并关联到门店。
> **③ 页面** —— 铺位首页 · 列表 · 详情 · 表单 4 个原生页（点位 / 商业体用 `kind` 区分）；分组管理复用门店节点的 `classify`，选点位 / 选门店复用门店节点的 `picker`。原 11 个页面归本节点。
> **④ 地图** —— 原代码没有 `<map>` 组件，只用 `wx.chooseLocation` 选点 + 逆地址解析；重构后详情页增加静态位置卡（原生 `map`，点「导航」`wx.openLocation`），逆地址解析改走后端代理。
> **⑤ 去哪看细节** —— 逐屏界面见 [铺位 原型](poi-prototype.md)，接口与数据见 [铺位 架构](poi-architecture.md)；门店侧见 [门店 总览](../08-shop/shop-overview.md)。

## 一 · 页面树

```text
管理 Tab › 线下零售网络 › 铺位（ADMIN）
└── 铺位首页                         subpages/poi/index            [点位 | 商业体 | 授权* | 管理]
    ├── 创建一个点位 / 商业体 →       公共选类型页（60 公共）→ 表单
    ├── 点位 / 商业体列表             subpages/poi/list?kind=poi|pob
    │   └── 详情                      subpages/poi/detail?kind=poi|pob&id=
    │       ├── 编辑                  subpages/poi/form?kind=&id=
    │       ├── 关联门店数据 →        门店详情 subpages/shop/shop-detail?tab=data
    │       ├── 成员 / 全渠道绑定 →   门店成员 / 第三方平台绑定（关联门店）
    │       └── 组织与协同 →          员工 · 任务 · 计划 · 商品 · 设备 · 客户 · 内容 · 卡券 · 活动（带关联门店 shopId）
    ├── 表单                          subpages/poi/form?kind=poi|pob&type=
    │   ├── 地图选点                  wx.chooseLocation（系统页）+ 后端逆地址解析
    │   └── 关联门店 →                门店节点 picker?kind=shop&mode=single
    ├── 点位 / 商业体分组             subpages/shop/classify?kind=poiGroup|pobGroup（门店节点的页面）
    │   └── 添加点位 / 商业体 →       picker?kind=poi|pob&mode=multi
    ├── 类型管理 / 标签管理 →         公共类型页 · 标签中心 tag-list?type=POI_TAG|POB_TAG
    └── 授权*（A7 未定，默认隐藏）
        ├── 网格列表                  subpages/shop/group-tag-list
        └── 网格详情                  subpages/shop/tag-detail?id=
```

`*` 授权 Tab 与其两个子页去留见 [待确认汇总](../../../99-appendix/decisions.md) A7，建议默认隐藏。

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 全部功能 |
| 区域经理 / 店长 / 店员 | 管理菜单不显示铺位；经分享或历史记录直达时显示「仅企业管理员可用」（原来页内不判断，能打开就能增删改） |

## 三 · 核心能力

下表按重构后口径写；当前界面（照源码还原）见 [铺位 原型](poi-prototype.md)。

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 铺位首页 | 点位 / 商业体总数、本月 / 本年新增、折线、点位类型入口、最新动态；管理菜单六项 |
| 点位列表 | 分组宫格多选、名称搜索、类型 / 标签筛选；卡片显示租金、租期、扣点、业绩预估；批量改标签、批量回收 |
| 点位详情 | 位置地图卡、关联门店数据、组织与协同入口；数据 Tab 显示租赁、预估与关联门店客户指标；设置 Tab 改分组 / 标签 / 架构 |
| 建点 / 改点 | 两页签表单：基本信息（地图选点）、租赁信息、属性；设置页签选标签、架构、关联门店（必填） |
| 商业体 | 与点位同构的列表 / 详情 / 表单，字段更少（名称、激活码、地址、图片、类型、分组、标签） |
| 分组 | 点位 / 商业体分组的增删改与挂对象 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 入口与职位过滤 |
| [门店](../08-shop/shop-overview.md) | 统一选择页 `picker`（选门店 / 选点位 / 选商业体）、归类页 `classify`（本节点的分组用 `kind=poiGroup/pobGroup`）、门店详情 / 成员 / 第三方平台绑定（点位详情经关联门店跳入）；原 `radio-list`、`template-select-list` 归门店节点 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 选类型页、类型管理页、标签选择页、info-page 组件、动态全部页 |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 点位 / 商业体标签组维护 |
| 任务、商品、设备、客户、素材、卡券 | 组织与协同九宫格的落点，只带关联门店 `shopId` |
