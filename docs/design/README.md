---
title: 飞冰互联小程序 · 原生重构设计
subtitle: 把 Taro 版企微小程序（新版本）梳理成设计 · 按页面树分章 · 原型一律高保真界面图
audience: internal
state: 草案
updated: 2026-12-09
sources: [/Users/neo/git/web-wework-connect-mobile_20260826/src, /Users/neo/git/taro-base_20260826, docs/design/99-appendix/doc-spec.md]
---

> **一分钟读懂**
> **① 是什么** —— 飞冰互联企业微信小程序（AppID `wx457323d79650a0cb`）的原生重构设计，按页面树分章，每个节点三篇：总览 · 原型 · 架构。
> **② 给谁** —— 重构开发者（照原型与架构写原生页面）、业主（在各篇末节与 [待确认汇总](99-appendix/decisions.md) 里拍板产品口径）。
> **③ 范围** —— 只做新版本（`manager-version=newVersion`）：首页 · 互联 · 客户 · 数据 · 管理五个 Tab，及管理菜单下的十六个入口。
> **④ 原则** —— 旧代码就是需求；原缺陷直接修；重复页面合并；页面回传统一 eventChannel；前端不放密钥。见 [文档总则](99-appendix/doc-spec.md)。
> **⑤ 怎么看** —— 本地预览 `node docs/design/_site/serve.mjs` → http://localhost:7816 。

## 一 · 页面树

```text
应用壳 00-app
├── 首页 Tab 10-tab-home
├── 互联 Tab 20-tab-connect（管理员）
├── 客户 Tab 30-tab-customer
├── 数据 Tab 40-tab-data
└── 管理 Tab 50-tab-manage
    ├── 管理和安全   企业管理 · 安全中心 · 标签中心 · 商务中心
    ├── 组织和协同   上下游 · 任务
    ├── 线下零售网络 铺位 · 门店 · 门店号 · 设备 · 商品 · 交易
    └── 线上客户网络 客户 · 素材 · 卡券 · 接龙
公共选择页与组件 60-common
附录 99-appendix
```

## 二 · 怎么读

1. 先读 [文档总则](99-appendix/doc-spec.md)，再读应用壳架构（身份、请求、权限是所有节点的前提）。
2. 开发某个节点：总览（页面树）→ 原型（高保真界面图、交互、状态）→ 架构（接口、数据、原页面去向）。
3. 原型 mock 在 `_mockups/`，界面图由 `assets/figures/_port-dom.mjs` 移植；写法见 `_mockups/README.md`。
