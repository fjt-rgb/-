# 飞冰互联小程序 · 原生实现约定

目标：把 Taro 版（`/Users/neo/git/web-wework-connect-mobile_20260826` + `/Users/neo/git/taro-base_20260826`）**新版本**用微信小程序原生全新实现：功能完整覆盖，性能、交互与规范更好。旧代码就是需求；设计见 `docs/design/`（按页面树分节点：总览 · 原型 · 架构）。

## 一 · 技术选型

- 原生小程序，JavaScript（ES2018+，CommonJS `require`），**不引入 npm 依赖、不需要构建**。
- 代码在 `miniprogram/`，`project.config.json` 的 `miniprogramRoot` 指向它。
- 图表用 `components/line-chart`（canvas 2d 自绘转图片，替代 1MB 的 echarts）。
- 富文本用 `rich-text`；企业微信姓名 / 头像用 `ww-open-data`（插件 `contactPlugin` 已在 app.json 注册）。

## 二 · 目录

```
miniprogram/
  app.js / app.wxss / app.json(生成，勿手改)   app.json 由 tools/gen-app-json.mjs 生成
  config/index.js        域名、APPID、SUITEID 等公开常量（唯一出处）
  config/whitelist.js    企业白名单
  utils/                 request login seller env wx nav upload util tabs storage-keys code-map
  services/api.js        全部接口路径（由 taro-base/config/api.ts 转换）
  services/<节点>.js      各节点接口封装（createService）
  behaviors/paged-list.js 分页列表
  components/            全局组件（见第四节）；节点私有组件放分包内
  pages/                 主包：page-tabBar（Tab 壳）、me、guide
  <分包 root>/...         各节点页面，root 与原路由一致（见节点架构文档「原生路由」）
tools/
  app-base.json          app.json 基础（主包页面、window、插件）
  app-pages/<节点>.json   各节点分包片段 {subpackages:[{root,name,pages}], preloadRule?}
  gen-app-json.mjs       合成 app.json 并检查页面文件
  check.mjs              静态检查（语法、组件引用、标签配对、疑似密钥）
```

## 三 · 写法

- **页面**：`Page({ data, onLoad(query), ... })`；列表页混入 `behaviors/paged-list.js`（实现 `fetchPage({pageNum,pageSize})`，调用 `reload()` / `loadMore()`，`onPullDownRefresh → reload`，`onReachBottom → loadMore`）。
- **请求**：`const { request, createService } = require('../../utils/request')`；路径用 `services/api.js` 常量；`{sellerId}` 自动替换；失败已统一提示，调用方需要自己处理时传 `{ silent: true }`。不要自己拼 token。
- **身份**：`utils/seller.js` 的 `getSellerId / getSellerInfo / getStaffInfo / getStaffPosition`（职位：ADMIN / AREA_MANAGER / MANAGER / WAITER）。
- **跳转**：`utils/nav.js` 的 `go(url)`（页面栈满自动 redirect）；选择页 / 表单回传用 `openPage(url, init) → Promise<picked>`，被打开页 `onInit(this, cb)` 收初值、`emitBack(this, data)` 回传并返回。**不用 globalData / storage 回传**。
- **状态**：每个数据页都要有加载、空（`<empty>`）、失败可重试（`<empty type="error" bind:action>`）三态；提交按钮 loading 防重复提交；删除等破坏性操作先 `wx.showModal` 确认。
- **样式**：rpx；颜色 / 圆角用 `app.wxss` 里的变量（`var(--color-primary)` 等）；不用 `!important`；页面私有样式写在页面 wxss。
- **性能**：分包按节点拆；列表分页 + `lazy-load` 图片；`setData` 只传变化的字段（用路径 `'list[3].x'`）；不在 `onShow` 重复拉不变的数据；长列表超过 200 条考虑分段渲染。
- **规范**：文件顶部 / 关键函数写一行中文注释说明职责与来源（原页面路径）；不留 `console.log`；不写死企业 id（放 `config/whitelist.js`）；**前端不放任何密钥 / 令牌**（原 AI 配置 token 等一律走后端，前端只留 TODO 与待确认编号）。

## 四 · 全局组件

