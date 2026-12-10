---
title: 性能基线与优化
subtitle: 包体积 · 每页请求与串行链 · setData 传输量 · 列表图片 · 登录链 · 与老 Taro 版对比（tools/perf）
audience: internal
state: 草案
updated: 2026-12-10
sources: [tools/perf/measure.mjs, tools/perf/runtime.js, tools/perf/login.js, tools/perf/images.mjs, tools/perf/out/baseline.md, tools/perf/out/after.md, tools/perf/out/compare.md, tools/perf/out/progress.md, tools/verify/lib.js, tools/verify/engine.js, miniprogram/app.json, /Users/neo/git/web-wework-connect-mobile_20260826/src/app.config.ts, /Users/neo/git/web-wework-connect-mobile_20260826/config/index.js]
---

> **一分钟读懂**
> **① 这页答什么** —— 新原生版「性能更好」的实测依据：先量基线，再改最大的几处，改后同法重量。所有数字都可以用 `tools/perf` 里的脚本复现。
> **② 基线** —— 主包源码 410KB（2MB 限额的 20%），全部 29 个包共 2.47MB（20MB 限额的 12%）。47 个常用页面加载时共发 179 个请求，串行最深 3 层，有 5 个重复请求。几处 setData 很重：客户 Tab 加载时传 208KB，触底一次传 537KB；设备列表加载时传 268KB。
> **③ 改后** —— 加载期 setData 合计 1368KB → 858KB（−37%），触底合计 1570KB → 375KB（−76%）。重复请求 5 → 0，任务首页串行链 2 层 → 1 层。列表首屏图片 11.7MB → 2.1MB（估算）。登录链中位 1130ms → 约 600ms（两组各 6 次：594 / 635ms）。
> **④ 与老版** —— 老 Taro 版没有构建产物，构建要私有仓库凭据，所以没有构建。只按源码比：老版冷启动约 8 层串行请求，新版 4 层；老版首页约 9 + 2N 个请求、用户详情约 22 个，新版分别是 9 个和 7 个。老版主包里还带着 ECharts 与 taro-base 全量。
> **⑤ 口径** —— 时间读数来自开发者工具模拟器，只能看趋势。请求数、串行深度、setData 字节、图片字节与设备无关，是主要的比较口径。

## 一 · 方法

{cols: 22% auto}

| 项 | 做法 |
|---|---|
| 包体积 | `node tools/perf/measure.mjs`：从 app.json 的页面出发，沿 usingComponents、require、import/include/wxs 和本地图片引用建依赖图，按分包 root 归属。没被引用的文件不计（同 `ignoreUploadUnusedFiles`）。「估算」是去掉注释和空白后的字节数，接近上传产物；准确的上传体积以开发者工具「代码依赖分析」为准。 |
| 运行时 | `node tools/perf/runtime.js <tag>`：经自动化端口逐页 `reLaunch`。复用 `tools/verify` 的护栏（生产接口只读：PUT/DELETE/PATCH 和非查询 POST 一律拦下，弹窗按「取消」）和开发者工具独占锁。每页测 2 遍，时间取中位数。列表页和 Tab 再连续调两次 `onReachBottom`。 |
| setData 量 | 页面和组件原型上的 `setData` 是不可配置的访问器，包不住。所以改在逻辑层到视图层的桥（`WeixinJSBridge.publish`）上记 `vdSync / vdSyncBatch`，也就是 setData 真正传给视图层的数据，统计次数和 JSON 字符数（中文按 1 个字符计）。探针只经 automator `evaluate` 注入，不进发布代码。 |
| 请求 | 护栏记录每个 `wx.request` 的发起和完成时刻。「重复」指方法、URL、参数都相同。「串行深度」指一条请求在另一条完成后 300ms 内发起就算被它触发，取最长链。登录请求不计入页面。 |
| 渲染时间 | `wx.getPerformance().createObserver`，取 route、firstRender、firstPaint、FCP、LCP。 |
| 图片 | 从 setData 数据里抓图片 URL。`node tools/perf/images.mjs` 对列表首屏图片分别下载原图和缩略图，比较字节数。 |
| 登录链 | `node tools/perf/login.js <tag>`：在开发版里调 `getApp().$debug.login.relogin()` 6 次，取总耗时中位数和请求时间线。 |
| 前后对比 | `node tools/perf/measure.mjs --report <tag>` 出单次报告，`--compare baseline after` 出逐页对比（`tools/perf/out/compare.md`）。 |

