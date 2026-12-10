---
title: 公共组件与基础库 · 总览
subtitle: taro-base 组件/工具/原生组件 + src/components + compon 跨模块选择页 · 重构时先建这一层，业务模块才能落地
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/compon/**, src/components/**, src/config/*, src/constants/*, src/utils/index.ts, src/libs/amap-wx.130.js, src/native/component/*, src/styles/*.scss, src/app.scss, taro-base/components/**, taro-base/compon/**, taro-base/hooks/*.ts, taro-base/utils/*.ts, taro-base/config/methods.ts, taro-base/config/high-order-function.ts, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/upload.ts, taro-base/nativeComponents/**, taro-base/plugins/index.js, taro-base/style/form.scss, package.json, config/index.js]
---

> **一分钟读懂**
> **① 是什么** —— 被所有业务模块共用的一层：50 个 taro-base 组件、38 个 src 组件、13 个注册为页面的 `compon` 选择/管理页、一组工具函数与原生组件（ec-canvas、contactPlugin 等）。
> **② 给谁** —— 给实现者：业务页面 90% 的界面零件（空态、搜索筛选条、底部按钮栏、卡片、图表、上传、标签/员工/门店选择）都来自这里。
> **③ 能做什么** —— 列表筛选与排序、底部提交栏、图片上传、ECharts 图表、企业通讯录/标签/门店多选并回传上一页、类型（模板）管理与预览、动态时间线。
> **④ 边界** —— 只写组件与选择页；`taro-base/services` 只做目录级概览，接口详情归各业务模块；`taro-base/pages`（被业务模块直接引用的整页）归对应业务模块。
> **⑤ 重构口径** —— 原代码页面间回传三种机制混用（eventChannel、模块级全局对象 `main_form` 的 setBackInfo/getBackInfo、onShow 时读全局）→ 重构后**一律 eventChannel**（`picked` 事件），不再有全局回传对象；同功能的多套选择页合并：12 个选择页 → 6 个原生页（门店选择并入 60 统一 picker）。
>
> 架构见 [comp-architecture](comp-architecture.md)，界面见 [comp-prototype](comp-prototype.md)，进度见 [comp-implementation](comp-implementation.md)。

## 一 · 定位与用户

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| **定位** | 横向基础层：不承载独立业务入口，被 10~90 各业务模块引用 |
| **直接用户** | 重构开发者（组件库）；终端用户只在"选择员工/标签/门店/类型""所有动态""类型管理"等选择页里直接接触它 |
| **组件规模** | taro-base/components 50 个目录；src/components 38 个目录（多数为旧版或低频）；src/native/component 31 个原生组件（仅 4 个被新版可达原生页使用） |
| **选择页规模** | `compon` 分包注册 13 页，清单内 12 页（`shop-new-select` 不可达，见台账排除项） |
| **第三方** | taro-ui 3.0.0-alpha.10（重度使用，约 47 种 At* 组件）；taro3-table（1 处）；taro3-code（声明但未引用） |
| **主色** | `#13c2c2`（青色），浅色 `#4ed1d1` 用于新版底部按钮栏 |

## 二 · 全景图

```mermaid
flowchart LR
  subgraph 业务页面[各业务模块页面]
    P1[门店/任务/客户/内容…列表与详情]
    P2[创建/编辑表单页]
  end
  subgraph compon[compon 跨模块选择页]
    SS[staff-select / staff-selectTwo]
    TS[tag-select]
    SH[shop-select]
    TSL[tag/tag-select-list]
    STL[list/select-type-list]
    TL[list/template-list] --> CL[list/catalog-list]
    TL --> TP[add/template-preview] --> TT[add/template-tool]
    TL --> TT
    TRL[list/trends-list]
  end
  subgraph base[taro-base 组件 + utils + nativeComponents]
    C1[Empty / Filter / BottomBtnGroup / Card / DocHeader]
    C2[EchartsOptions / CustomEcharts → ec-canvas]
    C3[ImageUpload / Table / InfoPage / Trends]
    C4[ContactPlugin → ww-open-data 插件]
  end
  P2 -- eventChannel StaffSelectConfig/formData --> SS
  SS -- setBackInfo TagSelectList --> TS
  SS -- setBackInfo CopySelectShopList --> SH
  P1 & P2 -- eventChannel openTagSelectList/finishTagSelectList --> TSL
  P1 -- setBackInfo BasicTypeForm --> STL
  P1 -- 类型管理入口 --> TL
  P1 -- 查看全部动态 --> TRL
  业务页面 --> base
  compon --> base
```

1. **左→中**：业务页通过 `wx.navigateTo` 打开选择页，原代码入参走 query 或 eventChannel、结果走 eventChannel 或全局 `main_form`（见架构第四节）；重构后入参与结果都走 eventChannel。
2. **中**：员工选择页内部再嵌套打开标签选择页与门店选择页——原为二级回传靠 `main_form` + `onShow`，重构后员工选择页用 `events` 接收子页 `picked`，不依赖 onShow 时序。
3. **右**：所有页面共享同一套基础组件；其中 `ContactPlugin` 依赖企业微信通讯录插件 `contactPlugin`（`wx5917c8c26f85c588` v2.2.5）显示员工姓名，原生重构可直接复用。

## 三 · 核心能力

{cols: 22% 40% auto}

| 能力 | 用户得到什么 | 页面/组件 |
|---|---|---|
| 搜索 + 排序筛选条 | 列表顶部输入关键字回车搜索，漏斗图标弹出排序（升降序切换） | `Filter`（73 处引用） |
| 空态 / 加载 / 失败 | 统一"暂无数据"插画与文案 | `Empty`（212 处）、`widget/Nodata/Loading/LoadFailed` |
| 底部提交栏 | 固定底部"取消 + 保存"，带防重复提交 loading | `@/components/BottomBtnGroup`（新版主力，49 处）、`SubmitButton`（旧，33 处） |
| 模块首页外壳 | 自绘导航栏 + 彩色头部 + "创建一个X"入口 + 底部 Tab | `InfoPage`（60 处） |
| 图表 | 折线/饼图，tag 或下拉切换维度 | `CustomEcharts` + `EchartsOptions` + 原生 `ec-canvas` |
| 卡片列表 + 批量操作 | 卡片列表，底部 TabBar 切换"批量操作"进入勾选模式 | `Table`（29 处） |
| 图片上传 | 九宫格/列表/封面三种形态，选图即上传到 `/sc/v1/sellers/{sellerId}/files` | `ImageUpload`（55 处）、`@/components/Upload` |
| 员工姓名显示 | 企业微信内按 openid 显示真实姓名（不经后端） | `ContactPlugin` → 原生 `contactPlugin` |
| 选择执行员工/门店 | 通讯录、战区标签、分组标签、全部人员四种口径；或门店执行 | `compon/staff-select`、`staff-selectTwo` |
| 选择标签 | 分组/树形标签多选并回传 | `compon/tag-select`（树形逐级）、`compon/tag/tag-select-list`（按分类平铺，88 个调用文件） |
| 选择门店 | 按城市/战区层级筛选、搜索、全选、多选回传 | `compon/shop-select` |
| 类型（模板）管理 | 类型列表、分类管理、新增/编辑类型（控件配置）、预览、删除 | `template-list`、`catalog-list`、`template-tool`、`template-preview` |
| 选择类型后去创建 | 按分类展示类型网格，点选后带 `type=` 跳去创建页 | `compon/list/select-type-list`（23 个调用文件） |
| 动态时间线 | 按年/月/日分组的操作日志 | `compon/list/trends-list` + `Trends` |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 过程 |
|---|---|
| **新建任务时选执行人** | 任务编辑页 → `navigateTo('/compon/staff-select/index')` 并 emit `StaffSelectConfig{value:formData}` → 用户点"通讯录"调起 `wx.qy.selectEnterpriseContact` 或点"战区标签"进入 `tag-select` → 返回后 onShow 读取全局标签 → 页面实时调 `POST /mc/v2/tasks_user_stat` 统计人数 → 点"保存" emit `formData` 并返回 |
| **客户列表按标签筛选** | 客户列表 → `tag-select-list?title=选择客户标签` 并 emit `openTagSelectList{searchParams:{categoryCode:'CUSTOMER_TAG'},selectedTagList}` → 点选标签 → 点"完成" emit `finishTagSelectList(list)` 并返回 |
| **门店模块管理门店类型** | 门店首页"门店类型管理" → `template-list?type=SHOP_TYPE_MANAGE` → 点类型进预览 → "编辑"进 `template-tool?id=` → 保存后 `setBackInfo('reload',true)` 返回，列表 onShow 刷新 |
| **新建门店先选类型** | 门店列表"新增" → `setBackInfo('BasicTypeForm',{gotoUrl,data})` → `select-type-list?type=SHOP_TYPE_MANAGE` → 点类型 `setBackInfo('typeDetail',ele)` 并跳 `gotoUrl&type=<id>` |
| **详情页看全部动态** | 门店详情"查看全部" → `trends-list?targetType=task_v2&id=<shopId>` → 分页拉 `footprints(type=LOG)` |

> 以上为原流程。重构后 `setBackInfo('BasicTypeForm' / 'typeDetail' / 'reload' / 'TagSelectList' / 'CopySelectShopList')` 全部改为 eventChannel：打开方 `success` 里 emit 初值，被打开页 emit `picked` / `saved` 回传，列表页收到 `saved` 即刷新。

## 五 · 与其它模块的分工

{cols: 20% 40% auto}

| 模块 | 本模块提供 | 对方负责 |
|---|---|---|
| 00 应用壳 | 只读使用 00 的请求层与登录态工具（`getSellerId`/`getStaffInfo`）；原 `getVersionStorage` 不迁移 | 启动、Tab 壳、请求层、全局存储键清单（新工程无新老版本开关） |
| 20 互联 / 30 客户 / 60 门店 / 70 IP设备 / 80 商务 / 90 内容 | 所有共用组件与 13 个选择页 | 调用参数、回传后的业务处理、各自接口详情 |
| 50 任务 | `staff-picker`（原 staff-select / staff-selectTwo）、`tag-picker` 选择页 | 任务表单字段（`execStaffs`、`targetType`、`task_mode` 等）的最终提交 |
| 60 门店 | 无（门店选择由 60 `subpages/shop/picker` 承担，01 的 shop-select 并入） | 统一 picker 的城市/战区下钻与区域经理限定 |
| taro-base/pages | 不在本模块 | 被业务模块直接 import 的整页（如 `task-manage-detail`）由对应业务模块写 |

## 六 · 待确认与规划

本模块无产品口径待确认。原列在此的两项已按重构原则定案：

{cols: 30% auto}

| 原问题 | 重构后 |
|---|---|
| `getVersionStorage()` 无存储时默认写 `oldVersion` | 新工程无版本开关，直接是新版；该函数不迁移（00 架构 4.5） |
| `src/config/ai.config.js` 硬编码 Coze Bearer token 与 bot_id | 不进前端；AI 调用改走后端代理接口，前端只调自家域名（台账第三节） |

- [[规划: 原生先建"基础 12 件"（empty、search-filter、bottom-btn-group、fb-card、doc-header、info-page、image-upload、chart-options、ec-chart、card-table、contactPlugin、action-sheet），再做 6 个选择页]]
