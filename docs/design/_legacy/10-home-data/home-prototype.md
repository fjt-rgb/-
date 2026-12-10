---
title: 首页 · 数据 · 管理 原型
subtitle: 逐页线框 · 区域 · 交互 · 状态 · 原生要点 · 重构调整（原行为 → 重构后行为）；首页 3 页 · 数据 tab 6 看板 · 管理 tab · 新增动作 · 4 个辅助页（3 页新版不可达、1 页归 50）；重构后 3 个原生页 + 3 个 Tab 组件
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/index/index.tsx, src/pages/index/index.module.scss, src/pages/index/components/activity-card-one/index.tsx, src/pages/index/components/activity-card-two/index.tsx, src/pages/index/components/activity-card-three/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, src/pages/data/index.tsx, src/pages/tool/index.tsx, src/config/let.ts, src/pages/subpackage/calendar/action-edit/index.tsx, src/pages/subpackage/calendar/action-record/index.tsx, src/pages/subpackage/calendar/action-detail/index.tsx, taro-base/pages/data/index.tsx, taro-base/pages/data/index.module.scss, taro-base/pages/data/components/page-platform/**, taro-base/components/ConnectStatis/**, taro-base/pages/data/components/page-corp/**, taro-base/pages/data/components/page-area/**, taro-base/pages/data/components/page-owner/index.tsx, taro-base/pages/shop/shop-ranking/index.tsx, taro-base/pages/shop/shop-task-ranking/index.tsx, taro-base/pages/shop/shop-data-info/index.tsx, taro-base/components/DataRanking/index.tsx, taro-base/components/CustomEcharts/index.tsx, taro-base/components/EchartsOptions/index.tsx, taro-base/pages/subpages/task/task-addAndEdit/enclosure-setting/index.tsx, taro-base/pages/subpages/task/task-addAndEdit/enclosure-setting/let.ts, taro-base/pages/subpacket/task/task-form/registration-form-setting/index.tsx, taro-base/pages/subpacket/task/task-form/shop-address/index.tsx, taro-base/pages/task/addItem/index.tsx, taro-base/config/let.ts, src/subpages/task/task-addAndEdit/index.tsx, src/subpages/task/task-form/basic-information/index.tsx, taro-base/pages/data/components/page-corp/components/corp-tab-base/index.tsx, taro-base/pages/data/components/page-platform/components/platform-tab-overview/index.tsx, taro-base/pages/data/components/page-area/components/corp-tab-customer/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— 企微内打开小程序落在 `/pages/page-tabBar/index`，底栏"首页/数据/管理"切换本模块三个 tab；日历与辅助页由 20/50/90 模块的页面跳入。
> **② 主屏长什么样** —— 首页：青色顶栏 + 头像行 + 企业卡 + 互联活动卡/品牌数据卡（ADMIN）+ 员工数据卡；数据：灰色顶栏标题可点切换看板 + 二级选择 + 看板内容；管理：白顶栏 + （版本切换）+ 分组四列宫格。
> **③ 关键操作** —— 首页下拉刷新/触底加载活动；数据 tab 切看板/战区/门店、切日期与指标、搜索排序门店；管理 tab 点宫格进模块。
> **④ 公共与领域** —— Card、EchartsOptions、CustomEcharts、Filter、Empty 是公共件（01）；看板指标与接口是本模块领域。
> **⑤ 重构口径** —— 旧代码即需求：每节线框/区域/交互描述**原界面行为**（需求来源），节末「重构调整」写"原行为 → 重构后行为"（断链改指 60、字段改正、无效交互修复、占位标注）；合并方案在第四节，运行差距在第六节。

## 一 · 入口与位置

{cols: 26% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 底栏「首页」 | 首页 tab（默认 `changeKey=index`；`?key=` 可指定） | 企微内 |
| 底栏「数据」 | 数据 tab | 企微内 |
| 底栏「管理」 | 管理 tab | 企微内 |
| 首页头像行 | `/pages/index/me/index` | — |
| 互联卡·服务指引条目 | `/pages/index/guide/index?id=` | 活动配置了 guideCatalogId |
| 上下游 › 模板计划 › plan-detail「新建」ActionSheet | `/pages/subpackage/calendar/action-edit/index?planId=&planName=` | 计划 `type=='PLAN_T35'` |
| ~~任务 › 新建任务 › 附件配置~~ | `/subpages/mission/task-addAndEdit/enclosure-setting/index?type=` | 调用处全在注释块，新版不可达 |
| ~~任务 › 新建任务 › 执行表单~~ | `/subpacket/task/task-form/registration-form-setting/index?tips=执行表单` | 调用处在注释块；在用的是 50 的同名页 |
| ~~任务表单 › 门店地址~~ | `/subpacket/task/task-form/shop-address/index` | 在用的是 `subpages/task/task-form/shop-address`（50） |
| 任务 › 新建任务 › 任务内容附件；素材 › 朋友圈/社群群发文案 › 添加附件 | `/star-maps/pages/task/addItem/index?type=` | 50 / 90 模块；重构后归 50 P12 |

## 二 · 主屏

### 2.1 首页 · TabBar 内嵌组件（src/pages/index/index.tsx）

- **入口/参数**：TabBar `changeKey=index`；无 query（`getSellerId(router.params)` 读宿主参数）。
- **线框**

```
┌──────────────────────────────────────┐ 固定顶栏 10vh #13c2c2
│            {企业简称/名称}            │
├──────────────────────────────────────┤
│ (头像) {员工姓名 open-data}        >  │ → 我的
├──────────────────────────────────────┤
│ Card: {企业名}           查看信息 >   │ (ADMIN)
├──────────────────────────────────────┤ ↓ 以下 ADMIN
│ Card 互联活动卡 ×N（见 2.1a）          │
│ Card 品牌数据（见 2.1b）               │
├──────────────────────────────────────┤ ↓ 全员
│ Card 员工数据（见 2.1c）               │
└──────────────────────────────────────┘
 [ 首页 | 互联 | 客户 | 数据 | 管理 ]   底栏（00）
```

- **区域表**

{cols: 18% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 顶栏 | `seller.description || seller.name || '飞冰互联'` | 固定 view |
| 头像行 | 头像 `wx.qy.getAvatar().avatar`（失败用默认图）；姓名 open-data `{type:userName, openid: staff.nickName, corpid: seller.id}` | image + contactPlugin |
| 企业卡 | `seller.description || seller.name || '未知企业'`；右侧"查看信息 >"（ADMIN） | Card |
| 互联活动卡 | 自己的 CONNECT_SPACE 活动全部；伙伴参与的活动中 `partnerRole` 含 `metadata.role` 的 | ItemCardOne |
| 品牌数据 | 见 2.1b | ItemCardTwo |
| 员工数据 | 见 2.1c | ItemCardThree |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点头像行 | `navigateTo /pages/index/me/index` |
| 点"查看信息" | `navigateTo /subpages/customer/seller-detail/index?id={seller.id}` |
| 下拉刷新 | 重新拉 seller/员工/头像，活动分页重置 |
| 触底 | 续拉自己的活动（5/页），取尽后拉伙伴活动（5/页） |
| 首次进入（initApp 无当前 appId） | `showModal("前去创建计划任务", 取消="跳过")`：确认 → `redirectTo /subpages/connect/connect-edit/index?type=WECHAT_MOMENTS&init=true` 并写 initApp；跳过 → 写 initApp |
| 非企微 | `redirectTo /pages/subpackage/market/market-list/index`（不重构） |

- **状态**：加载 `showLoading('加载中')`；空——无活动时仅显示企业卡与数据卡；分页见上；错误——获取头像失败 toast"获取头像失败"，其余无处理；权限不足——非 ADMIN 自然隐藏卡片。
- **原生实现要点**：作为自定义 tabBar 宿主页里的 `Component`；宿主页 `onPullDownRefresh/onReachBottom` 转调子组件方法（`selectComponent`）。open-data 用插件 `<ww-open-data>`/contactPlugin 组件。分页游标放组件 `data` 外的实例字段。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首次安装确认后 `redirectTo connect-edit`，Tab 壳被销毁、返回无底栏 | `navigateTo connect-edit?init=true`；connect-edit 保存后 `navigateBack` 回首页（20 同步），返回后写 initApp |
| 下拉刷新先清空再逐个请求，期间页面闪白 | 刷新时保留旧数据，seller/员工/活动并行请求后一次 `setData` |
| 获取头像成功后每次都 `PUT staffs` 回写头像 | 仅头像与已存值不同时回写 |
| 互联卡/品牌数据卡图表恒 0、"门店数/采购业绩"写死 0、员工卡"客户群数/群客户数"写死 `-` | 原为占位：接口未定前隐藏两张图与写死格子（接哪个接口见七·H1） |
| 互联卡"活跃补贴报备"对 owner 跳 `connect-report-list` 不带 role（owner 被当成非 owner 过滤） | owner 传 `role=owner`，伙伴传 `role=partner` |

#### 2.1a 互联活动卡（ItemCardOne）

```
┌ Card {activity.name}                已签约 > ┐
│  伙伴数   商户数   门店数   采购业绩          │
│  {p}      {c}      0        ￥0               │
│ 日期范围 (近7天)(近30天)                       │
│ 数据指标 [新伙伴数 ▼]                          │
│ ~~~~~~ 折线(增量) ~~~~~~                       │
│ 日期范围 (近7天)(近30天)                       │
│ 数据指标 [总伙伴数 ▼]                          │
│ ~~~~~~ 折线(全量) ~~~~~~                       │
│ 服务指引                        查看全部 >    │ (>5 条才有"查看全部")
│  {content.title}                           >  │ ×≤5
│ 常用工具                                      │ (有 marketShopId)
│  [icon] 商品采购                          >   │
│  [icon] 活跃补贴报备                      >   │ (活动 id == CONNECTID)
└───────────────────────────────────────────────┘
```

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 伙伴数/商户数 | `partners.getList(activityId, state=agreed)` 计数：`partnerRole` 含 `metadata.role` 计伙伴，`customerRole` 含计商户；非活动所有者时加 `inviterSellerId=本企业` |
| 门店数/采购业绩 | **写死 0 / ￥0** |
| 图表 1 | 折线（smooth，面积渐变，紫 `rgb(130,134,233)`）；X 轴 `getOffsetDate([-7,-1])`；系列"增量"；筛选：日期 tags `近7天/近30天`、指标 Picker `新伙伴数/新采购业绩/新商户数/新门店数/新桌台数/新客户数/新群客户数`；**数据恒为 0，筛选不触发请求** |
| 图表 2 | 同上，蓝 `rgb(106,188,246)`，系列"全量"，指标 `总伙伴数/总采购业绩/总商户数/总门店数/总桌台数/总客户数/总群客户数`；恒为 0 |
| 交互 | "已签约 >" → `/subpages/connect/connect-detail/index?id=`；查看全部 → `/subpages/connect/connect-partners-school/index?id={guideCatalogId}`；指引条目 → `/pages/index/guide/index?id=`；商品采购 → `/subpages/connect/connect-market/index?sellerId={activity.sellerId}&shopId={marketShopId}`；活跃补贴报备 → `/subpages/connect/connect-report-list/index?role={owner|partner}` |

#### 2.1b 品牌数据（ItemCardTwo，ADMIN）

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 四格 | 门店数 `shop_nums` · 客户数 `seller_add_nums` · 客户群数 `group_nums` · 群客户数 `group_custome_nums`（空显示 `-`）；`common_seller_stat` 今天 |
| 图表 | 两张折线（增量紫/全量蓝），日期 tags `近7天/近30天`；指标 `新门店数(开发中)/新客户数(开发中)/新群数(开发中)/新群客户数(开发中)` 与 `总…(开发中)`；**恒为 0** |

#### 2.1c 员工数据（ItemCardThree，全员）

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 三格 | 客户数 = 最后一条 `total`（默认 0）· 客户群数 `-` · 群客户数 `-`（写死） |
| 图表 1 | 折线 `lineStyle[3]`，系列"增量"：X=`date`，Y=`increase`；日期 tags 近7天/近30天（切换重新请求）；指标 Picker 仅 `新客户数` |
| 图表 2 | 折线 `lineStyle[1]`，系列"全量"：Y=`total`；指标仅 `总客户数` |
| 接口 | fb `/customer_statistics/c/table_data`，`startTime`=−7/−30 天 00:00、`endTime`=昨天 23:59、`userId=openId` |

### 2.2 我的 · /pages/index/me/index

- **入口/参数**：首页头像行；无参数。
- **线框**

```
┌ Card ─────────────────────────┐
│ [icon] 我的订单            >  │
│ [icon] 我的兑换券          >  │
└───────────────────────────────┘
```

- **区域表**：Card 内两条 AtListItem，图标为 feibingassets 的 svg（待收货、收藏）。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 我的订单 | `navigateTo /pages/subpackage/order/order-list/index?type=corp`（80） |
| 我的兑换券 | `navigateTo /pages/subpackage/coupon/coupon-list/index`（80） |

- **状态**：静态页，无加载/空/错误。
- **原生实现要点**：两行 cell 列表，自建 `list-item` 组件（thumb + title + 箭头）。

### 2.3 服务指引详情 · /pages/index/guide/index

- **入口/参数**：互联卡服务指引条目；`id` = 内容 id。
- **线框**

```
┌ 导航标题 = content.title ─────┐
│ {content.body 富文本 HTML}    │
└───────────────────────────────┘
```

- **区域表**：标题 → `setNavigationBarTitle(data.title)`；正文 → `data.body`（HTML）。
- **交互表**：下拉刷新 → 重新 `GET /cc/v1/contents/{id}`；`onShow` 也会重新拉。
- **状态**：加载 `showLoading`；空/错误无处理。
- **原生实现要点**：`<rich-text nodes="{{body}}">`；图片宽度需注入 `style="max-width:100%"`；config 开 `enablePullDownRefresh`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| `onShow` 与下拉都重新拉内容，从图片预览返回也会重拉 | 仅 `onLoad` 与下拉刷新拉取 |
| 空/错误无处理 | 内容不存在或失败显示 Empty"内容不存在"，可下拉重试 |

### 2.4 数据 tab 外壳 · TabBar 内嵌组件（taro-base/pages/data/index.tsx）

- **入口/参数**：TabBar `changeKey=data`；无 query。
- **线框**

```
┌─────────────────────────────────────────┐ 固定头 10.5vh #f7f7f7
│ {当前看板名} ⇄        {二级选择名} ⇄     │ ⇄ 仅多于 1 项时显示
├─────────────────────────────────────────┤
│  看板内容（2.4.1 ~ 2.4.6）               │
└─────────────────────────────────────────┘
 AtFloatLayout：看板列表 / 二级列表（AtListItem + 箭头）
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 一级标题 | 看板名：飞冰数据(0)/互联数据(1)/企业数据(2)/战区数据(3)/个人数据(4)/门店数据(5)，按职位裁剪 | view + 切换图标 `exchange.png` |
| 二级标题 | 互联：活动名列表；战区：本人标签 `tag.name`；门店：本人绑定门店 `shop.name` | 同上，左偏 30%、宽 36% 省略号 |
| 内容 | 按一级 key 渲染对应看板 | 见下 |
| 弹层 | 一级/二级选择列表 | AtFloatLayout |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点一级标题（>1 项） | 打开看板弹层，选中即切换 |
| 切到互联(1) | 拉自己活动 + 伙伴活动（pageSize 999）组成列表；为空显示 Empty"还没有以伙伴的身份加入活动" |
| 切到战区(3) | `tags?staffUserId=openId`，默认第一个 |
| 切到门店(5) | `shops?wxStaffId&status=PUBLISHED` 100/页；为空 Empty"您还没有绑定门店哦" |
| 点二级标题（>1 项） | 打开二级弹层；互联选中写入活动 id（**看板内容不随之变化**）；战区/门店按下标切换 |

- **状态**：加载 showLoading；互联/门店空态见上；战区无标签时二级标题不显示、PageArea 收到 undefined。
- **原生实现要点**：头部固定区用 `position:fixed`；弹层用自建 `float-layout`（底部弹出 + 遮罩）；看板用 `wx:if` 切换以避免多个 ec-canvas 同时初始化。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 读存储 `dataFlag` 传给 DataPage，DataPage 不消费 | 删除 |
| 互联二级选择写入活动 id，但看板内容不变 | 互联看板整体为占位，接口未定前随看板隐藏（七·H1）；接通后按所选活动 id 取数 |
| 战区无标签时 PageArea 收到 undefined、空白 | 显示 Empty"您还没有负责的战区" |
| 一级看板定位依赖职位异步到达，期间内容空白 | 职位未到显示骨架屏 |

#### 2.4.1 飞冰数据（PagePlatform，仅 seller `wwa0eca081a49d28e9` 的 ADMIN）

{cols: 16% 44% auto}

| Tab | 内容 | 数据 |
|---|---|---|
| 总览 | 「昨日客户数据」4 列：扫码人数 `uv_nums_1`、新扫码数 `uv_nums_new_1`、新增客户 `add_nums_1`、流失客户 `lost_nums_1`，每列下日/周/月环比（≥0 绿 `#12b16d`，<0 红 `#f94144`）；「昨日商户数据」：新商户数/新门店数/新桌台数/企微好友删除人数（最后一项写死 `-`）；「实时访问数据」：tags `扫码次数/扫码人数`，折线 X=00:00–23:00，系列 当前/1天前/7天前，图例底部 | `stat connect_platform_data`；实时图请求被注释 → **恒 0**；扫码人数环比误用 `pv_nums_*_ratio` |
| 使用统计 | 「全量客户数据」「全量商户数据」数值全 `-`；二级 tag 行为/来源/留存：行为数据对比（折线 扫码次数+扫码人数）、每日新增好友（折线）、扫码次数分布（柱状 X=1次/2次/3-5次/6-10次/>10次）、到店次数分布（柱状）、整体来源分布（表 场景/打开次数/占比）、留存趋势（折线 1日后留存）、留存数据（横滚表 日期/用户数/1–7、15、21、30日后） | **全部无请求，恒 0/空** |
| 收入统计 | 「整体数据」近7天/近30天，折线 支付笔数+支付金额 | 请求被注释，恒 0 |
| 合作统计 | tag 伙伴/商户/门店/客户 → 单系列折线卡，近7天/近30天 | 恒 0 |

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| "扫码人数"下的日/周/月环比取 `pv_nums_{1,7,30}_ratio` | 取 `uv_nums_{1,7,30}_ratio`（与 `uv_nums_1` 同口径；接口若无该字段需后端确认） |
| "企微好友删除人数"写死 `-`；实时访问请求被注释恒 0；使用/收入/合作三 Tab 无请求恒 0/空 | 原为占位：接口未定前隐藏（七·H1） |

#### 2.4.2 互联数据（ConnectStatis，ADMIN）

{cols: 16% auto}

| Tab | 内容 |
|---|---|
| 总览 | 「昨日数据」6 格：新增伙伴数/新增客户数/新增用户数/新增门店数/新增桌台数/新增桌台数（重复）——**数值恒 0、环比恒 `-`**；「对比数据」静态"对比指标：新增伙伴数/新增客户数 ▼"+ 24 小时折线 当前/1天前/7天前（恒 0） |
| 合作统计 | 二级 tag 伙伴/客户/门店/好友 → 卡片标题 伙伴数/**商户数**/门店数/客户数，近7天/近30天折线，恒 0 |
| 伙伴画像 / 客户画像 | Empty"开发中~" |

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 「昨日数据」"新增桌台数"出现两次 | 去重为 5 格 |
| 合作统计 tag「客户」对应卡片标题"商户数" | 标题与 tag 一致为"客户数" |
| 全看板数值恒 0、环比恒 `-` | 原为占位：接口未定前整看板隐藏（七·H1；与 20 的数据雷达同一组件） |

