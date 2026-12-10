---
title: 铺位 · 门店 · 原型
subtitle: 32 个新版可达页面逐页（门店 21 · 铺位 11）：入口参数 · 线框 · 区域 · 交互 · 状态 · 原生要点 · 重构调整（原行为 → 重构后行为）；重构后合并为 18 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/shop/index.tsx, src/subpages/shop/shop-list/index.tsx, src/subpages/shop/shop-detail/index.tsx, src/subpages/shop/shop-edit/index.tsx, src/subpages/shop/shop-staff-list/index.tsx, src/subpages/shop/shop-money-list/index.tsx, src/subpages/shop/defined-tag-list/index.tsx, src/subpages/shop/defined-shopTag-list/index.tsx, src/subpages/shop/group-select-list/index.tsx, src/subpages/shop/shop-select-list/index.tsx, src/subpages/shop/shop-city-list/index.tsx, src/subpages/shop/shop-grid-list/index.tsx, src/subpages/shop/shop-grid-select-list/index.tsx, src/subpages/shop/shop-group-configuration/index.tsx, src/subpages/shop/shop-group-setup/index.tsx, src/subpages/shop/shop-select-configuration/index.tsx, src/subpages/shop/shop-tag-Info/index.tsx, src/subpages/shop/shop-info/index.tsx, src/subpages/shop/shop-checked/index.tsx, src/subpages/shop/group-tag-list/index.tsx, src/subpages/shop/tag-detail/index.tsx, src/subpages/poi/index.tsx, src/subpages/poi/poi-list/index.tsx, src/subpages/poi/poi-detail/index.tsx, src/subpages/poi/poi-edit/index.tsx, src/subpages/poi/radio-list/index.tsx, src/subpages/poi/pob-list/index.tsx, src/subpages/poi/pob-detail/index.tsx, src/subpages/poi/pob-from/index.tsx, src/subpages/poi/cert-from/index.tsx, src/subpages/poi/template-group-list/index.tsx, src/subpages/poi/template-select-list/index.tsx, src/constants/typeList.ts, src/config/let.ts, taro-base/components/InfoPage/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/utils/wx.ts, taro-base/utils/index.ts]
---

> **一分钟读懂**
> **① 从哪进来** —— 管理页「线下零售网络」(ADMIN) 的「铺位」「门店」两格；另有三个跨模块入口：标签中心 → 门店标签详情、门店号 → 选门店、客户群 → 选裂变群链接。
> **② 主屏长什么样** —— 两个首页都是 InfoPage：橙色自定义导航 + 头卡（图标、名称、说明、「创建一个××」按钮）+ 统计卡/折线/动态卡 + 底部图片 Tab；最后一个 Tab「管理」是"图标 + 标题 + 说明 + ›"的菜单列表。门店详情是青色（#13c2c2）的同款四 Tab 页。
> **③ 关键操作** —— 选类型建店 → 地图选点 → 选激活码 → 设成员/标签/架构 → 提交；列表按城市/战区/分组下钻；架构树三级管理与挂门店；网格挂门店；裂变群配置。
> **④ 公共与领域** —— 信息页、列表卡+批量栏、选择页回传、地图选点+逆地址解析是公共件；门店"五套归类"的合并写回是领域逻辑。
> **⑤ 重构口径** —— 旧代码即需求：每节的线框/区域/交互描述**原界面行为**（需求来源），节末「重构调整」写"原行为 → 重构后行为"（缺陷直接修、占位标注、重复页合并）；合并方案汇总在第四节。未拿到运行截图。
>
> 合同见 [铺位·门店 架构](shop-architecture.md)，进度见 [铺位·门店 台账](shop-implementation.md)。

## 一 · 入口与位置

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab → 线下零售网络 → 铺位 | `/subpages/poi/index` | `manager-version=newVersion` 且职位 ADMIN |
| 管理 Tab → 线下零售网络 → 门店 | `/subpages/shop/index` | 同上 |
| 标签中心 → 企业全部标签 → 门店标签 | `/subpages/shop/shop-tag-info/index?id=` | 标签中心可达（70/00 定义） |
| 门店号 → 全部门店号 → 筛选门店 | `/subpages/shop/shop-checked/index?type=radio` | 70 模块 |
| 门店详情/客户群 → 群聊设置 → 选群链接 | `/subpages/shop/shop-select-configuration/index?isBack=true` | 30 模块 `groupchat-list` |

## 二 · 主屏

### 2.1 门店首页 · `subpages/shop/index`

**入口/参数**：管理页「门店」；无参数。自定义导航（`navigationStyle: custom`，底色 #ff7007）。

**线框**

```
┌──────────────────────────────┐
│ ‹                              │ 橙色导航
│ [图标] 门店                    │ 头卡：title + description
│  门店是线下连锁企业最基础的…   │
│ ┌──────────────────────────┐ │
│ │ [图] 创建一个门店        › │ │ functionPath.click
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ 企业全部门店              ›   │ → shop-list
│  128 个          共 56 位店员 │
├──────────────────────────────┤
│ 门店数据                      │
│  门店总数 │ 本月新增 │ 活跃门店数│
│  数据指标 [新增门店][门店总数] │
│  ～～～～ 折线（ec-canvas）～～ │
├──────────────────────────────┤
│ 最新动态创建          查看全部›│ → trends-list?targetType=sellerShop
│  · Trends 列表                 │
├──────────────────────────────┤
│ [门店]   [门店网格]   [管理]   │ AtTabBar（图片 Tab）
└──────────────────────────────┘
Tab「门店网格」：头卡「门店网格」+「创建一个网格」→ shop-grid-list?type=SHOPGRID
  企业全部门店网格 › (catalog SHOPGRID 总数，共 N 家门店)
  门店网格数据：网格总数 │ 本月新增(恒 0) │ 活跃网格数 + 日期范围[近7天][近30天][自定义] + 指标[新增网格][网格总数] + 折线
  最新动态 查看全部 › (targetType=VINCI_SC_SHOP)
Tab「管理」：菜单 6 项（见交互表）
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡（门店） | 固定文案；按钮"创建一个门店" | InfoPage tab[0] |
| 企业全部门店 | `shop.getList(pageSize=1).total`「个」；`staffs.getList(status=ON).total`「位店员」（企业员工数，非门店成员） | 卡片 |
| 门店数据 | 门店总数=全部 total；本月新增=`status=PUBLISHED` 且本月创建的 total；**"活跃门店数"实际显示员工数** | 三栏统计 |
| 折线 | `vinci_seller_shop_count_stat`：x=`month`，y=`shopcount`/`totalshopcount` | EchartsOptions + CustomEcharts |
| 最新动态 | `footprints(type=LOG, targetType=sellerShop)` 前 20 条——随后被 `VINCI_SC_SHOP` 请求结果覆盖 | Trends |
| 网格头卡 | 网格总数=`catalogs(type=SHOPGRID).total`；"共 N 家门店"=门店总数 | 卡片 |
| 网格数据 | 网格总数=`tags(categoryCode=GROUP_TAG).total`、本月新增写死 0、活跃=`GROUP_TAG,status=ON` total；折线 `vinci_date_shop_group_data_stat` `gridcount/totalgridcount` | 同上 |
| 管理菜单 | 门店类型管理 · 门店分组管理 · 门店标签管理 · 门店架构管理 · 门店城市区域管理 · 门店裂变群管理（图标+标题+说明） | 列表 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个门店 | `setBackInfo('BasicTypeForm',{gotoUrl:'/subpages/shop/shop-edit/index?from=index', catalogList, data})` → `/compon/list/select-type-list/index?type=SHOP_TYPE_MANAGE` |
| 企业全部门店 › | `/subpages/shop/shop-list/index` |
| 数据指标切换 | 换折线字段 |
| 网格日期"自定义" | 打开 AtFloatLayout + AtCalendar 多选；不足 1 天提示"请至少选择1天"，未选提示"请选择时间范围"；选定后**仅改标签文字，不重新请求** |
| 创建一个网格 / 企业全部门店网格 › | `/subpages/shop/shop-grid-list/index?type=SHOPGRID` |
| 查看全部 | `/compon/list/trends-list/index?targetType=sellerShop`（门店 Tab）/ `VINCI_SC_SHOP`（网格 Tab） |
| 门店类型管理 | `setBackInfo('OtherTypeList', 内置类型)` → `/compon/list/template-list/index?type=SHOP_TYPE_MANAGE` |
| 门店分组管理 | `/subpages/shop/defined-tag-list/index?type=CUSTOM_TAG&icon=…` |
| 门店标签管理 | `/pages/subpackage/tag/tag-group-list/index?type=SHOP_TAG&infoPage=…shop-tag-info…&icon=…` |
| 门店架构管理 | `/subpages/shop/defined-tag-list/index?icon=…` |
| 门店城市区域管理 | `/subpages/shop/shop-city-list/index` |
| 门店裂变群管理 | `/subpages/shop/shop-group-configuration/index` |

**状态**：加载——无 loading，数字初始 0；空——动态为空由 Trends 处理；分页——无；错误——无提示；权限——无页内判断。`useDidShow` 每次回到页面都重拉。

**原生实现要点**：InfoPage → 自建 `info-page` 组件（自定义导航用 `wx.getMenuButtonBoundingClientRect` 算高度、`slot` 按 Tab 切换、底部图片 Tab 自绘）；折线用 `ec-canvas`（echarts 裁剪版，放本分包）；日期区间用自建日历组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| "活跃门店数"显示的是企业在职员工数 | 原为占位：标签改为真实指标或隐藏（接哪个统计见七·U3） |
| 网格"本月新增"写死 0 | 原为占位：按 `catalogs(type=SHOPGRID, createdTimeGte=本月1日)` 的 total 计算 |
| 两次 footprints 请求后到者覆盖，两个 Tab 动态相同 | 门店 Tab 只取 `targetType=sellerShop`，网格 Tab 只取 `VINCI_SC_SHOP`，各存各的 |
| 日期"近7天/近30天/自定义"切换不重新请求，图表始终 `dateType:7` | 切换即带 `dateType=7/30` 重请求；"自定义"在接口支持区间参数前隐藏（Q 见架构八） |
| 门店 Tab 的"日期范围"控件被注释、网格 Tab 有 | 两 Tab 统一同一套"日期 + 指标"控件 |
| 创建/类型管理经 `setBackInfo` 内存传参 | 选类型页通过 `eventChannel` 接收类型目录与回跳地址 |

### 2.2 门店列表 · `subpages/shop/shop-list/index`

**入口/参数**：首页「企业全部门店」；城市页带 `id&level=2&type=0&noFilter=true&cityCode`；自身下钻带 `id&level&type&sellerId&redirectUrl`；建店成功 `redirectTo ?from=index`。`redirectUrl` 存在时点卡片改跳 `redirectUrl?shopId&shopType`。

**线框**

```
┌──────────────────────────────┐
│ 门店列表（系统导航, 可下拉刷新）│
│ 筛选类型 [城市][战区][自定义]   │ level==1
│ ┌────┬────┬────┐              │
│ │广东│浙江│上海│ 名称+数量宫格 │ → 下钻 level+1
│ └────┴────┴────┘              │
│ (level>1: 子区域横排，level3 可点选高亮)
│ 🔍 搜索门店名称                │ Filter
│ [全部类型 ▾]  [不限标签 ▾]     │
│ 现有门店 N 家                  │
├──────────────────────────────┤
│ 门店名 [类型]        已上架    │
│ [标签][标签]                   │
│ 地址：xxx                      │
│ 城市架构：省-市-区             │
│ 管理架构：一级/二级             │
│ 门店管理员：张三 李四  2025-… │
│ [...]          [门店号] [编辑] │
├──────────────────────────────┤
│ [⊕ 新增门店]     [批量操作]    │ Table 底栏
└──────────────────────────────┘
批量模式底栏：[编辑标签] [回收] [取消编辑]，卡片左侧出现勾选
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 筛选宫格 | `shops/count?type=0|1|2` 返回 `name` + `metadata.count`，按 count 降序 | EchartsOptions(tags) + CustomGrid |
| 类型 Picker | 全部类型、微信小店 WECHAT_STORE、内置类型、`contents(SHOP_TYPE_MANAGE)` 自定义类型 | `picker mode=selector` |
| 标签筛选 | 已选 1 个显示名称，多个显示"首个 等N个标签"，否则"不限标签" | 跳 tag-select-list |
| 卡片 | `name`、类型名、`status==PUBLISHED?已上架:未上架`、`tags` 中有 `metadata.code` 的名称、`location.address`、`location.province/city/area.name`、`tags` 中有 `metadata.grade` 的名称以"/"连接、`wxStaffs` 姓名、`createdTime`；`sign` 为真时盖遮罩 | Table 卡 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 宫格项（level<3） | `navigateTo shop-list?id&level+1&type&sellerId`，导航标题改名称，eventChannel 发 `changeTreeList`（祖先路径） |
| 第 3 级子项 | 选中/取消高亮 → 作为 `areaCode`（城市）或 `wxTagIds`（战区）过滤 |
| 搜索 / 类型 / 标签 | 改 `filterConfig` → 重置第 1 页 → `shops?nameLike&type&wxTagIds` |
| 卡片 | `shop-detail?id&fixSellerId=seller.id`（或 `redirectUrl`） |
| `...` | ActionSheet：一店一群（`metadata.custom` 解析的 `eid` 作号码 `wx.makePhoneCall`，无则"未查询到手机信息"）· 上架/下架（确认框后 `PUT {id,name,status}`）· 删除（红字，确认后 `DELETE`） |
| 门店号 | `/subpages/ip/ip-all-list/index?redirectUrl=…place-list&code=preQrCode&shopId=` |
| 编辑 | `/subpages/shop/shop-edit/index?id=` |
| 新增门店 | 同首页创建，`gotoUrl …?from=list` |
| 批量·编辑标签 | 未勾提示"请勾选要批量操作的数据"→ 确认"确定要编辑N条门店标签吗?"→ 每个勾选项各开一次 tag-select-list（以首项标签为初值）→ 每店 `PUT {…门店, tags: 仅新 SHOP_TAG}`（**会抹掉架构与网格标签**） |
| 批量·回收 | 确认"确定要回收N家门店吗?"→ 逐店 `DELETE` |

