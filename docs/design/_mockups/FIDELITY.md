# 原型高保真流程（逐页对照真机截图）

目标：设计站的原型界面图与实际运行的小程序**放在一起分辨不出来**——版式、尺寸、字号、颜色、图标一致，只有示意数据不同。
做法：不再凭眼睛「近似」，而是**照抄真实组件的 wxml 结构 + 直接用真实 wxss 生成的样式**，最后用脚本与开发者工具截图并排比对。

范例：`08-shop/index.html` 的 `#s=home`（门店首页三屏）与 `#s=list` 第 1 台（门店列表）。

## 一 · 工具

| 文件 | 作用 |
|---|---|
| `_kit/gen-real.mjs` | 从 `miniprogram/app.wxss` 与全部组件 / 页面 wxss 生成真组件层。改了小程序样式就重跑：`node docs/design/_mockups/_kit/gen-real.mjs` |
| `_kit/real.css` | app.wxss（令牌、`.ocard`、`.statis-lg*`、`.flex-1`…）+ 83 个自定义组件，每个组件包在 `@scope (.r-<组件名>)` 里 |
| `_kit/real-pages/<路由>.css` | 每个页面自己的 wxss，`@scope (.pg-<路由>)`；路由的 `/` 换成 `-`，如 `subpages-shop-shop-list-index.css` |
| `_kit/mp.js` / `mp.css` | 机身（状态栏、导航栏、胶囊、Home 条、底栏 Tab），已按截图校准；`r-line-chart` 照 `components/line-chart` 的 paint() 原样画 |
| `_kit/isolate-legacy.mjs` | 让旧套件类与 mock 私有 `<style>` 不渗进真组件层（给选择器加零优先级的 `:where(:not(.rpage *))`）|
| `_kit/compare.py` | 渲染某屏组第 N 台手机，与真机截图并排 + 差异图 |

换算规则与基础库一致（`transformRPX`）：`px = floor(rpx × 机型宽 / 750 + 0.0001)`，非零却为 0 时记 0.5px。375 宽机身即「rpx ÷ 2 向下取整」（25rpx = 12px，1rpx = 0.5px）。
`env(safe-area-inset-bottom)` = `var(--safe-bottom)`（34px），`Nvh` = `N × var(--vh)`（原生导航页 7.18px、自定义导航页 8.12px，mp.js 设好）。`position: fixed` 改成 `absolute`（钉在手机 `.body` 里）。

## 二 · 每页步骤

1. **找源码**：`miniprogram/<路由>.wxml / .wxss / .json / .js`，以及 json `usingComponents` 里每个组件的 `index.wxml`。`navigationStyle: custom` 的页面自己画头。
2. **引样式**：mock 头部
   ```html
   <link rel="stylesheet" href="../_kit/mp.css">
   <link rel="stylesheet" href="../_kit/real.css">
   <link rel="stylesheet" href="../_kit/real-pages/subpages-shop-shop-list-index.css">
   ```
   mock 自己还有旧 `<style>` 的，先跑一次 `node _kit/isolate-legacy.mjs <节点>/index.html`（可重复跑）。
3. **机身**：
   - 原生导航：`<div class="phone" data-title="门店列表" data-back>`（标题 = json 的 `navigationBarTitleText`；`data-home` 画「回首页」圆钮，截图里直接打开的页是这个）。
   - 自定义导航：`<div class="phone" data-nav="custom">`，状态栏与胶囊浮在页面上，页面从顶端画起；`data-sb="dark"` 让状态栏变黑字。
   - 手机 `.body` 就是小程序的 `page`：`<div class="body rpage pg-<路由>">`。
