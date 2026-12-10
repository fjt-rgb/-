---
title: 公共组件与基础库 · 实施台账
subtitle: 12 个选择页 → 重构后 6 个原生页 · 组件→原生组件映射与优先级 · taro-ui 替代方案 · 设计令牌 · 原行为 → 重构后处理 · 排除项
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/compon/**, src/components/**, taro-base/components/**, taro-base/compon/**, taro-base/nativeComponents/**, src/native/component/**, src/app.scss, src/styles/mixins.scss, src/styles/variables.scss, taro-base/style/form.scss, src/components/BottomBtnGroup/index.module.scss, package.json, config/index.js, docs/design/99-appendix/page-map-all.md, docs/design/99-appendix/page-lists/mod-01-components.txt]
---

> **一分钟读懂**
> **① 这页答什么** —— 要建哪些原生组件、按什么顺序、每个多难、被多少页用；12 个选择页合并为 6 个原生页（门店选择并入 60 picker）后的重构状态。
> **② 统计口径** —— 引用数 = src 与 taro-base 中未注释的 `import` 行数；taro-ui 频次 = `grep -rhoE "<At[A-Za-z]+" src taro-base | sort | uniq -c`。
> **③ 推荐路线** —— 自研轻量组件库为主（约 30 个组件），只在 Popup/SwipeCell/Calendar/Uploader 四类引入 Vant Weapp 按需组件。
> **④ 先做什么** —— P0：Empty、Filter、BottomBtnGroup、Card、DocHeader、ContactPlugin、ec-chart+EchartsOptions、ImageUpload、InfoPage、ActionSheet/Popup、`utils/nav.js`（`openPicker`，封装 eventChannel）；P1：Table、6 个选择页；P2：低频组件。
> **⑤ 最大风险** —— 回传从 `main_form` 改 eventChannel 后，88+38+19 处调用方都要随各模块改写；合并页的参数约定要与 40/50/60/70 对齐；ec-canvas 包体；企微专属 API 只能真机验证。

## 一 · 页面清单与状态

{cols: 28% 9% 9% 7% 10% auto}

| 路由（原） | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| `compon/staff-select/index` | 选择员工 | 是 | L | 未开始 | `compon/staff-picker?variant=exec` |
| `compon/staff-selectTwo/index` | 选择员工 | 是 | — | 不单独做 | `compon/staff-picker?variant=dispatch` |
| `compon/tag-select/index` | 选择标签 | 是 | M | 未开始 | `compon/tag-picker?mode=tree` |
| `compon/tag/tag-select-list/index` | 标签列表 | 是 | — | 不单独做 | `compon/tag-picker?mode=flat`（88 个入口；40 的同名页一并并入） |
| `compon/list/template-list/index` | 类型列表 | 是 | M | 未开始 | `compon/type-list?mode=manage` |
| `compon/list/select-type-list/index` | 选择类型 | 是 | — | 不单独做 | `compon/type-list?mode=pick`（23 个入口） |
| `compon/list/type-base-list/index` | 类型列表 | 否（仅注释入口） | — | 不重构 | 见四；筛选/搜索能力并入 type-list |
| `compon/add/template-preview/index` | 预览 | 是 | M | 未开始 | `compon/type-form?mode=view` |
| `compon/add/template-tool/index` | 添加类型 | 是 | — | 不单独做 | `compon/type-form?mode=edit` |
| `compon/list/catalog-list/index` | 分类列表 | 是 | M | 未开始 | 保留 `compon/catalog-list` |
| `compon/list/trends-list/index` | 所有动态 | 是 | M | 未开始 | 保留 `compon/trends-list`（30 个入口） |
| `compon/shop-select/index` | 选择门店 | 是 | — | 移交 60 | 60 `subpages/shop/picker?kind=shop&mode=multi` |
| `compon/shop-new-select/index` | 选择门店 | 否 | — | 不重构 | 见排除项 |

**重构后原生页（6）**：`compon/staff-picker/index`（L）· `compon/tag-picker/index`（M）· `compon/type-list/index`（M）· `compon/type-form/index`（L）· `compon/catalog-list/index`（M）· `compon/trends-list/index`（M）。参数与事件见 [架构 3.1 合并表](comp-architecture.md)。

**合并方案**

{cols: 32% 26% auto}

| 同一功能的多套实现 | 合并为 | 区分方式 |
|---|---|---|
| staff-select + staff-selectTwo；浮层 `StaffSelector`（结果从未回传） | `staff-picker` 页 | `variant=exec|dispatch`；浮层引用处改开本页 |
| tag-select（树形递归页）+ tag/tag-select-list（平铺）+ 40 `tag/tag-select-list`；浮层 `TagSelector`/`TagSelect`/`tagTreeP` 保留为组件 | `tag-picker` 页 | `mode=tree|flat` · `categoryCode` |
| template-list + select-type-list + type-base-list | `type-list` 页 | `mode=manage|pick` |
| template-preview + template-tool | `type-form` 页 | `mode=view|edit` |
| shop-select + 00 search-city + 原生 assistantShopList + 60 各选门店页 | 60 `subpages/shop/picker` | `kind=shop` · `mode=single|multi` |
| `@/components/Upload` + taro-base `ImageUpload` + 原生 `uploader` | `image-upload` 组件 | `type=list|cover|grid` |
| `SubmitButton` + `BottomBtnGroup` | `bottom-btn-group` 组件 | `variant=legacy` 仅保留文案差异 |
| src/components 与 taro-base 同名旧副本 | taro-base 版对应组件 | — |

## 二 · 组件依赖与原生替代

### 2.1 组件 → 原生组件台账

原生组件名统一 kebab-case，放 `components/` 下；引用数为 src+taro-base 合计。

{cols: 18% 18% 9% 8% 8% auto}

| 源组件 | 原生组件名 | 复杂度 | 引用数 | 优先级 | 实现要点 |
|---|---|---|---|---|---|
| Empty (+widget/Nodata) | `empty` | S | 277 | P0 | 插画 + 文案属性 |
| ContactPlugin | 复用 `taro-base/contactPlugin` | S | 133 | P0 | 声明插件；直接搬原生代码 |
| EchartsOptions | `chart-options` | S | 114 | P0 | tag/picker 两态 |
| Filter | `search-filter` | S | 98 | P0 | input confirm + 排序 ActionSheet |
| Card (taro-base) | `fb-card` | S | 82 | P0 | slot + extra slot |
| CustomEcharts | `ec-chart`（包 `ec-canvas`） | M | 78 | P0 | onInit/setOption；lineStyle 常量 |
| InfoPage | `info-page` | L | 67 | P0 | 自绘导航+头部+自建 Tab+小程序码浮层 |
| ImageUpload | `image-upload` | M | 65 | P0 | 三种 type；上传封装 |
| BottomBtnGroup | `bottom-btn-group` | S | 49 | P0 | 防重 loading、预览/副按钮 |
| DocHeader | `doc-header` | S | 49 | P0 | — |
| SubmitButton | 合并入 `bottom-btn-group`（`variant=legacy`） | S | 46 | P1 | 默认文案"创建" |
| Table | `card-table` | L | 33 | P1 | 勾选模式切换底栏、tools |
| Trends | `trends` | M | 32 | P1 | 年月日分组、标题解析函数 |
| CustomGrid | `grid` | S | 24 | P1 | — |
| CustomGridChecked | `grid-checked` | S | 21 | P1 | 单选可取消 |
| lookBtn | `look-btn` | S | 16 | P1 | — |
| StaffSelector | 不做浮层，改开 `staff-picker` 页 | — | 13 | P1 | 原结果从不回传；引用处随模块改 |
| CheckBox | `check-list` | S | 12 | P1 | — |
| @/components/Upload | 合并入 `image-upload` | S | 13 | P1 | — |
| @/components/IconSelector | `icon-selector-popup` | S | 10 | P1 | 图标源 constants/icons |
| @/components/card | `title-card` | S | 10 | P1 | 右上角跳转图标 |
| DrawSelect | `action-select` | S | 8 | P0 | 选中 ✓；可用 `wx.showActionSheet` 降级 |
| @/components/RuleLayout | `rule-popup` | S | 8 | P2 | — |
| List (+widget) | `paged-list` 或 behavior `paging` | M | 9 | P1 | scroll-view refresher；三态 |
| TagSelector / TagList | `tag-selector-popup` | M | 9 | P1 | 按分类分组；无分类标签归"未分组" |
| AtTab | `tag-tabs` | S | 12 | P1 | — |
| CatalogFormList | `catalog-form-list` | M | 6 | P2 | 左分类 + 右列表 |
| @/components/Describe / attachment | 复用原生 `describe` / `attachment` 自建 | M | 13 | P2 | — |
| CitySelector | `region-popup` | M | 6 | P2 | 三 Tab 逐级 |
| AtCardX | `card-x` | S | 5 | P2 | — |
| Poster | `poster-movable` | L | 4 | P2 | movable-view |
| TypeList / GardTypeList | `type-entry-list` / `type-grid` | S | 6 | P2 | — |
| TaskTagSelector(=TaskSelector) | `task-tag-popup` | S | 4 | P2 | — |
| tagTreeP / TagTree | `tag-tree-popup` / `tag-tree` | M | 6 | P2 | 递归组件 |
| SideBar | `side-bar` | S | 3 | P2 | — |
| @/components/TagSelect / Ranking / ProductList / Hr / TaskList / ShopSelector / ProductTabs | 各自同名 kebab | S~M | 2~3 | P2 | 跟随业务模块按需 |
| RegionsPicker / RegionsPickerDate / AtDate | `picker mode=multiSelector` 封装 / `date-range` | M | 3 | P2 | — |
| Stage / Access / FormList / FormItem / CustomFormList / TipsDraw / ImgUpLoad | 同名 kebab | S | ≤2 | P2 | — |
| DataRanking(_1) / ConnectStatis / WriteoffStatis / PosterCatalog(Two) | 归 10/20/80/90 业务模块 | L | ≤2 | 随业务 | 整块业务组件 |
| 原生 ec-canvas / uploader / showWxErCode / describe / previewDescribe | 直接复用 | — | — | P0 | 拷贝 `taro-base/nativeComponents` |
| 工具 `main_form` | 不迁移；`utils/nav.js` 的 `openPicker(url, init)` 封装 navigateTo + eventChannel | S | 100+ | P0 | 调用方随各模块改为 `await openPicker(...)` |
| 工具 request 拦截器 | `utils/request.js` | M | 全局 | P0（00 模块主写） | token、`{sellerId}`、401 重登；失败 reject + 统一提示 |

### 2.2 taro-ui 使用频次与替代

`src + taro-base` 合计（src 单独）：

{cols: 18% 10% 30% auto}

| At 组件 | 次数 | 原生替代 | 说明 |
|---|---|---|---|
| AtActionSheet / Item | 131 / 280 (122/261) | `wx.showActionSheet`；需勾选态用自建 `action-sheet` | 最高频，自建一个即可 |
| AtButton | 264 (181) | 原生 `button` + 全局类 | 主色/次要/小号三种样式 |
| AtListItem / AtList | 181 / 19 | 自建 `list-item`（title/note/extra/arrow/thumb/switch） | — |
| AtTag | 154 (61) | 自建 `tag`（primary/circle/active） | — |
| AtInput | 151 (122) | 原生 `input` + `form-row` 布局类 | — |
| AtIcon / `at-icon-*` 类 | 144 / 1147+ | 自建 iconfont（导出 taro-ui 字体中用到的约 30 个图标：chevron-right/down/left/up、add、subtract、close、check、add-circle、subtract-circle、map-pin、trash、search、filter…） | 必须先做 |
| AtFloatLayout | 143 (100) | Vant `van-popup position=bottom` 或自建 `bottom-popup` | 推荐 Vant |
| AtTabs / AtTabsPane | 113 / 108 | 自建 `tabs`（不需要滑动动画，源码多为 `swipeable=false`） | — |
| AtTextarea | 64 | 原生 `textarea` + 计数 | — |
| AtSwitch | 54 | 原生 `switch color=#13c2c2` | — |
| AtModal | 52 | `wx.showModal`（含 `editable`）；自定义内容用 `bottom-popup`/自建 `modal` | — |
| AtAvatar | 49 | `image` + 圆角类 | — |
| AtSearchBar | 35 | 合并入 `search-filter` | — |
| AtRadio / AtCheckbox | 27 / 16 | 原生 `radio-group` / `checkbox-group` 或自建 `check-list` | — |
| AtCalendar | 23 | Vant `van-calendar` | 推荐 Vant |
| AtSwipeAction | 22 | Vant `van-swipe-cell` | 推荐 Vant |
| AtDrawer | 18 | `van-popup position=right` | — |
| AtAccordion / AtSlider / AtTabBar / AtTimeline / AtSegmentedControl / AtNoticebar / AtImagePicker / AtCard / AtProgress / AtForm / AtCurtain / AtSteps / AtNavBar / AtIndexes / AtGrid / AtActivityIndicator / AtTooltip / AtInputNumber | ≤12 | 自建或原生（`slider`、`progress`、`movable`）；ImagePicker → `van-uploader`；Indexes → `van-index-bar` | 低频 |
| taro3-table | 1 处（交易详情） | 自建 `simple-table`（flex 行列） | 归 80 模块 |
| taro3-code | 0 处引用 | 不需要；二维码由后端 `qrCodesUnlimit` 生成 | — |

### 2.3 组件库选型结论

{cols: 22% auto}

| 方案 | 结论 |
|---|---|
| **推荐：自研为主 + Vant Weapp 按需** | 视觉按飞冰主题统一（设计令牌见 2.4），不追求逐像素还原 taro-ui；Vant 默认样式与主题差异大，全量引入会产生大量覆写；但 Popup、SwipeCell、Calendar、Uploader、IndexBar 交互复杂且 Vant 实现成熟，按需引入 5 个即可 |
| 自研清单（约 30 个） | 见 2.1 表 P0/P1 行 + 通用 `action-sheet`、`list-item`、`tag`、`tabs`、`modal`、`iconfont` |
| 不推荐全量 Vant | 主题色可配，但 ActionSheet/Tag/Tabs/Cell 的尺寸与 taro-ui 不同，需逐个覆盖，成本不低于自研 |
| 不推荐保留 taro-ui | 依赖 React 运行时，无法在原生使用 |

### 2.4 设计令牌

px 在 Taro（designWidth 750）中按 1px→1rpx 编译，下表直接以 rpx 计。

{cols: 22% 26% auto}

| 令牌 | 值 | 来源 / 频次 |
|---|---|---|
| `--color-primary` | `#13c2c2` | `$primary-color`、`$color-brand`、`page{--color}`；1085 次 |
| `--color-primary-light` | `#4ed1d1` | `$color-brand-light`；BottomBtnGroup 主按钮 |
| `--color-primary-dark` | `#0f9b9b` | `$color-brand-dark` |
| `--color-sub` | `#ff7007` | `$sub-primary-color`；InfoPage 默认头部色 |
| `--color-danger` | `#ff4d4f`（另见 `#f00`、`#ff4949`、`#e94040`、`#ff7875`） | `$delete-color`；必填星号 `#f00` |
| `--color-warn` | `#eda150` | 232 次 |
| `--color-bg-page` | `#f5f6f7` | `$page-background-color` |
| `--color-bg-block` | `#f0f0f0` / `#f2f2f2` / `#f7f7f7` | 灰块与分隔底 |
| `--color-border` | `#e3e3e3` / `#ededed`(`$shadow-color`) | 分割线、卡片描边 |
| `--color-text` | `#333` 主 · `#666` 次 · `#999` 辅 · `#747474`(`$font-grey-color`) · `#acacac`(icon、tabBar 未选) | — |
| `--color-white` | `#fff` | 3493 次 |
| 字号 | 24（辅助，最常用）· 26 · 28（正文，`View` 默认）· 30 · 32（标题）· 22/20（角标）· 34/36/42/54（大数字） | font-size 统计 |
| 圆角 | 12（卡片/按钮主值）· 8（`.card`、表单）· 24 · 50%/100%（头像、勾选圈）· 42（胶囊按钮 `.pageBottomButton`） | border-radius 统计 |
| 间距 | 24（页边距/卡片内边距主值）· 12 · 6 · 4 · 20 · 32 | padding/margin 统计 |
| 行高 | 行 100 / 80 / 96 / 84 / 88 | 列表行、底部按钮 84 |
| 阴影 | 卡片 `0 0 1px 1px #ededed`；底栏 `0 -1px 10px rgba(0,0,0,.1)` | app.scss / BottomBtnGroup |
| 底部按钮 | 高 84、圆角 42、主色底白字（旧）；新版 200 宽、圆角 12、`#4ed1d1` | — |
| 图表色 | `rgb(121,176,144)`、`rgb(106,188,246)`、`rgb(243,158,77)`、`rgb(130,134,233)`、`rgb(206,79,72)` | CustomEcharts.lineStyle |
| 混入 | `text-overflow-ellipsis`、`ellipsis($clamp)`、`border-bottom`、`flex` 系列 | styles/mixins.scss → 原生写成全局类 |

## 三 · 风险与难点

### 3.1 重构处理（原行为 → 重构后行为）

{cols: 22% 36% auto}

| 项 | 原行为 | 重构后行为 |
|---|---|---|
| 页面回传 | eventChannel、模块级 `main_form`（setBackInfo/getBackInfo）、onShow 读全局三种混用 | 一律 eventChannel：`init` 入、`picked` / `saved` 出；`main_form` 不迁移 |
| 递归选择页 | tag-select、shop-select 开自身多层，`navigateBack({delta: level})` 跨级回传 | 页内下钻 + 面包屑，单级返回 |
| 模块变量跨实例 | `txl`、`levelData`、`pageConfig` 为模块级变量 | 全部放页面 data；分页用 `paging` behavior |
| catalog-list 提示 | 失败也 toast"X成功" | 成功才提示；失败由请求层提示 |
| shop-select 分页 | `isComplate` 永不结束 | 按 `total` 结束（随 60 picker） |
| shop-select 非 backInfo 分支 | `eventChannerl` 未定义抛错；对象与 id 混比较 | 只保留 `picked` 回传；按 id 比较 |
| shop-select 批量工具 | 跳 `shop-batch/*`（app.config 已注释） | 不做 |
| tag-select-list 查询 | `categoryCode` 改名 `type` 传；依赖 `catalogs[0]` 分组 | 传 `categoryCode`（联调确认）；无分类归"未分组" |
| tag-select-list 监听 | onShow 重复注册 | onLoad 注册一次 |
| staff-select 人数统计 | 伪造 `owner:{id:"XuYaBing"}`、`name:"ok"`、`startTime/endTime:1` | `owner` 用当前登录员工；其余取表单实际值；防抖 300ms |
| staff-select 非企微 | 点通讯录直接报错 | 置灰提示"请在企业微信中使用" |
| staff-selectTwo Picker | `value` 绑错字段 `priority` | 绑 `task_mode` / `pricingType` |
| StaffSelector 浮层 | 从不调用 `onChange` | 不做浮层，改开 staff-picker |
| template-preview | onShow 注册 `BaseData`、无条件 `JSON.parse(body)` | 收 `id` 自取详情；字符串才 parse |
| template-tool "规则"Tab | 空壳 | 编辑态不显示；预览态只读展示调用方 `rule_form` |
| trends-list 跳转 | 任何 targetType 都进 plan-detail | 仅计划/任务类可点 |
| 导航栏 | 青底白字 / 白底黑字 / 自绘混用 | 统一系统导航栏青底白字 |
| 版本开关 | `getVersionStorage` 默认写 `oldVersion` | 不迁移，新工程直接新版 |
| 安全 | `ai.config.js` 硬编码 Coze Bearer token 与 bot_id | 不进前端；AI 调用改后端代理 |
| 大小写路径 | `empty/Empty`、`Card/card`、`imgUpLoad/ImgUpLoad` | 统一小写 kebab-case |

### 3.2 风险

{cols: 22% 46% auto}

| 风险 | 说明 | 对策 |
|---|---|---|
| 调用方改写量 | tag-select-list 88 处、select-type-list 23 处、BasicTypeForm 38 处写入、CopySelectShopList 19 处 | `utils/nav.js` 统一 `openPicker`；各模块台账逐处列出；过渡期旧路由不登记，避免两套并存 |
| 合并页参数约定 | staff-picker、tag-picker、type-list 被 30/40/50/60/70/80/90 调用 | 本台账与架构 3.1 为唯一约定；60 picker 参数以 60 原型第四节为准 |
| 企微专属能力 | `wx.qy.selectEnterpriseContact`、`ww-open-data` 仅企业微信真机可测 | 预留 mock；开发者工具企业微信模式 |
| ec-canvas 包体 | echarts.js 590KB，主包放不下 | 定制裁剪版，放图表分包异步化 |
| 人数统计接口必填项 | 去掉伪造字段后后端可能校验失败 | 联调时确认；必要时请后端放宽统计接口校验（接口改进，非产品口径） |

## 四 · 排除项

{cols: 30% auto}

| 项 | 理由 |
|---|---|
| `compon/shop-new-select/index` | 唯一入口 `pages/subpackage/ai-tags` 新版不可达（page-map 标"否"）；内容是 `subpages/source/shop-select` 的转发 |
| `compon/list/type-base-list/index` | 4 处入口全部被注释，新版不可达；筛选/搜索能力并入 type-list，批量删除不做 |
| `compon/tag/tag-group-list`、`tag-group-edit`、`tag-info`、`tag-statis`（src 与 taro-base 均有文件） | 未在 `app.config.ts` compon 分包注册，不是页面 |
| `taro-base/compon/list/radio-list`、`look-list` | 未注册 |
| `src/components/TabBar` | 旧 AtTabBar；新版用 `pages/page-tabBar` 自绘（00 模块） |
| `src/components` 中 taro-base 同名旧副本（Empty、Filter、ImageUpload、InfoPage、CitySelector、RegionsPicker、SideBar、ContactPlugin、CheckBox、FormList、TagSelector 等） | 引用 0~2 处，重构时并入 taro-base 版对应组件 |
| `src/native/component` 中除 uploader、describe、productList、pickDialog、select、coupon 外的 25 个 | 只服务未注册或不可达的旧原生页 |
| `taro-base/components/WriteoffStatis`、`DataRanking_1`、`PosterCatalog` 等业务整块 | 归属业务模块，不在基础层重构 |
| 注释掉的 UI（staff-select 旧"企业全部员工/组织架构…"列表、SubmitButton 预览按钮、template-preview 旧编辑按钮） | 死代码 |
| `taro3-code` | package.json 声明，无引用 |
| `src/config/ai.config.js` 的 token 与 bot_id | 前端不放密钥；AI 调用改后端代理 |
| `taro-base/config/methods` 的 `getVersionStorage`、`main_form` 系列 | 新工程无版本开关；回传改 eventChannel |
| shop-select 批量工具模式（`toolType` → `shop-batch/*`） | 目标页在 app.config 中已全部注释 |

## 五 · 待确认与规划

本模块无产品口径待确认。原"源码缺陷照搬还是修正"已按重构原则逐条定案（3.1）；type-base-list 已核实仅有注释入口，排除。

- [[规划: 组件库建在 `miniprogram/components/fb-*`，先出 iconfont + 设计令牌 `app.wxss` 变量，再按 P0→P1→P2 推进]]
- [[规划: 选择页按调用量顺序做：tag-picker → trends-list → type-list → type-form / catalog-list → staff-picker]]
- [[规划: 各业务模块台账完成后，按重构后页面复核引用数与 P0/P1 排序]]
