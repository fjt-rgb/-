---
title: 客户 总览
subtitle: 管理 › 线上客户网络 › 客户：客户枢纽 · 客户列表 · 客户群 · 分组 · 群发 · 模板 · 被其它节点调用的附属页 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/pages/tool/index.tsx, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/inspection-template-list/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/subpages/customer/customer-limit/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, src/pages/subpackage/groupchat/groupchat-detail/index.tsx, src/pages/subpackage/groupchat/groupchat-template-list/index.tsx, src/pages/subpackage/groupchat/groupchat-template-edit/index.tsx, src/pages/subpackage/employee/employee-list/index.tsx, docs/design/_legacy/30-customer/cus-overview.md]
---

> **一分钟读懂**
> **① 给谁用** —— 管理员、区域经理、店长；从「管理 › 线上客户网络 › 客户」进入。
> **② 解决什么** —— 一处看清企业客户与客户群的规模和增长，按类型找客户、批量打标签，管理客户群的分组、群发与建群模板。
> **③ 页面** —— 客户枢纽 · 客户列表 · 群聊列表（兼选择）· 客户群详情 · 客户群分组 · 群发列表 · 设置群发 · 客户群模板 · 编辑模板 · 门店群配置 · 企业员工列表 · 好友上限列表，共 12 个原生页。
> **④ 去哪看细节** —— 逐屏界面见 [客户 原型](cnet-prototype.md)，接口与数据见 [客户 架构](cnet-architecture.md)；客户画像、跟进、商户详情见 [客户 Tab](../../../30-tab-customer/customer-overview.md)。

## 一 · 页面树

```text
管理 › 线上客户网络 › 客户
└── 客户枢纽                          subpages/customer/index（客户 · 客户群 · 管理 三页签）
    ├── 客户页
    │   ├── 企业全部客户 / 客户类型 →  客户列表   subpages/customer/customer-list/index?type=&shopId=
    │   │                                └── 客户卡片 → 客户画像（客户 Tab 节点）
    │   ├── 客户标签 →                  标签中心
    │   └── 最新动态 查看全部 →         公共动态列表
    ├── 客户群页
    │   ├── 企业全部客户群 →           群聊列表   subpages/customer/clientele/index?mode=list|pick
    │   │                                └── 客户群详情 subpages/customer/groupchat-detail/index?id=（概况 · 成员）
    │   ├── 客户群标签 →                标签中心
    │   ├── 客户群群发 →                群发列表   subpages/customer/inspection-template-list/index
    │   │                                └── 设置群发 subpages/customer/customer-edit/index
    │   └── 客户群模板 →                模板列表   pages/subpackage/groupchat/groupchat-template-list/index
    │                                    └── 编辑模板 pages/subpackage/groupchat/groupchat-template-edit/index?id=
    └── 管理页
        ├── 客户类型管理 →              公共类型列表（template-list?type=CUSTOMET_TYPE_PATTERN）
        ├── 客户标签管理 / 客户群标签管理 → 标签中心
        ├── 客户群分组管理 →            客户群分组 subpages/customer/clientele-group-list/index?level=1|2&pid=
        └── 客户群模板管理 →            模板列表
附属页（主要被其它节点调用，归本节点）
├── 门店群配置                         pages/subpackage/groupchat/groupchat-list/index?id=   ← 门店详情 / 编辑、网格
├── 企业员工列表（员工选择器）         pages/subpackage/employee/employee-list/index?type=radio|checked  ← 铺位、门店号、角色等
└── 好友上限列表                       subpages/customer/customer-limit/index                 ← 门店号首页
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员（ADMIN） | 管理菜单可见「客户」；客户列表看全企业；模板列表看全部 |
| 区域经理 / 店长 | 管理菜单可见「客户」；客户列表只看自己添加的客户；建服务群时只能选自己所属的模板 |
| 店员及其他 | 管理菜单不显示「客户」；直达枢纽、群聊列表、客户群分组、群发、好友上限显示「暂无权限，请联系管理员」（A47）；客户 Tab 可达的客户画像、群详情等不受影响 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 客户总览 | 企业客户总数、今日 / 昨日 / 7 日 / 30 日新增（含飞冰口径）、流失总数、客户类型入口、客户动态 |
| 客户列表 | 按客户类型或添加渠道网格筛选、渠道与标签下拉、搜索排序、批量追加标签、卡片聊天与写跟进 |
| 客户群总览 | 群总数、本月新增、社群新增 / 总数 / 留存 / 流失趋势、常用工具、群动态 |
| 群聊与群详情 | 按分组筛群、关联门店、群概况（群主、建群时间、今日入 / 退群、标签、公告、动态）与成员 |
| 客户群分组 | 建 / 改 / 删分组，向分组添加或移除客户群 |
| 群发与模板 | 群发列表与设置表单（发布本期开发中）；建服务群用的客服模板 |
| 附属页 | 门店群配置、员工选择器、好友上限列表 |

## 四 · 与其它节点的分工

{cols: 30% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 「线上客户网络 › 客户」入口与职位过滤 |
| [客户 Tab](../../../30-tab-customer/customer-overview.md) | 客户画像、客户信息、跟进团队、写跟进、记录列表、商户详情；与本节点共用 `customer-list` 组件 |
| [标签中心](../../1-security/03-tag/tag-overview.md) | 客户标签、客户群标签管理 |
| [公共选择页与组件](../../../60-common/comp-overview.md) | 标签选择页、门店选择页、类型列表、动态列表、区间日历、图表 |
| [门店](../../3-offline/08-shop/shop-overview.md) · [铺位](../../3-offline/07-poi/poi-overview.md) · [门店号](../../3-offline/09-ip/ip-overview.md) | 调用门店群配置、员工选择器、`customer-list?shopId=`、好友上限列表、客户群详情 |
| [卡券](../15-coupon/coupon-overview.md) · [交易](../../3-offline/12-trade/trade-overview.md) | 旧「客户」模块里的兑换券中心、订单中心归这两个节点 |
