---
title: 门店号 · 设备 · 架构
subtitle: 页面合同 · 接口（sc places / sc contents / sc catalogs / bc tools / cc device(s) / cc scannerdevice / xc miniapps）· 前置页热区模型与海报桌贴坐标模型 · redux 四个 slice
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/tool/index.tsx, src/subpages/ip/index.tsx, src/subpages/ip/ip-all-list/index.tsx, src/subpages/ip/ip-detail/index.tsx, src/subpages/ip/ip-detail/Components/Welcome/index.tsx, src/subpages/ip/ip-edit/index.tsx, src/subpages/ip/ip-edit/consts.ts, src/subpages/ip/ip-group-list/index.tsx, src/subpages/ip/ip-group-select-list/index.tsx, src/subpages/ip/ip-select-list/index.tsx, src/subpages/ip/ip-template-list/*, src/subpages/ip/ip-template-edit/**, src/subpages/ip/ip-template-design/**, src/subpages/ip/ip-template-preview/*, src/subpages/ip/ip-template-group-list/index.tsx, src/subpages/ip/ip-poster-list/*, src/subpages/ip/ip-tableStickers-list/*, src/subpages/ip/ip-tableStickers-preview/*, src/subpages/ip/ip-tableStickers-edit/**, src/subpages/ip/utils/*, src/store/reducers.ts, src/store/Ip/**, src/store/IpDesign/**, src/store/IpTableStickers/**, src/store/Catalogs/**, src/store/Contents/**, src/subpages/equipment/**, src/constants/typeList.ts, taro-base/config/api.ts, taro-base/services/request-base.ts, taro-base/services/sc/place.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/catalogs.ts, taro-base/services/sc/footprints.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/shop.ts, taro-base/services/bc/tools.ts, taro-base/services/cc/device.ts, taro-base/services/cc/devices.ts, taro-base/services/cc/scannerDevice.ts, taro-base/services/cc/scannerdevices.ts, taro-base/services/xc/miniapps.ts, taro-base/services/upload.ts, taro-base/utils/wx.ts, taro-base/utils/seller.ts, taro-base/compon/list/select-type-list/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— `subpages/ip` 16 个新版可达页 + `subpages/equipment` 12 个；公共组件与选择页归 01，标签/员工/门店选择页归各自模块。
> **② 数据** —— 门店号 = `sc places`（metadata 里存 JSON 字符串：contact、poster、tableStickers、customerService 等）；所有模板 = `sc contents`（按 type 区分）；分组 = `sc catalogs`；设备 = `cc device(s)`；巡检记录 = `cc scannerdevice`。
> **③ 两个坐标模型** —— 前置页热区：屏幕 px + 以「画布宽 = 屏宽−40」为 100 的百分比（x、y、宽、高都以画布**宽**为基准）。海报/桌贴：**背景原图像素**坐标，预览时乘「渲染高/原图高」。
> **④ 成图** —— 不在端上画：`POST /bc/v1/tools/picture {backgroundUrl, items[]}` 返回图片 URL；保存走 `getImageInfo → saveImageToPhotosAlbum`。
> **⑤ 硬约束** —— 入口仅 ADMIN；原页面间回传混用 eventChannel 与 `setBackInfo/getBackInfo`，重构统一 eventChannel；redux 只服务门店号页，重构改为分包内单例 store；28 个可达页重构后合并为 22 个原生页。

## 一 · 定义与边界

{cols: 22% auto}

| 项 | 内容 |
|---|---|
| **门店号（IP / place）** | 后端 `places`，`type`：`DESK`（新建门店号固定）、`SINGLE`、`CHANNEL`（渠道码）。门店号列表取 `types=DESK,SINGLE`，渠道码取 `types=CHANNEL` |
| **门店号模板（前置 H5 页）** | `contents.type = SHOP_PAGE`（`transformPcToMpMap.ipTemplateType`），含好友页/非好友页两张设计 + 欢迎语模板 |
| **海报模板 / 桌贴模板** | `contents.type = POSTER` / `TABLE_STICKERS`，body 为 JSON 坐标配置 |
| **桌台模板** | `contents.type = TEMPLATE_INFO`，入口已注释，见台账排除项 |
| **门店号分组** | `catalogs.type = TABLE`；模板分组 `catalogs.type = SHOP_PAGE` |
| **设备** | `cc device`；设备类型 = 7 个固定类型（`EQUIPMENT_TEA_MAKER` 等，前端常量）+ `contents.type = EQUIPMENT_TEMPLATE_TYPE` |
| **巡检模板** | `contents.type = INSPECTION_TEMPLATE`，`metadata.inspectionList = JSON[{name}]` |
| **巡检记录** | `cc scannerdevice`，`metadata.additionalProp1 = JSON[{name,status:boolean}]` |
| **设备分组** | `catalogs.type = EQUIPMENT_GROU_MANAGE`（原文拼写如此） |
| **不含** | 渠道码的独立管理（只复用列表/详情）、门店号标签管理页本身、PC 端模板设计 |

## 二 · 全景图

```mermaid
flowchart LR
  tool[管理页 newList] --> ipIndex[ip/index]
  tool --> eqIndex[equipment/index]
  ipIndex -->|code=preQrCode/qrCode| allList[ip-all-list]
  ipIndex -->|from=index| ipEdit[ip-edit]
  ipIndex --> groupList[ip-group-list type=TABLE]
  ipIndex --> tplList[ip-template-list]
  ipIndex --> stkList[ip-tableStickers-list]
  allList --> detail[ip-detail]
  allList --> ipEdit
  allList -->|批量模板 isSelectIp| tplList
  groupList -->|pid| groupList
  groupList --> groupSel[ip-group-select-list]
  groupList --> detail
  detail -->|isSelectIp| tplList
  detail -->|isSelectIp| posterList[ip-poster-list]
  detail -->|isSelectIp| stkList
  detail -->|choose pushApp| ipSel[ip-select-list]
  ipEdit --> tplList
  ipEdit --> posterList
  ipEdit --> stkList
  ipEdit --> ipSel
  tplList --> tplPrev[ip-template-preview]
  tplList -->|新增| tplEdit[ip-template-edit]
  tplPrev --> tplEdit
  tplEdit --> tplGroup[ip-template-group-list]
  tplEdit --> design[ip-template-design]
  stkList --> stkPrev[ip-tableStickers-preview]
  stkList -->|新增| stkEdit[ip-tableStickers-edit]
  posterList -->|新增| stkEdit
  stkPrev --> stkEdit
  eqIndex --> eqList[equipment-list]
  eqIndex -->|select-type-list| eqEdit[equipment-edit]
  eqIndex --> eqGroup[equipment-group-list]
  eqIndex --> inspTpl[inspection-template-list]
  eqList --> eqInfo[equipment-info]
  eqList --> insp[equipment-inspection]
  eqList -->|select-type-list| eqEdit
  eqEdit --> grpSel[group-select-list]
  eqGroup -->|pid| eqGroup
  eqGroup --> eqSel[equipment-select-list]
  eqGroup --> eqInfo
  eqInfo --> insp
  eqInfo --> rec[equipment-inspection-record]
  rec --> recInfo[equipment-inspection-info]
  eqInfo --> recInfo
  inspTpl --> inspEdit[inspection-template-edit]
```

## 三 · 组成

### 3.1 页面表

{cols: 25% 11% 22% 20% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `/subpages/ip/index` | 门店号（自定义导航） | 门店号/渠道码总览 + 管理菜单 + 全局开关 | — | InfoPage、EchartsOptions、CustomEcharts、Trends、AtSwitch、AtCalendar |
| `/subpages/ip/ip-all-list/index` | 门店号列表 | 列表、筛选、批量、单条操作 | `code`(preQrCode\|qrCode)、`shopId`、`redirectUrl`(未用)、`from` | Filter、Table、CustomGridChecked、ContactPlugin、AtActionSheet |
| `/subpages/ip/ip-detail/index` | 门店号详情（自定义） | 展示 + 管理 Tab 即改即存 | `id`、`code` | AtTabBar、AtTabs、Welcome、Trends、ContactPlugin、AtFloatLayout |
| `/subpages/ip/ip-edit/index` | 创建/编辑门店号（自定义） | 表单，提交 place | `id`、`from`(index\|list) | AtTabs、AtTextarea、AtSwitch、ContactPlugin、BottomBtnGroup |
| `/subpages/ip/ip-group-list/index` | 门店号分组（动态标题） | 一级：分组列表；二级（pid）：组内门店号 | `type`(TABLE\|IpGroup)、`pid`、`level`、`select`、`selectedIds`、`name` | AtModal、AtActionSheet、DocHeader |
| `/subpages/ip/ip-group-select-list/index` | 选择门店号（自定义） | 逐条「加门店号/已添加」 | `type`；eventChannel `openShopSelectList` | AtSearchBar、AtActionSheet |
| `/subpages/ip/ip-select-list/index` | 选择列表 | 选 pushApp（3 项常量）或门店号分组 | `checkItemId`、`checkItemType`(pushApp\|group) | — |
| `/subpages/ip/ip-template-list/index` | 门店号模板列表 | 按分组列模板；管理/选择两模式 | `isSelectIp`、`selectId` | Filter、BottomBtnGroup |
| `/subpages/ip/ip-template-preview/index` | 门店号模板预览（自定义） | 预览两张页 + 启停 | `id`、`from`(id\|data)、`type` | AtTabs、AtActionSheet |
| `/subpages/ip/ip-template-edit/index` | 模板编辑（自定义） | 名称/图标/分组/背景/欢迎语，发布 | `id`、`templateId`、`mode`、`type` | AtTabs、ImageUpload、IconSelectPicker、WelcomeModel、BottomBtnGroup |
| `/subpages/ip/ip-template-design/index` | 配置门店号页面（自定义） | 热区设计器 | 读 redux `IpDesign.currentDesignType` | MovableArea/MovableView、Header、FooterTools、FooterToolsOperations、HotAreaSettingPicker、HotAreaSettingSizePicker |
| `/subpages/ip/ip-template-group-list/index` | 分组列表 | 选模板分组 | `checkItemId` | — |
| `/subpages/ip/ip-poster-list/index` | 海报模板列表 | 选海报 | `isSelectIp`、`selectId` | Filter、BottomBtnGroup |
| `/subpages/ip/ip-tableStickers-list/index` | 桌贴模板列表 | 管理/选择桌贴 | `isSelectIp`、`selectId` | Filter、BottomBtnGroup |
| `/subpages/ip/ip-tableStickers-preview/index` | 门店号模板预览（自定义） | 桌贴预览 + 删除 | `id` | AtTabs、AtActionSheet |
| `/subpages/ip/ip-tableStickers-edit/index` | 模板编辑（自定义） | 桌贴坐标编辑 | `id` | AtSlider、ImageUpload、IconSelectPicker |
| `/subpages/equipment/index` | 接龙（标题沿用错文案，自定义导航） | 设备总览 + 管理菜单 | — | InfoPage、Trends、LookBtn |
| `/subpages/equipment/equipment-list/index` | 设备列表 | 列表/筛选/批量 | `shopId`、`type`、`from` | Filter、Table、CustomGridChecked、EchartsOptions |
| `/subpages/equipment/equipment-info/index` | 设备详情（自定义） | 状态、动态、标签、巡检统计、设备码 | `id`、`shopId` | AtFloatLayout、AtActionSheet、contactPlugin |
| `/subpages/equipment/equipment-edit/index` | 设备（自定义） | 新建设备 | `type`、`shopId`、`from`、`id`(编辑分支不可达) | AtTabs、ImageUpload、BottomBtnGroup |
| `/subpages/equipment/inspection-template-list/index` | 巡检模板列表 | 管理/选择巡检模板 | `choose`、`checkItemId` | Filter、BottomBtnGroup |
| `/subpages/equipment/inspection-template-edit/index` | 添加巡检模板 | 名称 + 巡检项 | `id`、`copy` | AtSwipeAction |
| `/subpages/equipment/equipment-inspection/index` | 填写巡检 | 勾选提交 | `id`(设备) | — |
| `/subpages/equipment/equipment-inspection-record/index` | 设备检查记录 | 时间轴 | `id`、`shopId` | ContactPlugin |
| `/subpages/equipment/equipment-inspection-info/index` | 巡检记录 | 单条记录 | `id`(记录) | AtCard |
| `/subpages/equipment/equipment-group-list/index` | 内容库分组（动态标题「设备分组」） | 同 ip-group-list 结构 | `type`、`pid`、`level`、`select`、`name` | AtModal、AtActionSheet、DocHeader |
| `/subpages/equipment/equipment-select-list/index` | 任务列表（自定义，页头「选择设备」） | 逐条加入分组 | `mode`、`type`；eventChannel `openShopSelectList` | AtSearchBar、AtActionSheet |
| `/subpages/equipment/group-select-list/index` | 选择列表 | 选设备类型（`type=type`）或设备分组（`type=group`） | `checkItemId`、`checkItemType`、`type` | — |

### 3.2 组件表

{cols: 28% 26% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| InfoPage | taro-base/components | 首页式「头卡 + 底部 Tab」容器，Tab 可带头部「+」功能按钮（`functionPath.click`） |
| Table | taro-base/components | 卡片列表 + 「批量操作」勾选 + 底部动作栏（`FooterOptions`、`footerCheckedList`） |
| Filter | taro-base/components | 搜索 + 排序 |
| CustomGridChecked + EchartsOptions | taro-base/components | 分组标签宫格单选（`gardValue`）；EchartsOptions 也做「近7天/近30天/自定义」标签 |
| CustomEcharts | taro-base/components（ec-canvas） | 门店新增折线图 |
| Trends | taro-base/components | 动态时间线 |
| ContactPlugin / `contactPlugin` | taro-base（企微 open-data 插件） | 显示员工名 |
| ImageUpload | taro-base/components | 选图 + 上传（`/sc/v1/sellers/{sellerId}/files`） |
| BottomBtnGroup | src/components | 底部主按钮 |
| Welcome | ip-detail/Components | 欢迎语聊天气泡预览（text/image/link/miniprogram/platformWeapp） |
| WelcomeModel | ip-template-edit/welcomeModel（tableTemplate-edit 有同名副本） | 欢迎语模板表单 |
| IconSelectPicker | ip-template-edit / ip-tableStickers-edit 各一份 | 从 `icons`（腾讯 oa svg 列表）选模板图标 |
| Header / FooterTools / FooterToolsOperations / HotAreaSettingPicker / HotAreaSettingSizePicker | ip-template-design | 设计器的顶栏、底部工具、热区操作条、热区属性面板、尺寸微调面板 |

## 四 · 运转

### 4.1 新建门店号（ip-edit → submitIpFormAction）

{cols: 8% auto}

| 步 | 动作 |
|---|---|
| 1 | 进入：`contents.getAll(type=TEMPLATE_INFO, PUBLISHED)`（桌台模板，仅缓存）、`shop.getAll` 门店列表、redux 拉 `ipTemplates`（SHOP_PAGE）、`ipCatalogs`（TABLE）、`posterContents`、`tableStickersContents`；有 `id` 时 `GET /places/{id}` 回填 `ipEditForm` |
| 2 | 选门店号模板 → ip-template-list（选择模式）→ `selectIp` → `currentIpTemplateId` + 用模板 `metadata.welcomeModel` 回填欢迎语字段 |
| 3 | 关联门店 → `/compon/shop-select?select=checkbox&backInfo=true`；返回在 onShow 读 `getBackInfo("selectShopList")[0]` 写 `couponCode` |
| 4 | 员工 → `wx.qy.selectEnterpriseContact(multi)` 取 `userList[0].id` 作 `owners` |
| 5 | 保存校验顺序：名称 → 关联门店 → 员工 → 欢迎语标题 → link 类型需链接 |
| 6 | 组装：`poster`、`tableStickers` 由**默认常量** billDefault/tableDefalut 的 posterVo 生成（见 4.4）；`staffs.getList(nickName=owner)` 得 `customerService`；组 `contactDTO`（见 5.2） |
| 7 | `POST /places`（或 `PUT /places/{id}`）→ code=0 toast → 300ms 后：`from=index` 则 `redirectTo ip-all-list?code=preQrCode&from=index`，否则 `navigateBack` |

### 4.2 门店号详情即改（ip-detail）

每次切换开关/选择：`place.put({...formDataInfo, contactDTO: {...contactInfo, <字段>}})` → hideLoading → toast「修改成功」→ 重新 `GET /places/{id}`。`contactInfo = JSON.parse(metadata.contact || metadata.contactDerived)`。
- 微信门店号开关 `aggregateH5Valid` 0/1；必须加好友 `preH5Valid` 0/1；是否展示跳过 `skipRelate` 0/1；备用员工 `preFilter.openFilter`（关时清空 filterUserIds）；
- 门店号模板：写 `metadata.wx_table_content_id` 并把模板欢迎语转成 `contactDTO.welMsg`；
- 海报模板：先 `POST /bc/v1/tools/picture` 合成背景，写 `contactDTO.posterVo.background`，再 PUT；
- 桌贴模板：只写 `metadata.tableStickers`；
- 小程序卡片推送 `pushApp` 0 推送链接 / 1 推送小程序 / 2 不推送；标签：`tags[]`（每个带 `metadata.code=IP_TAG`）；切换客服：员工页回传 → 写 `owners`、`metadata.customerService`、`metadata.staffWxUserid`。

### 4.3 前置页模板设计与发布

{cols: 8% auto}

| 步 | 动作 |
|---|---|
| 1 | ip-template-list onShow：`dispatch IpDesign/clear` |
| 2 | ip-template-edit：有 id 则 `GET /contents/{id}`，`initDesignConfig` 从 `metadata.YipDesignConfig` 解析 friendConfig/strangerConfig 写入 redux |
| 3 | 每张页先上传背景（ImageUpload）→ `IpDesign/update{Friend,Stranger}Config.backgroundImage` |
| 4 | 「前往设置」`designAction(type)`：两张背景都必须已上传，否则 toast；设 `currentDesignType` → navigateTo ip-template-design |
| 5 | 设计器加载：非好友页且无热区时自动加一个「加好友」二维码热区；`getImageInfo` 写背景原图宽高；把百分比换回 px |
| 6 | 拖动/手柄/面板修改 → redux；顶部「×」= `saveDesignConfig` → navigateBack（无单独保存，改动已在 redux） |
| 7 | 发布 `publishDesignAction`：校验两背景、模板名、欢迎语模板、欢迎语标题、link 必填 → 生成 friend + stranger 两段 HTML → `PUT /contents/{id}`（toast 后 back 1）或 `POST /contents`（back 2）→ `IpDesign/clear` |

### 4.4 海报 / 桌贴坐标模型与成图

**桌贴/海报配置（contents.body JSON）**

{cols: 24% auto}

| 字段 | 含义（单位：背景原图像素） |
|---|---|
| `backgroundUrl` | 背景图 |
| `qrCodeX` `qrCodeY` | 二维码左上角 |
| `qrCodeW` `qrCodeH` | 二维码宽高（编辑页始终相等，默认上传后 150） |
| `tableX` `tableY` | 桌台号文字左上角（预览用） |
| `tableSize` | 字号（px，原图尺度） |
| `tableXelementLayoutType` | `ABSOLUTELY` 绝对定位 / `CENTER` 水平居中（隐藏 tableX） |
| `fontColor` | `BLACK` / `RED` / `WHITE`（映射 rgb 0,0,0 / 236,94,85 / 255,255,255；旧数据有拼写 `fonttColor` 兼容） |
| `imgScale` | 提交时计算 = 原图宽 / 320 |
| `scale` | 提交时计算 = qrCodeW / imgScale / 100 |

**预览换算**：`s = 渲染后图片高 / 原图高`（`createSelectorQuery('#backgroundImage').boundingClientRect` ÷ `image onLoad detail.height`），所有坐标、宽高、字号 × s；CENTER 时文字 `left:50%; transform:translateX(-50%)`。

**服务端合成元素（items[]）**：`{sn, relativeSn, xelementLayoutType, yelementLayoutType, elementImageType:"RECTANGLE", elementMediaType:"TEXT"|"IMG", elementContent, color{r,g,b}, font{elementFontStyle:1, fontSize}, x, y, width, height}`。
- 文字（sn 1002，门店号名称）：`fontSize = round(tableSize/1.2)`，`x = round(tableX)`，`y = round(tableY + round(tableSize/1.2))`（y 为基线）。
- 下载桌贴码（ip-all-list）：`k = qrCodeW/396`；1001 二维码 IMG = `metadata.qrCode`（原做 https→http 替换；重构用 https 原址，需后端确认）at (qrCodeX, qrCodeY, qrCodeW, qrCodeH)；1002 文字 = 门店号名称（沿用模板 items[0]）；1004 头像 IMG = `metadata.qrCodeAvatar` at (qrCodeX+155k, qrCodeY+155k)，边长 86k（叠在二维码中心）。
- 调用 `POST /bc/v1/tools/picture {backgroundUrl, items}` → `data` 为图片 URL；URL 正则校验通过后 `wx.previewImage`。

**默认模板常量**（`ip-edit/consts.ts`、ip-detail 内联）：海报默认 背景 `…/79dc2da8….png`、qr (225,618,300×300)、imgScale 2.34375、WHITE、CENTER；桌贴默认 背景 `…/cc05cd06….jpg`、qr (1185,422,434×434)、table (230,700) size 165、imgScale 6.109375、scale 0.71、BLACK、ABSOLUTELY。

### 4.5 前置页热区模型

{cols: 26% auto}

| 项 | 公式 / 取值 |
|---|---|
| 画布宽 `canvasWidth` | `windowWidth − 40`（左右各 20px） |
| 可拖区高 `movableAreaContainerHeight` | `safeArea.height + statusBarHeight − 38 − 15 − 43`（px） |
| 百分比 | x%、y%、w%、h% 全部 = `值 / canvasWidth × 100`，保留 4 位（y 也除以**宽**，HTML 里单位是 `vw`） |
| 热区对象 | `{key(随机10位), type, name, imageUrl, width, widthPercent, height, heightPercent, x, xPercent, y, yPercent, scale, isMoving, operateBottomCenterReRender, operateBottomCenterDirection, mpPath, mpOriginalId, telephone, linkAddress}`；缺省宽高 150 / 35% |
| 新增热区 | 150×150，`x = (safeArea.width − 40 − 150)/2`，`y = (safeArea.height − 150)/2`，名「热区N」，type `none` |
| 新增二维码 | 同上，type `qrcode`，名「加好友」；qrcode 改宽或高时强制正方形 |
| type 枚举 | `none` 不设置 · `qrcode` 加好友 · `quickOrder` 快捷点餐 · `mp` 小程序（原始 id + 路径）· `link` 链接 · `welcome` 欢迎语 · `weChatStore` 微信小店（无 HTML 模板，按 none 输出） |
| 拖动 | movable-view `bindchange` 且 `source==='touch'`；300ms 防抖后写 x/y（≥0）及百分比 |
| 手柄 | 8 个角/边；可拖的只有：上中（改 y 与高）、左中（改 x 与宽）、右中（改宽）、下中（改高）、右下（等比，取 min(新宽,新高)）；左上点击 = 删除；其余仅示意 |
| 居中 | 水平 `x = (safeArea.width − w − 40)/2`；垂直 `y = (movableAreaContainerHeight − h)/2` |
| 微调面板 | 宽 0–375、高 0–667、X 0–500、Y 0–900 滑杆 + 数字输入（失焦生效） |
| HTML 生成 | 每页 `<div class="page item" data-showType=1(非好友)|2(好友) style="background-image;background-color;height:bgH/bgW*100vw">`，热区 `position:absolute; top:(y% − yFix)vw; left:x%vw; width:w%vw`；`yFix = ((movableH − bgH/bgW×canvasWidth)/2)/canvasWidth×100`（补偿设计器里 aspectFit 垂直居中的偏移）；qrcode 热区 1s 后注入 `img src=qrCode`；mp 用 `wx-open-launch-weapp`；link `onclick=redirect(2,url)`；quickOrder `redirect(4)`；welcome `redirect(6)` |

## 五 · 数据与归属

### 5.1 接口表

服务前缀（`taro-base/config/api.ts`）：sc=`/sc/v1`、bc=`/bc/v1`、cc=`/cc/v1`、xc=`/xc/v1`；`{sellerId}` 由请求层替换。ServiceBase：`get=GET url/{id}`、`getList=GET url`、`getAll`=分页拉全、`post=POST url`、`put=PUT url/{id}`、`delete=DELETE url/{id}`。

{cols: 6% 27% 5% 20% 22% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sellers/{sellerId}/places` | sc | `pageNum,pageSize,types(DESK,SINGLE\|CHANNEL),catalogId,shopId,keyword,sort` | `total, data[].{id,name,status(IDLE=正常),shop{id,name},seller{id},tags[],createdTime,catalog,media,metadata{preQrCode,qrCode,posterQrCode,qrCodeAvatar,contact_id,staffWxUserid,contact,contactDerived,poster,tableStickers,customerService,wx_table_content_id}}` | ip/index、ip-all-list、ip-group-list、ip-group-select-list |
| GET | `/sellers/{sellerId}/places/{id}` | sc | — | 同上单条 | ip-detail、ip-edit |
| POST / PUT | `/sellers/{sellerId}/places[/{id}]` | sc | 见 5.2 | `code`, `message` | ip-edit；PUT 另见 ip-detail、ip-all-list、ip-group-list |
| DELETE | `/sellers/{sellerId}/places/{id}` | sc | — | — | ip-all-list（单删、批量回收） |
| GET | `/sellers/{sellerId}/preh5config/get` | sc | — | `data` 真值=开 | ip/index（`getStoreNumberStatusApi`） |
| GET | `/sellers/{sellerId}/preh5config/set` | sc | `open: boolean` | — | ip/index 总开关 |
| GET | `/sellers/{sellerId}/contents` | sc | `type(SHOP_PAGE\|POSTER\|TABLE_STICKERS\|TEMPLATE_INFO\|IP_TYPE_MANAGE\|EQUIPMENT_TEMPLATE_TYPE\|INSPECTION_TEMPLATE),status,titleLike,catalogId,pageNum,pageSize,sort` | `total,data[].{id,title,status,body,catalogs[{id,name}],metadata{YipTemplateIconUrl,iconUrl,welcomeModel,YipDesignConfig,inspectionList,inspectionTemplate,attributeList},creator{nickName}}` | 模板列表各页、ip-edit、ip-detail、equipment-*、redux |
| GET | `/sellers/{sellerId}/contents/{id}` | sc | — | 同上 | ip-template-edit/preview、ip-tableStickers-edit/preview、inspection-template-edit |
| POST / PUT | `/sellers/{sellerId}/contents[/{id}]` | sc | SHOP_PAGE / TABLE_STICKERS / INSPECTION_TEMPLATE 结构见 5.2；预览页启停 `status: PUBLISHED\|UNPUBLISHED` | — | ip-template-edit、ip-template-preview、ip-tableStickers-edit、inspection-template-edit |
| DELETE | `/sellers/{sellerId}/contents/{id}` | sc | — | — | ip-template-edit（「...」删除）、ip-tableStickers-preview |
| GET | `/sellers/{sellerId}/catalogs` | sc | `type(TABLE\|SHOP_PAGE\|EQUIPMENT_GROU_MANAGE\|FILE_GROUP_MANAGE), sort, status` | `data[].{id,name}` | ip-all-list、ip-group-list、ip-template-group-list、equipment-list、equipment-group-list、group-select-list、redux `getTableCatalogsAction` |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/catalogs[/{id}]` | sc | POST `{name,order:"",icon:"",type}` | — | ip-group-list、equipment-group-list |
| GET | `/sellers/{sellerId}/footprints` | sc | `type=LOG,targetType(VINCI_SC_PLACE\|rpt_shop_contact_data_stat\|task_v2\|VINCI_CC_DEVICE),targetId,sellerId,pageNum,pageSize` | `data[]`（Trends 渲染字段归 01） | ip/index、ip-detail、equipment/index |
| POST | `/sellers/{id}/vinci_seller_shop_count_stat/statistics` | sc | `{startDate,endDate,dateType:7,corpId}` | `data` = JSON 字符串 `[{month(YYYY-MM-DD),shopcount,totalshopcount}]` | ip/index |
| GET | `/sellers/{id}?append=wx_cp_statistics` | sc | — | `corpStatisticsVo.customerCount` | ip/index（getSellerInfo） |
| GET | `/sellers/{sellerId}/staffs` | sc | `nickName` | `data[0]`（存为 customerService JSON） | submitIpFormAction |
| GET | `/sellers/{sellerId}/shops`（getAll） / `/shops/{id}` | sc | — | `data[].{id,name,status}` | ip-edit、equipment-edit |
| POST | `/bc/v1/tools/picture` | bc | `{backgroundUrl, items[]}` | `data` 图片 URL | ip-all-list（桌贴码）、ip-detail（选海报） |
| GET | `/cc/v1/device` | cc | `pageNum,pageSize,sellerId,shopId,type,catalogId,tagId,tagIds,name` | `total,data[].{id,name,status(abnormity=异常),shopId,sellerId,type,tags[],catalogs[],creator{name},createdTime,metadata{cover,type(JSON{id,title,type})}}` | equipment/index、equipment-list、equipment-group-list、equipment-select-list |
| POST | `/cc/v1/device` | cc | 见 5.2 设备新建 | — | equipment-edit |
| DELETE | `/cc/v1/device/{id}` | cc | — | — | equipment-list、equipment-info |
| GET | `/cc/v1/devices/{id}` | cc | — | `name,title,sellerId,shopId,type,tags,catalogs,creator,metadata{control_list,attributeList,executor,equipmentTemplate,inspectionTemplate,inspectionList,shopInfoTemplate,template}`（均为 JSON 字符串） | equipment-info、equipment-inspection、equipment-edit |
| PUT | `/cc/v1/devices/{id}` | cc | 整对象 + `tags` 或 `catalogs` | — | equipment-list（批量标签）、equipment-info（标签）、equipment-group-list |
| GET | `/cc/v1/scannerdevice` | cc | `deviceId,shopId,sellerId,pageNum,pageSize(20),sort=createdTime,desc` | `data[].{id,name,status(normal\|abnormity),createdTime,sellerId,creator{name},metadata{additionalProp1,inspectionList,executorId}}` | equipment-info、equipment-inspection-record |
| GET | `/cc/v1/scannerdevice/{id}` | cc | — | 同上 + `device{name}` | equipment-inspection-info |
| POST | `/cc/v1/scannerdevice` | cc | 见 5.2 巡检提交 | — | equipment-inspection |
| POST | `/xc/v1/miniapps/{thirdAppId}/qr-codes/unlimit` | xc | 原 `{page:"subpages/equipment/equipment-info/index", query:"id=<id>", thirdAppId}`；重构传 `scene:"<id>"`，详情页 onLoad 解析 `options.scene` | `data.url` | equipment-info |
| POST(upload) | `/sc/v1/sellers/{sellerId}/files` | sc | `part`，formData `type=IMAGE,catalogId=seller\|customer` | `url` | ImageUpload、设计器背景/热区图、欢迎语图 |
| GET | `https://vinci-api.feibing.tech/python/ac/clearH5AggregateConfigCache/{id}` | 外部 | — | — | 已定义但调用被注释 |

### 5.2 数据对象表

{cols: 18% 52% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| place 提交体（ip-edit） | `id, name, type:"DESK", batchUpdateType:0, shopId, couponCode{id,name}, owners:[userid], iconPicUrl, media(COVER[]), posterId, catalog{id\|"default",name\|"未分类"}, $catalogs, tagSwitch, wxCpTags[], metadata{customerService, poster(JSON), tableStickers(JSON), wx_table_content_id}, contactDTO{…}` | — |
| contactDTO | `aggregateH5Valid, skipRelate, preH5Valid, isCreateClue:0, isOpenPreH5:1, name:"<门店名>_<门店号名>", owners, posterVo, preFilter{$filterUserIds,filterUserIds[],openFilter}, pushApp, qrcodeAvatar, tagSwitch, wxCpTags, zfbRedirect, welMsg{content, attachments[]}` | 开关 0/1；`pushApp` 0 推送链接 / 1 推送小程序 / 2 不推送 |
| welMsg.attachments[0]（主卡片） | `type(link\|platformWeapp), link, linkExpire(分钟,默认15), appId, originalId, path, noticeType, linkTrackConfig{advance:true,urlTitle,urlDesc,urlPic}` | `noticeType` 0=发送欢迎语（开关开）/1=不发 |
| welMsg.attachments[1..] | image `{imageUrl}`；link `{link,linkExpire,linkTrackConfig{…,activeNotice,behaviorNotice,saveAsRadarLink}}`；miniprogram `{originalId, miniprogram{title,picUrl,appId,page}}` | 由 `/pages/subpackage/attachment/attachment-edit` 产出 |
| welcomeModel（模板欢迎语，SHOP_PAGE.metadata.welcomeModel） | `welcomeMsgContent, tableUrlTitle, tableUrlDesc, tableLinkExpire, COVER[{layout:"COVER",type:"IMAGE",url}], noticeType, tableType(link\|platformWeapp), tableLink, tableAppId, tableOriginalId, tablePath, zfbRedirect, welcomeMsgAttachments[]` | `tableType` 链接 / 平台小程序 |
| SHOP_PAGE 模板 | `title, type:"SHOP_PAGE", status:"PUBLISHED", bodyFormat:"HTML", catalogs:[{id,name}], body:JSON{json{background,backgroundColor,hideGuide:true,oss:false,list:[]}, html}, metadata{welcomeModel,YipTemplateIcon,YipTemplateIconUrl,YipDesignConfig{friendConfig,strangerConfig},ipConfig,formData}` | 默认分组 `64ef050bbf4eab1906590d6e`「其他」 |
| TABLE_STICKERS 模板 | `title, type, status:"PUBLISHED", bodyFormat:"TEXT", metadata{icon,iconUrl}, body:JSON（见 4.4）` | — |
| place.metadata.poster / tableStickers | `{id, title, type:"POSTER"\|"TABLE_STICKERS", posterVo, items[1002 文字]}` | `id="default"` 表示默认样式 |
| 设备新建体 | `catalogs[{id\|"default",name\|"未分类"}], creator{id,type:"VINCI_UC_USER",name}, name, sellerId, shopId, status(=门店 status), type, tags[], metadata{equipmentTemplate, inspectionTemplate, control_list, inspectionList, executor, cover, type(JSON{id,title,type}), shopInfoTemplate}` | 7 个固定类型：TEA_MAKER 茶饮机 · ICE_MAKER 制冰机 · COFFEE_MACHINE 咖啡机 · POS_MACHINE · RECEIPT_PRINTER 小票机 · TV 电视机 · KT_BOARD（均带 `EQUIPMENT_` 前缀） |
| control_list 项 | `{type:"text"\|"image", name, value, required}` | 来自设备类型 `body.control_list` |
| 巡检提交体 | `creator{id,type,name}, device{eid,etype,metadata{}}, metadata{additionalProp1: JSON[{name,status:boolean}]}, name:"巡检", sellerId, shopId, status, type(=status), tags, catalogs` | status `normal` 正常 / `abnormity` 异常 |
| INSPECTION_TEMPLATE | `title, type, body:"-", bodyFormat:"TEXT", status:"PUBLISHED", metadata{inspectionList: JSON[{name}]}` | — |

### 5.3 本地存储 / 全局状态

{cols: 26% 40% auto}

| 键 | 内容 | 读写方 |
|---|---|---|
| redux `Ip` | `storeNumberStatus, ipDetails{[id]}, ipEditForm, ipTemplates` | ip/index、ip-detail、ip-edit |
| redux `IpDesign` | `currentDesignType(friendConfig\|strangerConfig), friendConfig{hotAreas,backgroundImage,backgroundImageWidth/Height,backgroundColor}, strangerConfig{同}` | ip-template-edit/design/preview、ip-detail（演示图） |
| redux `Catalogs.ipCatalogs` | TABLE 分组 + `{name:"未分组",id:"default"}` | ip-detail、ip-edit、ip-select-list |
| redux `Contents` | `posterContents`、`tableStickersContents`（各追加「未分组/default」） | ip-detail、ip-edit、submit |
| redux `IpTableStickers` | 注册但无页面使用 | — |
| `setBackInfo("BasicTypeForm")` | `{gotoUrl, catalogList, data}` | ip/index、equipment/index、equipment-list → select-type-list |
| `setBackInfo("typeDetail")` | 选中设备类型 | select-type-list → equipment-edit |
| `setBackInfo("OtherTypeList")` | 设备类型管理数据 | equipment/index → `/compon/list/template-list` |
| `getBackInfo("selectShopList")` / `setBackInfo("CopySelectShopList")` | 关联门店选择 | ip-edit ↔ `/compon/shop-select` |
| eventChannel 事件 | `selectIp{checkItem}`、`chooseOver{item\|row}`、`openShopSelectList`/`finishShopSelectList`/`handleRemove`、`finishTagSelectList`、`finishDefinedSelectList`、`staffList`、`addItem`/`updata`、`BaseData`/`defaultCatalog`（emit 但列表页未监听） | 见原型页交互表 |

## 六 · 继承与接缝

{cols: 30% auto}

| 依赖 | 用法 |
|---|---|
| `taro-base/utils/wx` | `selectEnterpriseContact`/`checkSessionSelectEnterpriseContact`（企微通讯录）、`getImageInfo`、`saveImageToPhotosAlbum`（getImageInfo→save，失败弹「请检查系统企业微信的相册和存储权限」）、`getEventChannel` |
| `taro-base/utils/seller` | `getSellerId`、`getSellerInfo`（个别 appId 写死 sellerId，归 00） |
| `taro-base/config/methods` | `setBackInfo/getBackInfo/releaseMemory` |
| 入口（外部 → 本模块） | `pages/tool` newList；`subpages/shop/shop-list` → ip-all-list；`shop-detail`/`shop-grid-detail`/`poi-detail`/`pob-detail` → equipment-list；`content-groupnrk-list` → equipment-info；source/shop/product/team/activitys 各动态页 → equipment-inspection-info；`compon/add/template-tool/basic-information` → inspection-template-list?choose |
| 出口（本模块 → 外部） | tag-select-list、tag-group-list、trends-list、select-type-list、template-list、shop-select、shop-checked、shop-select-list、attachment-edit、employee-list、secondMenu（→ account-list、customer-limit） |

## 七 · 硬约束

{cols: 24% auto}

| 约束 | 内容 |
|---|---|
| 权限 | 入口分组 `root: ['ADMIN']`；页面内部不再判职位。设备码扫开的 equipment-info 无权限判断 |
| `isQy` | 上传 token 按 isQy 取 `qw-accessToken`/`wx-accessToken`；`selectEnterpriseContact`、contactPlugin 只在企业微信可用 |
| 平台 | `wx.saveImageToPhotosAlbum` 需相册授权；movable-view 拖动只认 `source==='touch'`；设计器尺寸依赖 `safeArea`、`statusBarHeight` |
| 分包大小写 | app.config 注册 `equipment-inspection/index`，目录实为 `equipment-Inspection`（大小写不敏感文件系统才能构建）；原生重构统一小写 |
| 企业白名单 | 本模块未见 `fix` 企业判断；`getSellerInfo` 对 3 个 appId 写死 sellerId（归 00） |

## 八 · 待确认与规划

接口字段核对（picture items 语义、https 原址、unlimit 用 scene、places.status 取值、footprints targetType、scannerdevice 排序、统计 `month` 格式）属技术事项，已在 [原型第六节](ipe-prototype.md) 与 [台账三节](ipe-implementation.md) 写成"原行为 → 重构后行为"并标「需后端确认」，不在此列。

- [[待确认: 门店号统计（扫码次数/扫码人数/加好友人数/进群人数）接哪个统计接口——建议默认：接口定前隐藏，见原型七·U1]]
- [[规划: 以分包内 `ipStore.js`（单例 + 订阅）替代 redux 四个 slice；页面回传统一 eventChannel，退役 `setBackInfo/getBackInfo`]]
