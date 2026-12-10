---
title: 应用壳 原型
subtitle: 启动 · 请求失败 · 按职位的自定义底栏 · 版本切换 · 添加附件 · 模板 · 成功页 · 二级菜单 · 桌台码与海报模版 · 8 组 24 屏高保真原型（照源码还原当前界面）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.tsx, src/main/index/index.tsx, src/pages/page-tabBar/index.tsx, src/pages/page-tabBar/index.config.ts, src/pages/page-tabBar/index.module.scss, src/pages/tool/index.tsx, src/pages/index/index.tsx, src/components/Card/index.tsx, src/pages/subpackage/template/template-list/index.module.scss, src/config/let.ts, src/config/contact.ts, src/components/Upload/index.tsx, taro-base/services/request.ts, taro-base/services/uc/login.ts, taro-base/utils/wx.ts, src/pages/subpackage/attachment/attachment-edit/index.tsx, src/pages/subpackage/success/index.tsx, src/pages/subpackage/market/market-pay/index.tsx, src/pages/subpackage/template/template-list/index.tsx, src/pages/subpackage/template/template-manage-list/index.tsx, src/pages/subpackage/secondMenu/index.tsx, src/pages/subpackage/sidebar/bind-desk/batch-add/index.tsx, src/pages/subpackage/sidebar/bind-desk/poster/index.tsx, taro-base/components/Poster, taro-base/config/posterTemplate, docs/design/_legacy/00-overview/app-prototype.md, docs/design/_mockups/00-app/index.html]
---

> **一分钟读懂**
> **① 入口** —— `pages[0]` 是闪屏 `main/index`：企业微信内 `redirectTo` 分包里的 Tab 壳，普通微信 `redirectTo` 应用商城；共享工具页都由业务页 `navigateTo` 打开，初值与结果走 eventChannel。
> **② 主屏** —— 壳 = 当前 Tab 组件（各自绘顶栏）+ 自定义底栏；管理员五项，其他职位四项（无「互联」）。
> **③ 关键状态** —— 闪屏、底栏未出现的首帧、请求错误弹窗 / toast、登录失败卡在「加载中」、版本切换「切换中...」。
> **④ 与原版的差别** —— 图里画的都是当前界面；启动即登录、底栏一次出全、失败可重试、死链与白屏修复等重构调整见第八节。
> **⑤ 现状** —— 高保真原型，照源码还原当前界面，示意数据，不是运行截图。原型文件：`docs/design/_mockups/00-app/index.html`。结构见 [应用壳架构](app-architecture.md)。

## 一 · 入口与位置

**打开小程序先到闪屏，再跳 Tab 壳；工具页没有菜单入口，只被业务页打开。**

