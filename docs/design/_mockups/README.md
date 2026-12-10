# 高保真原型与页面树文档 · 写作指南

设计站按**页面树**分章（打开小程序 → Tab → 管理菜单分组 → 入口 → 页面），沿用 feibing-neo-design 的框架与写法：
原型一律是**高保真界面图**，照源码还原当前小程序的真实界面，从本目录的 HTML mock 原样移植（`assets/figures/_port-dom.mjs`），不用 ASCII 线框、不用截图。

范例（照它写）：

- 原型 mock：`_mockups/10-tab-home/index.html`、`_mockups/50-tab-manage/index.html`
- 移植清单：`assets/figures/_ui-ports-10-tab-home.json`
- 文档：`10-tab-home/home-overview.md` · `home-prototype.md` · `home-architecture.md`
- 旧文档（需求来源，只读）：`_legacy/<旧模块>/`；源码 `/Users/neo/git/web-wework-connect-mobile_20260826`、`/Users/neo/git/taro-base_20260826`

## 一 · 每个树节点三篇文档

目录与文档 slug 见 `_site/nav.json`（节点 `dir` 与 `entities`，slug 前缀固定，例如 `shop-overview`）。

| 文档 | 写什么 |
|---|---|
| `<p>-overview.md` 总览 | 一分钟读懂 · 页面树（`text` 代码块画树，列出原生路由）· 职位差异 · 核心能力 · 与其它节点的分工 |
| `<p>-prototype.md` 原型 | 一分钟读懂 · 入口与位置 · 主屏（界面图 + 区域表 + 交互表）· 关键状态（界面图 + 状态表）· 其余每页一节（界面图 + 表）· 重构调整（原行为 → 重构后行为）· 与实际运行的差距 · 待确认与规划 |
| `<p>-architecture.md` 架构 | 原生路由与组件（包、原页面）· 接口（方法 / 路径 / 用途）· 数据对象与枚举 · 存储 · 硬约束（职位、白名单）· 原页面去向（重构 / 合并 / 不重构） |

- 页首 front matter：`title subtitle audience: internal state: 草案 updated: 2026-12-09 sources: [...]`。
- 内容从 `_legacy` 对应旧文档迁移、按树节点拆分；**每个页面只归属一个节点**（第一入口所在节点），其它节点用链接引用。
- 旧代码就是需求；缺陷直接写成「原行为 → 重构后行为」，产品口径问题写 `[[待确认: …。建议默认：…]]`，编号沿用 `99-appendix/decisions.md`。
- 用「重构」「实施」，不用「复刻」。不写真实手机号、密钥、真人姓名；示意数据用虚构企业（如「鲜果时光」）和常见姓名。
- 表格前可加 `{cols: 20% 40% auto}` 定列宽。跨节点链接用相对路径 `../../x/y-prototype.md`。

## 二 · 原型 mock 怎么写

一个节点一份 `_mockups/<节点目录名>/index.html`（管理下的节点用叶子目录名，如 `_mockups/08-shop/index.html`），引用 `../_kit/mp.css` 与 `../_kit/mp.js`。

**高保真（新写或重画的屏一律这样做，步骤见 [FIDELITY.md](FIDELITY.md)）**：再引用由真实 wxss 生成的真组件层，照抄 wxml 结构、类名不改，图标用源码里同一个地址，最后用 `_kit/compare.py` 与真机截图并排验收。

```html
<link rel="stylesheet" href="../_kit/real.css">                                   <!-- app.wxss + 全部自定义组件 -->
<link rel="stylesheet" href="../_kit/real-pages/subpages-shop-shop-list-index.css"> <!-- 页面私有 wxss -->
…
<div class="phone" data-title="门店列表" data-back>                 <!-- 自定义导航页用 data-nav="custom" -->
  <div class="body rpage pg-subpages-shop-shop-list-index">        <!-- = 小程序 page -->
    <div class="page"> … <div class="r-search-bar"><div class="wrap">…</div></div> … </div>
```

示例：`08-shop/index.html` 的 `#s=home` 与 `#s=list` 第 1 台。