**状态**：加载 `showLoading('加载中')`；空——`Empty`（40vh）；分页——触底 `pageSize=10` 追加，下拉刷新回第 1 页；错误——无提示；权限——无。

**原生实现要点**：分页、下钻路径放页面 data；下钻用 `wx.navigateTo({events})` + `getOpenerEventChannel()`；批量模式自建（卡片 checkbox + 底部固定操作栏）；ActionSheet 用 `wx.showActionSheet`，删除用 `wx.showModal` 二次确认。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 批量编辑标签：对每个勾选门店各打开一次标签页（setTimeout 500ms 连开），且写回只含新 SHOP_TAG，抹掉管理架构与网格标签 | 只打开一次标签页（初值为空或交集），确认后逐店"保留非 SHOP_TAG 项 + 新 SHOP_TAG"写回，汇总成功/失败数提示 |
| 批量回收逐个 setTimeout 删除、无结果提示 | 串行/并发删除后统一提示并刷新 |
| 模块级 `pageConfig` 在页面重入时不重置、`isComplete`/`isComplate` 两个拼写混用 | 页面 data 管分页，`onLoad` 重置 |
| 宫格下钻第 3 级在本页点选 | 保留 |

### 2.3 门店详情 · `subpages/shop/shop-detail/index`

**入口/参数**：`id`、`fixSellerId`（门店所属企业）、`tabCurrent`（初始 Tab）、`scene`（小程序码进入，经 `GET /bc/v1/configs/{scene}` 解析 `value` 的 query）。自定义导航，底色 #13c2c2。

**线框**

