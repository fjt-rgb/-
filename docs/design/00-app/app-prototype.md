---
title: 应用壳 原型
subtitle: 启动 · 请求失败 · 按职位的自定义底栏 · 版本切换（不实现）· 添加附件 · 模板 · 成功页 · 二级菜单 · 桌台码与海报模版（不实现）· 8 组 24 屏高保真原型（照新版原生源码还原）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/app.js, miniprogram/app.json, miniprogram/pages/page-tabBar/index.js, miniprogram/pages/page-tabBar/index.wxml, miniprogram/components/tab-bar/index.wxml, miniprogram/components/nav-header/index.js, miniprogram/utils/tabs.js, miniprogram/utils/login.js, miniprogram/utils/request.js, miniprogram/utils/env.js, miniprogram/utils/nav.js, miniprogram/pages/subpackage/attachment/attachment-edit/index.js, miniprogram/pages/subpackage/template/index.js, miniprogram/pages/subpackage/template/platform.js, miniprogram/pages/subpackage/success/index.js, miniprogram/pages/subpackage/secondMenu/index.js, docs/design/_mockups/00-app/index.html, src/app.tsx, src/main/index/index.tsx, src/pages/page-tabBar/index.tsx, taro-base/services/request.ts, src/pages/subpackage/sidebar/bind-desk/batch-add/index.tsx, src/pages/subpackage/sidebar/bind-desk/poster/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— `pages[0]` 就是 Tab 壳 `pages/page-tabBar/index`（自定义导航）；企业微信内登录后按职位出底栏，普通微信只显示提示空态。共享工具页由业务页 `openPage`（`wx.navigateTo` + eventChannel）打开。
> **② 主屏** —— 壳 = 当前 Tab 组件（各自用 `nav-header` 绘顶栏）+ 自定义 `tab-bar`；管理员五项，其他职位四项（无「互联」）。
> **③ 关键状态** —— 「正在进入…」启动态、登录失败可重试、请求错误按长短分弹窗 / toast、非企业微信空态。
> **④ 与原版的差别** —— 图画的是当前原生实现；版本切换、桌台码 / 海报两组只作需求存档，不实现。原版 → 新版的差别见第八节「重构调整」。
> **⑤ 现状** —— 高保真原型，照 `miniprogram/` 源码还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/00-app/index.html`。结构见 [应用壳架构](app-architecture.md)。

## 一 · 入口与位置

**打开小程序直接进 Tab 壳；工具页没有菜单入口，只被业务页打开。**

{cols: 30% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 企业微信工作台 / 聊天里打开小程序 | Tab 壳 `pages/page-tabBar/index`，默认首页 Tab | 企业微信内（`wx.qy` 存在） |
| 普通微信打开 | Tab 壳内空态「请在企业微信中打开飞冰互联」 | 非企业微信（A1） |
| 外部带参打开 `?key=customer` 等 | Tab 壳并定位到该 Tab | `key` 在当前底栏里；不在则落到底栏第一项 |
| 门店号欢迎语、计划动作编辑 | 添加附件 `pages/subpackage/attachment/attachment-edit/index` | 回传事件 `addItem` |
| 支付完成 | 成功页 `pages/subpackage/success/index?type=pay` | 当前源码无调用方 |
| 「创建…」/「模板管理」 | 模板 `pages/subpackage/template/index?mode=pick｜manage&type=&url=` | 当前源码无调用方 |
| 门店号首页「渠道码检查」 | 二级菜单 `pages/subpackage/secondMenu/index` | 打开方经 `init` 下发 `{title, secondMenu}` |
| 铺位列表「发送」/ 铺位编辑「海报」 | 批量下载桌台码 / 选择海报模版 | 不实现（A17） |

## 二 · 主屏

### 启动

**壳本身是 `pages[0]`；`onLaunch` 主动登录，壳在登录与取职位期间显示启动态。**

![fig:ui-app-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **启动态** | 居中转圈 +「正在进入…」；无底栏 | `login()` 单例 |
| **Tab 壳首帧** | 底栏按职位一次出全；首页 Tab 先显示骨架（姓名、企业名为灰条，标题兜底「飞冰互联」） | `filterTabs(position)`；`appletCustom` |
| **非企业微信** | 空态插图 +「请在企业微信中打开飞冰互联」 | `isQy()` |
| **新版本** | 原生弹窗「更新提示 / 新版本已经准备好，是否重启应用？」，确定才 `applyUpdate()` | `wx.getUpdateManager` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 打开小程序 | `onLaunch` 清 token、`appletCustom` 等缓存键，`checkUpdate()`；企业微信内立即 `login()`（wx.login → 企业微信登录 → 员工档案 → 职位配置） |
| 登录完成 | 过滤底栏 → `key` 命中则定位到该 Tab，否则第一项 |

### Tab 壳 · 按职位的自定义底栏

**底栏不是微信原生 tabBar，而是壳页面（`navigationStyle: custom`）里的 `tab-bar` 组件；切 Tab 只换渲染的组件，不产生页面栈。**

![fig:ui-app-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **顶栏** | 各 Tab 组件用 `nav-header` 自绘，高度与胶囊对齐：首页 `theme=brand` 青底白字、管理 `theme=white` 白底黑字、数据浅灰底 | — |
| **内容区** | `wx:if` 只渲染当前 Tab 一个组件（`tab-home` / `tab-connect` / `tab-customer` / `tab-data` / `tab-manage`） | — |
| **底栏** | 白底、上阴影；图标高 50rpx，文字 24rpx `#999`，选中 `#13c2c2`（图标换选中图）；底部留安全区 | 见下表 |

