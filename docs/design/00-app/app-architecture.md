---
title: 应用壳 架构
subtitle: 原生路由与组件 · 启动与登录 · 请求层 · Tab 过滤 · 版本标记 · 接口 · 数据对象 · 存储键 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/app.config.ts, src/app.scss, src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/tool/index.tsx, src/pages/space/index.tsx, src/config/let.ts, src/store/index.ts, src/store/reducers.ts, src/native/utils/codeMap.js, config/index.js, project.config.json, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/upload.ts, taro-base/services/uc/login.ts, taro-base/config/api.ts, taro-base/config/methods.ts, taro-base/utils/index.ts, taro-base/utils/seller.ts, taro-base/utils/user.ts, taro-base/utils/wx.ts, taro-base/plugins/index.js, docs/design/_legacy/00-overview/app-architecture.md, docs/design/_legacy/00-overview/app-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— 主包只有 Tab 壳 1 页 + 5 个 Tab 组件 + 公共 `utils/` 与 `components/`；共享工具页 4 页各自成小分包。
> **② 关键合同** —— 请求自动带 `Authorization: bearer <token>`、替换 URL 里的 `{sellerId}`；成功 = HTTP 2xx 且 `code ∈ {0, 200, 空}`；失败一律 reject 并由封装层提示一次；401 重登后重放一次。
> **③ 身份链** —— `wx.login` → `wx.qy.login` → 员工档案（职位）→ 职位配置（`appletCustom`）。
> **④ 约束** —— 只在企业微信内进壳；「互联」仅管理员；版本切换仅白名单企业管理员；前端不放任何密钥。

## 一 · 原生路由与组件

