/** 门店地址（原 task-form/shop-address）：增删改门店地址，保存回传 addressChange {list:[{id,name}]} */
const { onInit, emitBack } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const C = require('../utils/consts');

Page({
  data: { list: [], show: false, text: '', editIdx: -1 },
  onLoad() { onInit(this, (init = {}) => this.setData({ list: (init.list || []).slice() })); },
  onAdd() { this.setData({ show: true, text: '', editIdx: -1 }); },
  onEdit(e) { const i = e.currentTarget.dataset.i; this.setData({ show: true, text: this.data.list[i].name, editIdx: i }); },
  async onDel(e) {
    if (!(await confirm('确定删除该门店地址吗？'))) return;
    const list = this.data.list.slice(); list.splice(e.currentTarget.dataset.i, 1);
    this.setData({ list });
  },
  onInput(e) { this.setData({ text: e.detail.value }); },
  close() { this.setData({ show: false }); },
  confirmEdit() {
    const name = this.data.text.trim();
    if (!name) { toast('请输入门店信息'); return; }
    const list = this.data.list.slice();
    if (this.data.editIdx > -1) list[this.data.editIdx] = { ...list[this.data.editIdx], name };
    else list.push({ id: C.randomId(), name });
    this.setData({ list, show: false });
  },
  onSave() { emitBack(this, { list: this.data.list }, 'addressChange'); },
});
