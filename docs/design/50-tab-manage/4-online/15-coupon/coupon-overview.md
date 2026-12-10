---
title: 卡券 总览
subtitle: 管理 › 线上客户网络 › 卡券：券模板的创建、列表、详情、分组与标签 · 我的兑换券 · 页面树 · 职位差异
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/pages/subpackage/coupons/index.tsx, src/pages/subpackage/coupons/coupons-list/index.tsx, src/pages/subpackage/coupons/coupons-detail/index.tsx, src/pages/subpackage/coupons/coupons-edit/index.tsx, src/native/page/workspace/couponActivity/couponList/couponList.js, src/native/page/workspace/couponActivity/createCoupon/createCoupon.js, src/pages/subpackage/coupon/coupon-list/index.tsx, docs/design/_legacy/80-commerce/com-overview.md, docs/design/_legacy/30-customer/cus-prototype.md]
---

> **一分钟读懂**
> **① 给谁用** —— 管理员、区域经理管理企业券模板；所有员工从首页「我的」看自己的兑换券。
> **② 解决什么** —— 建现金券 / 折扣券（满额或无门槛、一次最多 5 档、固定日期或领取后 N 天、适用门店与业务），看发放与领用，打标签、归组；其它页面（门店商品、门店详情）用它选券。
> **③ 页面** —— 卡券首页 · 券模板列表 · 券模板表单 · 卡券详情 · 我的兑换券，共 5 个原生页；原 2 个原生页与 Taro 页合并迁入卡券分包；卡券分组用商品节点的通用页。
> **④ 去哪看细节** —— 逐屏界面见 [卡券 原型](coupon-prototype.md)，接口与数据见 [卡券 架构](coupon-architecture.md)。

## 一 · 页面树

```text
管理 › 线上客户网络 › 卡券        pages/subpackage/coupons/index（卡券 / 管理 两个内部 Tab；卡券包 Tab 隐藏，A6）
├── 券模板列表                    pages/subpackage/coupons/coupon-list/index?mode=view|choose&type&shopId
│   └── 卡券详情                  pages/subpackage/coupons/coupons-detail/index?id
│       └── 「…」修改库存 → 券模板表单 ?id
├── 券模板表单                    pages/subpackage/coupons/coupon-edit/index?id&shopId
│   └── 可用门店 → 门店多选（门店节点公共选择页）
├── 卡券分组 →                   通用分组页 kind=coupon（商品节点）
├── 卡券标签 →                   公共标签管理页（COUPON_TAG）
└── 跨节点进入
    ├── 首页 › 我的 › 我的兑换券  pages/subpackage/coupon/coupon-list/index
    ├── 门店 / 铺位详情 → 券模板列表（shopId）
    └── 门店商品表单 › 选卡券 → 券模板列表 mode=choose
```

## 二 · 职位差异

{cols: 22% auto}

| 职位 | 看到什么 |
|---|---|
| 管理员 / 区域经理 | 全部券模板页面与操作 |
| 店长 / 店员 | 管理 Tab 不显示「卡券」；深链进入显示「暂无权限」；「我的兑换券」只看自己的券 |

## 三 · 核心能力

{cols: 22% auto}

| 能力 | 用户得到什么 |
|---|---|
| 券模板创建 | 现金券（元 → 分）/ 折扣券（0–100），满额或无门槛，最多 5 档面额，固定时间或领取后生效，适用门店、适用业务（买单 / 点餐 / 外卖）、是否同享 |
| 券模板查看 | 按名称、类型、标签、门店筛；看总量、已领用、剩余 |
| 修改库存 | 已发布的券只能改发放总量 |
| 选券 | 其它页面以 `mode=choose` 打开列表选券，eventChannel 回传 |
| 分组 / 标签 | 归入卡券分组；打 `COUPON_TAG` |
| 我的兑换券 | 未使用 / 已使用，复制券码 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [首页 Tab](../../../10-tab-home/home-overview.md) | 「我的 › 我的兑换券」入口在首页节点 |
| [商品](../../3-offline/11-product/product-overview.md) | 通用分组 / 挑选页在商品节点；门店商品表单用本节点选券 |
| [接龙](../16-relay/relay-overview.md) | 领券 / 购券类接龙在 C 端引用券模板，本节点不管理接龙 |
| 门店 / 铺位 | 门店详情带 `shopId` 进入；可用门店的多选页归门店节点 |
| 客户 | 客户画像里的「客户领到的券」在客户节点 |