页面清单（47 页）：5 个 Tab；14 个模块首页（客户、门店、任务、门店号、设备、商品、内容、上下游、POI、卡券、交易、活动、标签、企业管理）；15 个列表；13 个详情。详情页的 id 取自 `tools/verify` 的 `.shots/ids.json` 缓存。

## 二 · 基线

### 2.1 包体积（源码字节，KB）

{cols: 34% 12% 14% 14% auto}

| 包 | 文件 | 源码 | 估算 | 限额 |
|---|---:|---:|---:|---|
| 主包 | 246 | 409.7 | 333.7 | 2048 · 用 20% |
| subpages/task（最大分包） | 122 | 318.2 | 276.5 | 2048 · 用 16% |
| subpages/content | 102 | 207.6 | 182.0 | 2048 |
| subpages/shop | 60 | 201.3 | 169.2 | 2048 |
| subpages/ip | 69 | 192.4 | 169.6 | 2048 |
| subpages/customer | 80 | 190.0 | 159.8 | 2048 |
| 其余 23 个分包 | — | 954.0 | — | 每个都不到 130KB |
| **合计** | | **2473.2** | **2100.9** | 20480 · 用 12% |

- 最大单文件是 `subpages/shop/shop-detail/index.js`（24.5KB）。没有大图片：本地资源只有 28 个 SVG 图标，图片都走 CDN。
- `lazyCodeLoading: requiredComponents` 已开启。`preloadRule` 为空。
- 主包里有 15 个目录只被分包引用，共约 142KB，其中 `services/` 76KB、`components/offline-*` 27KB。它们大多被多个分包共用，留在主包是对的（见第四节）。
- 有 20 个文件没有被任何地方引用（10KB），不会上传：17 个 manage 图标 SVG 已内联进 wxss，另有一个 `subpages/customer/components/grid-radio` 未使用。

### 2.2 运行时（摘录，完整 47 页见 `tools/perf/out/baseline.md`）

{cols: 18% 8% 8% 8% 13% 13% 14% auto}

| 页面 | 请求 | 串行 | 重复 | 加载 setData KB | 触底 setData KB | 网络完成 ms | 问题 |
|---|---:|---:|---:|---:|---:|---:|---|
| 首页 Tab | 12 | 3 | 3 | 114.7 | — | 563 | 员工卡两张图请求同一份统计；3 张活动卡各取一次同一个指引目录；完整企业对象（28KB）和活动对象（48KB）传给了视图层 |
| 客户 Tab | 1 | 1 | 0 | **207.8** | **536.5** | 1175 | 服务商列表把接口原始记录（list）和映射后的行（rows）都传给视图层，每次触底都整表重传 |
| 数据 Tab | 11 | 2 | 0 | 27.6 | — | 625 | 正常 |
| 任务首页 | 8 | 2 | 2 | 18.3 | — | 389 | 页面统计和折线组件各取一次「任务总数 / 今日新增」；类型和动态要等统计回来才发 |
| 设备列表 | 3 | 1 | 0 | **267.5** | — | 172 | 设备行带着原始 metadata 和解析后的副本，list 和 cards 两份都传 |
| 客户群列表 | 2 | 1 | 0 | 59.7 | 193.8 | 146 | 分页追加时整表重传（共用分页行为） |
| 素材列表 | 3 | 2 | 0 | 48.0 | 192.6 | 176 | 同上 |
| 门店号列表 | 2 | 1 | 0 | 70.2 | 174.5 | 647 | 同上；另有 13 张二维码原图，共 2.7MB |
| 任务列表 | 3 | 1 | 0 | 48.3 | 157.5 | 166 | 同上 |
| 标签列表 | 10 | 2 | 0 | 4.8 | — | 201 | 先取目录，再按目录并发取 9 次标签（接口不支持一次取多个目录） |
| 计划详情 | 5 | 3 | 0 | 53.2 | — | 304 | 计划 → 类型配置 → 子任务，链路由数据依赖决定 |
| **47 页合计** | **179** | 最深 3 | **5** | **1367.8** | **1570.1**（23 个可翻页的页面） | | firstRender 中位数 122ms |