```
┌──────────────────────────────┐
│ ‹                         ... │ 右上 … → ActionSheet
│ [图标] 门店名        [二维码] │ 头卡 headTitle / description 省-市-区
│  门店类型 · 管理架构 · 地区 · 门店地址 · 经纬度 · 联系人 · 电话 │ infoList
├─[Tab 门店]────────────────────┤
│ 门店数据 ›                     │ → 本页 tabCurrent=2 (redirectTo)
│  员工数 │ 客户数 │ 群人数       │
│ 门店标签 ›  [标签][标签]/暂无标签│
│ 最新动态        查看全部 ›      │
│ 多渠道门店      查看全部 ›      │ 最多 3 张平台色卡：头像 名称 · 正常 · thirdCode
├─[Tab 经营]────────────────────┤
│ 门店经营：客户管理 素材管理 活动管理 订单管理 卡券管理 达人管理 │
│ 门店管理：员工管理 任务管理 设备管理 商品管理 │
│ 门店进销存：采购                │
├─[Tab 数据]────────────────────┤
│ [基础][渠道][群数据][任务]      │
├─[Tab 设置]────────────────────┤
│ 门店成员 N 人 ›  头像×8 [+][−] │ 头像下标"管理员/店员"
│ 门店分组  当前分组名 ›          │
│ 门店标签管理  标签,标签 ›       │
│ 门店架构管理  一级-二级 / 未配置 ›│
│ 门店裂变群配置 已关联N个群聊/未关联 ›│
│ 第三方平台绑定 ›                │
├──────────────────────────────┤
│ [门店] [经营] [数据] [设置]     │
└──────────────────────────────┘
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡 infoList | 门店类型（`SHOP_TYPE` 查 `type`）、管理架构（`tags` 中 grade 项名称"-"连接）、地区（省/市/区，过滤 code=-1）、`location.address`、`longitude`、`latitude`、`contactName`、`phone` | InfoPage |
| 门店数据 | 员工数=`wxEmployees.length`；客户数=`lx_all_nums`；群人数=`group_retain_custome_nums`（来自 `rpt_daily_shop_data_stat`，`SERVICE_STATION` 类型改用 `vinci_shop_level4_…`） | 三栏 |
| 门店标签 | `tags` 中 `metadata.code==SHOP_TAG` | 标签块 |
| 最新动态 | `footprints(targetType=task_v2, targetId=门店id)` | Trends |
| 多渠道门店 | `metadata.thirdBinding` 解析后前 3 项 | 平台色卡 |
| 经营九宫格 | 见交互表；"达人管理"无 url → toast"开发中"；"采购"→ 模态"功能开发中，敬请期待" | 列表 |
| 数据·基础 | `TabBase sellerInfo=门店对象` | taro-base corp-tab |
| 数据·渠道 | `rpt_shop_contact_data_stat`：`desk_name`、客户总数 `all_nums`、昨日/7日/30日扫码 `visit_num_*`、昨日/7日/30日新增 `lx_add_nums_*` | 卡片列表 |
| 数据·群数据 | `ads_shop_qw_group_cust_day`：群名、入群/流失（日/周/月） | 卡片列表 |
| 数据·任务 | `rpt_shop_task_stat`（写死测试企业）：门店名、昨日/7日/30日新增（群）、客户数、群人数、群数 | 卡片 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 右上 … | ActionSheet：上架/下架（`PUT {id,name,status}`）· 编辑（`shop-edit?id&fixSellerId`）· 删除（红字，确认"确认删除此门店？/删除后相应门店将会永久失效"→`DELETE`→1 秒后返回） |
| 二维码 | InfoPage 生成 `subpages/shop/shop-detail/index?id=` 小程序码，浮层可"保存到相册" |
| 员工数 / 门店成员 › | `shop-staff-list?shopId`（设置页那条带 `fixSellerId`） |
| 客户数 | `/subpages/customer/customer-list/index?shopId` |
| 群人数 | `/pages/subpackage/groupchat/groupchat-list/index` |
| 门店标签 / 门店标签管理 | `compon/tag/tag-select-list?type=SHOP_TAG`（初值=当前 SHOP_TAG）→ 回传后 `PUT {id,name,tags:[末级架构节点, GROUP_TAG…, 新 SHOP_TAG…]}` |
| 查看全部（动态） | `/compon/list/trends-list/index?targetType=task_v2&id=` |
| 多渠道 查看全部 / 第三方平台绑定 | `shop-money-list?id&name`，eventChannel `openTripartitePlatformList{selectedList: thirdBinding, metadata}` |
| 经营九宫格 | 客户 `customer-list?shopId` · 素材 `source-list?shopId` · 活动 `activitys-list-two?shopId` · 订单 `transaction/new-list?shopId` · 卡券 `/native/…/couponList?shopId` · 员工 `shop-staff-list?shopId&fixSellerId` · 任务 `task-list?shopId` · 设备 `equipment-list?shopId` · 商品 `product-list-new?shopId` |
| 群数据卡 | `navigateTo(groupchatUrl + '?id=…')`——`groupchatUrl` 是组件入参，作为页面时为 undefined，跳转失败 |
| 任务卡 | `navigateTo('index?id=shop_eid&fixSellerId')`（相对路径，回到本页） |
| 头像区 + / − | 都是 `selectEnterpriseContact(multi)` → `PUT {id,name,wxEmployees, wxStaffs:[]}`（会清空管理员） |
| 门店分组 | `group-select-list?choose=true&checkItemId=customTags[0].id&checkItemType=CUSTOM_TAG` → `chooseOver` → `PUT {…门店, customTags:[分组]}`，toast"修改分组成功" |
| 门店架构管理 | `defined-tag-list?select=true&selectedIds=当前架构ids` → `finishDefinedSelectList` → `PUT {id,name,tags:[非架构标签…, 所选…]}` |
| 门店裂变群配置 | `groupchat-list?id&name&type=GROUP_CHAT_JOIN_WAY`，eventChannel `openChatList{shopInfo, selectedList: wxGroupChats, metadata}` → `finishChatSelectList` → `PUT {id,name,wxGroupChats}` |

**状态**：加载——无 loading；空——各卡 `Empty`（30vh）、"暂无标签"、"未配置"、"未关联"；分页——无；错误——无；权限——无。`useDidShow` 重拉详情。

**原生实现要点**：同 info-page 组件（换色 + 右上按钮插槽 + 二维码浮层）；数据页签用自建 segmented；`fixSellerId` 随请求以 `sellerId` 传入；扫码 `scene` 在 `onLoad(options)` 里先换取参数再拉详情。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 群数据卡跳 `groupchatUrl`（页面下为 undefined），跳转失败 | 跳 `/pages/subpackage/groupchat/groupchat-detail/index?id=group_id&fixSellerId`（与原 definedtag-info 的群详情一致） |
| "任务"页签用写死的测试企业 `wwa0eca081a49d28e9` 与 2024 日期 | 原为占位：改传当前 `fixSellerId`、本门店 `shop_eid`、近 30 天；接口参数见架构八·Q6 |
| 任务卡点击 `navigateTo('index?id=…')` 回到本页 | 去掉点击 |
| 改标签只保留管理架构最后一级节点 | 保留门店原有全部非 SHOP_TAG 项 |
| 成员 +/− 都写 `wxStaffs: []`，清空管理员 | 写回 `wxStaffs = 原管理员 ∩ 新成员`；"−"改为进入成员页删除态 |
| 统计请求用 `fixSellerId`，从网格/架构页进入时为空导致 `/sellers/undefined/…` | 为空时取当前企业 `sellerId` |
| "门店数据 ›" 用 `redirectTo` 重开本页切 Tab | 页内切到"数据"Tab |
| 并入 `shop-info`（数据版详情） | "数据"Tab 合并 shop-info 的客户数据/实时访问/昨日数据卡；shop-info 的入口全部改跳本页 `tab=data`（见 2.18） |

### 2.4 创建门店 / 编辑门店 · `subpages/shop/shop-edit/index`

**入口/参数**：新建 `?from=index|list&type=类型`（经 select-type-list）；编辑 `?id[&fixSellerId]`；`pid`、`templateId` 兼容参数。自定义导航，标题"创建门店"/"编辑门店"。

**线框**

```
┌──────────────────────────────┐
│ ‹        创建门店              │
│ [ 门店 ]  [ 设置 ]             │ AtTabs
├─[门店]────────────────────────┤
│ 基本信息                       │
│ 店铺名称*      [请输入店铺名称] │
│ ┌门店简介：描述门店的场景等信息┐│ textarea
│ 绑定激活码*            code ›  │ picker
│ 自定义分组             名称 ›  │ → group-select-list
│ 地址信息                       │
│ 详细地址*   [请填写]     [🗺]  │ chooseLocation
│ 省-市-区                       │
│ 经纬度将根据选择地址自动生成(红)│
│ 经度*  [   ]   纬度*  [   ]    │
│ 门店图片                       │
│ 门店头图*  [+]                 │ 1 张
│ 门店环境照片 [+][+][+]          │ ≤3 张
│ 营业信息                       │
│ 联系人 [ ]   联系电话* [ ]      │
│ 门店运营信息                   │
│ 三方门店Code [ ]  入群链接 [ ]  │
├─[设置]────────────────────────┤
│ 门店成员  头像(店长/店员)[+][−] │
│ 门店成员 N 人 ›                 │ → shop-staff-list(本地模式)
│ 门店标签管理    名称 / 未设置 › │
│ 门店分组管理    名称 / 未设置 › │ → defined-shopTag-list
│ 门店管理架构    名称 / 未设置 › │ → defined-tag-list
│ 第三方平台绑定               ›  │
├──────────────────────────────┤
│        [ 提交 / 保存 ]          │ BottomBtnGroup
└──────────────────────────────┘
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么（字段→来源） | 组件 |
|---|---|---|
| 店铺名称 | `name` | input |
| 门店简介 | `description` | textarea |
| 绑定激活码 | `couponCode`；选项=`coupons?moldId=-&status=NORMAL` 前 5 条的 `code` | picker |
| 自定义分组 | `customTagsId` / `customTags[0]`；名称从 `tags(categoryCode=SELLER_DEFINED 或 type=CUSTOM_TAG)` 列表中查 | 跳转选择 |
| 地址 | `location.address`（输入框 onInput 实际写到 `name`，即手输地址会覆盖店名）、`province/city/area.name` | input + 地图按钮 |
| 经纬度 | `location.longitude` / `location.latitude`（可手改） | input |
| 图片 | `cover[]`(1) / `banner[]`(3)；编辑时由 `media` 按 layout 拆出 | ImageUpload |
| 营业 | `contactName`、`phone` | input |
| 运营 | `metadata.thirdShopCode`、`metadata.groupLink` | input |
| 成员 | `wxEmployees` 头像 + 姓名，`wxStaffs` 含者标"店长"否则"店员" | 头像格 |
| 标签/分组/架构 | `shopTagList` / `tags` / `definedTagList`（编辑时只取最后一级） | 菜单行 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 地图按钮 | `wx.chooseLocation` → `GET apis.map.qq.com/ws/geocoder/v1?location=lat,lng&key=…` → 写 `location{address=formatted_addresses.standard_address, province{code=adcode[0:2],name}, city{code=adcode[0:4], name=直辖市?'市辖区':city}, area{code=adcode,name=district}, longitude, latitude}` |
| 自定义分组 | `group-select-list?choose=true&checkItemId&checkItemType=CUSTOM_TAG&code=SELLER_DEFINED&pid=false&type=<type>` → `chooseOver` 回填 |
| 头像 + / − | `selectEnterpriseContact(multi, 已选ids)` → 覆盖 `wxEmployees` |
| 门店成员 N 人 › | `shop-staff-list?staffList=JSON&employeesList=JSON`（本地模式），返回时 `onBack` 回填 `wxStaffs/wxEmployees` |
| 门店标签管理 | `tag-select-list?title=选择门店标签`（SHOP_TAG）→ `shopTagList` |
| 门店分组管理 | `defined-shopTag-list?select=true&selectedIds=tags` → 回填 `tags`（提交时被覆盖，见第六节） |
| 门店管理架构 | `defined-tag-list?select=true&selectedIds` → `definedTagList` |
| 第三方平台绑定 | `shop-money-list?name`（无 id，结果经事件回填 `metadata`） |
| 提交 | 校验顺序：名称"请输入店铺名称" → 电话"请输入联系电话" → 头图"请上传门店头图" → 地址"请查询地址信息" → 经度"请输入经度" → 纬度"请输入纬度" → (新建)激活码"请选择激活码"；新建先核销激活码；组装后 POST/PUT；toast"操作成功"，1 秒后 `from=index` → `redirectTo shop-list?from=index`，否则返回 |

**状态**：加载——提交时按钮 loading（仅编辑分支置 true）；空——激活码无选项时 picker 为空；错误——核销/提交失败无提示；权限——无。

**原生实现要点**：两页签用自建 tabs；ImageUpload 用 `wx.chooseMedia` + 上传接口（01 定义）；地图选点 `wx.chooseLocation` 需 `requiredPrivateInfos` 声明；逆地址解析改走后端代理或在 `apis.map.qq.com` 合法域名下调用，**腾讯位置服务 key 不放前端**（见重构调整）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 编辑时调 `shop.getWithSellerId`（基础库不存在，编辑页拿不到数据） | `GET /sc/v1/sellers/{fixSellerId|当前}/shops/{id}` |
| 手输"详细地址"的 onInput 写进 `name`，覆盖店名 | 写 `location.address` |
| "自定义分组"（门店页签，写 `customTags`）与"门店分组管理"（设置页签，选 SELLER_DEFINED 一级节点写 `tags`，提交时被覆盖、无效果）两处并存 | 合并为设置页签一项"门店分组"，单选 CUSTOM_TAG 写 `customTags`；删除 defined-shopTag-list 入口 |
| 提交 `tags = shopTagList + definedTagList`，丢失原有 GROUP_TAG | `tags = SHOP_TAG + 架构节点 + 原 GROUP_TAG` |
| 激活码 Picker 只取前 5 条 | 改为可搜索/分页的选择页（或输入激活码后校验） |
| 腾讯位置服务 key 写在前端 `getLocationCode` | 逆地址解析改由后端代理（或使用带签名校验的 key），前端不持 key |
| 新建分支 loading 先置 false、核销/提交失败无提示 | 提交全程 loading，失败 toast 后端 message |
| 类型模板 `control_list` 拷进表单但不渲染 | 是否渲染自定义字段为产品口径，见七·U4 |

### 2.5 门店成员 · `subpages/shop/shop-staff-list/index`

**入口/参数**：详情页 `?shopId[&fixSellerId]`（服务端模式）；编辑页 `?staffList=JSON&employeesList=JSON`（本地模式）；`deleteStaff=true` 直接进入删除勾选态。自定义导航。

**线框**