| 组件 | 用途 |
|---|---|
| `nav-header` | 自定义导航（`theme=brand/white`、`back`），与胶囊对齐；只在原页面用自定义头时用 |
| `tab-bar` | 壳底栏 |
| `card` | 原 taro-base `Card`：粗体标题行 + extra |
| `cell` | 列表项（替代 AtListItem）：title / note / extra / arrow / icon |
| `form-item` | 表单行：label + 插槽，required（星号在标签后，同老版）、arrow、vertical |
| `search-bar` | 搜索（防抖 300ms，`bind:search`）；`variant="filter"` 老版灰底白框；默认插槽放排序等图标 |
| `tabs` | 顶部 Tab（替代 AtTabs，`bind:change`） |
| `popup` | 底部弹层（`show`、`bind:close`、footer 插槽） |
| `bottom-bar` | 底部按钮组（`confirm-text`、`cancel-text`、`loading`）；`variant="tool"` 图标 + 文字底栏，`items=[{key,text,icon,danger,disabled}]` 任意项数（批量态），`bind:itemtap`；图标传空则只显示文字 |
| `image-upload` | 图片上传（`value` URL 数组，`bind:change`） |
| `empty` | 空 / 失败状态 |
| `line-chart` · `chart-options` | 折线 / 柱状图（无数据自动显示 `empty-text`，默认「暂无数据」）；「日期范围 / 数据指标」选项行 |
| `filter-grid` | 「筛选类型」+ 分组格子（复刻 CustomGridChecked）；项可带第二行 `sub`（如数量）；`multiple` 多选；`collapse="{{2}}"` 超过 N 行折叠并显示「展开 / 收起」；无 `sub` 时标签最多两行 |
| `info-shell` | 模块首页 / 详情外壳（原 InfoPage）：品牌色头、头卡、「创建一个 X」、底部图片 Tab、小程序码浮层；`qr-custom` + `bind:qrtap` 由页面自行处理码图标点击 |
| `trends-feed` | 最新动态（年 → 月 → 日，`limit` 每日条数，`auto-link` 计划 / 任务直达，`itemtap` 交给页面） |
| `location-field` · `location-card` | 地址 + 地图选点 + 经纬度表单行；详情位置卡（导航） |
| `menu-group` | 菜单分组行（跳转或提示） |
| `swipe-action` | 左滑操作行（替代 AtSwipeAction） |
| `input-modal` | 输入弹窗（新建 / 改名） |
| `offline-group` · `offline-member-picker` · `offline-pick-list` | 门店号 / 设备共用的分组管理、成员选择、行单选 |

`nav-header` 支持 `theme=brand｜white｜sub`、`bg` / `color` 自定义与 `slot="left"`，`intercept-back` 时返回键只发 `back` 事件（页面自己确认后再返回）；`cell` / `form-item` 点击直接 `bind:tap`（原生冒泡，一次）；`bottom-bar` 禁用时发 `disabledtap`；全局按压态 `hover-class="hv"`（底色）/ `"hv-op"`（半透明）；`utils/upload.js` 另有 `uploadTo(url, filePath, name)` 上传到任意接口。白名单与平台常量统一在 `config/whitelist.js`。

操作菜单用 `wx.showActionSheet`，确认用 `wx.showModal`，提示用 `wx.showToast`。需要新的**跨节点**通用组件时放 `components/<名称>/` 并在本表登记；只本节点用的放分包内 `components/`。

## 五 · 公共选择页（60-common 节点，`compon` 分包）

| 页面 | 打开方式 | 回传 |
|---|---|---|
| `/compon/staff-picker/index?variant=exec｜dispatch` | `openPage(url, {value, range})` | `picked(formData)` |
| `/compon/tag-picker/index?mode=tree｜flat&categoryCode=&title=` | `openPage(url, {selected, searchParams})` | `picked({list, kind})` |
| `/compon/type-list/index?mode=manage｜pick&type=&headTitle=` | `openPage(url, {extraGroups, gotoUrl})` | `picked(type)` |
| `/compon/type-form/index?mode=view｜edit&id=&type=` | `go(url)` | `saved` |
| `/compon/catalog-list/index?type=` | `openPage(url, {readonly})` | — |
| `/compon/trends-list/index?targetType=&id=` | `go(url)` | — |
| `/subpages/shop/picker?kind=shop｜joinWay&mode=single｜multi` | `openPage(url, {selected})` | `picked(list)`（门店节点实现） |