#### 2.4.3 企业数据（PageCorp，ADMIN 默认）

一级 AtTag：**基础 / 门店 / 排行 / 运营 / 任务**（默认基础）。

{cols: 12% 52% auto}

| 子页 | 内容 | 数据 |
|---|---|---|
| 基础 | 12 格：企微总客户数 `corpStatisticsVo.lxCustomerCount`、流失总客户数 `seller_lost_nums`、客户群人数 `corpGroupCustomerCount`、客户群总数 `corpGroupCount`、今日新增 `todayIncreaseCustomerCount`、今日新增(飞冰) 写死 `-`、昨日/7日/30日新增 `add_nums/add_nums_7_day/add_nums_30_day` 及(飞冰) `add_nums_fb/fb7/fb30`；「实时访问数据」（同 2.4.1，tags 扫码次数→pv / 扫码人数→uv，"当前"只画到当前小时）；「昨日数据」8 格（同运营·总览）；「客户数据」折线：日期 近7天/近30天，指标 tags `新增数/流失数/客户总数/流失总数/扫码人数` | `stat vinci_connect_operate_data`、`h5visit_stat_instant`×3、`common_seller_stat`、`vinci_rpt_custome_login_stat`；"扫码人数"指标错映射 `lost_nums` |
| 门店 | 区域卡（level1：筛选类型 tags `城市/战区` + 宫格 `name`+`metadata.count`）；Filter 搜索门店名 + 排序（昨日/7日/30日新增、昨日/7日/30日扫码、群昨日/7日/30日新增、客户数、群人数、群总数，默认 `lx_add_nums_1,desc`）；"{区域}现有门店{total}家" + 「复制昨日信息」+ 门店类型 Picker（全部/餐饮/社区/水站/外卖/商城/知识/应用/招聘）；门店卡：`shop_name`，昨日/7日/30日新增 `lx_add_nums_N (visit_num_N) (group_customers_news_N)`，客户数/群人数/群总数 | `shops/count`、`stat vinci_shop_rpt_fb_customer_stat`（20/页，pageNumber 从 0）、`tag.get`；复制=拉全量后拼 Top5 与"新增不足10"写剪贴板 |
| 排行 | 冠军图 + Picker：指标 `客户总数/昨日拉新`、类型 `门店排行/战区排行/员工排行`、门店类型、地区（CitySelector，默认"全国地区"）或区域层级 `一级/二级/三级区域`、`红榜排行/黑榜排行`；"{第一名}占领了封面"；我的排名行；列表 序号/名称/值 | `rpt_daily_shop_data_stat` / `rpt_daily_area_shop_data_stat` / `rpt_seller_employee_stat`；一次拿全量，前端 20 条/页 |
| 运营 | AtTabs 总览/使用统计/收入统计/画像统计。总览：「昨日数据」8 格（扫码人数、新扫码数、新增客户、流失客户、扫码次数、老客户数`-`、新增群客户、流失群客户，含日/周/月环比）+ 实时访问。使用统计：tag 行为/来源/留存/(拉新)——行为：行为数据对比折线（`h5visit_num`）、每日新增好友折线、到店次数分布柱状（`rpt_scancode_stat`）；来源：整体来源分布表（无接口，空）；留存：留存趋势折线 `num0`、留存数据横滚表；拉新：评分标准表（<20 不及格、20–50 及格、50–80 良好、>80 优秀）+ 各省战区表。收入统计：折线恒 0。画像：「性别分布」日期 tags `昨日/近7天/近30天`，环形饼图 男/女/未知 + 表 性别/用户量/占比(`-`) | 见架构 5.3 |
| 任务 | 区域卡同门店；"{区域}现有门店{total}家"；卡片 昨日/7日/30日新增 `add_num_*`、昨日完成任务数/已完成任务/总任务数；**卡片不可点** | `rpt/endpoint?api=rpt_task_stat_filter_type` |

