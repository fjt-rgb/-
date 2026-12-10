---
title: 首页 Tab 原型
subtitle: 首页 · 我的 · 服务指引详情 · 3 个原生页 · 4 组 12 屏高保真原型（照新版原生源码还原：管理员 / 非管理员、首次进入、骨架、下拉刷新、指标选择）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/components/tab-home/index.wxml, miniprogram/components/tab-home/index.js, miniprogram/components/tab-home/brand-card/index.js, miniprogram/components/tab-home/chart-block/index.js, miniprogram/components/home-activity-card/index.js, miniprogram/components/home-staff-card/index.js, miniprogram/components/nav-header/index.js, miniprogram/services/home.js, miniprogram/pages/me/index.wxml, miniprogram/pages/me/index.js, miniprogram/pages/guide/index.js, docs/design/_mockups/10-tab-home/index.html, src/pages/index/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 企业微信里打开小程序默认落在首页 Tab（`tab-home` 组件）；头像行进「我的」`pages/me/index`，互联活动卡的服务指引条目进「服务指引详情」`pages/guide/index`。
> **② 主屏** —— `nav-header` 青色顶栏 + 头像行 + 企业卡 +（管理员）`home-activity-card` 与 `brand-card` + `home-staff-card`。
> **③ 关键状态** —— 管理员 / 非管理员、首次进入确认框、骨架加载、下拉刷新保留旧数据、加载失败重试、数据指标原生 picker。
> **④ 与原版的差别** —— 图画的是当前原生实现：原写死 0 的格子显示「—」、无接口的图为空坐标「暂无数据」；原版 → 新版的差别见第六节「重构调整」。
> **⑤ 现状** —— 高保真原型，照 `miniprogram/` 源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/10-tab-home/index.html`。结构见 [首页 Tab 架构](home-architecture.md)。

## 一 · 入口与位置

**首页是 Tab 壳里的第一个 Tab 组件 `tab-home`，不是独立路由；所有职位都能看到，内容按职位裁剪。**

{cols: 26% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 打开小程序 / 底栏「首页」 | 首页 Tab | 企业微信内；企业微信外壳内显示「请在企业微信中打开飞冰互联」 |
| 首页头像行 | 我的 `pages/me/index` | — |
| 互联活动卡 › 服务指引条目 | 服务指引详情 `pages/guide/index?id=` | 活动配置了 `guideCatalogId` 且有已发布内容 |
| 互联活动卡 › 查看全部 / 已签约 / 常用工具 | 伙伴学堂 / 互联活动详情 / 互联商城 / 报备列表 | 管理员 |
| 我的 › 我的订单 / 我的兑换券 | 订单列表（`type=corp`）/ 兑换券列表 | — |

## 二 · 主屏

**管理员依次看到企业卡、每个互联活动一张卡、品牌数据卡、员工数据卡；其他职位只有企业卡与员工数据卡。**

![fig:ui-tab-home-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **顶栏** | `nav-header theme=brand` 青底（`#13c2c2`）白字，高度与胶囊对齐：企业简称 → 企业名 → 「飞冰互联」 | `seller.description / name` |
| **头像行** | 青底；90rpx 圆角方头像 + 姓名（`ww-open-data` userName，取不到用员工姓名，加载中为骨架条）+ 白色右箭头 | `wx.qy.getAvatar`、员工档案 |
| **企业卡** | `card` 上移压住青底；企业名（取不到「未知企业」，加载中骨架条）；管理员右侧「查看信息 ›」 | `getSellerInfo()` |
| **互联活动卡**（管理员，每个活动一张） | `home-activity-card`：标题「活动名 · 已签约 ›」；灰底统计条 4 格：伙伴数 / 商户数（实时统计）、门店数 / 采购业绩「—」；两组 `chart-block`（「日期范围」近7天 · 近30天 +「数据指标」下拉 + 折线，无接口为空坐标「暂无数据」）；「服务指引」前 5 条（超过 5 条「查看全部 ›」）；「常用工具」商品采购（指定活动另有「活跃补贴报备」） | `activities`（自己的）、`v3 partners`（参与的）、`partners?activityId=`、`contents?catalogId=` |
| **品牌数据**（管理员） | `brand-card`：统计条门店数 / 客户数 / 客户群数 / 群客户数（取不到「—」）；两组图无接口，空坐标「暂无数据」 | `common_seller_stat/statistics` 当天 |
| **员工数据**（全员） | `home-staff-card`：统计条客户数（最近一天 total）/ 客户群数「—」/ 群客户数「—」；两组图：「新客户数」增量、「总客户数」全量 | `fb/data` → `customer_statistics/c/table_data` |
| **底栏** | 管理员五项，其他职位四项（见 [应用壳原型](../00-app/app-prototype.md)） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点头像行 | `navigateTo` 我的 `pages/me/index` |
| 点「查看信息」 | 商户详情 `subpages/customer/seller-detail/index?id=` |
| 点「已签约 ›」 | 互联活动详情 `subpages/connect/connect-detail/index?id=` |
| 点服务指引条目 / 查看全部 | 服务指引详情 `pages/guide/index?id=` / 伙伴学堂 `connect-partners-school/index?id=<guideCatalogId>` |
| 点商品采购 / 活跃补贴报备 | 互联商城 `connect-market/index?sellerId=&shopId=` / 报备列表 `connect-report-list/index?role=owner｜partner` |
| 点「近7天 / 近30天」 | 员工数据卡重新请求该图；互联活动卡与品牌数据卡只切标签（坐标跟着变，仍「暂无数据」） |
| 点「数据指标」 | 原生 picker（见下图右）；选中只换显示文字 |
| 触底 | 续拉自己的活动（每页 5 条），取尽后拉参与的活动；底部「加载中…」 |

