# 错误排查补充：第 69–80 项

**2026-12-14 修复记录**：下文保留修复前的复现步骤。`node --test tools/verify/issues-69-80.test.js` 本地模拟 12/12 通过，未连接开发者工具或操作线上数据。

- 69–71：刷新失败时重新加载第一页；客户和企业商品重查时清空勾选，提交前核对记录。
- 72–74：触底遵守加载锁和末页判断，商品状态同步至翻页和编辑使用的原始记录。
- 75–77：忽略过期查询，刷新分组同步清空勾选，缺失记录不报移除成功。
- 78：按总数核对唯一成员，分批迁移后回查为空才删除。模拟 9,901 条，分别验证空组允许删除和仍有成员时阻止删除。跨客户端并发仍需服务端保证。
- 79–80：现金金额按分校验，拒绝超过两位小数；发布前固定整批数据，提交期间禁用数量输入。

2026-12-14 · 对照[原汇总](./load-performance-issue-summary.md)的 68 条历史问题、22 条专题记录和第八节，按不同页面及操作结果列出 12 个漏记场景。编号接续历史清单，未改原文档或业务代码。

本轮使用 Node.js 调用当前页面和组件的方法，模拟微信事件、接口返回和请求完成顺序。以下结果只说明前端行为，不代表已在真机复现或线上数据已受影响。原有第 53–68 项测试另行运行，16/16 通过，不覆盖本表。

**修复状态（2026-12-14）**：第 69–80 项已全部完成前端修复。`node --test tools/verify/issues-69-80.test.js` 12/12 通过。微信开发者工具模拟器逐页验收：客户 Tab（第 69、70 项宿主页）、企业商品库（第 71 项）、门店商品列表与表单（第 72–74 项）、卡券选择（第 75 项）、分组选择（第 76 项）、分组列表（第 77、78 项）、优惠券发布（第 79、80 项）共 7 个页面全部正常加载，控制台无 error，未写入真实数据。交互细节与真机回归仍按本表「原因与修复验收」执行。

## 客户与企业商品库