{cols: 14% 12% 26% auto}

| key | 文字 | 可见 | 组件 |
|---|---|---|---|
| `index` | 首页 | 企业微信内全员 | `tab-home` |
| `space` | 互联 | 仅 `ADMIN` | `tab-connect` |
| `customer` | 客户 | 企业微信内全员 | `tab-customer` |
| `data` | 数据 | 企业微信内全员 | `tab-data` |
| `manager` | 管理 | 企业微信内全员 | `tab-manage` |

职位配置了 `appletInter.conectCheckInter` 时，再只保留命中项；结果为空则退回按职位过滤的列表。

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点底栏项 | 换成该 Tab 组件并回到顶部；原组件卸载，切回重新挂载并重新请求 |
| 下拉 / 触底 / onShow | 壳转调当前组件的 `refresh()` / `loadMore()` / `show()` |
| 右上角分享 | `{title: '飞冰互联', path: '/pages/page-tabBar/index'}` |

## 三 · 关键状态

### 请求失败

![fig:ui-app-02]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 接口错误文案超过 14 字 | `showModal` 标题「提示」、正文、单按钮「知道了」；文案先按错误码表翻译 |
| 文案 ≤ 14 字 | 无图标 toast |
| 调用方传 `silent` | 不提示，由页面自己显示空 / 错误态 |
| token 过期（HTTP 401） | 清 token → 重新登录 → 原请求重放一次；仍 401 提示「登录失效，请重新进入」 |
| 登录失败 | 壳显示空态「登录失败，请检查网络后重试」+「重新加载」 |
| 企业未安装 / 未授权（1023） | 弹窗「企业尚未安装或授权飞冰互联，请联系企业管理员」 |
| 超时 | 原请求自动重发一次 |
| 路径参数缺失（`/undefined`） | 不发请求，交给页面显示空 / 错误态 |

### 版本切换

**原白名单企业管理员在管理 Tab 切换新版 / 旧版；业主已定只实现新版（A19），本组仅作需求存档。**

![fig:ui-app-04]

{cols: 30% auto}

| 步骤 | 原版表现 |
|---|---|
| 点「版本切换 › 体验新版 / 回到旧版」 | `showModal`「确定要进行版本切换吗?」（取消 / 确定） |
| 确定 | `showLoading('切换中...')`，2 秒后 `reLaunch('/pages/page-tabBar/index')`，随后才写 `manager-version` |
| 重新进入 | 回到首页 Tab；再点「管理」才看到切换后的菜单 |

新版无版本切换条目，不读写 `manager-version`。

## 四 · 添加附件 · `pages/subpackage/attachment/attachment-edit/index`

**一页三种附件：图片、链接、小程序；门店号欢迎语（`welcome-form`）、计划动作编辑（`action-edit`）打开它。**

