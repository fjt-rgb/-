---
title: 首页 · 数据 · 管理 实施台账
subtitle: 页面清单与重构去向（重构后 3 个原生页 + 3 个 Tab 组件）· 组件原生替代 · 风险与重构处理 · 排除项（老版 moduleList、注释入口、不可达页）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/index/index.tsx, src/pages/index/components/*, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, src/pages/data/index.tsx, src/pages/tool/index.tsx, src/config/let.ts, src/native/config/workspace.js, src/pages/subpackage/calendar/action-edit/index.tsx, src/pages/subpackage/calendar/action-record/index.tsx, src/pages/subpackage/calendar/action-detail/index.tsx, src/subpages/task/plan-detail/index.tsx, src/subpages/task/index.tsx, src/subpages/task/task-addAndEdit/index.tsx, src/subpages/task/task-Chi-addAndEdit/index.tsx, src/pages/subpages/task/task-sdAddAndEdit/index.tsx, src/subpages/task/task-form/index.tsx, src/subpages/task/task-form/basic-information/index.tsx, src/constants/typeList.ts, src/subpages/source/constants.ts, src/subpages/source/source-qw2-create/index.tsx, taro-base/pages/data/**, taro-base/components/**, taro-base/pages/shop/**, taro-base/pages/subpages/task/task-addAndEdit/enclosure-setting/index.tsx, taro-base/pages/subpacket/task/task-form/**, taro-base/pages/task/addItem/index.tsx, docs/design/99-appendix/page-lists/mod-10-home-data.txt, docs/design/50-task/task-implementation.md, docs/design/60-shop/shop-implementation.md]
---

> **一分钟读懂**
> **① 范围** —— 清单 7 页 + 3 个 Tab 组件逐一核实：新版可达的是首页/数据/管理三个 Tab 组件、我的、服务指引、新增动作、素材/任务的附件项编辑（addItem）。
> **② 结果** —— 重构后本模块 **3 个原生页**（我的、服务指引、新增动作）+ **3 个 Tab 组件**（挂 00 的 Tab 壳）；addItem 由 50 模块 `attachment-item` 承接；enclosure-setting、subpacket 下两页经核实调用处全部注释，新版不可达，不重构。
> **③ 复杂度** —— 数据 Tab 为 L（20+ 图表/表格、十余个统计 api）；首页、新增动作为 M；其余 S。
> **④ 最大风险** —— echarts 原生化与包体；统计接口返回字符串与中文键；大量占位指标待业主定接口（见五）。
> **⑤ 什么算完** —— 3 个原生页与 3 个 Tab 组件上线、原型每节"重构调整"全部落实、末节待确认清零。

## 一 · 页面清单与状态

{cols: 30% 10% 14% 7% 9% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| （组件）首页 Tab `src/pages/index/index.tsx` | 首页 | 是（TabBar） | M | 未开始 | Tab 组件 `home-tab` |
| （组件）数据 Tab `src/pages/data/index.tsx` → taro-base/pages/data | 数据 | 是（TabBar） | L | 未开始 | Tab 组件 `data-tab`；企业/战区的区域下钻改为组件内下钻 + 面包屑，不再跳 shop-ranking / shop-task-ranking |
| （组件）管理 Tab `src/pages/tool/index.tsx` newList | 管理 | 是（TabBar + newVersion） | S | 未开始 | Tab 组件 `manage-tab` |
| `/pages/index/me/index` | 我的 | 是（首页头像行） | S | 未开始 | 保留 |
| `/pages/index/guide/index` | 服务指引 | 是（互联卡指引条目、伙伴学院） | S | 未开始 | 保留 |
| `/pages/subpackage/calendar/action-edit/index` | 新增动作 | 是（上下游 › 计划详情 PLAN_T35） | M | 未开始 | 保留 |
| `/pages/subpackage/calendar/action-record/index` | 任务记录 | **否**（仅 action-edit 注释按钮） | S | 不重构 | 入口是否恢复待业主定（五·H2） |
| `/pages/subpackage/calendar/action-detail/index` | 任务详情 | **否**（仅 action-record 进入） | S | 不重构 | 同上 |
| `/subpages/mission/task-addAndEdit/enclosure-setting/index` | 附件配置 | **否**（三处调用全在注释块） | — | 不重构 | 见四 |
| `/subpacket/task/task-form/registration-form-setting/index` | 达人报名信息 | **否**（调用在注释块；在用的是 `subpages/task/task-form/registration-form-setting`） | — | 不重构 | 功能由 50 P09 `form-field-setting` 承接 |
| `/subpacket/task/task-form/shop-address/index` | 门店地址 | **否**（在用的是 `subpages/task/task-form/shop-address`） | — | 不重构 | 功能由 50 P10 承接 |
| `/star-maps/pages/task/addItem/index` | 添加任务（附件项） | 是（任务 task-addAndEdit、素材 source-qw2-create） | S | 不在本模块重构 | → 50 P12 `/subpages/task/attachment-item/index`；90 素材调用方同步改路由 |

**重构后原生页数：3**（`pages/index/me`、`pages/index/guide`、`pages/subpackage/calendar/action-edit`）；另 3 个 Tab 组件 `home-tab` · `data-tab` · `manage-tab` 由 00 的 Tab 壳挂载。若业主恢复日历记录入口（H2），再加 `action-record`、`action-detail` 2 页。

**数据 Tab 门店相关跳转合并后去向**

{cols: 36% auto}

| 原跳转（均未注册） | 重构后 |
|---|---|
| `/pages/subpackage/shop/shop-info/index?id=&fixSellerId=&shopName=`（企业·门店/排行/任务、战区·门店/排行/任务、DataRanking） | 60 模块 `/subpages/shop/shop-detail/index?id={shop_eid}&tab=data&fixSellerId=`（60 已把 shop-info 并入 shop-detail「数据」Tab） |
| `/pages/subpackage/shop/shop-ranking/index?id=&level=&type=` · `shop-task-ranking`（区域节点下钻） | 数据 Tab 内下钻：同一组件按 `level/type/id` 重拉，顶部面包屑返回上级；60 不建排行页 |
| `/pages/subpackage/shop/definedtag-info/index` | 只作为 prop 传入、从未跳转，删除 |

## 二 · 组件依赖与原生替代

{cols: 26% 34% auto}

| Taro / 自研组件 | 原生替代 | 备注 |
|---|---|---|
| page-tabBar 内嵌组件 | 三个 `Component`（home-tab / data-tab / manage-tab），用 `pageLifetimes.show` 自刷新 | 下拉/触底由 00 壳转发；若 00 改用原生 `tabBar.custom` 真 Tab 页，组件直接作页面主体 |
| Card | 01 `card`（title + extra slot） | — |
| Empty | 01 `empty` | — |
| EchartsOptions | 01 `seg-tags`（tags 单选）+ `picker mode=selector` | — |
| CustomEcharts + lineStyle | `ec-canvas`（echarts-for-weixin 定制包，只含折线/柱/饼）封装 `chart` 组件：`init(option)` + `setOption(patch)` | 包体见三；弹层打开时隐藏 canvas 或用 `type="2d"` |
| Filter | 01 搜索排序条 | 搜索/排序变更立即重查第一页 |
| CitySelector / CustomGrid / Loading | 01 | — |
| taro3-table | 自建横向 `scroll-view` 表格，首两列 sticky | 留存表 |
| AtTabs / AtTag / AtSegmentedControl | 01 tabs / tag / segmented | — |
| AtFloatLayout / AtActionSheet | 01 底部弹层 / `wx.showActionSheet` | — |
| AtListItem | 01 `list-item` | — |
| AtTextarea / AtInput / Switch / Picker | 原生 `textarea` `input` `switch` `picker` | — |
| contactPlugin | `<ww-open-data type="userName">` / 插件 `contactPlugin` | 01 统一 |
| dangerouslySetInnerHTML | `rich-text` | 服务指引 |
| 附件编辑页回传（`addItem`/`updata` 事件） | `wx.navigateTo({events})` + `getOpenerEventChannel()`，事件名统一 `saved` | 与 00 attachment-edit 约定 |

## 三 · 风险与难点

{cols: 22% 34% auto}

| 风险 / 原缺陷 | 原行为 | 重构处理 |
|---|---|---|
| echarts 数量与包体 | 数据 Tab 单屏 3–4 个 ec-canvas，切看板反复创建；Tab 组件在主包 | echarts 定制裁剪；`chart` 组件放分包，用分包异步化（`componentPlaceholder`）挂进 Tab；看板 `wx:if` 懒初始化 |
| 门店跳转断链 | 跳 `/pages/subpackage/shop/*`（未注册），报页面不存在 | 按一节"合并后去向"改指 60 `shop-detail?tab=data`；区域下钻改组件内 |
| 统计返回字符串 | `stat`/`fb` 的 `data` 为 JSON 字符串 | 01 统一封装 `stat(api, body)` / `fb(api, body)` 内部 `JSON.parse`，解析失败按空数据 |
| `rpt_task_stat_filter_type` 结构 | 中文键数组、`slice(1)` 丢首行 | 封装映射表（中文键 → 英文字段）；首行是否表头需后端确认，确认前不丢弃、按键名识别 |
| 字段映射错 | 企业·客户数据"扫码人数"取 `lost_nums`；流失群客户日/周环比用 news；战区"新增群客户数"取 lost；飞冰扫码人数环比取 pv | 逐项改正，见原型 2.4.1 / 2.4.3 / 2.4.4 "重构调整" |
| 写死 sellerId / appId | 拉新（`wpV3c…9mA`）、水站（`wpV3c…6eT7nBg`）、飞冰数据（`wwa0eca081a49d28e9`）、`CONNECTID`、版本切换白名单 | 集中到 `config/whitelist.js`，业务规则不变 |
| 无用请求 | `connect_private_data`（`userId:"quanchao"` 写死、返回未用）；个人数据 `shops.getList` 不渲染；数据 Tab 读 `dataFlag` 不用 | 删除 |
| 组件内分页 | 分页游标是模块级变量，组件多次挂载共享 | 放组件实例字段，`attached` 重置；切看板不重置已拉数据 |
| 首次安装 | `redirectTo connect-edit` 会销毁 Tab 壳 | 改 `navigateTo`，返回仍在首页；connect-edit 保存后 `navigateBack`（20 同步修改） |
| 版本切换 | 先 `reLaunch` 后写存储，依赖时序；2s 假等待 | 先 `setStorageSync` 再 `reLaunch`，去掉 2s 等待 |
| action-edit | `onShow` 每次重拉详情覆盖未保存修改；附件删除不生效；"…"无动作 | `onLoad` 回填；删除真正移除；去掉"…" |
| 双写一致性 | 先写 fb 计划再建 mc 任务，第二步失败无提示无回滚 | 两步分开提示；第二步失败保留表单与已得计划 id，可"重试创建任务"；`addOrUpdate` 返回是否含计划 id 需后端确认 |
| 交互失效 | 战区排行切指标不重排；门店数据搜索/排序要等触底；任务排行触底失效 | 切换即重排/重查；修分页 |
| 占位指标 | 多处图表恒 0、指标写死 `-`/0 | 按"原为占位"标注，业主定接口前隐藏（五·H1） |

## 四 · 排除项

{cols: 34% auto}

| 排除项 | 理由 |
|---|---|
| 管理 Tab `moduleList`（资产/战区管理、客户/客诉列表/客诉数据/批量加好友、工具/员工海报/门店物料、群运营/群聊列表/创群模板/裂变群模板、接口付费/到期列表、管理/角色列表/客户secret/好友上限） | 仅 `manager-version!=newVersion` 渲染，老版本 |
| moduleList 中已注释项（上下游管理、计划管理、待办任务、店铺管理、门店批量操作、门店商品、门店号、海报、桌台/桌贴列表、账户列表） | 死代码 |
| newList 注释项：集成中心（todo:true）、团队、消息、报表；安全中心旧 url | 注释掉的入口 |
| `newList` 的 `customRole:'upDown'` | 新版未调用 `getCustomList(newList)`，不生效（是否启用见五·H3） |
| `calendar/action-record`、`action-detail` | 唯一入口为 action-edit 中被注释的"记录"按钮；`calendar/action-list` 只出现在 `src/native/config/workspace.js`（非新版路径，归 00） |
| `subpages/mission/task-addAndEdit/enclosure-setting` | 调用处 `task-addAndEdit` L750、`task-Chi-addAndEdit` L539、`task-sdAddAndEdit` L552 均在 `{/* */}` 注释块内；任务附件已改用 Attachment 组件 + addItem |
| `subpacket/task/task-form/registration-form-setting`、`shop-address` | 调用处在注释块（task-addAndEdit L855 等），或只被未渲染的 taro-base `subpacket/task/task-form` 引用；新版 task-form 用 `subpages/task/task-form/*` 同名页（归 50） |
| `star-maps/pages/task/addItem` | 可达，但归 50 模块 P12 `attachment-item`，本模块不重复建页 |
| action-edit 被注释的"预览""记录/保存"按钮 | 死代码 |
| 首页 `!isQy()` → `/pages/subpackage/market/market-list/index` | 非企微分支，归 00 |
| TabBar 非企微 tab（商城、我的 `/pages/me/index`） | 非企微，归 00 |
| taro-base `page-corp-new`、`corp-tab`、`corp-tab-base_1`、`corp-tab-overview_1`、`card-add-friends_1`、`page-area/corp-tab-list_1` | 新版数据 Tab 未引用 |
| taro-base `pages/shop/shop-ranking`、`shop-task-ranking`、`definedtag-info` 页面包装 | 区域下钻改为数据 Tab 组件内实现，不建独立页 |
| app.config 中 star-maps 其他页与 `star-maps/subpages` 整包 | 注释掉，未注册 |
| TabBar `useShareAppMessage` 占位分享 | 归 00 |

## 五 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| H1 | [[待确认: 占位/写死指标接哪个接口，还是先隐藏——首页互联卡两图与"门店数/采购业绩"、品牌数据两图、员工数据"客户群数/群客户数"；飞冰数据实时图/使用统计/收入/合作与"企微好友删除人数"；互联数据看板全部（含二级活动选择）；企业数据"今日新增(飞冰)""老客户数""性别占比""来源分布""收入统计"；门店数据"社区数据"Tab。建议默认：未给接口前整图/整 Tab 隐藏，单个格子显示"—"]] |
| H2 | [[待确认: 日历 action-record / action-detail（群发执行记录与明细）是否恢复入口。建议默认：不恢复，保持新版现状；如恢复，入口放 action-edit 编辑态导航右上角「记录」]] |
| H3 | [[待确认: 新版管理菜单（newList）是否支持 `appletCustom` 定制企业裁剪。建议默认：保持新版现状不裁剪，菜单常量保留 `customRole` 字段，日后由 00 的 getCustomList 开启]] |
| — | [[规划: 非白名单企业若本地残留 `manager-version=newVersion` 也会看到 newList——由 00 决定启动时是否校正]] |
