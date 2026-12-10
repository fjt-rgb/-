---
title: 互联 Tab 总览
subtitle: 企业之间结成关系：联盟（合作广场）与互联活动（伙伴 / 客户招募、报备、招商）· 页面树 · 身份差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/space/index.tsx, src/pages/space/Components/Alliance/index.tsx, src/subpages/union/union-add/index.tsx, src/subpages/connect/*/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/config/index.ts, docs/design/_legacy/20-interconnect/ic-overview.md, docs/design/_legacy/20-interconnect/ic-implementation.md]
---

> **一分钟读懂**
> **① 给谁用** —— 互联 Tab 只给企业管理员；互联活动的各页还给受邀的伙伴企业、客户企业员工（经首页活动卡或邀请小程序码进入）。
> **② 解决什么** —— 管理员在合作广场按五类建联盟、看自己发起和参与的联盟；在互联活动里招募伙伴与客户、审核申请、出邀请码、做活跃补贴报备和招商计划。
> **③ 页面** —— 互联 Tab 组件 1 个 + 原生页 13 个（添加联盟 1、互联活动 12）；原伙伴管理 / 客户管理合并为一页。
> **④ 与原版的差别** —— 联盟卡一次点击只跳一次；三个列表都能分页与刷新；企业主页改为当前企业；活动详情、报备、招商计划的重复提交与覆盖写问题修掉；数据雷达入口在接口确定前隐藏。
> **⑤ 去哪看细节** —— 逐屏界面见 [互联 Tab 原型](connect-prototype.md)，接口与数据见 [互联 Tab 架构](connect-architecture.md)。

## 一 · 页面树

```text
互联 Tab（Tab 壳内组件，仅管理员）       components/tab-connect
├── 合作广场 › 五张联盟卡
│   └── 添加联盟                         subpages/stream/space-form?kind=union&type=   （与上下游共用表单页）
├── 联盟 › 我发起的 / 我参与的            （联盟卡只读，无详情页）
└── 企业主页 › 查看详情 →                客户 › 企业详情

互联活动（入口：首页互联活动卡、首页首次进入弹窗、邀请小程序码）
├── 活动详情                             subpages/connect/connect-detail/index?id= | scene=
│   ├── 基本信息                         subpages/connect/connect-introduce/index?id=
│   ├── 招商计划                         subpages/connect/connect-investment/index?id=
│   │   └── 制定 / 编辑计划              subpages/connect/connect-plan/index?id=&code=
│   ├── 数据雷达（入口暂隐藏）            subpages/connect/connect-data-radar/index?id=
│   ├── 伙伴管理 / 客户管理              subpages/connect/member-list/index?kind=partner|customer&id=
│   │   └── 点行 →                       客户 › 企业详情
│   ├── 申请管理                         subpages/connect/connect-apply-list/index?id=
│   ├── 报备列表                         subpages/connect/connect-report-list/index?id=&role=
│   │   └── 活跃补贴报备                 subpages/connect/connect-report-edit/index?id=&role=
│   ├── 伙伴学堂                         subpages/connect/connect-partners-school/index?id=
│   │   └── 点行 →                       首页 › 服务指引详情 pages/guide/index
│   ├── 互联商城                         subpages/connect/connect-market/index?sellerId=&shopId=
│   │   └── 点商品 →                     微信小店（另一个小程序）
│   └── 活动设置 › 编辑                  subpages/connect/connect-edit/index?id=
└── 新建互联活动（首页首次进入）          subpages/connect/connect-edit/index?init=true
```

说明：伙伴学堂、互联商城、报备列表的**第一入口在首页互联活动卡**，页面归本节点；首页只放卡片（见 [首页 Tab 原型](../10-tab-home/home-prototype.md)）。

## 二 · 职位与身份差异

{cols: 22% auto}

| 职位 / 身份 | 看到什么 |
|---|---|
| 管理员 | 底栏有「互联」；合作广场、联盟、企业主页三个子页 |
| 区域经理 / 店长 / 店员 | 没有互联 Tab；如被邀请，可经小程序码进入活动详情 |
| 活动发起方（owner） | 活动详情全部功能：改状态、招商计划、邀请码、伙伴 / 客户、报备、学堂、商城、申请管理、活动设置 |
| 伙伴（partner） | 基本信息、邀请码、伙伴 / 客户（只看自己邀请的）、报备（只看本企业的）、学堂、商城 |
| 客户（customer） | 基本信息、邀请码 |
| 意向方（intender） | 基本信息 + 申请加入表单；申请后显示「申请中」 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 建联盟 | 星图 / 换量 / 城市 / 抖音 / 采购五类，填名称、招募要求、封面、管理员、标签即建；返回后直接看到新联盟 |
| 浏览联盟 | 按类型看全部联盟；看我发起 / 我参与的联盟；卡片显示企业数 |
| 企业主页 | 当前企业的概况，进企业详情 |
| 互联活动 | 按身份显示功能；发起方改状态、编辑、删除；意向方申请加入 |
| 伙伴与客户 | 已加入的伙伴 / 客户列表；发起方审核加入申请 |
| 邀请码 | 选加入角色生成小程序码，扫码直达活动详情并预选角色 |
| 招商计划 | 年 / 季 / 月度门店数与城市数目标，标记完成 |
| 活跃补贴报备 | 伙伴用 6 位企业服务码给伙伴企业报备；发起方受理并给出结果（仅白名单活动） |
| 学堂与商城 | 活动的服务指引目录；商品分类浏览后到微信小店采购 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../00-app/app-overview.md) | Tab 壳、职位、互联 Tab 的显隐；宿主页把下拉刷新 / 触底转给 Tab 组件 |
| [首页 Tab](../10-tab-home/home-overview.md) | 互联活动卡（活动详情、伙伴学堂、互联商城、报备列表的入口）、首次进入弹窗、服务指引详情页 |
| [管理 › 上下游](../50-tab-manage/2-collab/05-stream/stream-overview.md) | 提供共用表单页 `space-form`（本节点用 `kind=union`）；联盟与上下游共用 `spaces` 数据，上下游一侧排除联盟类型 |
| 客户 Tab | 企业详情页（企业主页「查看详情」、伙伴 / 客户列表点行的落点） |
| 公共组件 | 标签选择页、上传、企微选人、富文本展示 |