```
┌──────────────────────────────┐
│ ‹       门店成员           ... │
│ [头像] 张三 @管理员  设为管理[●]│
│ [头像] 李四 @店员    设为管理[○]│
│ …                              │
│ (删除态: 左侧圆形勾选)          │
│ [ 取消 ]        [ 确认移除 ]    │ 删除态底栏
└──────────────────────────────┘
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 成员行 | `wxEmployees[]`：默认头像、`contactPlugin` 姓名、`wxStaffs` 含者"@管理员"(绿)否则"@店员"(橙) | 列表 |
| 设为管理 | 开关 = 是否在 `wxStaffs` | switch |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 返回 ‹ | 服务端模式直接返回；本地模式 `eventChannel.emit('onBack',{data})` 后返回 |
| … | ActionSheet：新增成员 · 删除成员(红) |
| 新增成员 | `selectEnterpriseContact(multi)` → 服务端 `PUT {id,name,wxStaffs:[],wxEmployees:选中}`；本地同改 |
| 删除成员 | 进入勾选态；确认移除 → 从 `wxStaffs`、`wxEmployees` 去掉 → `PUT`；`deleteStaff=true` 时 1 秒后返回 |
| 设为管理开关 | 切换 `wxStaffs` → `PUT {id,name,wxStaffs,wxEmployees}` |

**状态**：加载——无；空——`Empty`；分页——无；错误——无；服务端模式取详情调用不存在的 `getWithSellerId`。

**原生实现要点**：`switch color=#13c2c2`；本地模式通过 opener eventChannel 回传成员对象。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 服务端模式取详情调不存在的 `getWithSellerId` | 改 `GET /shops/{id}`（带 sellerId） |
| "新增成员"用选人结果整体覆盖 `wxEmployees` 并清空 `wxStaffs` | `wxEmployees` = 选人结果（选人页带入已选），`wxStaffs` = 原管理员 ∩ 新成员 |
| 新增成员 `selectEnterpriseContact` 传入的已选值是对象数组而非 id | 传 id 数组 |

### 2.6 第三方平台绑定 · `subpages/shop/shop-money-list/index`

**入口/参数**：`?id&name`（详情，直接保存）或 `?name`（编辑页，事件回传）；eventChannel `openTripartitePlatformList{selectedList: JSON字符串, metadata}`。

**线框**

```
┌──────────────────────────────┐
│ 第三方平台绑定（系统导航）      │
│ 已绑定门店                绑定›│
│ ┌[头像] 抖音门店   正常 ─────┐ │ 平台底色卡
│ │                    code123 │ │
│ └──────────────── 解绑 ──────┘ │
│ 你还可以绑定              更多›│
│ ┌[头像] 大众点评门店  立即绑定┐│
│ ┌[头像] 快手门店      立即绑定┐│
└──────────────────────────────┘
弹窗：添加三方门店 [请输入三方Code] [取消][确定]
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 已绑定 | `selectedList[]`：`avatar` `name` `thirdCode`，背景 `background` | 卡片 |
| 可绑定 | `ShopTempleteOptions[0].children`（7 个平台，**不排除已绑定**） | 卡片 |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 立即绑定 | 打开弹窗；确定时空值提示"请输入三方Code"；追加 `{…平台, thirdCode}` → `metadata.thirdBinding = JSON.stringify(列表)` → 有 id `PUT {id,name,metadata}`，无 id `emit finishTripartitePlatformSelectList(metadata)` |
| 解绑 | 从列表移除并同样写回 |

**状态**：无加载/分页；空——已绑定区为空时只显示标题。

**原生实现要点**：弹窗用自建 modal（含 input）；平台卡底色取 `background`。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| "可绑定"区不排除已绑平台，同一平台可重复绑 | 已绑平台从可绑区移除；已绑卡支持"编辑 Code" |
| "绑定 ›""更多 ›"无动作 | 去掉 |
| 无 id（编辑页）时回传整个 metadata | 只回传 `thirdBinding`，由编辑页合并 |

### 2.7 门店管理架构管理 / 门店分组管理 · `subpages/shop/defined-tag-list/index`

**入口/参数**：管理菜单（架构：无 type；分组：`type=CUSTOM_TAG`）；详情/编辑选择：`select=true&selectedIds`；下钻：`pid&level&name&type&select&selectedIds`；`tag-detail` 进入：`pid&level=3&select=false&type`。标题：分组模式"门店分组管理"或节点名。

**线框**

```
level=1（管理）                 level≥2（节点内）
┌───────────────────────┐   ┌───────────────────────┐
│ [图]一级架构A        › │   │ 绑定成员                │
│ [图]一级架构B        › │   │  [头像]张三 [头像]李四   │
│                         │   │ 子架构                  │
│                         │   │  [图]二级架构a        › │
│                         │   │ 关联门店                │
│                         │   │  [图] 门店名 [类型]     │
│                         │   │   地址… 门店管理员…    │
│                         │   │   2025-01-01 10:00     │
│ [   添加架构   ]        │   │ [添加门店][添加子架构][更多管理]│
└───────────────────────┘   └───────────────────────┘
选择模式：行首单选图标 + 底栏 [取消][确认]
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 绑定成员 | 当前节点 `staffs[]`（`contactPlugin showAvatar`） | 头像列 |
| 子节点 | 架构：`tags(categoryCode=SELLER_DEFINED, onlyTop|parentId)`；分组：`type=CUSTOM_TAG` | 列表 |
| 关联门店 | 架构 `shops?wxTagIds=pid`、分组 `shops?customTagIds=pid`；卡片：`media[0].url`、名称、类型名、地址、管理员、创建时间 | 列表 |
| 文案 | 分组模式"分组/子分组"，架构模式"架构/子架构" | — |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 行 | 下钻 `level+1` |
| 选择图标（select=true） | 单选切换；确认 → `getEventChannel(level).emit('finishDefinedSelectList', 选中tag[])` → `navigateBack(delta=level)` |
| 添加架构/子架构 | 弹窗"请输入架构名称"→ `POST /bc/v1/tags`；架构第 3 级与分组第 2 级不显示 |
| 添加门店（level≠1） | `shop-select-list?mode=multi` → `finishShopSelectList` 逐店 `PUT`（挂本节点）；`onHandleRemove` 摘除 |
| 更多管理 | ActionSheet：编辑架构（改名 `PUT`）· 编辑成员（`selectEnterpriseContact` → `PUT staffs`）· 移除门店（有门店才进入勾选态）· 删除该架构（确认"请确认是否要删除该架构"→`DELETE`→返回） |
| 门店卡 | 普通态跳 `shop-detail?id`；移除态勾选 |
| 移除态底栏 | 取消 / 移除（未选提示"请选择需要移除的门店"） |

**状态**：加载 `showLoading`；空——选择模式无节点、或节点内无门店时 `Empty`；分页——门店 10 条/页（下拉刷新重载，触底实际调用的是重拉节点列表）；错误——无。

**原生实现要点**：一个页面两种模式（管理/选择）× 两种对象（架构/分组）；选择模式的多级下钻改为**页内下钻**（同一页面替换当前层数据 + 面包屑），确认时直接 `eventChannel.emit` 并 `navigateBack(1)`，避免跨多级取 opener。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 分组模式挂门店写 `customTags = [门店的 GROUP_TAG…, SHOP_TAG…, 本分组]` | `customTags = [本分组]` |
| 移除门店把 `tags`（或 `customTags`）整列置空，连带清掉 SHOP_TAG/GROUP_TAG | 只去掉本节点（架构模式去掉所有 grade 项，分组模式 `customTags=[]`） |
| 架构模式挂门店时丢弃门店原有架构节点、保留 SHOP/GROUP 标签 | 保留（一个门店只属一个架构节点，属业务规则） |
| 触底加载调用的是"重拉节点列表"，门店不翻页 | 触底翻门店页 |
| 选择模式跨 level 级 `navigateBack(level)` 回传 | 页内下钻，单级返回 |
| 改名、删除提示里分组模式仍写"架构" | 文案按模式切换 |
| 编辑成员写 `nicknName` 拼写 | 字段以后端为准（`nickName`，见架构八·Q3 同类） |
| defined-shopTag-list 是本页的分叉副本 | 合并进本页，删除 2.8 |

### 2.8 门店分组管理（编辑页选择）· `subpages/shop/defined-shopTag-list/index`

**入口/参数**：仅 shop-edit `?select=true&selectedIds`。

**线框/区域**：同 2.7 选择模式；节点源 `tags(categoryCode=SELLER_DEFINED, onlyTop=true)`（即一级管理架构），节点内门店卡、`GROUP_TAG` 网格标签列表。

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 选择 + 确认 | `emit finishDefinedSelectList` → 编辑页写 `formData.tags`（随后提交被覆盖，无效果） |
| 管理类操作 | 与 2.7 相同（新建/改名/编辑成员/挂摘门店/删除），新版仅以选择模式进入 |

**状态**：同 2.7。

**原生实现要点 / 重构调整**：原行为——编辑页"门店分组管理"进入本页选 SELLER_DEFINED 一级节点，结果写 `formData.tags` 后被提交覆盖、无任何效果 → 重构后——**删除本页**，"门店分组"统一为 CUSTOM_TAG 单选（2.9），管理架构统一走 2.7。

### 2.9 分组列表 · `subpages/shop/group-select-list/index`

**入口/参数**：`choose=true&checkItemId&checkItemType=CUSTOM_TAG[&code=SELLER_DEFINED&pid&type]`。

**线框**

```
┌──────────────────────────────┐
│ [图] 分组A                  ✓ │ 当前选中显示对勾
│ [图] 分组B                    │
└──────────────────────────────┘
```

**区域/交互**

{cols: 30% auto}

| 项 | 内容 |
|---|---|
| 数据 | 无 `code`：`GET /bc/v1/tags?type=CUSTOM_TAG&onlyTop=true`；有 `code`：`GET /sc/v1/sellers/{sellerId}/tags`（`type` 参数为真时 `type=CUSTOM_TAG`，否则 `categoryCode=SELLER_DEFINED`） |
| 点一行 | `emit chooseOver {item}` → 返回 |

**状态**：`showLoading`；空 `Empty`；无分页。

**原生实现要点 / 重构调整**：原行为——同一页按 `code`/`type`/`pid` 三个字符串参数（含字面量 "false"）在 bc 与 sc 两个接口间切换 → 重构后——只服务"门店分组"一种用途，固定 `GET /bc/v1/tags?type=CUSTOM_TAG&onlyTop=true`，并入统一选择页（第四节 `picker`，`kind=shopGroup`）。

### 2.10 选择门店 · `subpages/shop/shop-select-list/index`

**入口/参数**：`mode=multi`（架构/标签页加门店）或 `isBack=true`（单选即返回）；eventChannel `openShopSelectList{selectedIds}`。自定义导航"选择门店"。

**线框**

