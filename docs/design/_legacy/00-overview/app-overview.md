---
title: 应用壳与全局 总览
subtitle: 飞冰互联企微小程序（Taro 版新版本）的启动、身份、Tab 壳、新老版本开关、请求层与杂项页面 · 原生重构的地基
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/app.config.ts, src/app.scss, src/main/index/index.tsx, src/main/two/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/page-tabBar/index.module.scss, src/pages/tool/index.tsx, src/pages/space/index.tsx, src/pages/index/index.tsx, src/config/let.ts, src/config/color.ts, src/config/index.ts, src/styles/mixins.scss, src/store/index.ts, src/store/reducers.ts, src/components/TabBar/index.tsx, config/index.js, project.config.json, project.tt.json, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/uc/login.ts, taro-base/config/api.ts, taro-base/config/methods.ts, taro-base/utils/index.ts, taro-base/utils/seller.ts, taro-base/utils/user.ts, taro-base/utils/wx.ts, taro-base/plugins/index.js]
---

> **一分钟读懂**
> **① 是什么** —— 本模块是整个小程序的"壳"：冷启动页 `main/index` 判断运行环境，企业微信内进入单页 Tab 壳 `pages/page-tabBar/index`（首页 · 互联 · 客户 · 数据 · 管理），普通微信内去商城列表；外加登录与身份、请求层、本地存储、主题色和十余个被各业务模块共用的杂项页（附件编辑、模板选择、二级菜单、成功页、原生商品/卡券页等）。
> **② 给谁、什么场景** —— 企业微信里的企业员工（管理员 ADMIN、督导 AREA_MANAGER、经理 MANAGER、服务员 WAITER）打开"飞冰互联"小程序办公；重构工程师据此搭原生工程骨架。
> **③ 能做什么** —— 静默登录换 token（`wx.login` + `wx.qy.login` 两段）· 按职位与企业自定义配置裁剪 Tab · 统一请求（`{sellerId}` 替换、401 自动重登重放、出错统一提示）· 共享杂项页。原有的"新老版本切换"在重构后去掉：新工程只有新版。
> **④ 与其它部分的分工** —— 五个 Tab 的**内容**分别归 10（首页/数据）、20（互联）、30（客户）、10（管理页 newList 入口）等业务模块；本模块只管壳、切换机制和全局能力。公共组件归 01。
> **⑤ 现状与重构** —— 源码为 Taro 3.4 + React 17，appid `wx457323d79650a0cb`；Tab 壳不是微信原生 tabBar，而是一个页面内按 key 切换组件；`src/native` 下的原生商品/卡券页是需求参考，重构时按统一请求层与 eventChannel 重写，不整目录照搬。22 个可达页重构后合并为 10 个原生页（见台账）。
>
> 合同见 [应用壳架构](app-architecture.md)，界面见 [应用壳原型](app-prototype.md)，进度见 [应用壳台账](app-implementation.md)，全量页面与分包方案见 [页面地图](page-map.md)。

## 一 · 定位与用户

**应用壳回答"小程序怎么启动、你是谁、你能看到哪些 Tab、请求怎么发出去"。** 所有业务页面都站在它上面：拿 token、拿企业 ID（sellerId）、拿职位、按版本开关决定渲染哪套入口。

{cols: 18% auto}

| 项 | 定义 |
|---|---|
| **一句话** | 飞冰互联企微小程序的启动、身份、Tab 壳与全局基础设施 |
| **运行环境** | 企业微信（`wx.qy` 存在 → `isQy()` 为真，主场景）；普通微信（降级到商城）；飞书（`TARO_ENV=tt`，不在重构范围） |
| **用户** | 企业员工四种职位：`ADMIN` 管理员 · `AREA_MANAGER` 督导 · `MANAGER` 经理 · `WAITER` 服务员 |
| **身份三要素** | token（`qw-accessToken` / `wx-accessToken`）· 企业 `sellerId`（`account.seller.id`）· 职位 `position`（员工档案） |
| **版本** | 原：本地存储 `manager-version`（`oldVersion` 默认 / `newVersion`）+ 白名单切换 → 重构后：无版本开关，直接是新版，不读写 `manager-version` |