## 三 · 非管理员与数据指标

![fig:ui-tab-home-04]

{cols: 30% auto}

| 项 | 表现 |
|---|---|
| 非管理员（区域经理 / 店长 / 店员） | 底栏无「互联」；企业卡无「查看信息」；没有互联活动卡与品牌数据卡 |
| 员工数据两张图 | 各自有一组「近7天 / 近30天」，切换各自重新请求（加载中「加载中…」）；「数据指标」只有一项（新客户数 / 总客户数） |
| 数据指标 picker | 互联活动卡 7 项（新伙伴数、新采购业绩、新商户数、新门店数、新桌台数、新客户数、新群客户数），全量图对应「总…」7 项；品牌数据卡 4 项（新门店数、新客户数、新群数、新群客户数 / 总…） |

## 四 · 关键状态

### 首次进入、加载与下拉刷新

![fig:ui-tab-home-02]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 首次进入（企业 `metadata.initApp` 里没有本小程序） | `showModal` 无标题，正文「创建第一个互联活动」，按钮「跳过 / 去创建」；任一按钮都先记录 initApp；去创建 → `navigateTo` 互联活动编辑 `connect-edit/index?type=WECHAT_MOMENTS&init=true` |
| 加载中 | 无遮罩；顶栏兜底「飞冰互联」，姓名与企业名为骨架条 |
| 下拉刷新 | 保留旧数据；企业与员工并行重取，子卡片各自刷新，活动列表第一页替换旧列表 |
| 加载失败 | 企业与员工都取不到且无旧数据 → 卡片空态「首页数据加载失败」+「重新加载」 |
| 无活动 | 管理员只剩企业卡、品牌数据卡与员工数据卡 |
| 获取头像失败 | 无提示，显示默认头像 |

## 五 · 我与服务指引

![fig:ui-tab-home-03]

### 我 · `pages/me/index`

导航标题「我的」；灰色头部：头像（无则默认灰头像）+ 昵称（员工姓名 / 用户昵称，缺省「微信用户」）；头部底部横排「我的订单 | 我的兑换券」：我的订单 → 订单列表（`type=corp`）；我的兑换券 → 兑换券列表。静态页，无加载与空状态。

### 服务指引详情 · `pages/guide/index?id=`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 标题 | 先显示「服务指引」，加载后换成内容标题 |
| 正文 | `rich-text` 渲染，可选中文字；图片注入 `max-width:100%;height:auto` 按宽自适应 |
| 加载 | 骨架条；仅 `onLoad` 与下拉刷新请求 `contents/{id}` |
| 空 / 错误 | 无 id 或正文为空「内容不存在或已下线」；失败「加载失败」+「重新加载」 |

## 六 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 页面 `pages/index/index` + `activity-card-one/two/three`，Taro 组件 `Card` `EchartsOptions` `CustomEcharts` | Tab 组件 `tab-home` + `home-activity-card` / `brand-card` / `home-staff-card`，图为 `chart-block` + `line-chart` |
| 「我」`pages/index/me`、服务指引 `pages/index/guide` | 主包 `pages/me/index`、`pages/guide/index` |
| 首次进入确认后 `redirectTo` 互联活动编辑，Tab 壳被销毁、返回没有底栏 | `navigateTo` 编辑页，返回仍在首页；点任一按钮即记录 initApp |
| 弹窗写「前去创建计划任务」，按钮「跳过 / 确定」，实际打开的是互联活动编辑 | 文案改为「创建第一个互联活动」，按钮「跳过 / 去创建」 |
| 下拉刷新与首次加载都 `showLoading('加载中')` 遮罩，逐个串行请求 | 骨架加载、刷新保留旧数据；企业 / 员工并行请求，子卡片各自刷新，不弹遮罩 |
| 加载失败无界面 | 无旧数据时「首页数据加载失败 · 重新加载」 |
| 头像行姓名用 `contactPlugin` open-data | `ww-open-data`，取不到用员工姓名 |
| 每次获取头像成功都回写员工头像；失败 toast「获取头像失败」 | 头像与已存值不同才回写；失败不提示，显示默认头像 |
| 互联卡「门店数 / 采购业绩」写死 0 / ￥0、两张图恒为 0；品牌数据卡指标全是「(开发中)」、图恒为 0；员工卡「客户群数 / 群客户数」写死 `-` | 格子显示「—」，无接口的图画空坐标 +「暂无数据」，指标去掉「(开发中)」；接上接口后再填数（B1） |
| 服务指引图片被固定为整宽 × 450 高，横图被拉伸 | `rich-text` 注入 `max-width:100%;height:auto` |
| 服务指引 `onShow` 也重拉 | 仅 onLoad 与下拉刷新 |
| 服务指引空 / 错误无处理，页面空白 | 空状态「内容不存在或已下线」；失败「加载失败 · 重新加载」 |
| 「我」页标题「我」，一张白卡两行 `AtListItem`（图标 + 文字，无右箭头） | 标题「我的」，灰色头像区 + 底部横排「我的订单 · 我的兑换券」（照原 `pages/me`） |

## 七 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；本页各屏按新版源码（`components/tab-home`、`home-activity-card`、`home-staff-card`、`pages/me`、`pages/guide` 的 `index.wxml` / `index.js`）还原，图表为静态示意。

## 八 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| B1 | [[待确认: 互联卡「门店数 / 采购业绩」、品牌数据卡与员工卡「客户群数 / 群客户数」接哪个接口。建议默认：接口确定前隐藏；当前实现显示「—」与空图「暂无数据」]] |
| — | [[规划: 首页卡片做成首页 Tab 组件内的子组件，宿主页的下拉与触底转调组件方法]] |