{cols: 30% 34% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 企业微信工作台 / 聊天里打开小程序 | 闪屏 `main/index` → `redirectTo` Tab 壳 `pages/page-tabBar/index`，默认首页 Tab | 企业微信内 |
| 普通微信打开 | 闪屏 → `redirectTo` 应用商城 `market-list`（客户 Tab 文档） | 非企业微信（A1） |
| 外部带参打开 `?key=manager` 等 | Tab 壳并定位到该 Tab | `key` 在当前底栏里；不在则 `current=-1`，底栏无选中项 |
| 管理 Tab ›「版本切换」 | `reLaunch` Tab 壳（不带 key，回到首页 Tab） | 白名单企业 + 管理员 |
| 门店号欢迎语、日历动作、铺位编辑 | 添加附件 | — |
| 商品购买支付完成 | 成功页 `?type=pay` | — |
| 团队 / 商业体 / 计划等「创建…」；门店 / 商品「模板管理」 | 模板选择 `template-list` / 模板管理 `template-manage-list` | — |
| 上下游、团队、门店等配置菜单 | 二级菜单 `secondMenu` | 菜单项带 `children` |
| 铺位列表「发送」/ 铺位编辑「海报」 | 批量下载桌台码 / 选择海报模版 | A17 待定 |

## 二 · 主屏

### 启动

**闪屏是 `pages[0]`；进 Tab 壳后底栏要等职位接口返回才渲染。**

![fig:ui-app-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **闪屏** | 白底默认导航「飞冰互联」，页面中央一张品牌图（宽 50%） | `isQy()` 判断后立即 `redirectTo` |
| **Tab 壳首帧** | 首页 Tab 已挂载（顶栏兜底「飞冰互联」、企业卡「未知企业」）+ `showLoading('加载中')`；底栏为空 | — |
| **底栏** | 职位返回后按职位渲染 | `getStaffPosition()`；`appletCustom` |
| **新版本** | 无界面：`onUpdateReady` 直接 `applyUpdate()` 重启 | `wx.getUpdateManager` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 打开小程序 | `onLaunch` 清 token、`appletCustom` 等缓存键，`checkUpdate()`；不主动登录，首个请求 401 时才登录 |
| 职位返回 | 过滤底栏 → 有 `key` 时定位到该 Tab，否则首页 |

### Tab 壳 · 按职位的自定义底栏

**底栏不是微信原生 tabBar，而是壳页面（`navigationStyle: custom`）里的固定定位组件；切 Tab 只换渲染的组件，不产生页面栈。**

![fig:ui-app-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **顶栏** | 各 Tab 组件自绘，高 10vh、标题 14px 居中贴底：首页青底白字、管理白底黑字；右侧是微信胶囊 | — |
| **内容区** | 只渲染当前 Tab 一个组件 | — |
| **底栏** | 白底、上阴影；每项上下内边距 8px，图标图片高 25px，文字 12px `#999`，选中 `#13c2c2`（图标换选中图）；不留底部安全区 | 见下表 |

{cols: 14% 12% 26% auto}

| key | 文字 | 可见 | 组件 |
|---|---|---|---|
| `index` | 首页 | 企业微信内全员 | `pages/index` |
| `space` | 互联 | 仅 `ADMIN` | `pages/space` |
| `customer` | 客户 | 企业微信内全员 | `pages/customer/customer-list` |
| `data` | 数据 | 企业微信内全员 | `pages/data` |
| `manager` | 管理 | 企业微信内全员 | `pages/tool` |
| `market` / `me` | 商城 / 我的 | 仅非企业微信（实际被闪屏直接导去商城，进不到壳） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点底栏项 | 换成该 Tab 组件；原组件卸载，切回重新挂载并重新请求 |
| 下拉 / 触底 | 由各 Tab 组件内的 `usePullDownRefresh` / `useReachBottom` 响应（壳页面开了下拉刷新） |
| 右上角分享 | `{title: '自定义标题', path: '/pages/index/index?id=123', imageUrl: '分享图片链接'}`（占位值） |

## 三 · 关键状态

### 请求失败

![fig:ui-app-02]

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 接口返回业务错误且有 message | `showModal` 标题「提示」、正文 message、单按钮「知道了」 |
| 调用方传 `hideModal` 或无 message | `toast(JSON.stringify(message))`，文字带英文引号 |
| token 过期（HTTP 401） | 清 token → 重新登录 → 原请求重放，用户无感 |
| 登录或取职位失败 | 没有错误界面：底栏不出现，首页一直「加载中」 |
| 企业未安装 / 未授权（1023） | `redirectTo('/pages/install/index')`，该页未注册，跳转失败，界面不变 |
| `message == "timeout"` | 原请求自动重发 |

### 版本切换

**白名单企业的管理员在管理 Tab 切换新版 / 旧版；壳只负责被 `reLaunch`。**

![fig:ui-app-04]

{cols: 30% auto}

| 步骤 | 结果 |
|---|---|
| 点「版本切换 › 体验新版 / 回到旧版」 | `showModal`「确定要进行版本切换吗?」（取消 / 确定） |
| 确定 | `showLoading('切换中...')`，2 秒后 `reLaunch('/pages/page-tabBar/index')`，随后才写 `manager-version` |
| 重新进入 | 回到首页 Tab；再点「管理」才看到切换后的菜单 |
| 非白名单 / 非管理员 | 不显示条目；版本标记缺省 `oldVersion`（旧版列表菜单） |

## 四 · 添加附件 · `pages/subpackage/attachment/attachment-edit/index`

**一页三种附件：图片、链接、小程序；欢迎语、日历动作、铺位编辑等页面打开它。**

![fig:ui-app-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 字段 |
|---|---|---|
| **附件类型** | 一行「附件类型」+ 图片 / 链接 / 小程序三个小按钮（选中为主色实心） | `type`: `image` / `link` / `miniprogram` |
| **封面** | 列表行标题「封面」，下方单张上传位（选填与否随类型） | `imageUrl` |
| **链接** | 链接、链接标题、链接摘要、有效期(分)（默认 15），均带红色 `*` | `link` `urlTitle` `urlDesc` `linkExpire` |
| **小程序** | 标题（≤64）、appId、路径（必填），原始ID（选填） | `title` `appId` `page` `originalId` |
| **发送欢迎语** | 开关，默认开 | `noticeType` 0 发送 / 1 不发送 |
| **确认** | 底部主色整宽按钮 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 打开（编辑） | 收 eventChannel `updata` 回填；`imageUrl = urlPic ‖ picUrl ‖ imageUrl` |
| 切类型 | 换字段组，已填字段保留 |
| 上传 | 上传位选图上传，无上传中提示 |
| 确认 | 按类型顺序校验，缺项 toast（图片「封面不能为空」；链接「链接不能为空」等；小程序「小程序标题不能为空」「appId不能为空」「路径不能为空」「封面不能为空」）→ emit `addItem` → `navigateBack` |

## 五 · 模板 · `template-list` 与 `template-manage-list`

**两页分开：选择页给平台模板宫格，管理页列企业已有模板。**

![fig:ui-app-06]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **选择页顶栏** | 自绘青底，返回箭头 + 粗体白字标题（`title` 参数，缺省「添加模板」） | 路由参数 |
| **平台模板** | 按分组白块：灰字组名 + 三列宫格（图标 + 名称，格线分隔） | 页内常量 `platformTemplateMap[type].templateList` |
| **管理页** | 原生青底白字导航「模板管理」；「⊕ 添加模板」卡；按分类分组的模板行（小图标 + 标题 + 箭头） | `GET contents?type=`，每页 10 |
| **空状态** | Empty 插图 +「暂无数据」 | 平台模板为空 / 无企业模板 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 点平台模板 | `navigateTo` 编辑页（`url` 中 preview 换 edit）并带 `templateId`、`type` |
| 添加模板（管理页） | `TASK_TEMPLATE` 跳任务编辑；其余 `navigateTo` 选择页 |
| 点已有模板 | `navigateTo(url + ?id=&type=)` |
| 每次显示 | `onShow` 重拉第一页（`showLoading('加载中')`）；没有触底加载 |
| 常量表里没有的 `type`（如 `SHOP_TEMPLATE`） | `undefined.map` 报错，选择页白屏 |

## 六 · 成功页与二级菜单

![fig:ui-app-07]

### 成功页 · `pages/subpackage/success/index?type=pay`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 界面 | 导航标题为空；主色对勾图标（64）、「支付完成」、「您可能需要以下操作」、两个主色按钮「返回商城 / 查看订单」 |
| 返回商城 | `switchTab` 到非 Tab 页，点了无反应 |
| 查看订单 | `redirectTo` 订单列表 |
| 其它 type | `connect` / `peoplePackage` / `product` 同版式，文案「操作成功 / 发布完成」，无调用方 |

### 二级菜单 · `pages/subpackage/secondMenu/index`

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 入参 | 打开方 emit `acceptDataFromFirstMenu{title, secondMenu}`；标题 `setNavigationBarTitle` |
| 行 | 白色圆角卡：标题（16px 粗）+ 可选「描述：…」「适用范围：…」+ 右箭头 |
| 点有子项的行 | 再开一层本页并下发子菜单，层数不限 |
| 点叶子 | `navigateTo(item.url ‖ '')`；团队页下发的叶子都没有 url，点击无反应 |

## 七 · 批量下载桌台码与选择海报模版（A17 待定）

**两页唯一入口在铺位列表 / 铺位编辑，已判为新版不可达；默认不做。**

![fig:ui-app-08]

{cols: 30% auto}

| 页面 | 要点 |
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
| 闪屏页 `main/index` → `redirectTo` 分包里的壳，两次跳转才见首页 | 壳进主包作 `pages[0]`，闪屏页与 `main/two` 占位页取消；登录与职位就绪前壳内显示品牌启动态（Logo +「正在进入企业工作台」） |
| 不主动登录，靠首个请求 401 触发；`isLogin` + 200ms 轮询防并发 | `onLaunch` 主动登录，`loginPromise` 单例；所有请求先等它 |
| 底栏先空后出现；无安全区 | 职位返回后一次渲染；补 `safe-area-inset-bottom` |
| 切 Tab 即卸载，切回重新请求 | 首次创建后 `hidden` 保留，切回 `onTabShow()` 静默刷新 |
| 登录 / 职位取不到：底栏不出现，首页一直「加载中」 | 整页「登录失败 · 重新登录」或「未获取到员工身份 · 重新获取」可重试状态 |
| 1023 跳未注册的 `/pages/install/index` | 弹窗提示企业未安装 / 未授权 |
| 新版本静默重启 | 弹窗「新版本已准备好，立即重启」后由用户重启 |
| 分享占位标题「自定义标题」与未注册路径 | 「飞冰互联」+ 壳路径 |
| 外部 `key` 不在底栏时 `current=-1`，无选中项 | 无权限的 key 回落首页 |
| 请求错误默认弹「提示 / 知道了」；`hideModal` 时 toast 带英文引号 | 默认 toast 原文，需确认的码才用弹窗 |
| 版本切换：确认后 `showLoading` 2 秒再 `reLaunch`（回首页 Tab），之后才写标记；确认文案「确定要进行版本切换吗?」 | 先写标记再 `reLaunch ?key=manager`，无等待；确认文案「切换到旧版？切换后小程序会重新进入」 |
| 附件页事件名 `updata`；上传无提示；校验缺项只 toast | `init` / `addItem`；上传中有加载态；缺项就地提示；类型改为分段按钮 |
| 模板两页分开；未知 type `undefined.map` 白屏；管理页只加载第一页且每次 onShow 重拉；无分类的模板报错；TEAM_TEMPLATE「管理团队」组重复 | 合一页 `mode=pick｜manage`；空状态「暂无可用模板」；触底分页、从编辑页返回收 `saved` 再刷新；归「未分类」；常量去重 |
| 成功页 `switchTab` 非 Tab 页无反应；四个 type 只有 pay 有入口 | `redirectTo`；只做 pay |
| 二级菜单无限递归开页；叶子无 url 时点击无反应；事件名 `acceptDataFromFirstMenu` | 超过 8 层 `redirectTo`；无 url 的叶子不显示箭头；事件名 `init` |
| 桌台码不等接口就提示已发送；海报回传 `checkedPoster` | 等结果再提示；统一 `picked`（若 A17 保留） |

## 九 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；各屏按源码（`main/index`、`page-tabBar`、`taro-base/services/request.ts`、各工具页 `index.tsx` / `*.module.scss`）还原，品牌图与图标为示意。

## 十 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| A1 | [[待确认: 普通微信打开做到哪一步。建议默认：只做「直接进应用商城」，不做壳内商城 / 我的 Tab]] |
| A17 | [[待确认: 批量下载桌台码、选择海报模版两页是否保留。建议默认：不做，由门店号列表承接]] |
| A19 | [[待确认: 版本切换保留后，「旧版」在新工程里指什么界面。建议默认：只保留管理 Tab 列表式菜单与互联 Tab 旧版列表两处差异，其余页面新旧共用；需补入待确认汇总]] |
| — | [[规划: 联调就绪后取企业微信真机截图，核对启动、底栏安全区与四个工具页]] |
