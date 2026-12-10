---
title: 互联 · 联盟 · 上下游 总览
subtitle: 模块 20 · 前缀 ic · 互联 tab（合作广场/联盟/企业主页）+ 添加联盟 + 合作计划（connect）+ 上下游/商家（stream）· 只写 newVersion
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/space/index.tsx, src/pages/space/Components/Alliance/index.tsx, src/pages/space/Components/Content/index.tsx, src/subpages/union/union-add/index.tsx, src/subpages/connect/*/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/*/index.tsx, src/pages/tool/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/app.config.ts, src/constants/typeList.ts, src/config/let.ts, config/index.js, taro-base/services/sc/sellerSpace.ts, taro-base/config/api.ts, taro-base/components/InfoPage/index.tsx]
---

> **一分钟读懂**
> **① 这是什么** —— 企业之间"结成关系"的三块业务：**联盟**（互联 tab 里按星图/换量/城市/抖音/采购五类建联盟，数据是 `spaces`）、**合作计划**（`CONNECT_SPACE` 活动：伙伴/客户招募、申请审核、报备、招商计划）、**上下游**（管理 › 上下游：上下游空间 + 商家 + 分组/类型/标签）。
> **② 给谁** —— 企微内 **ADMIN** 为主：互联 tab 与管理页"上下游"入口都只对 ADMIN 显示；合作计划详情对 owner/partner/customer/intender 四种身份分别显隐功能格。
> **③ 能做什么** —— 建联盟并按类型浏览、看我发起/参与的联盟；看合作计划、申请加入、审核申请、出邀请码、活跃补贴报备、制定招商计划；建/编辑/解散上下游，挂商家，管分组。
> **④ 不写什么** —— 老版本互联（我的/推荐/发现 + 扫码 + ConnectList）、老"上下游" `pages/subpackage/updowngroup`（目录已删、路由注释）、源码里无活入口的 16 个路由（connect 7 · stream 9），统一列在台账"排除项"。
> **⑤ 重构后** —— 26 个新版可达界面（1 个内嵌组件 + 25 个路由）合并为 **21 个原生页 + 1 个 Tab 组件**：联盟/上下游表单合一、伙伴/客户管理合一、两套分组页合一、两套选择页合一；回传统一 eventChannel；冒泡双跳、选择已有商户不落库、商家分组失效、pos-add 丢标签等缺陷直接修。

## 一 · 定位与用户

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| **定位** | 企业间关系层：联盟（横向合作）· 合作计划（招商/伙伴网络）· 上下游（供应/加盟链路与商家） |
| **主用户** | 企业管理员 `ADMIN`（`getStaffPosition()`）；互联 tab 有 `root:['ADMIN']`，管理页"组织和协同"分组也是 `root:['ADMIN']` |
| **次用户** | 合作计划的 partner / customer / intender（其他企业的员工经首页卡片、邀请小程序码进入合作计划详情） |
| **版本** | 只重构 `manager-version === 'newVersion'`；互联组件在新版把导航栏设为白字 `#13c2c2` |
| **数据主体** | `spaces`（联盟、上下游同表，用 `type` 区分）· `activities`（合作计划，`type=CONNECT_SPACE`）· `partners`（加入关系）· `sellers`（商家）· `catalogs`（分组） |

## 二 · 全景图

```
 page-tabBar（自绘 TabBar）
 ├─ 首页(10 模块) ── 合作计划卡 ItemCardOne ──► connect-detail ─┬► connect-introduce
 │        └─ 首次启动弹窗 ──► connect-edit                       ├► connect-investment ─► connect-plan
 │        └─ 卡片"查看全部/商品采购/活跃补贴报备"                  ├► connect-data-radar（静态）
 │             ├► connect-partners-school                         ├► connect-partners-list / connect-customer-list
 │             ├► connect-market                                  ├► connect-apply-list
 │             └► connect-report-list ─► connect-report-edit      ├► connect-report-list / school / market
 │                                                                └► connect-edit（计划设置）
 ├─ 互联(仅 ADMIN) = pages/space 组件
 │     ├ 合作广场：5 张联盟卡 ──► union-add?type=&typeName=
 │     │           类型 tab + Alliance 列表（只读）
 │     ├ 联盟：我发起的 / 我参与的 + Alliance 列表（只读）
 │     └ 企业主页：企业介绍(写死) ─► customer/seller-detail?id=wwa0eca081a49d28e9
 │                 合作品牌(写死, 暂未开发) · 联系方式(写死, 可复制)
 └─ 管理(ADMIN) › 组织和协同 › 上下游 ──► subpages/stream/index（InfoPage 三 tab）
       ├ 上下游 tab ─► stream-list ─► stream-detail ─┬► stream-seller-detail
       │            ─► 创建（compon select-type-list）─► stream-add ─► group-select-list
       │            ─► stream-group-list ─► template-select-list?type=STREAM
       ├ 商家 tab  ─► stream-seller-list ─► customer/seller-detail（跨模块）
       └ 管理 tab  ─► stream-group-list · template-group-list-merchant · 标签/类型（公共页）
                       stream-detail ─► pos-add · template-select-list?type=SELLER · stream-seller-list
```

读图要点：

1. **联盟与上下游共用 `spaces` 接口**：union-add 只是 `POST spaces` 带 `type=<联盟枚举>`、`metadata.isUnion='yes'`；原上下游列表不排除联盟类型（`notTypes` 已注释），重构排除联盟类型，并把两个表单合并为 `space-form`。
2. **合作计划（connect）不从互联 tab 进入新版**：新版互联不再渲染 ConnectList；新版入口来自**首页**（与老版本共用）和**邀请/海报小程序码**。
3. **企业主页三子 tab 全是前端常量**，"查看详情"跳硬编码企业 `wwa0eca081a49d28e9`（飞冰科技 CORPID），对所有企业显示同一份内容；去留待业主定（六·Q1）。

