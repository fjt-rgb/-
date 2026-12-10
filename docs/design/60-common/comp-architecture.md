---
title: 公共选择页与组件 架构
subtitle: 原生路由与合并关系 · 回传约定 · 接口 · 数据对象与枚举 · 设计令牌 · 组件 → 原生组件台账与优先级 · taro-ui 替代 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/compon/**, src/components/**, taro-base/compon/**, taro-base/components/**, taro-base/nativeComponents/**, src/native/component/**, taro-base/config/methods.ts, taro-base/utils/*.ts, taro-base/services/request-base.ts, src/constants/typeList.ts, src/constants/icons.ts, src/app.scss, src/styles/mixins.scss, src/styles/variables.scss, taro-base/style/form.scss, src/components/BottomBtnGroup/index.module.scss, package.json, docs/design/_legacy/01-components/comp-architecture.md, docs/design/_legacy/01-components/comp-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— `compon` 分包 6 个原生页 + `components/` 下约 30 个自研组件 + 5 个 Vant Weapp 按需组件 + 复用的原生组件（`ec-canvas`、`contactPlugin`、`describe`）。
> **② 合同** —— 打开方 `openPicker(url, init)`；本页 `init` 入、`picked` / `saved` 出、单级返回；全局 `main_form` 不迁移。
> **③ 令牌** —— 主色 `#13c2c2`，浅 `#4ed1d1`，深 `#0f9b9b`，辅橙 `#ff7007`；页面底 `#f5f6f7`；正文 28rpx、卡片圆角 12rpx（见第五节）。
> **④ 先做什么** —— P0：iconfont + 令牌、empty、search-filter、bottom-btn-group、fb-card、doc-header、contactPlugin、ec-chart + chart-options、image-upload、info-page、action-sheet / bottom-popup、`utils/nav.js`；P1：card-table 与 6 个选择页；P2：低频组件。

## 一 · 原生路由与组件

{cols: 34% 12% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `compon/staff-picker/index` | `pkg-comp` | `compon/staff-select`、`compon/staff-selectTwo`（`src/compon/staff-select-list`）；浮层 `StaffSelector` |
| `compon/tag-picker/index` | `pkg-comp` | `compon/tag-select`（树形递归）、`compon/tag/tag-select-list`（平铺）、标签中心 `pages/subpackage/tag/tag-select-list` |
| `compon/type-list/index` | `pkg-comp` | `compon/list/template-list`、`compon/list/select-type-list`；`type-base-list` 能力并入 |
| `compon/type-form/index` | `pkg-comp` | `compon/add/template-preview`、`compon/add/template-tool` |
| `compon/catalog-list/index` | `pkg-comp` | `compon/list/catalog-list` |
| `compon/trends-list/index` | `pkg-comp` | `compon/list/trends-list` |

{cols: 26% 30% auto}

| 原生页 | 参数 | 事件 |
|---|---|---|
| staff-picker | `variant=exec｜dispatch` | `init{value, range?}` → `picked(formData)` |
| tag-picker | `mode=tree｜flat` · `categoryCode` · `title` | `init{selected, searchParams}` → `picked{list, kind}` |
| type-list | `mode=manage｜pick` · `type` · `headTitle` | `init{extraGroups, gotoUrl}`；pick 跳创建页时 emit 类型详情；子页 `saved` 刷新 |
| type-form | `mode=view｜edit` · `id` · `type` | `saved` |
| catalog-list | `type` | `init{readonly}` |
| trends-list | `targetType` · `id` | — |

**回传约定**：打开方 `wx.navigateTo({url, events:{picked, saved}, success(r){ r.eventChannel.emit('init', 初值) }})`（封装为 `utils/nav.js` 的 `await openPicker(url, init)`）；被打开页 `onLoad` 里 `getOpenerEventChannel().on('init')` 注册一次；确定时 emit 后 `navigateBack()`。eventChannel 只对 `navigateTo` 打开的页有效，选择页一律 `navigateTo`。

## 二 · 接口

{cols: 12% 42% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/staffs?wxUserids=&departmentWxId=&status=ON&wxCpStatus=1&pageSize=500` | 通讯录选中人员 / 部门 → 员工；全部人员 |
| POST | `/mc/v2/tasks_user_stat` | 执行人数统计（body 带 `metadata.shopQo{ids, wxTagIds, execStaffs, execQuery}`） |
| GET | `/sc/v1/sellers/{sellerId}/tags?categoryCode=&onlyTop=&parentId=&nameLike=` | 标签（树形 / 平铺） |
| GET | `/sc/v1/sellers/{sellerId}/catalogs?type=&pageNum&pageSize` | 分类 |
| POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | 分类增改删 |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=&catalogId=&status=PUBLISHED` | 类型列表 |
| GET / POST / PUT | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | 类型详情 / 新增 / 编辑 / 删除（`status:TRASHED`） |
| GET | `/sc/v1/sellers/{sellerId}/footprints?type=LOG&targetType=&targetId=` | 动态 |
| UPLOAD | `/sc/v1/sellers/{sellerId}/files` | `image-upload` |
| GET | `/pc/v1/categories/regions?scope=PROVINCE_CITY_AREA` | 省市区（`region-popup`） |
| POST | xc `miniapps.qrCodesUnlimit` | `info-page` 小程序码 |

## 三 · 数据对象与枚举

{cols: 18% 46% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| StaffPickForm | `staffList` `execStaffs` `departments` `sellerDefinedTagList` `groupTagList` `shops` `targetType`；dispatch 另有 `task_mode` `storeSize` `pricingType` `priceSd` `metadata.shopListItem` | `targetType` STAFF / SHOP；`task_mode` DISTRIBUTE 是 / APPLICATION 否；`pricingType` EXPERIENCE 体验价 / DISCOUNTED 优惠价 / GROUPPURCHASE 团购价 / REGULAR 常规价 |
| 类型 Content | `type` `title`(≤6) `catalogs` `bodyFormat:TEXT` `status` `body{logo, control_list[{type,name,icon,placeholder,required}]}` `metadata.inspectionTemplate` | `status` PUBLISHED / TRASHED；控件可用 text、image，其余 16 种待开放 |
| 类型 `type` | — | IP / SHOP / CUSTOMET_TYPE_PATTERN / EQUIPMENT_TEMPLATE_TYPE（需巡检模板）/ GOODS / CONTENT / STREAM / STREAM_SELLER / TASK / PLAN / FILE / FILE_TYPETWO / POI / POB / COUPONS / ACTIVITYS（多为 `*_TYPE_MANAGE`） |
| 标签 `categoryCode` | — | SELLER_DEFINED 战区 · GROUP_TAG 分组 · SHOP_TAG · TASK_TAG · CUSTOMER_TAG · PRODUCT_TAG · CONTENT_TAG · ACTIVITY_TAG · STREAM_TAG · POI_TAG · IP_TAG · EQUIPMENT_TAG · GROUPCHAT_TAG · TRANSACTION_TAG 等 20 种 |
| 动态 `targetType` | — | task_v2 · plan（可点）· VINCI_SC_SHOP · VINCI_SC_PRODUCT · VINCI_SC_POI · VINCI_TC_ORDER · VINCI_CC_DEVICE · sellerShop · INSPECTION 等 |

原 `main_form` 键的去向：`TagSelectList` → tag-picker `init.selected`；`sellerDefinedTagList` / `groupTagList` → tag-picker `picked`；`CopySelectShopList` / `selectShopList` / `shop_info2` → 门店 picker `init` / `picked`；`BasicTypeForm` / `OtherTypeList` → type-list `init`；`typeDetail` → 交给创建页的事件；`reload` → `saved`。本节点不新增本地存储。

## 四 · 硬约束

{cols: 22% auto}

| 约束 | 内容 |
|---|---|
| 企业微信 | `selectEnterpriseContact` 前需 `checkSession`；通讯录与 `ww-open-data` 只在企业微信内 |
| 页面栈 | 下钻在页内完成，选择页只占一层 |
| 包体 | echarts 裁剪定制版（原 590KB）放图表分包异步化 |
| 命名 | 原生组件统一小写 kebab-case（原 `empty/Empty`、`Card/card` 大小写混用只在 macOS 能编译） |
| 安全 | 前端不放密钥 / 令牌；原 AI 配置里的硬编码 token 不进前端，改后端代理 |

## 五 · 设计令牌

px 在 Taro（designWidth 750）中按 1px→1rpx 编译，下表以 rpx 计（原型套件 1 CSS px = 2rpx）。写入 `app.wxss` 的 `page{}` 变量。

{cols: 22% 30% auto}

| 令牌 | 值 | 来源 / 用途 |
|---|---|---|
| `--color-primary` | `#13c2c2` | 主色；选中、主按钮、导航栏 |
| `--color-primary-light` | `#4ed1d1` | 底部按钮栏主按钮、取消字色 |
| `--color-primary-dark` | `#0f9b9b` | 浅底上的主色文字 |
| `--color-primary-bg` | `#e7f9f9` | 选中胶囊、图标底（重构新增） |
| `--color-sub` | `#ff7007` | 辅色；info-page 默认头部 |
| `--color-danger` | `#ff4d4f` | 删除、必填星（统一原 `#f00` `#ff4949` `#e94040`） |
| `--color-warn` | `#eda150` | 警示 |
| `--color-ok` | `#52c41a` | 成功、下降指标 |
| `--color-bg-page` | `#f5f6f7` | 页面底 |
| `--color-bg-block` | `#f2f2f2` | 灰块（统一原 `#f0f0f0` `#f7f7f7`） |
| `--color-border` | `#e3e3e3` / `#ededed` | 分割线 / 卡片描边 |
| `--color-text` | `#333` 主 · `#666` 次 · `#999` 辅 · `#acacac` 图标与底栏未选 | — |
| 字号 | 24 辅助 · 26 · 28 正文 · 30 · 32 标题 · 20 / 22 角标 · 34–54 大数字 | — |
| 圆角 | 12 卡片 / 按钮 · 8 表单 · 24 · 50% 头像与勾选圈 · 42 胶囊按钮 | — |
| 间距 | 24 页边距 / 卡片内边距 · 12 · 20 · 32 | — |
| 行高 | 列表行 100 · 底部按钮 84 | — |
| 阴影 | 卡片 `0 0 1px 1px #ededed`；底栏 `0 -1px 10px rgba(0,0,0,.1)` | — |
| 底部按钮 | 宽 200、圆角 12、主按钮 `#4ed1d1` 白字、取消 `#fafafa` 底 `#4ed1d1` 字 | bottom-btn-group |
| 图表色 | `rgb(121,176,144)` · `rgb(106,188,246)` · `rgb(243,158,77)` · `rgb(130,134,233)` · `rgb(206,79,72)` | ec-chart lineStyle |
| 混入 | `ellipsis`、`ellipsis-2`、`border-bottom`、`flex` 系列 | 写成全局类 |

## 六 · 组件 → 原生组件台账

引用数为 src + taro-base 未注释 `import` 合计；复杂度 S / M / L。

{cols: 18% 20% 8% 8% 8% auto}

| 源组件 | 原生组件 | 复杂度 | 引用 | 优先级 | 实现要点 |
|---|---|---|---|---|---|
| Empty（+ widget/Nodata） | `empty` | S | 277 | P0 | 插画 + 文案 |
| ContactPlugin | 复用 `contactPlugin` | S | 133 | P0 | 声明插件，搬原生代码 |
| EchartsOptions | `chart-options` | S | 114 | P0 | 胶囊 / picker 两态 |
| Filter（+ AtSearchBar） | `search-filter` | S | 98 | P0 | `confirm-type=search` + 排序 ActionSheet |
| Card | `fb-card` | S | 82 | P0 | slot + extra slot |
| CustomEcharts | `ec-chart`（包 `ec-canvas`） | M | 78 | P0 | onInit / setOption；色板常量 |
| InfoPage | `info-page` | L | 67 | P0 | 自绘导航 + 头部 + 自建分栏 + 小程序码浮层；分栏内容 `wx:if` 切换 |
| ImageUpload（+ Upload、原生 uploader） | `image-upload` | M | 78 | P0 | `type=list｜cover｜grid`；上传封装 |
| BottomBtnGroup（+ SubmitButton） | `bottom-btn-group` | S | 95 | P0 | 防重 loading、预览 / 副按钮；`variant=legacy` 默认文案「创建」 |
| DocHeader | `doc-header` | S | 49 | P0 | — |
| DrawSelect / AtActionSheet | `action-sheet` | S | 139 | P0 | 选中 ✓；可降级 `wx.showActionSheet` |
| AtFloatLayout / AtDrawer | `bottom-popup`（Vant `van-popup`） | S | 161 | P0 | 底部 / 右侧两种 |
| `main_form` 回传 | `utils/nav.js` `openPicker` | S | 100+ | P0 | 调用方随各节点改 |
| Table | `card-table` | L | 33 | P1 | 勾选模式切换底栏、tools |
| Trends | `trends` | M | 32 | P1 | 年月日分组、标题解析纯函数 |
| CustomGrid / CustomGridChecked | `grid` / `grid-checked` | S | 45 | P1 | 单选可取消 |
| lookBtn | `look-btn` | S | 16 | P1 | — |
| CheckBox / AtRadio / AtCheckbox | `check-list` | S | 55 | P1 | — |
| IconSelector | `icon-selector-popup` | S | 10 | P1 | 图标源 `constants/icons` |
| @/components/card | `title-card` | S | 10 | P1 | 右上角跳转图标 |
| List（+ widget） | `paged-list` / behavior `paging` | M | 9 | P1 | scroll-view refresher；三态 |
| TagSelector / TagList | `tag-selector-popup` | M | 9 | P1 | 无分类归「未分组」 |
| AtTab / AtTabs | `tag-tabs` / `tabs` | S | 125 | P1 | 不要滑动动画 |
| AtListItem | `list-item` | S | 181 | P0 | title / note / extra / arrow / thumb / switch |
| AtTag | `tag` | S | 154 | P0 | primary / circle / active |
| AtIcon / `at-icon-*` | `iconfont` 子集（约 30 个） | S | 1291 | P0 | 必须先做 |
| AtSwipeAction | Vant `van-swipe-cell` | — | 22 | P1 | 分类列表左滑删除 |
| AtCalendar / AtDate | Vant `van-calendar` / `date-range` | M | 26 | P2 | — |
| AtIndexes | Vant `van-index-bar` | — | ≤12 | P2 | — |
| StaffSelector（浮层） | 不做，改开 staff-picker | — | 13 | P1 | 原结果从不回传 |
| RuleLayout | `rule-popup` | S | 8 | P2 | — |
| CatalogFormList | `catalog-form-list` | M | 6 | P2 | 左分类右列表 |
| Describe / attachment | 复用原生 `describe`、自建 `attachment` | M | 13 | P2 | — |
| CitySelector / RegionsPicker | `region-popup` / `picker mode=multiSelector` | M | 9 | P2 | 三栏逐级 |
| AtCardX · Stage · SideBar · TypeList · GardTypeList · tagTreeP · TagTree · TaskTagSelector · Access · FormList · FormItem · CustomFormList · TipsDraw | 同名 kebab-case | S–M | ≤6 | P2 | — |
| Poster | `poster-movable` | L | 4 | P2 | `movable-view`（门店号节点主用） |
| DataRanking · ConnectStatis · WriteoffStatis · PosterCatalog | 归各业务节点 | L | ≤2 | 随业务 | 整块业务组件 |

**组件库选型**：自研为主（约 30 个，视觉按令牌统一），只在 Popup、SwipeCell、Calendar、Uploader、IndexBar 五类按需引 Vant Weapp；不全量引 Vant（尺寸与主题需逐个覆盖，成本不低于自研）；taro-ui 依赖 React 运行时，无法保留。原生替代的其它对应：AtButton → `button` + 全局类；AtInput → `input` + `form-row` 类；AtTextarea → `textarea` + 计数；AtSwitch → `switch color=#13c2c2`；AtModal → `wx.showModal`（含 `editable`）或自建 `modal`；AtAvatar → `image` 圆角类；taro3-table → 自建 `simple-table`（交易节点）。

## 七 · 原页面去向

{cols: 36% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `compon/staff-select`、`compon/staff-selectTwo` | 合并 | `compon/staff-picker` |
| `compon/tag-select`、`compon/tag/tag-select-list` | 合并 | `compon/tag-picker` |
| `compon/list/template-list`、`compon/list/select-type-list` | 合并 | `compon/type-list` |
| `compon/add/template-preview`、`compon/add/template-tool` | 合并 | `compon/type-form` |
| `compon/list/catalog-list` | 重构 | `compon/catalog-list` |
| `compon/list/trends-list` | 重构 | `compon/trends-list` |
| `compon/shop-select` | 移交 | 管理 › 门店 `subpages/shop/picker?kind=shop&mode=multi` |
| `compon/list/type-base-list` | 不重构 | 入口全在注释里；筛选 / 搜索并入 type-list，批量删除不做 |
| `compon/shop-new-select` | 不重构 | 唯一入口新版不可达 |
| `compon/tag/tag-group-list` 等未注册文件、`taro-base/compon/list/radio-list` `look-list` | 不重构 | 不是页面 |
| shop-select 批量工具模式（`shop-batch/*`） | 不重构 | 目标页已全部注释 |
| `src/components` 中 taro-base 同名旧副本、`src/native/component` 中 25 个旧组件 | 不重构 | 并入对应新组件或只服务不可达旧页 |
