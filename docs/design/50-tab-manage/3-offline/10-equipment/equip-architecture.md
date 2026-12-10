---
title: 设备 架构
subtitle: 原生路由与组件 · 接口（cc device / devices / scannerdevice · xc 小程序码 · sc contents / catalogs）· 数据对象与枚举 · 存储 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/subpages/equipment/**, src/constants/typeList.ts, taro-base/config/api.ts, taro-base/services/cc/device.ts, taro-base/services/cc/devices.ts, taro-base/services/cc/scannerDevice.ts, taro-base/services/cc/scannerdevices.ts, taro-base/services/xc/miniapps.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/utils/wx.ts, docs/design/_legacy/70-ip-equipment/ipe-architecture.md, docs/design/_legacy/70-ip-equipment/ipe-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— `subpages/equipment` 分包 9 个原生页 + 3 个壳页（分组、选择设备、行选择，逻辑在与门店号共用的主包组件里）。
> **② 接口** —— 设备读写混用 `/cc/v1/device`（列表、新建、删除）与 `/cc/v1/devices/{id}`（详情、修改）；巡检记录 `/cc/v1/scannerdevice`；设备码 `xc qr-codes/unlimit`。
> **③ 约束** —— 管理入口仅管理员；设备码扫开的详情页不判职位，只隐藏管理操作；metadata 各字段是 JSON 字符串。

## 一 · 原生路由与组件

{cols: 40% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/equipment/index` | 设备分包 | `subpages/equipment/index` |
| `subpages/equipment/equipment-list` | 设备分包 | 同名 |
| `subpages/equipment/equipment-info` | 设备分包 | 同名 |
| `subpages/equipment/equipment-edit` | 设备分包 | 同名（仅新建） |
| `subpages/equipment/equipment-inspection` | 设备分包 | `equipment-Inspection`（目录大写） |
| `subpages/equipment/equipment-inspection-record` | 设备分包 | 同名 |
| `subpages/equipment/equipment-inspection-info` | 设备分包 | 同名 |
| `subpages/equipment/inspection-template-list` | 设备分包 | 同名 |
| `subpages/equipment/inspection-template-edit` | 设备分包 | 同名 |
| `subpages/equipment/catalog-list?kind=device`（壳页） | 设备分包 | `equipment-group-list` |
| `subpages/equipment/member-picker?kind=device`（壳页） | 设备分包 | `equipment-select-list` |
| `subpages/equipment/pick-list?kind=deviceType｜deviceGroup`（壳页） | 设备分包 | `group-select-list` |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（公共） | 头卡 + 页内底部 Tab + 头部「+」 |
| `catalog-list` / `member-picker` / `pick-list`（主包，与门店号共用） | 见 [门店号架构](../09-ip/ip-architecture.md) |
| `device-card` | 设备卡片（封面、名称、类型、管理员、标签、状态、操作），列表 / 分组 / 选择页共用 |
| `inspect-item` | 巡检项 ✓ / ✗ 行 |
| `record-timeline` | 月 → 日分组时间轴，数据结构 `[{month, days:[{day, week, items}]}]` |
| `swipe-row` | movable-view 左滑删除（巡检模板编辑） |

## 二 · 接口

{cols: 9% 44% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `cc /device?sellerId&shopId&type&catalogId&tagId&tagIds&name&pageNum&pageSize` | 设备列表与总数（type 过滤需后端确认） |
| POST | `cc /device` | 新建设备 |
| DELETE | `cc /device/{id}` | 删除 / 回收 |
| GET | `cc /devices/{id}` | 设备详情 |
| PUT | `cc /devices/{id}` | 改标签、改分组（整对象 + tags / catalogs） |
| GET | `cc /scannerdevice?deviceId&shopId&sellerId&pageNum&pageSize&sort=createdTime,desc` | 巡检记录（当前状态取 pageSize=1；统计取 20 条；记录页分页） |
| GET | `cc /scannerdevice/{id}` | 单条巡检记录（含 `device{name}`） |
| POST | `cc /scannerdevice` | 提交巡检 |
| POST | `xc /miniapps/{thirdAppId}/qr-codes/unlimit {page:"subpages/equipment/equipment-info", scene:"<id>"}` | 设备小程序码，返回 `data.url` |
| GET | `sc /sellers/{sellerId}/contents?type=EQUIPMENT_TEMPLATE_TYPE｜INSPECTION_TEMPLATE&status=PUBLISHED` | 自定义设备类型、巡检模板列表 |
| GET / POST / PUT | `sc /sellers/{sellerId}/contents[/{id}]`（INSPECTION_TEMPLATE） | 巡检模板详情与保存 |
| GET / POST / PUT / DELETE | `sc /sellers/{sellerId}/catalogs[/{id}]?type=EQUIPMENT_GROU_MANAGE` | 设备分组（类型名原文拼写如此） |
| GET | `sc /sellers/{sellerId}/footprints?type=LOG&targetType=VINCI_CC_DEVICE` | 设备动态 |
| GET | `sc /sellers/{sellerId}/shops/{id}` | 新建时取门店状态 |
| POST | `sc /sellers/{sellerId}/files` | 封面、自定义图片字段上传 |

## 三 · 数据对象与枚举

{cols: 20% auto}

| 对象 | 关键字段 |
|---|---|
| Device（列表） | `id name status type shopId sellerId tags[] catalogs[] creator{name} createdTime metadata{cover, type(JSON{id,title,type})}` |
| Device（详情） | 另有 `metadata{control_list attributeList executor equipmentTemplate inspectionTemplate inspectionList shopInfoTemplate}`，均为 JSON 字符串 |
| 新建体 | `name sellerId shopId status(=门店 status) type tags[] catalogs[{id｜"default",name｜"未分类"}] creator{id,type:"VINCI_UC_USER",name} metadata{…}`（metadata 各项 `JSON.stringify`） |
| control_list 项 | `{type:"text"｜"image", name, value, required}`，来自自定义类型 `body.control_list` |
| 巡检提交体 | `name:"巡检" creator{id,type,name} device{eid,etype} status type(=status) sellerId shopId metadata{additionalProp1: JSON[{name,status:boolean}], remark}` |
| INSPECTION_TEMPLATE | `title type body:"-" bodyFormat:"TEXT" status:"PUBLISHED" metadata{inspectionList: JSON[{name}]}` |

{cols: 24% auto}

| 枚举 | 取值 |
|---|---|
| 巡检 / 设备状态 | `normal` 正常 · `abnormity` 异常（唯一判断函数 `statusText()`） |
| 固定设备类型 | `EQUIPMENT_TEA_MAKER` 茶饮机 · `EQUIPMENT_ICE_MAKER` 制冰机 · `EQUIPMENT_COFFEE_MACHINE` 咖啡机 · `EQUIPMENT_POS_MACHINE` POS 收银机 · `EQUIPMENT_RECEIPT_PRINTER` 小票机 · `EQUIPMENT_TV` 电视机 · `EQUIPMENT_KT_BOARD` KT 板 |
| 自定义类型 | `contents.type = EQUIPMENT_TEMPLATE_TYPE`，id 作为 device.type |
| 标签类型 | `EQUIPMENT_TAG` |

## 四 · 存储

{cols: 26% auto}

| 存储 | 内容 |
|---|---|
| 页面 data | 表单、筛选、分页游标；不新增本地缓存 |
| eventChannel 事件 | `typePicked`（选类型页 → 新建）、`pick`（行选择 / 巡检模板选择）、`memberChange`、`tags`、`shop`、`staff` |
| 退役 | `setBackInfo("BasicTypeForm" / "typeDetail" / "OtherTypeList")`，公共选类型页与类型模板页同步改 eventChannel |

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 管理入口仅 `ADMIN`；扫码 / 动态进入的详情、巡检、记录页不判职位，管理操作（删除、标签、批量）仅管理员显示 |
| 小程序码 | `scene` ≤ 32 字符；`page` 必须是已发布版本里存在的页面 |
| 相册 | 保存设备码需 `scope.writePhotosAlbum`，拒绝后 `wx.openSetting` |
| 企业微信 | 责任人选择用企业微信通讯录，仅企业微信内可用 |
| 巡检 | 无拍照、无扫码 API；提交依赖当前员工身份（creator） |

## 六 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/equipment/index` | 重构 | `index`（标题改「设备」） |
| `subpages/equipment/equipment-list/index` | 重构 | `equipment-list` |
| `subpages/equipment/equipment-info/index` | 重构 | `equipment-info`（解析 scene） |
| `subpages/equipment/equipment-edit/index` | 重构 | `equipment-edit`（仅新建；编辑分支入口已注释，不做） |
| `subpages/equipment/equipment-inspection/index` | 重构 | `equipment-inspection`（目录统一小写） |
| `subpages/equipment/equipment-inspection-record/index` | 重构 | `equipment-inspection-record` |
| `subpages/equipment/equipment-inspection-info/index` | 重构 | `equipment-inspection-info` |
| `subpages/equipment/inspection-template-list/index` | 重构 | `inspection-template-list` |
| `subpages/equipment/inspection-template-edit/index` | 重构 | `inspection-template-edit`（`copy=true` 无调用方，不做） |
| `subpages/equipment/equipment-group-list/index` | 合并 | `catalog-list?kind=device` |
| `subpages/equipment/equipment-select-list/index` | 合并 | `member-picker?kind=device` |
| `subpages/equipment/group-select-list/index` | 合并 | `pick-list?kind=deviceType｜deviceGroup` |
| `subpages/equipment/equipment-template-list/index`、`equipment-template-edit/index` | 不重构 | 设备模板入口与调用均已注释 |
| 列表卡片「设备巡检 / 设备关联」工具 | 不重构 | 原已隐藏 |
