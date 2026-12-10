---
title: 互联 · 联盟 · 上下游 原型
subtitle: 模块 20 · 前缀 ic · 逐页界面与交互 · 新版可达 26 个界面（1 内嵌组件 + 25 路由）· 每节重构调整（原行为 → 重构后行为）· 重构后 21 个原生页 + 1 个 Tab 组件
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/space/index.tsx, src/pages/space/Components/Alliance/index.tsx, src/pages/index/index.module.scss, src/subpages/union/union-add/index.tsx, src/subpages/union/union-add/index.module.scss, src/subpages/connect/connect-detail/index.tsx, src/subpages/connect/connect-edit/index.tsx, src/subpages/connect/connect-introduce/index.tsx, src/subpages/connect/connect-data-radar/index.tsx, src/subpages/connect/connect-partners-list/index.tsx, src/subpages/connect/connect-customer-list/index.tsx, src/subpages/connect/connect-apply-list/index.tsx, src/subpages/connect/connect-partners-school/index.tsx, src/subpages/connect/connect-market/index.tsx, src/subpages/connect/connect-report-list/index.tsx, src/subpages/connect/connect-report-edit/index.tsx, src/subpages/connect/connect-investment/index.tsx, src/subpages/connect/connect-plan/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/stream-list/index.tsx, src/subpages/stream/stream-detail/index.tsx, src/subpages/stream/stream-add/index.tsx, src/subpages/stream/group-select-list/index.tsx, src/subpages/stream/stream-group-list/index.tsx, src/subpages/stream/template-select-list/index.tsx, src/subpages/stream/stream-seller-list/index.tsx, src/subpages/stream/stream-seller-detail/index.tsx, src/subpages/stream/pos-add/index.tsx, src/subpages/stream/template-group-list-merchant/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/AtTab/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— TabBar「互联」（ADMIN）→ 内嵌组件；管理 ›「组织和协同 › 上下游」（ADMIN）→ `subpages/stream/index`；首页合作计划卡 / 首启弹窗 / 小程序码 → `subpages/connect/*`。
> **② 主屏长什么样** —— 互联：白色固定头三 tab（合作广场/联盟/企业主页），合作广场上半是五张联盟入口卡、下半是类型 tab + 联盟卡流；上下游：InfoPage 橙色头 + 底部三 tab（上下游/商家/管理）。
> **③ 关键操作** —— 建联盟（union-add）· 申请加入/审核合作计划 · 建上下游、挂商家、管分组。
> **④ 公共与领域** —— 公共：InfoPage、Filter、Table、标签/类型选择页、contactPlugin、企微选人；领域：Alliance 卡、合作计划功能格、上下游/商家卡。
> **⑤ 重构口径** —— 旧代码即需求：每节线框/区域/交互描述**原界面行为**，节末「重构调整」写"原行为 → 重构后行为"（联盟入口卡独立、回传统一 eventChannel `picked`、选择已有商户/商家分组/pos-add 标签修正、占位标注）；合并方案在第四节，运行差距在第六节。

## 一 · 入口与位置

