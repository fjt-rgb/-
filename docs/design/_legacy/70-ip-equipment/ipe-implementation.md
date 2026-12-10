---
title: 门店号 · 设备 · 实施台账
subtitle: 34 页清单逐页核实 · 详写 28 页、排除 6 页（另记 3 个清单外注册页）· 重构后合并为 22 个原生页 · 难点集中在热区设计器与海报桌贴坐标
audience: internal
state: 草案
updated: 2026-12-09
sources: [docs/design/99-appendix/page-lists/mod-70-ip-equipment.txt, src/app.config.ts, src/pages/tool/index.tsx, src/subpages/ip/**, src/subpages/equipment/**, src/store/**, src/pages/subpackage/place/place-list/index.tsx, src/pages/subpackage/calendar/ip-template-edit/index.tsx, src/compon/add/template-tool/basic-information/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/pages/equipment/equipment-template-list, taro-base/utils/wx.ts]
---

> **一分钟读懂**
> **① 进度** —— 全部未开始；28 个可达页（需求来源）重构后合并为 **22 个原生页**（三个行选择页、三个模板列表、两个分组管理、两个"加入分组"选择页各并为一页）。
> **② 清单核实** —— 静态清单 34 页中：门店号 16 + 设备 12 可达；ip-event-list、ip-info、ip-tableTemplate-list、ip-tableTemplate-edit、equipment-template-list、equipment-template-edit 共 6 页不可达，列为排除项。
> **③ 先做什么** —— 先落 01 公共层（info-page、table、filter、选择页），再做分包单例 store、四个合并页（pick-list、template-list、catalog-list、member-picker），最后是热区设计器（L）。
> **④ 最大风险** —— movable-view 手柄交互、HTML 生成与 H5 端坐标一致性、服务端合成参数语义；源码缺陷不再取舍，按原型第六节直接修正。
> **⑤ 什么算完** —— 22 个原生页上线、28 页需求逐页按原型验收、原型第六节"重构后行为"全部落实，排除项不做，第五节待确认清零。
>
> 合同见 [ipe-architecture](ipe-architecture.md)，界面见 [ipe-prototype](ipe-prototype.md)。

## 一 · 页面清单与状态

{cols: 32% 15% 8% 7% 9% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| `/subpages/ip/index` | 门店号 | 是 | M | 未开始 | 保留 |
| `/subpages/ip/ip-all-list/index` | 门店号列表 | 是 | L | 未开始 | 保留 |
| `/subpages/ip/ip-detail/index` | 门店号详情 | 是 | L | 未开始 | 保留 |
| `/subpages/ip/ip-edit/index` | 创建门店号 | 是 | L | 未开始 | 保留 |
| `/subpages/ip/ip-group-list/index` | 门店号分组管理 | 是 | M | 未开始 | → `catalog-list`（kind=place） |
| `/subpages/ip/ip-group-select-list/index` | 选择门店号 | 是 | S | 未开始 | → `member-picker`（kind=place） |
| `/subpages/ip/ip-select-list/index` | 选择列表 | 是 | S | 未开始 | → `pick-list`（kind=pushApp/ipGroup） |
| `/subpages/ip/ip-template-list/index` | 门店号模板列表 | 是 | S | 未开始 | → `template-list`（type=SHOP_PAGE） |
| `/subpages/ip/ip-template-preview/index` | 门店号模板预览 | 是 | M | 未开始 | 保留 |
| `/subpages/ip/ip-template-edit/index` | 模板编辑 | 是 | M | 未开始 | 保留 |
| `/subpages/ip/ip-template-design/index` | 配置门店号页面 | 是 | L | 未开始 | 保留 |
| `/subpages/ip/ip-template-group-list/index` | 分组列表 | 是 | S | 未开始 | → `pick-list`（kind=templateGroup） |
| `/subpages/ip/ip-poster-list/index` | 海报模板列表 | 是 | S | 未开始 | → `template-list`（type=POSTER） |
| `/subpages/ip/ip-tableStickers-list/index` | 桌贴模板列表 | 是 | S | 未开始 | → `template-list`（type=TABLE_STICKERS） |
| `/subpages/ip/ip-tableStickers-preview/index` | 桌贴模板预览 | 是 | M | 未开始 | 保留；路由改小写 `table-sticker-preview` |
| `/subpages/ip/ip-tableStickers-edit/index` | 模板编辑（桌贴） | 是 | M | 未开始 | 保留；路由改小写 `table-sticker-edit` |
| `/subpages/equipment/index` | 设备（配置名「接龙」） | 是 | M | 未开始 | 保留 |
| `/subpages/equipment/equipment-list/index` | 设备列表 | 是 | M | 未开始 | 保留 |
| `/subpages/equipment/equipment-info/index` | 设备详情 | 是 | M | 未开始 | 保留；onLoad 解析 scene |
| `/subpages/equipment/equipment-edit/index` | 设备（新建） | 是 | M | 未开始 | 保留（仅新建） |
| `/subpages/equipment/inspection-template-list/index` | 巡检模板列表 | 是 | S | 未开始 | 保留 |
| `/subpages/equipment/inspection-template-edit/index` | 添加巡检模板 | 是 | S | 未开始 | 保留 |
| `/subpages/equipment/equipment-inspection/index` | 填写巡检 | 是 | S | 未开始 | 保留；目录统一小写 |
| `/subpages/equipment/equipment-inspection-record/index` | 设备检查记录 | 是 | S | 未开始 | 保留 |
| `/subpages/equipment/equipment-inspection-info/index` | 巡检记录 | 是 | S | 未开始 | 保留 |
| `/subpages/equipment/equipment-group-list/index` | 设备分组（配置名「内容库分组」） | 是 | M | 未开始 | → `catalog-list`（kind=device） |
| `/subpages/equipment/equipment-select-list/index` | 选择设备（配置名「任务列表」） | 是 | S | 未开始 | → `member-picker`（kind=device） |
| `/subpages/equipment/group-select-list/index` | 选择列表 | 是 | S | 未开始 | → `pick-list`（kind=deviceType/deviceGroup） |
| `/subpages/ip/ip-event-list/index` | （配置名「设备详情」） | 否 | — | 不重构 | 见四·排除项 |
| `/subpages/ip/ip-info/index` | 门店详情 | 否 | — | 不重构 | 见四·排除项 |
| `/subpages/ip/ip-tableTemplate-list/index` | 桌台模板列表 | 否 | — | 不重构 | 见四·排除项 |
| `/subpages/ip/ip-tableTemplate-edit/index` | 模板编辑（桌台） | 否 | — | 不重构 | 见四·排除项 |
| `/subpages/equipment/equipment-template-list/index` | 设备模板列表 | 否 | — | 不重构 | 见四·排除项 |
| `/subpages/equipment/equipment-template-edit/index` | 添加设备模板 | 否 | — | 不重构 | 见四·排除项 |

**重构后原生页（22）**：`subpages/ip/`（13）index · ip-all-list · ip-detail · ip-edit · catalog-list · member-picker · pick-list · template-list · ip-template-preview · ip-template-edit · ip-template-design · table-sticker-preview · table-sticker-edit；`subpages/equipment/`（9）index · equipment-list · equipment-info · equipment-edit · inspection-template-list · inspection-template-edit · equipment-inspection · equipment-inspection-record · equipment-inspection-info。四个合并页放 ip 分包，设备侧以 `kind=device` 跨分包打开（或各分包放一份同源组件页，二选一由实现定）。

## 二 · 组件依赖与原生替代

{cols: 28% 22% auto}

| 依赖 | 来源 | 原生替代 |
|---|---|---|
| redux `Ip/IpDesign/Catalogs/Contents` | src/store | 分包内 `ipStore.js` 单例：`state` + `subscribe(fn)` + 动作函数；页面 onLoad 订阅、onUnload 退订 |
| InfoPage | taro-base | 01 提供的 `info-page` 自定义组件（头卡 + 多 slot + 底部 tab + 头部功能按钮事件） |
| Table（批量勾选 + 底栏） | taro-base | 01 `card-table` 组件；或页面内 `editMode` + checkbox-group |
| Filter / CustomGridChecked / EchartsOptions | taro-base | 01 组件 |
| CustomEcharts | taro-base（ec-canvas） | 原生 `ec-canvas` |
| Trends | taro-base | 01 组件 |
| ContactPlugin / contactPlugin | taro-base 原生插件 | 直接使用 `/taro-base/contactPlugin` 原生组件（企微 open-data） |
| ImageUpload | taro-base | 01 `image-upload`（`wx.chooseMedia` + `wx.uploadFile` 到 `/sc/v1/sellers/{sellerId}/files`） |
| AtTabs / AtTabBar | taro-ui | 自建 tabs / 底部两项条 |
| AtFloatLayout / AtActionSheet / AtModal | taro-ui | 自建 popup / `wx.showActionSheet`（删除项红色需自建）/ 自建弹窗 |
| AtSwitch / AtSlider / AtTextarea / AtSearchBar / AtSwipeAction / AtCalendar | taro-ui | `switch` / `slider` / `textarea` / 自建搜索栏 / movable-view 左滑 / 自建日历 |
| MovableArea / MovableView | Taro 映射 | 原生 `movable-area` / `movable-view`（一一对应） |
| WelcomeModel / Welcome / IconSelectPicker | 本模块 | 本模块原生组件 `welcome-form`、`welcome-preview`、`icon-picker` |
| 三种模板列表 | 本模块 | 合并页 `template-list`（参数 type、iconField、选择/管理模式） |
| ip-select-list / ip-template-group-list / group-select-list | 本模块 | 合并页 `pick-list` |
| ip-group-list / equipment-group-list；ip-group-select-list / equipment-select-list | 本模块 | 合并页 `catalog-list`、`member-picker`（kind=place/device） |
| 服务端合成 | bc tools/picture | 照用；`wx.previewImage` 展示 |
| saveImageToPhotosAlbum | taro-base/utils/wx | `wx.downloadFile`（服务端合成图 URL）→ `wx.saveImageToPhotosAlbum`，拒绝授权 `wx.showModal` → `wx.openSetting` |

## 三 · 风险与难点

{cols: 22% 7% auto}

| 难点 | 级别 | 说明与重构处理 |
|---|---|---|
| 热区设计器手柄 | 高 | 每个热区 = 1 个主 movable-view + 7 个手柄 movable-view；手柄拖完要「重建一次」复位（源码卸载再挂载）。原生用 `wx:if` 切换实现；change 只认 `source==='touch'` 并防抖 |
| 坐标一致性 | 高 | 设计器 px ↔ 百分比以「屏宽−40」为基准，HTML 用 vw 并减 `yFix`；这是与 H5 端的数据契约，公式保持不变（实现可重写）。同一张背景在两种屏宽机型上回归 |
| HTML 生成 | 中 | 字符串模板含 `<script>`、`wx-open-launch-weapp`、`redirect(n)` 约定，由 H5 端解释；class/id 与约定保持不变，拼装代码可重写为纯函数并加单测 |
| 海报桌贴坐标 | 中 | 单位是原图像素；预览缩放分别用高（桌贴）和宽（前置页预览）；文字基线 `tableSize/1.2`；头像叠层常数 155/86/396 |
| 服务端合成 | 中 | 原：qrCode/头像 URL 做 https→http 替换 → 重构：统一 https 原址；`/bc/v1/tools/picture` items 语义（y 是否基线、CENTER 时 x 是否忽略、elementFontStyle）封装在 `composePicture()` 一处（**需后端确认**） |
| 保存相册 | 中 | 原：保存的是页面路径字符串，必失败 → 重构：`wx.downloadFile` 服务端合成图 → `saveImageToPhotosAlbum` |
| 设备小程序码 | 中 | 原：`unlimit` 传 query，扫码进入拿不到 id → 重构：传 `scene=<id>`，详情页 onLoad 解析 `options.scene`（scene ≤32 字符，id 超长时需后端给短码，**需后端确认**） |
| 巡检数据 | 中 | 原：详情判 `adnormity`、备注不提交、执行人读未写入字段、记录不分页、当前状态未排序 → 重构：按后端枚举 `normal/abnormity`；提交 remark；执行人读 `creator.name`；触底分页；`sort=createdTime,desc`（排序参数**需后端确认**） |
| 门店号数据 | 中 | 原：欢迎语未 parse、posterVo 用默认值、预览叠层读不存在的 configList、两动态卡共用 state、footprints `targetType=task_v2` → 重构：见原型第六节逐条修正（targetType 改 VINCI_SC_PLACE **需后端确认**） |
| 整对象 PUT | 中 | ip-detail 每次改一个字段都 PUT 整个 place（含 contactDTO 重建），连点会互相覆盖 → 重构：请求串行化，进行中加 loading mask |
| 回传机制 | 中 | 原：eventChannel、setBackInfo/getBackInfo、onShow 读全局三种并存 → 重构：统一 eventChannel；01 的选类型/选门店页需同步提供 eventChannel 接口 |
| 合并页调用方 | 中 | 四个合并页替换 10 个旧路由；外部入口（门店模块 shop-list → ip-all-list、素材 content-groupnrk-list → equipment-info 等）路由不变，仅模块内调用方改参数 |
| 01 公共组件 | 中 | info-page、card-table、filter、trends 依赖 01；01 未交付时本模块先自建同接口组件，交付后替换 |
| 未知枚举/格式 | 低 | places `status` 除 IDLE 外取值、统计 `month` 格式未见定义 → 未知状态原样显示；日期统一用一个格式化函数（**需后端确认**） |
| 目录大小写 | 低 | `equipment-Inspection`、`ip-tableStickers-*` → 路由与目录统一小写 |
| 占位数据 | 低 | 扫码类统计恒 0、设备类型数写死 10 → 类型数读真实列表；扫码类接口定前隐藏（五·U1） |

## 四 · 排除项

{cols: 34% auto}

| 页面 / 入口 | 理由 |
|---|---|
| `/subpages/ip/ip-event-list/index` | 唯一入口在 ip/index 被注释的「最新动态 查看全部」块内；页面本身是写死的假数据 |
| `/subpages/ip/ip-info/index` | 唯一入口在 `pages/subpackage/place/place-list` 的 ActionSheet；place-list 只作为 `redirectUrl` 参数传递，从未被 navigate，整条链不可达 |
| `/subpages/ip/ip-tableTemplate-list/index` | 入口两处均注释：ip/index 菜单「桌台模板管理」、ip-edit「桌台模板」选择项 |
| `/subpages/ip/ip-tableTemplate-edit/index` | 只能从 ip-tableTemplate-list 进入，随之不可达（其 WelcomeModel 与 ip-template-edit 版本完全相同，已在 2.10 覆盖） |
| `/subpages/equipment/equipment-template-list/index` | 设备首页「设备模板」入口注释；equipment-edit 的 `chooseTemplate('equipment')` 调用注释；页面只是包了 `taro-base/pages/equipment/equipment-template-list` |
| `/subpages/equipment/equipment-template-edit/index` | 只能从上页进入 |
| equipment-edit 的编辑分支（`id`） | 设备详情「编辑设备信息」已注释，编辑分支（`PUT /cc/v1/devices`）不可达；新建分支照写 |
| ip-group-list 的 `type=IpGroup&select=true` 选择用法 | 仅 store actions（editIpFormSelectGroupAction、selectGroupForIpDetailAction 等）调用，新版页面未调用 |
| ip-template-preview `from=data` 分支 | 无调用方 |
| ip/index 的「门店号类型」卡、「常用工具」卡、`menuList`「配置使用范围」「门店号类型管理」 | 源码注释 |
| ip-detail 中客户详情遗留（跟进记录浮层、建群浮层、自定义时间日历、员工浮层） | 状态初始为关且无打开入口（`quick` 参数无调用方） |
| 清单外注册页 `ip-history`、`defined-IPTag-list` | 无任何入口 |
| 清单外注册页 `ip-module-edit` | 只从 `pages/subpackage/calendar/ip-template-edit` 进入，归该模块核实 |
| redux `IpTableStickers` slice | 注册但无页面使用 |
| `clearH5AggregateConfigCache` | 调用被注释 |

## 五 · 待确认与规划

技术缺陷与接口核对已写入第三节"重构处理"，不在此列。

- [[待确认: U1 扫码次数/扫码人数/加好友人数/进群人数原为占位，接哪个统计接口——建议默认：接口定前隐藏]]
- [[待确认: U2 海报模板手机端是否可新建——建议默认：只选不建，隐藏「新增模板」，管理模式只读]]
- [[待确认: U3 异常扫描/扫码查询/管理日志等未实现入口去留——建议默认：三项保留并提示「开发中」，无动作入口隐藏]]
- [[规划: 实施顺序 ① ipStore + pick-list + template-list + catalog-list + member-picker ② ip/index、ip-all-list、ip-detail、ip-edit ③ 前置页模板预览/编辑 + 桌贴编辑预览 ④ 热区设计器 ⑤ 设备 9 页]]