```
┌──────────────────────────────┐
│ ‹        选择门店              │
│ 🔍 搜索                         │
│ [图] 门店名 [类型]              │
│   地址：…  门店管理员：…        │
│   2025-01-01 10:00:00   [加门店]│ 已加入显示"已添加"
└──────────────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 加门店 / 选择门店 | 加入已选 → `emit finishShopSelectList{selectedIdList, selectedShopList}`（**每点一次就触发一次**，打开方立即写库）；`isBack` 时返回 |
| 已添加 | ActionSheet"移除后，该门店将不会展示"→ 移除门店 → `emit onHandleRemove{selectRemoveItem, selectRemoveList}` |
| 搜索 | `nameLike` 重查 |

**状态**：`showLoading`；分页 20 条触底；无空态组件。

**原生实现要点**：并入统一选择页 `picker?kind=shop&mode=multi|single`（第四节）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 每点一次"加门店"就回传一次，打开方立刻逐店 PUT；"已添加"再点即移除并写库 | 页内勾选，底部"确定（N）"一次回传新增与移除两个集合，打开方批量写库并统一提示 |
| 无空态 | 加 Empty |
| shop-select-list / shop-grid-select-list / shop-checked / radio-list(type=shop) 四个门店选择页 | 合并为一个 |

### 2.11 城市架构 · `subpages/shop/shop-city-list/index`

**入口/参数**：管理菜单「门店城市区域管理」；无参数。

**线框**

```
┌──────────────────────────────┐
│ B  北京市（12）                 │ AtIndexes 按拼音分组
│ G  广州市（30）  贵阳市（3）     │
│                     A B C … Z │ 右侧字母条
└──────────────────────────────┘
```

**区域/交互**

{cols: 30% auto}

| 项 | 内容 |
|---|---|
| 数据 | `GET /shops/count/by/location` → 按 `pinyin` 分组，项名 `city.name（count）` |
| 点城市 | `shop-list?id=code&level=2&type=0&noFilter=true&cityCode=code`，标题改城市名，`changeTreeList`=[直辖市时一级{name}, 二级{城市}] |

**状态**：无 loading/空态。

**原生实现要点**：自建索引列表（`scroll-view scroll-into-view` + 右侧字母条触摸定位）。

### 2.12 门店网格列表 · `subpages/shop/shop-grid-list/index`

**入口/参数**：`type=SHOPGRID`；网格内 `pid&level=2&name`。

**线框**

```
level=1                         level=2（网格内）
┌──────────────────────┐   ┌──────────────────────┐
│ [图] 网格A          › │   │ 关联门店               │
│ [图] 网格B          › │   │ [图] 门店名 [类型] …   │
│                        │   │                        │
│ [   添加网格   ]       │   │ [添加门店]  [更多管理]  │
└──────────────────────┘   └──────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 网格行 | 下钻 `pid&level=2&name&type` |
| 添加网格 | 弹窗"请输入网格名称"→ `POST /catalogs {name,order:'',icon:'',type:SHOPGRID}` |
| 添加门店 | `shop-grid-select-list?mode=multi&type=SHOPGRID`（`openShopSelectList{selectedIds: 当前门店对象[], catalog}`）→ 逐店 `PUT {…门店, metadata:{…, shopGridId:pid}}`，toast"添加成功" |
| 更多管理 | 编辑当前网格（`PUT /catalogs/{id}`）· 移除门店（勾选 → `PUT shopGridId:''`，"移除成功"）· 删除该网格（确认"请确认是否要删除该网格"→`DELETE /catalogs/{id}`→返回） |
| 门店卡 | `shop-detail?id` |

**状态**：`showLoading`；网格内无门店 `Empty`；网格内门店查询**不带分页参数**；下拉刷新重载。

**原生实现要点**：与 2.7 同构，复用"节点 + 关联对象"组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 网格内门店查询不带 `pageNum/pageSize` | 正常分页 |
| `useDidShow` 中同时调 getShopList 与 initGetShopList，重复请求 | 只调一次 |
| 加门店后 setTimeout 1 秒刷新两次 | 写库完成后刷新一次 |
| 加入其他网格的门店时静默改归属 | 选择页对"已属其他网格"的门店标注所属网格，确认后改归属 |

### 2.13 选择门店（网格）· `subpages/shop/shop-grid-select-list/index`

**入口/参数**：`type=SHOPGRID&mode=multi`；`openShopSelectList{selectedIds: 门店对象[], catalog}`。

**线框/交互**：同 2.10，按钮"加门店 / 已加入"；卡片多一行"创建时间"；已加入点击弹出移除确认，`emit onHandleRemove{selectRemoveItem}`。列表**不排除已属其他网格的门店**，加入即改归属。

**状态**：`showLoading`；20 条分页。

**原生实现要点 / 重构调整**：并入统一门店选择页 `picker?kind=shop&mode=multi&context=grid`（第四节），回传语义同 2.10。

### 2.14 裂变群链接列表 · `subpages/shop/shop-group-configuration/index`

**入口/参数**：管理菜单「门店裂变群管理」。

**线框**

```
┌──────────────────────────────┐
│ 🔍 搜索  排序[按添加时间排序]   │ Filter
│ 门店裂变群链接 N 个             │
│ ┌[二维码] 群名（群链接）  正常 ┐│
│ │ 状态：正常                  ││
│ │ 群链接：https://…   [复制]  ││
│ │ 种子群：xxx                 ││
│ │ 关联门店：xxx               ││
│ │ 2025-01-01 10:00  [...][编辑]││
│ └─────────────────────────────┘│
│ [⊕ 新增群链接]   [批量操作]     │
└──────────────────────────────┘
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 卡片 | `metadata.qrCode`（预览/复制）、状态 `metadata.errCode?关闭:正常`、种子群名（activity GROUP_CHAT 对应）、关联门店名（shop 列表对应 `metadata.shopId`）、`createdTime` | Table |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 二维码 | `wx.previewImage` |
| 复制 | `wx.setClipboardData`，"链接已复制"/"复制失败" |
| 编辑 | `shop-group-setup?id`，eventChannel `copyShopPoster{item}` |
| … | ActionSheet 删除（确认后 `DELETE /configs/{id}`） |
| 新增群链接 | `shop-group-setup` |
| 批量·回收 | 逐条 `DELETE` |

**状态**：`showLoading`；分页 10 条；下拉刷新。

**原生实现要点 / 重构调整**：原行为——列表每页额外拉门店与种子群全量列表在前端匹配名称 → 重构后——门店名/种子群名按页内 id 批量查询（`shops?id=` / `activities/{id}`），或由后端在配置列表补 `shopName`、`groupName`（接口变更见架构八）。

### 2.15 创建/编辑门店裂变群链接 · `subpages/shop/shop-group-setup/index`

**入口/参数**：新建无参；编辑 `?id` + `copyShopPoster{item}`。自定义导航（配置标题误为"创建门店"，页面头写"创建/编辑门店裂变群链接"）。

**线框**

```
┌──────────────────────────────┐
│ ‹   创建门店裂变群链接          │
│ 基本信息                       │
│ 选择已有群*          群名 ›     │
│ 群聊名称*  [请输入群聊名称]      │
│ 群序号*    [请输入群序号]        │
│ [备注                        ]  │
│          [ 提交 ]               │
└──────────────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 选择已有群 | `/subpages/customer/clientele-select-list/index?isBack=true&shopId` → `finishShopSelectList` → 取群详情 `activity.get` 的 `shop.id` 作 `shopId` |
| 提交 | 校验"请选择已有群""群聊未关联门店""请输入群聊名称""请输入群序号" → 新建 `POST configs/chat/add/join/way` / 编辑 `POST configs/chat/{id}/update/join/way`；"操作成功"后返回 |

**状态**：回填失败提示"解析配置数据失败"。

**原生实现要点 / 重构调整**：`room_base_id` 用 `type=number`。原行为——页面配置标题写"创建门店"、提交前 `setLoading(false)` 立即复位、新建时额外拉门店与种子群全量列表未使用 → 重构后——标题"创建/编辑裂变群链接"、提交全程 loading、去掉无用请求。

### 2.16 选择裂变群链接 · `subpages/shop/shop-select-configuration/index`

**入口/参数**：30 模块 `groupchat-list` → `?isBack=true`；`openShopSelectList{selectedIds:[config_id]}`。

**线框/交互**：标题"选择裂变群链接"；列表 = `configs(type=GROUP_CHAT_JOIN_WAY)`，配种子群名；点"选择"→ `emit finishShopSelectList{selectedIdList, selectedShopList}` 并返回（调用方取 `metadata.configRes.join_way`）；已选项可"移除群链接"；底部"新增"跳 `shop-group-setup`。

**状态**：`showLoading`；分页。

**原生实现要点 / 重构调整**：并入统一选择页 `picker?kind=joinWay&mode=single`（第四节）；调用方（30 模块 groupchat-list）改调新路由。

### 2.17 门店标签管理 · `subpages/shop/shop-tag-info/index`

**入口/参数**：标签中心 `tag-list` → `?id=标签id`（路由大小写问题见台账）。

**线框**

```
┌──────────────────────────────┐
│ 标题=标签名                    │
│ [图] 门店名            ›        │ 打了该标签的门店
│ …                              │
│ [添加门店][移除门店][修改标签]  │
└──────────────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 门店行 | `shop-info?id`（数据版详情） |
| 添加门店 | `shop-select-list?mode=multi` → 逐店 `PUT tags=[原架构…, GROUP_TAG…, SHOP_TAG…, 本标签]` |
| 移除门店 | 勾选态 → 逐店去掉本标签 `PUT` |
| 修改标签 | 弹窗"修改当前标签名称"→ `PUT /bc/v1/tags/{id}`，"修改成功" |

**状态**：`showLoading`；空 `Empty`；分页触底。

**原生实现要点 / 重构调整**：同 2.7 节点页。原行为——注册路由 `shop-tag-info` 与目录 `shop-tag-Info` 大小写不一致；门店行跳 shop-info → 重构后——路由与目录统一小写 `shop-tag-info`；门店行跳门店详情 `shop-detail?tab=data`。

### 2.18 门店详情（数据版）· `subpages/shop/shop-info/index`

**入口/参数**：`?id[&fixSellerId&shopName]`，来自 shop-tag-info、点位/商业体详情"门店数据"。

**线框**

```
[门店] 门店员工 ›(头像 + / − → toast"暂不对您开放使用") · 门店标签 · 门店数据(员工/客户/群人数) · 多渠道门店 · 门店动态
[经营] 门店经营 / 门店管理 入口（同详情）
[数据] [客户数据][渠道数据][群数据]
       客户数据：企微总客户数 流失总客户数 客户群人数 客户群总数 今日/昨日/7日/30日新增(含"飞冰")
       实时访问数据：日期[近7天][近30天] 类型[扫码次数][扫码人数] 24h 三线(当前/1天前/7天前)
       昨日数据：扫码人数/新扫码数/新增客户/流失客户/扫码次数/老客户数/新增群客户/流失群客户 × 日周月
