---
title: 设备 总览
subtitle: 线下零售网络 › 设备 · 设备台账 · 设备码 · 巡检与巡检模板 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/equipment/**, src/constants/typeList.ts, taro-base/services/cc/device.ts, taro-base/services/cc/devices.ts, taro-base/services/cc/scannerDevice.ts, taro-base/services/xc/miniapps.ts, docs/design/_legacy/70-ip-equipment/ipe-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员（ADMIN）登记和管理设备；到店员工扫设备码直达设备详情填写巡检。
> **② 解决什么** —— 门店设备（茶饮机、制冰机、收银机……）有台账、有码、有巡检记录，异常一眼可见，近 20 次哪项常出问题有统计。
> **③ 页面** —— 原 12 个可达页重构为 **9 个原生页 + 3 个壳页**（分组、加入分组、行选择三类逻辑与门店号共用组件）。
> **④ 边界** —— 巡检是逐项 ✓ / ✗ + 整体正常 / 异常的勾选表单，没有拍照与扫码 API；设备码由后端生成小程序码。
> **⑤ 去哪看细节** —— 逐屏界面见 [设备原型](equip-prototype.md)，接口与数据见 [设备架构](equip-architecture.md)。同组的 [门店号](../09-ip/ip-overview.md) 提供共用组件。

## 一 · 页面树

```text
管理 Tab › 线下零售网络 › 设备（ADMIN）
└── 设备首页                         subpages/equipment/index（页内 Tab：设备 · 管理）
    ├── 设备列表                     subpages/equipment/equipment-list[?type=&shopId=]
    │   ├── 设备详情                 subpages/equipment/equipment-info?id=（扫码：?scene=<id>）
    │   │   ├── 检查记录             subpages/equipment/equipment-inspection-record?id=
    │   │   │   └── 巡检记录         subpages/equipment/equipment-inspection-info?id=
    │   │   └── 填写巡检             subpages/equipment/equipment-inspection?id=
    │   └── 填写巡检（卡片直达）
    ├── 新增设备（头卡「+」/ 列表）   公共选类型页 → subpages/equipment/equipment-edit?type=
    │   ├── 设备类型 → pick-list?kind=deviceType
    │   └── 设备分组 → pick-list?kind=deviceGroup
    ├── 设备类型管理 →               公共类型模板页（EQUIPMENT_TEMPLATE_TYPE）
    ├── 设备分组                     subpages/equipment/catalog-list?kind=device（组内 → member-picker?kind=device）
    ├── 设备标签 →                   管理 › 标签中心（EQUIPMENT_TAG）
    └── 巡检模板                     subpages/equipment/inspection-template-list
        └── 编辑巡检模板             subpages/equipment/inspection-template-edit[?id=]
外部入口：门店 / 网格 / 铺位详情「设备」→ equipment-list?shopId=；素材分组点设备 → equipment-info；
          各动态页巡检条目 → equipment-inspection-info；设备类型编辑「巡检模板」→ inspection-template-list?mode=select
          微信扫设备码 → equipment-info?scene=<id>
```

## 二 · 职位差异

{cols: 24% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 设备首页、列表、新增、删除、分组、标签、巡检模板 |
| 其他员工 | 管理 Tab 看不到设备入口；扫设备码或从动态进入时，可看设备详情、填写巡检、看巡检记录（不显示「…」删除与标签编辑） |

## 三 · 核心能力

{cols: 22% 46% auto}

| 能力 | 用户得到什么 | 原生页 |
|---|---|---|
| 设备总览 | 设备总数、设备类型数与前 5 类、设备工具、最新动态 | `index` |
| 设备台账 | 按分组 / 类型 / 标签 / 名称筛选；最近巡检状态；批量编辑标签与回收；删除 | `equipment-list` |
| 新建设备 | 名称、类型（固定 7 类 + 自定义类型）、门店、封面、责任人、类型自定义字段、分组、标签 | `equipment-edit` |
| 设备详情与设备码 | 当前状态、动态、标签、近 20 次巡检项异常统计；设备信息浮层；小程序设备码保存 | `equipment-info` |
| 巡检 | 逐项 ✓ / ✗ + 整体正常 / 异常 + 备注；按月日时间轴看记录；单条记录详情 | `equipment-inspection`、`-record`、`-info` |
| 巡检模板 | 巡检项增删、排序；设备类型可引用 | `inspection-template-list`、`inspection-template-edit` |
| 设备分组 | 分组增改删，组内设备加入 / 移出 | `catalog-list`、`member-picker` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| 登记一台新设备 | 首页「+」→ 选类型 → 填名称、门店、封面、责任人（自定义类型补其他配置）→ 设置 Tab 选分组和标签 → 提交 → 进入设备列表 |
| 贴设备码 | 设备详情 › 设备码 → 保存到相册 → 打印贴在设备上 |
| 到店巡检 | 微信扫设备码 → 设备详情 → 填写巡检 → 逐项勾选、选正常 / 异常、写备注 → 提交 |
| 找问题设备 | 设备列表看红色「异常」→ 详情看巡检项统计 → 查看全部记录 |

## 五 · 与其它节点的分工

{cols: 28% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 「线下零售网络 › 设备」入口与职位过滤 |
| [门店](../08-shop/shop-overview.md) / [铺位](../07-poi/poi-overview.md) | 详情页「设备」入口落到本节点列表（`shopId`）；门店选择页归门店 |
| [门店号](../09-ip/ip-overview.md) | 提供 `catalog-list` / `member-picker` / `pick-list` 共用组件 |
| [任务](../../2-collab/06-task/task-overview.md) | 各动态页的巡检条目落到本节点巡检记录；设备类型编辑引用巡检模板 |
| [素材](../../4-online/14-material/material-overview.md) | 素材分组点设备落到设备详情 |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 设备标签管理（`EQUIPMENT_TAG`）与标签选择页 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 选类型页、类型模板页、动态列表、图片上传、员工选择 |
| [待确认汇总](../../../99-appendix/decisions.md) | C8 批量改标签追加；巡检备注字段 D20、设备码 scene 长度 D21、列表 type 过滤 D22 |