门店卡点击 → `/pages/subpackage/shop/shop-info/index?id={shop_eid}&fixSellerId=&shopName=`（**未注册路由**）；区域节点 → `/pages/subpackage/shop/shop-ranking/index?id=&level=&type=&sellerId=&addressCode=`（**未注册**）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 门店卡跳 `/pages/subpackage/shop/shop-info`（未注册，报页面不存在） | 跳 60 `/subpages/shop/shop-detail/index?id={shop_eid}&tab=data&fixSellerId=` |
| 区域节点跳 `shop-ranking` / `shop-task-ranking`（未注册） | 组件内下钻：按 `level+1/type/id` 重拉本卡数据，顶部面包屑"全国 › 省 › 市"可回上级 |
| 任务卡不可点 | 点卡同门店卡，进 60 门店详情「数据」Tab |
| 基础·「客户数据」折线指标"扫码人数"取 `common_seller_stat.lost_nums`（实为流失数） | 取 `h5visit_num` 的 `h5visit_nums`，按 `stat_date` 对齐（`common_seller_stat` 无扫码字段） |
| 基础·「昨日数据」"流失群客户"的日/周环比取 `group_customers_news_{1,7}_ratio` | 取 `group_customers_lost_{1,7,30}_ratio` |
| 任务子页 `rpt_task_stat_filter_type` 结果 `slice(1)` 丢首行、中文键 | 按中文键映射；首行是否表头需后端确认，确认前不丢弃 |
| 任务排行触底不加载下一页 | 修分页（20/页，`total` 判结束） |
| "今日新增(飞冰)""老客户数""性别占比"写死 `-`；来源分布无接口；收入统计恒 0 | 原为占位：隐藏对应格子/卡片（七·H1） |