- 图片：列表首屏图片都是 CDN 原图，没有缩略参数。商品列表 20 张共 6.8MB；单张最大的是一张 1170×2532 的 jpg（324KB），显示尺寸只有 90×70pt。
- CDN 能力已用请求核实：`*.bcebos.com` 支持 `@w_宽` 缩放（加 `,l_1` 不放大小图），但会把 png 转成 jpg、丢掉透明底，所以只用于 jpg；`?x-bce-process=` 无效。`*.aliyuncs.com`（OSS）支持 `?x-oss-process=image/resize,w_宽`，保留原格式。

### 2.3 与老 Taro 版对比（读源码；老版无构建产物）

老版 `/Users/neo/git/web-wework-connect-mobile_20260826` 没有 dist。构建依赖私有 git 仓库 `taro-base`，要凭据，所以没有构建，也没有包体积实测，下面都是读源码得出的。

{cols: 22% 39% auto}

| 项 | 老 Taro 版 | 新原生版（实测） |
|---|---|---|
| 冷启动链 | 先进 `main/index`，再 `redirectTo` 分包里的 Tab 壳。首批请求带空 token 必然 401，再依次登录：wx.login → UC 登录 → qy.login → CP 登录 → 员工 → 职位，然后重放。首页约 8 层串行 | Tab 壳在主包。登录单例，改后微信登录与企微登录并行：登录 → 员工（→ 职位）共 2–3 层，页面数据再 1–3 层 |
| 主包内容 | vendors 里打进了 react、redux、redux-logger（生产也开）、Taro 运行时和整个 taro-base；`app.tsx` 直接引入约 590KB 的 ECharts，另有一份拷贝，主包约 1.2MB 是 ECharts | 主包 410KB 源码，不含图表库（折线是 canvas 自绘组件 `components/line-chart`） |
| lazyCodeLoading / preloadRule | 都没有 | 已开按需注入；preloadRule 未配（见第四节） |
| 员工 / 企业信息 | `getStaffInfo` 不缓存，每个 Tab 和很多页面都重新取 `staffs.getList` | 登录时取一次，会话内复用 |
| Tab 切换 | 卸载后重挂，每次切换都重取全部数据 | 同样按 `wx:if` 卸载重挂、切回重取（见第四节）；从子页返回（onShow）时互联 Tab 60 秒内不重取；数据 Tab 内切看板不重复请求 |
| 首页 Tab | 管理员约 9 + 2N 个请求（N 为活动卡数），`table_data` 重复 2 次，每次加载都 PUT 一次头像 | 改后 9 个，无重复；头像只在变了时回写 |
| 数据 Tab | 管理员约 9 个，5 层串行（`h5visit_stat_instant` ×3 顺序取） | 11 个（看板更全），2 层 |
| 用户详情 | 约 22 个，useEffect 加 useDidShow 让整组请求跑两遍 | 7 个，2 层 |
| 任务详情 | 11 + 2N 个，5 个 `getSubTask` 依次 await，5 层 | 9 个，2 层（子任务并发） |
| 门店首页 / POI 首页 | 12 个 7 层 / 13 个 6 层（彼此独立的请求依次 await） | 8 个 1 层 / 8 个 2 层 |
| 分页追加 | 普遍是 `setList([...list, ...rows])` 整表重渲。部分列表把 JSX 节点存进 state；返回页面时会重复追加当前页 | 改后按 `list[i]` 路径只传新增行 |

## 三 · 优化与前后数字

