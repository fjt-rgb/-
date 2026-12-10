---
title: 门店号 架构
subtitle: 原生路由与组件 · 接口（sc places / contents / catalogs · bc tools/picture）· 热区与海报桌贴坐标模型 · 数据对象 · 存储 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/subpages/ip/**, src/store/Ip/**, src/store/IpDesign/**, src/store/Catalogs/**, src/store/Contents/**, taro-base/config/api.ts, taro-base/services/sc/place.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/footprints.ts, taro-base/services/bc/tools.ts, taro-base/services/upload.ts, taro-base/utils/wx.ts, docs/design/_legacy/70-ip-equipment/ipe-architecture.md, docs/design/_legacy/70-ip-equipment/ipe-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— `subpages/ip` 分包 13 个原生页；分组、加入分组、行选择三类逻辑做成主包组件，设备分包共用。
> **② 数据** —— 门店号 = `sc places`（metadata 里存 JSON 字符串）；三类模板 = `sc contents`（按 type 区分）；分组 = `sc catalogs`；成图 = `bc tools/picture`。
> **③ 两个坐标模型** —— 前置页热区以「画布宽 = 屏宽 − 40」为 100 的百分比（x、y、宽、高都除以宽，H5 端用 vw）；海报 / 桌贴用背景原图像素。
> **④ 约束** —— 入口仅管理员；页面回传统一 eventChannel；分包单例 store 替代 redux。

## 一 · 原生路由与组件

{cols: 34% 10% auto}

| 原生页 | 包 | 原页面 |
|---|---|---|
| `subpages/ip/index` | ip 分包 | `subpages/ip/index` |
| `subpages/ip/ip-all-list` | ip 分包 | `subpages/ip/ip-all-list/index` |
| `subpages/ip/ip-detail` | ip 分包 | `subpages/ip/ip-detail/index` |
| `subpages/ip/ip-edit` | ip 分包 | `subpages/ip/ip-edit/index` |
| `subpages/ip/catalog-list?kind=place` | ip 分包 | `ip-group-list`（一级 + 二级） |
| `subpages/ip/member-picker?kind=place` | ip 分包 | `ip-group-select-list` |
| `subpages/ip/pick-list?kind=pushApp｜placeGroup｜templateGroup` | ip 分包 | `ip-select-list`、`ip-template-group-list` |
| `subpages/ip/template-list?type=SHOP_PAGE｜POSTER｜TABLE_STICKERS&mode=manage｜select` | ip 分包 | `ip-template-list`、`ip-poster-list`、`ip-tableStickers-list` |
| `subpages/ip/ip-template-preview` | ip 分包 | 同名 |
| `subpages/ip/ip-template-edit` | ip 分包 | 同名 |
| `subpages/ip/ip-template-design` | ip 分包 | 同名 |
| `subpages/ip/table-sticker-preview` | ip 分包 | `ip-tableStickers-preview` |
| `subpages/ip/table-sticker-edit` | ip 分包 | `ip-tableStickers-edit` |

{cols: 30% auto}

| 组件 | 职责 |
|---|---|
| `info-page`（公共） | 头卡 + 页内底部 Tab + 头部「+」事件 |
| `catalog-list` / `member-picker` / `pick-list`（主包，门店号与设备共用） | 分组增删改与组内成员；逐条加入 / 移出；行单选回传。`kind` 决定数据源与卡片模板 |
| `ip-card` | 门店号卡片（码图、状态、门店、客服、标签、code、操作），列表 / 分组 / 选择页共用 |
| `welcome-form` | 欢迎语表单（创建门店号、模板编辑共用），`bind:change` 回传整份表单 |
| `welcome-preview` | 欢迎语聊天气泡预览 |
| `icon-picker` | 模板图标面板 |
| `hot-area` | 设计器里的单个热区：主 `movable-view` + 7 个手柄 `movable-view`，手柄松手后 `wx:if` 重建复位 |
| `sticker-preview` | 海报 / 桌贴预览叠层（按缩放比画二维码与桌台号） |

## 二 · 接口

服务前缀：sc=`/sc/v1`、bc=`/bc/v1`；`{sellerId}` 由请求层替换。

{cols: 9% 40% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `sc /sellers/{sellerId}/places?types=DESK,SINGLE｜CHANNEL&catalogId&shopId&keyword&sort&pageNum&pageSize` | 门店号 / 渠道码列表与总数 |
| GET | `sc /sellers/{sellerId}/places/{id}` | 详情、编辑回填 |
| POST / PUT | `sc /sellers/{sellerId}/places[/{id}]` | 新建、修改（详情即改、开关加好友、批量标签 / 模板、分组移入移出） |
| DELETE | `sc /sellers/{sellerId}/places/{id}` | 删除、回收 |
| GET | `sc /sellers/{sellerId}/preh5config/get`、`/set?open=` | 加好友总开关读写 |
| POST | `sc /sellers/{id}/vinci_seller_shop_count_stat/statistics` `{startDate,endDate,dateType:7,corpId}` | 新增门店趋势（`data` 为 JSON 字符串 `[{month,shopcount,totalshopcount}]`） |
| GET | `sc /sellers/{id}?append=wx_cp_statistics` | 累计引流客户 |
| GET | `sc /sellers/{sellerId}/footprints?type=LOG&targetType&targetId` | 动态 |
| GET / POST / PUT / DELETE | `sc /sellers/{sellerId}/contents[/{id}]?type=SHOP_PAGE｜POSTER｜TABLE_STICKERS&status&titleLike` | 三类模板列表、详情、发布、启停、删除 |
| GET / POST / PUT / DELETE | `sc /sellers/{sellerId}/catalogs[/{id}]?type=TABLE｜SHOP_PAGE` | 门店号分组、模板分组 |
| GET | `sc /sellers/{sellerId}/staffs?nickName=` | 客服员工信息（存 customerService） |
| POST | `bc /tools/picture {backgroundUrl, items[]}` | 服务端合成海报背景 / 桌贴码，返回图片 URL（D7） |
| POST | `sc /sellers/{sellerId}/files` | 背景图、热区图、欢迎语图片上传 |

## 三 · 坐标模型

### 前置页热区（设计器 ↔ H5）

{cols: 26% auto}

| 项 | 公式 / 取值 |
|---|---|
| 画布宽 | `windowWidth − 40` |
| 可拖区高 | `safeArea.height + statusBarHeight − 38 − 15 − 43` |
| 百分比 | x%、y%、w%、h% 都 = 值 / 画布宽 × 100，保留 4 位（y 也除以宽，H5 端单位 vw） |
| 新热区 | 150×150，水平、垂直居中；名「热区 N」，type `none`；二维码热区名「加好友」，type `qrcode`，强制正方形 |
| type | `none` · `qrcode` · `quickOrder` · `mp`（原始 ID + 路径）· `link` · `welcome` · `weChatStore`（按 none 输出） |
| H5 片段 | 每页 `div.page.item[data-showType=1 非好友 / 2 好友]`，背景高 = 原图高 / 原图宽 × 100vw；热区 `top:(y% − yFix)vw; left:x%vw; width:w%vw`；`yFix` 补偿设计器里背景垂直居中的偏移 |
| 约定 | class、`redirect(n)`、`wx-open-launch-weapp` 与 H5 端的约定保持不变；拼装写成纯函数 `buildPageHtml(config)` 并加单测 |

### 海报 / 桌贴（contents.body JSON，单位：背景原图像素）

{cols: 26% auto}

| 字段 | 含义 |
|---|---|
| `backgroundUrl` | 背景图 |
| `qrCodeX` `qrCodeY` `qrCodeW` `qrCodeH` | 二维码左上角与宽高（编辑时宽高相等，上传背景后默认 150） |
| `tableX` `tableY` `tableSize` | 桌台号文字位置与字号 |
| `tableXelementLayoutType` | `ABSOLUTELY` 绝对定位 / `CENTER` 水平居中（忽略 tableX） |
| `fontColor` | `BLACK` / `RED` / `WHITE` → rgb(0,0,0) / (236,94,85) / (255,255,255)；兼容旧拼写 `fonttColor` |
| `imgScale` / `scale` | 发布时计算：原图宽 / 320；qrCodeW / imgScale / 100 |
| 预览缩放 | 桌贴 `s = 渲染高 / 原图高`；前置页预览 `s = 渲染宽 / 原图宽` |
| 合成元素 | 文字（sn 1002）`fontSize = round(tableSize/1.2)`，`y = tableY + round(tableSize/1.2)`（基线）；桌贴码再加 1001 二维码与 1004 头像（`k = qrCodeW/396`，头像位于 qrCode + 155k，边长 86k） |
| 默认样式 | 海报：二维码 (225,618) 300×300、白字、居中；桌贴：二维码 (1185,422) 434×434、桌台号 (230,700) 字号 165、黑字、绝对定位 |

## 四 · 数据对象与存储

{cols: 20% auto}

| 对象 | 关键字段 |
|---|---|
| Place | `id name type(DESK｜SINGLE｜CHANNEL) status(IDLE=正常) shop{id,name} owners tags[] catalog{id,name} metadata{preQrCode qrCode posterQrCode qrCodeAvatar contact_id staffWxUserid contact customerService poster tableStickers wx_table_content_id}` |
| contactDTO | `aggregateH5Valid preH5Valid skipRelate`（0/1）、`pushApp`（0 链接 / 1 小程序 / 2 不推送）、`preFilter{openFilter,filterUserIds[]}`、`posterVo`、`welMsg{content, attachments[]}` |
| welMsg.attachments[0] | 主卡片：`type(link｜platformWeapp) link linkExpire(分钟) appId originalId path noticeType(0 发送 / 1 不发) linkTrackConfig{urlTitle,urlDesc,urlPic}` |
| SHOP_PAGE 模板 | `title catalogs[] status(PUBLISHED｜UNPUBLISHED) body{json, html} metadata{welcomeModel YipTemplateIconUrl YipDesignConfig{friendConfig,strangerConfig}}` |
| POSTER / TABLE_STICKERS 模板 | `title status metadata{icon,iconUrl} body`（坐标 JSON） |

{cols: 26% auto}

| 存储 | 内容 |
|---|---|
| 分包单例 `ipStore` | 总开关状态、门店号分组、三类模板缓存、设计器 `{currentPage, friendConfig, strangerConfig}`；页面 onLoad 订阅、onUnload 退订 |
| eventChannel 事件 | `pick`（行选择 / 模板选择回传）、`memberChange`（加入 / 移出分组）、`tags`、`staff`、`shop`、`attachment` |
| 本地缓存 | 不新增；表单状态留在页面 data |

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 职位 | 入口分组仅 `ADMIN`；门店列表的「门店号」入口同样只给管理员 |
| 企业微信 | 员工选择、客服姓名展示（open-data 插件）只在企业微信内可用 |
| 相册 | 保存门店码需 `scope.writePhotosAlbum`，拒绝后 `wx.openSetting` |
| movable-view | 拖动只认 `source==='touch'`；设计器尺寸依赖 `safeArea`、`statusBarHeight` |
| 转发 | 门店码「转发到聊天」需详情页实现 `onShareAppMessage` |

## 六 · 原页面去向

{cols: 36% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `subpages/ip/index` | 重构 | `index` |
| `subpages/ip/ip-all-list/index` | 重构 | `ip-all-list` |
| `subpages/ip/ip-detail/index` | 重构 | `ip-detail`（客户详情遗留浮层不重构） |
| `subpages/ip/ip-edit/index` | 重构 | `ip-edit` |
| `subpages/ip/ip-group-list/index` | 合并 | `catalog-list?kind=place` |
| `subpages/ip/ip-group-select-list/index` | 合并 | `member-picker?kind=place` |
| `subpages/ip/ip-select-list/index` | 合并 | `pick-list?kind=pushApp｜placeGroup` |
| `subpages/ip/ip-template-group-list/index` | 合并 | `pick-list?kind=templateGroup` |
| `subpages/ip/ip-template-list/index` | 合并 | `template-list?type=SHOP_PAGE` |
| `subpages/ip/ip-poster-list/index` | 合并 | `template-list?type=POSTER` |
| `subpages/ip/ip-tableStickers-list/index` | 合并 | `template-list?type=TABLE_STICKERS` |
| `subpages/ip/ip-template-preview/index` | 重构 | `ip-template-preview`（`from=data` 分支无调用方，不做） |
| `subpages/ip/ip-template-edit/index` | 重构 | `ip-template-edit` |
| `subpages/ip/ip-template-design/index` | 重构 | `ip-template-design` |
| `subpages/ip/ip-tableStickers-preview/index` | 重构 | `table-sticker-preview` |
| `subpages/ip/ip-tableStickers-edit/index` | 重构 | `table-sticker-edit` |
| `subpages/ip/ip-event-list/index` | 不重构 | 唯一入口已注释，页面是写死假数据 |
| `subpages/ip/ip-info/index` | 不重构 | 入口链路不可达 |
| `subpages/ip/ip-tableTemplate-list/index`、`ip-tableTemplate-edit/index` | 不重构 | 入口均已注释（桌台模板） |
| `subpages/ip/ip-history/index`、`defined-IPTag-list/index`（清单外注册） | 不重构 | 无入口 |
| `subpages/ip/ip-module-edit/index`（清单外注册） | 不重构 | 唯一入口 `calendar/ip-template-edit` 无任何页面跳入，整条链不可达 |
| redux `IpTableStickers`、`clearH5AggregateConfigCache` | 不重构 | 注册未用 / 调用已注释 |
