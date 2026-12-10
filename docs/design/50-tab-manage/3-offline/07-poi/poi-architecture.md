---
title: 铺位 架构
subtitle: 原生路由 · 组件 · 接口 · 点位 / 商业体对象与枚举 · 地图与定位 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/poi/**, src/subpages/shop/group-tag-list/index.tsx, src/subpages/shop/tag-detail/index.tsx, src/config/let.ts, taro-base/services/sc/poi.ts, taro-base/services/sc/pob.ts, taro-base/services/sc/certs.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/sc/place.ts, taro-base/services/sc/footprints.ts, taro-base/utils/wx.ts, taro-base/utils/index.ts, docs/design/_legacy/60-shop/shop-architecture.md]
---

> **一分钟读懂**
> **① 组成** —— 分包 `subpages/poi` 4 个原生页：`index` · `list` · `detail` · `form`（`kind=poi|pob`）；分组、选择页借门店分包的 `classify`、`picker`。
> **② 接口** —— 点位 `/pois`、商业体 `/pobs` 的 REST；分组 `/catalogs`；标签 `/tags`；动态 `/footprints`；逆地址解析走后端代理。
> **③ 约束** —— 仅管理员、仅企业微信；`chooseLocation` 需隐私声明；点位详情里的门店能力一律经关联门店 `shopId`。

## 一 · 原生路由与组件

{cols: 34% 14% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/poi/index` | `subpages/poi` | `subpages/poi/index` |
| `subpages/poi/list?kind=poi/pob&type=` | 同上 | `poi-list` + `pob-list` |
| `subpages/poi/detail?kind=&id=&tab=` | 同上 | `poi-detail` + `pob-detail` |
| `subpages/poi/form?kind=&id=&type=` | 同上 | `poi-edit` + `pob-from`（`cert-from` 副本删除） |
| `subpages/shop/classify?kind=poiGroup/pobGroup` | `subpages/shop`（门店节点） | `template-group-list` |
| `subpages/shop/group-tag-list` · `tag-detail` | `subpages/shop` | 同名；随 A7 去留 |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（60 公共） | 自定义导航、头卡、主按钮、底部图片 Tab、小程序码浮层 |
| `poi-card` | 点位 / 商业体列表卡，按 `kind` 出字段 |
| `group-grid` | 分组宫格多选 |
| `batch-bar` | 批量勾选与底部操作栏（门店列表共用） |
| `form-schema` | 表单字段配置：`POI_FIELDS` / `POB_FIELDS`，渲染、校验顺序、提交组装 |
| `location-field` | 地址行 + 地图按钮：`chooseLocation` → 逆地址解析 → 回填；处理未授权 |
| `location-card` | 详情位置卡：原生 `map`（`enable-scroll=false`、单个 marker）+ 导航 |
| `ec-chart`（裁剪版 echarts，放本分包） | 首页折线 |

## 二 · 接口

{cols: 8% 40% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/pois?pageNum&pageSize&nameLike&type&catalogId&tagCode&createdTimeGte&createdTimeLte` | 点位列表、总数、本月 / 本年新增 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/pois[/{id}]` | 点位详情、新建、全量更新、删除 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/pobs[/{id}]` | 商业体同上 |
| GET / POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]?type=POI/POB` | 点位 / 商业体分组 |
| GET | `/sc/v1/sellers/{sellerId}/tags?categoryCode=&type=&onlyTop=&pageNum&pageSize` | 网格列表（授权） |
| PUT | `/bc/v1/tags/{id}` | 网格改名（授权） |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=POI_TYPE_MANAGE/POB_TYPE_MANAGE&status=PUBLISHED` | 自定义类型名与字段模板 |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=VINCI_SC_POI/VINCI_SC_POB` | 最新动态 |
| POST | `/sc/v1/sellers/{sellerId}/places/{shopId}/batch/update/contact` | 全渠道客服修改（关联门店） |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 首页 / 详情小程序码 |
| GET | 后端逆地址解析代理（新增，路径待后端定，入参 `lat,lng`） | 原前端直连 `apis.map.qq.com/ws/geocoder/v1` 并持 key，重构后不持 key |
| GET | `/sc/v1/sellers/{sellerId}/certs` | 授权（仅 A7 决定保留时接入，字段未知） |

门店详情、成员、三方平台、统计接口见 [门店 架构](../08-shop/shop-architecture.md)。

## 三 · 数据对象与枚举

{cols: 14% 50% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| 点位 poi | `id name type location{address,province,city,area,longitude,latitude} floor usableArea rent leaseTerm commonssionRate adminFee increment dinelnPE takeawayPE reportIssued siteImg[] assessmentReport catalogs[] channel stage shopId tags[] wxGroupChats developer` | `type`：POI_MAIN POI 点位 / POI_MINIPROGRAM 小程序 / POI_POS / POI_ECOMMERCE 电商 / POI_MEITUAN 美团外卖 / POI_REDBOOK 小红书 / POI_JD / POI_DY / POI_KS / POI_TAOBAO；`channel` 0 朋友推荐 · 1 门店广告 · 2 抖音 · 3 小红书 · 4 未知来源；`stage` 0 新点位 · 1 审核中 · 2 转点位 |
| 商业体 pob | `id name couponCode type location… catalogs[] tags[] customTags[] metadata{siteImg(JSON 串), owner(JSON 串), createdTime}` | `type`：POB_MAIN 商业体 |
| 分组 catalog | `id name type(POI/POB) order icon` | 默认分组 `{id:'default', name:'默认分组'}`（前端常量） |
| 点位类型分组（首页） | 主点位{POI_MAIN} · DTC{小程序, POS, 电商} · O2O{美团外卖, 小红书} · 电商{京东, 抖音, 快手, 淘宝} | 本地常量 |

字段名 `commonssionRate`、`dinelnPE` 按后端现状保留拼写。原 `shop`（整门店 JSON 字符串）字段停写，只写 `shopId`。

## 四 · 存储与回传

本节点不新增本地存储。页面间回传一律 `wx.navigateTo({events})` + `getOpenerEventChannel()`：选类型 → `picked{type}`；选门店 / 选点位 → `picked{added, removed, items}`（见门店节点 `picker`）；表单保存后 `emit('saved')` 让详情刷新。

## 五 · 硬约束

{cols: 24% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 入口：「线下零售网络」整组 `root:['ADMIN']`；页面 `onLoad` 再判断，非管理员显示无权限页 |
| 企业微信 | 选人 `wx.qy.selectEnterpriseContact`、姓名 open-data 仅企微 |
| 位置 | `app.json` 保留 `requiredPrivateInfos:['chooseLocation']` 与 `permission.scope.userLocation`；隐私协议需含位置用途；详情 `map` 组件只做展示 |
| 写法 | `PUT /pois/pobs/{id}` 一律先取全量再合并变更 |
| 包体 | echarts 裁剪版放 `subpages/poi`，不进主包 |

## 六 · 原页面去向

{cols: 38% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/poi/index` | 重构 | 同名 |
| `subpages/poi/poi-list/index` | 合并 | `subpages/poi/list?kind=poi` |
| `subpages/poi/pob-list/index` | 合并 | `subpages/poi/list?kind=pob` |
| `subpages/poi/poi-detail/index` | 合并 | `subpages/poi/detail?kind=poi` |
| `subpages/poi/pob-detail/index` | 合并 | `subpages/poi/detail?kind=pob` |
| `subpages/poi/poi-edit/index` | 合并 | `subpages/poi/form?kind=poi` |
| `subpages/poi/pob-from/index` | 合并 | `subpages/poi/form?kind=pob` |
| `subpages/poi/cert-from/index` | 不重构 | 商业体表单副本；授权表单待 A7 |
| `subpages/poi/template-group-list/index` | 合并 | 门店节点 `classify?kind=poiGroup/pobGroup` |
| `subpages/shop/group-tag-list/index` | 待定 | 随 A7；保留则同名重构 |
| `subpages/shop/tag-detail/index` | 待定 | 随 A7；保留则同名重构 |
| `subpages/poi/radio-list/index` · `template-select-list/index` | 归门店节点 | 并入 [门店](../08-shop/shop-architecture.md) `picker` |