每一项改完都用同一套脚本重量。只保留量得出收益的改动。

{cols: 4% 30% 36% auto}

| # | 改动 | 文件 | 前 → 后 |
|---|---|---|---|
| 1 | **分页追加只传新增行**：`list[i]` 路径 setData，不再 `concat` 后整表 setData。56 个列表共用这一处 | `behaviors/paged-list.js` | 触底一页的 setData：客户群 193.8 → 66.8KB，素材 192.6 → 64.6KB，门店号 174.5 → 63.9KB，任务 157.5 → 63.5KB，客户 93.3 → 32.5KB，门店 85.1 → 27.2KB，计划 / 商品 ≈44 → 15KB。23 个可翻页的页面合计 1570 → 375KB |
| 2 | **客户 Tab 服务商列表**：原始记录 `list` 设为纯数据字段（`pureDataPattern`），不进视图层；`rows` 按 `list.**` 观察增量映射，只传新行 | `components/tab-customer/seller-list` | 加载 207.8 → 27.3KB；触底 536.5 → 6.4KB |
| 3 | **设备列表**：`list` 设为纯数据字段；卡片只带 wxml 用到的 8 个字段，完整记录留在 `this.rows` 供操作用；翻页按路径追加 | `subpages/equipment/equipment-list` | 加载 267.5 → 12.4KB |
| 4 | **首页 Tab 精简视图数据**：企业只传 id、名称、简称；活动卡只传 id、名称、sellerId、指引目录、商城门店 | `components/tab-home` | 加载 114.7 → 40.8KB |
| 5 | **相同 GET 并发去重**：同一时刻 url、参数、头和 silent 都相同的 GET 只发一次。第一个调用方拿原响应，其余拿深拷贝；请求结束即移除，不做缓存 | `utils/request.js` | 首页 3 张活动卡取同一个指引目录 3 → 1 次；任务首页「总数 / 今日新增」与折线组件重复 2 → 0 |
| 6 | **首页员工卡**：两张图区间相同时共用一次统计（POST，不走去重） | `components/home-staff-card` | `fb/data` 2 → 1 次 |
| 7 | **任务首页并行**：自定义类型和动态不再等三项统计 | `subpages/task/index` | 串行 2 → 1 层；请求 8 → 6（含第 5 项）；网络完成 389 → 181ms（模拟器） |
| 8 | **登录并行**：`wx.login` 加 UC 登录，与 `qy.login` 加 CP 登录同时发（CP 登录只依赖 qy.login 的 code），合并方式不变 | `utils/login.js` | 登录链中位 1130 → 594 / 635ms（串行 1 组、并行 2 组，各 6 次，模拟器，生产接口；`tools/perf/out/login-*.json`） |
| 9 | **列表缩略图**：新增 `utils/thumb.wxs`；只改 9 个列表卡片的显示地址，预览和详情仍用原图 | 任务卡、计划卡、商品列表、素材卡、活动列表、交易列表、上下游卡、POI 卡、门店号列表 | 首屏图片（估算）：商品 6815 → 1254KB，门店号二维码 2723 → 364KB，计划 534 → 76KB，交易 489 → 111KB，活动 402 → 78KB，上下游 244 → 54KB，素材 234 → 42KB，任务 134 → 69KB，POI 110 → 62KB；合计约 11.7MB → 2.1MB |

试过但撤销：

- 设备列表封面加缩略图。封面原图正好 750 宽，经 CDN 重压后从 129KB 变成 140KB，没有收益。

合计：47 页加载期请求 179 → 175，重复 5 → 0。加载期 setData 1368 → 858KB（−37%），触底 1570 → 375KB（−76%）。主包源码 409.7 → 413.7KB（+4KB：`thumb.wxs`、去重逻辑和精简函数）。逐页数字见 `tools/perf/out/compare.md`。

### 回归

- `node tools/gen-app-json.mjs && node tools/check.mjs`：OK（28 个分包、183 页、1178 个文件）。
- 改动涉及的 `tools/verify` 场景已重跑，全部通过，明细见第五节。