[设置] 权限管理 · 管理架构 · 城市架构 · 全渠道门店 · 一店一群 · 门店号样式 · 管理日志（url 为空，点击无反应）
```

**区域/交互**：数据来自 `shop.get` 与统计 `h5visit_stat_instant`、`vinci_connect_operate_data`、`common_seller_stat`、`vinci_shop_rpt_fb_customer_stat`、`rpt_daily_shop_data_stat`、`rpt_shop_contact_data_stat`、`rpt_shop_group_relate_stat`；页内只读，执行人头像 +/- 提示"不支持您的操作"。

**状态**：`showLoading('加载中')`；下拉刷新。

**原生实现要点 / 重构调整**：原行为——独立一页"数据版门店详情"，与 shop-detail 四 Tab 结构重复，设置页 7 项均无动作、成员 +/− 提示"暂不对您开放使用" → 重构后——**删除本页**，其客户数据 / 实时访问（24h 三线）/ 昨日数据卡并入 shop-detail "数据"Tab 的"基础"子页签（按需懒加载）；所有入口（shop-tag-info、点位/商业体详情）改跳 `shop-detail?id&tab=data`。

### 2.19 门店组 · `subpages/shop/shop-checked/index`

**入口/参数**：70 模块 `ip-all-list` → `?type=radio`（默认 `checked` 多选）。

**线框**

```
┌──────────────────────────────┐
│ 🔍 搜索门店（nameLike）         │
│ 已选中门店                      │
│ [门店A ×][门店B ×] / 未有门店被选中│
│ 门店列表                [全选]  │ radio 模式无全选效果
│ ☐ 门店名                        │
│ [ 取消 ]        [ 确定 ]        │
└──────────────────────────────┘
```

**交互**：勾选（radio 模式互斥）；点已选标签取消；确定 `emit shopList(已选[])` 并返回。数据 `shops?sort=createdTime,desc` 分页。

**状态**：`showLoading`；分页触底。

**原生实现要点 / 重构调整**：并入统一门店选择页 `picker?kind=shop&mode=single|multi`；原"全选"在单选模式下无意义 → 仅多选显示；调用方（70 模块 ip-all-list）改调新路由，回传事件名统一为 `picked`。

### 2.20 网格列表 · `subpages/shop/group-tag-list/index`

**入口/参数**：铺位首页「授权」Tab「企业全部授权数」。

**线框**

```
┌──────────────────────────────┐
│ 🔍 名称 [所有类型 ▾]           │ 所有类型/门店网格/管理网格/自定义
│ [图] 标签名               ›     │
└──────────────────────────────┘
```

**区域/交互**：类型对应 `categoryCode` 空/`GROUP_TAG`/`SELLER_DEFINED`(onlyTop)/`type=CUSTOM_TAG`，`GET /sc/v1/sellers/{sellerId}/tags`；点行 → `tag-detail?id`。

**状态**：`showLoading`；空 `Empty`；20 条分页。

**原生实现要点**：普通列表 + picker 筛选。本页在新版只从铺位"授权"卡进入，是否保留取决于"授权"产品口径（七·U5）。

### 2.21 网格详情 · `subpages/shop/tag-detail/index`

**入口/参数**：`?id&index`。InfoPage 两 Tab：门店网格 / 设置。

**线框**

```
[门店网格] 头卡=标签名；infoList：网格类型类型(catalogs[0].name|暂无网格类型)、网格状态(PUBLISHED→进行中)
           网格数据 ›：门店数(shops?wxTagIds 的 total) 员工数 好友数
           工具：查看网格门店 · 门店网格名称 · 设置门店网格负责人 · 自动创建门店对接群
[设置]     菜单（来自源码 menu，含二级菜单 secondMenu）
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 查看网格门店 | 无门店提示"该网格下未绑定任何门店"，否则打开抽屉列门店名 |
| 门店网格名称 | 弹窗"编辑网格名称"→ `PUT /bc/v1/tags/{id}`，"修改成功" |
| 设置门店网格负责人 | `defined-tag-list?pid&level=3&select=false&type` |
| 其他 | toast"建设中" |

**状态**：无 loading。

**原生实现要点 / 重构调整**：抽屉用自建侧滑层。原行为——"设置"Tab 菜单数组为空（唯一项已注释），员工数/好友数无数据，`getTagData` 把门店数组的 `.name` 赋给改名输入框 → 重构后——隐藏空的"设置"Tab；员工数/好友数原为占位，接口待定（七·U3）；改名输入框初值取标签名。

### 2.22 铺位首页 · `subpages/poi/index`

**入口/参数**：管理页「铺位」。自定义导航 #ff7007，标题"点位"。

**线框**

```
Tab[点位]  头卡"点位"+「创建一个点位」
  企业全部点位数 ›  N 个  本月新增点位 0 个(恒取 new 字段=0)
  点位数据：本月新增 │ 本年新增 │ 点位总数 + 日期[近7天][近30天][自定义] + 指标[新增点位][点位总数] + 折线
  点位类型：[主点位][DTC][O2O][电商] → 类型行(图标 名称 ›) 前 5 条 + 展开更多/收起
  点位基础：点位类型 · 点位分组 · 点位标签
  最新动态 查看全部 ›
Tab[商业体] 头卡「创建一个商业体」；企业全部商业体 ›；商业体数据(总数/…)+折线；商业体基础：类型 · 分组 · 标签；最新动态
Tab[授权]   头卡「创建一个授权」；企业全部授权数 ›(GROUP_TAG 数)；授权数据 + 折线；最新动态
Tab[管理]   点位类型管理 · 点位分组管理 · 点位标签管理 · 商业体类型管理 · 商业体分组管理 · 商业体标签管理
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 点位统计 | `pois(pageSize=1).total`；本月/本年 `createdTimeGte/Lte` 的 total | 卡片 |
| 点位折线 | 复用 `vinci_seller_shop_count_stat`（门店的数据） | 折线 |
| 点位类型 | 本地 `poiTypeList`：主点位{POI点位}、DTC{小程序/POS/电商}、O2O{美团外卖/小红书}、电商{京东/抖音/快手/淘宝} | AtTag + 列表 |
| 商业体统计 | `pobs` total；本月新增写死 0 | 卡片 |
| 授权统计 | `tags(GROUP_TAG)` total；"本月新增授权"显示点位总数 | 卡片 |
| 动态 | 三次 footprints（VINCI_SC_POI、sellerMember×2）后者覆盖前者 | Trends |

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个点位 | `setBackInfo('BasicTypeForm',{gotoUrl:'/subpages/poi/poi-edit/index?', POI_OPTIONS})` → `select-type-list?type=POI_TYPE_MANAGE` |
| 创建一个商业体 | 同上 `pob-from`，`POB_TYPE_MANAGE` |
| 创建一个授权 | `/pages/subpackage/template/template-list/index?type=CERT_TEMPLATE&title=创建授权&url=…cert-from` |
| 企业全部点位数 / 商业体 / 授权 › | `poi-list` / `pob-list` / `/subpages/shop/group-tag-list/index` |
| 类型行 | `poi-list?poiType=类型`，导航标题改类型名 |
| 点位类型 / 商业体类型（工具/管理） | `setBackInfo('OtherTypeList')` → `compon/list/template-list?type=POI_TYPE_MANAGE|POB_TYPE_MANAGE` |
| 点位分组 / 商业体分组 | `template-group-list?type=POI|POB` |
| 点位标签 / 商业体标签 | `tag-group-list?type=POI_TAG|POB_TAG`（工具里商业体标签 url 多了一个 `"` 字符） |
| 查看全部 | `trends-list?targetType=VINCI_SC_POI|VINCI_SC_POB|VINCI_SC_CERT` |

**状态**：同门店首页。

**原生实现要点**：同 2.1 的 info-page 组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| "本月新增点位"读不存在的 `new` 字段，恒 0 | 显示 `monthNew` |
| 点位折线复用门店统计 `vinci_seller_shop_count_stat` | 原为占位：接点位统计或按 `pois` 月度 total 计算（七·U3） |
| 商业体"本月新增"写死 0、"活跃"字段无来源；商业体/授权折线无数据 | 原为占位：本月新增按 `pobs(createdTimeGte)` 计算；其余待接口（七·U3） |
| 授权统计取 GROUP_TAG 网格数、"本月新增授权"显示点位总数 | 授权口径待业主定（七·U5），未定前隐藏数字 |
| 三次 footprints 请求后到者覆盖，三个 Tab 动态相同 | 各 Tab 按自身 targetType 各取一次 |
| "商业体标签"工具 url 末尾多一个 `"` | 去掉 |
| 日期切换不重请求 | 同 2.1 |

### 2.23 点位列表 · `subpages/poi/poi-list/index`

**入口/参数**：`?poiType`（类型行进入，过滤本地类型）、`noFilter`、`shopId`。

**线框**

```
┌──────────────────────────────┐
│ 筛选类型 [分组]                 │
│ ┌默认分组┬分组A┬分组B┐ 可多选    │ CustomGridChecked(catalog POI)
│ 🔍 名称  [全部类型 ▾] [不限标签 ▾]│
│ 现有点位 N 家                   │
│ [现场图] 点位名 [类型]           │
│  租金:  租期:  管理费:           │
│  堂食业绩预估:  外卖业绩预估:     │
│  2025-01-01 10:00  [标签]       │
│ [⊕ 新增点位]     [批量操作]      │
└──────────────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 分组宫格 | 选中值作 `catalogId` 过滤 |
| 类型 / 标签 / 搜索 | `type`（LET.POI_TYPE）/ `tagCode`（标签 code 逗号连接）/ `nameLike` |
| 卡片 | `poi-detail?id` |
| 新增点位 | 同首页创建 |
| 批量·编辑标签 | 以首项 POI_TAG 为初值打开 tag-select-list → 每项 `PUT {id, …原数据, tags: 新标签}`，"成功更新 N 个点位标签"/"部分或全部标签更新失败，请重试" |
| 批量·回收 | 确认 → `Promise.all DELETE`，"删除成功"/"删除失败，请重试" |

**状态**：`showLoading`；`Empty`；10 条分页、下拉刷新；城市/战区计数调用不存在的 `poi.shopsCount`（异常被吞，界面已注释）。

**原生实现要点 / 重构调整**：CustomGridChecked → 自建多选宫格；其余同 2.2。原行为——调用不存在的 `poi.shopsCount` 拉城市/战区计数（界面已注释）、`poiType` 参数只用于本地过滤类型下拉 → 重构后——删去计数调用；`poiType` 直接作为 `type` 查询条件并预选类型下拉。点位列表与商业体列表合并为一个页面 `kind=poi|pob`（第四节）。

### 2.24 点位详情 · `subpages/poi/poi-detail/index`

**入口/参数**：`?id`。InfoPage 三 Tab：点位 / 数据 / 设置；右上 … 有编辑、删除。

**线框**

```
[点位] 头卡=点位名；infoList：点位类型 · 管理架构 · 地区 · 点位地址 · 经度 · 纬度
       门店数据 ›(→ shop-info?id=点位id) 员工数 客户数 群人数
       点位标签 ›
       组织与协同：团队 员工 任务 计划 商品 设备 客户 内容 卡券 活动
       最新动态 查看全部 ›
