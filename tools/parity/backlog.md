# 功能对齐 · 待处理线索（来自原型文档同步，2026-12-10）

后续轮次逐条核实；确认后进 manual.json 对应页的结论。

## 配图图注与源码不符（重画 / 重新生成）
- `_ui-ports-06-task.json` 图注整体是旧版描述（写死「22」等）；任务导出入口已恢复，mock 仍写「隐藏」；任务类型分段 mock 写「大众点评」，源码是「媒体」。
- ui-ip-02「渠道码检查」源码是跳 secondMenu，不是弹层；ui-ip-05「切换客服」源码进 `employee-list?type=radio`。
- ui-comp-07/08 组件板上的组件名在 `miniprogram/components/` 不存在。
- ui-stream-08 排序源码 5 项（图注 7 项）；商品首页「查看全部」去向；铺位卡无分组显示「未分组」；设备「创建一个设备」先进类型选择页；二级菜单图注「无调用方」已过时。
  - ✅ 第六轮（商品「查看全部」）：老版商品类型「查看全部」进旧 product-list（「商品类型」筛选格视图），新版原误进 product-list-new 默认分组视图 → 改进 product-list-new?view=all&grid=type（subpages/product/index.js:131、index.wxml:37）；「企业全部商品 ›」仍进默认视图，同老版。

## 疑似功能缺口 / 死链
- 成功页「返回商城」目标页未在 app.json 注册；`template/index.js` 指向的 `task-edit` 未注册。
  - ✅ 第五轮：market-list 属 A1 未注册 → redirectTo 失败时 reLaunch 回壳页（success/index.js:8）；`task-edit` 分支只在 type=TASK_TEMPLATE 时走，全仓无调用方传该 type（老版同为死分支），不改。
- 交易「订单标签」跳 `TRANSACTION_TAG`，标签类型常量里没有，打开显示的是客户标签。
  - ✅ 第五轮：老版 tag-group-list 接受任意 type；tag-types.js 增 EXTRA_TYPES（订单标签，不进标签中心页签），tag-list 带 type=TRANSACTION_TAG 时固定该类型、标题「订单标签」。
- 素材频道节点缺「绑定成员」段。
  - ✅ 第五轮：老版四个频道页的成员列表初值为空且从不赋值，该段从不显示（死代码）→ 不做。
- 卡券、接龙、任务的跨节点入口（网格、铺位等）在新源码里找不到。
  - ✅ 第五轮（卡券 / 接龙）：活入口新版都在（门店详情 活动管理 / 卡券管理带 shopId、商品表单选券、我的 › 兑换券中心、管理菜单、客户详情卡券）；铺位 poi / pob-detail 只在注释 JSX、网格 shop-grid-detail 未注册且无入口、customer-moment 无入口、native 菜单与首页已注释 → 死代码；商品「菜单」Tab 新建券随 A6。任务部分第四轮已核。
- 互联 `member-list` 客户模式也用 `partnerRoles` 传客户角色。
  - ✅ 第五轮：老版 connect-customer-list 同样以 `partnerRoles: customerRoles` 查 partners（接口过滤参数名就是 partnerRoles），已对齐，不改。
- `shop-tag-info`、`picker?kind=joinWay`、`staff-picker?variant=dispatch` 无调用方。
  - ◐ 第五轮：`picker?kind=joinWay` 已由 groupchat-list「门店裂变群链接」接回（同老版 shop-select-configuration?isBack）；其余两项未处理（dispatch 见 A41）。

## 待业主定的口径
- 商务中心「审核中」按 `UNPUBLISHED` 筛（源码注释：待联调确认）。
  - ◐ 第七轮：老版退款列表请求从不带 status、无状态筛选（refund-list/index.tsx:207-220, 406-418），卡片非 PUBLISHED / TRASHED 一律显示「审核中」；老版 getTypeFn 状态表写明 UNPUBLISHED=待审核（:177-184）→ 新版 UNPUBLISHED 与之一致，保持；若后端另有状态会漏筛，仍待 D29。
- 席位「已使用」按 `CONSUMED` 筛，与 D15 建议默认不完全一致。
  - ◐ 第七轮：老版席位页无状态筛选（seat/index.tsx:524-581，「正常 / 未使用」格子是写死文案不可点），唯一状态值是商务中心空闲席位 status=NORMAL（business-center/index.tsx:291）→「已使用」无老版行为可对齐，新版筛选属新增；CONSUMED 与 D15 建议都待后端给席位状态枚举（D15 / D29），确认后统一卡片判定与筛选口径。
- 门店 / 铺位表单逆地址解析的后端路径未定。
- 客户群配置页标题：注释说「门店群配置」，页面仍是「团队内部群」。
  - ✅ 第五轮：老版标题由调用方设置——门店详情进入为「群聊设置」，无参进入为默认「团队内部群」；新版按此（带门店 id 时设「群聊设置」，groupchat-list/index.js:17），无需业主定。
