---
title: 公共组件与基础库 · 原型
subtitle: 12 个跨模块选择/管理页逐页原型 · 基础组件逐个线框与状态 · 原生实现要点
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/compon/list/catalog-list/index.tsx, src/compon/list/template-list/index.tsx, src/compon/list/type-base-list/index.tsx, src/compon/list/*/index.config.ts, src/compon/add/template-tool/index.tsx, src/compon/add/template-tool/basic-information/index.tsx, src/compon/add/template-tool/setting/index.tsx, src/compon/add/template-tool/let.ts, src/compon/add/template-preview/index.tsx, src/compon/tag/tag-select-list/index.tsx, src/compon/staff-select/index.tsx, src/compon/staff-select-list/index.tsx, src/compon/*/index.config.ts, taro-base/compon/shop-select/index.tsx, taro-base/compon/shop-select/index.module.scss, taro-base/compon/tag-select/index.tsx, taro-base/compon/tag-select/index.scss, taro-base/compon/list/trends-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/components/*/index.tsx, src/components/BottomBtnGroup/index.tsx, src/components/BottomBtnGroup/index.module.scss, src/styles/mixins.scss, src/app.scss]
---

> **一分钟读懂**
> **① 这页答什么** —— 每个选择页长什么样、点什么发生什么、结果怎么回到上一页；每个基础组件的线框、状态与原生写法。
> **② 入口** —— 选择页没有固定菜单入口，全部由业务页 `navigateTo` 打开。原导航栏样式不一（青底白字 / 白底黑字 / 自绘）→ 重构后统一系统导航栏青底白字，不再自绘。
> **③ 最常见的三种页型** —— 勾选列表 + 底部"已选横滚条 + 确定 · N"（tag-select、shop-select）；配置卡片 + 底部按钮栏（staff-select）；分组宫格（select-type-list、template-list）。
> **④ 回传** —— 每节"交互表"记录原行为；重构后一律 eventChannel（`init` 入、`picked` / `saved` 出），见架构 4.1"重构后回传约定"。12 页合并为 6 页，每节末"重构调整"写明去向。
> **⑤ 最难重构** —— staff-picker（企微通讯录 + 两种 variant + 实时人数）、tag-picker（树形页内下钻）、Table（勾选模式切换底栏）、CustomEcharts（ec-canvas）、InfoPage（自绘导航+头部+底部 Tab 外壳）；门店选择的递归与角色差异随 60 picker 处理。

## 一 · 入口与位置

{cols: 26% auto}

| 选择页 | 典型入口（调用方举例） |
|---|---|
| staff-select | 任务新建/编辑 `subpages/task/task-addAndEdit`、`task-Chi-addAndEdit` 的"执行人员"行 |
| staff-selectTwo | `pages/subpages/task/task-sdAddAndEdit` 的"执行配置"行 |
| tag-select | staff-select 内"战区标签/分组标签" |
| shop-select | staff-select 门店执行方式"配置的门店列表"；IP 编辑（`store/Ip/actions/editIpFormAction`） |
| tag/tag-select-list | 88 个页面的"标签"字段或筛选（客户列表、门店、商品、活动、内容、交易…） |
| list/select-type-list | 各业务首页/列表"新增X"（门店 14 处、任务、上下游、素材、点位、商业体、计划、商品、设备、接龙、卡券） |
| list/template-list | 各业务首页"X类型管理"卡片（门店、任务、上下游、素材、点位、商品、设备、接龙、卡券、客户） |
| list/catalog-list | template-list"新增分类"；`subpages/channel/channel-chi-list`、`channel-chitwo-list` |
| add/template-preview · add/template-tool | template-list 内点类型 / 底部"新增类型" |
| list/trends-list | 30 个详情/首页的"查看全部（动态）" |
| list/type-base-list | 仅注释掉的入口（见台账） |

## 二 · 主屏

### 2.1 选择员工 · `compon/staff-select/index`

- **入口/参数**：调用方 `navigateTo({url:'/compon/staff-select/index', events:{formData}, success: emit('StaffSelectConfig',{value: formData})})`。
- **线框**

```
┌ 选择员工 ─────────────────── (青色导航) ┐
│ ┌────────────────────────────────────┐ │
│ │ 任务执行方式*        人员执行方式 > │ │ ← 点击弹 ActionSheet
│ └────────────────────────────────────┘ │
│ ┌ 人员执行配置 ───────────────────────┐ │  (configCurrent=0)
│ │ 通讯录                 共12人 >     │ │
│ │ 战区标签               共2个标签 >  │ │
│ │ 分组标签               请选择 >     │ │
│ │ 全部人员               共12人 >     │ │
│ └────────────────────────────────────┘ │
│ ┌ 最终执行人员 ───────────────────────┐ │
│ │ (头像)(头像)(头像)(头像)(头像) 查看更多>│ │ ← 最多 5 个，点头像确认删除
│ │ 姓名  姓名 …（ww-open-data）        │ │
│ └────────────────────────────────────┘ │
│         ……（空则 Empty 30vh）          │
├────────────────────────────────────────┤
│              [ 取消 ] [ 保存 ]          │ ← BottomBtnGroup
└────────────────────────────────────────┘
门店执行方式(configCurrent=1)：卡片换成「门店执行配置: 配置的门店列表 共N家 >」+「最终执行门店」(封面图+门店名)
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 执行方式 | `ConfigurationMode[configCurrent].label` | DrawSelect(AtActionSheet) |
| 人员执行配置 | 通讯录/全部人员：`共${staffList.length}人`；战区：`共${sellerDefinedTagList.length}个标签`；分组：`共${groupTagList.length}个标签`；空显示灰色"请选择" | View 行 + `at-icon-chevron-right` |
| 最终执行人员 | `staffList[0..4]`：`avatar`（缺省默认头像）、姓名 `contactPlugin{type:userName,openid:nickName||name,corpid:seller.id}` | 原生 contactPlugin、LookBtn |
| 查看更多抽屉 | 全部 `staffList`/`shops`：减号图标 + 头像 + 姓名 | AtDrawer(right, 100vw) + BottomBtnGroup"关闭" |

- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 点执行方式 → 选项 | 切换 STAFF/SHOP；与原值不同则清空所有已选 |
| 通讯录 | `wx.qy.selectEnterpriseContact(multi,[user,department])` → 查员工 → 覆盖 `staffList`，清空标签与门店 |
| 战区标签 | `setBackInfo('TagSelectList', sellerDefinedTagList)` → `/compon/tag-select/index` |
| 分组标签 | `setBackInfo('TagSelectList', groupTagList)` → `/compon/tag-select/index?categoryCode=GROUP_TAG` |
| 全部人员 | 拉取全部在职员工 → `staffList=execStaffs` |
| 配置的门店列表 | `setBackInfo('CopySelectShopList', shops)` → `/compon/shop-select/index?select=checkbox&backInfo=true` |
| 点头像/门店 | `showModal('确定要删除员工X吗？')` → 移除 |
| 返回本页(onShow) | 按 `selectShopList` > `sellerDefinedTagList` > `groupTagList` 优先级覆盖 |
| 保存 | emit `formData`（含 `targetType`）→ `navigateBack` |

- **状态**：加载——无 loading 遮罩（统计人数异步）；空——两张"最终"卡片显示 Empty；分页——无；错误——接口失败由请求层统一提示；权限不足——原代码在非企微环境点"通讯录"直接报错 → 重构后该行置灰，点击提示"请在企业微信中使用"。
- **原生实现要点 / 重构调整**：与 2.2 合并为 `compon/staff-picker/index?variant=exec`。原行为——`onShow` 按 `selectShopList > sellerDefinedTagList > groupTagList` 读全局判断哪个子页返回，模块变量 `txl` 跨实例共享 → 重构后——打开 tag-picker / 60 picker 时用 `events.picked` 直接拿结果并按口径覆盖，无 onShow 时序依赖；四口径互斥规则照旧；人数统计不再伪造 `owner`（架构 4.2 步 5）。`contactPlugin` 复用；ActionSheet 用 `wx.showActionSheet`。

### 2.2 选择员工（门店派发版） · `compon/staff-selectTwo/index`

- **入口/参数**：`task-sdAddAndEdit` 打开，`events.formData`、emit `StaffSelectConfig{value}`；query `shopId`、`shopName`。
- **线框**

```
┌ 选择员工 ────────────────────────────────┐
│ ┌ 执行配置 ────────────────────────────┐ │
│ │ 门店*                   门店名称 >    │ │ → subpages/search-city
│ │ 是否企业内派发*              是/否 >  │ │ ← Picker
│ └──────────────────────────────────────┘ │
│ [task_mode=DISTRIBUTE]                    │
│ ┌ 人员执行配置 (同 2.1 四行) ──────────┐ │
│ ┌ 最终执行人员 (有人时显示) ───────────┐ │
│ [task_mode=APPLICATION]                   │
│ ┌ 报名配置 ────────────────────────────┐ │
│ │ 门店大小*   [例：150平米         ]    │ │
│ │ 价格方式*            体验价 >         │ │ ← Picker
│ │ 价格*       [请输入价格     ] 元      │ │
│ └──────────────────────────────────────┘ │
│              [ 取消 ] [ 保存 ]            │
└──────────────────────────────────────────┘
```

- **区域表**：门店 ← 全局 `shop_info2.name`（onShow 读，写入 `shops=[shop_info2]`、`metadata.shopListItem`）；是否派发 ← `taskModeList`（DISTRIBUTE 是 / APPLICATION 否）；价格方式 ← `pricingMethods`。"任务执行方式"卡片 `display:none`（门店执行方式不可达）。
- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 门店 | `navigateTo('/subpages/search-city/index?role=ADMIN&nickName=&sleerId=')`（注意 `sleerId` 拼写） |
| 通讯录/战区/分组/全部 | 同 2.1，但标签返回只覆盖对应字段、不清空其它 |
| 保存校验 | 无门店 toast"请选择门店"；无派发 toast"请选择是否企业内派发"；报名：缺门店大小/价格方式 toast；价格非正数 toast"请输入有效价格"（合法则保留两位）；派发且人数为 0 toast"员工查询失败请重新尝试" |
| 保存 | emit `formData` → back |

- **状态**：人数统计仅 DISTRIBUTE 时调用；其余同 2.1。
- **原生实现要点 / 重构调整**：并入 `compon/staff-picker/index?variant=dispatch`（标签与通讯录可并存的规则照旧）。原行为——Picker 的 `value` 绑定错字段 `formData.priority`，回显不对；门店经 `subpages/search-city`（标题"SOP"、`sleerId` 拼写）+ 全局 `shop_info2` 回填 → 重构后——Picker 绑定 `task_mode` / `pricingType`；门店改开 60 `subpages/shop/picker?kind=shop&mode=single`，`picked` 回填。

### 2.3 选择标签 · `compon/tag-select/index`

- **入口/参数**：`categoryCode`（默认 SELLER_DEFINED）、`parentId`、`level`（默认 1）、`title`（设导航标题）；全局 `TagSelectList` 为已选。
- **线框**

```
┌ 选择标签 / <父标签名> ─────────────────┐
│ 🔍 [请输入名称            ]   ⏷        │ ← Filter(nameLike, 排序:按添加时间)
│ ○ [icon] 华东战区                    > │ ← 圆形勾选框 38rpx，选中青色实心
│ ● [icon] 华南战区                    > │
│ ○ [icon] 西南战区                    > │
│            (空 → Empty)                │
├────────────────────────────────────────┤ ← 底栏 10vh 灰底 #f1f1f1
│ [华南战区 ×][华东 ×] ← 横向滚动        │
│                        [ 确定 · 2 ]    │ ← 青色圆角 12rpx
└────────────────────────────────────────┘
```

- **区域表**：列表 ← `GET tags{categoryCode,onlyTop:true,parentId}`（有 parentId 时去掉 onlyTop），每页 20；已选条 ← `checkedList`。
- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 点勾选圈 | 切换选中，同步 `setBackInfo('TagSelectList')` |
| 点整行（战区或有 parentId） | 进入下一级：`/compon/tag-select/index?parentId=<id>&title=<name>&level=<level+1>` |
| 点整行（分组标签） | 等同勾选 |
| 点已选条 × | 取消选中 |
| 确定 | 战区/下级：写 `sellerDefinedTagList` 并清 `groupTagList`；分组：反之；`navigateBack({delta: level})` 一次退回调用方 |
| 下拉 | 刷新第 1 页（`enablePullDownRefresh`） |
| 触底 | 下一页 |

- **状态**：加载 `showLoading('加载中')`；空 Empty；分页 20；错误交请求层。
- **原生实现要点 / 重构调整**：与 2.5 合并为 `compon/tag-picker/index?mode=tree`。原行为——同一页面递归开自身（`level+1`），已选靠全局 `TagSelectList` 在 onShow 同步，确定时 `navigateBack({delta: level})` → 重构后——页内下钻 + 顶部面包屑，已选状态在一个页面实例内，确定 emit `picked{list, kind: sellerDefined|group}` 单级返回。

### 2.4 选择门店 · `compon/shop-select/index`

- **入口/参数**：`select=checkbox`、`backInfo=true`（回传模式）；或 `toolType`+`title`（批量工具模式，按钮文案"前去{title}"）；内部递归 `id`、`level`、`type`。
- **线框**

```
┌ 选择门店 ────────────────────────────────┐
│ ┌ 筛选类型  (城市)(战区)  ← AtTag 圆角 ─┐ │  level=1 且非区域经理
│ │ ┌广东省 ┐┌浙江省 ┐┌江苏省 ┐          │ │ ← CustomGrid 3 列，名称+门店数
│ │ │ 128   ││  96   ││  45   │ …        │ │    点击进入下一级(level+1)
│ └──────────────────────────────────────┘ │
│ ┌──────────────────────────────────────┐ │
│ │ 广东省-深圳市现有门店 52 家           │ │ ← 区域经理不显示
│ │ 🔍 [请输入名称              ]         │ │
│ │ 全选                         (开关)   │ │ ← AtSwitch #13c2c2
│ │ ○ 深圳福田店                          │ │
│ │ ● 深圳南山店                          │ │
│ └──────────────────────────────────────┘ │
├──────────────────────────────────────────┤
│ backInfo: [南山店 ×] …        [确定 · 1] │
│ 否则:          [ 前去{title} / 确定 ]    │
└──────────────────────────────────────────┘
level=3：区域网格变为可单选高亮的子区域块（再点取消），用作 areaCode/wxTagIds 过滤
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 筛选类型 | "城市"(type 0)/"战区"(type 1) | EchartsOptions(tags) |
| 区域网格 | `GET shops/count{type,provinceCode,cityCode,wxTagId}` 按 `metadata.count` 降序；`name`+`count` | CustomGrid |
| 计数行 | 路径 `levelData.name` 用 "-" 连接（level1 为"全国"）+ 末级 + `名称包含"x"的` + `shopCount` | — |
| 门店列表 | `GET shops{pageSize:20,nameLike,provinceCode,cityCode,areaCode / wxTagIds}` | 自建圆形勾选 |

- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 点区域块（level<3） | `navigateTo(self?id&level+1&type&...)`，success 时 emit `changeTreeList(levelData)` |
| 点区域块（level=3） | 选中/取消末级过滤，重拉门店 |
| 搜索回车 | `filterConfig.name` → 重拉第 1 页 |
| 全选开关 | 开：当前已加载门店并入已选（深比较去重）；关：移除当前页门店 |
| 点门店 | 切换选中，同步 `CopySelectShopList` |
| 确定（backInfo） | `setBackInfo('selectShopList')` → `navigateBack({delta: level})` |
| 前去X（toolType） | 无选中 toast"请勾选要操作的门店"；按 `toolType` 跳 `shop-batch-download / createCode / qrcode`，`shopCodeList=JSON` |
| 触底 | 下一页 |

- **状态**：加载 showLoading；空 Empty(40vh)；错误 toast"获取门店列表失败"；权限：区域经理只看本战区门店且无区域筛选。
- **原生实现要点 / 重构调整**：并入 60 统一选择页 `subpages/shop/picker?kind=shop&mode=multi`（01 不再有门店选择页）。原行为——递归开自身 3 层、`levelData` 模块变量跨实例共享；`isComplate` 永不置 true，触底持续请求空页；非 backInfo 分支调用未定义的 `eventChannerl` 抛错、用 `includes` 比较对象与 id；批量工具模式跳已注释的 `shop-batch/*` → 重构后——页内下钻；按 `total` 结束分页；只有一种回传 `picked`；批量工具模式不做。"全选"仍只作用于已加载数据（与原需求一致），城市/战区计数与区域经理限定照搬。

### 2.5 标签列表（平铺多选） · `compon/tag/tag-select-list/index`

- **入口/参数**：query `title`（默认"选择标签"）；ec `openTagSelectList{searchParams:{categoryCode, source?:'third', ...}, selectedTagList}`。
- **线框**

```
┌ <  选择客户标签                  [完成] ┐ ← 自绘导航，完成按钮青色
│ ┌──────────────────────────────────────┐ │
│ │ [VIP][高意向]   ← 已选(青底白字)      │ │ 空: "暂无已选择标签"
│ └──────────────────────────────────────┘ │
│ 客户等级                                  │ ← 分类名
│ [VIP] [普通] [流失]                       │ ← 选中青底白字
│ 意向                                      │
│ [高意向] [低意向]                         │
└──────────────────────────────────────────┘
```

- **区域表**：分组 ← `tags.getAll({...searchParams, type: categoryCode})`；`source==='third'` 时按 `category.code/name` 分组，否则按 `catalogs[0].id/name` 分组。
- **交互表**：点标签 → 切换选中；点已选区标签 → 取消；"完成" → emit `finishTagSelectList(selectedTagList)` + back；"<" → back（不回传）。
- **状态**：无 loading、无分页（getAll 一次拉全）；空分类不显示。
- **原生实现要点 / 重构调整**：并入 `compon/tag-picker/index?mode=flat`。原行为——自绘导航；eventChannel 监听注册在 onShow（重复注册）；把 `categoryCode` 改名为 `type` 查询；按 `catalogs[0]` 分组，标签无分类时报错 → 重构后——系统导航栏 + 右上"完成"改为底部"确定 · N"（与 tree 模式一致）；`onLoad` 注册一次；查询传 `categoryCode`；无分类标签归"未分组"。40 模块的 `pages/subpackage/tag/tag-select-list` 一并并入。

### 2.6 选择类型 · `compon/list/select-type-list/index`

- **入口/参数**：query `type`、`headTitle`；全局 `BasicTypeForm{gotoUrl, data}`（调用方预置的系统类型分组，如 `shopTypeListDefault` 转换）。
- **线框**

```
┌ 选择类型（或 headTitle）────────────────┐
│ 系统门店类型                             │
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐    [系统]   │ ← sys 分组角标
│ │icon│ │icon│ │icon│ │icon│             │
│ │餐饮│ │零售│ │酒店│ │美业│             │
│ 自定义分类A                              │
│ ┌────┐ ┌────┐                            │
│ │icon│ │icon│                            │
└──────────────────────────────────────────┘
```

- **区域表**：先 `BasicTypeForm.data` 各组（每组再追加 `contents.getAll{type,catalogId}`），后 `catalogs.getAll{type}`+"未分类" 各组的 PUBLISHED 类型；icon ← `JSON.parse(body).logo`，缺省标签 svg；空组不显示。
- **交互表**：点类型 → `disabled` toast"该类型待开放"；无 `url` 且无 `gotoUrl` toast"未配置路径信息"；否则 `setBackInfo('typeDetail', ele)` + `navigateTo(url + '&type=' + ele.id)`。下拉刷新；onShow 若 `reload` 刷新。
- **状态**：全部组为空 → Empty。
- **原生实现要点 / 重构调整**：与 2.7、2.12 合并为 `compon/type-list/index?mode=pick`。原行为——入参 `BasicTypeForm` 与结果 `typeDetail` 走全局 `main_form`，`gotoUrl` 需调用方自带 `?` → 重构后——入参经 `init{gotoUrl, extraGroups}`；跳创建页时用 URL 工具拼 `type=<id>`，类型详情经创建页的 eventChannel 交付；分组并发 `Promise.all`。

### 2.7 类型列表 · `compon/list/template-list/index`

- **入口/参数**：query `type`（*_TYPE_MANAGE）；全局 `OtherTypeList{list}`、`reload`。标题 onShow 设为 `${titleConfig[type]}类型列表`。
- **线框**

```
┌ 门店类型列表 ────────────────────────────┐
│ ┌ ⊕ 新增分类 ──────────────────────────┐ │
│ ┌ 分类A ───────────────────────────────┐ │
│ │ [logo] 类型名称                    > │ │
│ │ [logo] 类型名称                    > │ │
│ └──────────────────────────────────────┘ │
│ ┌ 未分类 ─────────────────────────────┐ │
│ │ [logo] 类型名称                    > │ │
├──────────────────────────────────────────┤
│              [ 取消 ] [ 新增类型 ]        │
└──────────────────────────────────────────┘
```

- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 新增分类 | `/compon/list/catalog-list/index?type=` + emit `catalogList(OtherTypeList.list)` |
| 点类型 | `/compon/add/template-preview/index` + emit `BaseData({...OtherTypeList, ...item})` |
| 新增类型 | `/compon/add/template-tool/index?type=` + emit `catalogList` |
| 下拉 / onShow(reload) | 重新加载 |

- **状态**：所有分组无数据 → Empty；无分页（getAll）。
- **原生实现要点 / 重构调整**：即 `compon/type-list/index?mode=manage`。原行为——附加分组走全局 `OtherTypeList`，子页保存后写全局 `reload`、本页 onShow 检测 → 重构后——附加分组经 `init`，子页 emit `saved` 即刷新。分组卡片白底圆角 12rpx；图标用自建 iconfont。

### 2.8 分类列表 · `compon/list/catalog-list/index`

- **入口/参数**：query `type`；ec `catalogList`（只读预置分类，置于列表前）。
- **线框**

```
┌ 分类列表 ────────────────────────────────┐
│ 左滑回收                                  │ ← DocHeader explain
│ [img] 分类A                      ←左滑[回收]│ ← AtSwipeAction 120px 红色
│ [img] 分类B                               │
├──────────────────────────────────────────┤
│              [ 取消 ] [ 新增分类 ]        │
└──────────────────────────────────────────┘
弹窗(AtModal)：标题"添加分类/编辑分类" + 输入框"请输入分类名称" + [取消][确定]
```

- **交互表**：点行 → `disabled` toast"无权限操作"，否则打开编辑弹窗；左滑回收 → `disabled` toast"无权限删除"，否则确认"确定要删除X分类吗?" → `DELETE`；弹窗确定 → 空名 toast"请输入分类名称"，有 id `PUT` 否则 `POST{type,name}`。原行为——成功/失败都 toast"X成功"并刷新 → 重构后——成功才提示"X成功"并刷新，失败由请求层提示、弹窗保留输入。
- **状态**：loading `showLoading`；空 Empty(100vh)；分页 20，触底加载，下拉刷新。
- **原生实现要点 / 重构调整**：保留为 `compon/catalog-list/index`。左滑删除用 Vant `van-swipe-cell`；输入弹窗用 01 `input-modal`（00 门店商品分类页共用）。

### 2.9 添加类型 · `compon/add/template-tool/index`

- **入口/参数**：`type`（新建）或 `id`（编辑，`GET contents/{id}`）。
- **线框**

```
┌ 添加类型 ────────────────────────────────┐
│ [ 类型 ][ 规则 ]           ← AtTabs       │
│ ┌ 基本信息 ────────────────────────────┐ │
│ │ 类型名称*   [请输入类型名称(≤6)]      │ │
│ │ 类型图标*              [logo 80rpx] > │ │ → 浮层图标网格(QwSvgLogo)
│ │ 巡检模板* (仅设备)         请选择 >   │ │ → inspection-template-list
│ │ 类型分类                  未分类 >    │ │ ← Picker
│ ├ 控件配置 ────────────────────────────┤ │
│ │ [请输入控件标题]          待填写者输入 │ │
│ │ ⊖ 文本                  ˄  ˅  设置   │ │
│ └──────────────────────────────────────┘ │
│              [ 新增控件 ]                 │ → 浮层控件库(17 种，仅文本/图片可用)
├──────────────────────────────────────────┤
│              [ 取消 ] [ 保存 ]            │
└──────────────────────────────────────────┘
"规则" Tab：Setting 组件为空壳（7 行）
```

- **交互表**

{cols: 26% auto}

| 操作 | 结果 |
|---|---|
| 类型图标 | AtFloatLayout"类型图标"网格，点选写 `body.logo` 并关闭 |
| 巡检模板 | `navigateTo('/subpages/equipment/inspection-template-list/index?choose=true&checkItemId=')`，`events.chooseOver(data)` → `metadata.inspectionTemplate=JSON(data.row)` |
| ⊖ / ˄ / ˅ | 删除（剩 1 个 toast"至少保留一项"）/ 上移 / 下移 |
| 设置 | toast"该功能开发中"（保留） |
| 新增控件 | 有未命名控件 toast"请输入控件标题"；否则打开控件库，`disabled` 项 toast"功能待开放" |
| 保存 | 校验 `title`（"请输入类型名称"）、`body.logo`、设备类型巡检模板；`POST/PUT contents`；成功 toast 后 1s `setBackInfo('reload',true)`+back；失败 toast"创建失败/修改失败" |

- **状态**：按钮 loading 防重；无分页。
- **原生实现要点 / 重构调整**：与 2.10 合并为 `compon/type-form/index?mode=edit`。控件库清单见 `let.ts control_list`，disabled 项保留"功能待开放"，"设置"保留"该功能开发中"（开发中行为照旧）。原行为——"规则"Tab 是 7 行空壳；保存后 1s 写全局 `reload` 返回；巡检模板事件名 `chooseOver` → 重构后——编辑态不显示"规则"Tab；保存成功 emit `saved` 立即返回；巡检模板选择回传统一 `picked`（70 同步改）。底部按钮文案统一"保存"。

### 2.10 预览 · `compon/add/template-preview/index`

- **入口/参数**：ec `BaseData`；query `from`（`data` 时内容区 100vh）。
- **线框**

```
┌ <                                   ... ┐ ← 自绘；有 id 且非 disabled 才有 "..."
│ [logo] 类型名称                           │
│        已启用/已停用                      │
│ [ 类型 ][ 规则 ]                          │
│ ┌ 其他配置 ────────────────────────────┐ │ ← 按 control_list 渲染只读控件
│ │ 文本控件名*   [请输入xx      ]        │ │
│ │ 图片控件名*   [＋]                    │ │
│ └──────────────────────────────────────┘ │
│ 规则 Tab：rule_form 列表或 Empty          │
├──────────────────────────────────────────┤
│              [ 取消 ] [ 编辑 ]            │ ← disabled 时按钮灰 #cccccc 且无动作
└──────────────────────────────────────────┘
```

- **交互表**："..." → ActionSheet"删除" → `PUT contents{status:TRASHED}` → `reload` + back；"编辑" → `/compon/add/template-tool/index?id=`。
- **状态**：数据来自 eventChannel，无加载态；`basic_form` 支持 text/image/date/dataRange/select/multiline/video 渲染（均不可提交）。
- **原生实现要点 / 重构调整**：即 `compon/type-form/index?mode=view`。原行为——在 `useDidShow` 注册 `BaseData` 监听并对 `body` 无条件 `JSON.parse`（来源不同时有的已是对象）→ 重构后——`onLoad` 注册一次；页内只收 `id`，自行 `GET contents/{id}`，`body` 统一"字符串则 parse"。"规则"Tab 只读展示调用方配置的 `rule_form` 说明（如门店、上下游、管理角色首页传入的静态规则），为空显示 Empty。

### 2.11 所有动态 · `compon/list/trends-list/index`

- **入口/参数**：`targetType`、`id`。
- **线框**

```
┌ 所有动态 ────────────────────────────────┐
│ 2026年                                    │
│ 12月                                      │
│ 09  今天  │ ✓ 对象名称                     │
│           │ 张三  任务名  子信息      10:32│
│ 08  周一  │ ✓ …                            │
│ （无数据："暂无相关动态信息"）            │
└──────────────────────────────────────────┘
```

- **交互表**：点条目 → 原：`/subpages/task/plan-detail/index?id=target.id`（无论 targetType，门店、商品等动态点开是错页）→ 重构后：仅 `plan`、`task_v2` 类条目可点进计划详情，其余 targetType 条目不可点；下拉刷新；触底分页 20。
- **状态**：showLoading；空文案；每日最多显示 20 条（`slice(0,20)`）。
- **原生实现要点**：标题解析链（`target_dto`/`params`/`result`/`metada` 中的 name/realName/nickName，均失败显示"未查询到相关信息"）抽成纯函数；分组用 `wxs` 或 JS 预处理。

### 2.12 类型列表（表格版） · `compon/list/type-base-list/index`

- **入口/参数**：`type`；ec `catalogOptions`。仅有注释入口。
- **线框**

```
┌ 类型列表 ────────────────────────────────┐
│ 筛选类型 (类型分类)                       │
│ [分类A][分类B][未分类]   ← 3 列单选宫格    │
│ 🔍 [请输入名称]  ⏷                       │
│ 现有类型 N 个                             │
│ ┌ 类型名                    分类名 ┐      │
│ │ 创建人：张三                      │      │
│ │ 类型状态：已发布   2026-12-09 10:00│ >    │
├──────────────────────────────────────────┤
│  ⊕ 新增类型          ▦ 批量操作           │ ← Table 底栏(AtTabBar)
│  勾选模式： 🗑 删除   ▦ 取消编辑           │
└──────────────────────────────────────────┘
```

- **交互表**：点卡片 → preview；批量操作 → 勾选 → 删除确认"确定要删除这N类型吗?" → 逐个 `DELETE contents`。
- **状态**：分页 20；空 Empty(40vh)。
- **原生实现要点 / 重构调整**：4 处入口全部在注释里，新版不可达，不单独重构；其"按分类筛选 + 搜索"能力并入 `type-list` 的 manage 模式，"批量删除类型"不做（入口已注释）。

## 三 · 关键状态与流程

{cols: 22% auto}

| 流程 | 状态迁移 |
|---|---|
| 员工选择口径互斥 | 通讯录 / 战区标签 / 分组标签 / 门店 四口径在 `variant=exec` 中互斥（选一个清其它）；`variant=dispatch` 中标签与通讯录可并存（两条需求规则合并后照旧） |
| 递归选择页回退 | 原：tag-select、shop-select 每深入一级开一页，确定时 `navigateBack({delta: level})` → 重构后：页内下钻 + 面包屑，确定单级返回 |
| 列表刷新约定 | 原：子页保存成功 → `setBackInfo('reload', true)` → 列表页 `onShow` 检测 → 重构后：子页 emit `saved`，列表页在 `events.saved` 里刷新 |
| 分页约定 | 原：模块级 `pageConfig`（跨实例共享）→ 重构后：01 提供 `paging` behavior，状态在页面 data；下拉/条件变化重置为第 1 页；`total <= list.length` 置完成 |

## 四 · 公共与领域（基础组件原型）

### 4.1 Filter
```
┌────────────────────────────────────────┐
│ 🔍 [请输入名称                 ]   ⏷ … │  ⏷ 仅 filterSortOptions 非空时出现
└────────────────────────────────────────┘
ActionSheet：按添加时间排序 ↓   (再次点同项切换 ↑/↓)
```
状态：输入只在键盘"搜索"确认时生效。原生：`input confirm-type=search bindconfirm` + `wx.showActionSheet`（需要箭头态则自建 action-sheet）。

### 4.2 Empty / widget
```
     [ 暂无相关内容插画 widthFix ]
            暂无数据
```
父容器 `position:relative` + 固定高（30vh/40vh/100vh）。原生：`<empty explain="">` 组件；List 的 Loading 为 12 条旋转辐条 + "加载中..."。

### 4.3 BottomBtnGroup（新版底栏）
```
┌──────────────────────────────────────────┐ fixed bottom, padding 28/10/60rpx, 白底, 上阴影
│ (👁预览)(副按钮)        [ 取消 ] [ 保存 ] │ 取消: #fafafa 底 #4ed1d1 字; 保存: #4ed1d1 底白字
└──────────────────────────────────────────┘ 圆角 12rpx, 宽 200rpx
```
状态：loading 时按钮转圈且不可重复点击。原生：组件 `bottom-btn-group`，`submit` 用事件 + 组件内 `loading` 属性；页面内容需留 ~160rpx 底部空白。

### 4.4 SubmitButton（旧底栏）
`[取消][创建]` 两等宽按钮，提交青色，loading 图标 `loading-3` 旋转。新版页面已大多替换为 BottomBtnGroup。

### 4.5 InfoPage（模块首页外壳）
```
┌ <           navigationBarTitle        … ┐ 背景 backColor(默认 #ff7007)
│ [icon]  headTitle                  [码] │ showHeader 时
│         description                     │
│ ┌ [icon] 创建一个{functionTitle}  ──────┐│
│ children[current]                       │
├─────────────────────────────────────────┤
│  Tab1   Tab2   Tab3   (AtTabBar)        │ hideFooterTab 时隐藏
└─────────────────────────────────────────┘
浮层：{title}码 卡片 + 小程序码图片 + 保存
```
原生：自定义导航（`navigationStyle:custom`）+ 自建 tab 条（非系统 tabBar）；子内容用 `slot` 不可按索引切换，改为页面内 `wx:if="{{current==i}}"`。

### 4.6 Card / AtCardX / DocHeader / lookBtn
```
┌ 标题                      extra ┐    AtCardX: 标题行带 > 图标，可点
│ children                        │    DocHeader: 标题 + 灰色说明
└─────────────────────────────────┘    lookBtn: "查看全部 >"
```
原生：纯 WXML 组件 + slot。

### 4.7 EchartsOptions + CustomEcharts
```
筛选维度  (日)(周)(月)        ← tags 模式 AtTag circle
筛选维度  近7日 ⌄              ← options 模式 picker
┌──────────────────────────────┐
│  折线/环形图 (ec-canvas)      │ grid {top24,left40,right16,bottom32}
└──────────────────────────────┘ tooltip 跟随一半宽度翻转
```
原生：直接复用 `ec-canvas` + echarts.js（建议按需裁剪定制版减小 590KB 包体）；`lineStyle` 5 色：rgb(121,176,144) / (106,188,246) / (243,158,77) / (130,134,233) / (206,79,72)。

### 4.8 Table（卡片列表 + 批量）
```
┌ [○] ┌ template 卡片 ──────────────┐ ┐  勾选框仅批量模式显示
│     │ …                            │ │
│     │ 工具: 编辑 删除 …  (tools)    │ │
├────────────────────────────────────┤
│ 全选 已选择 3 条数据   取消选择      │  有勾选时出现
│ [⊕ 新增类型] [▦ 批量操作]            │  AtTabBar
└────────────────────────────────────┘
```
原生：自建 `card-table` 组件，卡片内容用 slot 或抽象节点；底栏两套配置切换。

### 4.9 ImageUpload
```
list:  图片附件            点击上传 ⬆      cover: [封面大图] 点击切换
       [img×][img×]                      grid:  标题 extra
                                                [img×][img×][ + ]  count=1 时正方形满宽
```
原生：`wx.chooseMedia` → `wx.uploadFile`（带 bearer token、`{sellerId}` 路径）→ 取 `url`；Vant `van-uploader` 可替代 grid 形态。

### 4.10 CustomGrid / CustomGridChecked / AtTab / SideBar / Stage
- CustomGrid：N 列等分网格，内容为任意节点。CustomGridChecked：同网格，单选可取消，选中高亮。
- AtTab：一排 AtTag(primary)，选中高亮。SideBar：竖向图标+文字分类栏。Stage：横向进度段（已选及之前着色）。
- 原生：均为 20~60 行 WXML 组件。

### 4.11 弹层选择器（DrawSelect / StaffSelector / TagSelector / TaskTagSelector / tagTreeP / CitySelector / ShopSelector / TagSelect / IconSelector / RuleLayout）
```
┌──────── 底部浮层 (AtFloatLayout) ────────┐
│ 标题                                      │
│ 内容：标签分组 AtTag / 树形 / 省市区 Tabs  │
│ [ 取消 ]                    [ 保存/确定 ] │
└──────────────────────────────────────────┘
DrawSelect = ActionSheet 单选（选中项右侧 ✓，再点取消）
```
原生：统一一个 `bottom-popup` 外壳（或 `van-popup`），内容各自实现；CitySelector 用"省/市/区"三 Tab 逐级点选，或直接用原生 `picker mode=region`（需确认 code 是否一致）。

### 4.12 Trends / List / Poster
- Trends：见 2.11。List：ScrollView 下拉刷新 + 触底 + 三态（首屏 Loading、无更多"我是有底线的哦～"、失败"加载失败! 请点击重试"）。
- Poster：MovableArea 内拖动/缩放二维码、logo、桌号，500ms 防抖回写坐标；原生 `movable-area/movable-view` 一一对应。

### 4.13 ContactPlugin
企业微信内显示员工姓名：`<contactPlugin list="{{[{type:'userName',openid,corpid}]}}" isList="{{false}}"/>`；app.json 需声明插件 `contactPlugin: {version:"2.2.5", provider:"wx5917c8c26f85c588"}`。

## 五 · 原型与代码的对应

{cols: 26% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 员工选择 | src/compon/staff-select/index.tsx | 新版在用；大量注释旧 UI |
| 员工选择(门店派发) | src/compon/staff-select-list/index.tsx | 新版在用；"任务执行方式"卡片隐藏 |
| 标签/门店/动态/选择类型 | taro-base/compon/{tag-select,shop-select,list/trends-list,list/select-type-list} | src 1 行转发 |
| 类型管理三页 | src/compon/list/{template-list,catalog-list}、src/compon/add/* | 从 taro-base 复制后把底栏换成 BottomBtnGroup |
| 标签平铺选择 | src/compon/tag/tag-select-list/index.tsx | 新版在用 |
| 新版底栏 | src/components/BottomBtnGroup | 新版主力 |
| 其余基础组件 | taro-base/components/* | 在用 |

## 六 · 与实际运行的差距

{cols: 22% 38% auto}

| 项 | 原行为（源码推断，未真机验证） | 重构后行为 |
|---|---|---|
| catalog-list 失败提示 | 接口失败也 toast"X成功" | 成功才提示，失败由请求层提示 |
| shop-select 分页 | `isComplate` 永不置 true，触底持续请求空页 | 随 60 picker 按 `total` 结束 |
| shop-select 非 backInfo 分支 | 调用未定义 `eventChannerl` 抛错 | 只有 `picked` 一种回传 |
| tag-select-list 监听 | onShow 注册，二次显示重复注册 | onLoad 注册一次 |
| tag-select-list 无分类标签 | `catalogs[0]` 为空时报错 | 归"未分组" |
| staff-selectTwo 下拉回显 | Picker 绑错字段 `priority` | 绑定 `task_mode` / `pricingType` |
| staff-select 非企微 | 点通讯录直接报错 | 置灰并提示 |
| StaffSelector 浮层 | 不调用 `onChange`，8 处引用页拿不到结果 | 改开 staff-picker 页 |
| trends-list 点条目 | 任何类型都进计划详情 | 仅计划/任务类可点 |
| template-tool 保存 | 1s 后写全局 `reload` 返回 | emit `saved` 立即返回 |
| 运行截图 | 本轮未取得企业微信内运行截图 | 重构版完成后用真机截图验收 |

## 七 · 待确认与规划

本模块无产品口径待确认。原列在此的问题已定案：非企微通讯录（见 2.1 状态）、`shop_info2` 来源（改 60 picker 回传）、`shop-batch/*` 可达性（app.config 已注释，不做）、`rule_form` 来源（调用方静态配置，只读展示，见 2.10）。

- [[规划: 重构版完成后取 6 个选择页在企业微信内的运行截图，补第六节]]
