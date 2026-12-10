/**
 * 门店卡（原 shop-list Table 行；列表、classify、picker、标签详情共用）
 * item 由 lib.decorate 预处理；actions 显示底部「… / 门店号 / 编辑」；selectable 前置勾选
 * events: more · ip · edit（点卡片本体由页面在节点上 bindtap）
 */
const { isQy } = require('../../../../utils/env');

Component({
  properties: {
    item: { type: Object, value: {} },
    actions: Boolean,
    selectable: Boolean,
    checked: Boolean,
    note: String, // 右上附注（如「已属其他网格」）
    compact: Boolean, // 只显示名称、类型、地址
  },
  data: { qy: true },
  lifetimes: { attached() { this.setData({ qy: isQy() }); } },
  methods: {
    onMore() { this.triggerEvent('more', { item: this.data.item }); },
    onIp() { this.triggerEvent('ip', { item: this.data.item }); },
    onEdit() { this.triggerEvent('edit', { item: this.data.item }); },
  },
});
