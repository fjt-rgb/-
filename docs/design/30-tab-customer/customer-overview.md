---
title: 客户 Tab 总览
subtitle: 底栏「客户」：企微好友与商户列表 · 客户画像 · 跟进 · 商户详情 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/customer/customer-list/index.tsx, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/customer-list/components/user-list/index.tsx, taro-base/pages/customer/customer-list/components/seller-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/customer-field/index.tsx, src/subpages/customer/follower-list/index.tsx, src/subpages/customer/customer-followup/index.tsx, src/subpages/customer/user-detail-event-list/index.tsx, src/subpages/customer/user-detail-activity-list/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, docs/design/_legacy/30-customer/cus-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业微信里的全体员工；管理员多看服务商 / 普通商户与全企业客户，其他职位只看自己添加的好友。
> **② 解决什么** —— 在底栏一键找到自己的客户，进画像看标签、群、订单与跟进，当场聊天、写跟进或拉服务群。
> **③ 页面** —— 客户 Tab（Tab 壳内组件）+ 客户画像 · 客户信息 · 跟进团队 · 写跟进 · 记录列表 · 商户详情，共 6 个原生页。
> **④ 去哪看细节** —— 逐屏界面见 [客户 Tab 原型](customer-prototype.md)，接口与数据见 [客户 Tab 架构](customer-architecture.md)；管理 › 客户（枢纽、客户群、模板等）见 [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-overview.md)。

## 一 · 页面树

```text
客户 Tab（Tab 壳内组件 components/tab-customer）
├── 服务商 / 普通商户段（仅管理员，且本企业不是普通商户）
│   └── 商户详情                      subpages/customer/seller-detail/index?id=&type=
│       ├── 门店页签 → 门店模块的门店排行组件
│       └── 数据页签 → 数据 Tab 的企业看板组件
├── 企微好友段（customer-list 组件，scope=tab）
│   └── 客户画像                      subpages/customer/user-detail/index?id=|eid=|uid=
│       ├── 客户信息                  subpages/customer/customer-field/index
│       ├── 跟进团队                  subpages/customer/follower-list/index
│       ├── 写跟进（记录 / 计划）      subpages/customer/customer-followup/index?type=0|1
│       ├── 记录列表                  subpages/customer/record-list/index?kind=event|activity|track|scan|order|form
│       ├── 全部群聊 →                管理 › 客户 › 群聊列表（clientele?actorId=）
│       ├── 全部卡券 →                管理 › 卡券（按 thirdUnionId）
│       ├── 客户标签 →                公共标签选择页
│       └── 服务群 / 聊天             企业微信 openEnterpriseChat
└── 其它节点进入客户画像：管理 › 客户列表、门店号详情、任务数据详情、日历人群、客诉、互联线索、聊天侧边栏
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 客户 Tab 看到什么 |
|---|---|
| 管理员（ADMIN） | 服务商 · 普通商户 · 企微好友三段（本企业为普通商户时只有企微好友）；好友看全企业；可进商户详情 |
| 区域经理 / 店长 / 店员 | 只有企微好友段，且只看自己添加的好友（`staffWxUserid = 自己`）；进不了商户详情 |
| 画像内的写操作 | 改标签、建 / 开服务群要求「当前选中的客服是自己」，否则提示「非好友不可操作」 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 好友列表 | 近 30 / 90 日或自定义区间、标签筛选、排序、僵尸粉（自己名下已流失好友）、卡片上直接聊天与写跟进 |
| 商户列表 | 服务商（伙伴数、客户数）与普通商户（昨日 / 7 日新增、门店数、客户总数）及排序 |
| 客户画像 | 头像备注、所属客服切换、跟进客服人数、近 30 天订单金额、标签、群、活动、卡券、跟进记录、客户动态四类记录、客户码 |
| 客户运营 | 写跟进记录 / 计划（图文）、编辑自定义字段、前往单聊、打开或新建服务群、删除客户 |
| 商户详情 | 商家数据、门店数据折线、门店排行、企业数据看板 |

## 四 · 与其它节点的分工

{cols: 30% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../00-app/app-overview.md) | Tab 壳、登录、职位与企业信息；Tab 内下拉 / 触底由宿主页转发给 `tab-customer` |
| [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-overview.md) | 客户枢纽、管理版客户列表（`scope=manage`，与本 Tab 共用 `customer-list` 组件）、群聊列表、客户群详情、分组、群发、模板、门店群配置、员工选择、好友上限 |
| [标签中心](../50-tab-manage/1-security/03-tag/tag-overview.md) · [公共选择页](../60-common/comp-overview.md) | 客户标签选择页、标签管理；画像改标签走公共标签选择页 |
| [管理 › 卡券](../50-tab-manage/4-online/15-coupon/coupon-overview.md) | 画像「查看全部卡券」的落点 |
| [门店](../50-tab-manage/3-offline/08-shop/shop-overview.md) · [数据 Tab](../40-tab-data/data-overview.md) | 商户详情的门店排行与数据页签组件 |
| [首页 Tab](../10-tab-home/home-overview.md) · [互联 Tab](../20-tab-connect/connect-overview.md) | 首页企业卡「查看信息」、互联页进入商户详情；互联线索进入客户画像 |