{cols: 38% 14% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `pages/page-tabBar/index`（Tab 壳，`pages[0]`） | 主包 | `pages/page-tabBar/index` + `main/index/index`（闪屏并入）+ `main/two/index`（占位，去掉） |
| `components/tab-bar`（自定义底栏） | 主包 | 壳内联底栏 |
| `components/tab-home` · `tab-connect` · `tab-customer` · `tab-data` · `tab-manage` | 主包 | `pages/index` · `pages/space` · `pages/customer/customer-list` · `pages/data` · `pages/tool`（原来就是组件，未注册为页面） |
| `pages/subpackage/attachment/attachment-edit/index` | `pkg-app-attach` | 同路由 |
| `pages/subpackage/success/index` | `pkg-app-success` | 同路由 |
| `pages/subpackage/template/index` | `pkg-app-template` | `template/template-list` + `template/template-manage-list` |
| `pages/subpackage/secondMenu/index` | `pkg-app-menu` | 同路由 |
| `pages/subpackage/sidebar/bind-desk/batch-add/index`、`…/poster/index` | （A17 定后再登记） | 同路由 |

{cols: 30% auto}

| 公共模块 | 职责 |
|---|---|
| `utils/config.js` | 域名、`APPID`、`SUITEID` 等常量，只此一处 |
| `utils/request.js` | 请求层（第三节），`createService(url)` 提供 `get/post/put/delete/trash/getList/getAll` |
| `utils/login.js` | `login()` 单例、`wxLogin`、`qwLogin`、`appletCustom` 写入 |
| `utils/seller.js` | `getSellerId`、`getSellerInfo`、`getStaffInfo`、`getStaffPosition`（都先 `await login()`） |
| `utils/env.js` | `isQy()`（`wx.qy` 存在），结果缓存 |
| `utils/wx.js` | 企业微信 JSSDK 封装：`qy.login`、`checkSession`、`selectEnterpriseContact`、`openEnterpriseChat`、`shareToExternal*` 等 |
| `utils/upload.js` | `/sc/v1/sellers/{sellerId}/files`，`name=part` |
| `utils/storage-keys.js` | 存储键常量（第五节） |
| `utils/code-map.js` | 错误码文案表（原生 139 条） |
| `utils/nav.js` | `openPicker(url, init) → Promise<picked>`，封装 `navigateTo` + eventChannel（与公共选择页共用） |
| `app.wxss` | 设计令牌变量与通用类（令牌见 [公共组件架构](../60-common/comp-architecture.md)） |

壳页面配置：`navigationStyle: custom`、`enablePullDownRefresh: true`、`backgroundColor: #f5f6f7`、`usingComponents` 引入 5 个 Tab 组件与 `tab-bar`；图表组件 `ec-canvas` 放分包异步化（`componentPlaceholder`）。

## 二 · 运转

### 启动与登录

{cols: 8% 32% auto}

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | `App.onLaunch` | 清 `wx-accessToken` `qw-accessToken` `groupEnterInfo` `appletCustom` `environment`（不跨会话复用 token，防切换企业串号）→ `login()` → 检查更新 |
| 2 | 壳 `onLoad` | `isQy()` 为假 → `redirectTo` 应用商城；为真 → 显示启动态 |
| 3 | 微信登录 | `wx.login` → `POST /uc/v1/auth/login/wx-miniapp {jsCode, appId, toC:true}` → 存 `wx-accessToken`、`user` |
| 4 | 企业微信登录 | `wx.qy.login` → `POST /sc/v1/user/login/wx-cp/miniapp {authCode, suiteId}` → 存 `qw-accessToken`、`account` |
| 5 | 员工与职位配置 | `GET …/staffs?wxUserids=<openId>&status=ON&wxCpStatus=1&pageSize=1` → `position`、`staffPosition.id` → `GET …/positions/{id}` → 解析 `metadata.appletInter.conectCheckInter` → 存 `appletCustom={custom, conectCheck}`；无职位配置存 `{custom:false, conectCheck:[]}` |
| 6 | 壳渲染 | 过滤底栏 → 渲染 `key`（缺省 `index`）对应 Tab |
| 失败 | 任一步失败 | `loginPromise` 置空、壳显示「登录失败」可重试；1023 见请求层 |

原来有 7 个特定小程序走的 `moLiLogin` 分支，本 appid 不在其内，不实现。

### 请求层

{cols: 8% 30% auto}

| 步 | 动作 | 规则 |
|---|---|---|
| 1 | 拼 URL | 非 `http` 开头时加 `DOMAIN` |
| 2 | 等登录 | URL 不含 `/login` 时先 `await loginPromise` |
| 3 | 选 token | 企业微信用 `qw-accessToken`，否则 `wx-accessToken`；URL 含 `pay` / `order` 一律 `wx-accessToken` |
| 4 | 请求头 | `Authorization: bearer <token>`、`X-Group-Encrypted` / `X-Group-Iv`（`wx.getGroupEnterInfo`）；`/login` 且非 `scene=bind` 不带 Authorization |
| 5 | `{sellerId}` | 参数里的 `sellerId` 优先，否则 `getSellerId()`；取不到直接 reject，不发请求 |
| 6 | 埋点 | `wx.reportEvent('wxdata_perf_monitor', {id, error_code, error_msg, cost_time})` |
| 7 | 成功 | 2xx 且 `data.code ∈ {0, 200, 空}` → resolve 响应体 |

{cols: 22% auto}

| 失败情形 | 处理 |
|---|---|
| 任何失败 | reject `{statusCode, code, message}`；封装层提示一次（默认 toast，需确认的码用弹窗）；调用方可传 `silent:true` 自理 |
| HTTP 401 | 清两个 token → `await login()` → 重放一次；再 401 提示「登录失效，请重新进入」 |
| 1023 企业未安装 | 弹窗「企业尚未安装或授权飞冰互联，请联系企业管理员」 |
| timeout | 自动重放最多 1 次 |
| 提示文案 | `codeMap[code]` → `message` → 「请求失败」 |

### Tab 过滤

{cols: 8% auto}

| 步 | 规则 |
|---|---|
| 1 | 默认集：首页 · 互联（`root=[ADMIN]`）· 客户 · 数据 · 管理；保留无 `root` 或 `root` 含当前 `position` 的项 |
| 2 | `appletCustom.custom` 为真：在第 1 步结果上再只保留 `conectCheck` 命中 `item.customRole ‖ item.url ‖ item.key` 的项（原 getCustomList 作用于已按 `root` 过滤的列表，互联仍只给 ADMIN）；结果为空退回第 1 步 |
| 3 | 职位取不到：按无职位过滤（无互联），内容区显示可重试状态 |
| 4 | `key` 参数指向被过滤掉的 Tab：回落首页 |

### 版本标记

{cols: 8% auto}

| 步 | 规则 |
|---|---|
| 1 | 管理 Tab 挂载时读 `manager-version`，缺省 `newVersion`（原来缺省 `oldVersion`） |
| 2 | 条目显示条件：`versionChangeSeller` 白名单含当前 `sellerId` 且 `position==='ADMIN'`；白名单移到 `config/whitelist.js` |
| 3 | 确认切换：写 `manager-version` 取反 → `reLaunch('/pages/page-tabBar/index?key=manager')` |
| 4 | 读取方：管理 Tab（宫格 / 列表）、互联 Tab（新版三栏 / 旧版列表）；范围见 A19 |

## 三 · 接口

{cols: 7% 42% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| POST | `/uc/v1/auth/login/wx-miniapp` | 微信登录，换 `wx-accessToken` 与 `user` |
| POST | `/uc/v1/auth/login/wx-miniapp?scene=bind` | 绑定用户信息（活动页用） |
| POST | `/sc/v1/user/login/wx-cp/miniapp` | 企业微信登录，换 `qw-accessToken` 与 `account` |
| GET | `/sc/v1/sellers/{sellerId}/staffs?wxUserids=&status=ON&wxCpStatus=1` | 当前员工、职位 |
| GET | `/sc/v1/sellers/{sellerId}/positions/{id}` | 职位配置 `metadata.appletInter` |
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | 企业信息、`metadata` |
| UPLOAD | `/sc/v1/sellers/{sellerId}/files` | 上传图片（附件、海报） |
| GET | `/sc/v1/sellers/{sellerId}/contents?type=&pageNum&pageSize=10` | 模板管理列表；海报自有模板（`status=PUBLISHED`） |
| POST / PUT / DELETE | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | 海报模板保存 / 删除（A17） |
| GET | `/sc/v1/sellers/{sellerId}/places/send?email&withBackground&type&shopId` | 桌台码发送到邮箱（A17） |

服务前缀：`sc` 企业域 · `uc` 用户中心 · `bc` 基础配置 · `cc` 内容 / 设备 · `mc` 营销与任务 · `tc` 交易 · `pc` 平台类目 · `xc` 企业微信 / 公众号第三方；均挂在同一 `DOMAIN` 下（开发期域名见 E2）。

## 四 · 数据对象与枚举

{cols: 18% auto}

| 对象 | 关键字段 |
|---|---|
| `account` | `openId` · `seller.id`（= sellerId）· `user{id nickName avatar wx}`；新代码只依赖这三项 |
| staff | `position`：`ADMIN` 管理员 · `AREA_MANAGER` 区域经理 · `MANAGER` 店长 · `WAITER` 店员；`staffPosition.id` |
| `appletCustom` | `{custom: boolean, conectCheck: string[]}` |
| Tab 项 | `{key, title, icon, selectedIcon, root?, customRole?}`；`key`：`index` `space` `customer` `data` `manager` |
| 附件 `addItem` | `{type, noticeType}` + image：`imageUrl`；link：`link linkExpire linkTrackConfig{urlTitle urlDesc urlPic saveAsRadarLink:false}`；miniprogram：`originalId miniprogram{appId page picUrl title}` |
| 模板常量 | `{catalogName, children[{type, name, icon, id?}]}`，按 `type` 取 |
| 菜单项 | `{title, url?, desc?, range?, children?}` |

**页面传值约定**：打开方 `wx.navigateTo({url, events:{picked, saved}, success(r){ r.eventChannel.emit('init', 初值) }})`；被打开页 `onLoad` 里 `getOpenerEventChannel()` 收 `init`，完成时 emit `picked` / `saved` 后单级 `navigateBack`。不做 `setBackInfo` / `globalData` 回传。

## 五 · 存储

{cols: 22% 26% auto}

| 键 | 写入方 | 说明 |
|---|---|---|
| `qw-accessToken` · `wx-accessToken` | 登录 | 请求层读；启动清除 |
| `account` · `user` | 登录 | 身份 |
| `sellerInfo` | 微信登录后 | 企业 `metadata` |
| `appletCustom` | 企业微信登录 | Tab 过滤；启动清除 |
| `environment` | `isQy()` | 运行环境缓存；启动清除 |
| `groupEnterInfo` | `getGroupEnterInfo` | 请求头 `X-Group-*`；启动清除 |
| `manager-version` | 版本切换 | `oldVersion` / `newVersion`，缺省新版 |
| `currentShopInfo` · `lastShop` | 门店工具 | 当前门店（桌台码用） |

不迁移：`originalSeller`（无写入）、`code`（H5）、`fuckHideLoading`（无效）、`src/native` 私有键。全局 redux store 只服务门店号设计器，归门店号节点用分包内单例 store 实现，壳不引入。

## 六 · 硬约束

{cols: 24% auto}

| 约束 | 内容 |
|---|---|
| 企业微信 | `wx.qy` 存在才进壳；`wx.qy.*` 只能在企业微信客户端或带企业微信模拟器插件的开发者工具里运行 |
| 职位 | 互联 Tab 仅 `ADMIN`；管理 Tab 分组与入口按职位过滤（见管理 Tab） |
| 企业白名单 | 版本切换 `versionChangeSeller`；菜单项 `fix` 单项白名单；集中到 `config/whitelist.js` |
| 常量 | `APPID` 飞冰互联小程序 · `SUITEID` 企业微信第三方应用；只在 `utils/config.js` |
| 权限声明 | `scope.userLocation`（添加收货地址）；`requiredPrivateInfos: [chooseLocation, getLocation]` |
| 插件 | `contactPlugin` 2.2.5（企业微信 `ww-open-data` 显示姓名 / 头像） |
| 包体 | 主包 ≤ 2MB：壳 + Tab 组件 + utils + 公共组件；echarts 放分包异步化 |
| 页面栈 | 微信上限 10 层；递归页（二级菜单）超过 8 层改 `redirectTo` |
| 安全 | 前端不放任何密钥 / 令牌 / 仓库凭据；AI 等第三方调用走后端代理 |

## 七 · 原页面去向

{cols: 40% 12% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| `main/index/index` 闪屏 | 合并 | 壳启动态 |
| `main/two/index` 占位 | 不重构 | 只为满足原生 tabBar 至少两项，死页 |
| `pages/page-tabBar/index` | 重构 | 同路由，主包首页 |
| `pages/index/me/index`、`pages/index/guide/index` | 移交 | [首页 Tab](../10-tab-home/home-architecture.md)（`pages/me/index`、`pages/guide/index`） |
| `subpages/search-city/index`、原生 `assistantShopList` | 合并 | 管理 › 门店 `subpages/shop/picker` |
| `pages/subpackage/attachment/attachment-edit/index` | 重构 | 同路由 |
| `pages/subpackage/success/index` | 重构 | 同路由，只做 `type=pay` |
| `template/template-list` + `template/template-manage-list` | 合并 | `pages/subpackage/template/index?mode=pick｜manage` |
| `pages/subpackage/secondMenu/index` | 重构 | 同路由 |
| `…/bind-desk/batch-add`、`…/bind-desk/poster` | 待定 | A17 |
| 原生 `navigator` / `product` / `productAdd` / `productUnitChoice` / `productNorm` / `productAttr` / `catalogs_ta` | 移交 | 管理 › 商品：`pages/store-product/{list,form,catalog}` |
| 原生 `couponList` / `createCoupon` | 移交 | 管理 › 卡券：券模板列表 / 表单 |
| `pages/me/index`（非企业微信「我的」） | 不重构 | A1 |
| `pages/subpackage/sidebar/` 下 12 页、原生 `productUnitEdit` `productAdd_ta` `custom-tab-bar` | 不重构 | 入口全在注释或未登记页里 |
