---
title: 互联 Tab 原型
subtitle: 互联 Tab 组件 + 添加联盟 + 互联活动 12 页 · 11 组 38 屏高保真原型，照新版原生源码还原（三种身份、浮层、表单、空状态）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-connect/index.wxml, miniprogram/components/tab-connect/index.js, miniprogram/components/tab-connect/alliance-card/index.js, miniprogram/services/connect.js, miniprogram/subpages/stream/space-form/index.js, miniprogram/subpages/connect/utils.js, miniprogram/subpages/connect/connect-detail/index.js, miniprogram/subpages/connect/connect-edit/index.js, miniprogram/subpages/connect/components/media-editor/index.js, miniprogram/subpages/connect/connect-introduce/index.js, miniprogram/subpages/connect/connect-data-radar/index.js, miniprogram/subpages/connect/member-list/index.js, miniprogram/subpages/connect/connect-apply-list/index.js, miniprogram/subpages/connect/connect-partners-school/index.js, miniprogram/subpages/connect/connect-market/index.js, miniprogram/subpages/connect/connect-report-list/index.js, miniprogram/subpages/connect/connect-report-edit/index.js, miniprogram/subpages/connect/connect-investment/index.js, miniprogram/subpages/connect/connect-plan/index.js, docs/design/_mockups/20-tab-connect/index.html, src/pages/space/index.tsx, src/subpages/union/union-add/index.tsx, src/subpages/connect/connect-detail/index.tsx, src/subpages/connect/connect-edit/index.tsx, src/subpages/connect/connect-partners-list/index.tsx, src/subpages/connect/connect-customer-list/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 底栏「互联」（仅管理员）进 Tab 组件 `tab-connect`；互联活动各页从首页互联活动卡、首页首次进入弹窗和邀请小程序码进入。
> **② 主屏** —— 互联 Tab：自定义白头上三个子页（合作广场 / 联盟 / 企业主页）；合作广场上半是五个联盟入口块，下半按类型 Tab 列 `alliance-card`。
> **③ 关键状态** —— 骨架、按页空态（暂无联盟 / 暂无伙伴 / 暂无申请…）、加载失败重试；互联活动详情的发起方 / 伙伴 / 意向方三种视角、选择加入角色浮层与活动设置菜单、申请中。
> **④ 画法** —— 每屏照 `miniprogram/` 源码还原当前原生实现，只把动态值换成示意数据；原版 → 新版的差别集中在「五 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/20-tab-connect/index.html`。结构见 [互联 Tab 架构](connect-architecture.md)。

## 一 · 入口与位置

**互联 Tab 是 Tab 壳里的组件，只对管理员显示；互联活动各页不从互联 Tab 进入，而是从首页与小程序码进入。**

{cols: 28% 36% auto}

| 入口 | 落点（原生路由） | 条件 |
|---|---|---|
| 底栏「互联」 | Tab 壳 `pages/page-tabBar/index` 里的 `tab-connect` 组件 | 企业微信内 + 职位 ADMIN |
| 合作广场 › 联盟入口块 | 添加联盟 `subpages/stream/space-form/index?kind=union&type=&typeName=` | 同上 |
| 企业主页 › 查看详情 | 客户 › 企业详情 `subpages/customer/seller-detail/index?id=<当前企业>` | 同上 |
| 首页互联活动卡 › 已签约 | 互联活动详情 `subpages/connect/connect-detail/index?id=` | 首页管理员区块 |
| 首页互联活动卡 › 查看全部 / 商品采购 / 活跃补贴报备 | 伙伴学堂 / 互联商城 / 报备列表 | 报备仅白名单活动 `CONNECTID` |
| 首页首次进入弹窗 › 去创建 | 新建互联活动 `connect-edit/index?type=WECHAT_MOMENTS&init=true` | 企业首次使用 |
| 邀请小程序码 | 互联活动详情 `connect-detail/index?scene=` | 扫码；企业微信内 |

## 二 · 主屏 · 互联 Tab

**合作广场建联盟并按类型浏览；联盟子页看我发起 / 我参与的；企业主页取当前企业。**

![fig:ui-connect-01]

{cols: 18% 46% auto}

| 区域 | 画的是什么 | 数据 |
|---|---|---|
| **自定义头** | 白底无标题，高度与胶囊对齐；左对齐子页「合作广场 / 联盟 / 企业主页」，选中项黑字 + 青色短下划线；状态栏黑字 | 常量 |
| **联盟入口块** | 五个浅灰块，各自独立点击：左大块星图联盟（图标 + 标题 + 「达人探店机构合作」）；右上换量联盟「私域流量换量合作」、城市联盟「城市业务拓展合作」；下排抖音联盟「抖音推广合作联盟」、采购联盟「集采合作联盟」 | `services/connect.js` `ALLIANCE_TYPES` |
| **类型 Tab** | 横滑：星图联盟 · 换量联盟 · 城市联盟 · 抖音联盟 · 采购联盟 | 星图 `STARMAP_ALLIANCE` · 换量 `EXCHANFGE_ALLIANCE`（原拼写）· 城市 `CITIES_ALLIANCE` · 抖音 `TIKTOK_ALLIANCE` · 采购 `PROCUREMENT_ALLIANCE` |
| **联盟卡** | `alliance-card`：封面（无则浅色底 + 该类型图标）、类型徽标 + 名称、「招募要求：…」（缺省「暂无招募要求」）、时钟 + 创建时间、「创建人：」企微名、标签、右侧「企业数」+ 进度圈装饰图 | `spaces`：`metadata.logo / typeName / staffItem`、顶层 `type`、`brief`、`tags`、`actors.length` |
| **联盟子页** | 白卡里灰底分段「我发起的 / 我参与的」，下面是同样的联盟卡 | `spaces?creatorId=` / `?memberId=`（员工 name） |
| **企业主页 · 企业介绍** | 三个等分子页「企业介绍 / 合作品牌 / 联系方式」；「企业概况」卡：公司名称、法人代表、注册资金、成立时间、公司地址、行业类型、员工规模、企业介绍 +「查看详情 ›」；无数据源的项显示「—」 | `getSellerInfo()` 当前企业（C1） |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点任一联盟入口块 | `openPage` 添加联盟 `space-form?kind=union&type=&typeName=`；回传 `saved{type}` 后切到合作广场该类型并刷新 |
| 切子页 / 类型 Tab / 我发起的·我参与的 | 回到顶部，第 1 页重拉 |
| 点联盟卡 | 无动作 |
| 企业主页「查看详情」 | 企业详情 `seller-detail/index?id=<当前企业>` |
| 下拉刷新 | 当前子页重拉（企业主页重取企业信息） |
| 触底 | 合作广场与联盟每页 20 条续拉；底部「加载中… / 没有更多了」，失败「加载失败，点击重试」 |
| 回到 Tab（onShow） | 距上次加载超过 60 秒才重拉 |
| 加载中 | 两张骨架卡；企业主页五行骨架条 |

## 三 · 关键状态

### 3.1 互联 Tab 的空状态与企业主页另两页

![fig:ui-connect-02]

{cols: 26% auto}

| 状态 / 子页 | 表现 |
|---|---|
| 列表为空 | 合作广场「暂无联盟」；联盟子页「暂无联盟」+「去合作广场」（切回合作广场） |
| 合作品牌 | 暂无数据源，空态「暂无合作品牌」（C1） |
| 联系方式 | 「联系方式」卡四行：公司网址（有值时「复制」）、公众号、公司地址、联系人；暂无数据源，均显示「—」 |
| 无权限 | 非管理员底栏不显示「互联」（Tab 壳按职位过滤），不另画 |
| 错误 | 列表无数据时「加载失败，请稍后重试」+「重新加载」；企业主页「企业信息加载失败」+「重新加载」 |

### 3.2 添加联盟 · `subpages/stream/space-form/index?kind=union`

![fig:ui-connect-03]

与上下游共用表单页 `space-form`（页面实施归 [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md)）；`kind=union` 时如下。

{cols: 22% 44% auto}

| 区域 | 画的是什么 | 规则 |
|---|---|---|
| 头部 | 自定义导航 `nav-header`（品牌色）「添加{typeName}」；页签吸顶在导航下 | — |
| Tab | `tabs` 吸顶两等分「联盟 / 设置」 | — |
| 联盟 Tab | 联盟名称*（占位「请填写」）；招募要求*（文本框，占位「请填写招募要求」）；封面*（`image-upload` 单图） | — |
| 设置 Tab | 「管理员*」+「选择 ›」；已选人企微名带 × 可单个移除，未选「未选择」；「联盟标签」行 | 选人走企微选人；标签走 `compon/tag-picker?categoryCode=MERCHANT_TAG` |
| 底部 | `bottom-bar`「取消 / 保存」，提交中 loading | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 保存 | 依次 toast「请输入联盟名称」「请输入联盟简介」「请上传封面」（切到联盟 Tab）、「请选择管理员」（切到设置 Tab）；通过后 `POST spaces`（`type`、`brief`、`members`、`creatorId`、`metadata.isUnion='yes' / typeName / logo / staffItem`） |
| 成功 | toast「创建联盟成功」，回传 `saved{type}`，0.8 秒后返回 |

## 四 · 合作计划（互联活动）

### 4.1 合作计划详情 · `subpages/connect/connect-detail/index`

**标题「互联活动」；按身份显示功能列表与身份提示，意向方在页内申请加入。**

![fig:ui-connect-04]

{cols: 18% 46% auto}

| 区域 | 画的是什么 | 数据 |
|---|---|---|
| **头部** | 左侧 120rpx 圆角方框封面（完整显示，点击看大图）；粗体名称；时钟 + 创建时间（到秒）；右侧状态胶囊（审核中 / 进行中 / 未公开 / 已结束），发起方带下拉 | `media` COVER、`name`、`status` |
| **身份提示** | 伙伴 / 客户「我是：{角色}」；意向方「{邀请企业} 邀请你加入」 | `detectIdentity`、`scene.sid` |
| **功能列表** | 白底行：左图标 + 标题 + 箭头（申请管理带待审核数角标）：基本信息 · 招商计划 · 邀请二维码 · 数据雷达 · 伙伴管理 · 客户管理 · 报备列表 · 伙伴学堂 · 互联商城 · 申请管理 · 活动设置 | 显隐见下表 |
| **申请表单** | 意向方未加入时：加入角色*（原生 picker，占位「请选择角色」；码里带角色时不显示）、联系人*（「请填写联系人昵称」）、联系电话*（「请填写联系电话」） | `partnerRole + customerRole` |
| **底部按钮** | 非发起方：通栏「申请加入」/「申请中」（禁用）/「已加入」（禁用）；申请中上方「已提交申请，等待发起方审核」 | `stage` |

{cols: 22% 26% auto}

| 功能 | 谁能看到 | 去向 |
|---|---|---|
| 基本信息 | 全部 | `connect-introduce/index?id=` |
| 招商计划 | 发起方 | `connect-investment/index?id=` |
| 邀请二维码 | 全部 | 浮层（4.2） |
| 数据雷达 | 发起方 | `connect-data-radar/index?id=` |
| 伙伴管理 / 客户管理 | 发起方、伙伴 | `member-list/index?kind=partner｜customer&id=&roles=&role=` |
| 报备列表 | 发起方、伙伴；仅白名单活动 `CONNECTID` | `connect-report-list/index?id=&role=` |
| 伙伴学堂 | 发起方、伙伴；配置了内容目录 | `connect-partners-school/index?id=<guideCatalogId>` |
| 互联商城 | 发起方、伙伴；配置了关联门店 | `connect-market/index?sellerId=&shopId=<marketShopId>` |
| 申请管理 | 发起方（有待审核时显示数量） | `connect-apply-list/index?id=` |
| 活动设置 | 发起方 | 原生操作菜单（4.2） |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点状态胶囊（发起方） | 原生 picker 列出另外两种（不公开 / 公开 / 结束）→「提交中」→ `PUT` 活动 → toast「状态更新成功」并静默重拉 |
| 申请加入 | 校验「请选择角色」「联系人不能为空」「请输入正确的联系电话」→ 按钮 loading → `POST partners`（`state=apply`，带邀请企业与邀请人）→ toast「申请已提交」，按钮变「申请中」 |
| 进入 / 回到页面 / 下拉 | 首次 `onLoad` 加载；之后 `onShow` 与下拉静默重拉活动与身份 |

### 4.2 合作计划详情的浮层与状态

![fig:ui-connect-05]

{cols: 26% auto}

| 状态 / 浮层 | 表现 |
|---|---|
| 邀请二维码 | `popup`「选择加入角色」，逐行列出伙伴角色 + 客户角色（无则「未配置角色」）；点一行「生成中」→ 生成小程序码（scene 带 id、角色、邀请企业、邀请人）并图片预览，失败 toast「图片加载失败」 |
| 活动设置 | `wx.showActionSheet`「编辑 / 删除」；编辑 → `connect-edit/index?id=` |
| 删除 | `showModal`「删除互联活动」+ 后果说明，红色「删除」；确定后「删除中」→ toast 接口 message（缺省「删除成功」）并返回 |
| 申请中 | 申请表单收起，提示「已提交申请，等待发起方审核」，底部「申请中」禁用 |
| 活动不存在 / 码失效 | 空态「互联活动不存在或已删除」或「二维码已失效」+「返回首页」（`reLaunch` 壳） |
| 企业微信外打开 | toast「请使用企业微信打开」后 `reLaunch` Tab 壳 |
| 演示计划（`id` 缺省或 `PLAN_CASE`） | 显示「初始化合作计划案例」（未公开），只有基本信息、邀请二维码与禁用的申请表单（角色「合作人员」，联系人与电话为空）；点基本信息、邀请二维码、申请加入都 toast「合作计划案例不允许操作」 |

### 4.3 新建 / 编辑合作计划 · `subpages/connect/connect-edit/index`

![fig:ui-connect-06]

{cols: 18% 46% auto}

| 区域 | 画的是什么 | 数据 |
|---|---|---|
| 标题 | 「新建互联活动」；编辑时「编辑互联活动」 | — |
| 第一张卡 | 计划名称*（占位「请输入名称」）、关联门店（原生 picker）、所属分类（右侧小标签，未选「请选择」）、伙伴学堂（原生 picker）、计划封面*（`image-upload` 单图） | `name`、`metadata.marketShopId`、`catalogs`（`CONNECT_SPACE` + 「未分类」）、`metadata.guideCatalogId`（`CONTENT`）、`media` COVER |
| 第二张卡 | 伙伴角色* / 客户角色*：标题、逗号拼接的角色（无则「未设置」）、青色「编辑」 | `metadata.partnerRole / customerRole` |
| 第三张卡 | `media-editor` 图文介绍：每块类型名 + 上移 / 下移 / 删除图标 + 内容；底部类型行 大图 · 文字 · 视频 · 更多（小图 / 位置） | `media` |
| 底部 | `bottom-bar`「取消」+「保存互联活动」；`init=true` 时只有「保存互联活动」 | — |
| 所属分类浮层 | `popup`「所属分类」；分类标签可多选，新建默认选中「未分类」；底部「确定」只关浮层 | — |
| 编辑角色浮层 | `popup`「编辑角色」；圆角标签带 ×；「+新增」→ 输入框（「请输入角色名称」）+「保存」；底部「关闭」 | 重名 toast「角色已存在」 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 保存 | 依次 toast「名称不能为空」「请上传封面」「请编辑伙伴角色」「请编辑客户角色」→ loading → 新建 `POST` / 编辑 `PUT` 活动（`type=CONNECT_SPACE`）→ toast「保存成功」，0.8 秒后返回 |
| 保存（`init=true`） | 另补写企业 `metadata.initApp`（首页已写则跳过），再返回首页 |
| 加载失败 | 「加载失败，请稍后重试」+「重新加载」 |

### 4.4 合作计划（基本信息）· 伙伴 / 客户管理 · 数据雷达

![fig:ui-connect-07]

**基本信息** `connect-introduce/index?id=`（标题「基本信息」）：封面铺在顶部；发起企业 logo + 活动名压在封面上；下方白卡：时钟 + 创建时间、图文介绍（`media-view`，无则「暂无介绍」）。只在进入与下拉时加载；失败「互联活动不存在或加载失败」。

**伙伴管理 / 客户管理** `member-list/index?kind=partner｜customer`（一页两用）：

{cols: 18% 30% 30% auto}

| 页 | 标题 | 主标题 / 副标题 | 过滤与交互 |
|---|---|---|---|
| 伙伴管理 | 伙伴管理 | 企业简介（无则企业名）/ 企业名 + 青色角色胶囊 | `roles=伙伴角色`；下拉、触底；点行进企业详情（`hide=true`） |
| 客户管理 | 客户管理 | 企业名 / 企业简介（无则企业名）+ 角色胶囊 | `roles=客户角色`；下拉、触底；点行进企业详情 |

两页都按 `partners?state=agreed&activityId=&pageSize=20` 分页，每条一行（logo、主标题、副标题 + 角色、箭头）；非发起方追加 `inviterSellerId=当前企业`。空态「暂无伙伴 / 暂无客户」。

**数据雷达** `connect-data-radar/index?id=`：`tabs`「总览 / 合作统计 / 伙伴画像 / 客户画像」（后两页「开发中~」）；总览「昨日数据」五格（新增伙伴数、新增客户数、新增用户数、新增门店数、新增桌台数）数字与日 / 周 / 月环比都显示「—」；「对比数据」卡：对比指标「新增伙伴数/新增客户数」+「暂无数据」；合作统计分「伙伴 / 客户 / 门店 / 好友」+「日期范围」近7天 / 近30天 +「暂无数据」。整页不请求接口（B1）。

### 4.5 申请列表 · `subpages/connect/connect-apply-list/index`

![fig:ui-connect-08]

{cols: 18% auto}

| 区域 | 画的是什么 |
|---|---|
| 卡片头 | 「申请成为：」+ 青字角色；右侧小按钮「同意」（实心）「拒绝」（描边），处理中置灰 |
| 申请企业 | 圆形 logo、企业名、企业简介（有才显示）、「联系人：」+「拨打电话」（不展示号码） |
| 邀请方 | 有邀请企业时：分隔线、「邀请方：」、邀请企业 logo 与名称（缺省「未知」）、「邀请人：」（缺省「未知」） |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 同意 | 直接写 `state=agreed` → toast「操作成功」→ 该条就地移除 |
| 拒绝 | `showModal`「拒绝申请」二次确认（红色「拒绝」）→ 写 `state=reject` → 就地移除 |
| 拨打电话 | `wx.makePhoneCall` |
| 列表 | `partners?state=apply&activityId=`；下拉 + 触底；空态「暂无申请」 |

### 4.6 伙伴学院 · 商品采购

![fig:ui-connect-09]

**伙伴学堂** `connect-partners-school/index?id=<guideCatalogId>`：吸顶 `search-bar`（占位「请输入名称」，按 `titleLike` 搜）+ 排序图标；排序图标弹原生操作菜单「按添加时间排序 / 按权重排序」，当前项带升降箭头，再点同项切换升降，默认 `order,desc`。每条内容一行：缩略图 + 标题 + 箭头，点进 [服务指引详情](../10-tab-home/home-prototype.md) `pages/guide/index?id=`。`contents?type=SHOUTING&status=PUBLISHED&pageSize=10` 触底分页，可下拉；空态「暂无数据」。

**互联商城** `connect-market/index?sellerId=&shopId=`（标题「互联商城」）：左侧纵向分类 Tab（取商品第一个分类，无则「未分类」）；右侧商品行：方图、名称、简介（单行省略）、价格位青色「去小店查看」。点商品 `navigateToMiniProgram` 打开微信小店首页（不带商品）。`products?type=VIRTUAL_PRODUCT&status=ON&pageSize=500` 一次取完，下拉重拉；左右按同一索引联动；空态「暂无数据」。

### 4.7 活跃补贴报备

![fig:ui-connect-10]

**报备列表** `connect-report-list/index?id=&role=`：白底条目为报备企业名 +「报备状态：」（提交申请 / 受理中 / 报备成功 / 报备驳回，按色着色）、「更新时间：」、「申请企业：」；点条目进报备页；底部 `bottom-bar`「新增报备」。`role` 缺省时按活动归属判定；`role !== 'owner'` 时追加 `sellerId=当前企业`。`onShow` 重拉，下拉 + 触底；空态「暂无报备」。

**活跃补贴报备** `connect-report-edit/index?id=&role=`：

{cols: 18% 46% auto}

| 区域 | 画的是什么 | 规则 |
|---|---|---|
| 白卡 | 居中「通过企业服务码报备」、灰字「可在客户的企业微信上门服务模块中查看企业服务码」 | — |
| 报备企业 | 「报备企业：」+ logo + 名称（新建默认本企业，不可报备时「请选择」）+ 下箭头 | 已有报备点击 toast「不可修改报备企业」 |
| 服务码 | `code-input` 6 格，只收字母数字并转大写 | — |
| 报备按钮 | 「报备」，已有报备或不满 6 位禁用；已有报备且状态为提交申请 / 驳回时下方「修改信息」 | — |
| 步骤条 | 卡下 `steps` 提交 → 受理 → 结果（完成打勾，驳回打叉） | apply=1 / processing=2 / done·fail=3 |
| 发起方区 | 第 1 步后「开始受理」；第 2 步后白卡「报备结果：请选择」（原生 picker：报备成功 / 报备驳回）、驳回时文本框「驳回原因...」、「提交结果」 | 仅 `role=owner` |
| 断点重试 | 写入中途失败时「部分步骤未完成，点此重试」 | — |
| 驳回原因 | 结果为驳回时卡下「驳回原因：…」 | `description` |
| 选择报备企业 | `popup`「请选择报备企业」：搜索栏（「搜索企业名称」）+ 列表；首行本企业「名称(本企业)」，其余为本企业邀请的伙伴，触底分页；右侧状态（未报备 / 提交申请 / … / 报备成功），非「未报备」置灰不可选；无数据「暂无可报备企业」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 报备 | 校验「请选择报备企业」「请输入 6 位企业服务码」→ `POST contents {type:'SUBSIDY_REPORT', target:{id:CONNECTID}, metadata:{applySeller, reportSeller, status:'apply'}}` 并回写伙伴 `reportStatus` → toast「提交成功」；编辑 `PUT` → 「修改成功」 |
| 开始受理 | 顺序写 `status=processing` 与伙伴 `reportStatus` → toast「修改成功」 |
| 提交结果 | 未选 toast「请选择结果状态」；驳回未填 toast「请输入驳回原因」；顺序写原因 → 状态 → 伙伴 `reportStatus`，失败停在断点可重试 |

### 4.8 招商计划

![fig:ui-connect-11]

**招商计划** `connect-investment/index?id=`：顶部白条两栏「年度计划 N」「已完成 M」；每条计划一行（青色竖条 + 计划名 + 已完成标记 + 箭头），点行编辑；底部 `bottom-bar`「制定计划」。读活动 `metadata.planV`，`onShow` 与下拉重拉；空态「暂无招商计划」。

**制定 / 编辑计划** `connect-plan/index?id=&code=`（标题「招商计划」）：白卡「请输入你的计划名称」+ 输入框；当前步标题「请输入你的年度计划 / 季度计划 / 月度计划」与两项（年度新增门店数、年度重点城市 / 第一季度新增门店数、第一季度重点城市 / 本月新增门店数、本月重点城市）；卡下 `steps`「年度计划 / 季度计划 / 月度计划」（可点切换）；「状态: 未完成 / 已完成」开关；编辑时红色「删除」；底部「下一步 / 下一步 / 提交」。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 下一步 | 只在本页切步 |
| 编辑进入 | 从年度步开始，其余步打勾 |
| 提交 | 七项逐项校验（「请输入{项}」并切到所在步；门店数须整数）→ loading → 先取最新 `planV` 按 `code` 合并写回 → toast「保存成功」并返回 |
| 删除 | `showModal`「删除计划」二次确认 → 取最新后去掉本项写回 → toast「删除成功」并返回 |

## 五 · 重构调整

屏里画的是新版原生实现；下表列原版（Taro）→ 新版的差别。

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 换量 / 城市小卡嵌在星图大卡里，一次点击先后触发两次跳转 | 五张卡各自独立，一次点击一次跳转 |
| 新版仍请求一次互联活动列表，结果不用 | 删除 |
| 白色头部上把状态栏文字设成白色，看不见 | 状态栏前景随头部底色（白头用黑字） |
| 三个列表 pageSize 20 却没有触底，只显示前 20 条；分页游标是模块变量 | 都接触底分页；游标放组件实例 |
| 下拉刷新只对合作广场生效，其余子页一直转圈 | 三个子页都刷新并停止 |
| 新建联盟返回后列表不刷新 | eventChannel 回传 `saved{type}`，切到该类型并刷新 |
| 联盟卡类型徽标读 `metadata.type`，创建时类型写在顶层 `type`，徽标从不显示 | 按顶层 `type / typeName` 显示类型徽标 |
| 「我发起的 / 我参与的」按 creatorId 过滤，但创建时没写 creatorId | 创建联盟时写 `creatorId`（后端是否按此过滤见七） |
| 企业主页三子页写死另一家企业，「查看详情」跳写死企业 | 改为当前企业；企业概况无数据源的项与联系方式显示「—」，合作品牌空态「暂无合作品牌」（C1） |
| 无封面时用测试域名的默认图 | 浅色底 + 该联盟类型图标 |
| 列表空状态一律「暂无数据」 | 按页给文案：暂无联盟 / 暂无伙伴 / 暂无客户 / 暂无申请 / 暂无报备 / 暂无招商计划，联盟子页空态带「去合作广场」；伙伴学堂与互联商城仍为「暂无数据」 |
| 添加联盟是独立页 `subpages/union/union-add`（青色自定义头 + 返回箭头，taro-ui 两等分 Tab）；管理员块无标题，+ / − 都是重新选人；并行请求一次不用的分组列表；校验不切 Tab；底部深色「取消」+ 青色「创建」，无 loading、失败无提示 | 并入 `space-form?kind=union`（自定义导航（品牌色）「添加{类型}」，底部「取消 / 保存」）；加「管理员*」标题，一个「选择」入口带已选、可单个移除；删掉无用请求；缺项切到对应子页；loading + 失败提示。校验文案沿用原「请输入联盟简介」 |
| 合作计划详情 scene 用正则从配置串里抠参数，抠不到直接报错 | 统一 `parseScene()`，失败提示「二维码已失效」 |
| 申请加入提交中无 loading，响应前可重复点 | 提交中 loading；成功 toast「申请已提交」，按钮「申请中」并禁用，副标题「已提交申请，等待发起方审核」 |
| 计划设置用无标题浮层，先「删除计划」后「编辑计划」；删除确认只有「确认要删除该计划?」 | 改名「活动设置」，`wx.showActionSheet`：编辑 / 删除；删除确认标题「删除互联活动」+ 后果说明、红色「删除」 |
| 详情无身份提示 | 伙伴 / 客户显示「我是：{角色}」；意向方显示「{邀请企业} 邀请你加入」 |
| 活动不存在时空白 | 空状态「互联活动不存在或已删除」（码失效「二维码已失效」）+「返回首页」 |
| 演示计划带写死的联系人与电话 | 演示数据不带联系人 |
| 首次进入 `redirectTo` 新建页，保存后 `switchTab` 到非 tabBar 页失败；传入的 `type` 被忽略 | 首页 `navigateTo`，保存后写 initApp 并 `navigateBack`；不再传 `type` |
| 新建 / 编辑保存无 loading，可重复提交 | 提交中 loading 防重复 |
| 基本信息页整页灰底 #999；头像取值写错，恒空；每次回到页面都重拉 | 页面底色统一；取发起企业 logo；只在进入与下拉时加载 |
| 数据雷达整页写死 0 与全 0 折线；「新增桌台数」重复；标题与切换项不一致 | 入口保留；数字与环比显示「—」、图表位「暂无数据」（B1）；去重、标题与切换项一致 |
| 伙伴管理、客户管理两个独立页；客户管理不能下拉；空态只有「暂无数据」 | 合并 `member-list`；都可下拉；空态「暂无伙伴 / 暂无客户」 |
| 申请同意 / 拒绝无确认，操作后整表重拉；联系电话明文 | 拒绝二次确认；就地移除；号码不明文展示，点「拨打电话」 |
| 申请管理入口无待审核数量 | 有待审核时显示数量 |
| 伙伴学院不能下拉；排序菜单只能选字段 | 开下拉刷新；再点当前排序项切换升降（搜索占位仍「请输入名称」） |
| 商品采购左右错位一格；价格位固定「暂不出售」 | 按同一索引联动；价格位改「去小店查看」 |
| 首页的发起方进报备列表不带 role，被当成伙伴过滤 | 首页按身份传 role；本页缺省时按活动归属判定 |
| 报备列表把完成态写成「报备完成」，报备页写「报备成功」 | 统一「报备成功」；列表保留三行版式，状态文字按状态着色 |
| 新增报备的报备企业默认「请选择」 | 默认本企业 |
| 报备结果分三次写且不等待，中途失败状态不一致；`reportStatus` 写到写死企业 | 顺序执行、失败显示「部分步骤未完成，点此重试」；企业与活动 id 读 `config/index.js` 的 `CORPID` / `CONNECTID` |
| 招商计划整数组覆盖写，多人编辑互相覆盖；提交前固定等 2 秒；只校验四项且只提示「存在空值」；编辑时停在月度步；删除无确认；编辑也提示「创建成功」；列表触底重复请求 | 先取最新再按 code 合并；去掉等待改 loading；七项逐项提示；编辑从年度步开始；删除二次确认；提示「保存成功」；列表不触底，`onShow` 重拉 |
| 页面标题不统一：合作计划详情 / 新建合作计划 / 合作计划 / 伙伴学院 / 商品采购 / 申请列表 | 与首页一致：互联活动 / 新建互联活动 / 基本信息 / 伙伴学堂 / 互联商城 / 申请管理（C12） |
| 互联 Tab 组件 `pages/space`，taro-ui `AtTabs` / 公共 `Empty`；加载中弹微信「加载中」浮层，请求失败无提示 | 原生组件 `tab-connect` + `alliance-card`；骨架卡加载，失败「加载失败，请稍后重试 · 重新加载」，不弹后端原话 |
| 切回互联 Tab 即重新挂载并请求 | 仍按壳的规则挂载；`show()` 距上次加载超过 60 秒才重拉 |
| 企业主页「企业概况」五行写死；合作品牌两行常量，点行 toast「暂未开发」；联系方式常量，可复制 | 企业概况取当前企业并补「行业类型 / 员工规模 / 企业介绍」三行，无数据源显示「—」；合作品牌空态；联系方式四行「—」 |
| 详情头部 160px 通栏封面（logo 放大裁切） | 120rpx 圆角方框完整显示，点击看大图 |
| 详情在企业微信外 toast 后 `redirectTo` 商城 | toast「请使用企业微信打开」后 `reLaunch` Tab 壳（A1） |
| 详情 `useDidShow` 与下拉都整页重拉（带「加载中」） | 首次 `onLoad` 加载，`onShow` / 下拉静默重拉；状态修改带「提交中」，生成码带「生成中」 |
| 邀请二维码用无标题 taro-ui 浮层 | `popup`「选择加入角色」；无角色时「未配置角色」 |
| 编辑页「伙伴学院」选择器；图文介绍类型 大图 · 快捷加粉 · 文字 · 视频 · 更多 | 「伙伴学堂」选择器；`media-editor` 类型 大图 · 文字 · 视频 · 更多（小图 / 位置），无「快捷加粉」 |
| 编辑页加载失败无处理；角色可重复添加 | 「加载失败，请稍后重试 · 重新加载」；重名 toast「角色已存在」 |
| 申请电话明文；同意 / 拒绝后 toast「操作成功」并下拉整表重拉 | 只显示「拨打电话」；处理中按钮置灰，成功后就地移除 |
| 报备企业选择浮层无分页 | 搜索 `sellerNameLike` + 触底分页；无数据「暂无可报备企业」 |
| 招商计划列表空态「暂无数据」 | 「暂无招商计划」；已完成的计划行显示「已完成」 |

## 六 · 与实际运行的差距

本版各屏按新版源码（`components/tab-connect`、`subpages/connect/*`、`subpages/stream/space-form` 的 `index.wxml` / `index.js`）还原，尚未与企业微信中实际运行逐屏核对；`_mockups/_real/` 暂无本节点截图。上线前真机优先核对：自定义白头与状态栏黑字、互联商城左右联动、首次进入保存后的返回、报备断点重试。

## 七 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| C1 | [[待确认: 企业主页三子页写死另一家企业的数据，「查看详情」也打开那家企业。建议默认：改为当前企业，合作品牌、联系方式无数据源则隐藏]] |
| B1 | [[待确认: 数据雷达接哪个统计接口。建议默认：接口确定前隐藏活动详情里的入口；当前实现保留入口，页内数字显示「—」]] |
| C11 | [[待确认: 原首页首次进入弹窗文案是「前去创建计划任务」，实际打开的是新建互联活动。建议默认：文案改为「先创建一个互联活动」，落点不变；当前实现为「创建第一个互联活动」+「跳过 / 去创建」（首页节点同步）]] |
| A20 | [[待确认: 新版互联 Tab 没有任何互联活动入口，活动只能从首页卡与小程序码进入。建议默认：本期保持，不在互联 Tab 加活动列表]] |
| C12 | [[待确认: 页面命名统一为互联活动 / 伙伴学堂 / 互联商城（原合作计划 / 伙伴学院 / 商品采购）。建议默认：按首页用词统一]] |
| D10 | [[待确认: 联调时后端确认 `spaces` 是否支持按 `creatorId / memberId` 过滤（「我发起的 / 我参与的」依赖）。建议默认：支持；不支持则前端按创建人与成员过滤当前页]] |
| — | [[规划: 联盟详情、编辑、解散（源码没有，需产品给出）]] |