{cols: 26% 30% auto}

| 是 | 不是 | 原因 |
|---|---|---|
| 一个自绘 Tab 的**单页壳** | 微信原生 `tabBar` | `app.config.ts` 的 `tabBar.custom:true` 只挂了两个占位页（`main/index`、`main/two`），真实 Tab 在 `page-tabBar` 页面内用 state 切换 |
| 静默登录 | 有登录页 | 无登录界面；首个请求无 token 时拦截器返回 401，`request()` 捕获后调 `LoginService.login()` 再重放 |
| 只有新版 | 新老版本开关 | 原代码同一份代码按 `manager-version` 分支渲染；重构后只实现 newVersion 分支，开关整体去掉 |
| 杂项共享页的归属地 | 这些页的业务主人 | 附件编辑、模板、二级菜单等由 30/40/60/70/80 等模块调用，本模块只描述页面本身 |

## 二 · 全景图

```
            冷启动 main/index/index（Logo 闪屏）
                     │
          ┌──────────┴───────────┐
     isQy()=true             isQy()=false
          │                       │
  redirectTo                redirectTo
  pages/page-tabBar/index   pages/subpackage/market/market-list（商城，归 30）
          │
  ┌───────┼────────┬─────────┬─────────┐
 首页   互联       客户      数据      管理
(10)  (20,仅ADMIN) (30)     (10)   (newList→各业务模块)
  │                                    │
  ├─ 我（pages/index/me）               ├─ 版本切换（白名单企业 ADMIN）→ reLaunch 壳
  └─ 服务指引（pages/index/guide）       └─ 企业管理/安全/标签/商务/上下游/任务/铺位/门店/门店号/设备/商品/交易/客户/素材/卡券/接龙

  共享杂项页（被业务模块 navigateTo）：附件编辑 · 模板选择/管理 · 二级菜单 · 成功页 · 选门店(search-city)
                                       · 桌台码批量下载 · 海报模版 · 原生商品/卡券页(native/)
  全局：登录(uc/sc) · 请求拦截器 · redux store(门店号设计态) · 本地存储 · 主题色 #13c2c2
```

1. **两次跳转才见首页**：原 `main/index` 只是闪屏，`redirectTo` 到 `page-tabBar`（在分包里）后才渲染首页；重构后壳进主包并作为 `pages[0]`，闪屏页取消，非企微在壳 `onLoad` 里 `redirectTo` 商城。图中"版本切换"一支重构后不存在。
2. **Tab 是组件不是页面**：`pages/index`、`pages/space`、`pages/customer/customer-list`、`pages/data`、`pages/tool` 都**未在 app.config 注册为页面**，只作为组件被壳 import；Tab 列表里的 `url` 字段从不被跳转。
3. **身份懒加载**：原代码没有显式登录步骤，靠第一次请求的 401 触发登录；重构后 `onLaunch` 主动登录，请求层等待同一个登录 Promise，不再依赖 401 触发。

## 三 · 核心能力

{cols: 22% auto 18%}

