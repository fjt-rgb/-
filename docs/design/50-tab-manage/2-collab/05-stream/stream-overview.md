---
title: 上下游 总览
subtitle: 管理 › 组织和协同 › 上下游：上下游空间、商家、两级分组 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-10
sources: [src/pages/tool/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/*/index.tsx, taro-base/components/InfoPage/index.tsx, docs/design/_legacy/20-interconnect/ic-overview.md, docs/design/_legacy/20-interconnect/ic-implementation.md]
---

> **一分钟读懂**
> **① 给谁用** —— 企业管理员；入口在管理 Tab「组织和协同 › 上下游」。
> **② 解决什么** —— 把品牌的加盟商、供应链等商业关系建成「上下游」，往里挂商家，按类型、分组、标签管理，看新增商家趋势与最新动态。
> **③ 页面** —— 9 个原生页：中枢、上下游列表、上下游详情、上下游表单、两级分组、选择页、商家列表、商家详情、新增商家（原 11 页合并）。
> **④ 与原版的差别** —— 列表与总数不再混入联盟；「选择已有商家」真正落库；商家分组添加 / 移除修好；新增商家的标签不再丢；占位指标与二维码先隐藏。
> **⑤ 去哪看细节** —— 逐屏界面见 [上下游 原型](stream-prototype.md)，接口与数据见 [上下游 架构](stream-architecture.md)。

## 一 · 页面树

```text
管理 › 组织和协同 › 上下游
└── 上下游中枢（上下游 / 商家 / 管理三个分区）       subpages/stream/index
    ├── 创建一个上下游 → 公共类型选择页 →
    │   └── 新建 / 编辑上下游                       subpages/stream/space-form/index?kind=stream&type=
    │       └── 选择分组                            subpages/stream/picker/index?kind=streamGroup&mode=single
    ├── 企业全部上下游 / 类型入口 →
    │   └── 上下游列表                              subpages/stream/stream-list/index?type=&name=
    │       └── 上下游详情                          subpages/stream/stream-detail/index?id=
    │           ├── 编辑 → space-form?id=
    │           ├── 分组 → picker?kind=streamGroup
    │           ├── 下游 + › 新增商家               subpages/stream/pos-add/index?parentId=
    │           ├── 下游 + › 选择已有商家           subpages/stream/picker/index?kind=seller&mode=multi
    │           ├── 下游行 → 商家详情              subpages/stream/stream-seller-detail/index?id=
    │           └── 查看全部 → 商家列表            subpages/stream/stream-seller-list/index?parentId=
    ├── 企业全部商家 → 商家列表                     subpages/stream/stream-seller-list/index
    │   └── 点卡 →                                  客户 › 企业详情
    ├── 上下游分组 / 商家分组管理                   subpages/stream/group-list/index?kind=stream|merchant&level=1|2
    │   └── 二级 › 添加 →                          picker?kind=stream|seller&mode=multi
    └── 跳公共页：类型管理、标签管理、动态列表；共享内容频道 → 企业管理
```

`space-form` 同时承接互联 Tab 的「添加联盟」（`kind=union`），界面见 [互联 Tab 原型](../../../20-tab-connect/connect-prototype.md)。

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 | 管理 Tab 有「上下游」入口，全部功能 |
| 区域经理 / 店长 / 店员 | 管理 Tab 不显示「组织和协同」里的上下游（见 [管理 Tab](../../manage-overview.md)）；直达任一页显示「仅企业管理员可用」（A47） |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 中枢 | 上下游总数（不含联盟）、类型入口、新增商家 / 商家总数趋势、最新动态、六项管理入口 |
| 上下游 | 按分组 / 名称 / 类型 / 标签筛选；新建、编辑、解散；批量编辑标签与回收 |
| 上下游详情 | 企业数与员工数、标签、管理员、下游商家、动态；设置管理员、分组、标签 |
| 挂商家 | 新增商家或选择已有商家加入上下游；看某个上下游的全部商家 |
| 商家 | 企业全部商家（四项统计、五种排序）、批量编辑标签；商家详情（管理员、商机阶段、标签、关联对象） |
| 分组 | 上下游分组与商家分组两级管理：增、改、删分组，组内批量添加 / 移除 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [管理 Tab](../../manage-overview.md) | 入口宫格与职位过滤 |
| [互联 Tab](../../../20-tab-connect/connect-overview.md) | 联盟；与本节点共用 `spaces` 数据与 `space-form` 表单页 |
| 公共组件 | 类型选择页、类型模板管理页、标签选择 / 标签分组页、动态列表页、区间日历、信息页头 |
| 客户 Tab | 企业详情页（商家列表、商家分组二级的落点） |
| 管理 › 企业管理 | 「共享内容频道」落点（原团队邀请成员页，D5） |
