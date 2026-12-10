/**
 * 素材卡（原 source-list getNode / source-select-list / 内容库详情素材卡）
 * 封面兜底、类型角标、标签、描述、创建人（ww-open-data）；footer 显示「... · 预览 · 编辑」
 */
const { coverOf } = require('../../utils/const');
const { formatDate } = require('../../../../utils/util');

Component({
  options: { multipleSlots: true },
  properties: {
    item: { type: Object, value: null },
    typeName: String,
    sellerId: String,
    footer: Boolean,
    editable: { type: Boolean, value: true },
    checkable: Boolean,
    checked: Boolean,
  },
  data: { cover: '', time: '' },
  observers: {
    item(it) {
      if (!it) return;
      this.setData({ cover: coverOf(it), time: formatDate(it.createdTime, 'YYYY-MM-DD HH:mm') });
    },
  },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { item: this.data.item }); },
    onMore() { this.triggerEvent('more', { item: this.data.item }); },
    onPreview() { this.triggerEvent('open', { item: this.data.item }); },
    onEdit() { this.triggerEvent('edit', { item: this.data.item }); },
  },
});