## 三 · 核心能力

{cols: 20% 45% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 建联盟 | 选五类之一，填名称/招募要求/封面/管理员/标签，提交即建 | `pages/space`（合作广场）· `union-add` |
| 浏览联盟 | 按类型看全部联盟；看我发起/我参与的联盟；卡片显示企业数 | `pages/space` |
| 企业主页 | 查看（写死的）企业概况、合作品牌、联系方式，复制网址/邮箱 | `pages/space`（企业主页） |
| 合作计划 | 看计划、按身份显示功能格、申请加入、owner 改状态/删除/编辑 | `connect-detail` · `connect-edit` · `connect-introduce` |
| 伙伴与客户 | 看已加入伙伴/客户；owner 审核申请 | `connect-partners-list` · `connect-customer-list` · `connect-apply-list` |
| 邀请码 | 选加入角色生成小程序码 | `connect-detail`（弹层） |
| 招商计划 | 年/季/月度门店与城市目标，标记完成 | `connect-investment` · `connect-plan` |
| 活跃补贴报备 | 用 6 位服务码给伙伴企业报备，owner 受理/裁决（仅 CONNECTID 计划） | `connect-report-list` · `connect-report-edit` |
| 学院与采购 | 伙伴学院内容列表；采购商品跳微信小店 | `connect-partners-school` · `connect-market` · `connect-data-radar`（静态） |
| 上下游 | 统计、类型入口、列表筛选、建/编辑/解散、管理员、标签、分组、挂商家 | `stream/index` · `stream-list` · `stream-detail` · `stream-add` · `group-select-list` |
| 商家 | 企业全部商家（服务商视角）、商家详情（阶段、管理员、关联对象）、新增商家 | `stream-seller-list` · `stream-seller-detail` · `pos-add` · `template-select-list` |
| 分组管理 | 上下游分组 / 商家分组两级管理，批量关联与移除 | `stream-group-list` · `template-group-list-merchant` |

## 四 · 典型场景

{cols: 20% auto}

| 场景 | 步骤 |
|---|---|
| 管理员建一个抖音联盟 | 互联 › 合作广场 › 抖音联盟卡 → union-add（标题"添加抖音联盟"）→ 填名称、招募要求、封面 → 设置 tab 选管理员、标签 → 提交 → 返回后在"抖音联盟"类型 tab 下看到（需手动切 tab 或下拉刷新） |
| 查看我参与的联盟 | 互联 › 联盟 › 我参与的 → 按 `memberId=当前员工 userid` 拉 `spaces` |
| 伙伴企业申请加入合作计划 | 扫邀请码 → connect-detail（解析 scene 得 id/role/sid/uid）→ 填联系人、电话 → 申请加入 → owner 在申请管理里同意 |
| 新建上下游并挂商家 | 管理 › 上下游 › "创建一个上下游" → 选类型（公共 select-type-list）→ stream-add → 提交 → stream-list → 详情 › 下游管理 "+" → 新增商户（pos-add）或选择已有商户 |
| 整理上下游分组 | 上下游 › 管理 › 上下游分组管理 → 添加分组 → 进入分组 → 添加上下游（template-select-list）/ 移除 / 删除分组 |

## 五 · 与其它模块的分工

{cols: 22% 40% auto}

| 模块 | 关系 | 接缝 |
|---|---|---|
| 00 应用壳 | 自绘 TabBar、`manager-version`、职位 | 互联 tab 的显隐与内嵌；page-tabBar 的下拉刷新转发给 space 组件 |
| 01 公共组件 | 标签选择、类型选择、类型模板、动态列表、InfoPage、Filter、Table、ImageUpload、SubmitButton、contactPlugin | `/compon/tag/tag-select-list` · `/compon/list/select-type-list` · `/compon/list/template-list` · `/compon/list/trends-list` · `/pages/subpackage/tag/tag-group-list` |
| 10 首页/数据 | 首页 ItemCardOne 是 connect 的主入口；首页首启弹窗进 connect-edit | 本模块只写 connect 子页；卡片本身归 10 |
| 30 客户 / 40 企业 | 企业详情 `subpages/customer/seller-detail` | 企业主页"查看详情"、伙伴/客户列表、商家列表、商家分组二级都跳此页 |
| 50 任务 | `template-group-list-merchant?type=PLAN` 分支跳 `/subpages/task/*` | 新版只从 MERCHANT_GROUP 进入，PLAN 分支不可达 |
| 管理页（40/00） | `pages/tool` newList "组织和协同 › 上下游" | 本模块入口；版本切换按钮也在那 |

## 六 · 待确认与规划

{cols: 6% auto}

| # | 项 |
|---|---|
| Q1 | [[待确认: 企业主页三子 tab（corpInfo/brandList/contactInfo）与"查看详情"企业 `wwa0eca081a49d28e9` 全部写死——改成当前企业还是保留。建议默认：改成当前企业，合作品牌/联系方式无数据源则隐藏]] |
| Q2 | [[待确认: 占位指标（数据雷达、上下游中枢"1000 人/伙伴总数/活跃"、上下游详情折线、商家详情"跟进记录"）接哪个接口或先隐藏。建议默认：先隐藏]] |
| Q3 | [[待确认: 上下游详情二维码扫码落地页。建议默认：先隐藏二维码]] |
| — | [[规划: 联盟卡点击无详情页（onClick 注释），联盟详情/编辑需求待产品给出]] |