#### 2.4.4 战区数据（PageArea，AREA_MANAGER 默认）

AtTag：**客户数据 / 门店数据 / 门店排行 / 任务数据**；入参 = 当前战区标签 `tagInfo{id,name,metadata.grade}`。

{cols: 14% 56% auto}

| 子页 | 内容 | 数据 |
|---|---|---|
| 客户数据 | 10 格：战区总客户数 `lx_all_nums`、战区群总客户数 `group_customers`、流失总客户数 `user_lost_nums_all`、战区群流失客户数 `group_customers_lost`、昨日/7日/30日新增 `lx_add_nums_1/7/30` 及对应"新增群客户数"（绑的是 `group_customers_lost_1/7/30`）；折线：日期 近7天/近30天，指标 tags `新增数/流失数/客户总数/流失总数` | `stat vinci_seller_date_agg_shop_stat`，`level_name{grade}=tag.name` |
| 门店数据 | Filter（排序项去掉扫码三项）+ "{战区}现有门店{total}家" + 门店卡（昨日/7日/30日新增(群新增)，客户数/群人数 `group_users−group_customers_lost`/群总数） | `vinci_shop_rpt_fb_customer_stat`，`level{grade}=tag.id`，20/页触底 |
| 门店排行 | 冠军图 + Picker `客户总数/昨日拉新`、`红榜排行/黑榜排行`；列表 名次/店名/值；空态"无人上榜" | 同上；切指标不重新请求 |
| 任务数据 | "{战区}现有未执行门店{n}家"；卡片同企业·任务；前端只保留 `昨日完成 < 昨日新增` 的门店 | `rpt_task_stat_filter_type` |

