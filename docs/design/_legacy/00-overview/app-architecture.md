---
title: 应用壳与全局 架构
subtitle: 启动链 · 身份与登录 · 请求层 · Tab 壳 · 新老版本开关 · 全局 store · 本地存储键 · 环境与主题 的合同
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/app.config.ts, src/app.scss, src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/tool/index.tsx, src/pages/space/index.tsx, src/pages/index/index.tsx, src/pages/index/index.config.ts, src/pages/data/index.tsx, src/pages/subpackage/market/market-list/Header/index.tsx, src/components/TabBar/index.tsx, src/config/let.ts, src/config/color.ts, src/config/api.ts, src/styles/mixins.scss, src/styles/variables.scss, src/store/index.ts, src/store/reducers.ts, src/store/*/state.ts, src/native/utils/codeMap.js, src/native/utils/util.js, src/native/config/index.js, config/index.js, config/plugins/minifyMainPackage.js, project.config.json, project.tt.json, package.json, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/upload.ts, taro-base/services/uc/login.ts, taro-base/services/sc/staffs.ts, taro-base/services/sc/positions.ts, taro-base/services/sc/seller.ts, taro-base/config/api.ts, taro-base/config/methods.ts, taro-base/utils/index.ts, taro-base/utils/seller.ts, taro-base/utils/user.ts, taro-base/utils/wx.ts, taro-base/utils/shop.ts, taro-base/plugins/index.js, taro-base/nativeComponents/contactPlugin/index.json]
---

> **一分钟读懂**
> **① 边界** —— 管 `app.*`、启动两页、Tab 壳、登录与身份工具、请求层、全局 store、本地存储、主题；不管五个 Tab 的内容和业务模块页面。
> **② 关键合同** —— 每个请求自动带 `Authorization: bearer <token>`，URL 里的 `{sellerId}` 由拦截器替换；HTTP 401 → 清 token → 重登 → 重放；业务成功判定 `statusCode 2xx 且 data.code ∈ {0, 200, 空}`。
> **③ 身份链** —— `wx.login`（`/uc/v1/auth/login/wx-miniapp`）→ `wx.qy.login`（`/sc/v1/user/login/wx-cp/miniapp`）→ 员工档案（`/sc/v1/sellers/{sellerId}/staffs`）→ 职位（`/sc/v1/sellers/{sellerId}/positions/{id}`）。
> **④ 版本开关** —— 原 `manager-version` 只在管理页（newList / moduleList）与互联页（新版三 Tab / 旧版 ConnectList）两处改变界面；重构后无版本开关，直接渲染新版分支。
> **⑤ 重构要点** —— 请求层（失败一律 reject）、登录（启动即登录、单例 Promise）、身份工具三件套先做成原生 `utils/` 模块；壳做成主包首页 + 5 个自定义组件；页面回传统一 eventChannel；`src/native` 原生页按需求重写（商品 3 页留本模块，券页移交 80）。
>
> 总览见 [应用壳总览](app-overview.md)，界面见 [应用壳原型](app-prototype.md)，进度见 [应用壳台账](app-implementation.md)。

## 一 · 定义与边界

{cols: 22% auto}

| 在内 | 说明 |
|---|---|
| `app.tsx` / `app.config.ts` / `app.scss` | 应用生命周期、全局配置、全局样式 |
| `main/index`、`main/two` | 冷启动闪屏与 tabBar 占位页 |
| `pages/page-tabBar` | 自绘 Tab 壳 |
| 身份与登录 | `taro-base/services/uc/login.ts`、`taro-base/utils/{index,seller,user,wx}.ts` |
| 请求层 | `taro-base/services/request.ts`、`request-base.ts`、`upload.ts`；`taro-base/config/api.ts` 路径常量 |
| 新老版本 | `manager-version` 存储、`src/config/let.ts` 的 `versionChangeSeller`、`pages/tool` 的切换条目 |
| 全局状态 | `src/store`（redux + thunk + logger）、本地存储键 |
| 环境 | `project.config.json`、`project.tt.json`、`config/index.js` 的 `defineConstants` |
| 杂项页 | 见原型页 2.4–2.23 |

{cols: 22% auto}

| 不在内 | 去哪 |
|---|---|
| 首页 / 数据 / 管理 Tab 内容 | 10-home-data |
| 互联 Tab 内容 | 20-interconnect |
| 客户 Tab、商城 market-list | 30-customer |
| `compon/*`、taro-base 组件、`nativeComponents` 的重构 | 01-components |

## 二 · 全景图

```mermaid
flowchart TD
  L[main/index/index 闪屏] -->|isQy| S[pages/page-tabBar/index 壳]
  L -->|非企微| M[pages/subpackage/market/market-list 商城 · 30]
  S -->|key=index| H[首页组件 pages/index · 10]
  S -->|key=space 仅ADMIN| SP[互联组件 pages/space · 20]
  S -->|key=customer| C[客户组件 pages/customer/customer-list · 30]
  S -->|key=data| D[数据组件 pages/data · 10]
  S -->|key=manager| T[管理组件 pages/tool · 10]
  H --> ME[pages/index/me 我]
  H --> G[pages/index/guide 服务指引]
  ME --> OL[order-list · 30]
  ME --> CL[coupon-list · 30]
  T -->|版本切换 reLaunch| S
  T -->|newList| BIZ[各业务模块入口]
  BIZ -.-> MISC[杂项页：附件/模板/二级菜单/选门店/成功页/桌台码/海报模版]
  BIZ -.-> NAT[native/page/** 原生商品与卡券页]
  T2[main/two/index 占位] -.->|reLaunch 未注册路由| X((死路))
```

1. 实线为新版真实跳转；虚线为"被多个业务模块调用"或死路。重构后：闪屏 L 并入壳 S，`main/two` 与"版本切换"边不存在。
2. 壳内 Tab 切换只是 `setChangeKey`，**不产生页面栈**；所以各 Tab 组件里的 `usePullDownRefresh`、`useReachBottom`、`useDidShow` 都挂在壳页面上同时生效。
3. `main/two` 是为满足 `tabBar.custom` 至少两项而放的占位页，`reLaunch('/pages/index/index')` 指向未注册路由，实际不可达。

## 三 · 组成

### 页面表

{cols: 30% 10% 26% 16% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| `main/index/index` | 飞冰互联 | 冷启动闪屏、环境分流 | 无 | `Image` |
| `main/two/index` | 首页 | tabBar 占位（死页） | 无 | 文本"页面挂载出问题了..." |
| `pages/page-tabBar/index` | （自定义导航） | Tab 壳 | `key`（初始 Tab，可选） | 5 个 Tab 组件 + 自绘底栏 |
| `pages/index/me/index` | 我 | 我的订单 / 我的兑换券入口 | 无 | `Card` · `AtListItem` |
| `pages/index/guide/index` | 服务指引（动态改为内容标题） | 展示一篇 cc 内容富文本 | `id` 内容 ID | 富文本 |
| 杂项页 10 个 + 原生页 10 个 | — | 见 [原型页](app-prototype.md) 2.4–2.23 | — | — |

### 组件表（壳与全局层）

{cols: 30% 30% auto}

| 组件 / 工具 | 来源 | 用途 |
|---|---|---|
| Tab 壳底栏 | `pages/page-tabBar/index.tsx` 内联 | 图标 + 文字，选中色 `#13c2c2` |
| `contactPlugin` | `taro-base/nativeComponents/contactPlugin`（包 `plugin://contactPlugin/ww-open-data`） | 企微通讯录名字/头像开放数据展示 |
| `ec-canvas` | `taro-base/nativeComponents/echarts` | 图表（数据 Tab 等） |
| `components/TabBar` | `src/components/TabBar` | 旧的 `AtTabBar` 底栏，只被 `pages/me` 与 star-maps 使用，新版壳不用 |
| `Card` | `taro-base/components/Card`、`src/components/Card` | 白底圆角卡片 |
| `getOpenerEventChannel` | `taro-base/utils/index.ts` | 杂项页与上一页传值 |
| `setBackInfo / getBackInfo` | `taro-base/config/methods.ts` | 原：模块级内存表传值（search-city 回填 `shop_info2`）→ 重构后不迁移，改 eventChannel |

**taro-base 原生组件如何进入产物**：`config/index.js` 的 `webpackChain` 挂了 `taro-base/plugins/index.js`，编译完成时把 `taro-base/nativeComponents/` 整体拷到 `dist/taro-base/`，页面 config 再以 `/taro-base/contactPlugin/index`、`/taro-base/echarts/ec-canvas` 绝对路径引用。原生重构直接把这两个目录放进工程根 `taro-base/`（或改名 `native-components/`）即可。

**`src/native` 如何进入产物**：Taro 3 支持原生页面混写——`app.config.ts` 的分包 `root: "native"` 里登记的路径若是 `.js/.wxml/.wxss/.json` 四件套，Taro 原样拷贝到 `dist/native/`。当前登记 12 页（其余 100+ 行被注释）。这些页面用 `wx.*`、`Page({})`、`require` 写成，自带一套请求（`native/utils/util.js`）与登录（拼写错误、部分失效）。重构时只作需求参考：商品链按统一 `utils/request.js` 与 eventChannel 重写为 3 页，券页移交 80（详见台账第一、二节）。

## 四 · 运转

### 4.1 冷启动

{cols: 8% 30% auto}

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | `App.onLaunch` | 清除 `wx-accessToken`、`qw-accessToken`、`groupEnterInfo`、`appletCustom`、`originalSeller`、`environment`；`checkUpdate()`；`setTimeout 0` 后把 `echarts`、`appStore`、`NODE_ENV` 挂到 `getApp()` |
| 2 | `main/index` 渲染闪屏 | 居中 Logo（宽 50%），白底 |
| 3 | `useLayoutEffect` | `isQy()` → `redirectTo('/pages/page-tabBar/index')`；否则 `setTimeout 0` 后 `redirectTo('/pages/subpackage/market/market-list/index')` |
| 4 | 壳 `showToolFn` | `isQy()` 时 `await getStaffPosition()`（**首个网络请求，触发登录**）→ 过滤 tabList → `getCustomList` 覆盖 → `setList` |
| 5 | 默认渲染 | `changeKey="index"` 首页组件；若 query 带 `key` 则定位该 Tab |

> 原行为：每次冷启动都清 token，所以**每次启动都会重新登录**，且登录由首个请求的 401 被动触发。→ 重构后：仍不跨进程复用 token（避免用户切换企业后串号），但 `onLaunch` 主动调 `login()`（单例 Promise），所有请求先 `await` 它再发出；闪屏页取消，`isQy` 分流放在壳 `onLoad`。

### 4.2 登录（`LoginService.login()`，weapp 分支）

{cols: 8% 34% auto}

| 步 | 动作 | 接口 / 存储 |
|---|---|---|
| 1 | 并发保护 | 原：模块变量 `isLogin` 为真且无 `loginRes` 时每 200ms 轮询自身 → 重构后：模块级 `loginPromise` 单例，进行中直接返回同一 Promise，失败时置空允许重试 |
| 2 | 特殊小程序分流 | 原：`appId` 属于 7 个 `miniProgramId`（茉莉等）时走 `moLiLogin` → 重构后：本 appid 不在其内，分支不实现 |
| 3 | 微信登录 | `wx.login` → `POST /uc/v1/auth/login/wx-miniapp` `{jsCode, appId: APPID, toC: true}` → 存 `wx-accessToken`、`user`（含 `wxUser`）；异步 `getSellerInfo()` 存 `sellerInfo`=`metadata` |
| 4 | 企微登录（`isQy()`） | `wx.qy.login` → `POST /sc/v1/user/login/wx-cp/miniapp` `{authCode, suiteId: SUITEID}` → 存 `qw-accessToken`、`account`（`user` 合并 `wxUser`、`metadata`） |
| 5 | 员工与职位配置 | 若 `account.openId`：`GET /sc/v1/sellers/{sellerId}/staffs?wxUserids=<openId>&status=ON&wxCpStatus=1&pageNum=1&pageSize=1` → 取 `staffPosition.id` → `GET /sc/v1/sellers/{sellerId}/positions/{id}` → 解析 `metadata.appletInter`（JSON）的 `conectCheckInter` → 存 `appletCustom={custom, conectCheck}`；无职位时存字符串 `'{custom: false, conectCheck: []}'` |
| 6 | 结束 | `isLogin=false`、`loginRes=res.data` |

### 4.3 请求（拦截器 + `request()`）

{cols: 8% 34% auto}

| 步 | 动作 | 规则 |
|---|---|---|
| 1 | 拼 URL | 非 `http` 开头时前缀 `DOMAIN`=`https://vinci-api.feibing.tech` |
| 2 | toC 改写 | `data.toC` 为真且**非企微**：URL 中 `vinci…/<x>c/` 替换为 `mc1.feibing.tech/api/` |
| 3 | 选 token | 企微用 `qw-accessToken`，否则 `wx-accessToken`；URL 含 `pay` 或 `order` 时一律用 `wx-accessToken` |
| 4 | 无 token | URL 不含 `login` → `reject({statusCode: 401})` |
| 5 | header | `Authorization: bearer <token>`、`X-Group-Encrypted`、`X-Group-Iv`（来自 `wx.getGroupEnterInfo`，缓存 `groupEnterInfo`）；URL 含 `/login` 且不含 `scene=bind` 时删 Authorization |
| 6 | `{sellerId}` | `data.sellerId` 优先，否则 `await getSellerId()`；拿不到直接 reject |
| 7 | 埋点 | `wx.reportEvent('wxdata_perf_monitor', {id: 路径, error_code, error_msg, cost_time})` |
| 8 | 成功判定 | `2xx` 且 `data.code` 为 `0` / `200` / 假值 → resolve(`data` 整个响应体) |
| 9 | 失败处理 | 原：`401` → 清两 token → `login()` → 重放；`1023` → `redirectTo('/pages/install/index')`（未注册，死链）；`data.message=="timeout"` → 立即重放（无上限）；其余 `showModal('提示', message, '知道了')` 或 toast；**错误被吞掉，调用方拿到 `undefined`**。→ 重构后见下表 |

**重构后请求层行为**

{cols: 22% auto}

| 情形 | 重构后 |
|---|---|
| 返回值 | `request()` 返回 Promise：成功 resolve 响应体；任何失败都 **reject** 一个 `{statusCode, code, message}` 错误对象，不再返回 `undefined` |
| 错误提示 | 封装层统一提示一次（默认 `wx.showToast`；`showModal` 只用于需要用户确认的码）；调用方可传 `silent:true` 自行处理；页面层只在需要回滚 UI 时 `catch` |
| 401 | 清两 token → `await login()`（单例）→ 重放一次；再 401 则 reject 并提示"登录失效，请重新进入" |
| 1023（企业未安装应用） | 不跳未注册的 `/pages/install/index`；`wx.showModal` 提示"企业尚未安装或授权飞冰互联，请联系企业管理员"并 reject |
| timeout | 最多自动重放 1 次，仍失败则 reject 提示"网络超时" |
| 错误文案 | 优先 `codeMap[code]`（原生 139 条码表），其次 `message`，最后"请求失败" |
| `{sellerId}` 取不到 | reject，不发请求 |

### 4.4 Tab 过滤

{cols: 8% auto}

| 步 | 规则 |
|---|---|
| 1 | `isQy()`：保留 `isQy:true` 且（无 `root` 或 `root` 含当前职位）的项 → 首页 · 互联(仅 ADMIN) · 客户 · 数据 · 管理 |
| 2 | 非企微：原保留 `isQy:false` 项 → 商城 · 我的（壳内无对应组件，渲染空白）→ 重构后：非企微不进壳（壳 `onLoad` 直接 `redirectTo` 商城），壳只有企微 Tab 集 |
| 3 | `getCustomList(list)`：`appletCustom.custom` 为真时，只保留 `conectCheck` 包含 `item.customRole || item.url || item` 的项，并删除其 `root` 限制；否则原代码返回 `LoginService.login()`（Promise 当对象用，`.custom` 为 undefined，按原列表）→ 重构后：先 `await` 登录再读 `appletCustom`，未定制时显式返回原列表；匹配规则保持"`customRole` 或 `url` 任一命中"，兼容后台两种配置写法 |

### 4.5 新老版本切换（原行为，重构后不实现）

{cols: 8% auto}

| 步 | 原规则 |
|---|---|
| 1 | 管理组件挂载：`getSellerId()`、`getStaffPosition()`；`version = getStorageSync('manager-version') || 'oldVersion'` |
| 2 | 显示条件：`versionChangeSeller.includes(sellerId) && position==='ADMIN'` → 顶部"版本切换"，右侧 新版"回到旧版"/旧版"体验新版" |
| 3 | 点击：确认 → `showLoading('切换中...')` → 2000ms 后 `reLaunch` 壳并写 `manager-version` 取反 |
| 4 | 生效：管理组件 `newVersion` 渲染 `newList`（卡片宫格），否则 `moduleList`（列表）；互联组件 `newVersion` 时导航栏 `#13c2c2`/白字、三 Tab 新版内容，否则旧版 `ConnectList` + 扫码按钮 |
| 5 | 其它写入点：`market-list/Header` 的 `backOldVersion` 只被注释代码调用；`taro-base/config/methods.ts` 的 `getVersionStorage`（无存储时默认写 `oldVersion`）无人调用 |

> **重构后**：新工程没有版本开关，直接是新版——管理 Tab 只渲染 `newList`，互联 Tab 只渲染新版三 Tab；不读写 `manager-version`，不迁移 `versionChangeSeller`、`getVersionStorage`、`backOldVersion`；"版本切换"条目不做。

## 五 · 数据与归属

### 5.1 接口表（本模块直接调用）

{cols: 7% 33% 7% 18% 18% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回字段 | 调用处 |
|---|---|---|---|---|---|
| POST | `/uc/v1/auth/login/wx-miniapp` | uc | `jsCode, appId, toC:true` | `data.accessToken`, `data.user`, `data.wxUser` | `login.wxLogin` |
| POST | `/uc/v1/auth/login/wx-miniapp?scene=bind` | uc | `appId, userWxDTO, toC` | `data.accessToken`, `data.user` | `login.bindUserInfo`（活动页用） |
| POST | `/sc/v1/user/login/wx-cp/miniapp` | sc | `authCode, suiteId` | `data.accessToken`, `data.account{openId, seller.id, user{wx.openId,…}}` | `login.qwLogin` |
| POST | `/uc/v1/auth/login/wx-cp/miniapp/inner` → `/sc/v1/user/login/wx-cp/miniapp/inner/v2` | uc→sc | `sellerId, code, suiteId` | `accessToken, account` | `login.moLiLogin`（本 appid 不走） |
| GET | `/sc/v1/sellers/{sellerId}/staffs` | sc | `wxUserids, status=ON, wxCpStatus=1` | `data[0].position`, `data[0].staffPosition.id` | `qwLogin`、`getStaffInfo/getStaffPosition` |
| GET | `/sc/v1/sellers/{sellerId}/positions/{id}` | sc | `id` | `data.metadata.appletInter`（JSON 串：`conectCheckInter[]`） | `qwLogin` |
| GET | `/sc/v1/sellers/{id}` | sc | `append=wx_cp_statistics` | `data.metadata`（`initApp`、`external_contact_secret` 等）, `name`, `description` | `getSellerInfo` |
| PUT | `/sc/v1/sellers/{sellerId}/metadata/{key}` | sc | body = value（`initApp` 数组：`{appId, createTime, account}`） | — | `setFirstInitApp`（首页首启引导，归 10） |
| UPLOAD | `/sc/v1/sellers/{sellerId}/files` | sc | `part` 文件, `type=IMAGE`, `catalogId=seller|customer` | `data.url` | `taro-base/services/upload.ts` |
| GET | `/cc/v1/contents/{id}` | cc | `id` | `data.title`, `data.body`（HTML） | `pages/index/guide` |

**服务前缀与 baseURL**：全部挂在 `DOMAIN=https://vinci-api.feibing.tech` 下，版本段见下表；路径中的 `{sellerId}` 由拦截器替换。

{cols: 14% 22% auto}

| 前缀 | 常量 | 领域 |
|---|---|---|
| sc | `/sc/v1`、`/sc/v2`、`/sc/v3` | 企业（seller）域：员工、门店、内容、标签、客户等，绝大多数接口 |
| uc | `/uc/v1` | 用户中心：登录、账号、团队 |
| bc | `/bc/v1` | 基础配置：类目、标签、工具 |
| cc | `/cc/v1` | 内容/设备/空间：contents、devices、spaces、footprints |
| mc | `/mc/v1`、`/mc/v2` | 营销：活动、任务、券、签到 |
| tc | `/tc/v1` | 交易：订单、购物车 |
| pc | `/pc/v1` | 平台类目 |
| xc | `/xc/v1` | 企微/公众号/小程序第三方：cp、mps、miniapps |

### 5.2 数据对象

{cols: 18% 42% auto}

| 对象 | 关键字段 | 枚举 / 含义 |
|---|---|---|
| `account`（企微登录） | `openId` · `seller.id`（=sellerId，企微 corpId 形如 `ww…`/`wp…`）· `user{id, nickName, avatar, wx.openId, wxUser, metadata}` | 存储键 `account` |
| `user`（微信登录） | `id, nickName, wx, wxUser, sellerId(飞书)` | 存储键 `user` |
| staff 员工 | `position` · `staffPosition.id` · `status` · `wxCpStatus` | `position`：`ADMIN` 管理员 · `AREA_MANAGER` 督导 · `MANAGER` 经理 · `WAITER` 服务员 |
| position 职位配置 | `metadata.appletInter = '{"conectCheckInter":[…]}'`（本小程序）· `metadata.appletStarMap`（星图小程序） | `conectCheck` 元素与菜单项 `customRole`/`url` 匹配 |
| `appletCustom` | `{custom: boolean, conectCheck: string[]}` | `custom=true` 时覆盖默认 Tab/菜单 |
| Tab 项 | `key, title, url, image, selectedImage, isQy, root?` | `key`：index · space · customer · data · manager · market · me |
| 管理菜单项（newList） | `title, root?, children[{id, title, url, icon, todo, root?, fix?, navigateType?}]` | `todo=true` 弹"功能开发中"；`fix` 为企业白名单 |

### 5.3 本地存储键（全量，按归属）

{cols: 22% 16% 30% auto}

| 键 | 写入方 | 值 | 读取方 / 说明 |
|---|---|---|---|
| `qw-accessToken` | `qwLogin`、`bindUserInfo` | 企微 token 字符串 | 请求拦截器、`upload`；**冷启动清除** |
| `wx-accessToken` | `wxLogin` | 微信 token | 同上；`pay/order` 接口强制使用；冷启动清除 |
| `account` | `qwLogin` | 见 5.2 | `getSellerId`、`getAccountInfo`、`getLoginUserInfo` |
| `user` | `wxLogin`、`bindUserInfo` | 见 5.2 | `getLoginUserInfo`、活动页 |
| `sellerInfo` | `wxLogin` 后 | 企业 `metadata` | 少量页面 |
| `sellerId` | `getSellerId`（非企微） | 默认 `wwa0eca081a49d28e9` 或 query `sid` | 非企微场景企业 ID |
| `appletCustom` | `qwLogin` | `{custom, conectCheck}` | `getCustomList`；冷启动清除 |
| `environment` | `isQy()` 首次计算 | `'wxwork'` 或 undefined | 缓存运行环境；冷启动清除 |
| `groupEnterInfo` | `getGroupEnterInfo` | `wx.getGroupEnterInfo` 结果或错误 | 请求头 `X-Group-*`；冷启动清除 |
| `originalSeller` | — | — | 仅被冷启动清除，未见写入；重构后不迁移 |
| `manager-version` | 管理页版本切换 | `oldVersion` / `newVersion` | 管理页、互联页；**重构后不再使用** |
| `code` | `wxLoginCallBack`（H5） | 公众号 code | H5 专用，重构后不迁移 |
| `fuckHideLoading` | — | `'1'` | 拦截器读取，相关代码已注释，无效；重构后不迁移 |
| `currentShopInfo` / `lastShop` | `taro-base/utils/shop.getShopInfo` | 当前门店 / `{shopId}` | 桌台码批量下载等 |
| `dataFlag` | 无写入 | — | 数据 Tab 读取，恒为 false（归 10） |
| `inviter`、`ids`、`selectAll`、`star-maps.tabCurrent`、`role`、`followSubscription`、`isShare`、`loginUser`、`userLocation` | 各业务页 / 组件 | — | 归属各业务模块，见其架构页 |
| `loginUser`、`defaultShopInfo`、`merchantRouter`、`merchantBaseInfo`、`index_*Config` 等 | `src/native/**` | — | 原生页内部使用；重构后商品页改用统一身份工具，不再读这些键（`index_*Config` 归 80 券表单处理） |

### 5.4 全局 redux store

`src/store/index.ts`：`createStore(rootReducer, applyMiddleware(thunk, logger))`，`app.tsx` 用 `<Provider>` 包裹。**只服务门店号（70 模块）设计器**，壳与其它模块不读。

{cols: 18% 42% auto}

| 切片 | 初始状态 | action type |
|---|---|---|
| `counter` | 计数器样板 | — |
| `Ip` | `storeNumberStatus, ipDetails, ipDetailsV2, ipDetailForm, ipTemplates, ipTemplateDetails, ipEditForm` | `Ip/updateIpTemplates` · `Ip/switchStoreNumber` · `Ip/addDetail` · `Ip/detailForm` · `Ip/updateIpDetailForm` · `Ip/clearDetailForm` · `Ip/editForm` · `Ip/clearForm` |
| `IpDesign` | `currentDesignType, baseSetting, friendConfig{hotAreas, backgroundImage…}, strangerConfig{…}` | `IpDesign/setCurrentDesignType` · `updateFriendConfig` · `updateStrangerConfig` · `clear` · `updateHotAreas` · `updateHotAreaMoving` · `updateHotAreaOperate` |
| `IpTableStickers` | 同 IpDesign 结构 | `IpTableStickers/updateTableStickers`（其余复用 IpDesign 的 type） |
| `Catalogs` | `ipCatalogs[]` | `Catalogs/updateAllIpCatalogs` |
| `Contents` | `posterContents[], tableStickersContents[], contentDetails{}` | `Contents/updateDetail` · `updateAllPosterContents` · `updateAllTableStickersContents` |

**原生重构**：不引入 redux；在门店号分包内用一个 `store.js` 单例（或 `getApp().globalData.ipDesign`）+ 简单订阅，或用 `mobx-miniprogram`。

## 六 · 继承与接缝

{cols: 26% auto}

| 依赖 / 接缝 | 说明 |
|---|---|
| taro-base `utils/index.ts` | `isQy` · `toast` · `getOpenerEventChannel` · `vaildateData` · `getCustomList` · `firstInitApp/setFirstInitApp` · `uploadFileAll` |
| taro-base `utils/seller.ts` | `getSellerId` · `getSellerInfo` · `getStaffPosition` · `getStaffInfo` |
| taro-base `utils/wx.ts` | `getWxCode` · `getQyCode` · `qyCheckSession` · `selectEnterpriseContact` · `sendChatMessage` · `shareToExternal*` · `getGroupEnterInfo` · `checkUpdate` · `saveImageToPhotosAlbum` |
| taro-base `config/methods.ts` | 原 `setBackInfo/getBackInfo/releaseMemory`（页面间内存传值）→ 重构后不迁移，回传统一 `wx.navigateTo({events})` + `getOpenerEventChannel()` |
| 出口 → 10 | 壳渲染首页、数据、管理组件；首页 `firstInitApp` 引导弹窗 |
| 出口 → 20 / 30 | 壳渲染互联、客户组件；非企微去商城 |
| 入口 ← 各业务模块 | 杂项页（附件、模板、二级菜单、成功页）与门店商品页；原"选门店"（search-city、assistantShopList）改调 60 `subpages/shop/picker`；原生券页改调 80 卡券分包 |
| 回到壳 | 原：管理页版本切换 `reLaunch` 壳（重构后无）；任务模块有 `?key=star-maps` 的跳转（壳无此 key，归 50 排除） |

## 七 · 硬约束

{cols: 24% auto}

| 约束 | 内容 |
|---|---|
| **职位** | 互联 Tab 仅 `ADMIN`；管理页分组 `root` 过滤（前三组仅 ADMIN，"线上客户网络"含 ADMIN/AREA_MANAGER/MANAGER，组内"素材"仅 ADMIN、"卡券/接龙"ADMIN+AREA_MANAGER）；首页"查看信息"仅 ADMIN |
| **企业白名单** | 原 `versionChangeSeller`（10 个 sellerId）控制版本切换——重构后不用；菜单项 `fix` 字段为单项白名单，保留 |
| **isQy** | `wx.qy` 存在即企微；决定 token 种类、启动去向、Tab 集合；结果缓存在 `environment` |
| **appid / 常量** | `APPID=wx457323d79650a0cb`（飞冰互联）· `SUITEID=ww384900105feca824`（企微第三方应用）· `CORPID=FB_SELLER_ID=wwa0eca081a49d28e9` · `PRODUCTID=60a899558e592513096acb37` · `CONNECTID=6173cca2bdc100831077c057` |
| **权限声明** | `permission.scope.userLocation`（"您的位置信息将用于添加收货地址"）· `requiredPrivateInfos: [chooseLocation, getLocation]` |
| **插件** | `contactPlugin` v2.2.5，provider `wx5917c8c26f85c588`（企微 `ww-open-data`） |
| **window** | `navigationBarBackgroundColor #fff`、`navigationBarTextStyle black`、`backgroundTextStyle light`、默认标题 "WeChat" |
| **平台** | 企微小程序需在企业微信客户端运行 `wx.qy.*`；开发者工具需企业微信模拟器插件（`qywx_simulator_plugin 2.20.3`） |
| **包体** | 原主包 2 页；重构后主包只放壳 1 页 + 5 个 Tab 组件 + 公共 utils/components；echarts 放分包异步化 |
| **安全** | 前端不放任何密钥/令牌与仓库凭据（`package.json` 的 taro-base 依赖地址含凭据，不进新工程与文档） |

## 八 · 待确认与规划

本页无产品口径待确认（非企微链路见 [总览 U1](app-overview.md)）。原列在此的技术问题已按重构原则定案：1023 改弹窗、请求出错统一 reject（见 4.3"重构后请求层行为"）；冷启动重登保留但改为启动即登录（4.1 注）；`account` 只依赖 `openId` / `seller.id` / `user` 三项，其余字段联调时核对（[台账第三节](app-implementation.md)）。

- [[规划: 原生 `utils/request.js` 实现拦截器 1–8 步与"重构后请求层行为"表，含 `{sellerId}` 替换、401 单次重放、`wx.reportEvent` 埋点、`codeMap` 文案]]
