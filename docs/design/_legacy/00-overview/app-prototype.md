---
title: 应用壳与全局 原型
subtitle: 启动闪屏 · Tab 壳 · 版本切换 · 我 / 服务指引 · 13 个共享杂项页 · src/native 原生商品与卡券页 的逐页界面与交互
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/page-tabBar/index.module.scss, src/pages/tool/index.tsx, src/pages/index/index.tsx, src/pages/index/components/activity-card-one/index.tsx, src/pages/index/me/index.tsx, src/pages/index/guide/index.tsx, src/pages/me/index.tsx, src/subpages/search-city/index.tsx, src/compon/staff-select-list/index.tsx, src/pages/subpackage/attachment/attachment-edit/index.tsx, src/config/contact.ts, src/components/Upload/index.tsx, src/pages/subpackage/success/index.tsx, src/pages/subpackage/market/market-pay/index.tsx, src/pages/subpackage/template/template-list/index.tsx, src/pages/subpackage/template/template-manage-list/index.tsx, src/pages/subpackage/secondMenu/index.tsx, src/pages/subpackage/sidebar/bind-desk/batch-add/index.tsx, src/pages/subpackage/sidebar/bind-desk/poster/index.tsx, src/subpages/product/index.tsx, src/subpages/shop/shop-list/index.tsx, src/native/page/commonpage/navigator/navigator.*, src/native/page/workspace/product/product.*, src/native/page/workspace/productAdd/productAdd.*, src/native/page/workspace/productUnit/*, src/native/page/workspace/productNorm/*, src/native/page/workspace/productAttr/*, src/native/page/workspace/takeaway/catalogs_ta/*, src/native/page/workspace/takeaway/productAdd_ta/*, src/native/page/workspace/assistantShopList/*, src/native/page/workspace/couponActivity/couponList/*, src/native/page/workspace/couponActivity/createCoupon/*, src/native/config/shop.js, src/native/utils/util.js, taro-base/services/cc/contents.ts, taro-base/services/sc/contents.ts, taro-base/services/sc/shop.ts, taro-base/services/sc/place.ts, taro-base/services/sc/tags-sc.ts, taro-base/config/methods.ts, taro-base/utils/shop.ts, taro-base/components/Poster]
---

> **一分钟读懂**
> **① 从哪进来** —— 冷启动 `main/index` 闪屏 → 企微内 `redirectTo` 壳 `pages/page-tabBar/index`；杂项页都是业务模块 `navigateTo` 进来的"工具页"，靠 query 或 eventChannel 收参、回传。
> **② 主屏长什么样** —— 壳 = 当前 Tab 的整页内容（各自自绘 10vh 高的顶部标题栏，`navigationStyle: custom`）+ 固定底栏（图标 50px 高 + 24px 文字，选中 `#13c2c2`，未选 `#999`）。
> **③ 关键操作** —— 切 Tab（不入栈）· 管理页"版本切换"（白名单 ADMIN）· 杂项页"确认/保存"后 emit 给上一页并 `navigateBack`。
> **④ 公共与领域** —— 壳、杂项页是公共的；Tab 内容和调用杂项页的业务页归各模块。
> **⑤ 与现状的差距** —— 成功页用 `switchTab` 跳非 tabBar 页、模板页对未知 `type` 会崩、原生卡券"选择模式"取不到选中项、新建类目死链等源码缺陷，重构时直接修（每节"重构调整"与第六节写明"原行为 → 重构后"）；同功能多套页合并，22 页 → 10 个原生页。
>
> 合同见 [应用壳架构](app-architecture.md)，进度见 [应用壳台账](app-implementation.md)。

## 一 · 入口与位置

{cols: 30% 30% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 小程序冷启动 / 企微工作台打开 | `main/index/index` → `pages/page-tabBar/index` | `isQy()` |
| 普通微信打开 | 原 `main/index/index` → `pages/subpackage/market/market-list/index`（30）；重构后壳 `onLoad` 直接 `redirectTo` 商城 | 非企微 |
| 管理 Tab ›"版本切换" | `reLaunch` 壳 | 原：白名单企业 + ADMIN；重构后不做 |
| 首页头像行 | `pages/index/me/index` | 企微 |
| 首页合作卡片 › 服务指引条目 | `pages/index/guide/index?id=` | ADMIN 且有合作计划 |
| 业务页 navigateTo | 杂项页 2.5–2.12、原生页 2.13–2.21 | 见各节"入口" |

## 二 · 主屏

### 2.1 启动闪屏 · `main/index/index`

**入口/参数**：小程序首页（`pages[0]`）；无参数。

**线框**

```
┌──────────────────────────┐
│ 飞冰互联（导航栏，白底黑字）│
├──────────────────────────┤
│                          │
│        [ Logo 图 ]        │  宽 50%，水平垂直居中
│                          │
└──────────────────────────┘
```

{cols: 20% auto 20%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| Logo | 固定图 `fdev.cdn.bcebos.com/20220307/91ab…png`，`mode=widthFix` | `image` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 自动（`useLayoutEffect`） | 企微：`redirectTo('/pages/page-tabBar/index')`；否则 `setTimeout 0` 后 `redirectTo('/pages/subpackage/market/market-list/index')` |

**状态**：无加载/空/错误态；停留时长取决于分包下载。

**原生实现要点 / 重构调整**：原行为——闪屏页 → `redirectTo` 分包里的壳 → 重构后——取消闪屏页，壳进主包作 `pages[0]`，壳 `onLoad` 里非企微 `wx.redirectTo` 商城（30），企微直接渲染首页 Tab；Logo 闪屏不再出现。

### 2.2 Tab 壳 · `pages/page-tabBar/index`

**入口/参数**：原为启动页 `redirectTo`、版本切换 `reLaunch`（重构后壳即 `pages[0]`）；query `key`（可选，`index|space|customer|data|manager`）指定初始 Tab。页面配置：`navigationStyle: custom`、`enablePullDownRefresh: true`、`backgroundColor: #F7F7F7`、`usingComponents: ec-canvas, contactPlugin`。

**线框**

```
┌──────────────────────────────┐
│ [当前 Tab 组件自绘标题栏 10vh] │  如"飞冰互联"/"管理"
│                              │
│      当前 Tab 组件内容         │  首页/互联/客户/数据/管理 五选一
│      （整页滚动，可下拉刷新）    │
│                              │
├──────────────────────────────┤  fixed bottom, z-index 9, 白底 + 阴影
│ [icon] [icon] [icon] [icon] [icon]
│  首页   互联   客户   数据   管理 │  图标高 50px，文字 24px
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 内容区 | `BaseComponent.find(key===changeKey).node`：`index`→`pages/index`，`space`→`pages/space`，`customer`→`pages/customer/customer-list`，`data`→`pages/data`，`manager`→`pages/tool` | 5 个 Tab 组件（归 10/20/30） |
| 底栏项 | `item.image` / `item.selectedImage`（`current==index`）+ `item.title`；`key` 为 `star-maps`/`task` 时用 100px 凸起大图标样式（新版不出现） | 自绘 `view` + `image mode=heightFix` |

**Tab 默认集（企微）**

{cols: 12% 10% 22% auto}

| key | 文字 | 可见 | 图标（未选 / 选中，fbbc.cdn.bcebos.com） |
|---|---|---|---|
| index | 首页 | 全员 | `20240220/fe72af…png` / `20240220/27392c…png` |
| space | 互联 | 仅 ADMIN | `20240320/a9dde6…png` / `20240320/ca0ab6…png` |
| customer | 客户 | 全员 | `20240320/be1138…png` / `20240320/9ce7d7…png` |
| data | 数据 | 全员 | `20240320/6869e2…png` / `20240320/23a829…png` |
| manager | 管理 | 全员 | `20240219/05668a…png` / `20240219/3dbf55…png` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点底栏项 | `setChangeKey(item.key)`、`setCurrent(index)`；**不跳页、不入栈**，前一个 Tab 组件卸载 |
| 下拉 | 触发当前 Tab 组件注册的 `usePullDownRefresh` |
| 分享（右上角） | 原：`useShareAppMessage` 返回 `{title:'自定义标题', path:'/pages/index/index?id=123', imageUrl:'分享图片链接'}`（占位值，path 未注册）→ 重构后：`{title:'飞冰互联', path:'/pages/page-tabBar/index'}`，不带 imageUrl（用默认截图） |

**状态**：列表未加载完成前底栏为空（`list=[]`），内容区已渲染首页；职位接口失败时 `position` 为 undefined → "互联"被过滤；`appletCustom.custom` 为真时以企业配置为准。

**原生实现要点**：

- 不用 `app.json tabBar`；壳做成主包首页，5 个 Tab 做成自定义组件。原行为——切走即卸载、切回重新请求 → 重构后——首次切到时创建（懒加载），之后用 `hidden` 保留状态与滚动位置，切回时调组件 `onTabShow()` 静默刷新。
- 组件内的 `onPullDownRefresh` / `onReachBottom` 需由壳页面转发：`selectComponent('#tab').onPullDownRefresh()`。
- 自定义导航：每个 Tab 组件自带 10vh 标题栏；状态栏高度用 `wx.getSystemInfoSync().statusBarHeight`。
- 底栏加 `padding-bottom: env(safe-area-inset-bottom)`（原代码未适配 iPhone 安全区，重构直接补上）。
- 职位接口失败时原代码静默隐藏"互联"并让管理页只剩标题 → 重构后：职位取不到时在内容区显示"未获取到员工身份，下拉重试"，不渲染空管理页。

### 2.3 版本切换条目 · 管理 Tab 内（`pages/tool`）

**入口/参数**：壳 key=manager。管理页其余内容（newList 卡片宫格）归 10 模块。

**线框**

```
┌──────────────────────────────┐
│            管理               │ 10vh 白底黑字标题
├──────────────────────────────┤
│ 版本切换            体验新版 > │ ← AtListItem，仅白名单企业 ADMIN
├──────────────────────────────┤
│ ┌ 管理和安全 ───────────────┐ │
│ │ 企业管理 安全中心 标签中心 商务中心 │ ← newList（归 10）
│ └──────────────────────────┘ │
│ ……                            │
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 版本切换行 | 标题"版本切换"；右文 `version=='newVersion' ? '回到旧版' : '体验新版'` | `AtListItem arrow=right` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点"版本切换" | `showModal({content:'确定要进行版本切换吗?'})` |
| 弹窗确认 | `showLoading('切换中...')` → 2s → `reLaunch('/pages/page-tabBar/index')`，随后写 `manager-version` 取反 |
| 菜单项 `todo:true` | `showModal('功能开发中，敬请期待', 知道了)` |
| 菜单项正常 | `Taro[navigateType || 'navigateTo']({url})` |

**状态**：`sellerId`/`position` 异步到达前不显示切换行。

**原生实现要点 / 重构调整**：重构后无版本开关，此行不做（台账排除项）；管理 Tab 直接渲染 newList。

### 2.4 我 · `pages/index/me/index`

**入口/参数**：首页头像行 `navigateTo`；无参数。标题"我"。

**线框**

```
┌──────────────────────────┐
│ 我                        │
├──────────────────────────┤
│ ┌──────────────────────┐ │
│ │[icon] 我的订单       >│ │
│ │[icon] 我的兑换券     >│ │
│ └──────────────────────┘ │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 列表卡片 | 两行固定菜单，图标 `feibingassets…/待收货.svg`、`…/收藏.svg` | `Card` + `AtListItem` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 我的订单 | `navigateTo('/pages/subpackage/order/order-list/index?type=corp')`（30） |
| 我的兑换券 | `navigateTo('/pages/subpackage/coupon/coupon-list/index')`（30） |

**状态**：纯静态。**原生实现要点**：`AtListItem` → 自建 `list-item` 组件（图标 + 标题 + 右箭头 + 下边框）。

### 2.5 服务指引 · `pages/index/guide/index`

**入口/参数**：首页 `activity-card-one` 指引条目、`subpages/connect/connect-partners-school`（20）；`id` = cc 内容 ID。配置 `enablePullDownRefresh: true`。

**线框**

```
┌──────────────────────────┐
│ {content.title}           │ ← setNavigationBarTitle
├──────────────────────────┤
│  富文本 body（HTML）        │ padding 20px；img 宽 100% 高 900px
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 标题 | `data.title` | 导航栏 |
| 正文 | `data.body`（HTML 字符串） | `dangerouslySetInnerHTML` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 / 每次 onShow | `showLoading('加载中')` → `GET /cc/v1/contents/{id}` → 渲染 → `hideLoading` |
| 下拉 | 重新请求，`stopPullDownRefresh` |

**状态**：原——加载中 loading，失败时 loading 不关 → 重构后——请求 `finally` 关 loading，失败显示"内容加载失败，下拉重试"。**原生实现要点**：`rich-text nodes="{{body}}"`；样式规则 `image {width:100%;height:900px}` 需写成 `rich-text` 内联样式替换，或用 towxml/mp-html 组件。

### 2.6 选门店（标题 SOP）· `subpages/search-city/index`

**入口/参数**：`compon/staff-select-list`（01）"执行配置 › 门店"行。query：`role`（固定传 `ADMIN`）· `nickName`（员工企微 userid）· `sleerId`（企业 ID，原拼写）· 可选 `level`（默认 0）、`addressCode`、`type`（0 地区 / 1 标签）、`pageUrl`。

**线框**

```
┌──────────────────────────┐
│ SOP                       │
├──────────────────────────┤
│ [🔍 请输入门店名     ][查询]│ AtSearchBar
│ ┌ 门店列表 ─────────────┐ │
│ │[图] 门店名A          >│ │
│ │[图] 门店名B          >│ │
│ │       下一页 / 我也是有底线的哦~ │
│ └──────────────────────┘ │
│   （无数据：暂无数据）       │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 搜索 | `nameLike` | `AtSearchBar actionName=查询` |
| 地区宫格 | 代码保留但已注释（`CustomGrid`），空容器 | — |
| 门店列表 | `item.name`、`item.media[0].url` 缩略图 | `Card` + `AtListItem arrow=right` |
| 翻页 | `nextPage ? '下一页' : '我也是有底线的哦~'`，点击加载 | `view` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 | `GET /sc/v1/sellers/{sellerId}/shops?pageNum=1&pageSize=20&nameLike=&sellerIds=<sleerId>`（ADMIN）；非 ADMIN 加 `wxStaffId=nickName`；AREA_MANAGER 先 `GET /sc/v1/sellers/{sellerId}/tags?staffUserId=` 取战区标签 `wxTagIds`，取不到 toast"您未绑定战区无法查询"；同时 `GET …/shops/count?type=0|1` 取地区/标签统计（结果仅用于已注释宫格） |
| 查询 | 重置页码，按名称重新加载 |
| 点门店 | `setBackInfo('shop_info2', item)` → `navigateBack({delta: level+1})`；上一页 `getBackInfo('shop_info2')` 读取 |
| 下一页 | `pageNum++` 追加 |

**状态**：无 loading；空显示"暂无数据"；不支持下拉/触底。

**原生实现要点 / 重构调整**：本页与 01 `compon/shop-select`、原生 `assistantShopList`、60 的多个选门店页是同一功能的多套实现 → 重构后并入 60 统一选择页 `subpages/shop/picker?kind=shop&mode=single`，本页不单独做。原行为——标题写"SOP"、query `sleerId` 拼写错、`setBackInfo('shop_info2')` 内存回传 + `navigateBack({delta: level+1})`、点"下一页"手动翻页 → 重构后——标题"选择门店"，参数用 `sellerId`，回传走 eventChannel `picked`，触底自动分页；ADMIN / 经理 / 督导的门店范围规则（`wxStaffId`、战区 `wxTagIds`、"您未绑定战区无法查询"）照搬进 picker。

### 2.7 添加附件 · `pages/subpackage/attachment/attachment-edit/index`

**入口/参数**：门店号模板/桌台模板欢迎语（70 `ip-template-edit`、`ip-tableTemplate-edit` 的 welcomeModel）、门店号 store action、日历动作编辑（10 `calendar/action-edit`）、铺位编辑（60 `place-edit`）。无 query；编辑时上一页通过 eventChannel 事件 `updata` 推送附件对象。

**线框**

```
┌──────────────────────────────┐
│ 添加附件                      │
├──────────────────────────────┤
│ 附件类型      [图片][链接][小程序] │ 三个小按钮，选中为 primary
│ 封面          [+ 上传]         │ Upload length=1
│ 链接*         [__________]     │ ┐
│ 链接标题*     [__________]     │ │ type=link
│ 链接摘要*     [__________]     │ │
│ 有效期(分)*   [15________]     │ ┘
│ 标题*         [__________]     │ ┐
│ appId*        [__________]     │ │ type=miniprogram
│ 路径*         [__________]     │ │
│ 原始ID        [__________]     │ ┘
│ 发送欢迎语                [开关]│ noticeType 0=开 1=关
├──────────────────────────────┤
│           [ 确认 ]             │ 底部固定
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么（字段 → 数据） | 组件 |
|---|---|---|
| 类型 | `type`：image/link/miniprogram（`config/contact.ts`） | `AtButton size=small` ×3 |
| 封面 | `imageUrl`（上传后 URL） | `components/Upload`（`AtImagePicker` + `POST /sc/v1/sellers/{sellerId}/files`） |
| 链接区 | `link`、`urlTitle`、`urlDesc`、`linkExpire`（默认 15） | `AtInput`（链接框叠了一个原生 `Input` 以支持超长） |
| 小程序区 | `title`(≤64)、`appId`、`page`、`originalId` | `AtInput` |
| 欢迎语开关 | `noticeType`（0 发送 / 1 不发送，默认 0） | `AtSwitch color=#13c2c2` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| eventChannel `updata` | 回填：展开 `linkTrackConfig`、`miniprogram`；`imageUrl = urlPic || picUrl || imageUrl` |
| 确认 | 按类型校验（必填项见下）→ 组装 `addData` → `eventChannel.emit('addItem', addData)` → `navigateBack` |

**回传结构 `addData`**：`{type, noticeType}` + image：`imageUrl`；link：`link, linkExpire:number, linkTrackConfig{urlTitle, urlDesc, urlPic, saveAsRadarLink:false, advance}`；miniprogram：`originalId, miniprogram{appId, page, picUrl, title}`。

**校验**：image 封面必填；link 链接/标题/摘要必填（封面不校验）；miniprogram 标题/appId/路径/封面必填；失败 toast 对应文案（如"链接不能为空"）。

**状态**：无加载；上传中无提示。**原生实现要点**：类型按钮用 `view` 切换样式；上传用 `wx.chooseMedia` + `wx.uploadFile`（`name=part`、`formData{type:IMAGE, catalogId:seller, catalogName:企业内部}`）；`this.getOpenerEventChannel()` 收发事件。

### 2.8 成功页 · `pages/subpackage/success/index`

**入口/参数**：`market-pay`（30）支付完成 `redirectTo('?type=pay')`；`type`：`pay`（唯一有效入口）/ `connect` / `peoplePackage` / `product`（无调用方）。标题为空。

**线框**

```
┌──────────────────────────┐
│                          │
│        ( ✓ ) 64px         │ #13c2c2
│        支付完成            │
│     您可能需要以下操作      │
│  [ 返回商城 ] [ 查看订单 ]  │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 图标 | `check-circle` | `AtIcon` |
| 文案 | pay"支付完成"；connect/peoplePackage"操作成功"；product"发布完成" | `view` |
| 按钮 | 见交互 | `AtButton type=primary` ×2 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 返回商城（pay） | 原：`switchTab` 到非 tabBar 页，**调用失败无反应** → 重构后：`wx.redirectTo('/pages/subpackage/market/market-list/index')` |
| 查看订单（pay） | `redirectTo('/pages/subpackage/order/order-list/index')` |
| connect / peoplePackage / product 分支 | 原：无调用方，且"返回主页"`switchTab('/pages/index/index')` 未注册 → 重构后：只实现 `type=pay` 一种，其余分支不做 |

**状态**：静态。**原生实现要点**：`icon type=success size=64 color=#13c2c2`；两个按钮都用 `redirectTo`，避免支付页留在栈里。

### 2.9 模板选择 · `pages/subpackage/template/template-list/index`

**入口/参数**：`subpages/poi/pob-list`（60，`type=POB_TEMPLATE&title=创建商业体`）、`subpages/team/index`（40，`TEAM_TEMPLATE`）、`subpages/poi/index`（60，`CERT_TEMPLATE`）、2.10 模板管理"添加模板"。query：`type` 模板类型 · `url` 选中后跳转的编辑页（encode）· `title`（默认"添加模板"）· `taskParentId`。配置 `navigationStyle: custom`。

**线框**

```
┌──────────────────────────────┐
│ <   {title}                  │ 自绘标题栏
├──────────────────────────────┤
│ 主点位                        │ catalogName
│ [icon] [icon]                 │
│ POI点位                       │
│ DTC点位                       │
│ [icon][icon][icon]            │ 宫格，icon+name
│ 小程序点位 POS点位 电商点位      │
│ ……                            │
│ （无模板：Empty）               │
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 顶栏 | 返回箭头 + `title` | 自绘 |
| 平台模板（Tab 0） | 页内常量 `platformTemplateMap[type].templateList`：`catalogName` + `children[{type, name, icon, id?}]` | `AtTabs`（tabList 为空，只显示 pane 0）+ 宫格 |
| 自定义模板（Tab 1） | `GET /sc/v1/sellers/{sellerId}/contents?type=<type>&pageNum&pageSize=10`，按 `catalogs[0]` 分组 | **不可见**（tabList 被注释） |

**平台模板常量**：`POI_TEMPLATE`（主点位 POI_MAIN；DTC 点位 POI_MINIPROGRAM/POI_POS/POI_ECOMMERCE；O2O 点位 POI_MEITUAN/POI_REDBOOK；电商点位 POI_JD/POI_DY/POI_KS/POI_TAOBAO）· `POB_TEMPLATE`（商业体 POB_MAIN）· `TEAM_TEMPLATE`（门店团队 3 项、管理团队 3 项 ×2，无 type）· `STAFF_TEMPLATE` · `IP_TEMPLATE` · `SHOP_TYPE_MANAGE` · 其余空表。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 返回 | `navigateBack` |
| 点平台模板 | 有 `url`：`navigateTo(decode(url).replace('preview','edit') + '?templateId=<id>&type=<item.type>')`；无 `url`：`navigateTo(item.url)` |
| onShow | 重新拉自定义模板（结果不可见） |

**状态**：原——`type` 不在常量表时 **`undefined.map` 报错白屏**（如 `CERT_TEMPLATE`）；templateList 为空显示 Empty → 重构后——未知 `type` 与空表一律显示 Empty。

**原生实现要点 / 重构调整**：常量表搬成 `template-map.js`；`AtTabs` 与不可见的"自定义模板"Tab 及其 onShow 请求去掉；用系统导航栏（标题 `title`），不再自绘。本页与 2.10 合并为一页 `pages/subpackage/template/index`：`mode=pick` 即本页平台模板宫格。

### 2.10 模板管理 · `pages/subpackage/template/template-manage-list/index`

**入口/参数**：`subpages/shop/index`（60，`SHOP_TEMPLATE`）、`subpages/product/index`（80，`PRODUCT_TEMPLATE`）、`subpages/team/index`（40，`TEAM_TEMPLATE`）。query：`type`、`url`（模板编辑页）。标题"模板管理"，导航栏 `#13c2c2` 白字。

**线框**

```
┌──────────────────────────────┐
│ 模板管理（青底白字）            │
├──────────────────────────────┤
│ ⊕ 添加模板                     │ 卡片
│ ┌ {catalogName} ───────────┐ │
│ │[icon] {title}           > │ │
│ └──────────────────────────┘ │
│ （无数据：Empty）               │
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 添加 | 固定文案 | `view` + `at-icon add-circle` |
| 分组列表 | `GET /sc/v1/sellers/{sellerId}/contents?type&pageNum&pageSize=10`；按 `catalogs[0].id/name` 分组；项：`metadata.iconUrl`、`title` | 卡片 + 行 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 添加模板 | `TASK_TEMPLATE` → `/subpages/task/task-edit/index`；其它 → `template-list?type=&url=`（2.9） |
| 点模板 | `navigateTo(url + '?id=<id>&type=<metadata.type>')` |
| onShow | 重置分页并加载第 1 页（`showLoading('加载中')`） |

**状态**：原——只加载第一页（无触底调用）；内容项 `catalogs` 为空时报错 → 重构后——触底分页按 `total` 结束；无分类的模板归入"未分类"组。

**原生实现要点 / 重构调整**：与 2.9 合并为 `pages/subpackage/template/index?mode=manage`："添加模板"在页内切到 `mode=pick`（`TASK_TEMPLATE` 仍跳任务编辑）。导航栏青底白字照旧。

### 2.11 二级菜单 · `pages/subpackage/secondMenu/index`

**入口/参数**：`subpages/stream/index`、`stream-detail`（20）、`subpages/shop/index`、`shop/tag-detail`（60）；以及本页递归。无 query；`navigateTo` 成功后 `eventChannel.emit('acceptDataFromFirstMenu', {title, secondMenu: children[]})`。

**线框**

```
┌──────────────────────────┐
│ {title}                   │
├──────────────────────────┤
│ {item.title}            > │
│ 描述：{desc}               │
│ 适用范围：{range}           │
├──────────────────────────┤
│ {item.title}            > │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 菜单行 | `title`、可选 `desc`、`range`（图标已注释） | `view` 列表 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点有 `children` 的项 | 再开一层本页，emit `{title, secondMenu: children}` |
| 点叶子 | `navigateTo(item.url)` |

**状态**：静态。**原生实现要点**：`onLoad` 中 `this.getOpenerEventChannel().on('acceptDataFromFirstMenu', …)`；菜单项结构 `{title, url?, desc?, range?, children?}` 由调用方给。递归打开本页时超过 8 层改 `redirectTo`，防页面栈溢出。

### 2.12 批量下载桌台码 · `pages/subpackage/sidebar/bind-desk/batch-add/index`

**入口/参数**：`pages/subpackage/place/place-list`（60）"发送"按钮；`type`（桌台码类型，透传）。

**线框**

```
┌──────────────────────────┐
│ 批量下载桌台码              │
├──────────────────────────┤
│ 公司邮箱*  [____________] │
│ 是否携带背景图       [开关] │
├──────────────────────────┤
│        [ 确定发送 ]        │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 表单 | `email`、`withBackground`（默认 false）、隐含 `type` | `Card` + `AtInput` + `AtSwitch` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 确定发送 | 邮箱正则校验（失败 toast"请填写正确邮箱地址"）→ `getShopInfo()` 取 `shopId`（`currentShopInfo`/`lastShop` 存储或 `GET …/shops` 第一家）→ `GET /sc/v1/sellers/{sellerId}/places/send?email&withBackground&type&shopId`（不等待结果）→ toast"已发送至邮箱, 请5-10分钟后查收" → 500ms 后返回 |

**状态**：无 loading，接口失败无提示。**原生实现要点**：唯一入口 60 `place-list` 已被 60 台账判为新版不可达（门店号列表由 70 `ip-all-list` 承接），本页默认随之不做（见七·U2）；若业主要保留，按重构口径：等待接口结果再提示"已发送"，失败由请求层提示。

### 2.13 选择海报模版 · `pages/subpackage/sidebar/bind-desk/poster/index`

**入口/参数**：`pages/subpackage/place/place-edit`（60）。query：`type`（`POSTER`/`TABLE_STICKERS`/其它桌台类型）、`id`（当前已选模板 ID）。

**线框**

```
┌──────────────────────────────┐
│ 选择海报模版                   │
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ 海报预览（背景图）          │ │ Poster 组件：二维码块、桌号文字
│ │   [二维码]  可拖动/缩放     │ │ 可拖动（编辑态）
│ │   桌号 01                  │ │
│ └──────────────────────────┘ │
│ 选择样式                       │
│ [模板1][模板2]…[自定义+]  ← 横滑│ 已存模板右上角 ✎
│  名称    名称                   │
├──────────────────────────────┤
│            [ 保存 ]            │
└──────────────────────────────┘
 ActionSheet：编辑 / 删除 / 取消
 Modal：请输入名称 [____] [确定]
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 预览 | `movalbleData{backgroundUrl, qrCodeX/Y, tableX/Y, scale, imgScale, fontColor}` | `taro-base/components/Poster`（movable-area/movable-view） |
| 样式条 | 内置 `taro-base/config/posterTemplate`（按 type 过滤）+ 自有模板 `GET /sc/v1/sellers/{sellerId}/contents?type&status=PUBLISHED`（`body` JSON 解析）+ 末尾"自定义" | `scroll-view scroll-x` |
| 名称弹窗 | `title` | `AtModal` + `AtInput` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点模板 | 有背景图：切换预览；"自定义"：`newUpload()` 选图上传 → `imgScale=width/320` → 进入编辑态（隐藏样式条） |
| 点 ✎ | ActionSheet：编辑（进入编辑态）/ 删除（`showModal` 确认 → `DELETE /sc/v1/sellers/{sellerId}/contents/{id}` → toast"删除成功"） |
| 拖动/缩放 | 500ms 防抖写 `qrCodeX/Y`、`scale`、`tableX/Y` |
| 保存（编辑态） | 弹名称框 →"确定"：无名称 toast"请输入海报名称"；有 `templateList[i].id` 则 `PUT …/contents/{id}`，否则 `POST …/contents`（`{type, title, body: JSON.stringify(posterData), bodyFormat:'TEXT', status:'PUBLISHED'}`） |
| 保存（预览态） | POSTER/TABLE_STICKERS 且选第 0 个内置模板：不落库；其它同上落库 → `eventChannel.emit('checkedPoster', {id, posterVo, items[文本元素], title, type})` → 返回 |

**状态**：无 loading。**原生实现要点**：唯一入口 60 `place-edit` 已被 60 台账判为新版不可达，本页默认随之不做（见七·U2；桌贴/海报设计由 70 承接）。若保留：`movable-area`/`movable-view scale` 原生实现；`items[0]` 为桌号文本元素（`sn:'1002'`，颜色取 `config/color.ts` 的 `WHITE/BLACK/RED` rgb，字号 `round(tableSize/1.2)`）；`posterTemplate` 常量整体搬运。

### 2.14 原生 · 商品类型导航 · `native/page/commonpage/navigator/navigator`

**入口/参数**：管理 › 商品（80 `subpages/product/index`）"企业全部菜单" → `product-shop-list` → `subpages/shop/shop-list`（`redirectUrl=navigator`）点门店 → `navigator?shopId=&shopType=`。`navigatorType` 默认 `product`。

**线框**

```
┌──────────────────────────┐
│ 商品管理                   │ setNavigationBarTitle
├──────────────────────────┤
│ 堂食商品                 > │ PRODUCT_TYPE 中 shopTypeList 含 shopType 的项
│ 外卖商品                 > │
│ 商城商品                 > │
│ （空：~暂无门店商品~）       │
└──────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 列表 | `item.title`=类型名；跳 `product/product?productTypeName&shopId&type&shopType&tagCode&catalogType` | `navigator` |

**交互**：点行 → 原生 `product` 页。`managementSetting`/`shopManager` 分支引用未定义 `shopInfo`（死代码）。**状态**：无接口。

**原生实现要点 / 重构调整**：原行为——单独一页只列 1–3 个商品类型 → 重构后——并入门店商品列表 `pages/store-product/list/index` 顶部分段控件（堂食/外卖/商城，按 `shopType` 过滤），不再单独成页；死分支不做。

### 2.15 原生 · 门店商品列表 · `native/page/workspace/product/product`

**入口/参数**：2.14；`productTypeName`（标题）、`shopId`、`shopType`、`type`、`tagCode`、`catalogType`。

**线框**

```
┌──────────────────────────────┐
│ {productTypeName}             │
├────────┬─────────────────────┤
│ 分类A   │ 分类A                │
│ 分类B   │ [图] 名称(分店名)     │
│ 分类C   │      价格：12.00      │
│         │ [编辑][下架][售罄]    │
├────────┴─────────────────────┤
│ [全部商品▾] [分类管理] [新建商品] │
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 左分类 | 商品 `catalogs[0]` 分组名 | `scroll-view scroll-y` |
| 右商品 | `media[0].url?x-oss-process=image/resize,l_144`、`name`、`branchName`、`price/100` | `scroll-view` |
| 底栏 | 状态筛选、分类管理、新建商品 | `select`（native/component） |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 | `GET /sc/v1/sellers/{sellerId}/products?shopId&pageNum&pageSize=100&sort=order,desc&type&status`（递归翻页）；无分类商品被跳过 |
| 编辑 | `productAdd?id&shopId&shopType&catalogType&productTypeName&productType&tagCode` |
| 下架 / 上架·置满 / 售罄 | `PUT …/products/{id}/off` / `on` / `sold-out` → 刷新 |
| 状态筛选 | 全部/上架 ON/售罄 SOLD_OUT/下架 OFF |
| 分类管理 | `catalogs_ta?shopId&shopType&type&tagCode&catalogType&productTypeName` |
| 新建商品 | `productAdd?shopId&productType&catalogType&tagCode`（未带 productTypeName） |

**状态**：空显示"商品在哪里"图；无 loading。

**原生实现要点 / 重构调整**：重构为 `pages/store-product/list/index?shopId&shopType`（顶部类型分段 + 左分类右商品）。原行为——递归翻页一次拉全、无分类商品被跳过、"新建商品"不带 `productTypeName` → 重构后——分页加载；无分类商品归"未分类"；新建带全参数；上下架/售罄后局部刷新；请求走统一 `utils/request.js`。

### 2.16 原生 · 商品编辑（堂食设置）· `native/page/workspace/productAdd/productAdd`

**入口/参数**：2.15；`id`（空/0 为新建）、`shopId`、`shopType`、`productType`、`tagCode`、`catalogType`、`productTypeName`、`copy`。

**线框**

```
┌──────────────────────────────┐
│ 堂食设置                       │
├──────────────────────────────┤
│ 封面 [上传]                    │
│ 名称*  [______]                │
│ 横幅* [上传]                    │
│ 价格*  [____] 元                │
│ 描述  [图文描述组件]              │
│ 分类  [未分类 ▾]                │
│ 排序  [____]                    │
│ 卡券  [选择 >]（仅卡券商品）       │
│ 规格  编辑 >    属性  编辑 >     │
│ 单位  [份 >]                    │
│ 模版Id / extJSON（仅小程序模板）   │
│ 上下架 ○上架 ○下架  售罄 ○是 ○否  │ 编辑态
│ [删除]                          │ 编辑态
├──────────────────────────────┤
│      [取消]      [保存]         │
└──────────────────────────────┘
```

{cols: 18% auto 22%}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 媒体 | `media[layout=COVER/BANNER/INTRODUCTION]` | `uploader`、`describe`（native/component） |
| 基本 | `name`、`price`（元，提交 ×100）、`catalogs`（含"未分类 default"）、`order` | `input`、`picker` |
| 卡券 | `metadata.couponMold`、`couponMoldId` | 跳 couponList 选择模式 |
| 规格/属性/单位 | `specs`、`attrs`、`unit`（经 `globalData.productTmp`） | 模板 `normCellInput`、`attrCellInput` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 | `GET …/catalogs?scopeId=shopId&scopeType=VINCI_SC_SHOP&type=catalogType`；编辑时 `GET …/products/{id}?append=goods_list` |
| 规格/属性/单位"编辑" | 相对路径 `../productNorm/productNorm`、`../productAttr/productAttr`、`../productUnit/productUnitChoice` |
| 选卡券 | `couponList?pageType=choose&radio=true`，eventChannel `selectCoupon` 回传（已坏，见 2.22） |
| 保存 | `POST …/products` 或 `PUT …/products/{id}` |
| 上下架/售罄 | `PUT …/products/{id}/on|off|sold-out` |
| 删除 | `DELETE …/products/{id}` |

**状态**：必填缺失 toast。

**原生实现要点 / 重构调整**：重构为 `pages/store-product/form/index?mode=create|edit|copy`。原行为——顶层 `app.globalData = {...}` 覆盖全局；规格/属性/单位各开一页，经 `globalData.productTmp` 回写；选卡券回传数组恒为空 → 重构后——表单状态只在本页 data；规格、属性、单位改为页内底部弹层编辑（2.17–2.19 不再成页）；选卡券打开 80 券模板列表 `mode=choose`，eventChannel `picked` 回传。

### 2.17 原生 · 选择单位 · `native/page/workspace/productUnit/productUnitChoice`

**入口**：2.16 单位行。**线框**：单位列表（份、g、件、斤、袋、个）右侧 ✓；底部"保存"。**交互**：点项切换选中；保存 → 写 `globalData.productTmp.unit` → 返回。跳"编辑单位"入口已注释。**状态**：静态。**重构调整**：并入 2.16 商品表单的"单位"底部弹层，不成页。

### 2.18 原生 · 规格 · `native/page/workspace/productNorm/productNorm`

**入口**：2.16。**线框**：每项"规格名 [___] 价格 [___] 删除该规格"；底部"新增规格""保存"。**交互**：名称和价格必填，否则 toast"请输入完整再进行下一步操作"；保存写 `globalData.productTmp.norms`（`sid=id_随机数`）后返回。**重构调整**：并入 2.16 商品表单的"规格"底部弹层，校验规则照旧。

### 2.19 原生 · 属性 · `native/page/workspace/productAttr/productAttr`

**入口**：2.16。**线框**：每个属性"属性名 [___]"+ 标签式取值（输入框失焦追加一个值，可删）；"删除属性""新增属性""保存"。**交互**：保存写 `globalData.productTmp.attrs`（`type` 固定 `TASTE`）后返回。**重构调整**：并入 2.16 商品表单的"属性"底部弹层。

### 2.20 原生 · 分类设置 · `native/page/workspace/takeaway/catalogs_ta/catalogs_ta`

**入口/参数**：2.15"分类管理"；`shopId, shopType, type, tagCode, catalogType, productTypeName`；标题"{productTypeName}分类设置"。

**线框**：分类列表（图标 · 名称 · >）；空时"类目在哪里"；底部"新建类目"。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 / 下拉 / 触底 | `GET /sc/v1/sellers/{sellerId}/catalogs?type=catalogType&scopeId&pageNum&pageSize=10&sort=order,desc` |
| 点分类 / 新建类目 | 跳 `takeaway/catalogAdd_ta/catalogAdd_ta` —— **该页在 app.config 已注释，跳转失败** |

**原生实现要点 / 重构调整**：重构为 `pages/store-product/catalog/index`。原行为——点分类/新建类目跳已注释的 `catalogAdd_ta`，死链 → 重构后——页内输入弹窗新建/改名（`POST/PUT /sc/v1/sellers/{sellerId}/catalogs`，`scopeId=shopId`、`scopeType=VINCI_SC_SHOP`、`type=catalogType`），左滑删除；与 01 `catalog-list` 共用 `input-modal` 组件。

### 2.21 原生 · 选择门店 · `native/page/workspace/assistantShopList/index`

**入口**：2.23 创建优惠券"选择门店"。**线框**：标题"请选择门店"；门店 checkbox 列表"名称（分店名）"；底部"确定"。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 / 下拉 / 触底 | `GET /sc/v1/sellers/{sellerId}/shops?pageNum&pageSize=20`，按 `total` 判断是否继续 |
| 确定 | `getCurrentPages()` 取上一页 `prePage.setData({shopList})` → `navigateBack` |

**原生实现要点 / 重构调整**：并入 60 统一选择页 `subpages/shop/picker?kind=shop&mode=multi`。原行为——`getCurrentPages()` 改上一页 data、选中序号按字符串排序 → 重构后——eventChannel `picked` 回传，按选择顺序。

### 2.22 原生 · 优惠券 · `native/page/workspace/couponActivity/couponList/couponList`

**入口/参数**：卡券（80 `pages/subpackage/coupons/index`，含 `?type=现金券|折扣券`）、门店/铺位/商业体详情（60，`?shopId=`）、客户详情（30，`?thirdUnionId=`，页面未处理）、2.16（`pageType=choose`）。

**线框**

```
┌──────────────────────────────┐
│ 优惠券                         │
├──────────────────────────────┤
│ [🔍 搜索名称      ]             │
│ [类型：所有 ▾] [标签 ▾]          │
│ ┌──────────────────────────┐ │
│ │ ¥10  满100可用  名称        │ │ coupons 组件
│ │ 有效期 · 场景 · 门店 · 剩余/总量│ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│        [新建优惠券] / [确定]     │
└──────────────────────────────┘
```

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 / 搜索 / 筛类型 / 触底 | `GET /sc/v1/sellers/{sellerId}/coupon-molds?pageNum&pageSize=20&type&name&shopId`；类型：所有/CASH/DISCOUNT/EXCHANGE/PRODUCT/THIRD；标签 picker 为假数据不参与查询 |
| 点券（普通模式） | Taro 页 `/pages/subpackage/coupons/coupons-detail/index?id=`（80） |
| 新建优惠券 | `createCoupon?shopId=` |
| 确定（选择模式） | emit `selectCoupon`（**选中数组恒为空，已坏**）→ 返回 |

**原生实现要点 / 重构调整**：移交 80，并入 80"券模板列表"（`mode=view|choose`）。原行为——`?type=现金券|折扣券` 中文参数与内部类型名"代金券"/`CASH` 不匹配，筛选不生效；选择模式回传恒为空；标签 picker 为假数据；客户详情传的 `thirdUnionId` 未处理 → 重构后——调用方传枚举 `type=CASH|DISCOUNT`；选择模式 eventChannel `picked` 回传选中项；假标签筛选去掉。

### 2.23 原生 · 创建优惠券 · `native/page/workspace/couponActivity/createCoupon/createCoupon`

**入口/参数**：2.22、卡券（80）、`coupons-detail`（`?id=` 编辑）；`id`、`shopId`。

**线框**

```
┌──────────────────────────────┐
│ 名称* [____]  描述 [____]       │
│ 类型  ○代金券 ○折扣券             │
│ 门槛  ○满额 ○无门槛  [金额/折扣]   │
│ ⊕ 再加一档（≤4）                 │
│ 最高优惠（折扣券必填）[____]       │
│ 发放总量* [____]                 │
│ 有效期 ○固定时段 [起][止]          │
│        ○领取后 [N]天生效 [M]天有效 │
│ 可用门店 [选择门店 >]（无 shopId 时）│
│ 适用业务 ☑买单 ☐点餐 ☐外卖          │
│ 使用规则 ○不可叠加 ○可叠加          │
├──────────────────────────────┤
│        [取消]   [发布]           │
└──────────────────────────────┘
```

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 进入 | 有 `shopId`：`GET …/shops/{shopId}`；`GET …/current`（或 `sellerInfo` 存储）；编辑：`GET …/coupon-molds/{id}`，只允许改总量 |
| 选择门店 | 2.21，回写 `shopList` |
| 发布（新建） | 每个面额各 `POST /sc/v1/sellers/{sellerId}/coupon-molds`，全部成功后返回 |
| 发布（编辑） | `PUT …/coupon-molds/{id}` |

**请求体**：`sellerId, sellerName, type, name, quantity, reduceFee(分)|discount, expireType(FIX_TIME_RANGE|FIX_DAYS), startTime/endTime | fixedTerm/fixedBeginTerm, dailyLimit:-1, getLimit:1, leastFee(分), shops, shareable, metadata{scene(JSON 串), maxReduceFee}, description`。适用业务"点餐/外卖"取决于存储 `index_dineConfig`/`index_takeOutConfig`。

**原生实现要点 / 重构调整**：移交 80，并入 80"券模板表单"。原行为——切换"使用规则"会把门槛区隐藏、若干事件绑定到未定义方法、多面额逐个 POST 无失败处理 → 重构后——门槛区只受"门槛类型"控制；未定义方法对应的交互按字段语义补齐；多面额创建任一失败即提示并停留在表单。

## 三 · 关键状态与流程

{cols: 22% auto}

| 状态 / 流程 | 说明 |
|---|---|
| **首次进入壳** | 底栏空 → 登录完成 → 职位返回 → 底栏出现；首页组件同时在请求，首个 401 触发登录 |
| **职位缺失** | `getStaffPosition` 返回 undefined：互联隐藏；管理页所有带 root 的分组隐藏（新版四组都有 root → 管理页只剩标题） |
| **企业自定义** | `appletCustom.custom` 真：Tab 与管理菜单按 `conectCheck` 白名单显示并忽略 root |
| **版本** | 原：`manager-version` 缺省即旧版，须白名单 ADMIN 手动切换 → 重构后：无版本概念，始终新版 |
| **杂项页回传** | 原三种机制：eventChannel（附件 `addItem`、二级菜单、海报 `checkedPoster`、卡券 `selectCoupon`）· 内存表 `setBackInfo`（选门店 `shop_info2`）· `getCurrentPages` 改上一页（原生门店选择、`globalData.productTmp`）→ 重构后统一 eventChannel；页内弹层能完成的（规格/属性/单位）不再跨页 |
| **错误** | 原：Taro 请求 `showModal` 后吞错返回 undefined；原生请求 toast 后仍 resolve → 重构后：一个 `utils/request.js`，失败 reject，封装层统一提示（文案 `codeMap[code] || message`） |

## 四 · 公共与领域

{cols: 26% auto}

| 公共（本模块） | 领域（归业务模块） |
|---|---|
| 壳、底栏、版本开关、启动页 | 五个 Tab 的内容 |
| 附件编辑页（三种附件结构） | 欢迎语/动作里附件列表的增删排序 |
| 模板选择/管理页 | 模板编辑页（`*-template-edit`）与具体模板字段 |
| 二级菜单页 | 菜单树数据（stream/shop 配置） |
| 海报模版选择页 | 铺位/桌台码业务 |
| 门店商品页 | 商品、卡券的业务口径（80）；券页本身移交 80 |

## 五 · 原型与代码的对应

{cols: 28% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 启动闪屏 | `main/index/index.tsx` | 在用 |
| 占位页 | `main/two/index.tsx` | 死页 |
| 壳与底栏 | `pages/page-tabBar/index.tsx`、`index.module.scss` | 在用 |
| 版本切换 | `pages/tool/index.tsx` L470–530 | 在用（白名单） |
| 我 | `pages/index/me/index.tsx` | 在用 |
| 我的（非企微） | `pages/me/index.tsx` + `components/TabBar` | 不可达 |
| 服务指引 | `pages/index/guide/index.tsx` | 在用 |
| 选门店 | `subpages/search-city/index.tsx` | 在用 |
| 附件 | `pages/subpackage/attachment/attachment-edit/index.tsx` | 在用 |
| 成功页 | `pages/subpackage/success/index.tsx` | 在用（仅 pay） |
| 模板 | `pages/subpackage/template/template-list`、`template-manage-list` | 在用 |
| 二级菜单 | `pages/subpackage/secondMenu/index.tsx` | 在用 |
| 桌台码批量 / 海报模版 | `pages/subpackage/sidebar/bind-desk/batch-add`、`poster` | 在用 |
| 原生商品/卡券 | `native/page/**` | 在用（部分页无入口） |

## 六 · 与实际运行的差距

{cols: 24% 36% auto}

| 现象 | 原行为（源码推断，未真机验证） | 重构后行为 |
|---|---|---|
| 成功页"返回商城/返回主页"无反应 | `switchTab` 到非 tabBar 页必失败 | `redirectTo` 商城；只保留 pay 一种 |
| 壳分享路径无效 | `/pages/index/index?id=123` 未注册，标题"自定义标题" | 分享壳首页，标题"飞冰互联" |
| 壳底栏被 iPhone 横条遮挡 | 未处理安全区 | `env(safe-area-inset-bottom)` |
| 模板选择页白屏 | 未知 `type` 时 `undefined.map` | 显示 Empty |
| 模板管理页只有第一页 | 无触底加载 | 触底分页 |
| 服务指引加载失败 loading 不消失 | 失败未 `hideLoading` | `finally` 关 loading + 失败提示 |
| 原生分类"新建类目"跳转失败 | `catalogAdd_ta` 未登记 | 页内弹窗新建/改名 |
| 原生券选择模式无结果 | 组件事件与页面监听不匹配 | 移交 80，eventChannel `picked` 回传 |
| 卡券页"现金券"筛选无效 | 中文 type 与内部名不符 | 传枚举 `CASH|DISCOUNT` |
| 选门店页标题"SOP" | 标题写错 | 并入 60 picker，标题"选择门店" |
| 商品编辑后全局状态被冲掉 | `app.globalData = {...}` 整体覆盖 | 表单状态只在页内 |
| 请求失败后页面报错 | 请求层返回 undefined，页面 `res.data` 抛错 | 请求失败 reject + 统一提示 |
| 1023 跳转白屏 | `/pages/install/index` 未注册 | 弹窗提示企业未安装应用 |
| 非企微壳底栏"商城/我的"点了空白 | 壳组件表无对应 key | 非企微不进壳（产品口径见七·U1） |
| 截图核对 | 本轮未取得企业微信真机截图，以上均为源码推断；重构版本完成后用真机截图验收 | — |

## 七 · 待确认与规划

{cols: 8% auto 34%}

| # | 产品口径问题 | 建议默认做法 |
|---|---|---|
| U1 | [[待确认: 非企微（普通微信）链路做不做（同总览 U1）]] | 只做"非企微直接进 30 商城"，不做壳内商城/我的 Tab |
| U2 | [[待确认: "批量下载桌台码""选择海报模版"两页还要不要——它们唯一入口是 60 的 place-list / place-edit，已被 60 判为新版不可达（60·U6）]] | 随 60·U6：不做，桌台码/海报能力由 70 `ip-all-list` 承接 |

- [[规划: 壳为主包首页（闪屏并入），减少一次 redirect]]
- [[规划: 重构版完成后取企业微信真机截图，核对壳、门店商品三页与杂项页]]