[数据] 头部：联系电话 / 店铺地址；子 Tab（按 sellerInfo.type 过滤，sellerInfo 从未赋值 → 无页签）；
       指标：拉新总数 留存客户 昨日拉新 昨日流失 群数 群总人数 群昨日新增 群总流失 昨日好友入群数 昨日门店好友入群数
[设置] 成员头像(+/−) · 查看全部点位成员 › · 管理架构 · 全渠道点位绑定(→ shop-money-list 无参) · 一店一群(群聊) ·
       全渠道客服修改 · 点位分组(picker) · 点位标签 · [删除]
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 编辑 | `poi-edit?id` |
| 删除 | 确认"确认删除此点位吗？"→ `DELETE /pois/{id}` |
| 组织与协同九宫格 | 各模块 `?shopId=点位id`（员工用 `shopInfo.shopId`） |
| 点位标签 | tag-select-list → `PUT /pois/{id} {id,name,tags}` |
| 成员 +/− | `selectEnterpriseContact` → **`PUT /shops/{点位id}`**（写错对象） |
| 管理架构 | defined-tag-list 选择 → **`PUT /shops/{点位id}`** |
| 一店一群 | `groupchat-list?select=true&type=GROUP_CHAT_INNER` → `PUT wxGroupChats` |
| 全渠道客服修改 | 确认"确定要修改全渠道的客服吗?"→ `employee-list` 选人 → `POST /places/{id}/batch/update/contact`，"操作成功，请稍后刷新查看" |
| 点位分组 picker | `PUT /pois/{id} {…, catalogs:[{eid,name}]}`，"修改分组成功" |

**状态**：无 loading；空态"暂无标签"、`Empty`。

**原生实现要点**：同 2.3；点位与商业体详情合并为一个页面 `kind=poi|pob`（第四节）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 成员 +/− 与管理架构写到 `PUT /shops/{点位id}` | 管理架构写 `PUT /pois/{id}` 的 `tags`；成员概念归关联门店——"成员"行改为跳关联门店成员页 `shop-staff-list?shopId=poi.shopId`（无关联门店时隐藏） |
| "门店数据 ›" 跳 `shop-info?id=点位id`（拿点位 id 当门店 id） | 跳关联门店 `shop-detail?id=poi.shopId&tab=data`，无关联门店时隐藏 |
| "数据"Tab 的子页签依赖从未赋值的 `sellerInfo`，页签条为空 | 去掉企业数据子页签，只保留指标卡 |
| "全渠道点位绑定"跳 `shop-money-list` 不带参数（无法保存） | 跳关联门店的三方平台绑定 `shop-money-list?id=poi.shopId` |
| 九宫格"员工"用 `shopInfo.shopId`，其余用点位 id 当 `shopId` | 统一用关联门店 `poi.shopId` |
| 设置里多处 `onClick={() => {}}` 空行（权限、城市架构、点位号样式、管理日志等，部分已注释） | 不实现空行 |

### 2.25 新增点位 · `subpages/poi/poi-edit/index`

**入口/参数**：新建 `?type`（经 select-type-list，**只有 `MAIN_POI` 等分组项的子类型**）；编辑 `?id`；`templateId`、`title`。

**线框**

```
┌──────────────────────────────┐
│ ‹   创建点位                   │
│ [ 点位 ] [ 设置 ]               │
│ 点位基本信息：点位名称 · 地理位置[🗺] · (经纬度自动生成) · 经度 · 纬度 · 楼层 · 使用面积（m²）│
│ 租赁信息：租金 · 租期 · 扣点 · 管理费 · 递增 · 堂食业绩预估 · 外卖业绩预估 · 是否建议直营(是/否) · 现场图片(1) · 评估报告 │
│ 点位属性：点位类型 ▾ · 点位分组 ▾ · 点位渠道 ▾ · 点位阶段 ▾ │
├─[设置]────────────────────────┤
│ 点位标签             未设置 ›   │
│ 关联门店             门店名 ›   │ → radio-list?type=shop
│        [ 发布 ]                 │
└──────────────────────────────┘
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 地图 | 同 shop-edit，地址取 `result.address` |
| 点位类型 / 分组 / 渠道 / 阶段 | picker：`LET.POI_TYPE` / `catalogs(type=POI)`+默认分组 / `LET.POI_CHANNEL` / `LET.POI_STAGE` |
| 点位标签 | tag-select-list `POI_TAG` |
| 关联门店 | `radio-list?type=shop&id` → `radioInfo` → `shop = JSON.stringify(门店)` |
| 发布 | 校验"请输入点位名称""请查询地址信息""请输入经度""请输入纬度""请上传现场图片""请选择关联门店"→ `shopId=JSON.parse(shop).id`、`tags=POI_TAG+架构` → POST/PUT `/pois` →"操作成功"→ `navigateBack(2)` |

**状态**：无 loading。

**原生实现要点**：字段多，用配置数组驱动渲染（点位、商业体共用一个表单组件 `kind=poi|pob`）。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 提交后一律 `navigateBack({delta:2})`，从详情编辑会多退一层 | 新建：`redirectTo` 点位详情；编辑：返回 1 层并通知详情刷新 |
| 手输"地理位置"写进 `name` | 写 `location.address` |
| 关联门店存 `shop`（整门店 JSON 字符串）再解析出 `shopId` | 只存 `shopId`（显示名按 id 查） |
| 开发负责人用 `selectEnterpriseContact('single', [name])`，把 name 同时写进 `developer.id` | 入口已注释；如恢复，`developer.id` 写 userId |

### 2.26 单选列表 · `subpages/poi/radio-list/index`

**入口/参数**：`?type=shop&id=当前门店(JSON 字符串)`。

**线框**：门店名单选列表 + 底部「选择」按钮。

**交互**：分页 20 条（`shops`）；点项选中；选择 → `emit radioInfo(选中对象)` 返回。`type` 还支持 seller/opportunity/member，本模块只用 shop。

**状态**：`showLoading`；`Empty`；下拉刷新、触底。

**原生实现要点 / 重构调整**：原行为——`id` 参数传入整门店 JSON 字符串，初选比对永远失败；`member` 分支缺 `break` → 重构后——并入统一门店选择页 `picker?kind=shop&mode=single&selected=shopId`。

### 2.27 商业体列表 · `subpages/poi/pob-list/index`

**入口/参数**：铺位首页「企业全部商业体」。

**线框/交互**：同 2.23；卡片：`metadata.siteImg`、名称、`LET.POB_TYPE` 类型名、"分组: catalogs[0].name|未分组"、"创建人: metadata.owner.name"、`metadata.createdTime`、标签；列表返回后前端解析 `metadata.owner`、`metadata.siteImg` 两个 JSON 字段；"新增商业体"走 `POB_TYPE_MANAGE`。

**状态**：同 2.23。

**原生实现要点 / 重构调整**：原行为——前端对 `metadata.owner`、`metadata.siteImg` 直接 `JSON.parse`，任一条脏数据整页报错 → 重构后——安全解析，失败按空处理；与点位列表合并为一页 `kind=pob`。

### 2.28 商业体详情 · `subpages/poi/pob-detail/index`

**入口/参数**：`?id`。InfoPage 两 Tab：商业体 / 设置（无"数据"Tab）。

**线框/交互**：与 2.24 相同的结构与行为，对象换为 `pob`，分组 picker 用 `catalogs(type=POB)`，删除调 `pob.delete`；"门店数据"同样跳 `shop-info?id=商业体id`。

**状态**：同 2.24。

**原生实现要点 / 重构调整**：与点位详情合并为一页 `kind=pob`，2.24 的修正同样适用。

### 2.29 新增商业体 · `subpages/poi/pob-from/index`

**入口/参数**：`?type`（经 select-type-list）、`id`、`templateId`、`title`。

**线框**

```
[商业体] 商业体基本信息：商业体名称 · 商业体激活码 · 地理位置[🗺] · 经度 · 纬度 · 商业体图片
         商业体属性：商业体类型 ▾(POB_MAIN) · 商业体分组 ▾
[设置]   商业体标签 ›
         [ 发布 ]