```html
<div id="stage">
  <div class="board" data-s="list">                 <!-- 一组屏 = 一张配图，#s=list 只显示它 -->
    <div class="screen" data-cap="门店列表|搜索 + 筛选 + 卡片；触底分页">
      <div class="phone" data-head="white" data-title="门店" data-back>   <!-- data-tab="home" 显示底栏 -->
        <div class="body"> … </div>
        <div class="footer-bar"><span class="btn">新增门店</span></div>
      </div>
    </div>
    …每组 2–4 台手机：主屏 / 关键状态 / 弹层…
  </div>
</div>
<script src="../_kit/mp.js"></script>
```

- 微信系统界面（showModal / showActionSheet / showToast / showLoading / picker / switch）与原生导航色（`data-head="brand" data-fg="white|black"`，照页面 json）一律用套件里的那一份（`_kit/mp.css` 末段的 `wx-*`），mock 里不要再自带副本。
- 旧套件类名（只用于还没重画的屏）见 `_kit/mp.css` 文件头与各段：`cells/cell link`、`card/card-h`、`grid`、`stats/stat`、`list/li`、`search`、`seg`、`chips/chip`、`filter`、`tag`、`btn`、`footer-bar`、`sheet/as`、`modal`、`toast`、`empty`、`skel`、`switch/check/radio`、`upload`、`kv`、`rank`、`chart[data-line]`。图标 `<i data-i="shop"></i>`（名称见 `_kit/mp.js` 的 ICONS）。
- **照源码还原当前界面**（最重要）：每一屏都对照该页的 `index.tsx` 与 `*.module.scss` / taro-ui 组件画——区块顺序、卡片、文案（含「(开发中)」「￥0」这类原样文案）、字段、按钮、Tab、导航栏（默认白底黑字；自定义头照 scss 的颜色与高度）、底栏、图片 / 图标位置、颜色与字号都按代码来，示意数据只替换动态值。**不许增删区块、不许改文案、不许「顺手优化」**。
- 有真机 / 开发者工具截图（`_mockups/_real/`）时以截图为准核对版式。
- 重构调整不画进主屏：在图说或节点「重构调整」表里写「原行为 → 重构后行为」；确实需要画重构后样子的，单独一组屏，标题写「重构后」。
- 列表、表单、详情、弹层、空 / 加载 / 无权限状态都要画到；长表单可用 `class="phone long"`。
- 移植限制：flex 行里的文字一律包在元素里（`<span>`），不要裸文本；不用 `position:fixed`；页面私有样式写在 mock 的 `<style>` 里。
- 可交互：元素加 `data-go="另一屏组 id"`，「交互浏览原型」里点击可跳转。

## 三 · 移植成配图

在 `assets/figures/_ui-ports-<节点目录名>.json` 登记每组屏，然后运行：

```bash
cd docs/design/assets/figures && node _port-dom.mjs --batch _ui-ports-<节点目录名>.json
```

```json
[{"src":"docs/design/_mockups/08-shop/index.html","slug":"ui-shop-01","hash":"#s=list","selector":".board:not([hidden])","width":1440,
  "title":"门店列表","sub":"一句话副标题","caption":"左：…；中：…；右：…。示意数据，不是运行截图。"}]
```

- slug 规则：`ui-<文档前缀>-NN`，全站唯一。文档里写 `![fig:ui-shop-01]`，图下紧跟区域表 / 交互表。
- 移植后用浏览器打开 `assets/figures/ui-*.html` 自查（Chrome 无头截图即可），文字不溢出、手机不被裁切。
- 构建检查：`node /Users/neo/git/feibing-neo-rust_20260708/docs/feibing-neo-design/_site/operating-site/build.mjs --site=$PWD/docs/design/_site --out=<草稿目录>`；不要改 `_site/`；`_kit/real.css` 与 `_kit/real-pages/` 是生成物，改小程序 wxss 后跑 `node docs/design/_mockups/_kit/gen-real.mjs`，不要手改；`mp.css / mp.js` 的机身已按截图校准，改动要用 compare.py 复核。页面私有样式写在 mock 的 `<style>` 里，有真组件层的 mock 跑一次 `node _kit/isolate-legacy.mjs <节点>/index.html`。