点击门店 → `/pages/subpackage/shop/shop-info/index?id={shop_eid}`（未注册）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 门店卡、排行行点击跳未注册 `shop-info` | 跳 60 `shop-detail?id={shop_eid}&tab=data` |
| 客户数据"昨日/7日/30日新增群客户数"取 `group_customers_lost_{1,7,30}` | 取 `group_customers_news_{1,7,30}`（`vinci_seller_date_agg_shop_stat` 是否返回该字段需后端确认，不返回则该三格显示"—"） |
| 门店排行切"客户总数/昨日拉新"不重新排序 | 切换即按所选字段重排（数据已全量在手）|
| 门店数据搜索/排序变更要等触底才生效 | 变更即重查第一页 |

#### 2.4.5 个人数据（PageOwner，MANAGER/其他默认）

```
 [ 昨日 | 近7日 | 近30日 ]            AtSegmentedControl
 [ 添加与流失 | 与客户聊天 ]          AtTabs
 ┌指标块┐┌指标块┐┌指标块┐(┌指标块┐)  选中高亮，驱动下方图
 ~~~~~~~~ 折线（紫）X=date_format ~~~~~~~~
```

{cols: 20% 40% auto}

| Tab | 指标块（显示字段） | 图表字段 |
|---|---|---|
| 添加与流失 | 我的客户总数 `total`（默认）/ 我的新增客户 `increase` / 我的流失客户 `lost` | `all_add_nums` / `add_nums` / `lost_nums` |
| 与客户聊天 | 我的聊天总数 `chatCount` / 我的发送消息数 `conversationCount` / 我的已回复聊天占比 `replyRatio%` / 我的平均首次回复时长 `replyMinute分` | `all_chat_cnt` / `message_cnt` / `reply_percentage` / `avg_reply_time` |

数据：fb `/customer_statistics/c/table_data`、fb `/user/c/userChatStat`、`stat connect_private_data`（`userId:"quanchao"` 写死）；另有 `shops.getList` 触底分页但列表**未渲染**。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 请求 `connect_private_data`（`userId:"quanchao"` 写死）但结果不用 | 删除该请求 |
| `shops.getList` 触底分页，列表不渲染 | 删除 |

#### 2.4.6 门店数据（ShopDataInfo，非 ADMIN/AREA_MANAGER 与 ADMIN 可见）

```
 [图] {shop.name}
      联系电话：{phone}  店铺地址：{location.address}
 [ 客户数据 | 渠道数据 | 群数据 | (社区数据) ]
```

{cols: 14% 56% auto}

| Tab | 内容 | 数据 |
|---|---|---|
| 客户数据 | 10 格：拉新总数 `lx_all_nums`、留存客户 `reten_all_nums`、昨日拉新、昨日流失 `user_lost_nums`、群数、群总人数、群昨日新增、群总流失、昨日好友入群数、昨日门店好友入群数 | 水站且有 grade4 标签：`vinci_shop_level4_rpt_fb_customer_stat`；否则 `rpt_daily_shop_data_stat {shopId}` |
| 渠道数据 | 每渠道：`desk_name`(客户总数 `all_nums`)；昨日/7日/30日扫码、昨日/7日/30日新增；按昨日新增降序 | `rpt_shop_contact_data_stat` |
| 群数据 | 每群：名称；昨日/7日/30日入群、流失；点击 → `/pages/subpackage/groupchat/groupchat-detail/index?id=&fixSellerId=` | 水站 `rpt_shop_group_relate_stat`（20/页）；否则 `ads_shop_qw_group_cust_day/statistics` |
| 社区数据 | 仅水站且有 grade4 标签：Filter + 门店卡；**列表从未赋值，恒空** | — |

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 「社区数据」Tab 列表从未赋值，恒空 | 原为占位：接口未定前隐藏该 Tab（七·H1） |
| 群数据点击跳 `/pages/subpackage/groupchat/groupchat-detail` | 保留，路由以 30 模块重构后为准 |
| 水站判断用写死 sellerId | 读 `config/whitelist.js` |

### 2.5 管理 tab · TabBar 内嵌组件（src/pages/tool/index.tsx，newVersion）

- **入口/参数**：TabBar `changeKey=manager`；读 `manager-version=newVersion`。
- **线框**

```
┌──────────────────────────────────────┐ 顶栏 10vh 白底黑字
│                管理                   │
├──────────────────────────────────────┤
│ 版本切换                    回到旧版 > │ (白名单+ADMIN)
├ 管理和安全 ──────────────────────────┤ 卡片 圆角12 白底
│ [图]企业管理 [图]安全中心 [图]标签中心 [图]商务中心 │ 每行 4 列
├ 组织和协同 ──────────────────────────┤
│ [图]上下游   [图]任务                 │
├ 线下零售网络 ────────────────────────┤
│ 铺位 门店 门店号 设备 / 商品 交易      │
├ 线上客户网络 ────────────────────────┤
│ 客户 素材 卡券 接龙                   │
└──────────────────────────────────────┘
```

- **区域表 · 入口表**

{cols: 12% 9% 30% 16% 12% auto}

