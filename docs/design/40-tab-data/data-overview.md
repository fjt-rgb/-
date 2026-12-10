---
title: 数据 Tab 总览
subtitle: 按职位分层的运营看板：飞冰平台 · 企业 · 战区 · 个人 · 门店 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/data/index.tsx, taro-base/pages/data/index.tsx, taro-base/pages/data/components/page-platform/**, taro-base/components/ConnectStatis/**, taro-base/pages/data/components/page-corp/**, taro-base/pages/data/components/page-area/**, taro-base/pages/data/components/page-owner/index.tsx, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/components/DataRanking/index.tsx]
---

> **一分钟读懂**
> **① 给谁用** —— 企业微信里的全体员工；看到哪几块看板、默认落在哪一块，由职位决定。
> **② 解决什么** —— 管理员看全企业的客户增长、门店与排行；区域经理看自己负责的战区；店长 / 店员看自己的客户、聊天和绑定门店。
> **③ 页面** —— 数据 Tab 是 Tab 壳里的一个组件，不新增原生页；门店、群的明细跳到管理 › 门店、管理 › 客户。
> **④ 与原版的差别** —— 门店与区域跳转原来指向未注册页面，重构后门店进门店详情「数据」Tab、区域在本组件内下钻；四处字段取错直接改正；恒为 0 的占位看板先隐藏。
> **⑤ 去哪看细节** —— 逐屏界面见 [数据 Tab 原型](data-prototype.md)，接口与数据见 [数据 Tab 架构](data-architecture.md)。

## 一 · 页面树

```text
数据 Tab（Tab 壳内组件 components/tab-data）
├── 看板头：看板名 ⇄（切换看板弹层）· 二级选择 ⇄（战区 / 门店）
├── 飞冰平台数据        仅平台企业的管理员 · 总览
├── 互联数据            接口未定前整块隐藏（待确认 B1）
├── 企业数据            管理员默认 · 基础 / 门店 / 排行 / 运营 / 任务
│   └── 门店 / 任务的区域卡：组件内下钻 全国 › 省 › 市（面包屑回退）
├── 战区数据            区域经理默认 · 客户数据 / 门店数据 / 门店排行 / 任务数据
├── 个人数据            店长 / 店员默认 · 添加与流失 / 与客户聊天
├── 门店数据            客户数据 / 渠道数据 / 群数据
└── 跳出
    ├── 门店卡、排行行、任务卡 →  管理 › 门店 · 门店详情「数据」Tab
    │                              subpages/shop/shop-detail/index?id=&tab=data
    └── 门店数据 › 群 →            管理 › 客户 · 群详情
```

## 二 · 职位差异

{cols: 22% 40% auto}

| 职位 | 可见看板 | 默认落点 |
|---|---|---|
| 管理员（平台企业） | 飞冰平台数据 + 企业 / 战区 / 个人 / 门店 | 企业数据 |
| 管理员 | 企业 / 战区 / 个人 / 门店（互联数据接口未定前隐藏） | 企业数据 |
| 区域经理 | 战区 / 个人 | 战区数据 |
| 店长 / 店员 / 其他 | 个人 / 门店 | 个人数据 |

平台企业由 `config/whitelist.js` 的平台企业名单判定（原来在页面里写死企业 ID），规则不变。只有一个可见看板时，看板名旁不显示切换图标。

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 企业概况 | 企微客户总量、流失、客户群；今日 / 昨日 / 7 日 / 30 日新增与飞冰渠道新增；按小时的实时扫码 |
| 门店看板 | 按城市或战区逐级下钻，搜索、排序、按门店类型筛选门店；一键复制昨日门店战报 |
| 排行 | 门店 / 战区 / 员工排行，客户总数或昨日拉新，红榜 / 黑榜，置顶我的排名 |
| 运营分析 | 昨日数据与日 / 周 / 月环比、行为对比、到店次数分布、留存趋势与留存表、性别画像 |
| 任务完成 | 按区域看各门店新增与任务完成情况 |
| 战区看板 | 区域经理负责的战区：客户、门店、门店排行、未执行任务的门店 |
| 个人看板 | 自己的客户总数、新增、流失与聊天、回复率、首次回复时长 |
| 门店看板 | 绑定门店的客户、渠道（桌台 / 物料）与群数据 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../00-app/app-overview.md) | Tab 壳、职位与企业信息、下拉刷新转发 |
| [首页 Tab](../10-tab-home/home-overview.md) | 首页的「员工数据」卡与个人数据同源（客户统计接口） |
| [管理 › 门店](../50-tab-manage/3-offline/08-shop/shop-overview.md) | 门店详情「数据」Tab 是门店卡的落点（原 `shop-info` 已并入门店详情） |
| [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-overview.md) | 群详情 |
| [管理 › 标签中心](../50-tab-manage/1-security/03-tag/tag-overview.md) | 战区就是员工被分配的区域标签 |
| [公共选择页与组件](../60-common/comp-overview.md) | 图表组件（裁剪版 echarts）、省市选择、搜索排序条、空状态 |
