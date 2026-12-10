# 功能对齐 · 待处理线索（来自原型文档同步，2026-12-10）

后续轮次逐条核实；确认后进 manual.json 对应页的结论。

## 配图图注与源码不符（重画 / 重新生成）
- `_ui-ports-06-task.json` 图注整体是旧版描述（写死「22」等）；任务导出入口已恢复，mock 仍写「隐藏」；任务类型分段 mock 写「大众点评」，源码是「媒体」。
- ui-ip-02「渠道码检查」源码是跳 secondMenu，不是弹层；ui-ip-05「切换客服」源码进 `employee-list?type=radio`。
- ui-comp-07/08 组件板上的组件名在 `miniprogram/components/` 不存在。
- ui-stream-08 排序源码 5 项（图注 7 项）；商品首页「查看全部」去向；铺位卡无分组显示「未分组」；设备「创建一个设备」先进类型选择页；二级菜单图注「无调用方」已过时。

## 疑似功能缺口 / 死链
- 成功页「返回商城」目标页未在 app.json 注册；`template/index.js` 指向的 `task-edit` 未注册。
- 交易「订单标签」跳 `TRANSACTION_TAG`，标签类型常量里没有，打开显示的是客户标签。
- 素材频道节点缺「绑定成员」段。
- 卡券、接龙、任务的跨节点入口（网格、铺位等）在新源码里找不到。
- 互联 `member-list` 客户模式也用 `partnerRoles` 传客户角色。
- `shop-tag-info`、`picker?kind=joinWay`、`staff-picker?variant=dispatch` 无调用方。

## 待业主定的口径
- 商务中心「审核中」按 `UNPUBLISHED` 筛（源码注释：待联调确认）。
- 席位「已使用」按 `CONSUMED` 筛，与 D15 建议默认不完全一致。
- 门店 / 铺位表单逆地址解析的后端路径未定。
- 客户群配置页标题：注释说「门店群配置」，页面仍是「团队内部群」。
