---
title: 素材 · 内容 · 频道 原型
subtitle: 32 个新版可达页面逐页线框 · 门户 1 · 素材 11 · 内容库 6 · 分组与选择 8 · 频道 6 · 原行为 → 重构后行为 · 重构后合并为 14 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [subpages/source/index.tsx, subpages/source/source-list/index.tsx, subpages/source/source-qw2-create/index.tsx, subpages/source/source-create/index.tsx, subpages/source/source-product-update/index.tsx, subpages/source/source-wxVideo/index.tsx, subpages/source/source-detail-yxdt/index.tsx, subpages/source/source-detail-two/index.tsx, subpages/source/content-depot-list/index.tsx, subpages/source/source-detailXin/index.tsx, subpages/source/source-select-list/index.tsx, subpages/source/source-content-select/index.tsx, subpages/content/content-create/index.tsx, subpages/content/content-staff-list/index.tsx, subpages/content/group-select-list/index.tsx, subpages/content/content-groupnrk-list/index.tsx, subpages/content/content-groupsc-list/index.tsx, subpages/content/content-select-list/index.tsx, subpages/content/content-select-listnrk/index.tsx, subpages/content/content-select-listsc/index.tsx, subpages/content/content-select-list-two/index.tsx, subpages/content/content-select-listsp-two/index.tsx, subpages/content/content-select-list-source/index.tsx, subpages/content/content-select-list-source/consts.ts, subpages/channel/channel-two-list/index.tsx, subpages/channel/channel-create/index.tsx, subpages/channel/channel-update/index.tsx, subpages/channel/channel-group-list/index.tsx, subpages/channel/channel-chi-list/index.tsx, subpages/channel/channel-chitwo-list/index.tsx, subpages/channel/channel-new-list/index.tsx, subpages/channel/channel-grouping-list/index.tsx, subpages/channel/channelgrouping-select-list/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/pages/task/add/components/attachment/index.tsx, taro-base/compon/list/select-type-list/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— TabBar「管理」→ 新版管理页"线上客户网络 › 素材"（仅 ADMIN）→ `/subpages/source/index`。
> **② 主屏长什么样** —— 门户页是 `InfoPage`：底部四页签（内容库 · 素材 · 频道 · 管理），前三个页签顶部是青色头卡 + "创建一个X"大按钮，下接统计卡、类型列表、图表、最新动态；管理页签是 7 行菜单。
> **③ 关键操作** —— 创建素材（先选类型再进 4 种表单之一）、在列表预览/编辑/回收、建内容库并挂素材配成员、建频道并挂素材或商品、三套分组管理。
> **④ 公共与领域** —— 列表/筛选/上传/附件/内容块/选人是公共组件；素材类型枚举、分流规则、频道 `pdId` 白名单是领域规则。
> **⑤ 重构口径** —— 旧代码即需求：每节线框/区域/交互描述**原界面行为**，「原生实现要点」写重构后的做法；源码缺陷（误删素材、误跳设备详情、成员覆盖清空管理员、选择页恒空等）不再问照搬还是修，第六节统一写"原行为 → 重构后行为"；写死的统计标"原为占位"；32 页合并为 14 个原生页（第四节）。

## 一 · 入口与位置

{cols: 26% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理页 › 线上客户网络 › 素材 | subpages/source/index | `getStaffPosition()==='ADMIN'` |
| 素材首页各卡片/按钮 | 见总览全景图 | 无 |
| 他模块 40/50 | content-select-list（列表恒空） | 他模块自身权限 |
| 他模块 70 设备分组 | content-select-listsc | 他模块自身权限 |
| 他模块多处 | group-select-list（分组单选） | — |

## 二 · 主屏

### 2.1 素材门户 · subpages/source/index

- **入口/参数**：管理页卡片；无 query。导航栏标题"素材"（config）。
- **线框**（页签 0 内容库；1/2 结构同，仅数据不同）：

```
┌──────────────────────────────┐
│ ■ 青色头卡  [图标] 内容库     │
│   通过内容库把内容素材更好…   │
│ ┌──────────────────────────┐ │
│ │ [icon] 创建一个内容库   > │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ 企业全部内容库 >              │
│  12 个   共有内容素材 34 个   │
├──────────────────────────────┤
│ 内容库类型                    │
│  [图] 图片库               >  │
│  [图] 知识库               >  │
│  [图] 自定义类型…          >  │
│        ˅ 展开更多             │
├──────────────────────────────┤
│ 内容库数据  12 内容库总数 0 本月新增 │
│ 日期范围 [近7天][近30天][自定义] │
│ 选择指标 [新增商家][商家总数]  │
│ ~~~~~~~~ 折线图 ~~~~~~~~       │
├──────────────────────────────┤
│ 最新动态            查看全部 > │
│  · 动态条目 …                 │
├──────────────────────────────┤
│ [内容库] [素材] [频道] [管理] │  ← AtTabBar
└──────────────────────────────┘
页签1 素材：企业全部素材数 N 个 > / 常用素材类型 [文案][AI][知识][场景][文件][模板] 标签 + 前3项/展开 / 素材数据图表
页签2 频道：企业全部频道数 N 个 > / 频道数据（频道总数、本月新增0、活跃客户数0）图表
页签3 管理：7 行菜单（图标 · 标题 · 说明 · >）
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡 | 标题/描述/图标写死；"创建一个X" | InfoPage |
| 内容库统计 | `spaces.getAll({}).data.length` 个；"共有内容素材"=`contents.getList({type:'SHOUTING'}).total` | View |
| 内容库类型 | 系统 NR_TPK/NR_ZSK + 各 `CONTENT_TYPE_MANAGE` 目录下已发布类型（`title`、`body.logo`），默认 3 条 | View 列表 |
| 内容库数据 | 总数=内容库数；本月新增写死 0；图表写死 7 个 0 | EchartsOptions、CustomEcharts |
| 最新动态 | `footprints.getList({type:'LOG',targetType:'VINCI_CC_SPACE',pageSize:20})` | Trends |
| 素材统计 | `contents.getAll({type:'FILE_TYPE_MANAGE'}).data.length` | View |
| 常用素材类型 | `sourceTypeList[tab].children`（名称前两字作标签） | AtTag |
| 频道统计 | `catalogs.getList({type:'CONTENT_CHANNEL_MANAGE',pageSize:999}).data.length` | View |
| 管理菜单 | 内容库类型管理、内容库分组管理、内容库标签管理、素材类型管理、素材分组管理、素材标签管理、频道分组管理 | View 列表 |

- **交互表**

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 创建一个内容库 | `setBackInfo('BasicTypeForm',{gotoUrl:'/subpages/content/content-create/index?from=index', data:ContentLibraryType…})` → `/compon/list/select-type-list/index?type=CONTENT_TYPE_MANAGE` |
| 创建一个素材 | 同上，`gotoUrl=/subpages/source/source-create/index?from=index`，子项 url 追加 `&from=index` → `select-type-list?type=FILE_TYPETWO_MANAGE` |
| 创建一个频道 | `/subpages/channel/channel-create/index?from=index` |
| 企业全部内容库 > | `/subpages/source/content-depot-list/index` |
| 内容库类型行 | `content-depot-list?type={id}&title={encode(title)}` 并设导航标题 |
| 企业全部素材数卡片 | `/subpages/source/source-list/index` |
| 常用素材类型行 | `source-list?type={type}&name={name}`，设标题 |
| 企业全部频道数 > | `/subpages/channel/channel-two-list/index` |
| 查看全部动态 | `/compon/list/trends-list/index?targetType=VINCI_CC_SPACE` |
| 管理菜单 | 类型管理两项先 `setBackInfo('OtherTypeList', config.form)` 再跳 `compon/list/template-list?type=CONTENT_TYPE_MANAGE/FILE_TYPETWO_MANAGE`；分组管理跳 groupnrk/groupsc/channel-new-list；标签管理跳 `pages/subpackage/tag/tag-group-list?type=CONTENT_TAG/MATERIALG_TAG` |
| 日期"自定义" | 置 `timeLayoutVisible=true`，但页面未渲染日期弹层（无效果） |

- **状态**：加载无 loading；内容库类型为空显示 Empty；动态、计数在 `useDidShow` 刷新；无分页；无错误提示。
- **原生实现要点**：InfoPage → 自建 `info-page` 组件（`tabs` 数组 + slot 按 current 切换），底栏用自绘 view 而非 tabBar；ECharts 用 `ec-canvas`（放本分包、裁剪版）；统计卡分别在 `onShow` 请求；选类型页改用 `eventChannel` 传类型配置并回传所选类型，不再经 `BasicTypeForm` 内存对象。
- **重构调整**："本月新增 / 活跃客户数"与折线图原为占位 → 接口定前隐藏（见七）；日期"自定义"原无弹层 → 统一日历浮层，接口不支持区间前隐藏该项；三处总数改用列表接口 `total`，不再 `getAll` 拉全量数长度。

### 2.2 素材列表 · subpages/source/source-list

- **入口/参数**：首页卡片/类型行、qw2/create 提交后 redirect。`type` 预选类型码，`name` 标题，`parentId`/`shopId` 透传为查询条件，`from` 仅注释代码用。
- **线框**

```
┌──────────────────────────────┐
│ 筛选类型 [分组]               │
│ [默认分组][分组A][分组B]…  宫格│
├──────────────────────────────┤
│ 🔍 搜索标题                   │
│ [全部类型 ˅]   [不限标签 ˅]   │
│ 现有内容素材 N 个             │
│ ┌──────────────────────────┐ │
│ │[封面] 标题      [类型名]  │ │
│ │       #标签 #标签         │ │
│ │       描述/暂无描述       │ │
│ │ 创建人：张三  2026-12-01  │ │
│ │ [...]        [预览][编辑] │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ (+)新增素材        [批量操作] │
│ 批量态：[编辑标签][回收][取消编辑] │
└──────────────────────────────┘
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组宫格 | `catalogs.getList({type:'FILE_GROUP_MANAGE'})` 前置"默认分组(id '')" | EchartsOptions + CustomGridChecked |
| 搜索 | `titleLike` | Filter |
| 类型 Picker | 系统 25 类 + `FILE_TYPETWO_MANAGE` 自定义（`title`/`id`） | Picker |
| 标签 | 已选 `tags[0].name 等N个标签` | View |
| 计数 | 选了类型时=前端过滤后条数，否则=`total` | — |
| 卡片 | 封面=`metadata.cover`‖附件首图‖默认图；类型名=按 catalogs[].metadata.type → scType/typee/type 匹配；`tags[].name`；`description`；`creator.nickName`(open-data)；`createdTime` | Table + ContactPlugin |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 卡片/预览 | 按架构 4.2 分流到 detail-yxdt / detail-two / wxVideo |
| 编辑 | 分流到 qw2-create / product-update / wxVideo / source-create，带 `id` |
| ... | AtActionSheet「回收」→ 确认框"确认回收此素材？" → `contents.delete` → 刷新 |
| 不限标签 | `/compon/tag/tag-select-list/index?title=选择素材标签`，emit `openTagSelectList{searchParams:{categoryCode:'MATERIALG_TAG'}}`，回 `finishTagSelectList` |
| 新增素材 | 同首页创建素材，`from=list` |
| 批量 › 编辑标签 | 确认后进标签选择 → 对勾选项逐条 `contents.put({...data, tags:[{...tag, eid:tag.id}]})` |
| 批量 › 回收 | 确认 → `Promise.all(contents.delete)` |
| 上拉/下拉 | pageSize 50 分页；下拉重置 |

- **状态**：showLoading"加载中"；空列表 Empty（40vh）；选类型时前端过滤，若某页过滤后为 0 条自动翻下一页递归；按 id 去重；错误仅 console。
- **原生实现要点**：批量模式由 Table 组件提供，原生自建 `batch-list` 勾选态。
- **重构调整**：类型筛选原为前端过滤 + 递归翻页 → 类型进请求（`metadataKey=scType|typee`、`metadataValue=类型码`），后端不支持两键"或"查询则标**后端补**；批量回收汇总成败条数后再刷新。

### 2.3 添加素材（附件型） · subpages/source/source-qw2-create

- **入口/参数**：select-type-list 系统类型（`type=QW_PYQWA` 等，`from=index/list`）；source-list 编辑（`id`）。读 backInfo `typeDetail`。
- **线框**

```
┌ < 创建素材/编辑素材 ──────────┐  自定义导航
│ [素材] [设置]                 │  AtTabs
├ 基本信息 ─────────────────────┤
│ 标题*  [请输入文案标题      ] │
│ ┌素材简介：描述素材的场景等┐ │
│ └──────────────────────────┘ │
│ 封面   [+]                    │
│ 关联门店            请选择 >  │ ← AI_TSC 隐藏
│ 分组                请选择 >  │ ← AI_TSC 隐藏
│ (特殊企业) 绑定商品 > / 商品分类 > / 创建人昵称 │
├ 内容信息               AI助手 > ┤
│ ┌可发送产品、活动、节日关怀…┐ │ 文本(≤500)
│ [图][视频][链接卡][+]         │ 附件≤9
├ 任务拓展（仅 control_list 有值）┤
│ 文本/图片动态字段              │
└ [ 创建 / 保存 ] ──────────────┘
设置页签：素材标签 › 已选标签/未设置 >
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 标题/简介 | `name`→`title`，`des`→`description` | Input、Textarea |
| 封面 | `cover[0]`→`metadata.cover` | ImageUpload(count 1) |
| 关联门店 | `metadata.shopId/shopName` | 跳门店选择 |
| 分组 | 回显 `catalogs[1]`；保存为 `[类型大组, 分组]` | 跳 group-select-list |
| 内容信息 | `attachments`→`metadata.attachments`(JSON) | Attachment(type=FILE_TYPE_MANAGE) |
| 特殊企业 | `goods`→`metadata.product`(JSON)，`metadata.classify`(1–9)，`createrName`→`metadata.createName` | Picker |
| 素材标签 | `tags[]{…, metadata:{code:'MATERIALG_TAG'}}` | — |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 关联门店 | `/subpages/shop/shop-select-list/index?isBack=true`，emit `openShopSelectList{selectedIds:[shopId]}`，回 `finishShopSelectList` 取首个 |
| 分组 | `/subpages/content/group-select-list/index?choose=true&checkItemId=…&checkItemType=FILE_GROUP_MANAGE`，回 `chooseOver{item}` |
| 绑定商品 | `/subpages/content/content-select-list-source/index`，回 `finishShopSelectList` 或 `handleRemove` |
| AI助手 | `/pages/subpackage/ai-tags/index` |
| 附件 + | 底部浮层：图片（chooseImage→sc/files）、视频（chooseVideo ≤60s→xc 临时素材）、网页/小程序（跳 `/star-maps/pages/task/addItem/index?type=link/miniprogram`，回 `upData`） |
| 附件项 | 图片/视频→预览浮层（可删）；网页/小程序/文本→ActionSheet 修改/删除 |
| 素材标签 | `/compon/tag/tag-select-list/index?title=选择素材标签`（MATERIALG_TAG） |
| 创建/保存 | 校验标题；`contents.post/put`（新建加 `metadata.scType=typeDetail.type`）；成功 toast 2s → `from=index` redirect `source-list?from=index`，否则返回 |

- **状态**：编辑先 `contents.get` 回填；失败 toast"获取详情失败"；提交失败仅 console。
- **原生实现要点**：Attachment 是本模块最复杂的公共件，需原生自建（含两个底部浮层、视频预览）；`TASK_TYPE_WX_GROUPINVITE` 校验分支本页不会命中，可省。

### 2.4 创建素材（内容块型） · subpages/source/source-create

- **入口/参数**：select-type-list（ZSNR_*、CJEWM_DPM 或自定义类型 id，`from`）；source-list 编辑、chitwo-list 编辑（`id`）。
- **线框**

```
┌ < 创建素材 ───────────────────┐
│ [素材] [设置]                 │
├ 基本信息 ─────────────────────┤
│ 标题* [✈图标]  [请输入素材标题] │ 点图标→图标浮层
│ ┌素材简介…─────────────────┐ │
│ 封面 [+]                      │
│ 关联门店          请选择 >    │
│ 分组 (Picker)     请选择 >    │
│ 内容信息          AI助手 >    │
├ 内容块  ───── 块名称/请编辑 > ┤
│ <describe> 文字/大图/小图/视频/位置 │
│ ……可多块……                    │
│ [ 新增内容块 ]                │
└ [ 创建 / 修改 ] ──────────────┘
```

- **区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 图标 | `metadata.logo`（QwSvgLogo 候选） | AtFloatLayout |
| 分组 | `FILE_GROUP_MANAGE` 列表前置"默认分组(default)" | Picker |
| 内容块 | `blockList[i].title` + `blocks` | 原生 describe（hide ADD_FANS） |
| 块名称弹窗 | 输入块名称 | AtModal |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 新增内容块 | 追加 `{title:'',blocks:[]}` |
| 块名称 > | 弹窗编辑，确定写回 |
| 提交 | 标题必填（toast"请输入素材名称"）；`metadata` 合并每块 `metadata[块标题]=JSON(addMediaList(blocks))`、`cover`、`logo`、`blockList`(JSON)；新建另加 `typee=query.type`、`shopId/shopName`（取 formData 顶层，实际为空，见第六节）；成功 → `from=index` redirect source-list，否则返回 |

- **状态**：编辑回填 `metadata.blockList`；原失败 toast 图标为 success。
- **原生实现要点**：describe/previewDescribe 已是原生组件，可直接复用；与 2.3、2.5 合并为 `material-form`（`form=block`）。
- **重构调整**：失败 toast 图标 success → `icon:'none'` + 错误文案；分组 Picker `value` 绑 id 致回显错 → 绑索引；新建 `shopId/shopName` 取顶层被覆盖为空 → 写 `metadata.shopId/shopName`。

### 2.5 选品素材编辑 · subpages/source/source-product-update

- **入口/参数**：source-list/channel-group-list/channel-chi-list 的"编辑"（`id`）。只改不建。
- **线框**

```
┌ < 编辑素材 ───────────────────┐
├ 基本信息 ─────────────────────┤
│ 标题* [            ]          │
│ ┌素材简介…─────────────────┐ │
│ 封面 [+]                      │
│ 绑定商品   商品标题/请选择 >  │
└ [预览]   [保存] ──────────────┘
```

- **区域表**：标题/简介/封面同 2.3；绑定商品显示 `metadata.product.product.productInfo.title`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 绑定商品 | content-select-list-source，回 `finishShopSelectList` 取首个 / `handleRemove` 置空 |
| 保存 | `contents.put`（`metadata.product` JSON）→ toast"保存成功" 1s 后返回 |
| 预览 | 先 put，成功后 `setBackInfo('itm', res.data)` → `source-detail-yxdt?id=` |

- **状态**：回填失败 toast"获取详情失败"。
- **原生实现要点**：并入 `material-form`（`form=product`），仅编辑。
- **重构调整**：无 id 时原会 put 失败 → 无 id 不提供此表单；"预览"原经 `itm` 内存对象 → 带 `id` 进 `material-detail`。频道里"编辑"原无论类型都进本页 → 按素材类型分流到对应 `form`。

### 2.6 视频号素材 · subpages/source/source-wxVideo

- **入口/参数**：source-list 对 `typee=VIDEO_WX_TYPE` 的预览/编辑（`id`）。
- **线框**

```
┌ < 视频号素材 ─────────────────┐
├ 基本信息 ─────────────────────┤
│ 视频号ID* [title 只读]        │
│ ┌视频号链接 description 只读┐ │
└──────────────────────────────┘
```

- **区域表**：`title`→视频号ID、`description`→链接，均 disabled。
- **交互表**：仅返回。
- **状态**：`contents.get` 回填；无保存按钮。
- **原生实现要点**：纯只读，并入 `material-detail`（`view=video`），不再单设表单页。

### 2.7 文案类素材详情 · subpages/source/source-detail-yxdt

- **入口/参数**：`id`（未用），实际读 backInfo `itm`。标题由上一页 `setNavigationBarTitle(title)`。
- **线框**

```
┌──────────────────────────────┐
│ (头像/昵称前2字) 张三          │
│                 创建时间串     │
├──────────────────────────────┤
│ 文本内容……                   │
│ [图][图][图]  九宫格           │
│ [视频]                        │
│ [链接卡: 图 + 标题]           │
└──────────────────────────────┘
```

- **区域表**：`type==='FILE_TYPE_MANAGE'` 时按 text/image/video/link 分组渲染（朋友圈式）；否则逐条渲染含 miniprogram 卡。`creator.avatar/nickName`；时间字段 `createdTimeString`（上一页未写入，恒空）。
- **交互表**：点图片 → `previewImage` 全部图片。
- **状态**：附件为空不渲染正文；无加载态。
- **原生实现要点**：并入 `material-detail`（`view=moments`）。
- **重构调整**：原完全依赖上一页内存 `itm`、时间 `createdTimeString` 恒空 → 只收 `id`，页内 `contents.get(id)` 取数并格式化 `createdTime`；所有 qw2 附件型素材（门店号码/渠道码/文件/模板/AI 等）都走本视图，不再进 2.8 显示空正文。

### 2.8 内容块素材详情 · subpages/source/source-detail-two

- **入口/参数**：`id`；backInfo `itm`（头部信息）与 `CCContent{id}`（分享标题）。
- **线框**

```
┌ < (透明导航,滚动后变白) ──────┐
│ ████ 封面大图 Banner ████     │
│ 标题                          │
│ 描述                          │
│ 张三            2026.12.01 10:00:00 │
├══════════════════════════════┤
│ [块1][块2][块3]  横滑锚点页签 │ ← 滚过后吸顶
│ 块1 标题                      │
│ <previewDescribe>             │
│ 块2 …                         │
└──────────────────────────────┘
```

- **区域表**：封面 `metadata.cover`；标题/描述/作者/时间取 `itm`；页签=`blockList[].title`；正文=块 `blocks`，空时回退 `getMedialist(JSON.parse(metadata[title]))`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 页签 | `pageScrollTo` 到对应块（顶部偏移 状态栏+44+50） |
| 滚动 | 节流 100ms，更新吸顶与当前页签 |
| 右上转发 | `onShareAppMessage {title, imageUrl: metadata.cover}` |
| < | 返回 |

- **状态**：500ms 后测量锚点；无空态。
- **原生实现要点**：`navigationStyle: custom`；吸顶用两份页签（占位+fixed）；`onPageScroll` 节流；并入 `material-detail`（`view=blocks`），头部信息由 `contents.get(id)` 取，不读 `itm` / `CCContent{id}`；类型常量统一用 `source/constants.ts`（不再引旧副本）。

### 2.9 内容库列表 · subpages/source/content-depot-list

- **入口/参数**：首页"企业全部内容库"（无参）或类型行（`type`、`title`）；content-create 提交后 redirect（`from=index`）。
- **线框**

```
┌──────────────────────────────┐
│ 筛选类型[分组]  宫格(内容库分组)│
├──────────────────────────────┤
│ 🔍 搜索   [全部类型˅][不限标签˅]│
│ 现有内容库 N 个               │
│ ┌[封面]──────────────────────┐│
│ │ 标题 [类型]                ││
│ │ 描述                       ││
│ │ 2026.12.01 · 分组名  #标签  ││
│ │ 浏览数 0/viewNumber   [图] ││
│ │ [...]               [编辑] ││
│ └────────────────────────────┘│
│ (+)新增内容库      [批量操作] │
└──────────────────────────────┘
```

- **区域表**：宫格=`CONTENT_GROUP_MANAGE`（先被写死的 6 个"门店运营…产品研发"覆盖，接口返回后替换）；类型=全部类型 + NR_TPK/NR_ZSK + 自定义；卡片 `metadata.cover`、`title`、`JSON(metadata.type).name|title`、`description`、`modifiedTime`、`catalogs[0].name`、`tags`、`metadata.viewNumber`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 卡片 | `setBackInfo('row',row)` → `source-detailXin?id=` |
| 编辑 | `/subpages/content/content-create/index?id=` |
| ... › 删除 | 确认"确认删除此内容库？" → `spaces.delete` |
| 新增内容库 | 同首页创建内容库，`from=list` |
| 批量 › 编辑标签 | 对每条 `spaces.put({...data, tags})`（每勾选一条都会 push 一次标签页，见第六节） |
| 批量 › 回收 | `spaces_batch_delete?ids=` |
| 标签筛选 | tag-select-list（CONTENT_TAG） |

- **状态**：pageSize 10；空 Empty；下拉刷新重置。
- **原生实现要点**：`space-list`；分组宫格：原行为写死 6 个分组 → 重构后直接用接口结果。
- **重构调整**：批量编辑标签原对每条勾选项各开一次标签页 → 只开一次，选完对全部勾选项 `Promise.all(spaces.put)` 并汇总成败。

### 2.10 内容库详情 · subpages/source/source-detailXin

- **入口/参数**：`id`（content-depot-list、content-groupnrk-list 的 onClickBody 未被使用）。
- **线框**

```
┌ ■ 青色头卡 [封面] 标题 类型  [二维码] [...] ┐
│   描述                                    │
├ 页签0 内容库 ─────────────────────────────┤
│ 内容库看板   N 素材数   M 成员数          │
│ 内容库数据 (写死图表)                     │
│ 内容库标签 >  #a #b / 暂无标签            │
│ 最新动态  查看全部 >                      │
├ 页签1 素材 ───────────────────────────────┤
│ 分组宫格 / 现有内容素材 N 个 / 卡片列表 / (+)悬浮 │
├ 页签2 设置 ───────────────────────────────┤
│ [头像×8 管理员/店员] (+)(−)               │
│ 门店成员                    N 人 >        │
│ 内容库分组  分组名/设置内容库内分组… >    │
│ 内容库标签  a、b/设置内容库标签… >        │
└ [内容库][素材][设置] ─────────────────────┘
```

- **区域表**：素材列表=`metadata.contents` 解析并按宫格分组过滤（`catalogs[].id`）；成员=`metadata.wxEmployees`，`wxStaffs` 内的标"管理员"；卡片类型位显示写死"类型字段"+按 `item.type` 找名（通常为空）。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 二维码 | `xc/miniapps/{appId}/qr-codes/unlimit` page=`subpages/connect/connect-detail` query=`id=` → 浮层"内容库码" |
| ... | ActionSheet 编辑→content-create?id；删除→确认→`spaces.delete`→1s 返回 |
| 素材卡片 | 文案 8 类→detail-yxdt，否则 detail-two |
| (+) | source-select-list（见 2.11），回写 `metadata.contents` |
| 成员 (+)/(−) | `wx.qy.selectEnterpriseContact(multi, user)` → `spaces.put` 覆盖 `wxEmployees`、清空 `wxStaffs` |
| 门店成员 | `/subpages/content/content-staff-list/index?id=` |
| 内容库分组 | group-select-list `checkItemType=CONTENT_GROUP_MANAGE&type=edit` → `spaces.put({catalogs:[item]})` |
| 内容库标签 | source-content-select（CONTENT_TAG）→ `spaces.put` 合并旧标签与新标签 |
| 查看全部 | trends-list `targetType=VINCI_SC_SPACE` |

- **状态**：`useDidShow` 刷新详情与动态；素材为空 Empty。
- **原生实现要点**：`space-detail`，复用 info-page 组件（含二维码浮层）；`wx.qy.selectEnterpriseContact` 返回 `result.userList[{id,name}]`，原生直接调用（需先 `wx.qy.login`/checkSession）。
- **重构调整**：成员(+)原为覆盖式重选并清空管理员 → (+) 以现有成员为预选，`wxStaffs = 原管理员 ∩ 新成员`；(−) 原与(+)相同 → 进入勾选移除（同 2.14）；"内容库数据"图表原为占位（指标文案还是"新增商家/商家总数"）→ 接口定前隐藏；卡片类型位原写死"类型字段" → 按素材类型名显示。

### 2.11 选择素材 · subpages/source/source-select-list

- **入口/参数**：source-detailXin（+），`mode=multi&type=FILE_TYPE_MANAGE`（未读取）；eventChannel `openShopSelectList{selectedIds: 已选素材对象数组}`。
- **线框**

```
┌ < 选择素材 ───────────────────┐
│ 🔍 [          ] 搜索          │
│ [封面] 标题 [类型]            │
│        描述：…                │
│ 创建人:张三  时间   [加素材]/[已添加] │
└──────────────────────────────┘
ActionSheet：移除后，该素材将不会展示 / 移除内素材
```

- **区域表**：`contents.getList({type:'FILE_TYPE_MANAGE', titleLike, pageSize:20})`；类型名同 2.2 规则。
- **交互表**：加素材→emit `finishShopSelectList{selectedShopList:全量}`（不返回）；已添加→ActionSheet→emit `onHandleRemove{selectRemoveItem, selectRemoveList}`；搜索按钮重查；触底翻页。
- **状态**：loading；无空态。
- **原生实现要点**：并入通用 `picker`（`kind=material`）；保留"每点一次即时回传、父页即时写库"，事件统一为 `picked{added,removed,items}`。

### 2.12 内容库标签选择 · subpages/source/source-content-select

- **入口/参数**：source-detailXin，`type=CONTENT_TAG`；eventChannel `openTagSelectList{searchParams:{categoryCode}, selectedTagList}`。
- **线框**

```
┌ < 选择标签             [完成] ┐
│ 已选: [a][b] / 暂无已选择标签  │
│ 分类A                          │
│  [t1][t2][t3]                  │
│ 分类B …                        │
└──────────────────────────────┘
```

- **区域表**：`tags-sc.getAll({type:categoryCode})` 按 `catalogs[0]` 分组（`source=third` 时按 `category`）。
- **交互表**：点标签切换选中（青底白字）；完成→emit `finishTagSelectList(selected)` 并返回。
- **状态**：无。
- **原生实现要点**：与他模块 `compon/tag/tag-select-list` 功能相同 → 不单独重做，统一用 01 公共标签选择页（`categoryCode=CONTENT_TAG`）。

### 2.13 创建内容库 · subpages/content/content-create

- **入口/参数**：select-type-list（`from=index/list`，`type=<类型 id>`；backInfo `typeDetail`）；depot-list/detailXin 编辑（`id`）。
- **线框**

```
┌ < 创建内容库/编辑内容库 ──────┐
│ [内容库] [设置]               │
├ 基本信息 ─────────────────────┤
│ 标题* [✈] [请输入内容库标题]  │
│ ┌内容库简介…───────────────┐ │
│ 封面 [+]                      │
│ 分组                请选择 >  │
├ 设置页签 ─────────────────────┤
│ [头像×8 管理员/店员](+)(−)     │
│ 门店成员            N 人 >    │
│ 内容库标签 a-b  设置内容库标签… > │
└ [ 保存 ] ─────────────────────┘
```

- **区域表**：新建 `metadata.type=JSON{id,title,type}`(typeDetail)、`logo`、`viewNumber:1`；`catalogs=[{id:catalogsId‖'default', name:‖'未分类'}]`；`creator=getStaffInfo()`；`metadata.wxEmployees/wxStaffs` JSON。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 分组 | group-select-list `checkItemType=CONTENT_GROUP_MANAGE&type=create`（可"不选择分组"） |
| 成员 (+)/(−) | `selectEnterpriseContact` 写 `wxEmployees`、清空 `wxStaffs` |
| 门店成员 | `content-staff-list?staffList=JSON&employeesList=JSON`，回 `onBack{data}` |
| 内容库标签 | tag-select-list（CONTENT_TAG） |
| 保存 | 标题必填；`spaces.post/put`；编辑→返回；新建 `from=index` → redirect `content-depot-list?from=index`，否则返回 |

- **状态**：编辑回填 `spaces.get`。
- **原生实现要点**：`space-form`；导航标题原 config 为"创建任务" → 按 `id` 设"创建内容库/编辑内容库"；成员(+)/(−)同 2.10 重构做法。

### 2.14 门店成员 · subpages/content/content-staff-list

- **入口/参数**：detailXin（`id`，直接写库）或 content-create（`staffList`/`employeesList` JSON，本地编辑后回传）。
- **线框**

```
┌ < 门店成员                [...] ┐
│ (○)[头像] 张三 @管理员 设为管理 [开关] │
│ (○)[头像] 李四 @店员   设为管理 [开关] │
└ 删除态: [取消] [确认移除] ────┘
ActionSheet: 新增成员 / 删除成员
```

- **区域表**：列表=`metadata.wxEmployees`；`wxStaffs` 含者显示"@管理员"(绿)否则"@店员"(橙)。
- **交互表**：开关→增删 `wxStaffs`（有 id 时 `spaces.put`）；新增成员→企微选人覆盖；删除成员→勾选→确认移除；返回（无 id 时 emit `onBack{data}`）。
- **状态**：空 Empty。
- **原生实现要点**：`staff-list`；无 id 时用 eventChannel 回传 `{wxEmployees,wxStaffs}`。
- **重构调整**："确认移除"原读顶层 `shopInfo.wxStaffs` 抛错 → 读解析后的 `metadata.wxStaffs`，被移除者同时从 `wxEmployees` 与 `wxStaffs` 去掉。

### 2.15 分组单选 · subpages/content/group-select-list

- **入口/参数**：`choose=true`、`checkItemId` 当前选中、`checkItemType` catalog 类型、`type=edit/create`。
- **线框**

```
┌ 分组列表 ─────────────────────┐
│ [图] 分组A                 ✓ │
│ [图] 分组B                    │
│ 不选择分组  (type≠edit 时)    │
└──────────────────────────────┘
```

- **区域表**：`catalogs.getList({type:checkItemType})`。
- **交互表**：点项→emit `chooseOver{item}`→返回；"不选择分组"回传 `item:''`。
- **状态**：loading；空 Empty。
- **原生实现要点**：并入通用 `picker`（`kind=group`、`mode=single`、`catalogType=`）；"不选择分组"原回传空串 → 回传 `null`；10+ 个他模块调用方改调 `picker`。

### 2.16 内容库分组 · subpages/content/content-groupnrk-list

- **入口/参数**：首页管理"内容库分组管理"`type=CONTENT_GROUP_MANAGE`；level1 点分组 → 自身 `pid&level=2&name&type`。
- **线框**

```
level1                         level2 (pid)
┌──────────────────────┐      ┌──────────────────────┐
│ [图] 分组A        >  │      │ 关联内容              │
│ [图] 分组B        >  │      │ [封面] 标题 [类型]    │
│                      │      │        描述：…   (☐) │
│                      │      │ 修改时间              │
│ [添加分组]           │      │ [添加内容库][更多管理]│
└──────────────────────┘      └──────────────────────┘
```

- **区域表**：level1 `catalogs.getList({type:'CONTENT_GROUP_MANAGE', sort:['desc']})`；level2 `spaces.getList({catalogId:pid})` + `catalogs.get(pid)`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 添加分组 | 弹窗输入 → `catalogs.post({name,type:'CONTENT_GROUP_MANAGE'})` |
| 添加内容库 | content-select-listnrk，回 `finishShopSelectList` → 逐个 `spaces.put({...,catalogs:[catalogInfo]})`；`onHandleRemove` → `spaces/{id}/catalogs/{cid}` DELETE |
| 更多管理 | 编辑当前分组（`catalogs.put` name）/ 移除内容库（进入勾选态 → 移除）/ 删除该分组（`catalogs.delete` → 返回） |
| 卡片 | 误跳 `/subpages/equipment/equipment-info/index?id=`（见第六节） |

- **状态**：loading；pid 下为空 Empty。
- **原生实现要点**：与 2.17、2.29、2.30 同模板，合并为 `group-manage`（`kind=space`）。
- **重构调整**：二级卡片原误跳设备详情 `equipment-info` → 跳内容库详情 `space-detail?id=`。

### 2.17 素材分组 · subpages/content/content-groupsc-list

- **入口/参数**：首页管理"素材分组管理"`type=CONTENT_GROUPB_MANAGE`（实际按 FILE_GROUP_MANAGE 处理）；下级强制 `type=FILE_GROUP_MANAGE`。
- **线框**：同 2.16；level2 卡片多"创建人"行，按钮"添加素材"。
- **区域表**：level1 `FILE_GROUP_MANAGE`；level2 `contents.getList({catalogId:pid})`（不分页，固定首页）；类型名同 2.2。
- **交互表**：添加素材→content-select-listsc，回调后 `contents.put` 把分组 catalog **追加**到素材 `catalogs`；移除→过滤 `catalogs` 后 put；卡片→文案类 detail-yxdt / 其余 detail-two；其余同 2.16。
- **状态**：同 2.16。
- **原生实现要点**：`group-manage`（`kind=material`）；标题按 kind 设"素材分组"或分组名。
- **重构调整**：二级素材列表原不分页 → 分页 20 条触底加载。

### 2.18 选择内容库 · subpages/content/content-select-listnrk

- **入口/参数**：groupnrk level2；`mode=multi&type=CONTENT_GROUP_MANAGE`；eventChannel `openShopSelectList{selectedIds:对象数组, catalog}`。
- **线框**：同 2.11，标题"选择内容库"，按钮"加内容库/已添加"，ActionSheet"移除内容库"。
- **区域表**：`spaces.getList({titleLike, pageSize:20})`；类型=`JSON(metadata.type).name|title`。
- **交互表**：同 2.11（移除只回 `selectRemoveItem`）。
- **状态/原生实现要点**：同 2.11，并入 `picker`（`kind=space`）。

### 2.19 选择素材（分组用） · subpages/content/content-select-listsc

- **入口/参数**：groupsc level2、70 设备分组；`mode=multi&type=FILE_GROUP_MANAGE`。
- **线框/区域/交互/状态**：与 2.11 source-select-list 代码几乎逐行一致（`contents.getList type=FILE_TYPE_MANAGE`）。
- **原生实现要点**：并入 `picker`（`kind=material`），70 设备分组调用方改调 `picker`。

### 2.20 通用选择 · subpages/content/content-select-list

- **入口/参数**：他模块 role-list（`type=CONTENT_CHANNEL_MANAGE`）、task-risk-list（`Task_Risk_MANAGE/Task_PROIO_MANAGE`）；`mode=single/multi`。
- **线框**

```
┌ < 选择素材 ───────────────────┐
│ 🔍 搜索                        │
│ ☐ [封面] 标题 / 描述  (multi)  │
│ ○ 标题               (single) │
└ [去创建] [确认] ──────────────┘
```

- **区域表**：仅 `type==='FILE_TYPE_MANAGE'` 时请求 `contents.getList({nameLike,…})`，其它 type 列表恒空。
- **交互表**：确认→emit `finishShopSelectList{selectedIdList, selectedShopList}`→返回；去创建→`BasicTypeForm` + `select-type-list?type=FILE_TYPE_MANAGE`。
- **状态**：无空态。
- **原生实现要点**：并入 `picker`。
- **重构调整**：原只在 `type=FILE_TYPE_MANAGE` 时取数、他模块传入的 type 恒空 → `picker` 按 `kind` 取数：素材走 `contents`，`CONTENT_CHANNEL_MANAGE`/`Task_Risk_MANAGE`/`Task_PROIO_MANAGE` 等走 `catalogs.getList({type})`；40/50 调用方改传 `kind=catalog&catalogType=`。

### 2.21 频道选素材 · subpages/content/content-select-list-two

- **入口/参数**：channel-group-list / chi-list / chitwo-list"添加内容"；`mode=multi&type=FILE_TYPE_MANAGE`。
- **线框**：同 2.11，标题"选择内容"。
- **区域表**：`contents.getList({type:'FILE_TYPE_MANAGE', notMetadataKey:'typee', notMetadataValue:'SHOP_WX_TYPE', titleLike})`。
- **交互表**：同 2.11（父页做 catalogs 追加/移除）。
- **状态/原生实现要点**：并入 `picker`（`kind=material&exclude=SHOP_WX_TYPE`）。

### 2.22 频道选商品 · subpages/content/content-select-listsp-two

- **入口/参数**：父频道 `pdId` 在商品白名单时；backInfo `it`（父频道）、`catalogInfo`（当前频道 catalog）。
- **线框**

```
┌ < 选择商品 ───────────────────┐
│ [推广选品][联盟选品][小店选品] │ ProductTabs
│ 🔍 搜索                        │
│ [主图] 商品标题                │
│        ¥售价  库存 N  [添加]/[已添加] │
└──────────────────────────────┘
```

- **区域表**：推广/联盟=`league.get_promote_product_list(planType 2/1)`；小店=`ec/wx80ff0324af4db82e/product/list`；已添加判断=频道下选品素材 `metadata.product.productId`。
- **交互表**：添加→查/建 `SHOP_WX_TYPE` 素材并追加频道 catalog，emit `finishShopSelectList`；已添加→移除（过滤 catalogs 后 put）。
- **状态**：loading；nextKey 分页。
- **原生实现要点**：与 2.23 合并为 `product-picker`（`mode=channel`）。
- **重构调整**：原在子页内写库、与其它选择页不一致 → 子页只回传 `picked`，由频道页统一"查/建 SHOP_WX_TYPE 素材 + 追加频道 catalog"；父频道/当前频道原经 `it`/`catalogInfo` 内存传 → query `channelId`、`pdId`。

### 2.23 选择绑定商品 · subpages/content/content-select-list-source

- **入口/参数**：qw2-create（特殊企业）、product-update；eventChannel `openShopSelectList{selectedIds:[productId]}`。
- **线框**：同 2.22（页签来自 consts：推广选品、联盟选品，指定企业另有小店选品）。
- **区域表**：`league.get_promote_product_list`，appid 按企业映射（默认 `wx07af89e138a0a424`）；售价 `skus[0].salePrice/100`、库存 `skus[0].stockNum`、主图 `headImgs[0]`。
- **交互表**：添加→emit `finishShopSelectList{selectedShopList:[item]}`；已添加→emit `handleRemove`。
- **状态**：loading；自有/合作各自分页。
- **原生实现要点**：并入 `product-picker`（`mode=bind`）；企业 → appid / 页签映射集中到配置，不写在页面里。

### 2.24 频道列表 · subpages/channel/channel-two-list

- **入口/参数**：首页"企业全部频道数"、channel-create 提交后 redirect（`from=index`）；无有效参数（level=1）。
- **线框**

```
┌ 频道列表 ─────────────────────┐
│ 飞冰星图                       │ ← 频道分组名
│ [图] 热销商品 [系统]        > │
│      飞冰星图-广场-星图选品…   │
│ …                             │
│ 未分组                         │
│ [图] 自建频道               > │
│      描述                      │
└ [ 添加频道 ] ─────────────────┘
```

- **区域表**：分组=`catalogs.getList({type:'CHANNEL_GROUPING_MANAGE'})`，组内频道=解析组 `metadata` 各值；未分组=`CONTENT_CHANNEL_MANAGE` 且 `level===1` 且不在任何组；"系统"角标=`pdId` ∈ 11 个白名单。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 组内频道 | 视频频道 3 个 pdId → toast"视频频道暂不支持查看分组内容"；否则 `setBackInfo('itm',频道)`、`setBackInfo('group',组)` → `channel-group-list?pid=&level=2&name=&type=FILE_TYPE_MANAGE` |
| 未分组频道 | `setBackInfo('itm')` → 同上 |
| 添加频道 | `channel-create?from=list` |
| 两类均空 | 自动初始化"飞冰星图"13 个系统频道（架构 4.5） |

- **状态**：无 loading；`useDidShow` 刷新。
- **原生实现要点**：`channel-list`。
- **重构调整**：系统频道初始化原仅靠"两类都为空"判断、并发进入会重复写 → 初始化前加本地锁并在写前再查一次；建议**后端补**幂等初始化接口，前端只调一次。

### 2.25 创建频道 / 修改频道 · subpages/channel/channel-create · channel-update

- **入口/参数**：create：首页（`from=index`）、two-list（`from=list`）、`type` 可覆盖 catalog 类型；update：channel-group-list 更多管理（`id`、`zt=edit`）。
- **线框**

```
┌ < 创建频道/修改频道 ──────────┐
├ 基本信息 ─────────────────────┤
│ 标题* [✈] [请输入频道标题]    │
│ ┌频道简介：描述频道的场景概要┐ │
│ 设置封面 [+]                  │
│ 设置频道ID [请输入频道ID]      │ → metadata.pdId
└ [ 创建 / 保存 ] ──────────────┘
```

- **区域表**：`name`、`description`、`metadata.cover`、`metadata.logo`、`metadata.pdId=name2`、`metadata.creator=JSON(getStaffInfo())`、`metadata.spacesList`（绑定内容库已注释，恒为 `[{}]`）。设置页签（成员/标签）被注释不可达。
- **交互表**：create→`catalogs.post({type: query.type‖'CONTENT_CHANNEL_MANAGE'})`，成功→`from=index` redirect two-list?from=index，否则返回；update→`catalogs.getList({id})` 回填，`pdId` 为系统频道时 toast"该频道为系统频道，不可被删除"并阻止，`catalogs.put` 后 `navigateBack({delta:2})`。
- **状态**：标题必填 toast。
- **原生实现要点**：两页合并为 `channel-form`，按 `id` 区分新建/编辑；保存后 `navigateBack`（原 `delta:2`）改为回到频道详情并刷新。
- **重构调整**：系统频道保存时原 toast"不可被删除"并阻止 → 系统频道"编辑当前频道"入口直接不显示（`pdId` 只读），文案改"系统频道不可修改"；`spacesList` 恒 `[{}]` → 不写。

### 2.26 频道详情 · subpages/channel/channel-group-list

- **入口/参数**：two-list；`pid` 频道 id、`level=2`、`name`、`type=FILE_TYPE_MANAGE`；backInfo `itm`（频道）、`group`（所属分组）。
- **线框**

```
┌ 频道名 ───────────────────────┐
│ 子频道                         │
│ [图] 子频道A                > │
│ 关联内容                       │
│ [封面] 标题                    │
│        描述：…            (☐) │
│ 创建人：张三     时间          │
│ [预览]                 [编辑] │
└ [添加子频道][添加内容][更多管理] ┘
```

- **区域表**：子频道=`catalogs.getList({type:'FILE_TYPE_MANAGE', parentId:pid})`；内容=`contents.getList({catalogId:pid})`；标题=`catalogs.get(pid).name`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 子频道 | `channel-chi-list?pid=&level=3&name=&cover=&type=FILE_TYPE_MANAGE&pdIdItem=父pdId` |
| 内容卡片 | 写 `itm`(带 pdId) → `source-detail-two?id=` |
| 编辑 | `source-product-update?id=`（无论素材类型） |
| 添加子频道 | 弹窗：名称 + 封面 → `catalogs.post({level:2,parentId:pid,type:'FILE_TYPE_MANAGE',metadata:{cover}})` |
| 添加内容 | 商品频道→listsp-two；否则→list-two（架构 4.4） |
| 更多管理 | 编辑当前频道→channel-update；移除内容→勾选态；删除该频道→系统频道拦截，否则先删分组 metadata 中该频道再 `catalogs.delete` |

- **状态**：loading"加载中"；子频道与内容皆空 → Empty；失败 toast"加载失败"。
- **原生实现要点**：与 2.27、2.28 合并为 `channel-node`（`level=`）。
- **重构调整**：内容卡片原一律进 detail-two、编辑一律进 product-update → 都按素材类型分流（同 2.2）；父频道/所属分组原经 `itm`/`group` 内存传 → query `id`，页内取频道并查所在分组。

### 2.27 子频道 · subpages/channel/channel-chi-list

- **入口/参数**：channel-group-list / chitwo-list；`pid`、`level`、`name`、`cover`、`pdIdItem`。
- **线框**：同 2.26，小节为"分组"（level 3 的 `FILE_TYPE_MANAGE` 子目录）+"关联内容"；按钮"添加分组/添加内容/更多管理"。
- **区域表**：分组=`catalogs.getList({type:'FILE_TYPE_MANAGE', parentId:pid})`；内容同 2.26。
- **交互表**：分组项→`channel-chitwo-list?pid=&level+1&name=&type=FILE_TYPE_MANAGE`；添加分组→`catalogs.post({level:3,parentId:pid,type:'FILE_TYPE_MANAGE'})`；编辑当前（名称+封面）→`catalogs.put`；删除→确认"请确认是否要删除该子频道"；添加内容按 `pdIdItem` 分流；内容卡片→detail-two；编辑→product-update。
- **状态/原生实现要点**：同 2.26。

### 2.28 子频道分组 · subpages/channel/channel-chitwo-list

- **入口/参数**：channel-chi-list；`pid`、`level`、`name`。
- **线框**：同 2.27，标题"子频道分组"。
- **区域表**：下级分组同 2.27；关联内容卡片（含预览/编辑）。
- **交互表**：下级分组→回到 `channel-chi-list`（递归）；添加内容→list-two（不分流商品）；内容卡片→detail-two（`gotoDetailTwo`）；编辑→`source-create?id=`；其余同 2.27。
- **状态/原生实现要点**：并入 `channel-node`。
- **重构调整**：chi ⇄ chitwo 原无限递归 `navigateTo`、会撞 10 层页面栈 → `channel-node` 页内下钻（顶部面包屑，返回逐级回退），不再新开页；编辑原写死进 `source-create` → 按素材类型分流。

### 2.29 频道分组管理 · subpages/channel/channel-new-list

- **入口/参数**：首页管理"频道分组管理"`type=CHANNEL_GROUPING_MANAGE`。
- **线框**

```
┌ 频道分组 ─────────────────────┐
│ [图] 飞冰星图               > │
│ [图] 分组B                  > │
└ [ 添加分组 ] ─────────────────┘
```

- **区域表**：`catalogs.getList({type:'CHANNEL_GROUPING_MANAGE', sort:['desc']})`。
- **交互表**：分组→`channel-grouping-list?pid=&level=2&name=&type=CHANNEL_GROUPING_MANAGE`；添加分组→`catalogs.post({type:'CHANNEL_GROUPING_MANAGE'})`。
- **状态**：三类皆空 → Empty。
- **原生实现要点**：并入 `group-manage`（`kind=channel` 一级）。
- **重构调整**：level2 分支原"移除"调 `contents.delete` 删素材本体（当前不可达）→ 不再保留此分支。

### 2.30 频道分组详情 · subpages/channel/channel-grouping-list

- **入口/参数**：channel-new-list；`pid`、`level=2`、`name`、`type=CHANNEL_GROUPING_MANAGE`。
- **线框**

```
┌ 分组名 ───────────────────────┐
│ 关联频道                       │
│ [封面] 频道名                  │
│        描述 …            (☐)  │
└ [添加频道][更多管理] ─────────┘
```

- **区域表**：`catalogs.getList({id:pid})` 取分组，解析其 `metadata` 得频道列表。
- **交互表**：添加频道→channelgrouping-select-list，回 `finishShopSelectList` → `catalogs.put(分组, metadata[频道id]=JSON(频道))`；回 `handleRemove` → 按剩余列表重写；更多管理→编辑当前分组 / 移除频道（勾选后从 metadata 删除）/ 删除该分组。
- **状态**：空 Empty。
- **原生实现要点**：并入 `group-manage`（`kind=channel` 二级）；关系写在分组 metadata 上，删除频道时须同步（2.26 已做）。

### 2.31 选择频道 · subpages/channel/channelgrouping-select-list

- **入口/参数**：channel-grouping-list；`mode=multi&type=CHANNEL_GROUPING_MANAGE`。
- **线框**：同 2.11，按钮"加频道/已添加"，ActionSheet"移除后，该频道将不会展示"。
- **区域表**：`catalogs.getList({type:'CONTENT_CHANNEL_MANAGE', …})`。
- **交互表**：加频道→emit `finishShopSelectList`；移除→emit `handleRemove`。
- **状态/原生实现要点**：并入 `picker`（`kind=channel`）。

### 2.32 他模块共用的选择类型页（参考）

`compon/list/select-type-list` 不属本模块，但素材/内容库创建必经：按组展示类型宫格（系统组右上"系统"角标），`disabled` 项 toast"该类型待开放"，无路径 toast"未配置路径信息"。原生重构归 01 公共组件。

## 三 · 关键状态与流程

{cols: 26% auto}

| 状态/流程 | 说明 |
|---|---|
| `from` 回跳 | qw2/create/content-create/channel-create 新建成功后 `from=index` 用 `redirectTo` 到对应列表（替换表单页），否则 `navigateBack` |
| 选择器即时回传 | source-select-list / listnrk / listsc / list-two / channelgrouping-select-list 每次"加"都回传全量列表，父页立即写库；页面本身不提供"确认"。重构：统一 `picker`，事件 `picked{added,removed,items}` 经 eventChannel |
| 递归层级 | groupnrk/groupsc 仅两级；频道 chi ⇄ chitwo 原无限递归开新页。重构：`channel-node` 页内下钻 + 面包屑，不受 10 层页面栈限制 |
| 批量模式 | Table 的"批量操作"切换勾选态，底栏换成"编辑标签/回收/取消编辑" |
| 刷新时机 | 绝大多数页 `onShow` 重拉；写操作后原常 `setTimeout 1000` 再刷新。重构：await 写操作成功后立即刷新 |
| 页间传参 | 原 `setBackInfo/getBackInfo` 内存对象（`itm`、`typeDetail`、`group`、`it`、`catalogInfo`、`row`…）。重构：只传 `id` 等 query，回传一律 eventChannel |

## 四 · 公共与领域

{cols: 26% auto}

| 公共 | 领域 |
|---|---|
| InfoPage、Table、Filter、CustomGridChecked、ImageUpload、Attachment、describe/previewDescribe、ContactPlugin、选择页模板、分组管理模板 | 25 个素材类型码与分流表、内容库 `metadata.contents` 双层 JSON、频道 `pdId` 白名单与商品白名单、频道分组 metadata 关系、系统频道初始化清单、特殊企业字段 |

**重构合并方案（32 → 14 个原生页）**：逐页对应见台账第一节；分流规则抽成 `routeForContent(item)`，列表、内容库、频道共用。

## 五 · 原型与代码的对应

{cols: 30% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 门户四页签 | subpages/source/index.tsx | 统计部分写死 |
| 素材类型枚举 | subpages/source/constants.ts（content/constants.ts 为旧副本，detail-two 引用旧副本） | 两份不一致：旧副本场景二维码/文件/模板无 url、无"选品" |
| 附件编辑 | taro-base/pages/task/add/components/attachment | 可用 |
| 内容块编辑/预览 | taro-base/nativeComponents/describe、previewDescribe | 原生，可复用 |
| 频道初始化 | channel-two-list `initializationChannel` | 可用 |
| 分组管理 ×5 | content-groupnrk/groupsc、channel-new/grouping、channel-two(level2 分支不可达) | 拷贝代码 |
| 选择页 ×7 | content-select-*、source-select-list、channelgrouping-select-list | 拷贝代码 |

## 六 · 与实际运行的差距

本节基于源码；尚未与企业微信真机截图逐页核对。按重构原则，源码缺陷不再问"照搬还是修"，统一写成"原行为 → 重构后行为"（细节见第二节各页「重构调整」）。

{cols: 18% 40% auto}

| 页面 | 原行为 | 重构后行为 |
|---|---|---|
| 门户 | "本月新增""活跃客户数"恒 0，图表写死，日期"自定义"无弹层（`chartOption`、`timeLayoutVisible` 未渲染） | 标"原为占位"：接口定前隐藏对应数字与图表（接哪个见七）；"自定义"用日历浮层 |
| 内容库详情 | "内容库数据"图表写死 `[1,2,4,7,1,0,9]`，指标文案"新增商家/商家总数"（`optionGroup`） | 原为占位：接口定前隐藏；指标改内容库口径 |
| 内容库详情 / 创建 | 成员"(−)"与"(+)"同为覆盖式重选，且清空全部管理员 `wxStaffs`（`onAddStaff`） | (+) 以现有成员预选，`wxStaffs = 原管理员 ∩ 新成员`；(−) 进入勾选移除 |
| 门店成员 | "确认移除"读顶层 `shopInfo.wxStaffs`（undefined）抛错（`onClickDelete`） | 读 `metadata.wxStaffs`；同时从 `wxEmployees`、`wxStaffs` 去掉 |
| 内容库分组 | 二级卡片点击跳设备详情 `equipment-info`（groupnrk L389） | 跳内容库详情 `space-detail?id=` |
| 频道列表 / 频道分组管理 | level2"移除"调 `contents.delete`，删的是素材本体（`changeShopTag`；该分支当前不可达） | 移除只解除频道关联：素材 `catalogs` 去掉该频道后 `contents.put`（同 channel-group-list 现有写法，无需后端新接口）；合并后不保留该分支 |
| 创建素材（内容块） | 新建 `shopId/shopName` 取 formData 顶层，被覆盖为 undefined（`submit`）；失败 toast 图标为 success；分组 Picker `value` 绑 id | 写 `metadata.shopId/shopName`；失败 `icon:'none'`；Picker 绑索引 |
| 文案类详情 | 时间 `createdTimeString` 上一页未写入恒空；数据全靠内存 `itm` | 只收 `id`，页内 `contents.get` 并格式化 `createdTime` |
| 素材列表分流 | qw2 非文案类（门店号码/渠道码/文件/模板/AI）预览进 detail-two，无 blockList 正文为空 | `routeForContent`：qw2 附件型一律 `view=moments`，内容块型 `view=blocks`，视频号 `view=video` |
| 通用选择 | 他模块（40 role-list、50 task-risk-list）传入的 type 下列表恒空（`getShopList`） | `picker` 按 `kind` 取数，catalog 类走 `catalogs.getList({type})`；调用方改路由 |
| 内容库列表 | 批量编辑标签对每条勾选项各开一次标签页（`edittags`） | 只开一次，结果批量写入并汇总成败 |
| 修改频道 | 系统频道保存被拦截，文案却是"不可被删除"（`sub`） | 系统频道不显示编辑入口，文案"系统频道不可修改" |
| 素材列表 | 类型筛选前端过滤 + 递归翻页 | 类型进请求；后端不支持则标后端补 |
| 频道节点 | chi ⇄ chitwo 无限 `navigateTo`，会撞 10 层页面栈 | `channel-node` 页内下钻 + 面包屑 |
| 频道列表 | 系统频道初始化无防重，并发进入重复写 | 本地锁 + 写前复查；建议后端补幂等初始化接口 |

## 七 · 待确认与规划

只列产品 / 业务口径；技术缺陷已在第六节给出重构后行为。

- [[待确认: 门户三处"本月新增"、频道"活跃客户数"、三张折线图及内容库详情"内容库数据"图表原为占位，各接哪个统计接口？建议默认：接口定前隐藏，只保留可由列表 `total` 得到的总数。]]
- [[待确认: 视频号素材（VIDEO_WX_TYPE）本仓库无创建入口，是否要在"创建一个素材"里新增？建议默认：不新增，只保留查看。]]
- [[规划: 真机截图核对门户、内容库详情、频道列表三处配色与布局（本次未取得运行截图）。]]
- [[规划: 附件里的"网页/小程序"编辑原跳 `star-maps/pages/task/addItem`，重构在 `attachment-editor` 内用底部浮层录入，不再跨模块跳页；字段以 addItem 现有表单为准。]]
