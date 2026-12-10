---
title: 公共选择页与组件 总览
subtitle: 被各节点 navigateTo 的 6 个选择 / 管理页 · 约 30 个基础组件 · 设计令牌 · 统一 eventChannel 回传
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/compon/**, src/components/**, taro-base/compon/**, taro-base/components/**, taro-base/nativeComponents/**, taro-base/config/methods.ts, src/styles/*.scss, src/app.scss, docs/design/_legacy/01-components/comp-overview.md, docs/design/_legacy/01-components/comp-implementation.md]
---

> **一分钟读懂**
> **① 给谁用** —— 终端用户在「选择员工 / 标签 / 类型」「类型管理」「所有动态」这些页里直接接触它；实现者用它的组件拼出各节点九成界面。
> **② 解决什么** —— 同一功能原来有多套选择页、三种回传机制混用；重构后 12 个选择页合为 6 个原生页，初值与结果一律走 eventChannel（`init` 入，`picked` / `saved` 出）。
> **③ 页面** —— `compon` 分包 6 页：staff-picker · tag-picker · type-list · type-form · catalog-list · trends-list。门店选择归 管理 › 门店节点。
> **④ 去哪看细节** —— 逐屏界面与组件板见 [原型](comp-prototype.md)，参数、接口、设计令牌、组件台账见 [架构](comp-architecture.md)。

## 一 · 页面树

```text
公共选择页（compon 分包；无菜单入口，全部由业务页 navigateTo 打开）
├── 选择员工        compon/staff-picker/index?variant=exec|dispatch
│   ├── → 选择标签（战区 / 分组）              compon/tag-picker
│   └── → 选择门店（门店执行 / 派发门店）       subpages/shop/picker（门店节点）
├── 选择标签        compon/tag-picker/index?mode=tree|flat&categoryCode=
├── 类型列表        compon/type-list/index?mode=manage|pick&type=
│   ├── → 分类列表  compon/catalog-list/index?type=
│   └── → 类型详情 / 编辑  compon/type-form/index?mode=view|edit&id=
│       └── → 巡检模板选择（设备节点）
└── 所有动态        compon/trends-list/index?targetType=&id=
    └── → 计划 / 任务详情（任务节点）

基础组件（components/，各页面 usingComponents 引用）
list-item · fb-card · empty · search-filter · bottom-btn-group · action-sheet · bottom-popup
image-upload · chart-options · ec-chart · info-page · card-table · tag · tabs · paged-list …
```

## 二 · 职位差异

{cols: 24% auto}

| 场景 | 差异 |
|---|---|
| 选择员工 · 通讯录 | 只在企业微信内可用；企业微信外置灰并提示 |
| 门店选择（经 staff-picker 打开） | 区域经理只看本人战区门店、无城市 / 战区筛选（规则在门店节点 picker） |
| 分类列表 | 预置分类（`disabled`）只读，改名 / 删除提示「无权限操作」 |
| 其余页面 | 无职位差异；能否进入由调用方入口控制 |

## 三 · 核心能力

{cols: 24% auto}

| 能力 | 用户得到什么 |
|---|---|
| 选择执行员工 / 门店 | 通讯录、战区标签、分组标签、全部人员四种口径或门店执行；实时预估执行人数 |
| 选择标签 | 战区树逐级下钻（页内面包屑）或按分类平铺多选，底部已选横滚 + 确定 · N |
| 类型管理 | 按分类管理各模块的「类型」（门店、任务、设备、商品…），新增 / 编辑控件、预览、删除 |
| 选择类型去创建 | 先选类型再进创建页，类型详情直接交给创建页 |
| 分类管理 | 新增 / 改名 / 左滑删除 |
| 动态时间线 | 某对象的操作日志，按年月日分组 |
| 基础组件与令牌 | 全站统一的列表、卡片、按钮、弹层、上传、图表与空 / 加载 / 失败状态 |

## 四 · 与其它节点的分工

{cols: 26% auto}

| 节点 | 分工 |
|---|---|
| [应用壳](../00-app/app-overview.md) | 请求层、登录态、`utils/nav.js` 的 `openPicker` 与壳；本节点只读使用 |
| 管理 › 任务 | staff-picker 的主要调用方，负责 `execStaffs` / `targetType` / `task_mode` 的最终提交 |
| 管理 › 门店 | 统一门店选择页 `subpages/shop/picker`（原 shop-select、search-city、原生选门店并入） |
| 管理 › 设备 | type-form 的巡检模板选择页（回传统一 `picked`） |
| 管理 › 标签中心 | 原 `pages/subpackage/tag/tag-select-list` 并入 tag-picker |
| 各业务节点 | 调用参数、回传后的业务处理、各自接口字段含义 |