| 能力 | 用户得到什么 | 页面 / 位置 |
|---|---|---|
| **环境分流** | 企微员工进工作台，普通微信用户进商城 | `main/index/index` |
| **Tab 壳** | 底部 5 个 Tab，按职位隐藏"互联"（仅 ADMIN），可被企业自定义配置覆盖 | `pages/page-tabBar/index` |
| **静默登录** | 打开即用，无需输入账号；token 失效自动续上 | `taro-base/services/uc/login.ts` |
| **企业与职位识别** | 只看到自己职位能用的入口 | `getSellerId` · `getStaffPosition` |
| **企业自定义菜单** | 管理员在后台为职位配置可见 Tab/菜单（`appletInter.conectCheckInter`） | `appletCustom` 存储 + `getCustomList` |
| ~~新老版本切换~~ | 原：白名单企业管理员"体验新版 / 回到旧版"；重构后去掉 | （不重构） |
| **统一请求与报错** | 错误以"提示 · 知道了"弹窗呈现；性能埋点。重构后请求失败一律 reject，由封装层统一提示 | `utils/request.js`（原 `taro-base/services/request.ts`） |
| **自动更新** | 新版本下载完成即重启应用 | `checkUpdate()` in `app.tsx` |
| **共享杂项页** | 添加附件、选模板、二级菜单、选门店、成功页、批量下载桌台码、选海报模版 | 见原型页第二节 |
| **门店商品页** | 门店商品（堂食/外卖/商城）列表、编辑（含规格/属性/单位）、分类设置；优惠券页移交 80 | 原 `native/page/**` → 重构后 3 页 |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 经过 |
|---|---|
| **员工首次打开** | 原：闪屏 → `isQy` → 壳 → 首个请求无 token → 401 → 登录 → 重放。重构后：壳即首页，`onLaunch` 主动发起登录（单例 Promise：`wx.login` → `wx.qy.login` → 员工档案与职位配置写 `appletCustom`），各请求等待登录完成再发出 → 首页出数据 |
| **打开管理/互联 Tab** | 原需白名单管理员先切到新版；重构后直接显示 newList 卡片与互联新版三 Tab（合作广场/联盟/企业主页） |
| **督导打开** | 底部只有 首页 · 客户 · 数据 · 管理（无"互联"）；管理页只显示 root 含 `AREA_MANAGER` 的分组 |
| **编辑门店号欢迎语附件** | 门店号模板编辑（70）→ `navigateTo` 附件编辑页 → eventChannel `updata` 回填 → 确认 → emit `addItem` → 返回（原本就是 eventChannel，重构后照用） |
| **门店商品维护** | 管理 › 商品（80）→ 企业全部菜单 → 选门店 → 原 `navigator`（类型列表）→ `product` → `productAdd`；重构后：选门店 → 门店商品列表（顶部堂食/外卖/商城切换）→ 商品表单（规格/属性/单位用页内弹层） |
| **token 过期** | 任一请求返回 HTTP 401 → 清两个 token → 重新登录 → 原请求重放，用户无感 |

## 五 · 与其它模块的分工

{cols: 20% auto}

| 模块 | 分工 |
|---|---|
| **01 公共组件** | `compon/*` 选择器页、taro-base components/hooks、`nativeComponents`（contactPlugin、ec-canvas）的原生方案；本模块只说明它们如何被壳加载 |
| **10 首页与数据** | 首页 Tab（`pages/index`）、数据 Tab（`pages/data`）、管理 Tab 的 newList 内容；本模块写"版本切换"条目与壳 |
| **20 互联** | 互联 Tab（`pages/space`）新版内容；本模块只写它读取 `manager-version` 的分支 |
| **30 客户** | 客户 Tab（`pages/customer/customer-list`）与非企微商城 `market-list`；"我"页跳入的订单/兑换券 |
| **40–90 业务模块** | 调用本模块杂项页（附件、模板、二级菜单、门店商品）；选门店并入 60 统一选择页 `subpages/shop/picker`，优惠券列表/创建移交 80 卡券分包 |
| **99 附录** | 页面清单生成脚本、Taro→原生对照规则 |

## 六 · 待确认与规划

{cols: 8% auto 34%}

| # | 产品口径问题 | 建议默认做法 |
|---|---|---|
| U1 | [[待确认: 非企微（普通微信）打开小程序这条链路做不做、做到哪——原代码进商城后回不到壳，壳里"商城 · 我的"两个 Tab 渲染空白]] | 只做"非企微直接进 30 商城 market-list"；不做壳内商城/我的 Tab，不重构 `pages/me` |

已按重构原则定案、不再询问的（明细见 [台账第三节](app-implementation.md)）：新版本开关去掉、请求出错统一 reject、`appletCustom.conectCheck` 同时按 `customRole` / `url` 匹配。

- [[规划: 壳作为主包首页（闪屏并入），五个 Tab 内容做成自定义组件，切换不入栈]]