```

**交互**：校验"请输入商业体名称""请查询地址信息""请输入经度""请输入纬度""请上传商业体图片"；`metadata.siteImg = JSON.stringify(图片)`、`metadata.owner = JSON.stringify(当前员工档案)`、`metadata.createdTime = now`、`customTags=[]`；POST/PUT `/pobs` → `navigateBack(2)`。激活码只存字段不核销。

**状态**：无 loading。

**原生实现要点 / 重构调整**：与 2.25 共用表单组件 `kind=pob`；提交后跳转同 2.25 修正；`metadata.siteImg/owner` 以 JSON 字符串存储的格式按后端现状保留。

### 2.30 新增授权 · `subpages/poi/cert-from/index`

**入口/参数**：`template-list?type=CERT_TEMPLATE` 选模板后 `?templateId&type`。

**线框/交互**：与 2.29 **逐行相同**（仅标题"新增授权"/默认头"编辑商业体"、不写 `metadata.createdTime`、标签行图标不同）；提交写 `/pobs`。

**状态**：同 2.29。

**原生实现要点 / 重构调整**：原行为——`pob-from` 的逐行副本，提交写 `/pobs`，创建"授权"实际产生一条商业体 → 重构后——不再单独实现副本；"授权"做成什么由业主定（七·U5）：若接 `/sc/v1/sellers/{sellerId}/certs` 则另设授权表单，否则隐藏"授权"Tab。

### 2.31 点位分组 / 商业体分组 · `subpages/poi/template-group-list/index`

**入口/参数**：`?type=POI|POB`；分组内 `pid&level=2&type`。

**线框**

```
level=1：[图] 分组名 ›  …         [添加分组]
level=2：关联点位/关联商业体 列表   [添加点位/添加商业体] [更多管理]
```

**交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 添加分组 | "请输入分组名称"→ `POST /catalogs {type:POI|POB}` |
| 添加点位 | `template-select-list?mode=multi&type=POI|POB`（`openShopSelectList{catalog}`）→ 逐个 `PUT {…, catalogs:[{…catalog, eid:catalog.id}]}`（商业体另带 `city/province`） |
| 移除 | `PUT catalogs:[{id:'default',name:'默认分组'}]` |
| 编辑分组 | `PUT /catalogs/{id}` |
| 删除分组 | **调用 `DELETE /bc/v1/tags/{pid}`**（删错资源） |
| 编辑成员 | `selectEnterpriseContact` → `PUT /bc/v1/tags`（同样错资源） |

**状态**：`showLoading`；`Empty`；分组内对象按 `catalogId=pid` 查询（无分页参数）。

**原生实现要点**：与 2.12 共用"节点 + 关联对象"组件。

**重构调整**

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 删除分组调用 `DELETE /bc/v1/tags/{pid}`（删错资源） | `DELETE /sc/v1/sellers/{sellerId}/catalogs/{pid}`，删除前把组内对象改回默认分组或由后端处理 |
| "编辑成员"写到 `/bc/v1/tags`（分组是 catalog，无成员） | 去掉"编辑成员"与"绑定成员"区 |
| 组内对象查询无分页参数 | 正常分页 |
| 新建分组 `params.metadata` 未初始化（level≠1 时报错） | 分组只有一级，不出现子分组入口 |

### 2.32 选择点位 / 选择商业体 · `subpages/poi/template-select-list/index`

**入口/参数**：`?type=POI|POB&mode=multi|single`；`openShopSelectList{selectedIds}`。自定义导航。

**线框**

```
┌──────────────────────────────┐
│ ‹       选择点位               │
│ 🔍 搜索                         │
│ ☐ 点位A   ☐ 点位B …            │ multi=AtCheckbox / single=AtRadio
│ [ 确认 ]                        │
└──────────────────────────────┘
```

**交互**：确认 → `emit finishShopSelectList{selectedIdList, selectedShopList}` → 返回；20 条分页、`nameLike` 搜索。

**状态**：`showLoading`；无空态。

**原生实现要点 / 重构调整**：并入统一选择页 `picker?kind=poi|pob&mode=multi|single`（第四节）；补空态。

## 三 · 关键状态与流程

{cols: 22% auto}

| 流程 | 状态迁移 |
|---|---|
| **门店上下架** | PUBLISHED（已上架/正常）⇄ TRASHED（下架）；列表"未上架"指非 PUBLISHED 的全部状态；删除走 `DELETE`（列表"回收"也是 `DELETE`） |
| **建店** | 选类型 → 表单 → 核销激活码（失败则中断）→ POST → `from=index` 时 `redirectTo` 列表（列表页的自定义返回已注释，系统返回回到首页的上一层） |
| **架构下钻** | level 1 →（点节点）2 → 3；第 3 级只能挂门店不能再加子级；选择模式确认后 `navigateBack(level)` 一次退回发起页 |
| **门店列表下钻** | level 1 宫格 → level 2 → level 3（第 3 级在本页点选高亮作为末级过滤，不再跳页） |
| **成员** | 成员集合变更 ⇒ 管理员清空（详情与成员页"新增成员"都写 `wxStaffs: []`）；管理员只能在成员页开关设置 |
| **裂变群** | 新建 → 后端生成 `metadata.qrCode`；`errCode` 出现即显示"关闭" |
| **网格归属** | 门店 `metadata.shopGridId` = 某网格 ⇄ ''；加入新网格即覆盖旧归属 |

## 四 · 公共与领域

{cols: 26% auto}

| 归属 | 内容 |
|---|---|
| **公共（01）** | info-page（自定义导航+头卡+底部图片 Tab+小程序码浮层）、列表卡+批量栏（Table）、搜索排序（Filter）、宫格（CustomGrid/Checked）、折线（ec-canvas）、动态（Trends）、图片上传、企微姓名（contactPlugin）、选类型页、选标签页、类型管理页、动态全部页 |
| **公共工具** | 地图选点 + 腾讯逆地址解析、企微选人、eventChannel 回传、`setBackInfo` 内存传参、`getMediaDataFormatByLayout` |
| **领域（本模块）** | 门店对象读写与"五套归类"合并规则；架构树（grade/parentId）；网格 catalog 与 `shopGridId`；裂变群配置；三方平台绑定；点位租赁字段；激活码核销建店 |

**重构合并方案（32 → 18 个原生页）**

{cols: 30% 34% auto}

| 原页面 | 重构后 | 参数区分 |
|---|---|---|
| shop-select-list · shop-grid-select-list · shop-checked · poi/radio-list(type=shop) · poi/template-select-list · group-select-list · shop-select-configuration | `subpages/shop/picker` 统一选择页 | `kind=shop|poi|pob|shopGroup|joinWay` · `mode=single|multi` · `selected=ids`；回传事件统一 `picked{added,removed,items}` |
| defined-tag-list · defined-shopTag-list | `subpages/shop/classify` | `kind=org(管理架构)|group(分组)` · `mode=manage|select` |
| shop-grid-list | 复用 `classify` 的"节点 + 关联门店"组件 | `kind=grid`（数据源 catalog SHOPGRID） |
| poi/template-group-list | 复用同一组件 | `kind=poiGroup|pobGroup` |
| shop-detail · shop-info | `shop-detail` | `tab=shop|biz|data|setting` |
| poi-list · pob-list | `subpages/poi/list` | `kind=poi|pob` |
| poi-detail · pob-detail | `subpages/poi/detail` | `kind=poi|pob` |
| poi-edit · pob-from · cert-from | `subpages/poi/form` | `kind=poi|pob`（授权待定） |
| shop/index · poi/index | 各自保留，共用 `info-page` 组件 | — |

重构后保留的独立页：shop/index、shop-list、shop-detail、shop-edit、shop-staff-list、shop-money-list、classify、picker、shop-city-list、shop-group-configuration、shop-group-setup、shop-tag-info、group-tag-list、tag-detail、poi/index、poi/list、poi/detail、poi/form，共 18 个页面；网格、点位分组、商业体分组作为 `classify` 的 `kind` 入口。

**统一做法**：页面回传一律 `wx.navigateTo({events})` + `getOpenerEventChannel()`，不用 `setBackInfo` 内存对象；所有门店 PUT 走 `shopClassify.merge(原门店, 变更)`，保证改一类归类不丢其他几类；跨模块调用方（70 `ip-all-list`、30 `groupchat-list`）改调 `picker`。

## 五 · 原型与代码的对应

{cols: 30% 40% auto}

| 原型元素 | 源文件 | 现状（缺陷均在对应小节"重构调整"中修正） |
|---|---|---|
| 门店/网格首页 | `subpages/shop/index.tsx` | 可用；"活跃门店数"显示员工数、网格"本月新增"写死 0 |
| 门店列表 + 下钻 | `subpages/shop/shop-list/index.tsx` | 可用；批量改标签会抹掉架构/网格标签 |
| 门店详情四 Tab | `subpages/shop/shop-detail/index.tsx` | 可用；群数据点击跳转失败、任务页签用写死数据 |
| 门店表单 | `subpages/shop/shop-edit/index.tsx` | 新建可用；编辑依赖不存在的 `getWithSellerId`；手输地址写进店名；"门店分组管理"不生效 |
| 成员 | `subpages/shop/shop-staff-list/index.tsx` | 本地模式可用；服务端模式依赖 `getWithSellerId` |
| 三方平台 | `subpages/shop/shop-money-list/index.tsx` | 可用 |
| 架构/分组树 | `subpages/shop/defined-tag-list/index.tsx` | 可用；挂门店会替换门店原有架构节点 |
| 编辑页分组选择 | `subpages/shop/defined-shopTag-list/index.tsx` | 选择结果被提交覆盖 |
| 网格 | `subpages/shop/shop-grid-list/index.tsx`、`shop-grid-select-list` | 可用；网格内门店不分页 |
| 裂变群三页 | `shop-group-configuration`、`shop-group-setup`、`shop-select-configuration` | 可用 |
| 标签详情 | `subpages/shop/shop-tag-Info/index.tsx` | 路由与目录大小写不一致 → 重构统一小写 |
| 数据版详情 | `subpages/shop/shop-info/index.tsx` | 只读；设置项无动作 |
| 铺位首页 | `subpages/poi/index.tsx` | 可用；点位折线复用门店数据、授权为壳 |
| 点位列表/详情/表单 | `subpages/poi/poi-list|poi-detail|poi-edit` | 可用；详情部分写到 shops 接口 |
| 商业体/授权 | `subpages/poi/pob-*`、`cert-from` | 可用；授权=商业体副本 |
| 分组 | `subpages/poi/template-group-list`、`template-select-list` | 删除/编辑成员调错接口 |

## 六 · 与实际运行的差距

{cols: 26% auto}

| 项 | 说明 |
|---|---|
| 运行截图 | 本轮未取得企业微信/开发者工具截图，以下为源码层面可预见的运行差异，需真机核对；这些差异在重构中按各节"重构调整"直接修正 |
| 编辑门店 | `shop.getWithSellerId is not a function`，编辑页与"门店成员"服务端模式预计白屏或无数据 |
| 门店标签详情 | 若线上大小写敏感，`/subpages/shop/shop-tag-info/index` 可能找不到页面 |
| 首页动态 | 两次 footprints 请求后到者覆盖，"最新动态创建"与网格 Tab 动态显示同一份数据 |
| 详情任务页签 | 恒显示测试企业的固定门店统计 |
| 点位详情"数据" | 页签条为空，指标全 0 |

## 七 · 待确认与规划

{cols: 8% auto}

| # | 内容 |
|---|---|
| U1 | [[待确认: 真机运行截图：门店首页、门店详情四 Tab、建店表单、铺位首页，用于核对第六节]] |
| U2 | [[待确认: 门店列表"一店一群"拿 `metadata.custom.eid` 当电话号码拨打——这一项要做成什么（拨店长电话 / 进门店群 / 去掉）]] |
| U3 | [[待确认: 占位指标接哪个统计：门店首页"活跃门店数"、网格"员工数/好友数"、点位折线、商业体"活跃/折线"、详情"任务"页签的入参]] |
| U4 | [[待确认: 门店类型模板的自定义字段（`control_list`）是否要在建店表单里渲染并保存]] |
| U5 | [[待确认: "授权"的产品口径——接 `/certs` 独立对象，还是隐藏授权 Tab（连带 group-tag-list / tag-detail 是否保留）]] |
