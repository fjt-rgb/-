---
title: 公共选择页与组件 原型
subtitle: 选择员工 · 选择标签 · 类型列表 · 类型预览与添加 · 分类列表 · 所有动态 · 两张重构后组件板 · 8 组高保真原型
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/compon/staff-select/index.tsx, src/compon/staff-select-list/index.tsx, taro-base/compon/tag-select/index.tsx, src/compon/tag/tag-select-list/index.tsx, src/compon/list/template-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, src/compon/add/template-tool/index.tsx, src/compon/add/template-tool/let.ts, src/compon/add/template-preview/index.tsx, src/compon/list/catalog-list/index.tsx, taro-base/compon/list/trends-list/index.tsx, taro-base/components/*/index.tsx, src/components/BottomBtnGroup/index.tsx, docs/design/_legacy/01-components/comp-prototype.md, docs/design/_mockups/60-common/index.html]
---

> **一分钟读懂**
> **① 入口** —— 没有菜单入口，全部由业务页 `navigateTo` 打开。导航栏三种并存：青底白字（选择员工、选择标签、选择类型、添加类型、所有动态）、白底黑字（类型列表、分类列表）、自绘顶栏（标签列表、类型预览）。
> **② 现状 12 页** —— staff-select / staff-selectTwo、tag-select / tag-select-list、template-list / select-type-list、template-preview / template-tool、catalog-list、trends-list。第一至六节照源码画现状。
> **③ 回传** —— eventChannel、`setBackInfo` / `getBackInfo` 全局变量和 `onShow` 读全局三种方式混用；tag-select 每下钻一级开一页，确定时 `navigateBack({delta: level})`。
> **④ 重构** —— 合并成 6 页，用 `init` / `picked` / `saved` 回传，改成页内下钻，修掉「失败也提示成功」等缺陷。这些都只写在第八节，第七节两张组件板也是重构后的目标样式。
> **⑤ 性质** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/60-common/index.html`。结构见 [架构](comp-architecture.md)。

## 一 · 入口与位置

{cols: 26% 22% auto}

| 现状页面 | 导航 | 典型调用方 |
|---|---|---|
| `compon/staff-select` 选择员工 | 青底白字 | 任务新建 / 编辑「执行人员」；入参经 eventChannel `StaffSelectConfig` |
| `compon/staff-select-list`（staff-selectTwo） | 青底白字 | 门店派发任务「执行配置」 |
| `taro-base/compon/tag-select` 选择标签 | 青底白字，可下拉刷新 | 各业务的「标签」字段，以及 staff-select 的战区 / 分组标签；已选经 `setBackInfo("TagSelectList")` 传入 |
| `compon/tag/tag-select-list` 标签列表 | `navigationStyle: custom`，自绘浅灰顶栏 | 客户等页的平铺选标签；`?title=` 默认「选择标签」；确定时 emit `finishTagSelectList` |
| `compon/list/template-list` | 白底，标题 `${模块名}类型列表` | 各业务首页「X 类型管理」；`?type=` 共 16 种模块 |
| `taro-base/compon/list/select-type-list` | 青底白字，标题 `headTitle` 或「选择类型」 | 各业务「新增 X」先选类型 |
| `compon/add/template-preview` | 自绘青色顶栏，无标题 | template-list 点类型；数据经 eventChannel `BaseData` 整个传入 |
| `compon/add/template-tool` 添加类型 | 青底白字 | template-list「新增类型」、预览页「编辑」 |
| `compon/list/catalog-list` 分类列表 | 白底，可下拉刷新 | template-list「新增分类」；预置分类经 eventChannel `catalogList` 传入 |
| `compon/list/trends-list` 所有动态 | 青底白字，可下拉刷新 | 详情 / 首页的「查看全部（动态）」 |

## 二 · 选择员工 · `compon/staff-select`

![fig:ui-comp-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **任务执行方式\*** | 一行，点开 ActionSheet：人员执行方式 / 门店执行方式（当前项带 ✓）+ 取消 | `targetType` |
| **人员执行配置** | 通讯录、战区标签、分组标签、全部人员四行；有值显示「共 N 人」/「共 N 个标签」，没有值显示灰色「请选择」 | `staffList` `sellerDefinedTagList` `groupTagList` |
| **门店执行配置** | 「配置的门店列表」，有值显示「共 N 家」 | `shops` |
| **最终执行人员 / 门店** | 头像（35px，圆角 12）+ 灰色姓名，最多 5 个，超出显示描边胶囊「查看更多」；没有就显示 Empty「暂无数据」 | `task_v2.userStat` |
| **底栏** | BottomBtnGroup：取消 / 保存 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切执行方式 | 直接清空已选，不提示 |
| 通讯录 | `selectEnterpriseContact`（人员 + 部门）后查员工并去重，覆盖已选人员 |
| 战区 / 分组标签 | `setBackInfo("TagSelectList")` 后打开 tag-select（分组带 `categoryCode=GROUP_TAG`），返回时在 `useDidShow` 里读全局 |
| 配置的门店列表 | `setBackInfo("CopySelectShopList")` 后打开门店选择页 |
| 统计人数 | 调 `userStat` 时 owner 写死一个固定账号，name 写 `"ok"`，时间写 1 |
| 点头像 / 减号 | 无标题 showModal「确定要删除员工X吗？」/「确定要删除门店X吗？」 |
| 保存 | emit `formData` 后 `navigateBack()` |

### 查看更多与门店派发版

![fig:ui-comp-02]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 查看更多 | 打开 AtDrawer（宽 100vw）：每行有红色减号、头像、姓名、箭头；底部 BottomBtnGroup「关闭」 |
| 派发版 · 执行配置 | 门店\*（经 search-city 选，全局变量回填）、是否企业内派发\*（是 / 否） |
| 派发版 · 是 | `task_mode=DISTRIBUTE`，显示人员执行配置；最终执行人员只在非空时显示 |
| 派发版 · 否 | `APPLICATION`，显示报名配置：门店大小\*（占位「例：150平米」）、价格方式\*（体验价 / 优惠价 / 团购价 / 常规价）、价格\*「请输入价格」元 |
| 派发版 · Picker | 价格方式与是否派发都绑在 `priority` 字段上，回显不对 |
| 保存校验 | toast「请选择门店」「请选择是否企业内派发」「请选择门店大小」「请选择价格方式」「请输入有效价格」；人数为 0 时 toast「员工查询失败请重新尝试」 |

## 三 · 选择标签 · tag-select 与 tag-select-list

![fig:ui-comp-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **Filter** | `#f6f6f6` 底条，白色搜索框「请输入名称」+ 筛选图标（ActionSheet「按添加时间排序」/ 取消） | `nameLike` `sort` |
| **行** | 勾选圈（选中青色实心）· 青色淡底标签图标 · 名称 · 箭头 | `tags` 分页 |
| **底部已选** | 固定 10vh 灰条：已选灰色小块（带 ×）横滚 + 青色「确定 · N」 | 模块级变量 |
| **下钻** | 点行用同一页再开一层，标题换成上级名称 | `?parentId=&level=` |
| **tag-select-list** | 自绘 `#f5f6f7` 顶栏：黑色返回、粗体标题、青色「完成」（压在胶囊位置）；已选区（空时「暂无已选择标签」）；按分类分组的灰色标签块，选中为青底白字 | `tags.getAll` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 确定（tag-select） | 写全局后 `navigateBack({delta: level})` 一次退回所有层 |
| 完成（tag-select-list） | emit `finishTagSelectList` 后返回 |
| 没有数据 | Empty |

## 四 · 类型列表 · template-list 与 select-type-list

![fig:ui-comp-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **template-list 标题** | `${titleConfig[type]}类型列表`，如「门店类型列表」 | `type` |
| **新增分类** | 白卡「⊕ 新增分类」 | 打开 catalog-list，把预置分组经 `catalogList` 传过去 |
| **分组** | 调用方经 `setBackInfo("OtherTypeList")` 给的分组在前，再按自建分类，最后「未分类」；分组标题灰色 | `catalogs.getAll` + 各分类 `contents{status:PUBLISHED}` |
| **类型行** | 25px 图标 + 15px 名称 + 箭头；点行打开 template-preview，经 `BaseData` 传整个对象 | `body.logo` |
| **底栏** | 取消 / 新增类型 | 打开 template-tool |
| **select-type-list** | 青底「选择类型」；分组白卡 + 三列宫格（图标 + 名称）；系统预置分组的格子右上角「系统」 | `BasicTypeOption` + 自建 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点类型（select-type-list） | disabled 的 toast「该类型待开放」；类型和调用方都没给路径时 toast「未配置路径信息」；否则 `setBackInfo("typeDetail")` 后跳 `url&type=<id>` |
| 返回本页 | `onShow` 读全局 `reload` 决定是否刷新 |
| 全空 | Empty |

## 五 · 类型预览与添加类型 · template-preview 与 template-tool

![fig:ui-comp-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **预览顶栏** | 自绘青色，只有返回；已有且未禁用的类型右侧显示「...」，点开 ActionSheet「删除」/ 取消 | `formData.id` `disabled` |
| **预览头部** | 60px 图标、粗体名称、「已启用」/「已停用」 | `status` |
| **类型 / 规则** | AtTabs；类型页签按控件类型渲染只读表单（文本、图片、日期、选择…），空时 Empty「暂无配置信息」；规则页签是规则行列表，空时 Empty | `basic_form` `body.control_list` `rule_form` |
| **预览底栏** | 取消 / 编辑（禁用时按钮灰色） | 打开 template-tool |
| **添加类型** | 类型 / 规则页签；基本信息：类型名称\*（≤6 字）、类型图标\*（AtFloatLayout「类型图标」宫格）、类型分类（Picker）；设备类型多一行「巡检模板\*」 | `title` `body.logo` `catalogs` |
| **控件配置** | 每个控件一张卡：标题输入（占位「请输入控件标题」）+ 说明；⊖ 属性名；上 / 下移（到头变灰）；灰色「设置」 | `body.control_list` |
| **新增控件** | 虚线按钮，打开 AtFloatLayout「控件库」：19 种，只开放文本、图片 | `let.ts` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 预览 · 删除 | 直接 `PUT status:TRASHED`，不确认；写全局 `reload` 后返回 |
| 设置 / 未开放控件 | toast「该功能开发中」/「功能待开放」 |
| 新增控件 | 有未命名控件先 toast「请输入控件标题」 |
| 保存 | 校验 toast「请输入类型名称」「请选择类型图标」「请选择巡检模板」；结果 toast「创建成功 / 创建失败」或「修改成功 / 修改失败」；规则页签内容为空 |

## 六 · 分类列表与所有动态

![fig:ui-comp-06]

### 分类列表 · `compon/list/catalog-list?type=`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 顶部 | DocHeader，标题为空，说明「左滑回收」 |
| 列表 | 预置分类在前，再分页加载（showLoading「加载中」）；AtListItem 带缩略图；下拉刷新、触底加载 |
| 点行 | AtModal「编辑分类」+ 输入框；预置项 toast「无权限操作」 |
| 左滑「回收」 | showModal 标题「提醒」「确定要删除X分类吗?」；预置项 toast「无权限删除」 |
| 新增分类 | 底栏「新增分类」→ AtModal「添加分类」，名称为空 toast「请输入分类名称」 |
| 结果 | 接口成功或失败都 toast「新增成功 / 修改成功 / 删除成功」 |

### 所有动态 · `compon/list/trends-list`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 分组 | 年 → 月（青字）→ 日；日期列显示「今天」或周几；每天最多 20 条 |
| 条目 | 绿色对勾 + 对象名称（按 `target_dto` / `params` / `result` / `metada` 逐个取 name、realName、nickName，都取不到显示「未查询到相关信息」）；操作人（contactPlugin）+ 动作；时间 HH:MM |
| 点条目 | 不分类型，一律进 `plan-detail?id=` |
| 空 | 灰字「暂无相关动态信息」 |

## 七 · 重构后 · 组件板

**这两张板是重构后的目标样式，不是现状。基础组件的目标样式，按设计令牌绘制（主色 `#13c2c2`、底部按钮栏 `#4ed1d1`、列表行高 50、卡片圆角 12）。组件名即原生组件名，台账见 [架构第五节](comp-architecture.md)。**

![fig:ui-comp-07]

{cols: 24% auto}

| 组件 | 要点 |
|---|---|
| `list-item` / `list` / `kv` | 标题 · 值 · 箭头 · 必填星 · 开关；头像两行列表；详情键值 |
| `check-list` | 单选圈 / 多选勾，选中主色 |
| `fb-card` / `doc-header` | 标题 + extra + 查看全部；标题 + 灰色说明 |
| `tag` | 六种语义色：主色、橙、红、黄、蓝、灰 |
| `button` | 主 / 描边 / 灰 / 危险 / 小号胶囊 |
| `bottom-btn-group` | 左侧可选「预览」与副按钮；右侧取消 / 保存，宽 100、圆角 6；提交中转圈且不可重复点击；`submit` reject 自动结束加载 |
| `search-filter` | 输入框键盘「搜索」生效 + 排序按钮（ActionSheet，再点同项切升降序） |
| `chips` / `filter` / `seg` | 胶囊筛选、下拉筛选条、分段标签 |
| `empty` / `paged-list` | 空状态插画 + 文案；骨架、加载中、「没有更多了」、「加载失败，点击重试」 |

![fig:ui-comp-08]

{cols: 24% auto}

| 组件 | 要点 |
|---|---|
| `action-sheet` | 需要选中态时自建（✓），否则用 `wx.showActionSheet` |
| `modal` / `toast` | 纯确认用 `wx.showModal`；带输入用自建 modal（分类、海报命名） |
| `bottom-popup` | 统一底部弹层外壳：标题 + × + 内容 + 可选底部按钮；省市区、标签、图标选择等都放在里面 |
| `image-upload` | `type=grid`（九宫格，选图即上传）/ `list`（标题 + 点击上传）/ `cover`（封面大图点击切换），合并原三套上传 |
| `grid-checked` / `stage` | 单选可取消的网格；进度段 |
| `icon-selector` | 类型图标网格 |
| `chart-options` / `ec-chart` | 日 / 周 / 月胶囊或下拉切维度；折线、柱、环形，五色取自原 lineStyle |
| `rank` | 排名 + 进度条 + 数值，前三名主色 |
| `info-page` | 模块首页外壳：彩色头部（默认橙）+ 小程序码 + 「创建一个 X」+ 底部分栏 |

## 八 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 12 个页面：staff-select / staff-selectTwo、tag-select / tag-select-list、template-list / select-type-list、template-preview / template-tool 各两套 | 合并成 6 页：staff-picker（`variant=exec｜dispatch`）、tag-picker（`mode=tree｜flat`）、type-list（`mode=manage｜pick`）、type-form（`mode=view｜edit`）、catalog-list、trends-list |
| 导航栏青底白字、白底黑字、自绘顶栏三种混用；自绘顶栏的「完成」「...」压在胶囊上 | 统一用系统导航栏，青底白字；「完成」「...」挪进页面内 |
| staff-select 切执行方式直接清空，不提示 | 与原值不同时先提示「切换后将清空已选」 |
| 派发版门店经 search-city 加全局变量回填 | 门店 picker `mode=single`，用 `picked` 回填 |
| 类型预览删除不确认 | 先确认再删除 |
| 预览页由上一页传整个对象（`BaseData`） | 只收 `id`，自己 `GET contents/{id}` |
| 回传三种机制混用：eventChannel、模块级 `main_form`（setBackInfo / getBackInfo）、`onShow` 读全局 | 一律 eventChannel：`init` 入，`picked` / `saved` 出 |
| tag-select、shop-select 每深一级开一页，`navigateBack({delta: level})` | 页内下钻 + 面包屑，单级返回 |
| 模块级变量（`txl`、`levelData`、`pageConfig`）跨页面实例共享 | 放页面 data；分页用 `paging` behavior |
| 选择员工人数统计伪造 `owner` / `name` / 时间 | 用当前员工与表单实际值 |
| 企业微信外点通讯录直接报错 | 置灰，显示「仅企业微信可用」 |
| 派发版 Picker 绑错 `priority` | 绑 `task_mode` / `pricingType` |
| 浮层版员工选择从不回传结果 | 不做浮层，改开 staff-picker |
| 平铺标签把 `categoryCode` 改名 `type` 查询；无分类标签报错 | 传 `categoryCode`；归「未分组」 |
| 类型预览 `onShow` 注册并无条件 `JSON.parse(body)` | 收 `id` 自取；字符串才 parse |
| 类型编辑「规则」栏是空壳；保存 1 秒后写全局 `reload` | 编辑态不显示；`saved` 立即返回 |
| 分类失败也提示成功 | 成功才提示 |
| 动态任何条目都进计划详情 | 只有计划 / 任务类可点 |

## 九 · 与实际运行的差距

第一至六节按源码（JSX、scss、config）还原，尚未与企业微信中的实际运行逐屏核对。通讯录选择与 `ww-open-data` 姓名只能在企业微信真机或开发者工具企业微信模式验证。

## 十 · 待确认与规划

本节点没有待确认的产品口径。原有问题已按重构原则定案：非企业微信下通讯录置灰，不做批量工具模式，规则栏只读展示调用方的配置。

- [[规划: 重构版完成后取 6 个选择页在企业微信内的运行截图，补第九节]]
- [[规划: 选择页按调用量顺序做：tag-picker → trends-list → type-list → type-form / catalog-list → staff-picker]]
