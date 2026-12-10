---
title: 门店号 · 设备 · 原型
subtitle: 28 个新版可达页逐页线框 · 门店号 16 页 + 设备 12 页 · 热区设计器、海报桌贴预览、巡检表单是重点 · 重构后合并为 22 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/ip/index.tsx, src/subpages/ip/ip-all-list/index.tsx, src/subpages/ip/ip-detail/index.tsx, src/subpages/ip/ip-detail/Components/Welcome/index.tsx, src/subpages/ip/ip-edit/index.tsx, src/subpages/ip/ip-edit/consts.ts, src/subpages/ip/ip-group-list/index.tsx, src/subpages/ip/ip-group-select-list/index.tsx, src/subpages/ip/ip-select-list/index.tsx, src/subpages/ip/ip-template-list/index.tsx, src/subpages/ip/ip-template-preview/index.tsx, src/subpages/ip/ip-template-edit/index.tsx, src/subpages/ip/ip-template-edit/welcomeModel/index.tsx, src/subpages/ip/ip-template-design/**, src/subpages/ip/ip-template-group-list/index.tsx, src/subpages/ip/ip-poster-list/index.tsx, src/subpages/ip/ip-tableStickers-list/index.tsx, src/subpages/ip/ip-tableStickers-preview/index.tsx, src/subpages/ip/ip-tableStickers-edit/index.tsx, src/subpages/ip/*/index.config.ts, src/store/Ip/actions/*.ts, src/store/IpDesign/**, src/subpages/equipment/**, taro-base/utils/wx.ts, taro-base/compon/list/select-type-list/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— 管理页「线下零售网络」（ADMIN）→ 门店号 / 设备两张 InfoPage 首页；另有门店、铺位、素材、各动态页的外部入口，以及设备小程序码扫码直达设备详情。
> **② 主屏长什么样** —— 两个首页都是「彩色头卡 + 卡片区 + 底部 Tab（门店号/渠道码/管理 或 设备/管理）」；列表页是「分组宫格 + 搜索 + 卡片 + 底部批量栏」；详情页是「头卡 + 卡片 + 底部 门店号/管理 Tab」。
> **③ 关键操作** —— 建门店号、即改开关、套模板、下载桌台码/桌贴码；设计前置页热区；建设备、填写巡检。
> **④ 公共与领域** —— InfoPage/Table/Filter/选择页是公共的；热区设计器、海报桌贴坐标、欢迎语模板、巡检表单是本领域独有。
> **⑤ 与现状的差距 / 重构口径** —— 旧代码即需求：第二节描述原界面行为；源码缺陷（死链、写死 0、字段笔误、回传混用、重复页）在第六节写"原行为 → 重构后行为"直接修正；重构后合并为 22 个原生页。未做真机截图核对。
>
> 合同见 [ipe-architecture](ipe-architecture.md)，进度见 [ipe-implementation](ipe-implementation.md)。

## 一 · 入口与位置

{cols: 34% 38% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理页「线下零售网络 › 门店号」 | `/subpages/ip/index` | 新版 + ADMIN |
| 管理页「线下零售网络 › 设备」 | `/subpages/equipment/index` | 新版 + ADMIN |
| 门店列表某门店「门店号」 | `ip-all-list?redirectUrl=…&code=…` | 60 模块 |
| 门店/网格/铺位详情「设备」 | `equipment-list?shopId=` | 60 模块 |
| 素材分组列表点设备 | `equipment-info?id=` | 90 模块 |
| 各动态页巡检条目 | `equipment-inspection-info?id=` | 多模块 |
| 设备类型编辑「巡检模板」 | `inspection-template-list?choose=true&checkItemId=` | compon 基础信息 |
| 微信扫设备小程序码 | `equipment-info?scene=<id>`（onLoad 解析，见第六节） | — |

## 二 · 主屏

### 2.1 门店号首页 · /subpages/ip/index

- **入口/参数**：管理页；无参数。`navigationStyle: custom`，由 InfoPage 自绘头部；注册 `ec-canvas`、`contactPlugin`。
- **线框**：
```
┌──────────────────────────────┐
│ InfoPage 头卡(icon·标题·说明)  [+]│  ← Tab0/1 showHeader；Tab0 "+"→新建门店号
├──────────────────────────────┤
│ [Tab0 门店号]                  │
│ ┌企业全部门店号            > ┐ │
│ │ 128 个      累计引流客户 n │ │
│ └──────────────────────────┘ │
│ ┌门店号数据────────────────┐ │
│ │ 门店号总数 | 添加人数 | 扫码次数(0)│
│ │ 日期范围 [近7天][近30天][自定义]│
│ │ 选择指标 [新增门店][门店总数]  │
│ │ ~~~~ 折线图 ~~~~            │
│ └──────────────────────────┘ │
│ ┌最新动态            查看全部>┐│
│ │ Trends 时间线               ││
├──────────────────────────────┤
│ [Tab1 渠道码] 企业全部渠道码卡 · 常用工具(渠道码标签/渠道码检查/更多工具) · 最新动态 │
│ [Tab2 管理] 门店号总开关[switch] · 分组 · 标签 · 模板 · 桌贴模板 · 异常扫描 · 扫码查询 · 管理日志 │
├──────────────────────────────┤
│   门店号   │   渠道码   │   管理    │  ← InfoPage 底部 Tab
└──────────────────────────────┘
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡 | 标题「门店号/渠道码」、说明文字（源码写死）、图标 | InfoPage tabList |
| 企业全部门店号 | `placeCount = places(types=DESK,SINGLE).total`；累计引流客户 = `seller.corpStatisticsVo.customerCount` | View |
| 门店号数据 | 门店号总数=placeCount；添加人数=customerCount；扫码次数=写死 0 | View |
| 趋势图 | 横轴近 7/30 天日期；系列 `shopcount`（新增）或 `totalshopcount`（总数）按 `month` 对齐 | EchartsOptions ×2、CustomEcharts |
| 最新动态 | footprints `targetType=VINCI_SC_PLACE`（渠道码 Tab 用 `rpt_shop_contact_data_stat`；两者写同一个 state，后返回者覆盖） | Trends |
| 渠道码 Tab | `channelCount = places(types=CHANNEL).total` | View |
| 管理 Tab | 总开关 `storeNumberStatus`；6 个菜单项（图标、标题、说明） | AtSwitch、列表 |

- **交互表**

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 头部「+」（门店号 Tab） | `setBackInfo("BasicTypeForm", …)`（ip-edit 不读）→ `ip-edit?from=index` |
| 企业全部门店号 | `ip-all-list?redirectUrl=<place-list>&code=preQrCode` |
| 企业全部渠道码 | `ip-all-list?redirectUrl=<place-list>&code=qrCode` |
| 日期「自定义」 | 弹 AtFloatLayout + AtCalendar 多选；确定时校验已选且 ≥1 天，否则 toast「请选择时间范围」/「请至少选择1天」 |
| 指标切换 | 本地重算 series |
| 查看全部（门店号） | `/compon/list/trends-list/index?targetType=VINCI_SC_PLACE` |
| 查看全部（渠道码） | `…trends-list?targetType=sellerMember` |
| 渠道码检查 | `secondMenu`（eventChannel `acceptDataFromFirstMenu`）：检查员工接口付费 → account-list；检查员工好友扩容 → customer-limit |
| 渠道码标签 / 更多工具 | 无响应（无 onClick） |
| 门店号总开关 | 先 `GET preh5config/set?open=` → 本地置位 → 立即重新 `get` 校正 |
| 门店号分组管理 | `ip-group-list?type=TABLE` |
| 门店号标签管理 | `/pages/subpackage/tag/tag-group-list/index?type=IP_TAG&infoPage=<tag-info>` |
| 门店号模板管理 | `ip-template-list` |
| 桌贴模板管理 | `ip-tableStickers-list` |
| 异常扫描 / 扫码查询 / 管理日志 | 无 url → toast「开发者」 |

- **状态**：onShow 重拉计数与动态；无分页；接口失败无提示；数据为空显示 0 与空时间线。
- **原生实现要点**：InfoPage 用自建 `info-page` 组件（slot 按 Tab 切换）；折线图用 `ec-canvas`；AtCalendar → 自建日历或 `picker mode=date` 两次选起止；AtSwitch → `<switch color>`；总开关的状态放分包单例 store。

### 2.2 门店号列表 · /subpages/ip/ip-all-list/index

- **入口/参数**：`code`=`preQrCode`（门店号）/`qrCode`（渠道码）；`shopId`（从门店进入时固定门店并隐藏门店选择）；`redirectUrl`、`from` 不使用。
- **线框**：
```
┌ 筛选类型 [分组]                  ┐ ← 仅 preQrCode
│ [全部][A分组][B分组]… 宫格单选     │
├──────────────────────────────┤
│ 🔍搜索 keyword        排序▾        │
│ [不限门店 ▾]                     │ ← 无 shopId 时
│ 现有门店号 N 个                   │
├──────────────────────────────┤
│ ┌[码图] 名称（contact_id） 正常 ┐ │
│ │       门店：xx  客服：张三     │ │
│ │ [标签][标签]                   │ │
│ │ code：xxxx [复制]   2026/01/02 │ │
│ │ ...      关闭加好友     编辑   │ │
│ └────────────────────────────┘ │
├──────────────────────────────┤
│ [新增门店号]        [批量操作]     │ ← Table FooterOptions(仅 preQrCode)
│ 批量态：[编辑标签][批量模板][回收][取消编辑] │
└──────────────────────────────┘
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组宫格 | `catalogs(type=TABLE)` → `{label:name,value:id}` | EchartsOptions、CustomGridChecked |
| 搜索/排序 | `keyword`；默认 `createdTime,desc` | Filter |
| 门店选择 | `filterConfig.shopInfo[0].name` 或「不限门店」 | View |
| 卡片 | 头像 `metadata.preQrCode`；`name（metadata.contact_id）`；状态 `status==='IDLE'?'正常':'关闭'`；门店 `shop.name\|\|'未绑定门店'`；客服 `metadata.staffWxUserid`；`tags[].name`；code + 复制；`createdTime` YYYY/mm/dd | Table、ContactPlugin |
| 加好友按钮 | `contact.preH5Valid===0 或 contactDerived.preH5Valid===0` → 「开启加好友」否则「关闭加好友」 | View |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 码图 | `previewImage(preQrCode)` |
| 卡片主体 | `ip-detail?id=&code=` |
| 复制 | `setClipboardData(contact_id)` → toast「复制成功」 |
| 开启/关闭加好友 | 确认框 →`PUT /places/{id}` `contactDTO.preH5Valid` 取反 → 刷新 |
| 编辑（仅门店号） | `ip-edit?id=` |
| 「...」 | ActionSheet：下载桌台码（`previewImage(preQrCode)`）· 下载桌贴码（服务端合成，见架构 4.4）· 删除（确认 → `DELETE`） |
| 不限门店 | `/subpages/shop/shop-checked/index?type=radio`，eventChannel `shopList` 双向 |
| 新增门店号 | `ip-edit?from=list` |
| 编辑标签（批量） | 确认 → tag-select-list（IP_TAG）→ 每条 `PUT` 覆盖 tags（`{code,icon,metadata{code:IP_TAG},eid,name}`） |
| 批量模板 | 确认 → `ip-template-list?isSelectIp=true` → `selectIp` → 每条 PUT：`contactDTO.welMsg` 由模板 welcomeModel 重建，`metadata.wx_table_content_id` |
| 回收 | 确认「确定要回收N条门店号吗?」→ 逐条 DELETE |

- **状态**：showLoading「加载中」；下拉刷新、触底分页（20/页）；失败 toast「加载失败」；空时 Empty（40vh）；未勾选批量 toast「请勾选要批量操作的数据」。首屏 `showPage=false` 直到首次请求发出。
- **原生实现要点**：Table 的批量态用页面 data `editMode` + 每卡 checkbox；卡片节点不要像源码一样在请求时预渲染（`template: getNode(item)`），改为 wx:for 直接渲染；桌贴成图后 `wx.previewImage`，保持「长按保存」而非直接写相册。

### 2.3 门店号详情 · /subpages/ip/ip-detail/index

- **入口/参数**：`id`、`code`（preQrCode 显示「门店号」，否则「渠道码」）。自定义导航。
- **线框**：
```
┌ <  门店号详情                     ┐
├──────────────────────────────┤
│ [码图] 名称                   [▣] │ ← ▣ 打开二维码浮层
│        所属门店：xx  创建时间：…   │
├ 所属客服：张三          [切换客服] ┤
├ 门店号数据：扫码人数0 加好友0 进群0 ┤
├ 备用员工（openFilter 时）：头像列表 ┤
├ 门店号内容 [扫码演示|欢迎语演示]   ┤
│  非好友页图+二维码 │ 好友页图      │
├ 门店标签 >  [标签]…/暂无标签       ┤
├ 最新动态 查看全部>                 ┤
├──────────────────────────────┤
│        门店号        │    管理     │ ← AtTabBar
└──────────────────────────────┘
管理 Tab：微信门店号开关[ ] · 必须加好友[ ] · 是否展示跳过[ ] · 备用员工[ ](+ 头像 ⊕ ⊖) · 门店号标签 > · 小程序卡片推送 > · 门店号模板 > · 门店号海报模板 > · 门店号桌贴模板 >
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头卡 | 码图 `metadata.preQrCode`（渠道码用 `qrCode`）；`name`；`shop.name`；`createdTime` | AtAvatar |
| 客服 | `metadata.staffWxUserid` | contactPlugin |
| 数据 | 三个写死 0 | — |
| 备用员工 | `contactInfo.preFilter.filterUserIds[]`，空显示「未关联」 | ContactPlugin |
| 扫码演示 | 背景 `IpDesign.strangerConfig.backgroundImage`/`friendConfig.backgroundImage`（缺省两张 CDN 默认图）；二维码固定示例图 | AtTabs |
| 欢迎语演示 | `ipDetail.welcomeMsg{content,attachments}` | Welcome |
| 标签 | `tags.filter(metadata.code==='IP_TAG').name` | — |
| 动态 | footprints `targetType=task_v2,targetId=id` | Trends |
| 管理各项值 | 开关读 `contactInfo.aggregateH5Valid/preH5Valid/skipRelate`（=0 为关）；推送 `pushAppList[pushApp].name`；模板 `ipTemplates` 按 `metadata.wx_table_content_id` 找 title；海报/桌贴按 `currentPosterContentId/currentTableStickersContentId` 找 title；无则「未设置」 | AtSwitch |
| 二维码浮层 | 标题、名称、图 `metadata.posterQrCode`；「扫门店码·分享门店」；按钮 转发到聊天(open-type=share) · 分享到微信(无动作) · 保存到相册 | AtFloatLayout |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 码图 | previewImage |
| 切换客服 | `/pages/subpackage/employee/employee-list/index?searchValue=<owner>`，`events.staffList` 回传 → PUT（owners、customerService、staffWxUserid） |
| 门店标签 / 管理「门店号标签」 | `/compon/tag/tag-select-list/index?type=IP_TAG` → `finishTagSelectList` → PUT tags |
| 查看全部动态 | `trends-list?targetType=task_v2&id=` |
| 三个开关 | 即改即存（架构 4.2） |
| 备用员工开关 / ⊕ ⊖ | 开关 PUT `preFilter`；⊕ ⊖ 都调企微通讯录多选（预选当前）→ PUT `preFilter{filterUserIds, openFilter:true}` |
| 小程序卡片推送 | `ip-select-list?choose=true&checkItemId=<pushApp>&checkItemType=pushApp` → `chooseOver` → PUT |
| 门店号模板 | `ip-template-list?isSelectIp=true&selectId=` → `selectIp` → PUT（welMsg 重建 + wx_table_content_id） |
| 海报模板 | `ip-poster-list?isSelectIp=true&selectId=` → `selectIp` → tools/picture → PUT |
| 桌贴模板 | `ip-tableStickers-list?isSelectIp=true&selectId=` → `selectIp` → PUT |
| 保存到相册 | `saveImageToPhotosAlbum(qrcode)` → toast「保存成功！」（见第六节） |

- **状态**：首次进入 `GET /places/{id}` + 拉模板/分组/海报/桌贴列表；onShow 拉动态；每次修改 showLoading；无错误提示。
- **原生实现要点**：底部 AtTabBar → 自建两项 tab 条（非全局 tabBar）；每个开关的 `bindchange` 都走同一个 `updatePlace(patch)`；`Button open-type=share` 需页面 `onShareAppMessage`。源码里遗留的客户详情逻辑（跟进记录、建群浮层、自定义时间）在新版不可触达，不重构。

### 2.4 创建/编辑门店号 · /subpages/ip/ip-edit/index

- **入口/参数**：`from=index`（首页 +）/`from=list`（列表新增）/`id`（编辑）。标题「创建门店号」/「编辑门店号」。
- **线框**：
```
┌ <  创建门店号                       ┐
│ [门店号][设置]                       │
├ 基本信息 ──────────────────────── ┤
│ 门店号名称*  [请输入门店号名称]       │
│ 门店号模板         请选择 >          │
│ 关联门店*          请选择 >          │
│ 员工*              张三 >            │
│ 门店客服注意实名、互通账号激活…(提示)  │
│ 备选员工*          [switch]          │
│   (开) 头像… ⊕ ⊖                    │
├ 设置欢迎语 ─────────────────────── ┤
│ [textarea 欢迎语内容]  [插入用户昵称] │
│ 门店号类型  链接 >                   │
│ 链接地址* / 小程序ID·原始ID·路径      │
│ 欢迎语标题* 欢迎语描述 欢迎语有效期    │
│ 欢迎语图片 点击上传  [封面图]          │
│ 发送欢迎语 [switch]  支付宝跳转 [  ]   │
├ 设置附件 ─ [+ 新增欢迎语附件]  列表(编辑/删/上/下) ┤
├──────────────────────────────┤
│              [保存]                  │
└──────────────────────────────┘
设置 Tab：微信门店号开关 · 必须加好友 · 是否展示跳过 · 小程序卡片推送 > · 所属分组 > · 海报模板 > · 桌贴模板 > · 门店号标签 >
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 名称 | `ipEditForm.name`（失焦写入） | input |
| 门店号模板 | `ipTemplates.find(currentIpTemplateId).title` | — |
| 关联门店 | `shopList.find(formData.couponCode.id).name` | — |
| 员工 | `ipEditForm.owners` | ContactPlugin |
| 欢迎语 | `welcomeMsgContent`（默认「#用户昵称#，🔥欢迎光临本店🔥」）、`tableType`、`tableLink`/`tableAppId`/`tableOriginalId`/`tablePath`、`tableUrlTitle`、`tableUrlDesc`（默认「当前桌台：#桌台#」）、`tableLinkExpire`（默认 15）、`COVER[0].url`、`noticeType`、`zfbRedirect` | AtTextarea、picker |
| 附件 | `welcomeMsgAttachments[]`：类型名 + 图（image→imageUrl，link→urlPic，miniprogram→picUrl） | — |
| 设置 Tab | 开关 `aggregateH5Valid`、`contactDTO.preH5Valid`、`contactDTO.skipRelate`；`pushApp` 名；分组 `ipCatalogs` 名；海报/桌贴 title；标签 | AtSwitch |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 门店号模板 | ip-template-list（选择）→ 回填 `currentIpTemplateId` + 模板 welcomeModel 全部键 |
| 关联门店 | `/compon/shop-select/index?select=checkbox&backInfo=true`，onShow 读回 |
| 员工 | 企微通讯录多选，取第一个 |
| 备选员工 ⊕ ⊖ | 企微通讯录多选覆盖 `filterUserIds` |
| 插入用户昵称 | 追加 `#用户昵称#` |
| 欢迎语图片 | chooseImage(9) → 上传 → `COVER=[{layout:COVER,type:IMAGE,url}]`（只取第一张） |
| 新增/编辑附件 | `/pages/subpackage/attachment/attachment-edit/index`，`events.addItem`；编辑时 `emit("updata", item)` |
| 删/上移/下移附件 | 本地；越界 toast「已经处于置顶/置底，无法上移/下移」 |
| 小程序卡片推送 / 所属分组 | `ip-select-list?checkItemType=pushApp` / `=group` |
| 海报 / 桌贴模板 | ip-poster-list / ip-tableStickers-list 选择模式 → 写 current*ContentId |
| 门店号标签 | tag-select-list → `formData.IPTagList` |
| 保存 | `submitIpFormAction`（架构 4.1）；失败 toast `res.message` |

- **状态**：编辑模式先拉详情回填（主卡片取 `welMsg.attachments[0]`，其余为附件）；离开页时清空表单与 `selectShopList`；loading 文案「创建中…」/「修改中…」。
- **原生实现要点**：表单状态放页面 data，不需 redux；`getBackInfo` 回传改为 eventChannel 也可，但若复用 01 的 shop-select 原生实现，需保持 `selectShopList` 全局键；input 用 `bindblur` 写入（与源码一致）。

### 2.5 门店号分组 · /subpages/ip/ip-group-list/index

- **入口/参数**：首页管理 `type=TABLE`；自身二级 `pid,level=2,name,type,select,selectedIds`；store 中 `type=IpGroup&select=true` 的选择用法在新版页面已不调用。标题：无 name 为「门店号分组」，否则分组名。
- **线框**：
```
一级(level=1)                     二级(pid)
┌ [◯] 分组A                 > ┐   ┌ 关联内容 ─────────────┐
│ [◯] 分组B                 > │   │ [码图] 名称(code) 正常 │
│ …                          │   │ 门店：xx  code：xx [☐]│
│                            │   │ 客服：张三   2026-01-02│
├────────────────────────────┤   ├──────────────────────┤
│        [添加分组]           │   │ [添加门店号][更多管理] │
└────────────────────────────┘   │ 移除态：[取消][移除]   │
（select=true 时底部 [取消][确认]）
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组列表 | `catalogs(type).name`；select 模式左侧单选图标 | — |
| 组内门店号 | `places(catalogId=pid)`：`metadata.preQrCode`、`name`、`contact_id`、`status`、`shop.name`、`staffWxUserid`、`createdTime` | DocHeader、ContactPlugin |
| 弹窗 | 「添加分组/编辑分组」+ 名称输入 | AtModal |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点分组 | `ip-group-list?pid=&level=2&name=&type=` |
| 添加分组 | 弹窗 → 空名 toast「请输入分组名称」→ `POST /catalogs {name,type}` → toast「创建成功」→ 1s 后刷新 |
| 点门店号 | 移除态切勾选；否则 `ip-detail?id=` |
| 添加门店号 | `ip-group-select-list?type=`，`emit openShopSelectList{selectedIds}`；`finishShopSelectList` → 逐条 PUT `catalog={id,name}`；`handleRemove` → PUT `catalog={id:default,name:默认分组}` |
| 更多管理 | ActionSheet：编辑当前分组（`PUT /catalogs/{id}`）· 移除门店号（进入移除态，无数据时灰）· 删除该分组（确认 → `DELETE`，1s 后返回） |
| 移除 | 无勾选 toast「请选择需要移除的内容」→ 逐条 PUT 回默认分组 |
| 确认（select 模式） | `getEventChannel(level).emit("finishDefinedSelectList", 选中分组)` → `navigateBack(level)` |

- **状态**：组内分页 10/页，下拉刷新；select 模式无分组或二级无内容显示 Empty。
- **原生实现要点**：同一页面递归打开自身（level 参数）；AtModal → 自建弹窗（input 需 `focus`）；`setNavigationBarTitle` 放 onLoad，不要像源码在渲染中反复调用。重构：与 2.26 合并为 `catalog-list?kind=place`；多级下钻改页内面包屑，单级返回。

### 2.6 选择门店号 · /subpages/ip/ip-group-select-list/index

- **入口/参数**：ip-group-list 二级「添加门店号」；`type`；eventChannel `openShopSelectList{selectedIds}`。
- **线框**：`< 选择门店号` · 搜索栏 · 卡片（头像、名称(code)、状态、门店、code、客服、日期、右下按钮「加门店号」/「已添加」）。
- **区域表**：卡片字段同 2.5；按钮状态 = `selectedList.includes(id)`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 搜索确认 | `places(keyword, types=DESK,SINGLE)` 重载 |
| 加门店号 | 加入 selectedList，立即 emit `finishShopSelectList{selectedIdList, selectedShopList}`（不返回） |
| 已添加 | ActionSheet「移除后，该门店号将不会展示」→「移除门店号」→ emit `handleRemove{selectRemoveItem}` |

- **状态**：20/页，触底加载；无空态。
- **原生实现要点**：每次加都即时回传给上一页（上一页即时 PUT），保持「即点即生效」。重构：与 2.27 合并为 `member-picker?kind=place`。

### 2.7 选择列表 · /subpages/ip/ip-select-list/index

- **入口/参数**：`checkItemType=pushApp`（列 3 项：推送链接/推送小程序/不推送）或 `group`（列 `ipCatalogs`）；`checkItemId` 打勾。
- **线框**：图标 + 名称 + ✓ 的行列表，末行「不选择」。
- **交互表**：点行 → `emit chooseOver{item}` → back；「不选择」回传空串。
- **状态**：列表空显示 Empty。
- **原生实现要点**：group 模式依赖已加载的分组单例（ip-edit 进入时已拉取）。重构：与 2.12、2.28 合并为 `pick-list?kind=pushApp|ipGroup`。

### 2.8 门店号模板列表 · /subpages/ip/ip-template-list/index

- **入口/参数**：管理菜单（管理模式）；ip-edit/ip-detail/ip-all-list（`isSelectIp=true&selectId=`，选择模式）。
- **线框**：
```
┌ 🔍 搜索 titleLike   排序▾ ┐
├ 分组名A ─────────────────┤
│ [图标] 模板名           > │  (选择模式：选中行 ✓)
├ 分组名B ─────────────────┤
│ …                        │
├──────────────────────────┤
│   [新增模板] / [选择]     │
└──────────────────────────┘
```
- **区域表**：按 `catalogs[0]` 分组；图标 `metadata.YipTemplateIconUrl`；标题 `title`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点模板（管理） | `ip-template-preview?id=&type=<metadata.type>` |
| 点模板（选择） | 标记选中 |
| 新增模板 | `ip-template-edit?mode='ADD'&templateId=&type=` |
| 选择 | 未选 toast「请选择模板」；否则 `emit selectIp{checkItem}` → back |

- **状态**：onShow 清 `IpDesign` 并重载；pageSize 999 一次拉完；选择模式只拉 PUBLISHED；空 Empty。
- **原生实现要点**：选择模式的初始选中只有 `{id}`，比较用 id；重构：与 2.13、2.14 合并为 `template-list?type=SHOP_PAGE|POSTER|TABLE_STICKERS`。

### 2.9 门店号模板预览 · /subpages/ip/ip-template-preview/index

- **入口/参数**：`id`、`from`（默认 `id`；`data` 时从 eventChannel `previewData` 取，新版无调用方）。
- **线框**：
```
┌ <                          ... ┐
│ [图标] 模板名                    │
│ 已启用 | 创建人：xx              │
│ [模板][规则]                     │
│ 预览                             │
│ ┌ 模板名 ───────────────────┐   │
│ │ 非好友页图(+二维码) │ 好友页图 │   │
│ │ 非好友展示页        好友展示页│   │
│ └──────────────────────────┘   │
├──────────────────────────────┤
│            [编辑]               │
└──────────────────────────────┘
规则 Tab：静态两行「模板图标 请选择 >」「模板分组 请选择 >」（无动作）
```
- **区域表**：图标 `metadata.YipTemplateIconUrl`；状态 `status==PUBLISHED?已启用:已停用`；创建人 `creator.nickName`；背景取 redux `IpDesign`（由 `initDesignConfig` 写入）；二维码叠层尺寸取 `metadata.ipConfig.strangerConfig.configList[0]` × 缩放。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 「...」 | ActionSheet「停用/启用」→ 确认文案「停用后，将隐藏模板申请入口，但会保留历史记录…」→ `PUT /contents/{id}` status 取反 → 1s 返回 |
| 编辑 | `ip-template-edit?id=` |

- **状态**：onShow 重拉；无空态。
- **原生实现要点**：缩放 `s = 渲染宽 / 原图宽`（本页用宽，桌贴预览用高），用 `createSelectorQuery` + image `bindload`。

### 2.10 模板编辑 · /subpages/ip/ip-template-edit/index

- **入口/参数**：`id`（编辑）或 `templateId`（以某模板为底新增，未见调用方）；`mode`、`type` 未用。
- **线框**：
```
┌ <  编辑模板                 ... ┐  (... 仅编辑)
│ [门店号模板][欢迎语]              │
│ [填写模板名称              ]      │
│ 模板图标    [icon] >             │
│ 模板分组    其他 >               │
│ ┌非好友展示页────────────────┐   │
│ │ ① 上传背景图  [+图]         │   │
│ │ ② 设置参数    [前往设置]    │   │
│ └────────────────────────────┘   │
│ ┌好友展示页（同上）──────────┐   │
├──────────────────────────────┤
│              [发布]              │
└──────────────────────────────┘
欢迎语 Tab = WelcomeModel：欢迎语内容 + 插入昵称 · 欢迎语标题* · 描述 · 有效期 · 欢迎语图片 · 发送欢迎语[switch] · 门店号类型(链接/平台小程序) · 链接地址* 或 小程序ID/原始ID/路径 · 支付宝跳转 · 设置附件
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 名称/图标/分组 | `formData.title`、`icon`→`icons[].url`、`catalog.name`（默认「其他」） | input、IconSelectPicker |
| 两个配置区 | `IpDesign[strangerConfig\|friendConfig].backgroundImage`；未传背景时「前往设置」底色 `#13c2c240` | ImageUpload |
| 欢迎语 | `formData.metadata.welcomeModel`（字符串或对象） | WelcomeModel |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 模板图标 | 底部图标面板选择 → `icon`、`iconUrl` |
| 模板分组 | `ip-template-group-list?choose=true&checkItemId=` → `chooseOver` |
| 上传背景 | 写 redux 对应 config |
| 前往设置 | `designAction(configType)`：缺任一背景 toast「请先上传好友背景图」/「请先上传非好友背景图」；否则进设计器 |
| 发布 | `publishDesignAction`（架构 4.3），toast 依次：请先上传…背景图 / 请填写模板名称 / 请填写欢迎语模版 / 请填写欢迎语标题 / 请填写链接地址 |
| 「...」删除 | 确认 → `DELETE /contents/{id}` → 1s 返回 |

- **状态**：新增时直接可填；编辑时欢迎语 Tab 等 metadata 到达后再渲染。
- **原生实现要点**：背景与热区存分包 store（设计器与本页共享）；WelcomeModel 做成组件，`bind:change` 回传整份表单。

### 2.11 热区设计器 · /subpages/ip/ip-template-design/index

- **入口/参数**：只能从 ip-template-edit「前往设置」进；读 store `currentDesignType`。自定义导航，`paddingTop = statusBarHeight+10`。
- **线框**：
```
┌ (×)   当前展示页: 非好友   ┐ ← 点文字切换好友/非好友
├──────────────────────────┤
│ ┌ movable-area(画布宽=屏宽-40, 高=movableAreaContainerHeight)┐
│ │   背景图 aspectFit                                       │
│ │   ┌──────┐ ← 热区(选中 #ff700740, 未选 #13c2c240)       │
│ │   │ 图/码 │  8 手柄，左上 ⊗ 删除                         │
│ │   └──────┘                                              │
│ └──────────────────────────────────────────────────────────┘
├──────────────────────────┤
│ [增加热区] [设置背景图] [设置二维码] │ ← FooterTools
└──────────────────────────┘
选中热区后上滑操作条：[⌄][设置][替换图片][微调][左右居中][上下居中][删除]
设置面板：热区名称 · 跳转方式 > · (mp: 原始Id/路径) (link: 链接地址)
微调面板：宽度/高度/X轴/Y轴 输入 + 滑杆
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 顶栏 | `当前展示页: 好友/非好友` | Header |
| 画布 | `hotAreas` 中 `width && height` 的热区；qrcode 显示企微示例码，其它显示 `imageUrl` | MovableArea、MovableView ×(1+7)/热区 |
| 背景 | `designConfig.backgroundImage`，mode aspectFit；点击取消选中并收起面板 | Image |
| 操作条/面板 | 当前热区属性 | FooterToolsOperations、HotAreaSettingPicker、HotAreaSettingSizePicker |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 拖动热区 | 300ms 防抖写 x/y；拖动中隐藏手柄（`isMoving`） |
| 拖手柄 | 上中/左中/右中/下中/右下改尺寸（架构 4.5）；50ms 防抖；改完让手柄组件重建一次以复位 |
| 左上 ⊗ / 操作条删除 | 删除热区 |
| 增加热区 / 设置二维码 | 加 none / qrcode 热区 |
| 设置背景图 | chooseImage(1) → 上传 → 写当前页背景 |
| 设置 | 改名称、跳转方式（7 种）、mp 原始 Id/路径、link 链接 |
| 替换图片 | chooseImage(1) → 上传 → `imageUrl` |
| 左右/上下居中 | 见架构 4.5 |
| 顶部 × | 返回编辑页（数据已在 store） |
| 切换展示页 | 换 `currentDesignType`；切到非好友且空时自动补二维码热区（仅首次） |

- **状态**：无加载态；面板互斥，切换时 300–340ms 动画延迟。
- **原生实现要点**：直接用原生 `movable-area/movable-view`（Taro 本就映射到它们）；每个手柄是独立 movable-view，`direction` 分别为 vertical/horizontal/all/none；`bindchange` 判 `e.detail.source==='touch'`；坐标双存 px 与百分比，换设备打开时用百分比回算 px；HTML 生成函数照抄字符串模板（见架构 4.5）。

### 2.12 模板分组选择 · /subpages/ip/ip-template-group-list/index

- **入口/参数**：ip-template-edit；`checkItemId`。
- **线框/交互**：行列表（`catalogs(type=SHOP_PAGE).name` + ✓），末行「不选择分组」；点击 `emit chooseOver{item}` → back。
- **状态**：空 Empty。
- **原生实现要点**：重构：并入 `pick-list?kind=templateGroup`。

### 2.13 海报模板列表 · /subpages/ip/ip-poster-list/index

- **入口/参数**：ip-edit/ip-detail 选择模式 `isSelectIp=true&selectId=`。
- **线框**：同 2.8，图标取 `metadata.iconUrl`，type=POSTER。
- **交互表**：选择模式同 2.8；管理模式点模板**无动作**（预览跳转被注释）；「新增模板」→ `ip-tableStickers-edit`（见第六节）。
- **状态**：同 2.8（不清 IpDesign）。
- **原生实现要点**：重构：与 2.8、2.14 合并为 `template-list?type=POSTER`。

### 2.14 桌贴模板列表 · /subpages/ip/ip-tableStickers-list/index

- **入口/参数**：管理菜单「桌贴模板管理」；ip-edit/ip-detail 选择模式。
- **线框**：同 2.13，type=TABLE_STICKERS。
- **交互表**：管理模式点模板 → `ip-tableStickers-preview?id=`；新增 → `ip-tableStickers-edit`；选择同 2.8。
- **状态/原生要点**：同 2.13。

### 2.15 桌贴模板预览 · /subpages/ip/ip-tableStickers-preview/index

- **入口/参数**：`id`。标题「<title>模板」。
- **线框**：
```
┌ <  xx模板                    ... ┐
│ [图标] 名称  创建人：xx            │
│ [模板][规则]                       │
│ ┌ 预览 ────────────────────────┐ │
│ │ 背景(widthFix)               │ │
│ │   [二维码 qrCodeX/Y,W/H × s] │ │
│ │   桌台码(tableX/Y,size × s)   │ │
│ │ 桌贴模版展示                  │ │
│ └──────────────────────────────┘ │
├──────────────────────────────┤
│             [编辑]               │
└──────────────────────────────┘
```
- **区域表**：`body` JSON（架构 4.4）；`s = 渲染高/原图高`；文字颜色直接用枚举字符串（BLACK/RED/WHITE 作 CSS 颜色名）；CENTER 时水平居中。
- **交互表**：「...」→ 删除（确认「请确认是否删除」→ `DELETE` → 1s 返回）；编辑 → `ip-tableStickers-edit?id=`；规则 Tab 静态。
- **状态**：每次显示先重置再拉取；删除失败 toast「删除失败」。
- **原生实现要点**：image `bindload` 拿 `detail.height`，再 `boundingClientRect` 拿渲染高；叠层 `position:absolute`。

### 2.16 桌贴模板编辑 · /subpages/ip/ip-tableStickers-edit/index

- **入口/参数**：`id`（编辑）；无 id 新增（含来自海报列表的新增）。
- **线框**：
```
┌ <  编辑模板                       ┐
│ [填写模板名称]  模板图标 [icon] > │
│ ┌桌贴展示页──────────────────────┐│
│ │ ① 背景图：未传→上传宫格；已传→ ││
│ │    预览(×删除) + 二维码 + 桌台码 ││
│ │ ② 设置二维码                    ││
│ │   宽度/高度（v）* ───●─── (0~原图宽)│
│ │   左边距（v）*    ───●───        ││
│ │   上边距（v）*    ───●─── (0~原图高)│
│ │ ③ 设置桌台号                    ││
│ │   字体大小 / 上边距 / 左边距*     ││ (CENTER 时隐藏左边距)
│ │   定位方式  绝对定位 >           ││
│ │   字体颜色  黑色 >               ││
│ └────────────────────────────────┘│
├──────────────────────────────┤
│              [发布]              │
└──────────────────────────────┘
```
- **区域表**：表单 `{title, type:TABLE_STICKERS, status:PUBLISHED, bodyFormat:TEXT, metadata{icon,iconUrl}, body{…}}`；滑杆最大值取原图宽/高（`imgDefault`）。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 上传背景 | 写 `backgroundUrl`，并设 `qrCodeW=qrCodeH=150` |
| 删除背景 × | `backgroundUrl=undefined`，回到上传态 |
| 滑杆 | 实时改 body；二维码宽高联动 |
| 定位方式 | ABSOLUTELY/CENTER；CENTER 隐藏左边距并居中显示 |
| 字体颜色 | 黑/红/白 |
| 发布 | 校验：名称（toast「请输入模板名称」）、背景（「请上传背景图片」）、所有可见滑杆值非空（「请输入<名称>」）→ 计算 `imgScale`、`scale` → body 转字符串 → POST/PUT → 1s 返回 |

- **状态**：编辑模式拉详情回填；「...」删除已注释（无动作）。
- **原生实现要点**：AtSlider → `<slider block-size show-value>`；坐标单位是原图像素，不要换成 rpx。

### 2.17 设备首页 · /subpages/equipment/index

- **入口/参数**：管理页；配置标题「接龙」（自定义导航不显示）。
- **线框**：
```
┌ InfoPage 头卡：设备 · 说明 · [+] ┐
├ 企业全部设备数 >  N 个  共有设备类型 10 种 ┤ ← 10 写死
├ 设备类型：[图]类型名 > ×5 + 查看更多 / Empty ┤
├ 设备工具：设备类型 · 设备分组 · 设备标签 · 设备巡检 ┤
├ 最新动态  查看全部>  Trends ┤
├──────────────────────────────┤
│        设备        │    管理    │
└──────────────────────────────┘
管理 Tab：设备类型管理 · 设备分组管理 · 设备标签管理 · 巡检模板管理
```
- **区域表**：设备数 `device(pageSize=1).total`；类型 `contents(EQUIPMENT_TEMPLATE_TYPE,PUBLISHED,5条)`，图标 `body.logo`；动态 `footprints(targetType=VINCI_CC_DEVICE)`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 头部 + | `setBackInfo(BasicTypeForm,{gotoUrl:equipment-edit?from=index,…})` → `/compon/list/select-type-list/index?type=EQUIPMENT_TEMPLATE_TYPE` → 选类型 → `equipment-edit?from=index&type=<id>` |
| 企业全部设备数 / 查看更多 | `equipment-list`（emit `defaultCatalog` 无人监听） |
| 设备类型行 | `equipment-list?type=<id>`（emit `BaseData` 无人监听） |
| 设备类型（工具/管理） | `setBackInfo(OtherTypeList)` → `/compon/list/template-list/index?type=EQUIPMENT_TEMPLATE_TYPE` |
| 设备分组 | `equipment-group-list?type=EQUIPMENT_GROU_MANAGE` |
| 设备标签 | `tag-group-list?type=EQUIPMENT_TAG` |
| 设备巡检 / 巡检模板管理 | `inspection-template-list` |
| 查看全部 | `trends-list?targetType=VINCI_CC_DEVICE` |

- **状态**：onShow 刷新；类型为空显示 Empty（28vh）。
- **原生实现要点**：同 2.1 的 info-page 组件。

### 2.18 设备列表 · /subpages/equipment/equipment-list/index

- **入口/参数**：`shopId`（门店/铺位进入）、`type`（类型行进入，用于宫格预选，实际未参与查询）、`from`。
- **线框**：
```
┌ 筛选类型 [分组]  宫格：分组… ┐
├ 🔍 name                       ┤
│ [全部类型 ▾]   [不限标签 ▾]    │
│ 现有设备 N 个                  │
├ ┌[封面]────────────────────┐ ┤
│ │ 设备名 [类型名]            │ │
│ │ ⏰ 2026-01-02 10:00 管理员：xx │
│ │ [标签]…        巡检状态 正常 [图]│
│ │ ...                  填写巡检 │ │
│ └──────────────────────────┘ │
├ [新增设备]    [批量操作] ──────┤
│ 批量态：[编辑标签][回收][取消编辑] │
└──────────────────────────────┘
```
- **区域表**

{cols: 22% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 分组宫格 | `catalogs(type=EQUIPMENT_GROU_MANAGE,PUBLISHED)` | CustomGridChecked |
| 类型下拉 | 固定 3 个生产设备（EQUIPMENT_OPTIONS）+ `contents(EQUIPMENT_TEMPLATE_TYPE)` 的 `{name:title,type:id}` | picker |
| 标签 | `filterConfig.tags`：1 个显示名，多个「xx 等N个标签」 | — |
| 卡片 | 封面 `metadata.cover`；`name`；类型 `metadata.type.name/title`；`createdTime`；管理员 `creator.name`；`tags`；状态 `status=='abnormity'?异常(红):正常(绿)` | Table、ContactPlugin |

- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 卡片 | `equipment-info?id=&shopId=` |
| 填写巡检 | `equipment-inspection?id=` |
| 「...」 | ActionSheet 删除 → 确认「确认删除此设备？删除后相应设备码将会永久失效」→ `DELETE /cc/v1/device/{id}` |
| 标签筛选 | tag-select-list（EQUIPMENT_TAG）→ 1 个传 `tagId`，多个传 `tagIds` |
| 新增设备 | `setBackInfo(BasicTypeForm, gotoUrl=equipment-edit?shopId=&from=list)` → select-type-list |
| 编辑标签（批量） | 确认 → tag-select-list → 每条 `PUT /cc/v1/devices/{id}` tags（`eid=原 id`）→ toast「编辑标签成功」 |
| 回收（批量） | 确认 → 逐条 DELETE → toast「回收成功」 |

- **状态**：20/页，下拉刷新、触底；空 Empty；未勾选 toast。
- **原生实现要点**：同 2.2；「设备巡检/设备关联」两个卡片工具已隐藏（`tools` 未传），不重构。

### 2.19 设备详情 · /subpages/equipment/equipment-info/index

- **入口/参数**：`id`、`shopId`；也是设备小程序码的落点。
- **线框**：
```
┌ <                            ... ┐
│ 设备名                            │
│ 查看设备信息 >      [▣ 设备码]     │
├ 当前设备状态           正常/异常  ┤
├ 最新动态           查看全部>      ┤
│  巡检·正常  2026-01-02 10:00 张三  │ / 暂无巡检动态
├ 设备标签 >  [标签]… / 暂无标签     ┤
├ 巡检项目统计                       ┤
│  项名   近20次出现过 n 次异常       │
├──────────────────────────────┤
│           [填写巡检]               │
└──────────────────────────────┘
浮层「设备信息」：所属门店 · 巡检模板 · 责任人 · attributeList · control_list(text/image)
浮层「设备码」：设备码卡(标题·名称·码图·扫码设备码·开始巡检) + [保存到相册]
```
- **区域表**：详情 `GET /cc/v1/devices/{id}` 解析 metadata 各 JSON；状态取 `scannerdevice(deviceId,pageSize 20)[0]`；统计：对 20 条记录的 `additionalProp1[i].status===false` 计数；码图 `xc qr-codes/unlimit` 的 `data.url`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 查看设备信息 / 设备码 | 打开对应浮层 |
| 保存到相册 | `getImageInfo(url) → saveImageToPhotosAlbum` → toast「保存成功！」；失败弹窗提示检查权限 |
| 查看全部 | `equipment-inspection-record?id=&shopId=`（并设标题为设备 title） |
| 最新一条 | `equipment-inspection-info?id=<记录id>` |
| 设备标签 | tag-select-list → `PUT /cc/v1/devices/{id} {id,name,tags}` |
| 「...」 | ActionSheet 删除（编辑项已注释）→ 确认 → `DELETE /cc/v1/device/{id}` → 1s 返回 |
| 填写巡检 | `equipment-inspection?id=` |

- **状态**：onShow 全部重拉；无记录显示「暂无巡检动态」「近20次未出现异常」。
- **原生实现要点**：设备码保存需 `scope.writePhotosAlbum`，拒绝时引导 `wx.openSetting`（基础库已有 `openPhotoSave` 可参考）。

### 2.20 新建设备 · /subpages/equipment/equipment-edit/index

- **入口/参数**：select-type-list 回跳 `?from=index|list&type=<类型id>[&shopId=]`；`getBackInfo("typeDetail")` 为所选类型对象。编辑分支（`id`）入口已注释。
- **线框**：
```
┌ <  创建                          ┐
│ [设备][设置]                      │
├ 基本信息 ─────────────────────── ┤
│ 设备名称* [请输入设备名称]          │
│ 设备类型*   茶饮机 >               │ (仅新建)
│ 所属门店*   请选择 >               │ (无 shopId 时)
│ 设备封面*   [+图]                  │
├ 责任人                 张三 >      ┤
│ 添加班组长、维修人员等，设备异常时将通知他们 │
├ 其他配置（自定义类型的 control_list）┤
│ 文本项 [请输入…]  /  图片项 [+图]    │
├──────────────────────────────┤
│              [提交]               │
└──────────────────────────────┘
设置 Tab：设备分组 > · 设备标签 >
```
- **区域表**：类型名 = `typeOptions(固定 7 + contents).find(type).title`；门店 `formData.shop.name`；责任人 `executor.nickName`；control_list 来自所选类型 `body.control_list`，巡检模板来自类型 `metadata.inspectionTemplate`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 设备类型 | `group-select-list?choose=true&checkItemType=EQUIPMENT_TEMPLATE_TYPE&type=type` → 非固定类型时带出 control_list 与 inspectionTemplate |
| 所属门店 | `/subpages/shop/shop-select-list/index?isBack=true`，`finishShopSelectList` 取第一家；`onHandleRemove` 清空 |
| 责任人 | 企微通讯录（单选，返回 staff） |
| 设备分组 | `group-select-list?type=group&checkItemType=EQUIPMENT_GROU_MANAGE` → catalogsId/Name |
| 设备标签 | tag-select-list（EQUIPMENT_TAG） |
| 提交 | 校验 名称 / 门店 / 封面（toast「请输入设备名称」「请选择所属门店」「请上传设备图片」）→ `GET 门店` → `POST /cc/v1/device`（架构 5.2）→ toast「操作成功」→ 1s：`from=index` 则 `redirectTo equipment-list?from=index`，否则返回；异常 toast「请求异常」 |

- **状态**：无加载态。
- **原生实现要点**：固定类型不显示「其他配置」；`executor`、`control_list` 等都要 `JSON.stringify` 后放 metadata。

### 2.21 巡检模板列表 · /subpages/equipment/inspection-template-list/index

- **入口/参数**：设备首页/管理（管理模式）；`compon/add/template-tool/basic-information`（`choose=true&checkItemId=`）。
- **线框**：搜索排序 · 行（图标 + 模板名 + 选择模式 ✓）· 选择模式末行「不选择巡检模版」· 管理模式底部「新增模版」。
- **交互表**：管理模式点行 → `inspection-template-edit?id=`；选择模式 → `emit chooseOver{row}` → back（「不选择」回传空串）；新增 → `inspection-template-edit`。选择模式标题改为「请选择巡检模板」。
- **状态**：20/页，下拉刷新、触底；空 Empty。
- **原生实现要点**：本页源码是带 `editPath` 默认参数的组件，原生直接写死路径。

### 2.22 巡检模板编辑 · /subpages/equipment/inspection-template-edit/index

- **入口/参数**：`id`（编辑）、`copy=true`（另存为新建，未见调用方）。
- **线框**：
```
┌ [巡检模板名称              ] ┐
├ 巡检项 ─────────────────────┤
│ ⊖ 1. [请输入巡检项名称]  ⌄⌃  │ ← 左滑/点⊖出「删除」
│ ⊖ 2. [                ]  ⌄⌃  │
│        [新增巡检项]           │
├──────────────────────────────┤
│            [保存]             │
└──────────────────────────────┘
```
- **交互表**：⊖ 打开该行滑动删除；删除移除该项；⌄⌃ 无动作；新增追加空项；保存校验「请输入模板名称」「至少需要一个巡检项」→ POST/PUT（架构 5.2）→ toast「操作成功」→ 返回。
- **状态**：默认一条空巡检项；onShow 编辑模式回填。
- **原生实现要点**：AtSwipeAction → 自建 movable-view 左滑删除；上下移图标保留为无动作（死按钮）。

### 2.23 填写巡检 · /subpages/equipment/equipment-inspection/index

- **入口/参数**：`id`（设备）；来自设备列表「填写巡检」与设备详情底部按钮。
- **线框**：
```
┌ 设备名                         ┐
│ 检查项目                        │
│ 1. 项名               [✓] [✗]   │
│ 2. 项名               [✓] [✗]   │
│ 上报设备状态为                   │
│   [ 正常 ]    [ 异常 ]           │
│ 备注 [请填写巡检备注        ]    │
│           [提交]（未完成半透明） │
└──────────────────────────────┘
```
- **区域表**：标题 `title`；巡检项优先 `metadata.inspectionTemplate.metadata.inspectionList`，否则 `metadata.inspectionList`；✓ 选中青色 `#13c2c2`、✗ 选中红 `#ff7875`。
- **交互表**

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| ✓ / ✗ | 设该项 `status=true/false` |
| 正常 / 异常 | `status=normal/abnormity` |
| 备注 | 1s 防抖写 `remark`（**不提交**） |
| 提交 | 所有项已选且已选整体状态才可提交；`getAccountInfo` → `POST /cc/v1/scannerdevice` → toast「操作成功」→ 2s 返回 |

- **状态**：不满足条件时按钮 opacity 0.5 且点击无反应；无巡检项时只需选整体状态。
- **原生实现要点**：**无扫码、无拍照**；路由统一用小写 `equipment-inspection`。

### 2.24 设备检查记录 · /subpages/equipment/equipment-inspection-record/index

- **入口/参数**：`id`（设备）、`shopId`。导航栏青色 `#13c2c2` 白字。
- **线框**：
```
1月
 02  今天
     ┌ 巡检·正常           > ┐
     │ 10:00  张三           │
     └───────────────────────┘
 01  周四 …
```
- **区域表**：`scannerdevice(deviceId,shopId,sort=createdTime,desc)` 按 年→月→日 分组；名称·状态（normal 正常，否则异常，颜色区分）；时间 HH:MM；`creator.name`。
- **交互表**：点条目 → `equipment-inspection-info?id=`。
- **状态**：加载中；`data.length<20` 视为到底；源码未接触底加载（只拉第一页）。
- **原生实现要点**：分组结构用数组 `[{month, days:[{day, week, items}]}]` 代替嵌套对象，便于 wx:for。

### 2.25 巡检记录 · /subpages/equipment/equipment-inspection-info/index

- **入口/参数**：`id`（记录）；入口众多（设备详情、记录页、各动态页）。
- **线框**：
```
┌ AtCard ─────────────────────────┐
│ 张三 填写的巡检任务  2026-01-02 10:00:00 │
│ 设备名 >                  正常/异常 │
│ 巡检项目                          │
│ 1. 项名                    ✔/✖    │
└──────────────────────────────────┘
```
- **区域表**：执行人 `metadata.executorId`；`createdTime`；`device.name`；状态判断写成 `status=="adnormity"`；项目 `metadata.additionalProp1`。
- **交互表**：无（设备名 > 无动作）。
- **状态**：onShow 拉取。
- **原生实现要点**：状态与执行人字段按第六节修正（`abnormity`、`creator.name`）。

### 2.26 设备分组 · /subpages/equipment/equipment-group-list/index

- **入口/参数**：`type=EQUIPMENT_GROU_MANAGE`；二级 `pid,level,name`。配置标题「内容库分组」，运行时改为「设备分组」或分组名；开启下拉刷新。
- **线框**：同 2.5；二级卡片：封面、设备名、类型名、状态、勾选框（移除态）。
- **交互表**：同 2.5，差异：添加 → `equipment-select-list?mode=multi&type=EQUIPMENT_GROU_MANAGE`（emit `openShopSelectList{selectedIds, catalog}`）；加入/移除写 `PUT /cc/v1/devices/{id}` `catalogs=[catalogInfo]` / `[{默认分组,default}]`；点设备 → `equipment-info?id=`。
- **状态/原生要点**：同 2.5，重构并入 `catalog-list?kind=device`；非设备 type 分支（FILE_GROUP_MANAGE → content-select-listsc）在本入口不可达。

### 2.27 选择设备 · /subpages/equipment/equipment-select-list/index

- **入口/参数**：equipment-group-list 二级「添加」。配置标题「任务列表」，自定义页头「选择设备」。
- **线框/交互**：同 2.6；列表 `device(name=搜索词, sellerId)`；按钮「加入/已添加」逻辑与回传事件同 2.6。
- **状态**：20/页，触底加载。
- **原生实现要点**：同 2.6；重构并入 `member-picker?kind=device`。

### 2.28 选择列表 · /subpages/equipment/group-select-list/index

- **入口/参数**：equipment-edit；`type=type`（设备类型：固定 7 + contents EQUIPMENT_TEMPLATE_TYPE，名称=title）或 `type=group`（`catalogs(type=EQUIPMENT_GROU_MANAGE)`）；`checkItemId`。
- **线框/交互**：同 2.12，末行「不选择分组」；点击 `emit chooseOver{item}` → back。
- **原生实现要点**：重构：并入 `pick-list?kind=deviceType|deviceGroup`。

## 三 · 关键状态与流程

{cols: 26% auto}

| 流程 | 状态迁移 |
|---|---|
| 门店号加好友 | `contactDTO.preH5Valid` 1=必须加好友（列表显示「关闭加好友」）↔ 0（显示「开启加好友」）；全局总开关 `preh5config.open` 覆盖全部门店号 |
| 门店号模板 | 新建即 PUBLISHED；预览页可停用（UNPUBLISHED），停用后选择模式不再列出 |
| 设计器展示页 | strangerConfig（非好友，showType=1）↔ friendConfig（好友，showType=2） |
| 设备状态 | 列表/详情取 `status` 或最新巡检 `status`：`normal` 正常 / `abnormity` 异常 |
| 巡检表单 | 未完成（半透明不可点）→ 全部项已选 + 整体已选 → 可提交 → 返回 |
| 选择页回传 | 列表类选择页「选中→emit→back」；门店号/设备加入分组「点一次 emit 一次、不返回」 |

## 四 · 公共与领域

{cols: 30% auto}

| 归属 | 内容 |
|---|---|
| 公共（01） | InfoPage、Table、Filter、CustomGridChecked、EchartsOptions、CustomEcharts、Trends、ContactPlugin、ImageUpload、Empty、BottomBtnGroup、DocHeader；tag-select-list、trends-list、select-type-list、template-list、shop-select |
| 领域（70） | 门店号卡片、欢迎语表单（WelcomeModel）与预览（Welcome）、模板列表（三种 type 同构）、热区设计器、桌贴坐标编辑与预览、服务端合成参数拼装、设备卡片、巡检表单与时间轴、pick-list 三页 |

## 五 · 原型与代码的对应

{cols: 30% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 门店号首页 | `subpages/ip/index.tsx` | 可达 |
| 门店号表单提交 | `store/Ip/actions/submitIpFormAction.ts` | 可达 |
| 热区数据与操作 | `store/IpDesign/actions/*.ts`、`consts.ts`、`formats/generateHtml.ts` | 可达 |
| 设计器界面 | `subpages/ip/ip-template-design/**` | 可达 |
| 桌贴合成 | `ip-all-list/index.tsx` `previewTableSticker` | 可达 |
| 海报合成 | `ip-detail/index.tsx` 海报 `selectIp` 回调 | 可达 |
| 巡检 | `subpages/equipment/equipment-Inspection/index.tsx` | 可达（目录大写） |
| 设备码 | `equipment-info/index.tsx` + `taro-base/services/xc/miniapps.ts` | 可达 |
| IpTableStickers slice | `store/IpTableStickers/**` | 注册未用 |

## 六 · 与实际运行的差距

未做真机/开发者工具截图核对。下表为源码内可见的不一致；按重构原则直接修正，写"原行为 → 重构后行为"。标「需后端确认」的只核对接口字段，不改产品口径。

{cols: 22% 36% auto}

| 处 | 原行为 | 重构后行为 |
|---|---|---|
| ip-detail 保存到相册 | `qrcode` state 是页面路径字符串 `subpages/customer/user-detail-new/index?id=…`，保存必失败；浮层显示的却是 `metadata.posterQrCode` | 浮层与保存用同一张图：`wx.downloadFile(metadata.posterQrCode)` 得临时路径 → `wx.saveImageToPhotosAlbum`；拒绝授权时 `wx.showModal` 引导 `wx.openSetting` |
| ip-detail 选门店号模板 | 直接取 `checkItem.metadata.welcomeModel`（JSON 字符串）的属性，欢迎语写空；ip-all-list 批量有 parse | 抽 `parseWelcome(str)`（JSON.parse + 容错），单个与批量两处共用 |
| ip-edit 提交海报/桌贴 | posterVo 恒取默认常量（billDefault/tableDefalut 第 0 项）并合并不存在的 `currentPosterContent.posterVo`，只记 id/title | posterVo 由所选模板（contents）的模板体生成，与 ip-detail 海报合成同一取法；未选模板时才用默认 |
| ip-template-preview 二维码叠层 | 读 `ipConfig.strangerConfig.configList[0]`，新模板无 configList，叠层尺寸 0 | 从当前模板结构的二维码热区取坐标；取不到时不画叠层 |
| ip/index 两个动态卡 | 门店号与渠道码动态写同一 state，后返回者覆盖 | 两个字段分别存，各自渲染 |
| ip-all-list 下载桌贴 | qrCode / qrCodeAvatar 做 `https→http` 替换后传合成接口 | 统一用 https 原址（需后端确认合成服务可拉 https 图） |
| 设备小程序码 | `qr-codes/unlimit` 传 `query: id=…`，页面只读 `router.params.id`，扫码进入拿不到 id | 生成时传 `scene=<id>`、`page=subpages/equipment/equipment-info/index`；详情页 onLoad 先取 `options.id`，否则 `decodeURIComponent(options.scene)` |
| equipment-inspection 提交 | 备注防抖写 `remark` 但不提交；记录详情执行人读 `metadata.executorId`（从未写入） | 提交带 `metadata.remark`（需后端确认字段）；详情执行人改读提交时已写的 `creator.name` |
| equipment-inspection-info 状态 | 判断写成 `adnormity`，异常记录显示「正常」 | 按后端真实枚举 `normal` / `abnormity`（与提交页、列表一致），抽 `statusText()` 共用 |
| equipment-inspection-record | 未接触底分页，只显示前 20 条 | 触底加载，`data.length<20` 结束 |
| equipment-info 当前状态 | scannerdevice 未带 sort，取 `data[0]` | 带 `sort=createdTime,desc&limit=1`（需后端确认参数） |
| 设备首页「设备类型」行 | 跳 `equipment-list?type=`，列表里类型过滤被注释 | 按 type 过滤并选中对应宫格（需后端确认 device 列表支持 type） |
| ip-detail 动态 | footprints `targetType=task_v2` | 改为 `VINCI_SC_PLACE`（需后端确认） |
| 巡检模板编辑上下移 | 图标无动作 | 实现上移/下移排序 |
| 页面回传 | eventChannel、`setBackInfo/getBackInfo`、onShow 读全局三种并存 | 统一 `wx.navigateTo` 的 `eventChannel`；选类型/选门店等 01 页同样改 eventChannel |
| 目录大小写 | `equipment-Inspection` 目录与小写路由不一致 | 路由与目录统一小写 |
| 重复页面 | 三个行选择页、三个模板列表、两个分组管理、两个"加入分组"选择页各自一套 | 合并为 `pick-list`、`template-list`、`catalog-list`、`member-picker`，以 `kind`/`type` 区分（见台账一节） |
| 统计写死 | 扫码次数/扫码人数/加好友人数/进群人数恒 0；设备首页「共有设备类型 10 种」写死 | 原为占位：设备类型数改读类型列表长度；扫码类指标接口未定前隐藏（七·U1） |
| ip-poster-list | 「新增模板」进桌贴编辑页（存为 TABLE_STICKERS）；管理模式点行无动作 | 默认隐藏「新增模板」，管理模式只读（七·U2） |
| 菜单死项 | 渠道码标签、更多工具、分享到微信无动作；异常扫描/扫码查询/管理日志 toast「开发者」 | 无动作项隐藏；三项保留入口，toast 改「开发中」（七·U3） |

## 七 · 待确认与规划

- [[待确认: U1 门店号首页「扫码次数」与详情「扫码人数/加好友人数/进群人数」接哪个统计接口——建议默认：接口定前隐藏这几项，不显示 0]]
- [[待确认: U2 海报模板是否允许在手机端新建（原「新增模板」误进桌贴编辑）——建议默认：手机端只选不建，隐藏「新增模板」，海报由 PC 端维护]]
- [[待确认: U3 管理 Tab「门店号异常扫描 / 扫码查询 / 管理日志」及渠道码标签、更多工具、分享到微信等未实现入口是否保留——建议默认：无动作的隐藏，三项保留并提示「开发中」]]
- [[规划: 实现 `pick-list`、`template-list`、`catalog-list`、`member-picker` 四个合并页与 `ipStore.js` 单例]]