## 四 · 遗留问题与建议

{cols: 26% auto}

| 问题 | 说明 / 建议 |
|---|---|
| 列表加载期仍传完整接口记录 | 客户群（60KB / 20 行）、任务（48KB）、素材（48KB）、门店号（70KB）的视图数据还是接口原始记录，带着大段 metadata。可以照第 2、3 项做法，各页把卡片字段映射出来，原始记录放纯数据字段。要逐页核对 wxml 用到的字段，工作量中等，收益每页 30–50KB。 |
| 首页 Tab 串行 3 层 | 企业 → 统计 / 活动 → 每张卡的伙伴和指引。卡片要等管理员身份确认后才挂载，这是业务依赖。可以先用登录会话里的职位把卡片骨架挂出来。 |
| 标签列表 1 + 9 请求 | 按目录逐个取标签，需要后端支持按多个目录一次查询。 |
| 计划详情串行 3 层 | 计划 → 类型配置 → 子任务。类型配置可以和计划并行取，回来后再决定子任务查询。 |
| preloadRule 未配 | 模拟器里分包是本地加载，量不出收益，这次没有加。建议真机上按访问频率给 Tab 壳配客户、门店、任务分包的 `network: "wifi"` 预下载，再在真机性能面板里看 `downloadPackage` 的耗时。 |
| 主包可下沉 | `components/offline-*`（27KB）只被门店号和设备两个分包用。下沉需要复制两份或改成分包异步化引用。主包离 2MB 还很远，收益小，暂不做。 |
| Tab 切换重挂 | 壳页用 `wx:if` 渲染当前 Tab，切走即卸载，切回重新请求（与老版相同）。可以改成 `hidden` 保活已访问的 Tab，配合下拉刷新和「60 秒过期」策略，切回不再请求。属于交互行为变化，需产品确认，这次没做。 |
| 真机数据 | 这里全是模拟器数据。上线前应在体验版用真机「性能面板 / 体验评分」复核首屏时间、setData 频率和图片体积。 |
| 未使用组件 | `subpages/customer/components/grid-radio` 没有引用（不上传），可以删除。 |

## 五 · 回归记录

改动后，用 `tools/verify` 重跑受影响的场景（只读护栏；日志在 `tools/perf/out/regress.log`）。

{cols: 10% 54% auto}

| 轮次 | 场景 | 结果 |
|---|---|---|
| r1 | shell（Tab 壳 · 首页 · 互联 · 数据 · 管理）、customerTab（客户 Tab 服务商 / 普通商户 / 企微好友 · 触底） | 全部 V4 通过 |
| r2 | customer-index、customer-list、clientele、user-detail | 4/4 V4（customer-index 第 1 次跳转后没有回到原页，引擎自动重跑后通过） |
| r3 | ip-all-list、equip-list、poi-list、shop-list、shop-index | 5/5 V4 |
| r4 | task-index、task-list、plan-list、plan-detail、stream-list、stream-index | 6/6 V4 |
| r5 | coupons-list、activitys-list-two、material-list、content-index | 4/4 V4 |
| r6 | transaction-new-list、product-list-new | 2/2 V4 |
| r7 | tag-list、business-center（商户列表共用分页行为）、shopall-list | 3/3 V4 |

另外单独核对了客户 Tab 服务商列表：加载 20 行，连续触底两次后 list 和 rows 都是 40、60 行，增量映射正确。`images.mjs` 抽到的缩略图都实际请求过，都能取到图片。

## 六 · 未测到的项

- **冷启动 appLaunch / evaluateScript / loadPackage**：模拟器里 reLaunch 不产生 evaluateScript 和 loadPackage 条目，分包也是本地加载。冷启动要重启项目，开发者工具 CLI 重启当天多次超时（端口要 5–8 分钟才开），所以 `runtime.js` 留了 `COLD=1` 模式但没有拿到稳定读数。这项应该在真机性能面板上测。
- **真实上传体积**：`cli preview --info-output` 要登录并生成预览，这次没用。表中「估算」列近似上传产物。