| 分组（组 root） | 标题 | url | 项 root | 归属 | 图标（feibingassets） |
|---|---|---|---|---|---|
| 管理和安全（ADMIN） | 企业管理 | `/subpages/management/index` | — | 40 | iconfont/我的.svg |
| 管理和安全 | 安全中心 | `/pages/subpackage/safety-center/index` | — | 40 | common/资料.svg |
| 管理和安全 | 标签中心 | `/pages/subpackage/tag/index` | — | 40 | iconfont/开关.svg |
| 管理和安全 | 商务中心 | `/pages/subpackage/business-center/index` | — | 40 | common/项目.svg |
| 组织和协同（ADMIN） | 上下游 | `/subpages/stream/index` | — | 20 | iconfont/三人.svg |
| 组织和协同 | 任务 | `/subpages/task/index` | — | 50 | iconfont/社区.svg |
| 线下零售网络（ADMIN） | 铺位 | `/subpages/poi/index` | — | 60 | common/目标.svg |
| 线下零售网络 | 门店 | `/subpages/shop/index` | — | 60 | iconfont/大楼.svg |
| 线下零售网络 | 门店号 | `/subpages/ip/index` | — | 70 | iconfont/分类-2.svg |
| 线下零售网络 | 设备 | `/subpages/equipment/index` | — | 70 | iconfont/设备-2.svg |
| 线下零售网络 | 商品 | `/subpages/product/index` | — | 80 | iconfont/多维.svg |
| 线下零售网络 | 交易 | `/pages/subpackage/transaction/index` | — | 80 | iconfont/转换-2.svg |
| 线上客户网络（ADMIN/AREA_MANAGER/MANAGER） | 客户 | `/subpages/customer/index` | — | 30 | iconfont/双人.svg |
| 线上客户网络 | 素材 | `/subpages/source/index` | ADMIN | 90 | iconfont/查看书籍.svg |
| 线上客户网络 | 卡券 | `/pages/subpackage/coupons/index` | ADMIN/AREA_MANAGER | 80 | iconfont/文件.svg |
| 线上客户网络 | 接龙 | `/subpages/activitys/index` | ADMIN/AREA_MANAGER | 80 | iconfont/多维.svg |

全部 `todo:false`、无 `fix`；注释掉的：集成中心（todo:true）、团队、消息、报表。

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点宫格 | `todo` → `showModal('功能开发中，敬请期待', 知道了, 无取消)`；否则 `wx.navigateTo(url)`（项可配 `navigateType`，newList 未配置） |
| 点版本切换 | `showModal('确定要进行版本切换吗?')` → 确认：`showLoading('切换中...')`，2s 后 `reLaunch('/pages/page-tabBar/index')` 并写 `manager-version` 取反；extraText 新版显示"回到旧版" |

- **状态**：无接口加载（职位异步取到前宫格全不显示）；空——非 ADMIN/AREA_MANAGER/MANAGER 职位整页仅顶栏；无错误态。
- **原生实现要点**：newList 以 JS 常量维护；`wx:for` 分组 + `wx:if` 过滤 root/fix；宫格每项宽 25%、图标宽 40%、上边距 48rpx；版本切换用 cell 组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 版本切换：`showLoading` 2s 后 `reLaunch`，再写 `manager-version`（依赖时序） | 先 `setStorageSync('manager-version', 取反)` 再 `reLaunch`，去掉 2s 等待 |
| 职位未到时宫格全不显示 | 显示骨架；职位为空（非三类职位）时显示 Empty"暂无可用功能" |
| 各入口 url 指向原路由 | url 以各模块重构后的原生路由为准（菜单常量统一在 00 维护） |

### 2.6 新增动作 · /pages/subpackage/calendar/action-edit/index

- **入口/参数**：plan-detail（PLAN_T35）ActionSheet；`planId`、`planName`；编辑时 `id`。
- **线框**

```
┌ <  创建任务/编辑任务          (…) ┐ 自绘导航（… 仅编辑，点了无效果）
├ 卡片1 ───────────────────────────┤
│ 任务名称   [请填写任务名称      ] │
│ 针对人群   {crowdName}         > │ Picker
│ 任务类型   {类型名}            > │ Picker（19 种）
│ 开始日期   {date}              > │ date
│ 执行时间   {time}              > │ time
├ 卡片2 ───────────────────────────┤
│ 群发文案  [textarea]             │
│ 附件列表（thumb/title/类型/操作）│
│ [ 添加欢迎语附件 ]               │
├ 卡片3 ───────────────────────────┤
│ 是否重复   (switch)              │
│ 重复频率   每天/每周/每月      > │ 重复时
│ 每周星期 / 每月 N号            > │ 每周/每月时
│ 结束重复   次数/日期           > │
│ 结束次数 [ ] / 结束日期        > │
├──────────────────────────────────┤
│              [ 发布 ]            │ 底部固定
└──────────────────────────────────┘
```

- **区域表**