{cols: 26% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| TabBar「互联」 | `page-tabBar` 内渲染 `pages/space` 组件 | 企微 + `position==='ADMIN'`；`manager-version=newVersion` 才走本文所述分支 |
| 合作广场 五张联盟卡 | `/subpages/union/union-add/index?type=&typeName=` | 同上 |
| 企业主页「查看详情」 | `/subpages/customer/seller-detail/index?id=wwa0eca081a49d28e9` | 写死 |
| 管理 › 组织和协同 › 上下游 | `/subpages/stream/index` | ADMIN，newList |
| 首页合作计划卡「已签约 >」 | `/subpages/connect/connect-detail/index?id=` | 首页 ADMIN 区块（10 模块） |
| 首页首启弹窗「前去创建计划任务」 | `/subpages/connect/connect-edit/index?type=WECHAT_MOMENTS&init=true`（原 redirectTo；重构 navigateTo、不传 type） | `seller.metadata.initApp` 无本 appId |
| 邀请小程序码 / 上下游海报码 | `connect-detail?scene=` 或 `?id=` | 扫码 |

## 二 · 主屏

### 2.1 互联 · 内嵌组件 `pages/space/index`（挂在 `/pages/page-tabBar/index?key=space`）

- **入口/参数**：自绘 TabBar 第二项「互联」，仅 `getStaffPosition() === 'ADMIN'` 可见（`page-tabBar` 的 `root: ['ADMIN']`）。组件内嵌，无 query。挂载时若 `manager-version === 'newVersion'` 调 `setNavigationBarColor({frontColor:'#ffffff', backgroundColor:'#13c2c2'})`。
- **线框**：

```
┌──────────────────────────────────────┐ ← 固定头 .pageHead（白底，padding-top 5vh，阴影）
│ [合作广场]  [ 联盟 ]  [企业主页]      │   AtTabs topCurrent
├──────────────────────────────────────┤ ← 内容 marginTop: calc(10vh + 24rpx)
│ ══ topCurrent=0 合作广场 ══            │
│ ┌──────────┐┌──────────────────────┐ │
│ │ 星图联盟 ││ 换量联盟  私域流量换量 │ │  五张联盟入口卡（左大右二）
│ │ 达人探店 │├──────────────────────┤ │
│ │ 机构合作 ││ 城市联盟  城市业务拓展 │ │
│ └──────────┘└──────────────────────┘ │
│ ┌────────────────┐┌────────────────┐ │
│ │抖音联盟 抖音推广││采购联盟 集采合作│ │
│ └────────────────┘└────────────────┘ │
│ [星图][换量][城市][抖音][采购] ← AtTabs select（滚动）│
│ ┌ Alliance 卡 ──────────────────────┐ │
│ │ [封面 metadata.logo widthFix]      │ │
│ │ [类型徽标] name                    │ │
│ │ 招募要求：brief                    │ │
│ │ ⏰ createdTime  创建人：<通讯录名>  │ │
│ │ [tag][tag]           企业数 N  ◔   │ │
│ └────────────────────────────────────┘ │
│ （空：Empty 40vh）                      │
│ ══ topCurrent=1 联盟 ══                │
│ (我发起的)(我参与的)  ← AtTab 胶囊      │
│ Alliance 卡列表 / Empty                 │
│ ══ topCurrent=2 企业主页 ══            │
│ [企业介绍][合作品牌][联系方式] AtTabs   │
│ 企业概况                 查看详情 >     │
│ 公司名称  上海飞冰科技有限公司 …        │
└──────────────────────────────────────┘
│ 首页 · 互联 · 客户 · 数据 · 管理 (自绘 TabBar) │
```

- **区域表**：

| 区域 | 放什么（字段 → 来源） | 组件 |
|---|---|---|
| 顶部三 tab | 合作广场 / 联盟 / 企业主页（常量 `tabList`） | taro-ui `AtTabs` |
| 联盟入口卡（合作广场） | 五张写死卡：标题、副标题、CDN 图标；`type`/`typeName` 写死 | 自绘 View |
| 联盟类型 tab（合作广场） | 星图联盟 `STARMAP_ALLIANCE` · 换量联盟 `EXCHANFGE_ALLIANCE`（原拼写）· 城市联盟 `CITIES_ALLIANCE` · 抖音联盟 `TIKTOK_ALLIANCE` · 采购联盟 `PROCUREMENT_ALLIANCE` | `AtTabs` |
| 联盟列表（合作广场） | `GET /sc/v1/sellers/{sellerId}/spaces?type=<选中类型>&pageNum=1&pageSize=20` 的 `data[]` | 本地 `Alliance` |
| 发起/参与切换（联盟） | 「我发起的」(value 0) / 「我参与的」(value 1)；源码无「执行中/已完成」 | taro-base `AtTab`（AtTag 胶囊） |
| 联盟列表（联盟） | 同一接口，不带 type；我发起的带 `creatorId=staff.name‖nickName`，我参与的带 `memberId=staff.name‖nickName` | `Alliance` |
| 企业介绍 | 常量 `corpInfo`（公司名称/法人/注册资金/成立时间/地址，写死"上海飞冰科技有限公司"） | 自绘 label-value |
| 合作品牌 | 常量 `brandList`（杨国福麻辣烫 6906家门店、张亮麻辣烫 6382家门店，logo 空） | taro-ui `AtList/AtListItem` |
| 联系方式 | 常量 `contactInfo`（网址可复制、公众号、地址、联系人三张卡，邮箱可复制） | 自绘 + `setClipboardData` |

Alliance 卡字段：封面 `item.metadata.logo`（缺省 `https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg`）· 类型徽标 `JSON.parse(item.metadata.type).name‖.title`（仅 metadata.type 存在时）· 标题 `item.name` · 招募要求 `item.brief`（缺省"暂无招募要求"）· 时间 `dateFormat('YYYY-mm-dd HH:MM', item.createdTime)` · 创建人 `JSON.parse(item.metadata.staffItem).name` 经 contactPlugin 转名（`corpid=item.seller.id`，缺省 "-"）· 标签 `item.tags[].name` · 企业数 `item.actors.length`（红字）· 右侧固定进度圈 SVG。

- **交互表**：

| 操作 | 结果 |
|---|---|
| 点顶部 tab | 切 `topCurrent`；切到 0 重拉合作广场列表，切到 1 重拉联盟列表 |
| 点星图联盟大卡 | `navigateTo /subpages/union/union-add/index?type=STARMAP_ALLIANCE&typeName=星图联盟` |
| 点换量/城市小卡 | 同上，`type=EXCHANFGE_ALLIANCE&typeName=换量联盟` / `CITIES_ALLIANCE&城市联盟`。**注意**：两张小卡嵌在星图大卡容器内，事件冒泡会再触发星图跳转（见第六节） |
| 点抖音/采购卡 | `type=TIKTOK_ALLIANCE&typeName=抖音联盟` / `PROCUREMENT_ALLIANCE&typeName=采购联盟` |
| 点联盟类型 tab | 切 `select`，pageNum 归 1 重拉 |
| 点 Alliance 卡 | 无反应（`onClick` 被注释） |
| 切 我发起的/我参与的 | 切 `executeCurrent` 重拉 |
| 企业介绍「查看详情 >」 | `navigateTo /subpages/customer/seller-detail/index?id=wwa0eca081a49d28e9`（**硬编码 seller id**） |
| 合作品牌行 | `toast('暂未开发')` |
| 联系方式「复制」 | `setClipboardData` → `showToast('复制成功', success)` |
| 下拉刷新 | 仅 `topCurrent===0` 生效：重拉联盟列表（以及一次无用的 activities 请求） |

- **状态**：加载 `showLoading('加载中')`；空 → `Empty`（高 40vh）；分页参数 pageSize 20，但**未接触底加载**，只显示首页 20 条；错误无专门处理；非 ADMIN 看不到本 tab。
- **原生实现要点**：作为 page-tabBar 页内的自定义组件 `ic-space`（`Component`），三组 tab 用 01 `tabs`；Alliance 抽成 `ic-alliance-card`；通讯录名用企微 `contactPlugin`；下拉刷新/触底由宿主页转发给组件方法，组件 `pageLifetimes.show` 时刷新当前列表。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 换量/城市小卡嵌在星图大卡容器内，一次点击先后触发两次 `navigateTo` | 五张卡各自独立点击区（布局不嵌套），一次点击只进对应类型的 space-form |
| 新版仍请求一次 `GET /sc/v2/.../activities?type=CONNECT_SPACE`，结果不用 | 删除 |
| 在白色固定头上把状态栏前景设为白色 `#ffffff`，状态栏文字看不见 | 前景色随头部底色：白头用 `#000000` |
| 三个列表 pageSize 20 但没有触底，只显示前 20 条 | 三个列表都接触底分页，`total` 判结束 |
| 下拉刷新只对合作广场生效，联盟/企业主页下拉一直转圈 | 三个子 tab 都刷新当前列表并 `stopPullDownRefresh` |
| 新建联盟返回后列表不刷新 | space-form 成功后经 eventChannel 回传 `saved{type}`，互联切到该类型 tab 并刷新 |
| 「我发起的/我参与的」按 `creatorId/memberId` 过滤，但创建时没写 creatorId | 创建时写 `creatorId=当前员工 userid`；后端是否按此过滤需后端确认 |
| Alliance 卡点击无反应（onClick 注释） | 保持不可点（无详情页，见七·规划），去掉卡片按压态 |
| 企业主页三子 tab 全是写死的"上海飞冰科技"，"查看详情"跳写死企业 `wwa0eca081a49d28e9` | 去留由业主定（七·Q1），建议改为当前企业 |
| 合作品牌行 `toast('暂未开发')` | 随 Q1：无数据源则隐藏该子 tab |
| 无封面时用测试域名默认图 | 本地占位图 |

### 2.2 添加联盟 · `/subpages/union/union-add/index`

- **入口/参数**：互联 › 合作广场五张联盟卡。query：`type`（联盟类型枚举）· `typeName`（中文名，用于标题）· `id`（编辑商家，仅遗留，新版无入口）· `parentId`（向已有空间加企业，新版无入口）。页面 `navigationStyle: custom`，自绘返回头；配置标题"添加客户"不显示。
- **线框**：

```
┌──────────────────────────────────────┐
│ <   添加{typeName}                    │ ← 自绘头，$primary-color #13c2c2
├──────────────────────────────────────┤
│ [ 联盟 ]  [ 设置 ]                     │ ← AtTabs（不可滑动、无动画）
│ ── 联盟 ──                             │
│ 基本信息                               │
│ 联盟名称*   [请填写            ]       │
│ ┌──────────────────────────────────┐  │
│ │ 请填写招募要求（Textarea 185px）  │  │
│ └──────────────────────────────────┘  │
│ 封面*   [+ 上传 1 张]                  │
│ ── 设置 ──                             │
│ [头像 名字] [头像 名字] [+] [−]        │ ← 管理员（企微选人）
│ 🏷 联盟标签   tag tag / 未设置     >   │
├──────────────────────────────────────┤
│              [ 提交 ]                  │ ← SubmitButton
└──────────────────────────────────────┘
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `id ? '编辑商家' : '添加'+typeName` | 自绘 |
| 联盟名称 | `formData.name` | `Input` |
| 招募要求 | `formData.description`（提交时复制到 `brief`） | `Textarea` |
| 封面 | `formData.logo`（数组，提交取 `[0]` 写 `metadata.logo`） | taro-base `ImageUpload`（grid, count 1） |
| 管理员 | `formData.wxStaffs[]`，每项用 contactPlugin 显示 `item.id` 的姓名 | `contactPlugin` + 企微 `selectEnterpriseContact` |
| 联盟标签 | `formData.tags[].name` | 跳公共标签选择页 |
| 分组 Picker | 已注释（`MERCHANT_GROUP` 分组列表仍会请求但不使用） | — |

- **交互表**：

| 操作 | 结果 |
|---|---|
| `+` / `−` | 都调 `wx.qy.selectEnterpriseContact(mode:'multi', type:['user'], selectedUserIds=已选)`，结果 `userList` 覆盖 `wxStaffs`（`−` 也只是重新选） |
| 联盟标签行 | `navigateTo /compon/tag/tag-select-list/index?title=选择联盟标签`，eventChannel emit `openTagSelectList {searchParams:{categoryCode:'MERCHANT_TAG'}, selectedTagList}`，监听 `finishTagSelectList` 回填，每项加 `metadata.code='MERCHANT_TAG'` |
| 提交 | 依次校验：名称「请输入联盟名称」· 简介「请输入联盟简介」· 封面「请上传封面」· 管理员「请选择管理员」；组装后 `POST /sc/v1/sellers/{sellerId}/spaces` → toast「创建联盟成功」→ 1s 后 `navigateBack` |
| 提交（parentId 存在，遗留） | `POST /sc/v1/sellers/{sellerId}/spaces/{parentId}/add/company` → 「修改成功」 |
| 提交（id 存在，遗留） | `PUT /sc/v1/sellers/{id}`（seller.put）→ 「修改成功」 |
| 返回 | `navigateBack` |

提交体（新建）：`{ type, name, description, brief=description, logo, tags=tags‖[], wxStaffs, members=wxStaffs, metadata:{ stage:'INTERNDED_MERCHANTS', typeName, sellerId, isUnion:'yes', logo, staffItem: JSON.stringify(当前员工), createdTime: JSON.stringify(时间戳) } }`。

- **状态**：无加载态；提交时 `loading` 置 true 但未传给按钮（防重复提交依赖 SubmitButton 自身）；接口失败无提示（无 catch）。
- **原生实现要点**：与 stream-add 合并为 `subpages/stream/space-form?kind=union`；`ImageUpload` 用 01 上传组件；企微选人 `wx.qy.selectEnterpriseContact`；标签页经 eventChannel。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 独立页 `subpages/union/union-add` | 并入 `stream/space-form`（`kind=union&type=&typeName=`），联盟只显示名称/招募要求/封面/管理员/标签 |
| 管理员 `+` 与 `−` 都是重新打开企微选人 | 合并为一个"选择管理员"入口（带已选），成员头像可单个点 × 移除 |
| 并行请求 MERCHANT_GROUP 分组列表但不用（Picker 已注释） | 删除 |
| 提交 loading 未传给按钮，接口失败无提示 | 按钮 loading 防重复提交；失败 toast 原因 |
| 成功后 1s `navigateBack` | 成功即 eventChannel 回传 `saved{type}` 并返回 |
| 提交体未写 creatorId | 补 `creatorId`（见 2.1） |

### 2.3 合作计划详情 · `/subpages/connect/connect-detail/index`

- **入口/参数**：首页卡片、计划内部返回、小程序码。`id`（活动 id；缺省或 `PLAN_CASE` 用演示数据）· `scene`（码场景，解析出 id/role/sid/uid）· `role`（预选加入角色，中文角色名）· `sid`/`uid`（邀请方企业/用户）。
- **线框**：

```
┌──────────────────────────────────────┐
│ [封面 cover[0].url 大图]               │
│ name                     [状态 ▾]      │ ← owner 才可点 Picker
│ createdTime                            │
├──────────────────────────────────────┤
│ 基本信息                          >    │
│ 招商计划(owner)                   >    │
│ 邀请二维码                        >    │
│ 数据雷达(owner)                   >    │
│ 伙伴管理(owner/partner)           >    │
│ 客户管理(owner/partner)           >    │
│ 报备列表(owner/partner, CONNECTID)>    │
│ 伙伴学院(有 guideCatalogId)       >    │
│ 采购商城(有 marketShopId)         >    │
│ 申请管理(owner)                   >    │
│ 计划设置(owner)                   >    │
├── intender 且 nojoin 时 ──────────────┤
│ 加入角色 [Picker ▾]（URL 带 role 隐藏）│
│ 联系人   [        ]                    │
│ 联系电话 [        ]                    │
├──────────────────────────────────────┤
│ [ 申请加入 / 申请中 / 已加入 ]  非owner │
└──────────────────────────────────────┘
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | `media` COVER[0].url · `name` · `createdTime` · `CONNECT_STATUS[status]` | Image · Picker |
| 功能格 | 见线框；显隐规则同 ic-architecture 4.2 | AtList/AtListItem |
| 加入表单 | `role` Picker（全部 partnerRole+customerRole）· 联系人 · 电话 | Picker · Input |
| 邀请码弹层 | 角色列表，点一项生成码 | AtFloatLayout |
| 计划设置弹层 | 删除 · 编辑 | AtFloatLayout / ActionSheet |

- **交互表**：

| 操作 | 结果 |
|---|---|
| 基本信息 | `connect-introduce?id=`（PLAN_CASE 时 toast「合作计划案例不允许操作」） |
| 招商计划 | `connect-investment?id=` |
| 数据雷达 | `connect-data-radar?id=` |
| 伙伴管理 / 客户管理 | `connect-partners-list?id=&partnerRoles=&role=` / `connect-customer-list?id=&customerRoles=&role=` |
| 报备列表 | `connect-report-list?id=&role=` |
| 伙伴学院 / 采购商城 | `connect-partners-school?id=<guideCatalogId>` / `connect-market?sellerId=&shopId=<marketShopId>` |
| 申请管理 | `connect-apply-list?id=` |
| 邀请二维码 › 选角色 | `POST /xc/v1/miniapps/wx457323d79650a0cb/qr-codes/unlimit {page:'subpages/connect/connect-detail/index', query:'id&role&sid&uid'}` → `previewImage(data.url)` |
| 改状态（owner） | Picker 选非当前状态 → `PUT /sc/v2/sellers/{sellerId}/me/activities/{id}` |
| 计划设置 › 删除 | showModal 确认 → `DELETE /mc/v1/activities/by/{id}` → 返回 |
| 计划设置 › 编辑 | `connect-edit?id=` |
| 申请加入 | 校验电话 `^1[0-9]{10}$` → `POST /sc/v1/sellers/{活动sellerId}/partners` → toast「申请加入成功，请等待审核」 |
| 下拉刷新 | 重新判定身份 |

- **状态**：加载 showLoading；非企微 toast「请使用企业微信打开」+ redirect 商城；PLAN_CASE 演示数据只读（源码内写死一组演示联系人：姓名、公司、手机号；重构时不带入）；customer 只见基本信息与邀请二维码。
- **原生实现要点**：身份判定抽成 `behaviors`；功能格用 `wx:if` 按身份显隐；`onLoad(options)` 里处理 `options.scene`（decodeURIComponent）；企微判断用 `wx.qy` 存在性或 `wx.getSystemInfoSync().environment === 'wxwork'`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| `scene` 解析用正则从 `data.key` 抠 id/role/sid/uid | 统一 `parseScene()` 工具，解析失败提示"二维码已失效" |
| 申请加入后按钮仍可点，可重复提交 | 提交中 loading，成功后按钮变"申请中"并禁用 |
| 计划设置弹层用 AtFloatLayout 放"删除/编辑"两项 | `wx.showActionSheet`，删除再 `wx.showModal` 确认 |
| 无空/错误态 | 活动不存在显示 Empty"合作计划不存在或已删除" |

### 2.4 新建/编辑合作计划 · `/subpages/connect/connect-edit/index`

- **入口/参数**：首页首启（`type=WECHAT_MOMENTS&init=true`，type 被忽略）· 详情计划设置（`id`）。`init=true` 时隐藏取消、保存后写 initApp。
- **线框**：

```
┌──────────────────────────────────────┐
│ 计划名称*      [               ]       │
│ 关联门店       [Picker ▾]              │
│ 所属分类       [tag][tag]  编辑        │
│ 伙伴学院       [Picker ▾]              │
│ 封面*          [+]                      │
├──────────────────────────────────────┤
│ 伙伴角色*  加盟商,代理商     编辑      │
│ 客户角色*  门店,商户         编辑      │
├──────────────────────────────────────┤
│ <describe> 图文介绍编辑                 │
├──────────────────────────────────────┤
│   [ 取消 ]        [ 保存合作计划 ]      │
└──────────────────────────────────────┘
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 基本 | `name` · `metadata.marketShopId`（shops）· `catalogs`（CONNECT_SPACE 分类多选）· `metadata.guideCatalogId`（CONTENT 分类）· 封面 COVER | AtInput · Picker · AtTag+AtFloatLayout · Upload |
| 角色 | `metadata.partnerRole` / `customerRole`（逗号串） | AtFloatLayout 内 AtTag 删除 + AtInput 新增 |
| 介绍 | INTRODUCTION/DETAIL 图文 | 原生 `describe`（`hide=['ADD_FANS']`） |

- **交互表**：

| 操作 | 结果 |
|---|---|
| 保存 | 校验 name/cover/partnerRoles/customerRoles → 新建 `POST /sc/v2/sellers/{sellerId}/activities`，编辑 `PUT .../activities/{id}`（`type=CONNECT_SPACE`） |
| 保存（init） | 额外 `setFirstInitApp()`，1s 后 `switchTab('/pages/index/index')`（该路由非页面，会失败，见第六节） |
| 取消 | navigateBack |

- **状态**：编辑时 `GET /sc/v2/sellers/{sellerId}/activities/{id}` 回填；校验失败 toast。
- **原生实现要点**：`describe` 是 taro-base 原生组件，直接 `usingComponents` 引入；角色编辑弹层自建 `ic-role-editor`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| `init=true` 保存后 `switchTab('/pages/index/index')`（非页面路由，失败） | 首页改为 `navigateTo` 打开本页（10 同步），保存后写 initApp 并 `navigateBack` 回首页 |
| query `type=WECHAT_MOMENTS` 传入但被忽略 | 首页不再传 |

### 2.5 基本信息 · `/subpages/connect/connect-introduce/index`

- **入口/参数**：详情「基本信息」，`id`。
- **线框**：

```
┌──────────────────────────────────────┐
│ [封面大图]                             │
│ (头像) name                            │
│ ┌ Card ──────────────────────────────┐ │
│ │ 时间 createdTime                    │ │
│ │ 图文 DETAIL‖INTRODUCTION            │ │
│ └────────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- **区域表**：封面 `cover[0].url` · 头像 `sellerInfo.logo`（源码 bug 恒空）· `name` · `createdTime` · 图文（`Describe/exhibition`）。
- **交互表**：无可点元素。
- **状态**：`useDidShow` 加载 `GET /mc/v1/activities/{id}`；无空态。
- **原生实现要点**：图文展示用 `rich-text` 或复用 01 的 describe 展示组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 头像 `const {data: seller} = await getSellerInfo()` 解构错，头像恒空 | 正确取当前企业 `logo` 显示 |
| `useDidShow` 每次回到页面都重拉 | `onLoad` 拉一次，支持下拉刷新 |

### 2.6 数据雷达 · `/subpages/connect/connect-data-radar/index`

- **入口/参数**：详情（owner），`id` 未使用。导航栏背景 `#f7f7f7`。
- **线框**：

```
┌──────────────────────────────────────┐
│ [总览][合作统计][伙伴画像][客户画像]    │
│ 昨日数据                                │
│ 新增伙伴 0 · 新增客户 0 · 新增用户 0    │
│ 新增门店 0 · 新增桌台 0 · 新增桌台 0    │
│ [echarts 全 0]                          │
│ 合作统计：(伙伴)(客户)(门店)(好友)      │
│ 画像 tab：Empty 开发中~                 │
└──────────────────────────────────────┘
```

- **区域表**：taro-base `ConnectStatis`，全部静态假数据；环比固定 `-`；"新增桌台数"重复一次。
- **交互表**：切 tab / 子 tag，仅前端切换。
- **状态**：无接口、无加载态。
- **原生实现要点**：与 10 数据 tab 的互联数据共用 `ConnectStatis` 原生组件；echarts 放图表分包。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 全部静态假数据，环比恒 `-`，`id` 未使用 | 原为占位：接口未定前隐藏详情页「数据雷达」入口（七·Q2）；接通后按 `id` 取数 |
| "新增桌台数"出现两次 | 去重 |
| 合作统计 tag「客户」对应标题"商户数" | 标题与 tag 一致 |

### 2.7 伙伴管理 / 客户管理 · `connect-partners-list` · `connect-customer-list`

- **入口/参数**：详情（owner/partner）。`id` · `partnerRoles`/`customerRoles`（作为 `partnerRoles` 过滤）· `role`（非 owner 追加 `inviterSellerId=当前企业`）。
- **线框**：

```
┌──────────────────────────────────────┐
│ ┌ Card ─────────────────────────────┐ │
│ │ (logo) 标题                     > │ │
│ │        副标 [角色 tag]             │ │
│ └───────────────────────────────────┘ │
│ … 触底加载                              │
└──────────────────────────────────────┘
```

- **区域表**：

| 页 | 标题 | 副标 | 缩略图 |
|---|---|---|---|
| 伙伴管理 | `seller.metadata.description‖seller.name` | `seller.name` + `metadata.role` | `seller.metadata.logo` |
| 客户管理 | `seller.name` | `description‖name` + `metadata.role` | `seller.metadata.logo` |

- **交互表**：点行 → `/subpages/customer/seller-detail/index?id=<seller.id>`（伙伴管理多带 `&hide=true`）。
- **状态**：`GET /sc/v1/sellers/{sellerId}/partners?state=agreed&activityId=&partnerRoles=&pageSize=20`；伙伴管理有下拉刷新，客户管理 config 未开下拉刷新；触底分页；无专门空态（重构补 Empty）。
- **原生实现要点**：两页合并为 `subpages/connect/member-list?kind=partner|customer`，只换字段映射。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 伙伴管理、客户管理两个独立页 | 合并为 `member-list`（`kind` 区分标题、副标与过滤参数） |
| 客户管理未开下拉刷新；两页都无空态 | 都支持下拉刷新；空态 Empty"暂无伙伴 / 暂无客户" |

### 2.8 申请列表 · `/subpages/connect/connect-apply-list/index`

- **入口/参数**：详情（owner），`id`。
- **线框**：

```
┌──────────────────────────────────────┐
│ 申请成为：加盟商        [同意][拒绝]   │
│ (logo) seller.name                      │
│ description                             │
│ 联系人 contactName  电话 contactPhone   │
│ 邀请方：(logo) inviterSeller.name‖未知  │
│ 邀请人：inviter.nickName                │
└──────────────────────────────────────┘
```

- **区域表**：`metadata.role` · `seller.{metadata.logo,name,metadata.description}` · `metadata.{contactName,contactPhone}` · `inviterSeller.{logo,name,description}` · `inviter.nickName`。
- **交互表**：同意/拒绝 → `POST /sc/v1/sellers/{sellerId}/partners/{id}/metadata {key:'state', value:'agreed'|'reject'}` → toast「操作成功」→ 刷新。
- **状态**：列表 `state=apply`；下拉刷新 + 触底。
- **原生实现要点**：按钮用 `catchtap` 避免冒泡；操作后 `wx.startPullDownRefresh()` 或直接重拉。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 无显式空态 | Empty"暂无申请" |
| 同意/拒绝无二次确认 | 拒绝前 `wx.showModal` 确认；操作成功后该行就地移除 |

### 2.9 伙伴学院 · `/subpages/connect/connect-partners-school/index`

- **入口/参数**：首页卡片「查看全部」（内容 >5 条）· 详情。`id`=guideCatalogId。
- **线框**：

```
┌──────────────────────────────────────┐
│ [🔍 搜索标题]   [排序 ▾]               │ ← Filter
│ (preview) title                    >   │
│ …                                      │
└──────────────────────────────────────┘
```

- **区域表**：Filter（`titleLike`；排序 按添加时间 createdTime / 按权重 order，默认 `order,desc`）· 列表 `title` `preview`。
- **交互表**：点行 → `/pages/index/guide/index?id=`。
- **状态**：`GET /cc/v1/contents?catalogId=&type=SHOUTING&status=PUBLISHED&pageSize=10`；触底分页；config 未开下拉刷新。
- **原生实现要点**：Filter 复用 01 模块的原生筛选条。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| config 未开下拉刷新 | 开下拉刷新 |
| 无空态 | Empty"暂无内容" |

### 2.10 商品采购 · `/subpages/connect/connect-market/index`

- **入口/参数**：首页卡片「商品采购」· 详情。`sellerId`（计划 owner）· `shopId`（marketShopId）。
- **线框**：

```
┌────────┬─────────────────────────────┐
│ 分类A  │ [商品图] 商品名  暂不出售     │
│ 分类B  │ [商品图] 商品名  暂不出售     │
│ …(竖tab)│                              │
└────────┴─────────────────────────────┘
```

- **区域表**：竖向 tab = 商品 `catalogs[0]` 分组名；右侧 `ProductList`，价格位固定"暂不出售"。
- **交互表**：点商品 → `wx.navigateToMiniProgram({appId:'wxc17dfd8b26d3a833', path:'pages/store-home/store-home'})`。
- **状态**：`GET /sc/v1/products?type=VIRTUAL_PRODUCT&status=ON&sort=order,desc&shopId=&sellerId=&pageSize=500`；下拉刷新；无分页。
- **原生实现要点**：左右联动用两个 `scroll-view`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 竖 tab 与内容错位一格（`AtTabsPane index={index+1}`） | 按正确索引联动 |
| 价格位固定"暂不出售"、点任意商品都跳微信小店首页 | 保留跳小店首页（原需求）；价格位文案改为"去小店查看" |

### 2.11 报备列表 · `/subpages/connect/connect-report-list/index`

- **入口/参数**：首页卡片「活跃补贴报备」（仅 CONNECTID 计划）· 详情。`role`（非 owner 追加 `sellerId=当前企业`）；`id` 未读。
- **线框**：

```
┌──────────────────────────────────────┐
│ reportSeller.name        [提交申请]    │
│ 更新时间 modifiedTime                   │
│ 申请企业 applySeller.name               │
│ …                                      │
├──────────────────────────────────────┤
│            [ 新增报备 ]                 │
└──────────────────────────────────────┘
```

- **区域表**：`JSON.parse(metadata.reportSeller).name` · `REPORT_STATUS[metadata.status‖'apply']` · `modifiedTime` · `JSON.parse(metadata.applySeller).name`。
- **交互表**：点行 → `connect-report-edit?id=&role=`；新增报备 → `connect-report-edit`。
- **状态**：`GET /cc/v1/contents?targetId=CONNECTID&type=SUBSIDY_REPORT&sort=modifiedTime,desc`；`useDidShow` 刷新；下拉 + 触底。
- **原生实现要点**：`onShow` 重拉。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页 owner 进入时 `role=undefined`，被当作非 owner 追加 `sellerId` 过滤 | 首页按身份传 `role=owner|partner`（10 同步）；本页 `role` 缺省时按活动 `sellerId===当前企业` 判 owner |
| query `id` 未读，接口写死 `targetId=CONNECTID` | 仍按 CONNECTID 取（报备仅此计划，业务规则），常量集中配置 |
| 无空态 | Empty"暂无报备" |

### 2.12 活跃补贴报备 · `/subpages/connect/connect-report-edit/index`

- **入口/参数**：报备列表。`id`（查看/编辑）· `role`（owner 可受理/裁决）。
- **线框**：

```
┌──────────────────────────────────────┐
│ 通过企业服务码报备                      │
│ 报备企业  [选择企业 ▾]                  │
│ [A][B][C][D][E][F]  ← 6 位码            │
│ [ 报备 ]              修改信息          │
│ (提交)──(受理)──(结果)   AtSteps        │
│ owner: [开始受理] / 结果[▾] 驳回原因[ ] │
│        [提交结果]                       │
│ fail: 驳回原因：description             │
└──────────────────────────────────────┘
弹层：搜索企业 · 本企业置顶 · 仅 reportStatus=none 可选
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 报备企业 | `reportSeller`（新建时默认本企业） | AtFloatLayout + Filter(`sellerNameLike`) |
| 报备码 | `body`，6 格，字母数字自动大写 | 隐藏 Input + 6 个 View |
| 步骤 | apply→提交 · processing→受理 · done/fail→结果 | AtSteps |
| owner 区 | 开始受理 / 结果 Picker（报备成功 done / 报备驳回 fail）/ 驳回原因 | Button · Picker · Textarea |

- **交互表**：

| 操作 | 结果 |
|---|---|
| 报备 | `POST /sc/v1/sellers/{sellerId}/contents {type:'SUBSIDY_REPORT', body, bodyFormat:'TEXT', target:{id:CONNECTID,type:'VINCI_SC_ACTIVITY'}, metadata:{applySeller,reportSeller,status:'apply'}}`；编辑 `PUT .../contents/{id}` |
| 已有 id 时改企业 | toast「不可修改报备企业」 |
| 开始受理 | `POST /cc/v1/contents/{id}/metadata {key:'status', value:'processing'}` |
| 提交结果 | `PUT /cc/v1/contents/{id}`（description）+ metadata status=done/fail + `POST /sc/v1/sellers/wwa0eca081a49d28e9/partners/{partnerId}/metadata {key:'reportStatus'}` |

- **状态**：查看 `GET /cc/v1/contents/{id}`；企业列表 `GET /sc/v1/sellers/{sellerId}/partners?activityId=CONNECTID&state=agreed`；本企业 `GET /sc/v3/partners`（当前企业非 CORPID）；码不足 6 位按钮禁用。
- **原生实现要点**：6 格码输入用透明 `input` 覆盖 + `focus` 控制；步骤条自建。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 写走 `/sc/v1/.../contents`，读和状态走 `/cc/v1/contents` | 保持接口合同，封装为一个 `reportService` |
| `reportStatus` 写到写死企业 `wwa0eca081a49d28e9` 的 partners | 读 `config/whitelist.js` 的 CORPID（与 CONNECTID 配套，规则不变） |
| 提交结果分三次请求，中途失败状态不一致 | 顺序执行，任一步失败停止并提示"部分成功，请重试"，重试从失败步继续 |

### 2.13 招商计划列表 · `/subpages/connect/connect-investment/index`

- **入口/参数**：详情（owner），`id`。
- **线框**：

```
┌──────────────────────────────────────┐
│   年度计划  N        已完成  M          │
│ planTitle                          >   │
│ …                                      │
├──────────────────────────────────────┤
│             [ 制定计划 ]                │
└──────────────────────────────────────┘
```

- **区域表**：`metadata.planV`（JSON 数组）长度 · `isSwitch===true` 计数 · `planTitle`。
- **交互表**：点行 → `connect-plan?id=&code=`；制定计划 → `connect-plan?id=`。
- **状态**：`GET /mc/v1/activities/{id}`；下拉刷新；触底会重复请求同一份（不分页）。
- **原生实现要点**：`onShow` 重拉以反映 plan 页修改。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 触底会重复请求同一份数据（不分页） | 去掉触底；`onShow` 重拉 |

### 2.14 招商计划编辑 · `/subpages/connect/connect-plan/index`

- **入口/参数**：招商计划列表。`id` · `code`（编辑，显示删除）。
- **线框**：

```
┌──────────────────────────────────────┐
│ 计划名称 [            ]                │
│ (年度)──(季度)──(月度)   AtSteps        │
│ 门店数 [   ]  城市数 [   ]  ← 当前步    │
│ 状态  已完成/未完成  [开关]             │
├──────────────────────────────────────┤
│ [下一步] … [提交]        (编辑)[删除]  │
└──────────────────────────────────────┘
```

- **区域表**：`planTitle` · `yearStore/yearCity` · `quarterStore/quarterCity` · `monthStore/monthCity` · `isSwitch`。
- **交互表**：提交 → 校验（仅 monthCity/planTitle/monthStore/quarterCity，toast「存在空值」）→ 延时 2s → `POST /mc/v1/activities/{id}/metadata {key:'planV', value:JSON(全数组)}` → toast「创建成功」返回；新增 code 由 `时间戳_随机数` 生成；删除 → 写回过滤后数组，1s 后返回。
- **状态**：`GET /mc/v1/activities/{id}` 回填；config 开下拉刷新但无处理。
- **原生实现要点**：步骤条自建；提交前先取最新 `planV` 再合并。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 整个 `planV` 数组覆盖写回，多人编辑互相覆盖 | 提交前重新 `GET /mc/v1/activities/{id}`，按 `code` 合并本项后写回 |
| 提交前固定延时 2s | 去掉延时，按钮 loading |
| 只校验 monthCity/planTitle/monthStore/quarterCity 四项 | 校验标题与 6 个数字项，逐项提示 |
| config 开下拉刷新但无处理 | 关闭下拉刷新 |
| 删除后 1s 返回 | 确认后删除并立即返回，列表 `onShow` 刷新 |

### 2.15 上下游中枢 · `/subpages/stream/index`

- **入口/参数**：管理 › 组织和协同 › 上下游（ADMIN，newList）。无 query。配置标题"团队"，`navigationStyle: custom`，头色 `#ff7007`（InfoPage 默认）。
- **线框**：

```
┌──────────────────────────────────────┐
│ <                                      │ ← InfoPage 橙头 #ff7007
│ (图标) 上下游                           │
│ 品牌商业关系组成的下上游，比如加盟商…   │
│ [ + 创建一个上下游 ]                    │ ← 仅「上下游」tab
├── tab0 上下游 ─────────────────────────┤
│ 企业全部上下游 >   {total} 个  共有合作伙伴 1000 人 │
│ 上下游类型 (零售网络)(供应网络)         │
│   加盟上下游 > / 供应上下游 >           │
│ 上下游类型（自定义 contents）  … [查看全部] │
│ 上下游数据 伙伴总数0 本月新增N 活跃0     │
│   日期[近7天|近30天|自定义] 指标[新增商家|商家总数] │
│   [折线图]                              │
│ 上下游工具 [上下游类型][上下游分组][上下游标签] │
│ 最新动态                  查看全部 >    │
├── tab1 商家 ───────────────────────────┤
│ 企业全部商家 >  {total} 个  共有成员 1000 人 │
│ 商家数据（同上图表）                    │
│ 商家工具 [共享内容频道]                 │
│ 最新动态                  查看全部 >    │
├── tab2 管理 ───────────────────────────┤
│ 上下游类型管理 / 上下游分组管理 / 上下游标签管理 │
│ 商家类型管理 / 商家分组管理 / 商家标签管理       │
├──────────────────────────────────────┤
│   上下游    ·    商家    ·    管理      │ ← AtTabBar
└──────────────────────────────────────┘
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 上下游总数 | `GET spaces?pageNumer=1&pageSize=10`（参数名拼错）的 `total`；"1000 人"写死 | View |
| 类型 tag + 列表 | 本地常量 `streamTypeList`（零售网络/加盟上下游 STREAM_JOIN；供应网络/供应上下游 STREAM_SUPPLY），>5 条可展开 | AtTag |
| 自定义类型 | `GET catalogs?type=STREAM_TYPE_MANAGE` 再逐个 `GET contents?type=STREAM_TYPE_MANAGE&catalogId=&status=PUBLISHED`；`title`、`body.logo` | LookBtn · Empty(28vh) |
| 数据 | 伙伴总数 `teamCount`（恒 0）· 本月新增 = `GET /sc/v1/sellers?belongSellerId=` 的 total · 活跃 0；图 `POST /sc/v1/sellers/{id}/common_seller_stat/statistics` → `add_nums`/`seller_add_nums` | EchartsOptions · CustomEcharts |
| 动态 | `GET footprints?type=LOG&targetType=VINCI_SC_SPACE`（商家 tab 为 `VINCI_SC_SELLER`，两者写同一 state，后到覆盖） | Trends |
| 商家总数 | `GET /sc/v1/sellers?wxMiniAppFbContactInstalled=true&append=wx_cp_statistics&facilitatorId=`（企业 `wwa0eca081a49d28e9` 不带 facilitatorId） | View |
| 管理菜单 | 6 行：图标 + 名称 + 描述 | 列表 |

- **交互表**：

| 操作 | 结果 |
|---|---|
| 创建一个上下游 | `setBackInfo('BasicTypeForm', …)` → `/compon/list/select-type-list/index?type=STREAM_TYPE_MANAGE` → 选后进 `stream-add?from=index&type=` |
| 企业全部上下游 > | `stream-list` |
| 加盟/供应上下游 | `stream-list?type=STREAM_JOIN&name=加盟上下游`（成功后 setNavigationBarTitle） |
| 自定义类型行 | `stream-list?type=<content.id>&name=<title>`，emit `BaseData` |
| 查看全部（类型） | `stream-list`，emit `defaultCatalog: []` |
| 日期「自定义」 | 打开 AtFloatLayout + AtCalendar（多选，最大今天）→ 确定校验「请选择时间范围」「请至少选择1天」 |
| 上下游类型（工具）/ 上下游类型管理 | `setBackInfo('OtherTypeList', …)` → `/compon/list/template-list/index?type=STREAM_TYPE_MANAGE` |
| 上下游分组 / 分组管理 | `stream-group-list?type=STREAM` |
| 上下游标签 / 标签管理 | `/pages/subpackage/tag/tag-group-list/index?type=STREAM_TAG` |
| 动态 查看全部 | `/compon/list/trends-list/index?targetType=VINCI_SC_SPACE`（商家 tab：`VINCI_SC_SELLER`） |
| 企业全部商家 > | `stream-seller-list` |
| 共享内容频道 | `/subpages/team/team-invite-member/index` |
| 商家类型管理 | `setBackInfo('OtherTypeList', merchantTypeList…)` → `/compon/list/template-list/index?type=STREAM_SELLER_TYPE_MANAGE` |
| 商家分组管理 | `template-group-list-merchant?type=MERCHANT_GROUP` |
| 商家标签管理 | `/pages/subpackage/tag/tag-group-list/index?type=MERCHANT_TAG` |

- **状态**：`useDidShow` 刷新总数与动态；无加载态；图表失败只 console。
- **原生实现要点**：InfoPage 用 01 原生 `info-page`（自绘头 + 底部 tab + slot 三段）；跨页传参一律 eventChannel；图表 `ec-canvas`（图表分包）；日历用 01 区间日历。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| "创建一个上下游"与类型管理经 `setBackInfo` 内存对象传参 | 选类型页通过 eventChannel 接收类型目录与回跳地址 |
| 总数请求参数 `pageNumer` 拼错，拉 10 条只为取 total | `pageNum=1&pageSize=1` 取 total |
| 上下游总数含联盟（未排除联盟类型） | 带 `notTypes=<五种联盟>`（后端不支持则前端按 `metadata.isUnion` 过滤，后端确认） |
| "共有合作伙伴/成员 1000 人"写死、伙伴总数恒 0、活跃恒 0 | 原为占位：接口未定前隐藏（七·Q2） |
| 两 tab 的 footprints 写同一 state，后到覆盖 | 上下游 tab 只取 `VINCI_SC_SPACE`、商家 tab 只取 `VINCI_SC_SELLER`，各存各的 |
| 日期"自定义"用 AtCalendar 多选拼区间 | 01 区间日历，选起止两天 |
| 图表失败只 console | 失败显示"数据加载失败，下拉重试" |

### 2.16 上下游列表 · `/subpages/stream/stream-list/index`

- **入口/参数**：中枢多处 · stream-add（新建后 redirect）。`type`+`name`（预选类型）· `parentId` · `from`。
- **线框**：

```
┌──────────────────────────────────────┐
│ 筛选类型 [分组]  (分组1)(分组2)…       │ ← CustomGridChecked
│ [🔍 名称]                [排序 ▾]      │ ← Filter
│ [全部类型 ▾]      [不限标签 ▾]         │
│ 现有上下游 N 个          批量操作       │
│ ┌ 卡 ───────────────────────────────┐ │
│ │ [封面] name [类型]                 │ │
│ │ brief‖暂无简介                     │ │
│ │ 创建人 <名>   createdTime          │ │
│ │ tag tag                 ...  编辑   │ │
│ └───────────────────────────────────┘ │
├──────────────────────────────────────┤
│ [ 新增上下游 ]  /批量：[编辑标签][回收] │
└──────────────────────────────────────┘
```

- **区域表**：卡片字段 `metadata.cover‖metadata.logo` · `name` · 类型徽标（streamTypeList 按 id/type 匹配）· `brief` · 创建人 `ContactPlugin(JSON.parse(metadata.owner).login, seller.id)` · `createdTime` · `tags[].name`；"现有上下游 N 个"是已加载条数。
- **交互表**：

| 操作 | 结果 |
|---|---|
| 卡片 | `stream-detail?id=` |
| 编辑 | `stream-add?id=` |
| ... | AtActionSheet 删除 → showModal「确认解散此上下游？/解散后相应上下游将会永久失效」→ `DELETE spaces/{id}` |
| 新增上下游 | 同中枢创建，`gotoUrl=stream-add?from=list` |
| 批量 › 编辑标签 | 确认「确定要编辑N条上下游标签吗?」→ 标签页（`STREAM_TAG`）→ 逐条 `PUT spaces/{id}` |
| 批量 › 回收 | 确认「确定要回收N条上下游吗?」→ 逐条 DELETE |
| 筛选 | 分组 `catalogId` · 名称 `nameLike` · 类型 `type` · 标签 `tagId(s)` → 重拉 |

- **状态**：`GET spaces?pageSize=20&…`；下拉刷新 + 触底；空 → Empty。
- **原生实现要点**：Filter/Table/CustomGridChecked 用 01 的原生版本；批量模式用 checkbox-group。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 列表含联盟类型 | 带 `notTypes` 排除联盟（同 2.15） |
| "现有上下游 N 个"显示的是已加载条数 | 显示接口 `total` |
| "创建"经 `setBackInfo` 传参 | eventChannel |
| 批量编辑标签/回收逐条串行请求，中途失败无提示 | 并发请求，汇总"成功 N 条、失败 M 条" |

### 2.17 上下游详情 · `/subpages/stream/stream-detail/index`

- **入口/参数**：stream-list · stream-group-list 二级。`id`。InfoPage 头色 `#13c2c2`。
- **线框**：

```
┌──────────────────────────────────────┐
│ <                                 ...  │ ← ActionSheet 编辑/删除
│ name                          [二维码] │
│ brief                                  │
├── tab0 上下游 ─────────────────────────┤
│ 企业数 actors.length  员工数 Σparticipants │
│ 上下游数据 [日期][指标] [假数据折线]    │
│ 上下游标签  tag tag / 暂无标签     >    │
│ 管理员 (头像名)×8  查看全部管理人员 N人 │
│ 下游管理                         [+]   │
│   actor.name  创建时间(当前时间)   >    │
│   查看更多商户 >                        │
│ 最新动态                  查看全部 >    │
├── tab1 设置 ───────────────────────────┤
│ 管理员 (..)(..)[+][−]                  │
│ 上下游分组  catalogs[0].name       >   │
│ 上下游标签                         >   │
│ [ 解散此上下游 ]                        │
├──────────────────────────────────────┤
│       上下游      ·      设置           │
└──────────────────────────────────────┘
```

- **区域表**：

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头 | `name` · `brief` · 二维码 path `subpages/connect/connect-detail/index?id=<spaceId>` | InfoPage |
| 统计 | `actors.length` · Σ`actors[].participants.length` | View |
| 图表 | 写死 `[1,2,4,7,1,0,9]`，无接口 | CustomEcharts |
| 管理员 | `members` 前 8 个，contactPlugin(`item.id`, `seller.id`)；全部 → AtDrawer | AtDrawer |
| 下游管理 | `actors` 前 3 个；空"暂无商户" | 列表 |
| 动态 | `GET footprints?type=LOG&targetType=task_v2&targetId=<id>` | Trends |

- **交互表**：

| 操作 | 结果 |
|---|---|
| ... › 编辑 | `stream-add?id=` |
| ... › 删除 / 解散此上下游 | 确认「确认解散此上下游？」→ `DELETE spaces/{id}` → 返回 |
| 二维码 | InfoPage 生成小程序码弹层，可保存相册 |
| 标签行 | 标签页（`STREAM_TAG`）→ `PUT spaces/{id}` 带 tags |
| 管理员 +/− | `selectEnterpriseContact('multi')` → `PUT` 带 members |
| 下游 + › 新增商户 | `pos-add?&title=创建商户&parentId=<id>&option_type=seller_type` |
| 下游 + › 选择已有商户 | `template-select-list?&type=SELLER`（回传添加**不保存**，移除会保存） |
| 下游行 | `stream-seller-detail?id=<companyId>` |
| 查看更多商户 | `stream-seller-list?parentId=<id>`（目标页忽略 parentId） |
| 分组行 | `group-select-list?choose=true&checkItemId=` → `chooseOver` → `PUT` → toast「修改分组成功」 |
| 动态查看全部 | `/compon/list/trends-list/index?targetType=task_v2&id=` |

- **状态**：`GET spaces/{id}`（+父级、子级、分组请求，结果未展示）；无下拉刷新。
- **原生实现要点**：InfoPage 双 tab；ActionSheet 用 `wx.showActionSheet`；AtDrawer 用自建右侧抽屉。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 下游 + › 选择已有商户：回传添加的处理函数被注释，添加不落库，只有移除生效 | 打开 `picker?kind=seller&mode=multi&selected=actorIds`，回传 `picked{added,removed}` 后按并集/差集合并原 `actors` 一次 `PUT spaces/{id}`（原注释代码是整体替换 actors，会丢已有下游，不采用） |
| 下游"创建时间"显示当前时间 `new Date()` | 显示 actor 的加入时间字段；接口无该字段则不显示（后端确认） |
| "上下游数据"折线写死 `[1,2,4,7,1,0,9]` | 原为占位：隐藏（七·Q2） |
| 查看更多商户 → `stream-seller-list?parentId=`，目标页忽略 parentId 显示全企业商家 | 商家列表支持 `parentId`：列出该上下游的全部 actors |
| 分组「不选择分组」后写入 `catalogs:[{id:undefined}]` | 写 `catalogs: []` |
| 头部二维码把上下游 id 当合作计划 id 生成 connect-detail 码 | 先隐藏二维码，落地页由业主定（七·Q3） |
| 加载时额外请求父级、子级、分组，结果不展示 | 删除 |
| 无下拉刷新 | 开下拉刷新；从 space-form / pos-add 返回时刷新 |

### 2.18 添加/编辑上下游 · `/subpages/stream/stream-add/index`

- **入口/参数**：类型选择页（`type` `from`）· 列表/详情编辑（`id`）· `parentId`。custom 头。
- **线框**：

```
┌──────────────────────────────────────┐
│ <   添加上下游 / 编辑上下游            │
│ [基本信息] [设置]                      │
│ 上下游名称*  [          ]              │
│ 上游         parentInfo.name (有 parentId) │
│ 所属分组     默认分组/未分组       >   │
│ 期望参与人数* [   ]                    │
│ [简介 Textarea]                        │
│ 封面*  [+]                             │
│ ── 设置 ──                             │
│ 管理员 (..)[+][−]                      │
│ 上下游标签                         >   │
│ [解散此上下游]（编辑时）               │
├──────────────────────────────────────┤
│        [ 取消 ]   [ 确定 ]             │ ← BottomBtnGroup
└──────────────────────────────────────┘
```

- **区域表**：`name` · `parentInfo.name` · `catalogs[0].name` · `expectNum` · `brief` · `cover`(ImageUpload count 1) · `wxStaffs` · `tags`。
- **交互表**：分组 → `group-select-list?choose=true&checkItemId=`（on `chooseOver`）；标签 → 标签页（`STREAM_TAG`）；提交校验「请输入上下游名称/请输入正确的期望人数/请输入上下游简介/请上传上下游封面/请选择管理员（切到设置 tab）」→ 新建 `POST spaces`（`from=index` 时 redirectTo `stream-list?from=index`，否则返回）/ 编辑 `PUT spaces/{id}`；解散 → DELETE → toast「删除成功」。
- **状态**：编辑 `GET spaces/{id}` 回填；有 parentId 时 `GET spaces/{parentId}`。
- **原生实现要点**：与 union-add 合并为 `subpages/stream/space-form?kind=stream`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 独立页 stream-add 与 union-add 同构 | 合并为 `space-form`（`kind=stream`），显示上游/分组/期望人数/简介/封面/管理员/标签 |
| 选分组经 `group-select-list` + `chooseOver` | 打开 `picker?kind=streamGroup&mode=single`，回传 `picked` |
| 管理员 `+`/`−` 都是重新选 | 同 2.2 |
| `from=index` 新建后 `redirectTo stream-list` | 保留（建完进列表），其余来源 eventChannel 回传 `saved` 后返回 |
| 选了"不选择分组"写入 `{id:undefined}` | 写 `catalogs: []` |

### 2.19 分组单选 · `/subpages/stream/group-select-list/index`

- **入口/参数**：stream-add · stream-detail。`checkItemId`（打勾）· `choose`（未读）。
- **线框**：

```
┌──────────────────────────────────────┐
│ (图标) 分组A                       ✓   │
│ (图标) 分组B                           │
│ 不选择分组                              │
└──────────────────────────────────────┘
```

- **区域表**：`GET catalogs?type=STREAM` 的 `name`；空 → Empty。
- **交互表**：点行 → `eventChannel.emit('chooseOver', {row})` → 返回；「不选择分组」回传 `""`。
- **状态**：一次拉取，无分页。
- **原生实现要点**：并入 `stream/picker`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 独立单选页，事件 `chooseOver`；`choose` 参数未读 | 并入 `picker?kind=streamGroup&mode=single&selected=`，回传统一 `picked{items}`；「不选择分组」回传空数组 |

### 2.20 上下游分组 · `/subpages/stream/stream-group-list/index`

- **入口/参数**：中枢（工具/管理菜单）。`type=STREAM` · `pid` · `level`(1/2) · `select` · `selectedIds` · `name`。
- **线框**：

```
level 1                               level 2（标题=分组名）
┌──────────────────────┐            ┌──────────────────────┐
│ (图标) 分组A      >   │            │ 关联上下游            │
│ (图标) 分组B      >   │            │ [封面] name [类型]    │
│                      │            │ 简介 / 创建人 / 时间   │
├──────────────────────┤            ├──────────────────────┤
│    [ 添加分组 ]       │            │[添加上下游][更多管理] │
└──────────────────────┘            └──────────────────────┘
```

- **区域表**：L1 `GET catalogs?type=STREAM&sort=desc`；L2 `GET catalogs/{pid}` + `GET spaces?catalogId={pid}` + 自定义类型 contents。
- **交互表**：

| 操作 | 结果 |
|---|---|
| 添加分组 | AtModal 输入名称 → `POST catalogs {name, type:'STREAM'}` |
| 分组行 | `stream-group-list?pid=&level=2&name=&type=` |
| L2 卡片 | `stream-detail?id=`（移除模式下为勾选） |
| 添加上下游 | `template-select-list?type=STREAM`，回传 `finishShopSelectList` → 批量 `PUT spaces` 设 catalogs |
| 更多管理 › 编辑当前分组 | Modal → `PUT catalogs/{pid}` |
| 更多管理 › 移除上下游 | 多选 → PUT catalogs=默认分组 |
| 更多管理 › 删除该分组 | 确认「请确认是否要删除该分组」→ `DELETE catalogs/{pid}` → 返回 |

- **状态**：下拉刷新 + 触底；select 模式回传 `finishDefinedSelectList`（新版无此入口）。
- **原生实现要点**：与商家分组合并为 `stream/group-list?kind=stream|merchant`；同一页面按 `level` 两态渲染；输入用 01 `input-modal`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 上下游分组、商家分组两套同构页 | 合并为 `group-list`（`kind=stream|merchant`） |
| 添加上下游经 template-select-list 回传 `finishShopSelectList` | 打开 `picker?kind=stream&mode=multi`，回传 `picked{added}` 批量设 catalogs |
| select 模式回传 `finishDefinedSelectList`（新版无入口） | 删除 select 模式 |
| 删除分组后已关联上下游的去向未处理 | 删除前提示"组内 N 个上下游将移到默认分组"，确认后先改回默认分组再删 |

### 2.21 选择上下游/商户 · `/subpages/stream/template-select-list/index`

- **入口/参数**：stream-detail（SELLER）· stream-group-list（STREAM）· template-group-list-merchant（SELLER）。`type`。custom 头「选择上下游 / 选择商户」。
- **线框**：

```
┌──────────────────────────────────────┐
│ <   选择上下游                         │
│ [🔍 搜索                    ] 搜索     │
│ [封面] name [类型]       [加上下游]    │
│ 简介 / 创建人 / 时间     [已添加]      │
└──────────────────────────────────────┘
```

- **区域表**：STREAM 卡（同上下游卡）· SELLER 卡（logo、名称、行业、4 项统计、时间，见 2.22）。
- **交互表**：「加上下游/加商家」→ 立即 emit `finishShopSelectList {selectedIdList, selectedShopList}`（不返回）；「已添加」→ ActionSheet「移除…」→ emit `handleRemove`。
- **状态**：on `openShopSelectList {selectedIds}`；STREAM `GET spaces?nameLike&pageSize=20`，SELLER `GET /sc/v1/sellers?type=DEFAULT…`；触底加载。
- **原生实现要点**：与 group-select-list 合并为 `stream/picker`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 点「加上下游/加商家」立即 emit、不返回；「已添加」再 ActionSheet 移除，事件 `finishShopSelectList` / `handleRemove` | 勾选式多选：已关联项默认勾选，取消即移除；底部「确定（N）」一次回传 `picked{added,removed,items}` 并返回 |
| 三处调用方事件名/字段名不一致（`selectShopList`、`onHandleRemove`） | 所有调用方统一监听 `picked` |
| STREAM 列表含联盟 | 带 `notTypes` 排除 |

### 2.22 商家列表 · `/subpages/stream/stream-seller-list/index`

- **入口/参数**：中枢商家 tab「企业全部商家」· stream-detail「查看更多商户」（`parentId` 被忽略）。
- **线框**：

```
┌──────────────────────────────────────┐
│ [🔍 名称]                 [排序 ▾]     │
│ (logo) name           [行业 tag]       │
│ 昨日新增 a  7日新增 b  门店 c  客户 d   │
│ 添加时间 createdTime                    │
│ (服务商) 伙伴数 x  客户数 y            │
├──────────────────────────────────────┤
│ [ 批量编辑标签 ] / [取消编辑]           │
└──────────────────────────────────────┘
```

- **区域表**：`logo` · `name‖description` · `metadata.corp_sub_industry‖corp_industry`（FACILITATOR 标签色 `#eda150`，否则 `#13c2c2`）· `corpStatisticsVo.{yesterdayIncreaseCustomerCount,weekIncreaseCustomerCount,lxCustomerCount}` · `shopCount` · `facilitatorSellerCount` · `defaultSellerCount`。排序：添加时间/门店数/客户总数/昨日新增/7日新增。
- **交互表**：卡片 → `/subpages/customer/seller-detail/index?id=&role=DEFAULT`；批量编辑标签 → 确认「确定要编辑N条商户标签吗?」→ 标签页 → `PUT /sc/v1/sellers/{id}`（`metadata.tags` JSON 串）。
- **状态**：`GET /sc/v1/sellers?…&pageSize=20`；下拉刷新 + 触底。
- **原生实现要点**：商家卡抽 `ic-seller-card`，与 template-select-list、商家分组复用。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 从 stream-detail 进入时 `parentId` 被忽略 | 有 `parentId` 时只列该上下游的 actors，标题"{上下游名}的商家" |
| 批量编辑标签逐条串行，失败无提示 | 并发，汇总成功/失败条数 |
| 企业 `wwa0eca081a49d28e9` 不带 facilitatorId | 保留规则，常量读 `config/whitelist.js` |

### 2.23 商家详情 · `/subpages/stream/stream-seller-detail/index`

- **入口/参数**：stream-detail 下游行，`id`（companyId）。InfoPage 头色 `#13c2c2`。
- **线框**：

```
┌──────────────────────────────────────┐
│ <  name                       [二维码] │
│ createdTime                            │
├── tab0 商家 ───────────────────────────┤
│ 商家管理员 <名>          切换管理员     │
│ 商机阶段 [意向商户 ▾]  ●──○──○  1/3    │
│ 商家标签 tag tag                       │
│ 商家门店 暂无门店信息                  │
│ [基础信息|跟进记录|关联商机|关联客户|关联线索|关联上下游] │
│  …对应列表                              │
├── tab1 设置 ───────────────────────────┤
│ 商家标签                           >   │
└──────────────────────────────────────┘
```

- **区域表**：管理员 contactPlugin(`JSON.parse(metadata.owner).name`) · 阶段 `metadata.stage`（`LET.POS_STAGE`）+ `Stage` · `metadata.tags` · 6 个子 tab：基础信息（members 的 realName/email/gender/birthday/age/city/address，其余"-"）· 跟进记录（恒空）· 关联商机（`opportunity` name/stage/money）· 关联客户（`members`）· 关联线索（`clues`）· 关联上下游（`spaces`）。
- **交互表**：切换管理员 → `selectEnterpriseContact('single')` → `PUT /sc/v1/sellers/{id}`（metadata.owner）；阶段 Picker → PUT；标签行 → 标签页（`CUSTOME_SELLER`）→ PUT；商家门店标题 → toast「非该企业成员无法查看」；关联项 → `/subpages/merchants/opportunity-detail?id=`（**未注册路由**）。
- **状态**：`GET /sc/v1/sellers/{id}` · `GET members/{metadata.members_id}` · getAll `members/clues/spaces/opportunity?companyId=`。
- **原生实现要点**：横向 `scroll-view` tab；关联项只读。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 关联商机/客户/线索/上下游行跳 `/subpages/merchants/*`（未注册，报页面不存在） | 行只读，不可点（去掉箭头） |
| "跟进记录" tab 恒空 | 原为占位：接口未定前隐藏（七·Q2） |
| 点"商家门店"标题 toast「非该企业成员无法查看」 | 保留提示，改为标题右侧说明文字，不再需要点击 |
| 头部二维码（InfoPage 通用小程序码） | 保留原行为 |

### 2.24 添加/编辑商家 · `/subpages/stream/pos-add/index`

- **入口/参数**：stream-detail 新增商户。`parentId`（空间 id）· `id`（编辑，新版无入口）· `title` `option_type` 忽略。custom 头「添加商家」。
- **线框**：

```
┌──────────────────────────────────────┐
│ <   添加商家                           │
│ [商家] [设置]                          │
│ 商家名称 [          ]                  │
│ [简介 Textarea]                        │
│ logo [+]                               │
│ 分组 [默认分组 ▾]                      │
│ ── 设置 ── 管理员 (..)[+][−]  商家标签 > │
├──────────────────────────────────────┤
│        [ 取消 ]   [ 确定 ]             │
└──────────────────────────────────────┘
```

- **区域表**：`name` · `description` · `logo` · `catalogs`（`GET catalogs?type=MERCHANT_GROUP` + 默认分组）· `wxStaffs` · `tags`（标签 `MERCHANT_TAG`）。
- **交互表**：提交校验「请输入商家名称/请输入商家简介/请上传logo」→ 带 parentId：`POST /sc/v1/sellers/{sellerId}/spaces/{parentId}/add/company` → toast「修改成功」；无 parentId：`POST /sc/v1/sellers` → 「创建成功」。
- **状态**：无加载态。
- **原生实现要点**：分组用原生 `picker`（MERCHANT_GROUP + 默认分组）；标签经 eventChannel。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 标签选完写在 `formData.tags`，提交读 `metadata.tags`，标签丢失 | 提交时把标签序列化写入 `metadata.tags`（与商家列表批量标签、商家详情同一格式） |
| 带 parentId 成功提示「修改成功」 | 提示「添加成功」，eventChannel 回传 `saved`，上下游详情刷新下游 |
| `title` `option_type` 参数传入但忽略 | 调用方不再传 |

### 2.25 商家分组 · `/subpages/stream/template-group-list-merchant/index`

- **入口/参数**：中枢管理 tab「商家分组管理」`type=MERCHANT_GROUP`。`pid` `level` `name`。标题运行时改为「商家分组」或分组名。
- **线框**：同 2.20，L2 卡为商家卡（2.22），按钮「添加商家」「更多管理」。
- **区域表**：L1 `GET catalogs?type=MERCHANT_GROUP&sort=desc`；L2 `GET /sc/v1/sellers?catalogId={pid}`。
- **交互表**：添加分组/编辑/删除同 2.20；L2 卡 → `/subpages/customer/seller-detail/index?id=`；添加商家 → `template-select-list?type=SELLER`（源码读 `res.selectShopList` 字段名错，添加会报错）；移除商家监听 `onHandleRemove` 与发送的 `handleRemove` 不一致，移除无效。
- **状态**：下拉刷新 + 触底。
- **原生实现要点**：并入 `stream/group-list?kind=merchant`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 添加商家读 `res.selectShopList`（实际字段 `selectedShopList`），添加报错 | 统一 `picker?kind=seller&mode=multi`，读 `picked.added` 批量写 catalogs |
| 移除商家监听 `onHandleRemove`，选择页发 `handleRemove`，移除无效 | 统一读 `picked.removed`，改回默认分组 |

## 三 · 关键状态与流程

{cols: 22% auto}

| 状态/流程 | 说明 |
|---|---|
| 互联三个列表的分页 | 原：模块变量 `pageConfig/pageConfigTwo/pageConfigSui`（pageSize 20），没有触底，只拉第一页。重构：游标放组件实例字段，宿主转发触底，`total` 判结束 |
| 互联下拉刷新 | 原：只在 `topCurrent===0` 生效，其余 tab 不 stopPullDownRefresh。重构：三个子 tab 都刷新当前内容并停止 |
| 合作计划身份 | owner / partner / customer / intender × joinStage joined / applying / nojoin，决定功能格与底部按钮（见架构 4.2） |
| 报备状态机 | none → apply（伙伴提交）→ processing（owner 开始受理）→ done / fail（owner 提交结果，fail 带原因） |
| 加入申请状态机 | apply（申请）→ agreed / reject（owner 在申请列表操作） |
| 商机阶段 | INTERNDED_MERCHANTS 意向商户 → FORMAL_SIGNING 正式签约 → OPENED_STORE 已开店（商家详情 Picker 任意切换） |
| 跨页回传 | 原：eventChannel `openTagSelectList`/`finishTagSelectList`（标签）· `openShopSelectList`/`finishShopSelectList`/`handleRemove`（选择）· `chooseOver`（分组单选）· `BaseData`/`defaultCatalog`（中枢→列表）+ 内存 `setBackInfo`（类型选择/模板）。重构：一律 `wx.navigateTo({events})` + `getOpenerEventChannel()`；选择页统一 `picked{added,removed,items}`，表单页统一 `saved`，标签页沿用 01 约定；不用 `setBackInfo`/globalData |

## 四 · 公共与领域

{cols: 22% 30% auto}

| 元素 | 归属 | 重构方案 |
|---|---|---|
| InfoPage | 公共（01） | 原生组件：自绘头 + 介绍区 + 主功能按钮 + 多 slot + 底部 tab + 小程序码弹层 |
| Filter · Table · Empty · LookBtn · Trends · Stage · EchartsOptions · CustomEcharts · CustomGridChecked · DocHeader · ImageUpload · SubmitButton · BottomBtnGroup | 公共（01） | 直接用 01 的原生版本 |
| contactPlugin · `wx.qy.selectEnterpriseContact` | 平台 | 企微插件，页面 `usingComponents` 注册 |
| 标签/类型/模板/动态选择页 | 公共（01） | 一律 eventChannel 对接 |
| Alliance 卡 · 联盟入口卡 · 企业主页 | 领域（ic） | `ic-alliance-card` · `ic-space`（tab 组件） |
| 合作计划功能格 · 加入表单 · 报备码输入 · 招商三步表单 | 领域（ic） | 页面内实现；报备码抽 `ic-code-input` |
| 上下游卡 · 商家卡 · 两级分组页 · 空间表单 · 选择页 | 领域（ic） | `ic-stream-card` · `ic-seller-card` · `group-list` 页 · `space-form` 页 · `picker` 页 |

**重构合并方案（25 个路由 + 1 组件 → 21 个原生页 + 1 个 Tab 组件）**

{cols: 34% 26% auto}

| 原页面 | 重构后 | 参数 |
|---|---|---|
| union-add · stream-add | `subpages/stream/space-form` | `kind=union|stream`；union 另带 `type/typeName`；编辑带 `id` |
| connect-partners-list · connect-customer-list | `subpages/connect/member-list` | `kind=partner|customer` · `id` · `roles` · `role` |
| stream-group-list · template-group-list-merchant | `subpages/stream/group-list` | `kind=stream|merchant` · `level` · `pid` · `name` |
| group-select-list · template-select-list | `subpages/stream/picker` | `kind=streamGroup|stream|seller` · `mode=single|multi` · `selected=ids`；回传 `picked` |
| 其余 17 页 | 各自保留 | — |
| pages/space | Tab 组件 `ic-space` | 挂 00 的 Tab 壳 |

## 五 · 原型与代码的对应

{cols: 26% 40% auto}

| 原型元素 | 源文件 | 现状（缺陷均在对应小节"重构调整"中修正） |
|---|---|---|
| 互联三 tab + 五卡 + 列表 + 企业主页 | `src/pages/space/index.tsx` | 新版分支 `version !== 'oldVersion'`；企业主页为常量 |
| Alliance 卡 | `src/pages/space/Components/Alliance/index.tsx` | 点击已注释 |
| 专题卡 Content | `src/pages/space/Components/Content/index.tsx` | 调用处注释，不重构 |
| 添加联盟 | `src/subpages/union/union-add/index.tsx` | 可用；分组 Picker 注释 |
| 合作计划 13 页 | `src/subpages/connect/*` | 可用；data-radar 为静态 |
| 上下游中枢 | `src/subpages/stream/index.tsx` | 可用；部分统计写死（1000 人、伙伴总数 0、活跃 0） |
| 上下游/商家 10 页 | `src/subpages/stream/*` | 可用，若干回传 bug（第六节） |

## 六 · 与实际运行的差距

{cols: 5% 30% 30% auto}

| # | 现象（源码推断） | 源码依据 | 重构后行为 |
|---|---|---|---|
| 1 | 点换量/城市小卡会先后触发两次 navigateTo（自身 + 冒泡到星图大卡） | 两张小卡嵌在 `.start_top`（onClick=星图）内部 | 五张卡独立，一次点击一次跳转（2.1） |
| 2 | 新版仍请求一次 `GET /sc/v2/.../activities?type=CONNECT_SPACE`，结果不展示 | `getConnectListFn` 无版本判断 | 删除 |
| 3 | 白色固定头上状态栏文字为白色 | `setNavigationBarColor(frontColor #ffffff)` | 前景黑色 |
| 4 | 新建联盟返回后列表不刷新 | 组件无 didShow | eventChannel 回传后刷新 |
| 5 | 联盟 tab 按 creatorId/memberId 过滤，但创建联盟时未写 creatorId | union-add 提交体 | 创建写 creatorId（后端确认过滤字段） |
| 6 | connect-edit `init=true` 保存后 `switchTab('/pages/index/index')` 失败 | `pages/index` 仅作组件 | navigateTo 进入、保存后 navigateBack |
| 7 | 首页 owner 进入报备列表时 `role=undefined`，被当作非 owner 过滤 | activity-card-one 只在非 owner 时 setRole | 首页按身份传 role |
| 8 | connect-introduce 头像永远不显示 | `getSellerInfo()` 解构错 | 正确取 logo |
| 9 | connect-market 竖 tab 与内容错位一格 | `AtTabsPane index={index+1}` | 正确索引 |
| 10 | stream-detail「选择已有商户」添加不落库，只有移除生效 | `finishShopSelectList` 处理函数注释 | `picker` 回传后合并写回 actors |
| 11 | 下游"创建时间"显示当前时间；数据图表为写死数组 | `new Date()` · `[1,2,4,7,1,0,9]` | 显示真实时间字段；图表隐藏（七·Q2） |
| 12 | 中枢"1000 人"写死、伙伴总数恒 0；两 tab 动态互相覆盖 | `stream/index.tsx` | 占位隐藏（七·Q2）；动态分开存 |
| 13 | 商家详情关联项跳 `/subpages/merchants/opportunity-detail`（未注册） | stream-seller-detail | 只读不可点 |
| 14 | pos-add 标签写在 `formData.tags`，提交的是 `metadata.tags`，标签丢失 | pos-add onSubmit | 写入 `metadata.tags` |
| 15 | 商家分组添加/移除失效 | `selectShopList` 字段名错；`onHandleRemove` 与 `handleRemove` 不一致 | 统一 `picked` |
| 16 | 「不选择分组」后写入 `catalogs:[{id:undefined}]` | stream-detail chooseOver | 写 `catalogs: []` |
| 17 | 上下游海报码把 space id 当作合作计划 id 打开 connect-detail | stream-detail InfoPage `qrcode` | 先隐藏，落地页待定（七·Q3） |
| 18 | 上下游列表/总数混入联盟 | `notTypes` 注释 | 排除联盟类型 |

运行截图：本轮未取得企微真机截图，以上均为源码推断；上线前真机核对第 1、3、6 项。

## 七 · 待确认与规划

{cols: 6% auto}

| # | 项 |
|---|---|
| Q1 | [[待确认: 企业主页写死"上海飞冰科技"数据与"查看详情"企业 `wwa0eca081a49d28e9`——改成当前企业还是保留。建议默认：改成当前企业；合作品牌、联系方式无数据源则隐藏这两个子 tab]] |
| Q2 | [[待确认: 占位指标接哪个接口或先隐藏——数据雷达整页、中枢"1000 人/伙伴总数/活跃"、上下游详情折线、商家详情"跟进记录"。建议默认：先隐藏]] |
| Q3 | [[待确认: 上下游详情二维码扫码后应落到哪里。建议默认：先隐藏二维码]] |
| — | [[规划: 联盟卡详情页、联盟编辑/解散能力（源码无）]] |
