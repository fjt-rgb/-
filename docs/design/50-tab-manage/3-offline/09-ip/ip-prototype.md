---
title: 门店号 原型
subtitle: 门店号首页三 Tab · 列表 · 详情 · 创建表单 · 分组与选择页 · 模板列表 · 模板预览与编辑 · 热区设计器 · 桌贴模板 · 13 组 44 屏高保真原型（照新版原生源码还原）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/ip/index.js, miniprogram/subpages/ip/index.wxml, miniprogram/subpages/ip/ip-all-list/index.js, miniprogram/subpages/ip/ip-detail/index.js, miniprogram/subpages/ip/ip-edit/index.js, miniprogram/subpages/ip/catalog-list/index.js, miniprogram/subpages/ip/member-picker/index.js, miniprogram/subpages/ip/pick-list/index.js, miniprogram/subpages/ip/template-list/index.js, miniprogram/subpages/ip/ip-template-preview/index.js, miniprogram/subpages/ip/ip-template-edit/index.js, miniprogram/subpages/ip/ip-template-design/index.js, miniprogram/subpages/ip/table-sticker-preview/index.js, miniprogram/subpages/ip/table-sticker-edit/index.js, miniprogram/subpages/ip/components/**, miniprogram/subpages/ip/utils.js, miniprogram/subpages/ip/store.js, miniprogram/components/info-shell/index.js, miniprogram/components/offline-group/**, miniprogram/components/offline-member-picker/index.js, miniprogram/components/offline-pick-list/index.js, miniprogram/services/ip.js, docs/design/_mockups/09-ip/index.html, src/subpages/ip/**, src/store/Ip/**, src/store/IpDesign/**, docs/design/_legacy/70-ip-equipment/ipe-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab › 线下零售网络 › 门店号（仅管理员，非管理员显示无权限）；门店列表卡片「门店号」直达本门店的门店号列表。
> **② 主屏** —— `info-shell`：橙色自定义头「门店号」+ 头卡 + 卡片，底部门店号 / 渠道码 / 管理三个图片 Tab。详情页是青色 `nav-header`「门店号详情」，底部门店号 / 管理两个 Tab。
> **③ 关键页** —— 列表（分组格子、批量、桌台码 / 桌贴码）、详情（即改即存、门店码浮层）、创建表单（`welcome-form` 欢迎语 + 附件）、分组（`offline-group`）、合并后的模板列表 `template-list`、模板预览与编辑、热区设计器、桌贴编辑。
> **④ 与重构的关系** —— 界面图照新版原生实现（`miniprogram/subpages/ip`）还原；与旧 Taro 版的差别统一写在第十二节「重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，二维码为示意点阵不可扫，不是运行截图。原型文件：`docs/design/_mockups/09-ip/index.html`。结构见 [门店号架构](ip-architecture.md)。

## 一 · 入口与位置

{cols: 34% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 门店号 | `subpages/ip/index` | 职位非 `ADMIN` 时页内显示「无权限访问，请联系管理员」 |
| 门店列表卡片「门店号」 | `ip-all-list?shopId=`（默认门店号） | 隐藏「不限门店」筛选 |
| 首页「创建一个门店号」/ 列表「新增门店号」 | `ip-edit?from=index` / `ip-edit?from=list` | — |
| 首页「企业全部门店号 / 渠道码」 | `ip-all-list?code=preQrCode` / `code=qrCode` | 同一页面 |
| 首页管理 Tab 菜单 | 分组 `catalog-list?kind=place`、标签 `tag-list?type=IP_TAG`、`template-list?type=SHOP_PAGE&mode=manage`、`template-list?type=TABLE_STICKERS&mode=manage` | 另三项标「开发中」 |

## 二 · 主屏 · 门店号首页 `subpages/ip/index`

![fig:ui-ip-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 默认橙色头，标题「门店号」+ 返回 | — |
| **头卡** | 门店号 / 渠道码图标 + 标题 + 说明；管理 Tab 不显示 | 常量 |
| **创建一个门店号** | 仅门店号 Tab，进 `ip-edit?from=index` | 渠道码 Tab 无此按钮 |
| **企业全部门店号 ›** | 「86 个」+「累计引流客户 12,408」；取不到显示「—」 | `places.count(DESK,SINGLE)`；`corpStatisticsVo.customerCount` |
| **门店号数据** | 门店号总数 · 添加人数 · 扫码次数「—」；`chart-options` 日期范围（近7天 / 近30天 / 自定义）与选择指标（新增门店 / 门店总数）；`line-chart` 折线，加载中 / 失败可点重试 | `POST /sellers/{id}/vinci_seller_shop_count_stat/statistics`（`dateType=7`） |
| **最新动态** | `trends-feed`；点条目进该门店号详情；查看全部 › → `compon/trends-list?targetType=VINCI_SC_PLACE` | `footprints(VINCI_SC_PLACE)` |
| **渠道码 Tab** | 企业全部渠道码 ›（数量 + 累计引流客户）；常用工具只有「渠道码检查」；最新动态（查看全部 → `targetType=sellerMember`） | `places.count(CHANNEL)`；动态 `footprints(rpt_shop_contact_data_stat)`，与门店号 Tab 分开存 |
| **管理 Tab** | 门店号总开关（说明「关闭本企业所有门店号加好友开关」）+ 门店号分组管理 · 门店号标签管理 · 门店号模板管理 · 桌贴模板管理 · 门店号异常扫描 · 门店号扫码查询 · 门店号管理日志（后三项标「开发中」） | 总开关读写 `getStoreNumberStatusUrl` / `setStoreNumberStatusUrl` |
| **底部 Tab** | 门店号 / 渠道码 / 管理，图片图标 | `info-shell` |

![fig:ui-ip-02]

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 日期选「自定义」 | 底部 `popup`「自定义时间」：开始 / 结束日期选择器 + 确定；未选 toast「请选择时间范围」，结束早于开始 toast「请至少选择1天」；确定后第三项显示「MM.DD-MM.DD」 |
| 切日期 / 指标 | 日期重新请求；指标只切系列不重拉 |
| 关闭总开关 | 先确认「关闭后本企业所有门店号的加好友功能都将关闭，确定关闭吗？」；成功 toast「已开启 / 已关闭」，失败回弹并 toast「操作失败，请重试」 |
| 异常扫描 / 扫码查询 / 管理日志 | toast「功能开发中」 |
| 渠道码检查 | 公共二级菜单页 `secondMenu`，标题「渠道码检查」：检查员工接口付费（无跳转，A38）· 检查员工好友扩容 → `customer-limit` |
| 分组 / 标签 / 模板 / 桌贴模板管理 | `catalog-list?kind=place` / `tag-list?type=IP_TAG` / `template-list?type=SHOP_PAGE&mode=manage` / `template-list?type=TABLE_STICKERS&mode=manage` |
| 下拉刷新 / 返回本页 | 下拉重拉全部与总开关；从别页返回时重拉数量与动态 |

## 三 · 门店号列表 · `ip-all-list`

**原生导航「门店号列表」/「渠道码列表」；`code=preQrCode` 时有分组格子、编辑按钮与底栏。**

![fig:ui-ip-03]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **分组格子** | `filter-grid`：筛选类型「分组」，3 列，超 2 行折叠；点中高亮，再点取消 | `catalogs(type=TABLE)` |
| **搜索卡** | `search-bar variant=filter`（灰底条 + 白色输入框，同旧版 Filter）「请输入名称」+ 排序图标（动作单「按添加时间排序（降序 ↓ / 升序 ↑）」）；筛选行左「现有门店号 N个」，右「不限门店」/ 所选门店名（`shopId` 进入时隐藏） | `keyword`、`sort=createdTime,desc｜asc` |
| **卡片** | 圆形码图；「名称（contact_id）」+「正常 / 关闭」；门店：（无则「未绑定门店」）；客服：（无则「-」）；标签；「code：… 复制」+ 日期 `YYYY/MM/DD`；「...」·「开启 / 关闭加好友」·「编辑」（仅门店号） | `places`，码图取 `preQrCode` |
| **底栏** | `bottom-bar variant=tool`：⊕ 新增门店号 · 批量操作（仅门店号） | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 码图 | 预览大图 |
| 卡片文字区 | `ip-detail?id=&code=`；返回后刷新 |
| 复制 | toast「复制成功」 |
| 开启 / 关闭加好友 | 「操作提示 / 确定关闭（开启）这个门店号的加好友功能？」→「修改中」→ `PUT` → toast「修改成功」并刷新 |
| 门店筛选 | 未选时进 `subpages/shop/picker?kind=shop&mode=single`；已选时动作单「重新选择门店 / 不限门店」 |
| ...（动作单） | 下载桌台码（预览码图）；下载桌贴码（未设桌贴 toast「未设置桌贴」，否则「生成中」→ `tools/picture` 合成后预览，失败 toast「生成预览失败」）；删除（「删除提示 / 确定要删除这条门店号吗?」→ toast「删除成功」） |
| 批量操作 | 卡片前出圆形勾选；底栏换成编辑标签 / 批量模板 / 回收（红）/ 取消编辑；有勾选时上方「全选 已选择 N 条数据 取消选择」 |
| 批量 › 编辑标签 | 「编辑标签提示 / 确定要编辑N条门店号标签吗?」→ `tag-picker`（`IP_TAG`）→ 追加到原标签 |
| 批量 › 批量模板 | 「编辑模板提示 / 确定要编辑N条门店号模板吗?」→ `template-list?type=SHOP_PAGE&mode=select` → 逐条写模板 id 与 `parseWelcome()` 后的欢迎语 |
| 批量 › 回收 | 「回收提示 / 确定要回收N条门店号吗?」→ 逐条删除 |
| 批量结果 | 弹窗「X结果 / 成功 N 条，失败 M 条」，刷新后失败项保持勾选 |
| 未勾选就点批量动作 | toast「请勾选要批量操作的数据」 |

![fig:ui-ip-04]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 首屏 3 张骨架卡；失败 Empty「加载失败」+「重新加载」；触底续拉，末尾「没有更多了」 |
| 渠道码列表（`code=qrCode`） | 标题「渠道码列表」；无分组格子、卡片无「编辑」、无底栏，其余同门店号 |
| 空 | 有筛选时 Empty「没有符合条件的门店号」+「清除筛选」；无筛选时「还没有门店号」+「创建门店号」（渠道码列表为「还没有渠道码」；批量态不带按钮） |

## 四 · 门店号详情 · `ip-detail?id=&code=`

**青色 `nav-header`「门店号详情」/「渠道码详情」；底部门店号（渠道码）/ 管理两个 Tab。**

![fig:ui-ip-05]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头部** | 圆形码图（门店号 `preQrCode`，渠道码 `qrCode`，点击预览）、名称、所属门店：、创建时间：、右侧白色二维码图标 | `GET /places/{id}` |
| **所属客服** | 「所属客服：张伟」（无则「未设置」）+ 青色「切换客服」 | `metadata.staffWxUserid` |
| **门店号数据** | 扫码人数 · 加好友人数 · 进群人数，接口确定前显示「—」 | B1 |
| **备用员工** | 开启备用员工时显示头像列表，空时「未关联」 | `contact.preFilter` |
| **门店号内容** | 分段 扫码演示 / 欢迎语演示；扫码演示右上「预览」角标、标题条「门店号模板」，非好友 / 好友两张展示页并排（未配置用默认图），非好友页按模板二维码热区叠示例码，取不到不画 | 模板 `YipDesignConfig` |
| **门店号标签 ›** | 只列 `IP_TAG` 标签；没有时「暂无标签」 | `tags` |
| **最新动态** | `trends-feed`；查看全部 › → `trends-list?targetType=VINCI_SC_PLACE&id=` | `footprints(VINCI_SC_PLACE, targetId)` |
| **管理 Tab** | 微信门店号开关 · 必须加好友 · 是否展示跳过（说明「门店号非好友页默认加上"直接点单"链接」）· 备用员工（开关；开启后头像 + ⊕ ⊖）· 门店号标签（顿号连接）· 小程序卡片推送 · 所属分组 · 门店号模板 · 门店号海报模板 · 门店号桌贴模板；值缺省「未设置」 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 切换客服 | 进 `pages/subpackage/employee/employee-list?type=radio&searchValue=<当前客服>`，回传后写 `owners`、`customerService`、`staffWxUserid` |
| 四个开关 / 备用员工 ⊕ | 请求串行：「修改中」遮罩 → 整对象 `PUT` → toast「修改成功」→ 重拉详情（失败也重拉即回弹）；⊕ 调企业微信通讯录多选 |
| 备用员工 ⊖ | 进入删除态，头像右上出「−」，点头像确认「确定移除该备用员工吗？」后保存；再点 ⊖ 退出 |
| 门店号标签（卡片或管理项） | `compon/tag-picker?mode=flat&categoryCode=IP_TAG` → 写回，保留非 `IP_TAG` 标签 |
| 小程序卡片推送 / 所属分组 | `pick-list?kind=pushApp` / `pick-list?kind=placeGroup`；分组选「不选择」回到默认分组 |
| 门店号模板 | `template-list?type=SHOP_PAGE&mode=select` → 写模板 id，欢迎语经 `parseWelcome()` |
| 海报模板 / 桌贴模板 | `template-list?type=POSTER｜TABLE_STICKERS&mode=select` → 按所选模板生成 `posterVo`（海报另调 `tools/picture` 合成） |
| 头部二维码 | 打开门店码浮层 |
| 状态 | 加载骨架；不存在「门店号不存在或已被删除」；失败「重新加载」；支持下拉刷新与转发 |

![fig:ui-ip-06]

{cols: 26% auto}

| 状态 / 浮层 | 表现 |
|---|---|
| 欢迎语演示 | `welcome-preview` 聊天气泡：文字（`#用户昵称#` 换成示例昵称、`#桌台#` 换成门店号名称）、图片、链接卡片（标题 + 摘要 + 封面）、小程序卡片 |
| 门店码浮层 | 全屏：左上 ✕、标题「门店号」；卡片名称 + 海报码 `posterQrCode`（长按识别）+「扫门店码·分享门店」；转发到聊天（`open-type=share`）· 保存到相册（下载后保存，拒绝授权引导去设置） |
| 备用员工删除态 | 见上表 |

## 五 · 创建 / 编辑门店号 · `ip-edit`

![fig:ui-ip-07]

{cols: 20% 46% auto}

| 分区 | 字段 | 说明 |
|---|---|---|
| 头部 | 青色 `nav-header`「创建门店号 / 编辑门店号」；吸顶 门店号 / 设置 | 返回时有改动先确认「修改尚未保存，确定离开吗？」 |
| 基本信息 | 门店号名称*、门店号模板（选后回填欢迎语）、关联门店*（`shop/picker`）、员工*（企业微信选人）、红字「门店客服注意实名、互通账号激活及有效期内，否则会不推送欢迎语」、备选员工（开关；开启后头像 + ⊕ ⊖） | 非企业微信环境选员工 toast「请在企业微信中选择」 |
| 设置欢迎语 | `welcome-form`：欢迎语内容（默认「#用户昵称#，🔥欢迎光临本店🔥」）+「[插入用户昵称]」；标题*；摘要（默认「当前桌台：#桌台#」）；有效期（默认 15）；封面（未上传用默认封面）；消息提醒；链接类型（链接 / 平台小程序）；链接* 或 小程序ID* / 原始ID* / 路径*；支付宝链接 | — |
| 附件 | 每项缩略图 + 类型（图片 / 链接 / 小程序）+ 标题，编辑 · 上移 · 下移 · 删除；「+ 新增欢迎语附件」 | 增改走 `attachment/attachment-edit` |
| 设置 Tab | 微信门店号开关、必须加好友、是否展示跳过、小程序卡片推送、所属分组、门店号海报模板、门店号桌贴模板（缺省「默认样式」）、门店号标签 | 叫法与详情一致 |
| 底栏 | `bottom-bar`：取消 · 保存 | — |

校验依次 toast：请输入门店号名称 → 请选择关联门店 → 请选择员工客服 → 请输入欢迎语标题 → 请输入链接地址（平台小程序为小程序ID / 原始ID / 路径）；出错行标红、切回门店号 Tab 并滚动到位。所选海报 / 桌贴模板已删除时 toast「海报已被删除，请重新选择」/「桌贴已被删除，请重新选择」并切到设置 Tab。提交「创建中... / 修改中...」，成功 toast「创建成功 / 修改成功」（从首页来的跳到门店号列表，否则返回），失败 toast「创建失败 / 修改失败，请稍后重试」。

## 六 · 门店号分组 · `catalog-list?kind=place`

![fig:ui-ip-08]

{cols: 26% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 第 1 级 | 壳页 + `offline-group`；标题「门店号分组」；分组行（图标 + 名称 + ›）；无分组 Empty「暂无分组」；底部「添加分组」 |
| 分组内（`&pid=&name=`） | 标题为分组名；「关联内容」+ 卡片：码图、名称（code）、正常 / 关闭、门店：、code：、客服：、日期；点卡进详情；无门店号「暂无门店号」；底部 更多管理 · 添加门店号 |
| 添加 / 编辑分组 | 组件内自绘弹窗「添加分组 / 编辑分组」，输入框「请输入分组名称」（20 字）；空名 toast「请输入分组名称」；成功「创建成功 / 编辑成功」 |
| 添加门店号 | `member-picker?kind=place&pid=&name=`，选择页逐条写入，返回后组内刷新 |
| 更多管理 | 动作单：编辑当前分组 · 移除门店号（组内有门店号才出现）· 删除该分组（「请确认是否要删除该分组」→ toast「操作成功」并返回） |
| 移除态 | 卡片前出勾选；底部「取消」「移除（N）」；未选 toast「请选择需要移除的内容」；移回默认分组，toast「移除成功」或「移除成功 N 条，失败 M 条」 |

## 七 · 选择页

![fig:ui-ip-09]

{cols: 30% auto}

| 页面 | 表现 |
|---|---|
| 选择门店号 `member-picker` | 原生导航「选择门店号」；`offline-member-picker`：`search-bar`「搜索」；只列门店号（`DESK,SINGLE`）；卡片同分组内；右侧「加门店号」/ 灰字「已添加」，点了即写入当前分组，toast「添加成功」 |
| 点「已添加」 | 动作单提示「移除后，该门店号将不会展示」+ 红字「移除门店号」→ 移回默认分组，toast「移除成功」 |
| 行选择 `pick-list` | `offline-pick-list`；`kind=pushApp` 标题「小程序卡片推送」：推送链接 / 推送小程序 / 不推送；`kind=placeGroup` 标题「选择分组」：门店号分组（带图标）+ 末行「不选择」；当前项打勾，点行即回传；无数据 Empty「暂无数据」 |

## 八 · 模板列表 · `template-list?type=&mode=`

**门店号 / 海报 / 桌贴三类模板共用一个页面：原生标题「X模板列表」+ `search-bar`「请输入名称」与排序（动作单「创建时间 ↓ / ↑」）+ 按模板第一个分组分卡（无分组归「未分类」）+ 底部 `bottom-bar`；50 条一页触底续拉。**

![fig:ui-ip-10]

{cols: 22% 26% 26% auto}

| 项 | 门店号模板 `SHOP_PAGE` | 海报模板 `POSTER` | 桌贴模板 `TABLE_STICKERS` |
|---|---|---|---|
| 行 | 图标 + 名称 + 非发布态「已停用」 | 同左 | 同左 |
| 管理模式点行 | `ip-template-preview?id=` | 只读，无箭头无动作 | `table-sticker-preview?id=` |
| 管理模式底栏 | 取消 · 新增模板 → `ip-template-edit` | 无底栏 | 取消 · 新增模板 → `table-sticker-edit` |
| 选择模式 `mode=select` | 只列 `PUBLISHED`；点行打勾；底部 取消 · 选择，未选 toast「请选择模板」 | 同左，顶部多一张「默认」卡「默认样式」 | 同海报 |

空态：有关键词「没有匹配的模板」，否则「暂无模板」；失败「重新加载」。

## 九 · 门店号模板预览与编辑

![fig:ui-ip-11]

{cols: 26% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 预览 `ip-template-preview?id=` | 青色 `nav-header`（无标题）；图标 + 名称 +「已启用 / 已停用 ｜ 创建人：」+「···」；页签 模板 / 规则；模板页为预览卡（右上「预览」角标、标题条为模板名、两张展示页并排，非好友页按二维码热区叠示例码）；底部 取消 · 编辑 |
| 规则 Tab | 只读：模板图标（图）、模板分组（无则「未分组」） |
| 「···」 | 动作单一项「停用 / 启用」；确认「停用后，将隐藏模板申请入口，但会保留历史记录，请确认是否停用？」（启用为「启用后，将显示模板申请入口，请确认是否启用？」），确认色 `#ff7875`；成功 toast「操作成功」并留在本页刷新 |
| 编辑 `ip-template-edit?id=` | `nav-header`「新建模板 / 编辑模板」；页签 门店号模板 / 欢迎语，编辑时页签行右侧「···」删除（「请确认是否删除」/「确认删除」）；名称大输入框「填写模板名称」、模板图标（底部 `popup`「选择模板图标」宫格）、模板分组（`pick-list?kind=templateGroup`，「不选择分组」落到默认分组「其他」）；非好友 / 好友展示页并排：① 上传背景图（有图可预览、× 删除）② 设置参数「前往设置」（两张背景未齐时置灰） |
| 前往设置 | 缺背景 toast「请先上传好友背景图 / 请先上传非好友背景图」，否则进设计器 |
| 欢迎语 Tab | 同创建门店号的 `welcome-form` |
| 发布 | 校验 toast：请先上传好友背景图 → 请先上传非好友背景图 → 请填写模板名称 → 请填写欢迎语模版 → 请填写欢迎语标题 → 请填写链接地址（或小程序三项）；「发布中」→ toast「操作成功」并返回；返回时有改动先确认 |

## 十 · 热区设计器 · `ip-template-design`

![fig:ui-ip-12]

{cols: 18% 46% auto}

| 区域 | 放什么 | 说明 |
|---|---|---|
| **顶栏** | 自定义导航，黑底；左上 ×；右侧「当前展示页: 非好友 / 好友 ⇄」（让开胶囊） | × 写回设计数据并返回；点右侧切换展示页 |
| **画布** | 宽 = 屏宽 − 40，高 = 安全区高 + 状态栏 − 96；背景图按宽铺满、纵向居中，无背景「请先设置背景图」；二维码热区显示示例码，其他热区显示热区图片与「名称·跳转方式」 | 非好友页没有二维码热区时自动补一个 |
| **热区** | 未选：虚线框 + `#13c2c240`；选中：实线框 + `#ff700740` + 四角拖拽柄，左上红色 × 删除 | 触摸拖动 / 缩放，最小 30 |
| **底部工具** | 增加热区 · 设置背景图 · 设置二维码（图标 + 小字） | 已有二维码热区时选中它并 toast「已有二维码热区」 |
| **操作条** | ⌄（收起）· 设置 · 替换图片 · 微调 · 左右居中 · 上下居中 · 删除 | 选中热区后替换底部工具 |
| **热区设置** | `popup`「热区设置」：热区名称「填写热区名称」、跳转方式（不设置 / 加好友 / 快捷点餐 / 小程序 / 链接 / 欢迎语 / 微信小店）；小程序填原始Id、路径；链接填「请填写，包括http://等协议头」 | 确定时校验：每页一个二维码热区、小程序两项必填、链接须带协议头 |
| **微调** | `popup`「微调」：宽度 / 高度 / X轴 / Y轴 输入框（失焦生效）+ 滑杆 0–375 / 0–667 / 0–500 / 0–900；底部「完成」 | — |

## 十一 · 桌贴模板预览与编辑

![fig:ui-ip-13]

{cols: 26% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 预览 `table-sticker-preview?id=` | 青色 `nav-header`「<模板名>模板」；图标 + 名称 +「创建人：」+「···」；页签 模板 / 规则；`sticker-canvas` 背景图按宽铺满，按比例叠示例二维码与「桌台码」（居中定位时水平居中）；图说「桌贴模板展示」；规则 Tab 只读图标与分组；底部 取消 · 编辑 |
| 删除 | 「···」→ 删除 →「提示 / 请确认是否删除」（「确认删除」，`#ff7875`）→ toast「操作成功」并返回 |
| 编辑 `table-sticker-edit?id=` | 原生标题「新建模板 / 编辑模板」；模板名称*「填写模板名称」、模板图标（`popup` 宫格）；「桌贴展示页」① 背景图（画布实时叠二维码与「桌台码」，右上 × 删除）② 设置二维码：宽度/高度、左边距、上边距 ③ 设置桌台号：字体大小、上边距、左边距（居中定位时隐藏）、定位方式（居中定位 / 绝对定位）、字体颜色（黑色 / 红色 / 白色）；每项「名称（数值）*」+ 滑杆，上限取原图宽高 |
| 新建未传背景 | ① 为「+ 上传背景图」；②③ 整组置灰禁用；定位方式默认绝对定位；上传后二维码默认 150×150 |
| 发布 | toast「请输入模板名称」→「请上传背景图片」→「请输入<缺项>」；「发布中」→ toast「操作成功」并返回；返回时有改动先确认 |

## 十二 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页与列表橙色头、详情青色头 | 首页保留 `info-shell` 橙色头（同原版）；列表改原生导航；详情、表单、预览用品牌色 `nav-header` |
| 页内不判断职位 | 非管理员显示「无权限访问，请联系管理员」 |
| 「扫码次数」及详情扫码人数 / 加好友人数 / 进群人数写死 0 | 接口确定前显示「—」（B1） |
| 首页门店号与渠道码动态写同一个 `taskEvent`，后返回者覆盖 | 两个字段分别存、各自渲染，各自可重试 |
| 首页「选择指标」与门店首页「数据指标」叫法不一 | 新版仍为「选择指标」（同原版，尚未统一为「数据指标」） |
| 自定义日期为 `AtFloatLayout` 多选日历 | 底部 `popup`「自定义时间」+ 开始 / 结束两个日期选择器 |
| 总开关先派发、无确认、失败不回弹 | 关闭前确认，失败回弹 |
| 渠道码标签、更多工具无动作；三项未实现入口 toast「开发者」 | 无动作项隐藏；三项标「开发中」，点击 toast「功能开发中」（A15） |
| 渠道码检查走公共二级菜单，标题「门店号检查」；「检查员工接口付费」指向已注释的账号列表（死链） | 标题「渠道码检查」；该项保留不可点（A38） |
| 渠道码列表标题也是「门店号列表」 | 「渠道码列表」 |
| 列表卡片在请求时预渲染节点；首屏 `showLoading`；失败只 toast；空态不区分无数据与筛选无结果 | 直接渲染；骨架；失败重试；筛选无结果给「清除筛选」 |
| 列表 `Filter` + `Table` 底栏；门店筛选单独居中一行 | `search-bar` + 排序动作单；门店筛选与总数合并为一行；底栏 `bottom-bar variant=tool` |
| 加好友确认文案「好友功能么吗?」 | 「确定关闭（开启）这个门店号的加好友功能？」 |
| 批量编辑标签覆盖原标签 | 追加（与 C8 批量改标签口径一致） |
| 批量模板 / 回收结果只给一句 toast | 汇总「成功 N 条，失败 M 条」，失败项保持勾选 |
| 桌贴合成前把二维码与头像 URL 改成 http | 统一 https 原址（D7，需后端确认合成服务可拉 https） |
| 详情「保存到相册」保存的是页面路径字符串，必失败；浮层显示的却是海报码；「分享到微信」无动作 | 浮层与保存用同一张 `posterQrCode`：下载 → 保存；拒绝授权引导 `openSetting`；去掉无动作按钮 |
| 详情「切换客服」弹底部 `AtFloatLayout` 员工列表 | 进企业员工列表 `employee-list?type=radio`（预填当前客服搜索），回传后保存 |
| 详情每改一项就整对象 PUT，连点会互相覆盖 | 请求串行，进行中遮罩；失败重拉回弹 |
| 详情选门店号模板时直接读未解析的欢迎语字符串，欢迎语写空；批量模板却有解析 | 统一 `parseWelcome()`，单条与批量共用 |
| 详情标签卡标题「门店标签」 | 「门店号标签」 |
| 详情动态 `targetType=task_v2` | 改 `VINCI_SC_PLACE` + `targetId`（D19） |
| 扫码演示二维码叠层无位置尺寸；模板预览叠层读不存在的 `configList`，尺寸为 0 | 取模板二维码热区坐标；取不到不画 |
| 欢迎语演示 `#用户昵称#` 原样显示 | 用示例昵称替换，`#桌台#` 换成门店号名称 |
| 备用员工 ⊕ ⊖ 都调选人 | ⊖ 进入删除态，点头像确认后移除 |
| 创建时海报 / 桌贴 `posterVo` 恒取默认常量，只记模板 id 与标题 | 由所选模板生成，未选才用默认；与详情选海报同一取法 |
| 编辑页「门店号小程序卡片」与详情「小程序卡片推送」、「海报模板」与「门店号海报模板」叫法不一 | 统一叫法 |
| 欢迎语字段叫「欢迎语标题 / 欢迎语描述 / 欢迎语有效期 / 欢迎语图片 / 发送欢迎语 / 支付宝跳转」；附件为整宽缩略图 + 图标按钮 | `welcome-form` 统一为 标题 / 摘要 / 有效期 / 封面 / 消息提醒 / 支付宝链接；附件为行（缩略图 + 文字按钮） |
| 编辑页校验只靠 toast；失败 toast 后端 message | 出错项标红并滚动到位；返回时有改动确认；失败 toast「创建失败 / 修改失败，请稍后重试」 |
| 分组一级无分组时不显示空态；添加 / 编辑分组为 `AtModal` | 「暂无分组」；组件内自绘弹窗 |
| 分组「更多管理 › 移除门店号」有门店号时反而置灰 | 有门店号才出现此项 |
| 删除分组确认按钮红色「确认删除」 | 普通确认框「请确认是否要删除该分组」 |
| 选择门店号「加入」只 PUT 原对象不改分组；回传后统一 showLoading「请稍后」 | 逐条即时写入当前分组并 toast；经 eventChannel 通知组内刷新 |
| 选择门店号「移除门店号」有数据时灰字 | 红字 |
| 行选择页导航统一「选择列表」 | 按用途「小程序卡片推送」/「选择分组」/「模板分组」 |
| 海报列表「新增模板」误进桌贴编辑（存成桌贴）；管理模式点行无动作 | 隐藏新增，管理模式只读（A16） |
| 模板列表上方空白卡片；pageSize 999 一次拉完；选中对勾 `#4ed1d1` | 去掉空卡；50 条一页触底续拉；品牌色对勾 |
| 模板预览规则 Tab 两行「请选择」带 › 却无动作；停用后直接返回 | 只读显示图标与分组；留在本页刷新状态 |
| 模板编辑标题恒为「编辑模板」；「...」在头部右侧 | 新建为「新建模板」；「···」移到页签行（右上为胶囊） |
| 模板分组选择页 `ip-template-group-list`「分组列表」 | `pick-list?kind=templateGroup`「模板分组」 |
| 设计器 60vh 白色设置底板、`AtInput` 微调、8 个手柄 `MovableView` | `popup`「热区设置」/「微调」；四角柄触摸拖动缩放 |
| 桌贴预览标签「桌贴模版展示」 | 「桌贴模板展示」 |
| 新建桌贴数值为空显示「（）」 | 未传背景时 ②③ 置灰禁用 |
| 三个模板列表、两个行选择页、门店号 / 设备两套分组与「加入分组」页 | 合并为 `template-list`、`pick-list`、`catalog-list`、`member-picker`（逻辑在主包 `offline-*` 组件） |
| 页面回传混用 eventChannel、`setBackInfo/getBackInfo`、onShow 读全局 | 统一 eventChannel |
| redux 四个 slice 只服务门店号 | 分包内单例 `store.js`（state + subscribe） |
| 路由大小写混用（`ip-tableStickers-*`） | 统一小写 `table-sticker-*` |
| 标签管理入口 `tag-group-list?type=IP_TAG` | 并入标签中心 `tag-list?type=IP_TAG` |

## 十三 · 与实际运行的差距

界面图按新版源码还原，尚未与企业微信中实际运行逐屏核对（`_mockups/_real/` 暂无截图）。图片类图标（头卡、底部 Tab、管理菜单、模板图标）用示意图标代替远程 PNG；模板背景、桌贴背景为示意色块。

## 十四 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A15 | [[待确认: 异常扫描 / 扫码查询 / 管理日志三项是否保留。建议默认：保留入口标「开发中」，其余无动作项隐藏]] |
| A16 | [[待确认: 手机端能否新建海报模板。建议默认：只选不建，海报由 PC 端维护]] |
| A38 | [[待确认: 「检查员工接口付费」原指向的账号列表已是死链。建议默认：保留该项、不可点击，接口付费页确定后再接]] |
| B1 | [[待确认: 门店号扫码类统计接哪个接口。建议默认：接口确定前显示「—」]] |
| D7 | [[待确认: `tools/picture` 合成接口 item 字段含义（y 是否基线、居中时 x 是否忽略）与 https 图片支持。建议默认：封装在 `composePicture()` 一处，按现有参数调用]] |
| D19 | [[待确认: 详情动态 `footprints` 的 targetType 是否为 `VINCI_SC_PLACE`。建议默认：按 `VINCI_SC_PLACE` 查询]] |
| — | [[规划: 海报 / 桌贴如需离线出图，可改为前端 canvas 2d 合成；本期仍走服务端]] |