{cols: 18% 52% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 人群 | `/crowd/c/list` 的 `crowdName`，存 `crowdId` | Picker rangeKey |
| 任务类型 | 企微加好友/朋友圈/私聊群发/群聊群发/新人拉群、抖音云探/实探/电商/素材拍摄、快手云探/实探/电商/素材拍摄、店务清洁/整理/盘点/自检/巡检/补货 | Picker |
| 附件 | `attachments[]`：thumb=`imageUrl|linkTrackConfig.urlPic|miniprogram.picUrl`，title，note=`contact.typeList` 类型名 | AtList |
| 重复 | repeatType 0/1/2；repeatValue 每周 1–7、每月 1–31；stopRepeat 1 次数/2 日期 | Switch + Picker |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 添加欢迎语附件 | `navigateTo /pages/subpackage/attachment/attachment-edit/index`，事件 `addItem` 回传追加 |
| 点附件"操作" | ActionSheet 上移/下移/编辑/删除；编辑同上并 `emit('updata', item)`；删除确认后**并未真正删除** |
| 发布 | 校验（名称、人群、日期、时间、文案；重复时加频率值/次数或日期）→ fb `/plan/c/addOrUpdate` → `POST /mc/v2/tasks` → `navigateBack` |
| 返回 | `navigateBack` |

- **状态**：`onShow` 每次重新初始化（含编辑回填，会覆盖未保存修改）；校验失败 toast 提示文案；接口失败无处理。
- **原生实现要点**：`navigationStyle: custom` 自绘头；`picker` 原生即可；附件编辑走 `wx.navigateTo({events})` + eventChannel；回填放 `onLoad`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| `onShow` 每次重新初始化（编辑态覆盖未保存修改，从附件页返回即丢改动） | `onLoad` 回填一次；附件回传经 eventChannel 只改附件列表 |
| 附件"删除"确认后并未删除 | 真正从 `attachments` 移除 |
| 编辑态导航"…"点击无效果 | 去掉该按钮 |
| 附件页回传事件名 `addItem` / `updata` 两套 | 统一 eventChannel 事件 `saved{index?, item}`：有 index 为编辑，否则追加 |
| 发布：fb 计划成功后建 mc 任务，第二步失败无提示 | 两步分别提示；第二步失败保留表单，按钮变"重试创建任务"只重做第二步（需 `addOrUpdate` 返回计划 id，后端确认） |
| 接口失败无处理 | toast 失败原因，按钮解除 loading |

### 2.7 附件配置 · /subpages/mission/task-addAndEdit/enclosure-setting/index

> **重构去向：不重构。** 逐页核实：`task-addAndEdit` L750、`task-Chi-addAndEdit` L539、`task-sdAddAndEdit` L552 的调用全在 `{/* */}` 注释块内，新版不可达；任务附件已改用 Attachment 组件（50 P06 `attachment-editor`）。以下保留原行为作需求参考。

- **入口/参数**：（原）任务新建/编辑页（50）；`type` 任务类型；打开方 emit `enclosure` 下发已有附件。
- **线框**

```
 附件配置
 ┌附件项（按类型渲染）──────────────┐
 │ 文本: textarea                    │
 │ 大图/小图: 九宫格上传 1 张        │
 │ 视频: 上传框/视频预览 ×           │
 │ 位置: 选择地理位置 {address}   >  │
 │ 小程序: 名称/链接/APPID + 图片    │
 │ 网页: 名称/链接/描述 + 图片       │
 │ 上移 下移                  删除   │
 └───────────────────────────────────┘
 新增附件                (disabled 时隐藏)
 [ 保存 ]
 弹层「附件类型」：宫格（按 includesType 过滤）
```

- **区域表**：附件类型与可用任务类型——大图/小图/视频/网页：朋友圈、私聊群发、群聊群发、新人拉群、巡检、加好友；位置：巡检、加好友；小程序：除朋友圈外五类；文本：`includesType` 为空，弹层中不出现。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 新增附件 | 弹层选类型 → 追加空项 |
| 上移/下移/删除 | 本地调整；`disabled` 项不可删 |
| 上传视频 | `wx.chooseVideo` → 上传 `/sc/v1/sellers/{sellerId}/files`（type=VIDEO）→ 写 url；失败 toast"上传失败" |
| 选位置 | `wx.chooseLocation` |
| 保存 | 逐类校验（如"请完善文本信息""请上传未上传大图选项""请输入有效链接地址"）→ `emit('enclosure', list)` → 返回 |

- **状态**：朋友圈特例：首项为图片时仅能加图片且满 9 张禁用新增；首项为视频/网页时禁用新增。
- **原生实现要点**：eventChannel 双向；视频用 `<video>`；九宫格上传复用 01 ImageUpload。

### 2.8 达人报名信息 / 执行表单 · /subpacket/task/task-form/registration-form-setting/index

> **重构去向：不重构。** 调用在注释块（task-addAndEdit L855 等）或只被未渲染的 taro-base `subpacket/task/task-form` 引用；新版任务表单用的是 `subpages/task/task-form/registration-form-setting`，由 50 P09 `form-field-setting` 合并承接。以下保留作需求参考。

- **入口/参数**：任务页（50）；`tips`（如"执行表单"，覆盖标题与文案）；打开方 emit `form_list {customer_task_form, registration_form}`。
- **线框**

```
 点击选择{tips|报名}项
  [标签][标签✓][标签(禁用✓)]          可选项
 {tips|达人报名时需填写的信息}
 ┌ {title}                   必填 ┐ ×N 已选
 │ 上移 下移           编辑 删除   │
 └─────────────────────────────────┘
 (空) Empty"暂无配置表单"
 新增{tips} / 没找到合适的? 请添加
 [ 确定 ]
 弹层：表单类型(文本/图片/单选/多选) · 名称* · 描述 · 选项(单/多选，≥2)
```

- **交互表**：点可选项切换选中（禁用项不动）；必填切换；上下移；编辑/删除；弹层新增（名称必填、选项不得空、至少两项）；确定 → `emit('registration_form', checkedList)` → 返回。
- **状态**：无接口；空态 Empty。
- **原生实现要点**：标签多选自建；`CheckBox` 用 radio-group 横排。

### 2.9 门店地址 · /subpacket/task/task-form/shop-address/index

> **重构去向：不重构。** 新版 `subpages/task/task-form/basic-information` 跳的是 `subpages/task/task-form/shop-address`（50 P10）；本页只被未渲染的 taro-base 版表单引用。以下保留作需求参考。

- **入口/参数**：任务表单基础信息（50）；打开方 emit `shop_address` 下发 `[{id,name}]`。
- **线框**

```
 {地址文本}                编辑 删除   ×N
 (空) Empty"暂无门店数据"
 [ 保存 ]  [ 新增 ]
 弹层「门店地址」textarea + [取消][确定]
```

- **交互表**：新增/编辑 → 弹层输入（空则 toast"请输入门店信息"）；删除即时；保存 → `emit('shop_address', list)` → 返回。
- **状态**：无接口。
- **原生实现要点**：本地 id 由 `getCustomerId()` 生成，原生用时间戳+随机数。

### 2.10 添加任务（附件项） · /star-maps/pages/task/addItem/index

> **重构去向：归 50 P12 `/subpages/task/attachment-item/index`。** 可达（任务 task-addAndEdit 与素材 source-qw2-create 的 Attachment 组件），本模块不另建页；90 素材调用方同步改路由。

- **入口/参数**：素材文案创建页附件组件（90）；`type`=link / miniprogram / text；打开方 emit `update` 回填。
- **线框**

```
 Card: 图片(1张)* · 名称* · 链接*(link) · 链接*/APPID*(miniprogram) · 简介(link/text)
 [ 确定 ]
```

- **交互表**：确定 → 校验（请上传图片/请填写名称/请填写正确链接/请填写APPID/请填写文本）→ `emit('upData', {msgtype:type, [type]: item})` → 返回。
- **状态**：无接口。
- **原生实现要点**：由 50 实现；回传统一 eventChannel。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 标题"添加任务"（实为附件项编辑） | 标题按类型"编辑网页附件 / 编辑小程序附件 / 编辑文本" |
| 回传事件名 `upData`，打开方监听 `update` 下发初值 | 统一 eventChannel：打开方 emit `init` 下发、本页 emit `saved` 回传 |

## 三 · 关键状态与流程

{cols: 24% auto}

| 状态/流程 | 说明 |
|---|---|
| 职位未到 | 首页/管理 tab 在 `position` 返回前不显示受控区域；数据 tab `headCurrent` 未定时内容为空 |
| 首页分页两段式 | 先"自己的活动"后"伙伴活动"，共用一个触底事件 |
| 数据 tab 默认落点 | ADMIN→企业、AREA_MANAGER→战区、其他→个人 |
| 图表更新 | 首次以 `customOption` 初始化，之后 `changeOption` 增量 `setOption` |
| 版本切换 | 确认 → 先写 `manager-version` → reLaunch（原为 2s 后 reLaunch 再写存储，重构改正） |
| eventChannel 回传 | 统一"打开方 emit `init` 下发初值 → 本页编辑 → emit `saved` 回传 → navigateBack"，不用内存全局对象 |
| 数据 Tab 区域下钻 | 组件内维护 `path[]`（level/type/id/name），面包屑点任一级回退并重拉；不再跳页 |

## 四 · 公共与领域

{cols: 30% auto}

| 公共（01 提供） | 领域（本模块） |
|---|---|
| Card、Empty、EchartsOptions、CustomEcharts/ec-canvas、lineStyle 配色、Filter、CitySelector、CustomGrid、ImageUpload、SubmitButton、CheckBox、float-layout、contactPlugin；`stat()`/`fb()` 统计封装 | 首页三类卡片、六类数据看板的指标与接口、newList 入口表、计划动作表单 |

**重构合并方案（10 个页面/视图 → 3 个原生页 + 3 个 Tab 组件）**

{cols: 34% 34% auto}

| 原页面/视图 | 重构后 | 说明 |
|---|---|---|
| 首页 Tab · 数据 Tab · 管理 Tab | `home-tab` · `data-tab` · `manage-tab` 三个 Component | 挂 00 的 Tab 壳 |
| 数据 Tab 跳 shop-ranking / shop-task-ranking / definedtag-info | 并入 `data-tab` 组件内下钻 | 不建页 |
| 数据 Tab 跳 shop-info | 60 `shop-detail?tab=data` | 跨模块 |
| me · guide · action-edit | 各自保留 | 3 个原生页 |
| enclosure-setting · subpacket registration-form-setting · subpacket shop-address | 不重构 | 新版不可达；同功能在 50 |
| star-maps addItem | 50 P12 `attachment-item` | 跨模块 |

## 五 · 原型与代码的对应

{cols: 26% 44% auto}

| 原型元素 | 源文件 | 现状（缺陷均在对应小节"重构调整"中修正） |
|---|---|---|
| 首页 | src/pages/index/index.tsx | 可用 |
| 互联活动卡 | src/pages/index/components/activity-card-one | 统计部分可用，图表占位 |
| 品牌数据 | …/activity-card-two | 四格可用，图表占位 |
| 员工数据 | …/activity-card-three | 可用（群相关写死 `-`） |
| 我的 / 服务指引 | src/pages/index/me、guide | 可用 |
| 数据 tab 外壳 | src/pages/data/index.tsx → taro-base/pages/data/index.tsx | 可用 |
| 飞冰数据 | taro-base/pages/data/components/page-platform | 仅总览前两卡有数据 |
| 互联数据 | taro-base/components/ConnectStatis | 全部占位 |
| 企业数据 | taro-base/pages/data/components/page-corp + shop-ranking + DataRanking + shop-task-ranking | 大部分可用；跳转断链 |
| 战区数据 | taro-base/pages/data/components/page-area | 可用；字段 bug |
| 个人数据 | taro-base/pages/data/components/page-owner | 可用 |
| 门店数据 | taro-base/pages/shop/shop-data-info | 可用；社区 tab 恒空 |
| 管理 tab | src/pages/tool/index.tsx（newList） | 可用 |
| 新增动作 | src/pages/subpackage/calendar/action-edit | 可用；删除附件无效 |
| enclosure-setting · subpacket 两页 | 见 sources | 页面可用，但新版无入口（不重构） |
| addItem | taro-base/pages/task/addItem | 可用（归 50） |

## 六 · 与实际运行的差距

{cols: 22% 40% auto}

| 差距 | 原行为（源码推断） | 重构后行为 |
|---|---|---|
| 门店跳转断链 | 数据 Tab 跳 `/pages/subpackage/shop/shop-info|shop-ranking|definedtag-info|shop-task-ranking`，app.config 未注册，运行时报页面不存在 | 门店 → 60 `shop-detail?tab=data`；区域 → 组件内下钻（2.4.3） |
| 字段映射错 | 企业·客户数据"扫码人数"→`lost_nums`；流失群客户日/周环比用 news；战区"新增群客户数"用 lost；飞冰扫码人数环比用 pv | 分别取 `h5visit_num.h5visit_nums`、`group_customers_lost_*_ratio`、`group_customers_news_*`、`uv_nums_*_ratio`（2.4.1/2.4.3/2.4.4） |
| 交互无效 | 互联二级选择不影响内容；战区排行切指标不重排；门店数据搜索/排序需等触底；任务排行触底失效；action-edit "…"无效、附件删除无效、onShow 覆盖编辑 | 逐项修正（各节"重构调整"） |
| 首次安装 | `redirectTo` 后返回无底栏 | `navigateTo`，返回仍在首页 |
| 版本切换 | 存储写在 reLaunch 之后 | 先写后 reLaunch |
| 无用请求 | `connect_private_data`（quanchao）、个人数据门店分页、新版互联卡外的多余请求 | 删除 |
| 图表恒 0 / 写死值 | 首页互联卡/品牌数据图、门店数 0、采购业绩 ￥0、客户群数/群客户数 `-`；飞冰实时图/使用/收入/合作；互联数据全部；企业·收入统计、今日新增(飞冰)、老客户数、性别占比；门店·社区数据 | 原为占位：接口未定前隐藏（七·H1） |
| 运行截图 | 尚未取得企微真机/开发者工具截图，本节差距均来自源码 | 上线前真机核对三 Tab 的视觉与职位裁剪 |

## 七 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| H1 | [[待确认: 占位/写死指标接哪个接口还是先隐藏（清单见第六节"图表恒 0 / 写死值"行）。建议默认：未给接口前整图/整 Tab 隐藏，单格显示"—"]] |
| H2 | [[待确认: 日历 action-record / action-detail 是否恢复入口。建议默认：不恢复；如恢复，入口放 action-edit 编辑态右上角「记录」]] |
| H3 | [[待确认: 新版管理菜单是否支持 `appletCustom` 定制裁剪。建议默认：不裁剪，保留 `customRole` 字段备用]] |