![fig:ui-app-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 字段 |
|---|---|---|
| **附件类型** | 卡片一行「附件类型」+ 图片 / 链接 / 小程序三个小按钮（选中为主色实心） | `type`: `image` / `link` / `miniprogram` |
| **封面** | 「封面」+ 整宽上传框；图片、小程序必填（红 `*`），链接「（选填）」；上传中显示「上传中…」，已传可预览、× 删除 | `imageUrl` |
| **链接** | 链接、链接标题、链接摘要、有效期(分)（默认 15），均必填 | `link` `linkTrackConfig.urlTitle/urlDesc` `linkExpire` |
| **小程序** | 标题（≤64）、appId、路径必填，原始ID 选填 | `miniprogram.title/appId/page` `originalId` |
| **发送欢迎语** | 开关，默认开 | `noticeType` 0 发送 / 1 不发送 |
| **确认** | `bottom-bar`「确认」；上传中禁用 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 打开（编辑） | `onInit` 收打开方初值回填；`imageUrl = urlPic ‖ picUrl ‖ imageUrl` |
| 切类型 | 换字段组，清空错误提示 |
| 上传 | `wx.chooseMedia` 选一张 → 上传；失败 toast「上传失败」 |
| 确认 | 按类型校验，缺项在字段下标红写原因并 toast 第一条（如「封面不能为空」「小程序标题不能为空」）；有效期须 > 0 → `emitBack` 回传 `addItem` 并返回 |

## 五 · 模板 · `pages/subpackage/template/index?mode=pick｜manage`

**原两页合为一页：`mode=pick` 给平台模板宫格，`mode=manage` 列企业已有模板；原生青底白字导航。**

![fig:ui-app-06]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **选择（pick）** | 标题取 `title` 参数（缺省「添加模板」）；按分组白卡：组名 + 宫格（图标 + 名称） | 页内常量 `platform.js[type]` |
| **管理（manage）** | 标题「模板管理」；「+ 添加模板」卡；按分类分组的模板行（图标 + 标题 + 箭头），无分类归「未分类」 | `GET contents?type=`，触底分页 |
| **空 / 错误** | pick 无模板「暂无可用模板」；manage「暂无模板」，失败「加载失败 · 重新加载」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点平台模板 | 打开 `url`（preview 换 edit）并带 `templateId`、`type`；无路径 toast「未配置路径信息」；编辑页回传 `saved` 后转告打开方并返回 |
| 添加模板（manage） | `TASK_TEMPLATE` 开任务编辑；其余开本页 `mode=pick`；回传 `saved` 后刷新 |
| 点已有模板 | 打开 `url?id=&type=`，回传 `saved` 后刷新 |
| 下拉 / 触底 | manage 重拉第一页 / 续拉下一页 |

## 六 · 成功页与二级菜单

![fig:ui-app-07]

### 成功页 · `pages/subpackage/success/index?type=pay`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 界面 | 导航标题「支付结果」；大号主色对勾、「支付完成」、「您可能需要以下操作」、两个按钮「返回商城（描边）/ 查看订单」 |
| 返回商城 | `redirectTo` 应用商城 `market-list` |
| 查看订单 | `redirectTo` 订单列表 |
| 其它 type | 只做 `pay` |

### 二级菜单 · `pages/subpackage/secondMenu/index`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 入参 | 打开方经 eventChannel `init` 下发 `{title, secondMenu}`；标题 `setNavigationBarTitle`，缺省「功能菜单」 |
| 行 | 白色圆角卡：标题 + 可选「描述：…」「适用范围：…」；可点的行（有子项或有 url）才有右箭头 |
| 点有子项的行 | 再开一层本页；页面栈 ≥ 9 层时改为页内下钻，顶部「‹ 返回上级」 |
| 点叶子 | 有 url 则 `navigateTo`；无 url 无动作 |
| 无数据 | 600ms 内没收到 `init` → 空态「暂无菜单」 |

## 七 · 批量下载桌台码与选择海报模版（A17 待定）

**两页唯一入口在铺位列表 / 铺位编辑，已判为新版不可达；新工程不实现，本组按原版源码存档。**

![fig:ui-app-08]

{cols: 30% auto}

| 页面 | 原版要点 |
|---|---|
| 批量下载桌台码 `…/bind-desk/batch-add/index?type=` | 卡片两行：公司邮箱（必填，校验失败 toast「请填写正确邮箱地址」）、是否携带背景图开关；底部通栏「确定发送」→ 发请求但不等结果，直接 toast「已发送至邮箱, 请5-10分钟后查收」，0.5 秒后返回 |
| 选择海报模版 `…/bind-desk/poster/index?type=&id=` | 上方海报预览（二维码、红色桌号）；底部白色面板「选择样式」横滑：内置模板（仅 POSTER / TABLE_STICKERS 有「默认样式」）+ 企业自存模板（右上角编辑图标 → ActionSheet「编辑 / 删除 / 取消」）+ 末尾「自定义」；通栏「保存」 |
| 编辑态 | 左上「返回」，右上「颜色 白色 / 黑色 / 红色」「定位 居中 / 绝对」标签；拖动 / 缩放二维码与桌号，500ms 防抖写坐标；保存弹 AtModal「请输入名称」+ 输入框 +「确定」，空名称 toast「请输入海报名称」 |
| 删除 | `showModal`「提示 / 确定要删除吗?」→ toast「删除成功」 |
| 回传 | eventChannel `checkedPoster` |

## 八 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 闪屏页 `main/index` → `redirectTo` 分包里的壳，两次跳转才见首页 | 壳进主包作 `pages[0]`，闪屏页与 `main/two` 占位页取消；登录与职位就绪前壳内显示启动态（转圈 +「正在进入…」） |
| 闪屏页中央品牌图（宽 50%），白底默认导航「飞冰互联」 | 不再有闪屏页 |
| 不主动登录，靠首个请求 401 触发；`isLogin` + 200ms 轮询防并发 | `onLaunch` 主动登录，`login()` 单例 Promise；所有请求先 `ensureLogin()` |
| 底栏先空后出现；无安全区 | 登录完成后一次渲染；底栏补 `safe-area-inset-bottom` |
| Tab 壳首帧 `showLoading('加载中')` 遮罩，首页顶栏兜底「飞冰互联」、企业卡「未知企业」 | 首页 Tab 显示骨架条，不弹遮罩 |
| 切 Tab 即卸载，切回重新请求 | 维持原行为（`wx:if` 只挂当前 Tab）；下拉 / 触底 / onShow 由壳统一转调组件 `refresh` / `loadMore` / `show` |
| 各 Tab 组件内 `usePullDownRefresh` / `useReachBottom` 各自响应 | 壳页面统一转发 |
| 登录 / 职位取不到：底栏不出现，首页一直「加载中」 | 登录失败显示「登录失败，请检查网络后重试 · 重新加载」；取不到员工档案时按无职位过滤底栏（无「互联」） |
| 普通微信打开：闪屏 `redirectTo` 应用商城 `market-list` | 壳内空态「请在企业微信中打开飞冰互联」（A1 待定，商城页尚未注册） |
| 底栏另有仅非企业微信的「商城 / 我的」两项 | 删除，只保留五项 |
| 1023 跳未注册的 `/pages/install/index` | 弹窗「企业尚未安装或授权飞冰互联，请联系企业管理员」 |
| 新版本静默重启 | 弹窗「更新提示 / 新版本已经准备好，是否重启应用？」，确定才重启 |
| 分享占位标题「自定义标题」与未注册路径 | 「飞冰互联」+ 壳路径 |
| 外部 `key` 不在底栏时 `current=-1`，无选中项 | 落到底栏第一项 |
| 请求错误默认弹「提示 / 知道了」；`hideModal` 时 toast 带英文引号 | 文案超过 14 字弹窗、否则 toast 原文；`silent` 由调用方自理 |
| 版本切换：确认后 `showLoading` 2 秒再 `reLaunch`（回首页 Tab），之后才写标记 | 不实现版本切换（A19 已定），不读写 `manager-version` |
| 附件页事件名 `updata`；上传无提示；校验缺项只 toast | 初值走 `onInit`，回传 `addItem`；上传中「上传中…」并禁用确认；缺项就地标红 + toast 第一条；类型按钮样式照旧 |
| 模板两页分开；未知 type `undefined.map` 白屏；管理页只加载第一页且每次 onShow 重拉；无分类的模板报错；TEAM_TEMPLATE「管理团队」组重复 | 合一页 `mode=pick｜manage`；空状态「暂无可用模板」；触底分页、从编辑页回传 `saved` 再刷新；归「未分类」；常量去重 |
| 成功页 `switchTab` 非 Tab 页无反应；四个 type 只有 pay 有入口 | `redirectTo`；只做 pay |
| 二级菜单无限递归开页；叶子无 url 时点击无反应但有箭头；事件名 `acceptDataFromFirstMenu` | 页面栈 ≥ 9 层时页内下钻 +「‹ 返回上级」；无 url 的叶子不显示箭头；事件名 `init`；无数据显示「暂无菜单」 |
| 桌台码不等接口就提示已发送；海报回传 `checkedPoster` | 两页不实现（A17） |

## 九 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；前六组按新版源码（`pages/page-tabBar`、`components/tab-bar`、`utils/request.js`、`utils/login.js`、各工具页 `index.wxml` / `index.js`）还原，版本切换与桌台码 / 海报两组按原版源码存档，图标为示意。

## 十 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| A1 | [[待确认: 普通微信打开做到哪一步。建议默认：只做「直接进应用商城」，不做壳内商城 / 我的 Tab；当前新版只显示「请在企业微信中打开飞冰互联」，商城页 `market-list` 尚未注册]] |
| A17 | [[待确认: 批量下载桌台码、选择海报模版两页是否保留。建议默认：不做，由门店号列表承接]] |
| A19 | 已定：只实现新版，不做版本切换（无旧版菜单、无版本切换条目，不读写 `manager-version`） |
| — | [[规划: 联调就绪后取企业微信真机截图，核对启动、底栏安全区与四个工具页]] |
