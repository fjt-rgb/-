/**
 * 点位 / 商业体列表卡（原 poi-list / pob-list 卡片），按 kind 出字段
 * item 由页面预处理：_img _typeName _time _catalog _owner _tags
 * 批量模式 selectable，checked 勾选态；点按由页面在组件节点上 bindtap
 */
const { isQy } = require('../../../../utils/env');

Component({
  properties: { item: { type: Object, value: {} }, kind: { type: String, value: 'poi' }, selectable: Boolean, checked: Boolean },
  data: { qy: true },
  lifetimes: { attached() { this.setData({ qy: isQy() }); } },
});
