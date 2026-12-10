---
title: 应用壳与全局 实施台账
subtitle: 22 个可达页 → 重构后 10 个原生页 + 全局基础设施 · Taro/taro-ui → 原生替代 · 原行为 → 重构后处理 · 16 个排除页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/app.config.ts, src/app.scss, src/styles/mixins.scss, src/config/color.ts, src/config/let.ts, src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/tool/index.tsx, src/pages/me/index.tsx, src/components/TabBar/index.tsx, src/pages/subpackage/sidebar/**, src/subpages/product/index.tsx, src/native/page/**, src/native/utils/util.js, src/native/utils/codeMap.js, src/native/utils/login.js, src/native/utils/user.js, src/native/config/vinci.js, src/native/component/custom-tab-bar/index.js, config/index.js, package.json, taro-base/services/request.ts, taro-base/services/uc/login.ts, taro-base/utils/index.ts, taro-base/utils/seller.ts, taro-base/utils/wx.ts, taro-base/plugins/index.js, taro-base/nativeComponents/**]
---

> **一分钟读懂**
> **① 进度** —— 本模块 22 个可达页面与 8 项全局基础设施全部"未开始"。重构后合并为 **10 个原生页**：闪屏并入壳；模板两页合一；原生商品 7 页合为 3 页；选门店 2 页并入 60 `picker`；券 2 页移交 80；桌台码/海报 2 页随 60 排除（待 U2）。
> **② 先做什么** —— 请求层 → 登录/身份 → 存储键常量 → 主题样式 → Tab 壳；它们是所有业务模块的前置依赖。
> **③ 最大风险** —— 登录两段链（`wx.login` + `wx.qy.login`）与启动即登录的单例保护；请求层改为 reject 后各模块的调用约定；壳单页承载 5 个重组件的性能；原生商品页重写后与后端商品接口的字段对齐。
> **④ 排除** —— 16 页：`main/two`、非企微"我的"、2 个无入口原生页、12 个 sidebar 旧页；"版本切换"条目与整套新老版本开关不做（新工程直接是新版）。
> **⑤ 依赖** —— 01 模块提供 Card、列表行、上传、搜索栏、Tabs、Modal、ActionSheet 等 taro-ui 替代组件。
>
> 合同见 [应用壳架构](app-architecture.md)，界面见 [应用壳原型](app-prototype.md)，页面地图见 [page-map](page-map.md)。

## 一 · 页面清单与状态

### 1.1 页面

{cols: 34% 11% 7% 7% 9% auto}

| 路由（原） | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| `main/index/index` | 飞冰互联 | 是 | — | 不单独做 | 并入壳（闪屏取消，分流放壳 `onLoad`） |
| `pages/page-tabBar/index` | — | 是 | L | 未开始 | 保留，主包首页 |
| `pages/index/me/index` | 我 | 是 | S | 未开始 | 保留（10 台账亦登记，实现只做一处） |
| `pages/index/guide/index` | 服务指引 | 是 | S | 未开始 | 保留（同上） |
| `subpages/search-city/index` | SOP | 是 | — | 不单独做 | 并入 60 `subpages/shop/picker?kind=shop&mode=single` |
| `pages/subpackage/attachment/attachment-edit/index` | 添加附件 | 是 | M | 未开始 | 保留 |
| `pages/subpackage/success/index` | — | 是 | S | 未开始 | 保留，只做 `type=pay` |
| `pages/subpackage/template/template-list/index` | 模板管理 | 是 | M | 未开始 | 与下行合并为 `pages/subpackage/template/index?mode=pick|manage` |
| `pages/subpackage/template/template-manage-list/index` | 模板管理 | 是 | S | 未开始 | 同上 |
| `pages/subpackage/secondMenu/index` | — | 是 | S | 未开始 | 保留 |
| `pages/subpackage/sidebar/bind-desk/batch-add/index` | 批量下载桌台码 | 入口页被 60 排除 | S | 暂不做 | 随 60·U6 定（五·U2） |
| `pages/subpackage/sidebar/bind-desk/poster/index` | 选择海报模版 | 入口页被 60 排除 | L | 暂不做 | 随 60·U6 定（五·U2） |
| `native/page/commonpage/navigator/navigator` | 商品管理 | 是 | — | 不单独做 | 并入 `pages/store-product/list`（顶部类型分段） |
| `native/page/workspace/product/product` | {类型名} | 是 | M | 未开始 | → `pages/store-product/list/index` |
| `native/page/workspace/productAdd/productAdd` | 堂食设置 | 是 | L | 未开始 | → `pages/store-product/form/index` |
| `native/page/workspace/productUnit/productUnitChoice` | 单位 | 是 | — | 不单独做 | 并入商品表单底部弹层 |
| `native/page/workspace/productNorm/productNorm` | 规格 | 是 | — | 不单独做 | 并入商品表单底部弹层 |
| `native/page/workspace/productAttr/productAttr` | 属性 | 是 | — | 不单独做 | 并入商品表单底部弹层 |
| `native/page/workspace/takeaway/catalogs_ta/catalogs_ta` | 分类设置 | 是 | S | 未开始 | → `pages/store-product/catalog/index`（补新建/改名） |
| `native/page/workspace/assistantShopList/index` | 请选择门店 | 是 | — | 不单独做 | 并入 60 `subpages/shop/picker?kind=shop&mode=multi` |
| `native/page/workspace/couponActivity/couponList/couponList` | 优惠券 | 是 | — | 移交 80 | 80"券模板列表"（`mode=view|choose`） |
| `native/page/workspace/couponActivity/createCoupon/createCoupon` | 创建优惠券 | 是 | — | 移交 80 | 80"券模板表单" |

**重构后原生页（10）**：`pages/page-tabBar/index`（主包）· `pages/index/me/index` · `pages/index/guide/index` · `pages/subpackage/attachment/attachment-edit/index` · `pages/subpackage/success/index` · `pages/subpackage/template/index` · `pages/subpackage/secondMenu/index` · `pages/store-product/list/index` · `pages/store-product/form/index` · `pages/store-product/catalog/index`。若五·U2 定为保留，另加 batch-add、poster 2 页。

**合并方案**

{cols: 30% 30% auto}

| 同一功能的多套实现 | 合并为 | 参数 / 回传 |
|---|---|---|
| 闪屏 `main/index` + 壳 | 壳 `pages/page-tabBar/index` | 非企微 `redirectTo` 商城 |
| 模板选择 `template-list` + 模板管理 `template-manage-list` | `pages/subpackage/template/index` | `mode=pick|manage` · `type` · `url`（模板编辑页）· `title` |
| 选门店 `search-city` + 原生 `assistantShopList` + 01 `shop-select` + 60 的选门店页 | 60 `subpages/shop/picker` | `kind=shop` · `mode=single|multi` · `selected=ids`；eventChannel `picked{added,removed,items}` |
| 原生 `navigator` + `product` | `pages/store-product/list/index` | `shopId` · `shopType` · `type`（堂食/外卖/商城分段） |
| 原生 `productAdd` + `productUnitChoice` + `productNorm` + `productAttr` | `pages/store-product/form/index` | `mode=create|edit|copy` · `id` · `shopId`；规格/属性/单位为页内底部弹层 |
| 原生 `couponList` / `createCoupon` 与 80 `coupons-list` / `coupons-edit` | 80 券模板列表 / 券模板表单 | 见 80 台账 |

### 1.2 全局基础设施

{cols: 26% 40% 8% auto}

| 项 | 原生产物 | 复杂度 | 重构状态 |
|---|---|---|---|
| 请求层 | `utils/request.js`：DOMAIN 前缀、token 选择、`{sellerId}` 替换、`X-Group-*` 头、成功判定、等待登录单例、401 单次重放、1023 弹窗、timeout 限 1 次重放、**失败一律 reject + 统一提示**、`wx.reportEvent` 埋点；`createService(url)`（get/post/put/delete/trash/getList/getAll）。原生页旧请求 `native/utils/util.js` 不迁移 | L | 未开始 |
| 登录与身份 | `utils/login.js`（`onLaunch` 主动调用；wxLogin、qwLogin、`loginPromise` 单例、appletCustom）、`utils/seller.js`（getSellerId、getSellerInfo、getStaffInfo、getStaffPosition）、`utils/env.js`（isQy 缓存） | L | 未开始 |
| 存储键 | `utils/storage-keys.js` 常量表（架构页 5.3） | S | 未开始 |
| 上传 | `utils/upload.js`（`/sc/v1/sellers/{sellerId}/files`，`name=part`） | S | 未开始 |
| 企微 JSSDK 封装 | `utils/wx.js`（qy.login、checkSession、selectEnterpriseContact、sendChatMessage、shareToExternal*、getContext、openEnterpriseChat） | M | 未开始 |
| 页面传值 | 统一 eventChannel 约定：打开方 `wx.navigateTo({url, events:{picked(){}}, success(r){r.eventChannel.emit('init', 初值)}})`，被打开页 `onLoad` 里 `getOpenerEventChannel()`；回传事件名统一 `picked`。**不做** `setBackInfo` / `globalData.backInfo` 替代品 | S | 未开始 |
| 全局样式 | `app.wxss`：页面底色 `#f5f6f7`、主题色变量 `--color:#13c2c2`、`.card` `.flex` `.page-content` `.pageBottom` 等通用类 | M | 未开始 |
| 应用生命周期 | `app.js`：`onLaunch` 清 token 等 5 个存储键（`originalSeller` 不再出现）→ 发起 `login()` → `checkUpdate`；`globalData` 只放只读常量，不挂 echarts、store | S | 未开始 |

## 二 · 组件依赖与原生替代

### 2.1 Taro / taro-ui → 原生

{cols: 30% 34% auto}

| 源组件 / API | 原生替代 | 用在 |
|---|---|---|
| `Taro.redirectTo/navigateTo/reLaunch/switchTab` | `wx.*` 同名 | 全部 |
| `useRouter().params` | `onLoad(options)` | 全部 |
| `useDidShow` / `usePullDownRefresh` / `useReachBottom` | `onShow` / `onPullDownRefresh` / `onReachBottom`；壳内 Tab 组件由壳转发 | 壳、guide、模板页 |
| `useShareAppMessage` | `onShareAppMessage` | 壳 |
| `getOpenerEventChannel()` | `this.getOpenerEventChannel()` | 附件、二级菜单、海报、券 |
| `dangerouslySetInnerHTML` | `rich-text` 或 mp-html | guide |
| `AtListItem` | 01 `list-item` 组件 | 我、选门店、版本切换 |
| `AtSearchBar` | 01 `search-bar` 组件 | 选门店 |
| `AtButton` | `button` + 主题类 | 附件、成功页、海报 |
| `AtInput` | 01 `form-input` 行组件（标题 + input + 必填星） | 附件、桌台码、海报名称 |
| `AtSwitch` | `switch color="#13c2c2"` | 附件、桌台码 |
| `AtIcon` / `at-icon-*` 字体 | `icon` 或 iconfont 子集 | 成功页、箭头 |
| `AtTabs/AtTabsPane` | 01 `tabs` 组件（模板页实际只显示一页，可省） | 模板选择 |
| `AtActionSheet` | `wx.showActionSheet` | 海报 |
| `AtModal` + `AtInput` | 01 `modal` 组件（需内嵌输入框，`wx.showModal editable` 亦可） | 海报 |
| `AtImagePicker`（`components/Upload`） | 01 `image-upload`（与原生 `uploader` 合并为一个组件） | 附件、商品表单 |
| `taro-base/components/Card` | 01 `card` | 我、选门店、桌台码 |
| `taro-base/components/empty` | 01 `empty` | 模板页 |
| `taro-base/components/Poster` | `movable-area` + `movable-view` 自建 `poster-editor`（海报页若按 U2 不做，则只 70 用） | 海报 |
| CSS Modules（`styles.xxx`） | 普通 wxss 类名；`designWidth 750` → px 值即 rpx | 全部 |
| redux store | 门店号分包内单例 store（70 模块） | — |

### 2.2 原生资产的处置

原则：`src/native` 是需求参考，不整目录照搬——它自带的请求、登录、`$sellerId` 替换、`getCurrentPages` 改上一页、`globalData` 覆盖都与重构口径冲突。

{cols: 34% auto}

| 资产 | 处置 |
|---|---|
| `src/native/page/` 10 个可达页 | 按需求重写为 `pages/store-product/{list,form,catalog}` 3 页；选门店并入 60 picker；券两页移交 80 |
| `native/component/{uploader,describe}` | 并入 01 `image-upload` / `describe` 组件，不保留两套 |
| `native/component/{select,pickdialog,productList,coupon}`、`list/list.wxml` 模板 | 只作样式参考；商品页用 01 组件重写，`coupon` 卡片归 80 |
| `native/utils/util.js`（request）、`login.js`、`user.js` | 不迁移；统一用 `utils/request.js`、`utils/login.js` |
| `native/utils/codeMap.js` | 保留为 `utils/code-map.js`，供统一请求层取错误文案（见 2.3） |
| `native/config/{shop,pickerOptionData,noVerification,index}.js` | 只迁商品页用到的常量（`PRODUCT_TYPE` 等）到 `pages/store-product/const.js` |
| `native/config/vinci.js`（`env='pre'`） | 不迁移；域名只在 `utils/config.js` 一处配置 |
| `taro-base/nativeComponents/contactPlugin`、`echarts/ec-canvas` | 保留：contactPlugin 放主包，ec-canvas + 裁剪版 echarts 放图表分包 |
| `native/component/custom-tab-bar` | **不用**：只被未登记页面引用，与新版壳无关 |

### 2.3 错误码表（`native/utils/codeMap.js`，139 条）

{cols: 14% 8% auto}

| 号段 | 条数 | 示例 |
|---|---|---|
| 20101 商家 | 12 | 20101000 商家已存在 · 20101001 商家不存在 · 20101010 用户未登录 |
| 20102 店铺 | 7 | 20102000 店铺已存在 · 20102001 店铺已关闭 |
| 20103 品牌 | 3 | 20103000 品牌名已被注册 |
| 20104 店员 | 3 | 20104000 店员名已被注册 |
| 20105 微信开放平台 | 4 | 20105000 第三方平台 access_token 不存在 |
| 20106 会员 | 2 | 20106002 鉴权 token 未获取到 SessionKey |
| 20107 商品 | 5 | 20107002 商品规格 ID 重复 |
| 20108 商品模版 | 1 | 20108001 商品模版不存在 |
| 20111 购物车/下单 | 7 | 20111002 同一用户在同一门店下只能存在一个购物车 |
| 20112 应用发布 | 4 | 20112002 当前 appId 已经有审核中的应用 |
| 20116 账户 | 4 | 20116003 没有删除该账户权限 |
| 20117 角色 | 2 | 20117002 没有删除该角色权限 |
| 20118–20131 | 各 1–5 | 资质、内容、评论、分类、SKU、地点、配置、打印机、标签、素材、站内信、二维码、活动 |
| 20180 | 43 | 20180000 商家不存在 · 20180001 订单不存在 · 小程序代审核等 |
| 20181 会员/订单 | 7 | 20181000 会员未登录 |
| 20190 / 20191 | 7 | 当前服务不可用 |

**处理规则**：原 Taro 侧不用码表，只看 HTTP 状态 + `data.code ∈ {0,200,空}`，失败弹 `data.message` 后返回 undefined；原生侧 `code≠0` 时 toast 但仍 resolve，非 `10000401` 的 401 Promise 永远悬挂。→ 重构后只有一个请求层：成功判定用 Taro 侧规则，失败一律 reject，提示文案优先 `codeMap[code]`。

## 三 · 风险与难点

### 3.1 重构处理（原行为 → 重构后行为）

{cols: 22% 36% auto}

| 项 | 原行为 | 重构后行为 |
|---|---|---|
| 请求出错 | `request()` catch 后弹窗并返回 `undefined`，调用方 `res.data` 抛错 | 统一封装 `utils/request.js` 返回 Promise，失败 reject；封装层统一提示一次，页面层只在需要回滚时 `catch`（全模块约定） |
| 登录触发 | 首个请求 401 被动触发；`isLogin` + 200ms 轮询防并发 | `onLaunch` 主动登录；`loginPromise` 单例，所有请求先 await |
| 冷启动清 token | 每次启动清 token 重登 | 保留（防企业切换串号），代价是每次启动一次登录 |
| 1023 | `redirectTo` 未注册的 `/pages/install/index` | `showModal` 提示企业未安装/授权应用 |
| timeout | 无上限立即重放 | 最多重放 1 次 |
| 新老版本 | `manager-version` + 白名单切换，默认旧版；`getVersionStorage` 默认写 `oldVersion` | 新工程无版本开关，直接是新版；相关键与函数不迁移 |
| `appletCustom` 匹配 | `getCustomList` 未定制时返回 Promise 当列表用 | 先 await 登录；未定制返回原列表；`customRole` / `url` 任一命中即显示 |
| 页面回传 | eventChannel、`setBackInfo` 内存表、`getCurrentPages` 改上一页、`globalData.productTmp` 混用 | 一律 eventChannel；能在页内弹层完成的不跨页 |
| `globalData` 覆盖 | `productAdd.js` 顶层 `app.globalData = {...}` | 表单状态只在页面 data，`globalData` 只放只读常量 |
| 原生登录残缺 | `native/utils/login.js` 引用拼写错误常量、`user.js` 调不存在的函数 | 不迁移，统一身份工具 |
| 路由死链 | `/pages/install/index`、`/pages/index/index`、`catalogAdd_ta` | 分别改弹窗、壳首页、页内弹窗新建类目 |
| 成功页 | `switchTab` 跳非 tabBar 页失败；4 个 type 只有 pay 有入口 | `redirectTo`；只做 pay |
| 模板页 | 未知 type 白屏；管理页只加载第一页 | Empty；触底分页 |
| 选门店 | 标题"SOP"、`sleerId` 拼写、内存回传 | 并入 60 picker，标题"选择门店"，eventChannel |
| 原生券页 | `?type=现金券` 不匹配、选择模式回传空 | 移交 80，传枚举、`picked` 回传 |
| 壳底栏 / 分享 | 无安全区；分享占位路径 | 补安全区；分享壳首页"飞冰互联" |
| `account` 字段 | 只用到 `openId`、`seller.id`、`user`，其余字段未知 | 新代码只依赖这三项；其余字段联调抓包核对，不作为前置 |
| 安全 | `package.json` 的 taro-base 依赖地址含仓库凭据 | 不进新工程、不进文档；前端不放任何密钥/令牌 |

### 3.2 风险

{cols: 26% auto}

| 风险 | 说明与对策 |
|---|---|
| **getSellerId 与登录互相依赖** | `wxLogin` 后异步 `getSellerInfo` → `getSellerId` → 需要 `account` → 又调 `login()`。重构后 seller 请求一律 `await loginPromise`，qwLogin 完成前不发 |
| **reject 约定的跨模块影响** | 所有业务模块的页面都按"失败会 reject、提示已由封装层给出"来写；01 的 `bottom-btn-group` 在 submit reject 时自动结束 loading |
| **壳性能** | 五个 Tab 组件在一个页面内，首页/数据含 echarts；用懒创建 + `hidden` 保留状态，图表组件放分包异步化 |
| **自定义导航** | 各 Tab 自绘标题栏；企微 PC 端与 iOS 刘海屏用 `wx.getMenuButtonBoundingClientRect` 对齐胶囊 |
| **商品页重写** | 原生商品页字段（`media` layout、`specs`、`attrs`、价格分↔元）需与后端逐项对齐；入口链路：80 商品首页"企业全部菜单" → `product-shop-list` 透传 `redirectUrl` → `shop-list` 点门店时跳 navigator（`subpages/shop/shop-list/index.tsx:507`）。80 台账称该 `redirectUrl`"从未被读取"，与源码不符，需与 80 对齐入口：重构后由 80 商品列表 `view=menu` 选门店后进 `pages/store-product/list` |
| **企微能力调试** | `wx.qy.*` 只能在企业微信客户端或带企微插件的开发者工具里跑，需测试企业与 suite 授权（五·U3） |

## 四 · 排除项

{cols: 46% auto}

| 路由 / 入口 | 理由 |
|---|---|
| `main/two/index` | 仅为满足 `tabBar.custom` 至少两项的占位；`reLaunch('/pages/index/index')` 指向未注册路由，渲染"页面挂载出问题了..." |
| `pages/me/index` | 非企微"我的"页，依赖旧 `components/TabBar`（`AtTabBar` + `switchTab`）；新版壳不渲染 me，非企微入口去商城不回壳 |
| `native/page/workspace/productUnit/productUnitEdit` | 唯一入口在 `productUnitChoice.wxml` 中被注释；页面"保存"只打印日志 |
| `native/page/workspace/takeaway/productAdd_ta/productAdd_ta` | 唯一引用在 `product.js` 的 `pagePath` 映射表，该表无人使用；`product_ta` 未登记 |
| `pages/subpackage/sidebar/index/index`（企业话术） | 无任何路由引用（企微聊天侧边栏入口，后台配置，不在新版菜单） |
| `pages/subpackage/sidebar/table/table-list`、`table-info` | 唯一引用在 `subpages/product/index.tsx` 的 `MaterialManagement`，渲染处已注释，且路径缺 `pages/` 前缀 |
| `pages/subpackage/sidebar/newPoster/list`、`newPoster/catalogList` | 入口在 `pages/tool` 老版 moduleList 注释里 |
| `pages/subpackage/sidebar/poster/poster-list`、`poster-info`、`poster-add`、`setting` | 列表页内跳转已注释；`connect-detail` 只 import 了 `setting` 的常量，不跳转 |
| `pages/subpackage/sidebar/bind-desk/list`、`add`、`add-item` | 入口只在 `native/config/workspace.js`（未登记页使用，且路径缺 `sidebar/`）；新版桌台码走 60 模块 `place-list/place-edit` |
| 管理页"版本切换"条目、`manager-version`、`versionChangeSeller`、`getVersionStorage` | 新工程无版本开关，直接是新版 |
| 管理页 `moduleList`（老版列表）、互联页老版 `ConnectList` 与扫码 | 仅 `oldVersion` 渲染 |
| `market-list/Header` 的"回到旧版" | 调用处已注释 |
| `native/component/custom-tab-bar` | 只被未登记原生页引用 |
| `src/native` 的请求/登录工具（`util.js`、`login.js`、`user.js`）、`vinci.js` | 由统一 `utils/` 取代 |
| 非企微壳 Tab（商城 · 我的） | 壳组件表无 market/me，点击空白；非企微用户不会进入壳 |

## 五 · 待确认与规划

{cols: 8% auto 34%}

| # | 产品口径问题 | 建议默认做法 |
|---|---|---|
| U1 | [[待确认: 非企微（普通微信）链路做不做；若做，是否恢复"我的"页与壳内商城/我的 Tab]] | 只做"非企微直接进 30 商城"，不恢复 `pages/me` 与壳内两个 Tab |
| U2 | [[待确认: "批量下载桌台码""选择海报模版"两页是否保留——唯一入口 place-list / place-edit 已被 60 判为不可达（60·U6）]] | 随 60·U6：不做，由 70 `ip-all-list` 的桌贴/下载能力承接 |
| U3 | [[待确认: 联调用的测试企业、suiteId 授权与企微开发者工具插件环境由谁提供]] | 业主提供飞冰自有企业（`wwa0eca081a49d28e9`）在预发环境的授权与测试账号 |

- [[规划: 先交付 utils（request/login/seller/wx/storage）与 app.wxss，作为 01 与所有业务模块的前置里程碑]]
- [[规划: 壳与 5 个 Tab 组件接口约定（onTabShow/onPullDownRefresh/onReachBottom 转发）在 01 模块统一定义]]
