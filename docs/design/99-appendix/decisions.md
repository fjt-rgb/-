---
title: 待确认汇总
subtitle: 各节点末节里只需业主拍板的产品口径 · 技术缺陷已按重构原则直接定案，不在此列 · 每条给出建议默认做法
audience: internal
state: 草案
updated: 2026-12-10
sources: [docs/design/00-app/*.md, docs/design/10-tab-home/*.md, docs/design/20-tab-connect/*.md, docs/design/30-tab-customer/*.md, docs/design/40-tab-data/*.md, docs/design/50-tab-manage/**/*.md, docs/design/60-common/*.md]
---

> **一分钟读懂**
> **① 这页答什么** —— 重构前需要业主定的产品口径，从页面树各节点原型末节「待确认与规划」汇总、去重；节点文档里用同一编号引用。
> **② 怎么用** —— 每条看"建议默认"，同意就打 ✅，不同意在"业主决定"栏写结论；拍板后回写到「节点」栏链接的文档。
> **③ 不在此列** —— 死链、字段写错、回传失效等技术缺陷：已在各节点写成"原行为 → 重构后行为"。
> **④ 分类** —— A 范围 · B 占位数据 · C 写死的业务口径 · D 需后端给出 · E 环境与联调。
> **⑤ 现状** —— 共 101 条（A48 · B2 · C18 · D31 · E2），A19 已定，其余待定。

## A · 范围（做不做）

{cols: 6% 30% 30% 14% auto}

| # | 问题 | 建议默认 | 节点 | 业主决定 |
|---|---|---|---|---|
| A1 | 非企微（普通微信）链路：商城、我的 | 只保留"普通微信直接进商城"，不做壳里的商城/我的 Tab 与 `pages/me` | [应用壳](../00-app/app-prototype.md) · [页面地图](../00-app/page-map.md) · [交易](../50-tab-manage/3-offline/12-trade/trade-prototype.md) · [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) · [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-architecture.md) | |
| A2 | 任务执行端（员工完成、达人报名与提交凭证）是否纳入 | 本期不纳入，只做管理端 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| A3 | 团队整套（25 页）是否永久下线 | 下线，`subpages/team` 只保留上下游用到的 2 页 | [企业管理](../50-tab-manage/1-security/01-enterprise/ent-architecture.md) · [页面地图](../00-app/page-map.md) | |
| A4 | 新版是否提供"设置员工职位"（老版 roles-list 能力） | 提供，并入"设置管理员" | [企业管理](../50-tab-manage/1-security/01-enterprise/ent-prototype.md) | |
| A5 | 退款、"使用范围和管理规则"三页、接龙模板/大转盘 | 本期不做 | [交易](../50-tab-manage/3-offline/12-trade/trade-prototype.md) · [接龙](../50-tab-manage/4-online/16-relay/relay-prototype.md) · [卡券](../50-tab-manage/4-online/15-coupon/coupon-architecture.md) | |
| A6 | 商品"菜单"Tab、卡券"卡券包"Tab | 本期隐藏 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) · [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) | **2026-12-10 业主定：商品「菜单」Tab 保留（见 A42）；卡券「卡券包」Tab 隐藏** |
| A7 | 铺位"授权"Tab：接 `/certs` 新建授权表单，还是隐藏 | 隐藏（连带 group-tag-list、tag-detail） | [铺位](../50-tab-manage/3-offline/07-poi/poi-prototype.md) | |
| A8 | 门店类型模板的自定义字段是否在建店表单渲染并保存 | 渲染并保存 | [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) | |
| A9 | 日历"动作记录/详情"是否恢复入口 | 不恢复 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) · [管理 Tab](../50-tab-manage/manage-architecture.md) | |
| A10 | "发送到客户/群"（sendChatMessage）是否新增 | 本期不做，保留转发小程序卡片 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) | |
| A11 | 渠道码是否生成"联系我"活码 | 不生成，保持普通素材 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) | |
| A12 | 视频号素材是否加创建入口 | 不加，只读 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) | |
| A13 | 客户群群发是否接真实接口 | 本期提示"功能开发中" | [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) | |
| A14 | 客户 Tab 多选删除/转让 | 保留"开发中" | [客户 Tab](../30-tab-customer/customer-prototype.md) | |
| A15 | 门店号：异常扫描、扫码查询、管理日志等未实现入口 | 三项提示"开发中"，其余隐藏 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) | |
| A16 | 手机端能否新建海报模板 | 只选不建 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) | |
| A17 | 批量下载桌台码、选择海报模版两页；旧门店号列表 `place-list` / `place-edit` | 不做，由门店号节点的列表承接 | [应用壳](../00-app/app-prototype.md) · [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) · [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) | |
| A18 | 上下游二维码扫码后的落地页 | 先隐藏二维码 | [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) | |
| A19 | 版本切换保留后，"旧版"在新工程里指什么界面 | 只保留管理 Tab 列表式菜单与互联 Tab 旧版列表两处差异，其余页面新旧共用 | [应用壳](../00-app/app-prototype.md) · [管理 Tab](../50-tab-manage/manage-prototype.md) | ✅ 只实现新版，不做版本切换（无旧版菜单、无版本切换条目，不读写 `manager-version`） |
| A20 | 新版互联 Tab 没有互联活动入口（只能从首页卡与小程序码进入） | 本期保持，不在互联 Tab 加活动列表 | [互联 Tab](../20-tab-connect/connect-prototype.md) | |
| A21 | 商户详情"飞冰星图版本总开关"（写 `metadata.qyVersion`，全仓无读取方）是否保留 | 不做，隐藏设置页签 | [客户 Tab](../30-tab-customer/customer-prototype.md) | |
| A22 | 设置管理架构改为读取企业微信同步的部门（只读、可下钻） | 只读浏览，增删在企业微信后台 | [企业管理](../50-tab-manage/1-security/01-enterprise/ent-prototype.md) | |
| A23 | 使用手册三项的内容地址（web-view 外链需配业务域名） | 地址确定前弹"开发中" | [企业管理](../50-tab-manage/1-security/01-enterprise/ent-prototype.md) | |
| A24 | 角色、角色规则、应用权限是否做成真正生效的权限（需后端权限规则接口） | 本期保持说明页，开关只读 | [安全中心](../50-tab-manage/1-security/02-safety/safety-prototype.md) | |
| A25 | 续费、账户、发票、提现、互通账号管理是否接支付或外链 | 本期弹"开发中" | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A26 | 商务中心退款是否需要详情页与同意/拒绝操作 | 本期只读列表 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A27 | 服务商/商户卡片是否进企业详情 | 本期不跳 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A28 | "新增动作"入口放到企微 T35 计划详情的任务 Tab（原入口菜单打不开） | 按此恢复 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| A29 | 任务设置页的执行方式/执行时间/计划模版是否开放修改 | 保持只读 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| A30 | 设备首页是否加"今日巡检数/异常设备数"等统计 | 本期不加，只显示总数与类型数 | [设备](../50-tab-manage/3-offline/10-equipment/equip-prototype.md) | |
| A31 | `coupons-edit` 里有、原生券表单没有的需求（封面、可转赠、上架开关、每人每日核销上限）是否并入 | 本期不并入 | [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) | |
| A32 | 接龙数据页除浏览/参与人数与参与人列表外是否要其它统计 | 本期只做这两项 | [接龙](../50-tab-manage/4-online/16-relay/relay-prototype.md) | |
| A33 | 门店号标签 `IP_TAG` 是否进标签中心类型表 | 加入，作为第 16 类 | [标签中心](../50-tab-manage/1-security/03-tag/tag-architecture.md) | |
| A34 | 客户节点「卡券」入口原链到券模板列表并带 `thirdUnionId`（参数无效），应去哪个页面 | 去券模板列表，忽略参数 | [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) | **2026-12-10 业主定：去该客户的卡券记录**（`record-list?kind=coupon`），不去券模板列表 |
| A35 | 标签码 tag-info 是否也限管理员（扫码进入的员工也能看） | 不限，只读查看 | [标签中心](../50-tab-manage/1-security/03-tag/tag-prototype.md) | |
| A36 | 门店标签点击去标签详情还是门店标签详情（`shop-tag-info`） | 去 `shop-tag-info` | [标签中心](../50-tab-manage/1-security/03-tag/tag-prototype.md) | |
| A37 | 商务中心「他企门店」列表去掉「新增门店 / 批量操作」底栏（看的是别家企业）；应用管理四个应用的一句话说明需产品确认 | 去掉底栏；说明待产品定稿 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A38 | 门店号「渠道码检查」里「检查员工接口付费」原指向 `pages/subpackage/account/account-list`（老 app.config 已注释，死链），新版无此页 | 保留该项、不可点击；接口付费页确定后再接 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) | |
| A39 | 商户详情「门店」页签内嵌的只读门店列表，是否显示门店卡操作行（门店号 / 一店一群）—— 老版门店号无点击、一店一群拨打 `metadata.custom.eid`（见 C4），且他企群无法打开 | 只读模式隐藏整行操作，仅保留点卡进门店详情（带 fixSellerId） | [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) · [客户 Tab](../30-tab-customer/customer-prototype.md) | |
| A40 | 达人任务存量「等级阶梯 / 粉丝阶梯佣金」（`commission_model` 1/2）与自报价（`offer=1`）：老版新建入口早已不可达，只有存量数据会出现；新版表单只做常规佣金 | 编辑此类存量任务时按常规佣金保存（阶梯数组原样保留不删）；后端确认有存量后再定只读展示或禁止编辑 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| A41 | 苏涤五类清洁任务（日常清洁 / 专业消杀 / 油烟清洗 / 设备清洁 / 环境卫生，`task-sudiAddAndEdit` 及其「执行配置」派发选人）是否恢复：老版入口在 `src/constants/typeList.ts` 整段注释，不可达 | 不恢复；`compon/staff-picker` 的 `variant=dispatch` 分支保留不接线，确认后删除 | [任务](../50-tab-manage/2-collab/06-task/task-architecture.md) · [公共组件](../60-common/comp-architecture.md) | |
| A42 | 商品「菜单」Tab 是否保留（A6 建议隐藏）：老版菜单 Tab「企业全部菜单」→ 选门店 → 原生门店商品是该功能的唯一活入口，新版菜单 Tab「门店菜单 / 创建一个菜单」也是 `store-product` 的唯一入口 | 保留菜单 Tab（企业全部菜单、门店菜单入口；菜单模版 / 模板绑定提示开发中、统计按 B1）；A6 只作用于卡券「卡券包」Tab | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | **2026-12-10 业主定：保留**菜单 Tab；A6 只隐藏卡券「卡券包」Tab |
| A43 | 门店商品表单「商品描述」：老版是图文编辑器（文字 / 大图 / 小图 / 视频 / 加粉块），新版只编辑一段文字 | 本期只编辑文字；已有图片 / 视频 / 加粉块保存时原样保留，不丢 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | |
| A44 | 旧商品列表（商品类型「查看全部」）下拉「未分类 / 堂食 / 卡券 / 外卖 / 商城商品」按门店商品标签码（`dine-product` 等）传 `tagCode`，合并后是否保留 | 不保留：按合并后的商品类型下拉（`type`）+ 商品标签 `PRODUCT_TAG` 筛选 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | |
| A45 | 席位页（seat）与跨企业店铺列表（shop-seatlist）底栏「新增门店 / 批量操作」：老版拷贝自门店列表——新增门店走门店类型选择 → 门店表单（建出的门店落在本企业而非目标企业），批量编辑门店号 / 欢迎语把席位 id 当门店 id 传，编辑标签确认后无动作 | 不做；新增门店入口在门店节点 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A46 | 服务商 / 商户列表（seller-list）卡片工具条「下载」（无动作）「关闭加好友」（实为拨打 `metadata.custom.eid`，企业对象无此字段）与顶部本企业门店区域格子（点格子进门店列表下钻）：均拷贝自门店列表 | 不做 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) | |
| A47 | 上下游、素材、客户三个模块直达无页内权限判断（职位模拟核 2026-12-10：区域经理 / 店长 / 店员直开上下游、素材首页照常加载企业数据；店员直开客户枢纽看到企业客户统计；老版同样只靠菜单过滤） | 按门店做法补页内判断：`onLoad` 先判职位，不符只显示无权限空态、不发业务请求；允许职位同管理 Tab 宫格 `root`——上下游、素材仅 `ADMIN`（「仅企业管理员可用」），客户 `ADMIN / AREA_MANAGER / MANAGER`（「暂无权限，请联系管理员」）；客户模块只门控全企业数据页，店员从客户 Tab 可达的画像 / 群详情 / 商户详情不动 | [上下游](../50-tab-manage/2-collab/05-stream/stream-architecture.md) · [素材](../50-tab-manage/4-online/14-material/material-architecture.md) · [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-architecture.md) | **2026-12-10 业主：上下游、素材、客户首页补页内权限判断（按门店做法）** |
| A48 | 优惠券列表筛选：新版合并原生版优惠券列表带来「卡券类型」「不限标签」两个下拉，比老版多 | 保留两个下拉（任一变化回第 1 页；标签接 `COUPON_TAG`） | [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) | **2026-12-10 业主：优惠券列表保留「类型 / 标签」两个下拉（比老版多，合并原生版带来）** |

## B · 占位数据（原为写死或恒为 0）

{cols: 6% 44% 22% auto}

| # | 位置 | 建议默认 | 业主决定 |
|---|---|---|---|
| B1 | [首页 Tab](../10-tab-home/home-prototype.md) 互联卡门店数/采购业绩、品牌数据卡、员工卡客户群数；[数据 Tab](../40-tab-data/data-prototype.md) 多数指标；[互联 Tab](../20-tab-connect/connect-prototype.md) 数据雷达；[客户 Tab](../30-tab-customer/customer-prototype.md) 联系人总览与活跃天数；[安全中心](../50-tab-manage/1-security/02-safety/safety-prototype.md) 账号统计；[标签中心](../50-tab-manage/1-security/03-tag/tag-prototype.md) 标签数据；[商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) 账户余额；[上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) 统计与折线；[任务](../50-tab-manage/2-collab/06-task/task-prototype.md) 首页统计、折线、导出、计划任务数；[铺位](../50-tab-manage/3-offline/07-poi/poi-prototype.md) 点位折线与商业体活跃；[门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) 活跃门店数、网格员工/好友数；[门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) 扫码统计；[商品](../50-tab-manage/3-offline/11-product/product-prototype.md) · [交易](../50-tab-manage/3-offline/12-trade/trade-prototype.md) · [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) · [接龙](../50-tab-manage/4-online/16-relay/relay-prototype.md) 首页统计；[管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) 活跃群数等；[素材](../50-tab-manage/4-online/14-material/material-prototype.md) 本月新增、活跃客户、折线 | **统一：接口确定前隐藏**；后端按节点给出统计接口后再逐项打开 | **2026-12-10 业主补充：任务「导出」也按 B1 隐藏**（任务卡、任务详情「…」），接口确定后恢复 |
| B2 | [铺位](../50-tab-manage/3-offline/07-poi/poi-prototype.md) 商业体详情「商业体数据」卡（员工数 / 客户数 / 群人数）：老版按商业体名称去查门店统计表，商业体本身无成员与关联门店，› 还以商业体 id 打开 shop-info，无有效数据源 | 隐藏（同 B1），后端给出商业体口径后再加 | |

## C · 写死的业务口径

{cols: 6% 32% 30% 14% auto}

| # | 问题 | 建议默认 | 节点 | 业主决定 |
|---|---|---|---|---|
| C1 | 互联·企业主页三个子页是常量，"查看详情"固定打开飞冰企业 `wwa0eca081a49d28e9` | 改为当前企业，数据走企业信息接口 | [互联 Tab](../20-tab-connect/connect-prototype.md) | |
| C2 | 新版管理菜单是否支持企业定制裁剪（`appletCustom`） | 不支持（与原新版一致） | [管理 Tab](../50-tab-manage/manage-prototype.md) · [企业管理](../50-tab-manage/1-security/01-enterprise/ent-prototype.md) | |
| C3 | 特殊企业字段只对两家开放 | 保持，名单移到后端配置 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) | |
| C4 | 门店列表"一店一群"（原把 `metadata.custom.eid` 当电话拨） | 改为打开门店群（企微 `openEnterpriseChat`），无群时隐藏 | [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) | |
| C5 | 入口命名："铺位"还是"点位" | 统一"铺位"（与管理菜单一致） | [铺位](../50-tab-manage/3-offline/07-poi/poi-prototype.md) · [标签中心](../50-tab-manage/1-security/03-tag/tag-prototype.md) | |
| C6 | 任务风险级/优先级：写死三档，还是改用管理页自定义分级 | 改用自定义分级（catalog） | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| C7 | 预付余额不足：提示联系管理员，还是做充值页 | 提示联系管理员 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) | |
| C8 | 批量改标签：覆盖还是追加 | 追加 | [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) · [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) · [设备](../50-tab-manage/3-offline/10-equipment/equip-prototype.md) · [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | |
| C9 | 旧客户画像独有的四类记录 | 保留为"客户动态"入口 | [客户 Tab](../30-tab-customer/customer-prototype.md) | |
| C10 | 侧边栏入口是否在用 | 保留，后台 URL 改指新客户画像 | [客户 Tab](../30-tab-customer/customer-prototype.md) | |
| C11 | 首页首次进入弹窗文案是"前去创建计划任务"，实际打开新建互联活动 | 文案改为"先创建一个互联活动"，落点不变 | [互联 Tab](../20-tab-connect/connect-prototype.md) · [首页 Tab](../10-tab-home/home-prototype.md) | |
| C12 | 页面命名统一为互联活动/伙伴学堂/互联商城（原合作计划/伙伴学院/商品采购） | 按首页用词统一 | [互联 Tab](../20-tab-connect/connect-prototype.md) | |
| C13 | 移除管理员的保护规则（不能移除自己、至少保留一名） | 两条都加 | [企业管理](../50-tab-manage/1-security/01-enterprise/ent-prototype.md) | |
| C14 | 安全中心在统计开放前是否默认打开"管理"页签 | 仍默认"安全"，保留两个快捷入口 | [安全中心](../50-tab-manage/1-security/02-safety/safety-prototype.md) | |
| C15 | 商品销售单位可选值与存值（原借用状态码 STASH=斤…） | 斤/个/颗/头/包/杯，存中文 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | |
| C16 | 市场商品详情"联系客服"的客服归属 | 由后端按平台配置下发，企业不可改 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) | |
| C17 | 上下游商家标签用哪个标签分类：老版商家详情 `CUSTOME_SELLER`、商家列表批量 `TEAM_TAG`、新增商家与中枢「商家标签管理」`MERCHANT_TAG`，三处不一致 | 统一 `MERCHANT_TAG`（与中枢管理入口一致）；老数据 `metadata.tags` 照常显示名称，重新选择时以 `MERCHANT_TAG` 列表为准 | [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) | |
| C18 | 卡券修改态除库存外能否改「描述」：老版修改态描述框未禁用、随 PUT 一起保存；卡券架构写「编辑锁：只能改 quantity」 | 按老版：修改态可改描述与库存，其余字段锁定（已实现）；架构文档的编辑锁说明同步为「quantity + 描述」 | [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) | |

## D · 需后端给出

{cols: 6% 40% 34% auto}

| # | 问题 | 建议默认 | 节点 |
|---|---|---|---|
| D1 | 商品价格存"元"还是"分"，存量数据是否清洗 | 统一存分、页面按元录入与显示，后端清洗存量 | [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) |
| D2 | 卡券核销口径（`usedQuantity` 含义）与是否补核销能力；折扣券 `maxReduceFee` 改存分后的存量兼容 | 按"已领用"显示，本期不做核销；存量由后端一次性换算为分 | [卡券](../50-tab-manage/4-online/15-coupon/coupon-prototype.md) |
| D3 | 订单单条接口、`bizCode/source` 含义、订单打标签接口；接龙 `mc/v1` 与 `sc/v2` 两套服务取舍 | 用单条接口，列表仍只看现有业务与来源；接龙用 `mc/v1` | [交易](../50-tab-manage/3-offline/12-trade/trade-prototype.md) · [接龙](../50-tab-manage/4-online/16-relay/relay-prototype.md) · [商品](../50-tab-manage/3-offline/11-product/product-prototype.md) |
| D4 | `seller.metadata.initApp` 结构；商务中心能否改读 `sellers/{id}` 的 `type`/`verified_end_time`；接口费 licenses 返回结构；席位价格与购买入口 | 改读 `sellers/{id}`，本期无购买 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) · [企业管理](../50-tab-manage/1-security/01-enterprise/ent-architecture.md) |
| D5 | 上下游"邀请/移除成员"应写入的对象与接口（原代码误用门店接口和卡券激活） | 本期入口保留，后端给出后改接 | [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) |
| D6 | SCRM 代理 `fb/data` 各 api 的完整返回字段；`sc` 与 `mc` 两套 activities 是否同源 | 后端给出前按 `thirdUnionId` 联调；统一 `sc/v2`，分组写入暂留 `mc/v1` | [客户 Tab](../30-tab-customer/customer-prototype.md) · [管理 › 客户](../50-tab-manage/4-online/13-customer/cnet-prototype.md) |
| D7 | 门店号 `tools/picture` 合成接口的 item 字段含义，图片为何换成 http | 封装在 `composePicture()` 一处，按现有参数调用 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) |
| D8 | 素材按类型筛选、系统频道幂等初始化（需后端补） | 前端本地锁 + 写前复查，类型进请求参数 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) |
| D9 | 主任务状态全集（源码零散出现 CLOSE/CLOSED/DONE/PROCESSING） | 只区分开启/关闭，阶段按时间计算 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) |
| D10 | `spaces` 是否支持按 `creatorId`/`memberId` 过滤（"我发起的/我参与的"） | 支持；不支持则前端按创建人与成员过滤当前页 | [互联 Tab](../20-tab-connect/connect-prototype.md) |
| D11 | `spaces` 是否支持 `notTypes` 排除联盟 | 支持；不支持则前端按 `metadata.isUnion` 过滤当前页 | [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) |
| D12 | 上下游 `actors` 有无加入时间字段 | 有则显示，无则不显示时间 | [上下游](../50-tab-manage/2-collab/05-stream/stream-prototype.md) |
| D13 | 任务统计 `rpt_task_stat_filter_type` 首行是否表头；战区接口是否返回 `group_customers_news_*` | 确认前不丢首行、缺字段显示"—" | [数据 Tab](../40-tab-data/data-prototype.md) |
| D14 | 删标签组能否由后端提供"删组连带删标签"的单一接口 | 前端先逐个删，全部完成后再删组 | [标签中心](../50-tab-manage/1-security/03-tag/tag-prototype.md) |
| D15 | 席位"已使用"的筛选条件（空闲 = `status:NORMAL`） | 已使用 = 非 `NORMAL` 且已绑定门店 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) |
| D16 | 删除铺位分组时"组内对象回默认分组"由前端逐个改还是后端级联 | 后端级联 | [铺位](../50-tab-manage/3-offline/07-poi/poi-prototype.md) |
| D17 | 门店 `tags[]` 以 `id` 还是 `eid` 识别、`PUT /shops/{id}` 是否局部更新、`shops/count` 完整返回、裂变群列表能否补 `shopName`/`groupName` | 先取全量再合并、前端按 id 补查；后端确认后简化 | [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) |
| D18 | 激活码先核销再建店，建店失败时激活码已被消耗 | 请后端提供一体化建店接口；未提供前失败提示联系管理员 | [门店](../50-tab-manage/3-offline/08-shop/shop-prototype.md) |
| D19 | 门店号详情动态 `footprints` 的 targetType 是否为 `VINCI_SC_PLACE` | 按 `VINCI_SC_PLACE` 查询 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) |
| D20 | 设备巡检备注的提交字段名 | `metadata.remark` | [设备](../50-tab-manage/3-offline/10-equipment/equip-prototype.md) |
| D21 | 设备 id 是否可能超过小程序码 scene 的 32 字符上限 | 直接用 id；超长时由后端给短码 | [设备](../50-tab-manage/3-offline/10-equipment/equip-prototype.md) |
| D22 | 设备列表与巡检记录接口是否支持 `type` 过滤与 `sort=createdTime,desc` | 按此调用 | [设备](../50-tab-manage/3-offline/10-equipment/equip-prototype.md) |
| D23 | 执行人数预估 `count_expect_send` 使用的 suiteId（`wwea4c678c8ab6e780`）与登录 suiteId 不同，是否有意 | 沿用原值，集中在 `config/whitelist.js` 的 `countSuiteId` | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) |
| D24 | 计划加成员 `plans.addMembers` 入参是数组还是 `{members}`（原两处写法不一） | 按数组（同原计划详情） | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) |
| D25 | 任务优先级 / 风险使用自定义目录 id 时，后端是否接受非 Low/Middle/High 的值 | 写 id，名称另存 `metadata.priorityName` / `riskName` | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) |
| D26 | 子任务接口是否支持 `subStatus=FAIL` 过滤（驳回人数） | 按此调用 | [任务](../50-tab-manage/2-collab/06-task/task-prototype.md) |
| D27 | 订单打标签接口（暂按 `PUT /tc/v1/orders/{id}` 传 `{id, tags}`）；订单与券模板列表能否按 `tagCode` 过滤 | 按此调用，后端确认后修正 | [交易](../50-tab-manage/3-offline/12-trade/trade-prototype.md) |
| D28 | 素材「小店选品」返回字段（`data.products`、`nextKey`、`skus[0]`）是否仍为现状；商品频道目录引用类型 `FILE_TYPE_MANAGE` 是否为 C 端所读 | 按原代码字段 | [素材](../50-tab-manage/4-online/14-material/material-prototype.md) |
| D29 | 席位「已使用」= `status=CONSUMED`、退款「审核中」= `UNPUBLISHED` 是否正确（第七轮核老源码：两页老版都无状态筛选；`UNPUBLISHED`=待审核取自老版退款状态表，`CONSUMED` 无老版依据，见 D15；新版席位卡「已使用」按非 NORMAL 或有门店名判定，与筛选口径待枚举确认后统一）；`seller.metadata.location` 格式；员工记录无部门字段 | 按此筛选；部门不显示 | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) |
| D30 | 门店号贴纸合成服务能否拉取 https 图片（原代码改成 http） | 用 https，失败再回退 | [门店号](../50-tab-manage/3-offline/09-ip/ip-prototype.md) |
| D31 | 商务中心「服务商 / 商家」计数、seller-list 与席位页服务商 / 普通商户页签的企业列表过滤参数：老版 `GET /sc/v1/sellers` 带 `sellerId=本企业`（该路径无 sellerId 占位，后端是否认此过滤未知），新版带 `facilitatorId=本企业`（平台企业不带，同客户 Tab / 上下游） | 保留 `facilitatorId`（只看本服务商名下企业）；联调时对比两种参数的 total | [商务中心](../50-tab-manage/1-security/04-business/biz-prototype.md) |

## E · 环境与联调

{cols: 6% 40% 34% auto}

| # | 问题 | 建议默认 | 节点 |
|---|---|---|---|
| E1 | 联调用的测试企业、suiteId 授权、企微插件环境由谁提供 | 业主提供飞冰自有企业的预发环境与测试账号 | [应用壳](../00-app/app-architecture.md) |
| E2 | 开发期是否有非生产 API 域名（原配置只有生产 `https://vinci-api.feibing.tech`） | 业主或后端提供预发域名；开发期不连生产写接口 | [应用壳](../00-app/app-architecture.md) |