| 编号 | 复现操作与结果 | 原因与修复验收 |
|---|---|---|
| 69 | 管理 → 客户列表，共 40 人。先加载 20 人，下拉刷新失败，网络恢复后触底。列表显示 40 行却只有 20 个不同 ID，并已标记到底。 | [客户列表](../../miniprogram/components/tab-customer/customer-list/index.js#L115)保留旧行并清空错误，但[分页行为](../../miniprogram/behaviors/paged-list.js#L14)已把页码重置为 1，下一次按追加处理。重试第一页应替换旧行，第二页仍可加载。 |
| 70 | 管理 → 客户列表 → 批量操作。勾选 A，搜索到只剩 B，选择编辑标签并确认。弹窗称编辑 1 人，实际调用 `putMember` **0 次**，仍提示「编辑成功」。 | [提交逻辑](../../miniprogram/components/tab-customer/customer-list/index.js#L238)按勾选 ID 计数，却只在当前列表取对象。应保留选中对象或切换条件时明确清空选择；确认数和实际处理数须一致。 |
| 71 | 企业商品库勾选商品 A，搜索到只剩 B，再批量编辑标签。读取 `undefined.tags` 抛出异常，已调用 `showLoading`，未调用 `hideLoading`。 | [搜索刷新](../../miniprogram/subpages/product/product-list-new/index.js#L109)重建原始数据，但[批量提交](../../miniprogram/subpages/product/product-list-new/index.js#L255)仍按旧 ID 取商品。应核对所选数据并保证异常时关闭加载提示。历史第 45 项修的是接龙，不是企业商品库。 |

## 门店商品

| 编号 | 复现操作与结果 | 原因与修复验收 |
|---|---|---|
| 72 | 60 件商品，每页 20 件。第一页完成后，第二页返回前连续触底两次。请求页码为 `1、2、2`，显示 60 行、仅 40 个不同 ID，第三页被跳过。 | [触底事件](../../miniprogram/pages/store-product/list/index.wxml#L15)直接传入 [loadMore(reset)](../../miniprogram/pages/store-product/list/index.js#L61)，事件对象被当成真值，绕过加载和末页判断。触底和重置应分开；同一页只追加一次，到底后不再请求。 |
| 73 | 「全部商品」中下架第一页商品，成功后卡片为 `OFF`。正常加载第二页后，同一商品又显示 `ON`，没有重新查询第一页。 | [上下架](../../miniprogram/pages/store-product/list/index.js#L117)只改卡片，[翻页](../../miniprogram/pages/store-product/list/index.js#L73)却用未更新的 `this.items` 重建全部卡片。应按 ID 同步数据，翻页后状态不变。与历史第 16 项的筛选换位不同。 |
| 74 | 打开原为上架的商品，点击下架并等成功，改名保存。页面显示 `OFF`，发出的商品更新对象仍带 `status: 'ON'`。 | [即时下架](../../miniprogram/pages/store-product/form/index.js#L129)只更新 `f.status`，[保存](../../miniprogram/pages/store-product/form/index.js#L197)展开旧对象。应避免提交旧状态。后端是否采纳该字段、商品是否重新上架，需联调回读。 |

## 卡券选择与通用分组

| 编号 | 复现操作与结果 | 原因与修复验收 |
|---|---|---|
| 75 | 选择卡券时先搜 A，再搜 B，让 A 最后返回。列表显示 B，勾选后计数为 1，点击确定却提示「请选择卡券」。 | [查询](../../miniprogram/pages/subpackage/coupons/coupon-list/index.js#L56)在公共分页判断请求是否过期前重写 `raws`，[确认](../../miniprogram/pages/subpackage/coupons/coupon-list/index.js#L91)拿不到 B。旧响应不得改变当前可选对象。 |
| 76 | 分组 → 添加卡券，先搜 A 再搜 B，让 A 最后返回。页面仍显示 B，但点击「加卡券」无提示、未调用移动接口。 | [选择页](../../miniprogram/pages/subpackage/group/pick-list/index.js#L35)的 `raws` 只剩 A，[添加](../../miniprogram/pages/subpackage/group/pick-list/index.js#L49)找不到 B 直接返回。原始对象、已添加状态和列表必须来自同一次查询。商品、卡券、接龙共用该页。 |
| 77 | 分组内共 11 条，每页 10 条。进入移除模式，勾选第二页第 11 条，下拉刷新后点「移除(1)」。实际移动 **0 条**，仍提示「移除成功」。 | [刷新](../../miniprogram/pages/subpackage/group/group-list/index.js#L92)重建第一页原始对象，[移除](../../miniprogram/pages/subpackage/group/group-list/index.js#L129)静默过滤缺失对象。刷新后应同步勾选状态，不能把未处理的记录算作成功。 |
| 78 | **仅用模拟数据验证，勿用线上分组试删。** 分组有 9,901 条，每页返回 100 条。只移动了 9,900 条，页面就调用了删除分组接口。 | [删除流程](../../miniprogram/pages/subpackage/group/group-list/index.js#L153)最多读取 99 页，到上限未核对总数。应在确认全部迁移完成后才允许删除。实际规模上限、服务端是否拒删及剩余记录归属待核。 |

## 优惠券发布

| 编号 | 复现操作与结果 | 原因与修复验收 |
|---|---|---|
| 79 | 现金券输入优惠 `0.001` 元，校验通过，提交金额为 `0` 分。输入满 `1.004` 减 `1.001` 元，同样通过，提交却变成满 `100` 减 `100` 分。 | [校验](../../miniprogram/pages/subpackage/coupons/coupon-edit/index.js#L124)按元比较，[提交](../../miniprogram/pages/subpackage/coupons/coupon-edit/index.js#L147)再取整到分。应限制小数位，按最终分值校验金额大于零且小于门槛。客户端键盘表现和服务端校验待核。 |
| 80 | 设置两档优惠券，数量 10，点一次发布。在第一档请求未完成时清空数量。两次创建请求的数量分别为 `10` 和 `0`，第二档没有重新校验。 | [数量输入框](../../miniprogram/pages/subpackage/coupons/coupon-edit/index.wxml#L55)提交中仍可编辑，[串行发布](../../miniprogram/pages/subpackage/coupons/coupon-edit/index.js#L180)逐档读取实时表单。应在校验通过后一次生成整批请求数据，再依次发送。后端是否接受 0 待核。 |

## 原清单状态差异（不计入新增）

- 历史第 1 项：[检查员工接口付费](../../miniprogram/subpages/ip/index.js#L170)已有跳转，[账户页](../../miniprogram/pages/subpackage/account/account-list/index.js#L16)已在 [app.json](../../miniprogram/app.json#L200) 注册。当前主包与分包合计 186 页，不是原汇总第八节的 185 页。
- 历史第 7 项：[加好友开关](../../miniprogram/services/ip.js#L55)已明确传入 `retryOnTimeout: false`。
- 历史第 10、11 项：[请求层](../../miniprogram/utils/request.js#L89)已排除登录中的请求触发重登，[登录模块](../../miniprogram/utils/login.js#L95)已合并并发重登。以上是代码变化，仍需独立回归，未按已验收统计。
