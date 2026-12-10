---
title: 实现台账
subtitle: 原生新工程各节点的落地情况 · 分包 · 页数 · 校验结果
audience: internal
state: 草案
updated: 2026-12-09
sources: [miniprogram/app.json, tools/app-pages/*.json, tools/check.mjs, DEVELOPING.md]
---

> **一分钟读懂**
> **① 这页答什么** —— 页面树每个节点在 `miniprogram/` 里落在哪个分包、有几页、是否通过校验。
> **② 现状** —— 主包 3 页 + 28 个分包 179 页，共 182 页；主包约 367KB，总计约 2.2MB。只实现新版（A19）。
> **③ 校验** —— 静态检查与开发者工具逐页冒烟都已通过（见第二节）。冒烟只读：不点提交、保存、删除、支付。
> **④ 待办** —— 只剩需业主或后端确认的口径，见 [待确认汇总](decisions.md)。

## 一 · 节点与分包

{cols: 24% 34% 10% auto}

| 节点 | 分包根 | 页数 | 说明 |
|---|---|---|---|
| 应用壳 | 主包 `pages/` | 3 | 页签壳（首页 / 互联 / 客户 / 数据 / 管理）、我的、服务指引 |
| 应用壳 · 通用页 | `pages/subpackage/attachment` · `success` · `template` · `secondMenu` | 4 | 附件编辑、支付完成、模板选择、二级菜单 |
| 通用选择页 | `compon` | 6 | 员工 / 标签 / 类型 / 分类选择，全部动态，类型表单 |
| 互联 Tab | `subpages/connect` | 12 | 互联活动、报备、伙伴学堂、数据雷达等 |
| 客户 Tab · 管理 › 客户 | `subpages/customer` · `pages/subpackage/groupchat` · `employee` · `order` · `coupon` | 20 | 客户、客户群、跟进、群发、我的订单、兑换中心 |
| 管理 › 企业管理 | `subpages/management` | 8 | |
| 管理 › 安全中心 | `pages/subpackage/safety-center` | 6 | |
| 管理 › 标签中心 | `pages/subpackage/tag` | 5 | |
| 管理 › 商务中心 | `pages/subpackage/business-center` | 6 | |
| 管理 › 上下游 | `subpages/stream` | 9 | |
| 管理 › 任务 | `subpages/task` | 23 | |
| 管理 › 点位 | `subpages/poi` | 4 | |
| 管理 › 门店 | `subpages/shop` | 12 | 含门店选择页 `picker` |
| 管理 › 门店号 | `subpages/ip` | 13 | |
| 管理 › 设备 | `subpages/equipment` | 12 | |
| 管理 › 商品 | `subpages/product` · `pages/store-product` · `pages/subpackage/group` | 13 | |
| 管理 › 交易 | `pages/subpackage/transaction` | 3 | |
| 管理 › 素材 | `subpages/content` | 14 | |
| 管理 › 卡券 | `pages/subpackage/coupons` | 4 | |
| 管理 › 接龙 | `subpages/activitys` | 5 | |

## 二 · 校验

{cols: 26% auto}

| 项 | 结果 |
|---|---|
| 静态检查 `node tools/check.mjs` | 通过。覆盖 json 合法、页面 / 组件路径存在、标签配对；用开发者工具自带 wcc / wcsc 逐个编译 wxml / wxss；behaviors 引入未挂载；自定义组件的属性、事件、具名插槽与组件声明一致 |
| 逐页冒烟（企业微信模式、真实接口、只读） | 182 页全部打开，无脚本异常；截图逐页比对原型 |
| 冒烟中发现并已修复 | 4 个 `wx:else` 与 `wx:for` 同节点导致整包编译失败；计划列表未挂分页 behavior；安全中心、商务中心、标签中心、标签详情用错外壳组件接口导致空白；无 id 打开详情页弹后端原话（请求层改为路径参数缺失时不发请求，页面显示空状态） |

## 三 · 公共层改动（本轮）

- `openPage` 一律 `navigateTo`（回传依赖 eventChannel），栈满时提示；只有 `go()` 在栈深时改 `redirectTo`。
- `cell` / `form-item` 点击只走原生冒泡，`bind:tap` 只触发一次。
- `trends-timeline` 并入 `trends-feed`，全工程一个动态组件（`limit`、`auto-link`、`itemtap`）。
- 白名单与平台常量集中到 `config/whitelist.js`；`utils/upload.js` 增加 `uploadTo`；`nav-header` 增加 `bg` / `color` / 左侧插槽；`bottom-bar` 禁用时发 `disabledtap`；管理 Tab 增加加载骨架与「暂无可用功能」。
- 选择页回传统一为 `picked` 事件；门店选择页返回对象数组。
