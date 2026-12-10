/**
 * 报名项 / 巡检项设置（合并原 task-form/registration-form-setting 与 inspection/registration-form-setting）
 * scene=talent｜inspection；预置池由打开方经 init 传入 {selected, pool}；回传 fieldsChange {list}
 */
const { onInit, emitBack } = require('../../../utils/nav');
const { toast, confirm } = require('../../../utils/util');
const C = require('../utils/consts');

const TEXT = {
  talent: { title: '达人报名信息', pick: '点击选择报名项', list: '达人报名时需填写的信息', custom: '自定义报名选项', type: '报名类型', name: '报名项名称', desc: '报名项描述', more: '添加更多报名选项' },
  inspection: { title: '巡检任务项', pick: '点击选择巡检项', list: '门店执行任务时需填写的信息', custom: '自定义巡检项', type: '巡检项类型', name: '巡检项名称', desc: '巡检项描述', more: '添加更多巡检选项' },
};
const blank = () => ({ id: '', title: '', checked: true, required: true, note: '', form_type: 'text', select_list: ['', ''] });

Page({
  data: { t: TEXT.talent, pool: [], list: [], selectedMap: {}, show: false, edit: blank(), editIdx: -1, types: C.FORM_TYPES },
  onLoad(q) {
    const t = TEXT[q.scene === 'inspection' ? 'inspection' : 'talent'];
    this.setData({ t });
    wx.setNavigationBarTitle({ title: t.title });
    onInit(this, (init = {}) => {
      this.setData({ pool: init.pool || [] });
      this.setList((init.selected || []).map((i) => ({ ...i })));
    });
  },
  setList(list) {
    const selectedMap = {};
    list.forEach((i) => { selectedMap[i.id] = true; });
    this.setData({ list, selectedMap });
  },
  /** 点池中标签：加入 / 移出（锁定项不可移出） */
  onPool(e) {
    const item = this.data.pool[e.currentTarget.dataset.i];
    if (this.data.selectedMap[item.id]) {
      if (item.disabled) { toast('该项为必选项'); return; }
      this.setList(this.data.list.filter((i) => i.id !== item.id));
    } else {
      this.setList(this.data.list.concat([{ ...item, checked: true }]));
    }
  },
  onRequired(e) {
    const i = e.currentTarget.dataset.i;
    const list = this.data.list.slice();
    if (list[i].disabled) return;
    list[i] = { ...list[i], required: !list[i].required };
    this.setList(list);
  },
  onOp(e) {
    const i = Number(e.currentTarget.dataset.i);
    const item = this.data.list[i];
    const acts = ['上移', '下移'].concat(item.disabled ? [] : ['编辑', '删除']);
    wx.showActionSheet({
      itemList: acts,
      success: async ({ tapIndex }) => {
        const act = acts[tapIndex];
        const list = this.data.list.slice();
        if (act === '上移' || act === '下移') {
          const j = act === '上移' ? i - 1 : i + 1;
          if (j < 0 || j >= list.length) return;
          [list[i], list[j]] = [list[j], list[i]];
          this.setList(list);
        } else if (act === '编辑') {
          const edit = { ...item, select_list: (item.select_list && item.select_list.length ? item.select_list : ['', '']).slice() };
          const types = item.form_type === 'video' ? C.FORM_TYPES.concat([{ value: 'video', label: '视频' }]) : C.FORM_TYPES;
          this.setData({ show: true, edit, editIdx: i, types });
        } else if (await confirm(`确定删除「${item.title}」吗？`)) {
          list.splice(i, 1);
          this.setList(list);
        }
      },
    });
  },
  onAdd() { this.setData({ show: true, edit: blank(), editIdx: -1, types: C.FORM_TYPES }); },
  closeEdit() { this.setData({ show: false }); },
  onEditType(e) { this.setData({ 'edit.form_type': e.currentTarget.dataset.v }); },
  onEditInput(e) { this.setData({ [`edit.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onOption(e) { this.setData({ [`edit.select_list[${e.currentTarget.dataset.i}]`]: e.detail.value }); },
  onAddOption() {
    const sl = this.data.edit.select_list;
    if (sl.some((s) => !String(s).trim())) { toast('请先填写空缺项'); return; }
    this.setData({ 'edit.select_list': sl.concat(['']) });
  },
  onDelOption(e) {
    const sl = this.data.edit.select_list.slice();
    if (sl.length <= 2) { toast('至少保留两项'); return; }
    sl.splice(e.currentTarget.dataset.i, 1);
    this.setData({ 'edit.select_list': sl });
  },
  saveEdit() {
    const { edit, editIdx } = this.data;
    if (!edit.title.trim()) { toast(`请输入${this.data.t.name}`); return; }
    const choice = edit.form_type === 'radio' || edit.form_type === 'checkbox';
    if (choice && edit.select_list.some((s) => !String(s).trim())) { toast('请先填写空缺项'); return; }
    const item = { ...edit, title: edit.title.trim(), select_list: choice ? edit.select_list : [], id: edit.id || C.randomId() };
    const list = this.data.list.slice();
    if (editIdx > -1) list[editIdx] = item; else list.push(item);
    this.setList(list);
    this.setData({ show: false });
  },
  onCancel() { wx.navigateBack(); },
  onConfirm() { emitBack(this, { list: this.data.list }, 'fieldsChange'); },
});