## 六 · 界面与行为来源

1. 原型图（`docs/design/<节点>/<前缀>-prototype.md` 与 `_mockups/<节点>/index.html`）照源码还原了**当前真实界面**，版式、文案、颜色以它和源码为准。
2. 原型页「重构调整」表里的「原行为 → 重构后行为」**要实现**（修缺陷、合并重复页、交互改进）。
3. 待确认事项按 `docs/design/99-appendix/decisions.md` 的「建议默认」实现，代码里在相关处注释编号（如 `// B1：接口确定前隐藏`）。
4. 只实现新版本（`manager-version=newVersion` 分支）；老版本不实现，也不做版本切换入口。

## 六之二 · 界面规范：先复刻老版，再按企业微信规范打磨

**第一步 · 复刻**：以老项目（Taro 版）真实截图为准，逐页对齐：

- 区块的有无与顺序、标题文案、头部颜色、图标、字号字重、数字大小、间距、底栏形式都要和老版一致。
- 重构时删掉的区块要恢复（如数据卡、常用工具）。有接口的显示真实数据；老版原来写死的假数字不照搬，改显示「—」。
- 只保留修缺陷类的差异：死链、`undefined` / `[object Object]`、回传失效、后端原话直接弹出等。

**第二步 · 打磨**（不改结构，只提升质感）：

| 项 | 规则 |
|---|---|
| 颜色 | 主色沿用老版青 `#13c2c2`，模块首页橙 `#ff7007`。正文 `#333`，次要 `#999`，弱 `#ccc`，占位 `#c0c7d1`。分割线 `rgba(0,0,0,.07)` 1rpx。危险操作文字 `#ff3c32`，成功 `#26bf4c`，提醒 `#fa8f25`（后四项取企业微信官方色板，开发文档 94600） |
| 字号 | 页面标题 32rpx 中粗；卡片标题 30rpx 粗；列表主文 30rpx；正文 28rpx；辅助 24–26rpx；大数字 54rpx 粗 |
| 间距 | 页边 24rpx；卡片间距 20–24rpx；卡片内边距 24rpx；列表行高不小于 96rpx；可点区域不小于 88rpx |
| 圆角 | 卡片 8–12rpx；按钮 12rpx；标签 6rpx；不混用 |
| 反馈 | 所有可点元素有 `hover-class`；空、错误、加载三态统一用 `empty` 组件和骨架；错误不弹后端原话 |
| 文本 | 单行超长省略，长文最多两行；数字和单位基线对齐；不出现英文占位 |

**公共件**（直接用，不要各页再写一份）：

- `info-shell`：模块首页默认橙色，详情页加 `theme="brand"`。
- `bottom-bar variant="tool"`：列表页「⊕ 新增 / 批量操作」底栏。
- `filter-grid`：「筛选类型」格子。
- 全局类 `.ocard` / `.ocard-title` / `.statis-lg*`：详情页的数据卡。
- 全局类 `.empty-center`（`.full` 无头部筛选区时）：整页空 / 失败态包一层，在剩余区域垂直居中。
- `trends-feed`：最新动态。
- 全局类（取自门店，G1–G5 起共用）：`.lf-*` 列表搜索白卡（search-bar + 两格下拉）；`.ca-foot` / `.ca-btn` 卡片灰底操作钮；`.ef-*` 编辑页分组白卡（标签左 · 值右、红星在后）；`.g-check` / `.g-radio` 选择页行首勾选。组件内用需 `addGlobalClass`。
- 列表总数写导航标题（「素材（12）」）：页面实现 `onListTotal(total)`，`paged-list` 在第 1 页加载成功后调用。

## 七 · 验证

```bash
node tools/gen-app-json.mjs   # 合成 app.json，检查页面文件齐全
node tools/check.mjs          # 静态检查
```

开发者工具（企业微信模式）跑真机数据：只做打开页面 / 截图等只读操作，**不点提交、保存、删除、支付**。
