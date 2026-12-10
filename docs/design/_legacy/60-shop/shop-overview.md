---
title: 铺位 · 门店 · 总览
subtitle: 线下零售网络里的两个对象 · 铺位（点位 poi / 商业体 pob / 授权）与门店（shop：档案 + 成员 + 标签/分组/架构/网格 + 裂变群 + 三方平台）· 只写新版本
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/shop/**, src/subpages/poi/**, src/pages/subpackage/place/**, src/constants/typeList.ts, src/config/let.ts, src/compon/list/select-type-list/index.tsx, src/compon/list/template-list/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, src/subpages/ip/ip-all-list/index.tsx, taro-base/services/sc/shop.ts, taro-base/services/sc/poi.ts, taro-base/services/sc/pob.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/tags-sc.ts, taro-base/services/bc/tag.ts, taro-base/services/sc/configs.ts, taro-base/services/sc/coupons-platform.ts, taro-base/components/InfoPage/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/utils/wx.ts, taro-base/utils/index.ts, taro-base/pages/shop/**]
---

> **一分钟读懂**
> **① 是什么** —— 管理页 `newList`「线下零售网络」分组里的两个入口：**铺位**（`/subpages/poi/index`，页面上叫"点位"，含点位 poi、商业体 pob、授权三个子对象）与**门店**（`/subpages/shop/index`，后端对象 shop）。两者都用"信息页"（taro-base `InfoPage`）做首页：顶部统计卡 + 折线图 + 动态 + 底部自绘 Tab。
> **② 给谁** —— 企业管理员（职位 `ADMIN`，分组 `root: ['ADMIN']` 决定可见）。门店成员/店长不从本模块进入，他们只被"选进"门店。
> **③ 能做什么** —— 门店：按类型建店（须绑定激活码）、选点定位、维护成员与管理员、打标签、归入分组/管理架构/网格、配置裂变群、绑定三方平台、看经营与数据。铺位：建点位（租赁与业绩预估字段 + 关联门店）、建商业体、点位/商业体分组与标签。
> **④ 边界** —— 门店号（place）、设备、客户、任务、商品等是**别的模块**，本模块只带 `shopId` 跳过去；地图**没有 `<map>` 组件**，只用 `wx.chooseLocation` 选点 + 腾讯位置服务逆地址解析；"授权"只有壳，创建页实际写的是商业体接口。
> **⑤ 最难重构的** —— 门店身上叠了五套"归类"（标签 SHOP_TAG、管理架构 SELLER_DEFINED 三级、分组 CUSTOM_TAG、网格 catalog SHOPGRID、历史网格标签 GROUP_TAG）且混存在 `tags` / `customTags` / `metadata.shopGridId` 三个位置，每次改一种都要原样保留另外几种；重构时收口为一个 `shopClassify` 合并工具；旧代码中"只做了一半"或写错的行为按"原行为 → 重构后行为"直接修正（见原型各节与台账）。
>
> 合同见 [铺位·门店 架构](shop-architecture.md)，界面见 [铺位·门店 原型](shop-prototype.md)，进度见 [铺位·门店 台账](shop-implementation.md)。

## 一 · 定位与用户

{cols: 18% auto}

| 项 | 内容 |
|---|---|
| **入口** | 自绘 TabBar「管理」→ `pages/tool/index` 的 `newList` →「线下零售网络」（`root: ['ADMIN']`）→「铺位」`/subpages/poi/index`、「门店」`/subpages/shop/index` |
| **跨模块入口** | 标签中心 `tag-list` →「门店标签」→ `shop-tag-info`；门店号 `ip-all-list` → 选门店 `shop-checked`；客户群 `groupchat-list` → 选裂变群链接 `shop-select-configuration` |
| **主要用户** | 企业管理员（ADMIN）：建店、配置归类体系、拉成员、配置裂变群 |
| **被动对象** | 企业成员（企微通讯录 userId）被选为门店成员 `wxEmployees`、管理员 `wxStaffs`；管理架构节点的负责人 `staffs` |
| **规模** | 清单 42 页：详写 32 页（门店 21、铺位 11），排除 10 页；另有 6 个注册/存在但不在清单的门店页一并列入排除。重构后合并为 18 个原生页（选择页、架构/分组/网格页、点位/商业体页、门店详情两版各合并） |
| **运行环境** | 只在企业微信内可用：选人 `wx.qy.selectEnterpriseContact`、姓名显示 `contactPlugin`（企微 open-data）都依赖企微 |

## 二 · 全景图

```
管理页 newList「线下零售网络」(ADMIN)
 ├─ 铺位 /subpages/poi/index  [InfoPage: 点位 | 商业体 | 授权 | 管理]
 │    ├─ 点位 ─ poi-list ─ poi-detail ─ poi-edit ─ radio-list(选门店)
 │    │                  └─ shop-info(门店数据视图)
 │    ├─ 商业体 ─ pob-list ─ pob-detail ─ pob-from
 │    ├─ 授权 ─ cert-from(实写商业体) · group-tag-list ─ tag-detail
 │    └─ 分组 template-group-list ─ template-select-list
 │
 └─ 门店 /subpages/shop/index  [InfoPage: 门店 | 门店网格 | 管理]
      ├─ 创建 → compon/select-type-list → shop-edit ─┬ group-select-list(分组)
      │                                             ├ defined-tag-list(架构)
      │                                             ├ defined-shopTag-list
      │                                             ├ shop-staff-list
      │                                             └ shop-money-list(三方平台)
      ├─ shop-list ─ shop-detail ─ 同上 + groupchat-list(跨) + 各业务模块?shopId=
      ├─ 网格 shop-grid-list ─ shop-grid-select-list
      └─ 管理菜单：类型(compon) · 分组/架构 defined-tag-list ─ shop-select-list
                  · 标签(tag-group-list) · 城市 shop-city-list → shop-list
                  · 裂变群 shop-group-configuration ─ shop-group-setup
```

**读图要点**

1. 两个首页都是 `InfoPage`：前几个 Tab 带"头卡 + 创建按钮"，最后一个"管理"Tab 是菜单列表；重构时做成一个通用的信息页组件。
2. 门店的"创建"都先进公共页 `compon/list/select-type-list` 选门店类型，再带 `type` 进 `shop-edit`；铺位的点位/商业体同理（`POI_TYPE_MANAGE` / `POB_TYPE_MANAGE`）。
3. 选择类子页（分组、架构、标签、成员、三方平台、门店）一律通过 `navigateTo` 的 `events` / `eventChannel` 回传结果，原生用 `wx.navigateTo({events})` + `getOpenerEventChannel()` 一一对应。

## 三 · 核心能力

{cols: 22% 40% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 门店总览 | 门店总数、本月新增、员工总数、新增门店折线、最新动态 | `subpages/shop/index` |
| 建店 / 改店 | 选类型 → 填名称、简介、激活码、分组、地址（地图选点自动解析省市区与经纬度）、头图、环境照、联系人、电话、三方门店 Code、入群链接；设置页签选成员、标签、分组、架构、三方平台 | `shop-edit` 及其选择子页 |
| 门店列表 | 城市/战区/自定义分组宫格筛选、名称搜索、类型筛选、标签筛选；单店上下架/删除、批量改标签/回收、跳门店号 | `shop-list` · `shop-city-list` |
| 门店详情 | 门店 · 经营 · 数据 · 设置四 Tab；员工/客户/群人数；经营入口九宫格（客户、素材、活动、订单、卡券、员工、任务、设备、商品）；数据四子页签 | `shop-detail` · `shop-staff-list` |
| 归类体系 | 管理架构三级树（可挂负责人、挂门店）、门店分组（一级）、门店网格（一级）、门店标签 | `defined-tag-list` · `group-select-list` · `shop-grid-list` · `shop-tag-info` |
| 裂变群 | 以"已有群"为种子，配置自动建群的群名与序号，生成群链接 | `shop-group-configuration` · `shop-group-setup` · `shop-select-configuration` |
| 三方平台绑定 | 给门店绑大众点评/抖音/快手/美团外卖/饿了么/小红书/高德门店 Code | `shop-money-list` |
| 铺位总览 | 点位总数、本月/本年新增、点位类型分类入口、点位基础工具；商业体同构；授权占位 | `subpages/poi/index` |
| 点位 | 列表（分组宫格、类型、标签筛选、批量改标签/回收）、详情、建/改（租金、租期、扣点、管理费、递增、堂食/外卖业绩预估、是否建议直营、现场图、评估报告、类型、分组、渠道、阶段、标签、关联门店） | `poi-list` · `poi-detail` · `poi-edit` · `radio-list` |
| 商业体 | 列表、详情、建/改（名称、激活码、地址、图片、类型、分组、标签） | `pob-list` · `pob-detail` · `pob-from` |
| 分组 | 点位/商业体分组（catalog）建删改、批量挂点位/商业体 | `template-group-list` · `template-select-list` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| **新开一家实体门店** | 门店首页「创建一个门店」→ 选「零售 · 实体店铺」→ 填名称、选激活码、地图选点、传头图、填电话 →「设置」页签选成员、设管理员、打标签、选管理架构 → 提交；后台先核销激活码拿到 `certId` 再建店，成功后跳门店列表 |
| **按战区看门店** | 门店列表 → 筛选类型选「战区」→ 点一级战区 → 二级 → 三级（第三级可点选高亮）→ 下方列表按 `wxTagIds` 过滤 |
| **搭管理架构** | 管理 →「门店架构管理」→ 添加架构（一级）→ 进入一级 → 添加子架构 → 三级止；任一非一级节点「更多管理」可改名、编辑成员（负责人）、移除门店、删除；「添加门店」从门店选择页多选挂入 |
| **划门店网格** | 门店首页「门店网格」Tab → 创建一个网格（或进网格列表「添加网格」）→ 进入网格 → 添加门店；门店的 `metadata.shopGridId` 写成网格 id |
| **配置一店一群裂变** | 管理 →「门店裂变群管理」→ 新增群链接 → 选已有群（须已关联门店）→ 填群名、群序号、备注 → 提交生成群链接；列表可复制链接、预览二维码 |
| **登记一个候选铺位** | 铺位首页「创建一个点位」→ 选点位类型 → 填名称、地图选点、楼层、面积、租赁信息、业绩预估、现场图 →「设置」选关联门店（必填）→ 发布 |

## 五 · 与其它模块的分工

{cols: 22% 30% auto}

| 模块 | 关系 | 说明 |
|---|---|---|
| 00 应用壳 | 入口 | 管理页 `newList` 与 `root` 过滤、请求层 `{sellerId}` 替换、`manager-version` 开关 |
| 01 公共组件 | 依赖 | `InfoPage`、`Table`、`Filter`、`CustomGrid(Checked)`、`EchartsOptions`/`CustomEcharts`、`Trends`、`ImageUpload`、`ContactPlugin`、`compon/list/select-type-list`、`compon/list/template-list`、`compon/list/trends-list`、`compon/tag/tag-select-list` |
| 30 客户 | 出口 + 入口 | 出：门店详情「客户管理」`customer-list?shopId`、裂变群选群 `clientele-select-list`；入：`groupchat-list` 调本模块 `shop-select-configuration` 选群链接 |
| 50 任务 | 出口 | 门店/点位详情「任务管理」`task-list?shopId`、`plan-list?shopId` |
| 70 门店号·设备 | 出口 + 入口 | 出：列表「门店号」`ip-all-list?shopId`、详情「设备管理」`equipment-list?shopId`；入：`ip-all-list` 用 `shop-checked?type=radio` 选门店；后端对象 place 属 70 |
| 90 内容 | 出口 | 门店详情「素材管理」`source-list?shopId`、「活动管理」`activitys-list-two?shopId` |
| 标签中心（00/01） | 入口 | `pages/subpackage/tag/tag-list` 的「门店标签」进 `shop-tag-info`；门店标签组管理走 `tag-group-list?type=SHOP_TAG` |
| 交易 / 卡券 / 商品 | 出口 | `transaction/new-list?shopId`、原生页 `couponList?shopId`、`product-list-new?shopId` |

## 六 · 待确认与规划

{cols: 8% auto}

| # | 内容 |
|---|---|
| O1 | [[待确认: "铺位"入口标题与页面内文案"点位"不一致，重构按哪个称呼对外]] |
| O2 | [[待确认: "授权"Tab 只有壳——统计取的是 GROUP_TAG 网格标签数、列表跳 `group-tag-list`、创建页 `cert-from` 写的是 `pob` 商业体接口；`certs` 服务存在但未被调用。重构是照壳还是接 `/sc/v1/sellers/{sellerId}/certs`]] |
| O3 | [[待确认: 门店号列表 `pages/subpackage/place/place-list` 在新版静态不可达（`ip-all-list` 不消费 `redirectUrl`），是否需要重构]] |
| O4 | [[待确认: 占位指标（首页"活跃门店数"、网格员工/好友数、点位/商业体折线、详情"任务"页签）接哪个统计接口]] |
| O5 | [[待确认: 门店类型模板的自定义字段是否在建店表单渲染并保存]] |