4. **照抄结构**（类名一个不改）：`<view>`→`<div>`，`<text>`→`<span>`，`<image>`→`<img>`（`mode` 属性照抄，`aspectFit / aspectFill / widthFix / heightFix` 有对应样式），`<block>` 去掉；其它内置组件写成 `<div wx="scroll-view">`、`<div wx="picker">`；`button / input / textarea` 用原标签。
   - 自定义组件：标签换成宿主 `<div class="r-<组件名>">`，里面抄该组件 wxml（`wx:if` 取当前状态那一支，`wx:for` 展开）。页面传进 `<slot>` 的内容包一层 `<div class="slot">`，它按页面样式算。
   - 组件名就是目录名（`components/info-shell` → `r-info-shell`，`subpages/shop/components/shop-card` → `r-shop-card`；重名的带分包名，生成时会打印全部命名空间）。
   - wxml 里的 `style="height:{{headH}}px"` 这类运行时值：info-shell / nav-header 头部用机身变量 `var(--head-h)`（90px）、`var(--status-h)`（50px）、`var(--cnav-h)`（40px）；`style` 里写死的 rpx 自己换算成 px；filter-grid 的 `flex: 0 0 33.3333%` 照写。
   - `input` 的占位：`<div class="input"><span class="ph">请输入名称</span></div>`（placeholder-class 就是这样渲染的）。
   - `ww-open-data`（企微通讯录名字）在开发者工具里是空白，照截图留空或写虚构姓名。
   - 折线图：`<div class="r-line-chart" data-height="400" data-x="12-03,12-04,…" data-series='[{"name":"新增门店","color":0,"data":[…]}]'></div>`（height 与 wxml 一致，单位 rpx）。
5. **图标与图片用同一个地址**：源码里的 CDN 地址原样写进 `<img src>`；本地资源写相对路径 `../../../../miniprogram/assets/icons/…`（如 `add-circle.svg`、`assets/icons/manage/shop.svg`）、分包资源 `../../../../miniprogram/subpages/shop/assets/…`。移植时一律内联成 data URI（本地文件由浏览器读，CDN 图由移植器在 Node 里补抓），配图离线也完整。不要再用 `<i data-i>` 线框图标代替真实图标。
6. **示意数据**：虚构企业 / 人名（鲜果时光、林晓），位数、行数、是否折行与截图一致，否则版式对不上。
7. **比对**（必做）：
   ```bash
   python3 docs/design/_mockups/_kit/compare.py docs/design/_mockups/08-shop/index.html list 1 \
     /private/tmp/claude-502/s/776122844882/scratchpad/new4/subpages__shop__shop-list__index.png /tmp/cmp-list.png
   ```
   输出 左 = 原型、中 = 真机、右 = 差异（红），并打印每 50px 一档的差异占比。
   - 真机截图：`scratchpad/new4/<路由，/ 换成 __>.png`（当前构建，210 页，295×639 低清）；带 id 的详情页与高清图（590×1278，构建较早，只用来量机身）在 `scratchpad/new3/`。截图带 Skia 显示配置，compare.py 会先转 sRGB（不转的话橙色 #ff7007 会量成 #ee7931）。
   - 截图机型是开发者工具 iPhone 14 Pro（393×852，状态栏 54）。compare.py 默认 `--device=393`：用 `gen-real.mjs --width=393` 临时生成同机型的真组件层、机身改成 393×852 渲染，再和截图一起缩到 375 宽，这样 rpx 取整一模一样；`--device=375` 看原型机身原样。
8. **验收**：并排看，除数据外分辨不出差别——文字行的位置与宽度差 ≤ 2px、颜色一致、图标同一张图。差异图里只该剩数据文字和下面「已知差异」。
9. **移植**：`cd docs/design/assets/figures && node _port-dom.mjs --batch _ui-ports-<节点>.json`，Chrome 无头打开 `ui-*.html` 自查；图说（`data-cap` 与 json 的 `caption`）按当前源码写。

## 三 · 已知差异（不用追）

- 左上：截图是直接打开页面，原生导航显示「回首页」圆钮；文档里的屏一般画返回箭头（`data-back`），要逐像素比对时换 `data-home`。
- 状态栏：时间、Wi-Fi / 电池图标是示意画法，截图里是开发者工具自己的图；灵动岛、Home 条按截图尺寸画。
- 截图里 info-shell 头部在导航行下方有一条极淡的横线，是开发者工具的绘制，源码没有。
- 截图是 0.75 倍低清图放大来的，文字看起来更粗、更糊。
- 折线图刻度文字由 canvas 画（10px sans-serif），与截图的抗锯齿略有差别。

## 四 · 机身校准值（375 宽，来自截图实测）

状态栏 50px（时间 12.5px、灵动岛 94×33 距顶 11）· 原生导航 44px，标题 13px 常规黑字 · 胶囊 87×32，距右 7、距顶 状态栏+4，白底 86% 不透明、1px rgba(0,0,0,.1) 描边，三点（中间大）+ 圆环 · info-shell 头高 `max(状态栏+40, 10vh)` = 90px · 主 Tab 底栏 = `components/tab-bar`（每项 padding 8、图标高 25、字 12px/1.4、未选 #999 选中 #13c2c2、底部安全区 34）· Home 条 112×5 距底 8。
