/**
 * 任务风险级 / 优先级（原 src/subpages/task/task-risk-list）：type=Task_Risk_MANAGE｜Task_PROIO_MANAGE
 * 重构：行可编辑 / 删除，编辑提交简介（C6：创建表单取这里的自定义分级）
 */
const svc = require('../../../services/task');
const { toast, confirm } = require('../../../utils/util');

const IMG = 'https://feibingassets.cdn.bcebos.com/images/connect/';

Page({
  data: { type: 'Task_Risk_MANAGE', label: '风险级', icon: '', list: [], loading: true, error: '', show: false, editId: '', name: '', desc: '', saving: false },
  onLoad(q) {
    const risk = q.type !== 'Task_PROIO_MANAGE';
    const label = risk ? '风险级' : '优先级';
    this.setData({
      type: risk ? 'Task_Risk_MANAGE' : 'Task_PROIO_MANAGE', label,
      icon: `${IMG}${risk ? '%E4%BB%BB%E5%8A%A1%E9%A3%8E%E9%99%A9.png' : '%E4%BB%BB%E5%8A%A1%E4%BC%98%E5%85%88%E7%BA%A7.png'}`,
    });
    wx.setNavigationBarTitle({ title: `任务${label}` });
    this.load();
  },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    this.setData({ loading: !this.data.list.length, error: '' });
    try {
      const { data } = await svc.catalogs.all(this.data.type, { silent: true });
      this.setData({ list: data || [], loading: false });
    } catch (e) { this.setData({ loading: false, error: (e && e.message) || '加载失败' }); }
  },
  onRow(e) {
    const item = this.data.list[e.currentTarget.dataset.i];
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: async ({ tapIndex }) => {
        if (tapIndex === 0) { this.setData({ show: true, editId: item.id, name: item.name || '', desc: item.description || '' }); return; }
        if (!(await confirm('请确认是否要删除?'))) return;
        await svc.catalogs.remove(item.id);
        toast('操作成功', 'success');
        this.load();
      },
    });
  },
  onAdd() { this.setData({ show: true, editId: '', name: '', desc: '' }); },
  close() { this.setData({ show: false }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  async onSave() {
    if (this.data.saving) return;
    const name = this.data.name.trim();
    if (!name) { toast('请输入名称'); return; }
    const { editId, desc, type } = this.data;
    this.setData({ saving: true });
    try {
      if (editId) {
        const cur = this.data.list.find((i) => i.id === editId) || {};
        await svc.catalogs.update({ ...cur, id: editId, name, description: desc });
        toast('编辑成功', 'success');
      } else {
        await svc.catalogs.create({ name, description: desc, order: '', icon: '', type });
        toast('创建成功', 'success');
      }
      this.setData({ show: false });
      this.load();
    } finally { this.setData({ saving: false }); }
  },
});
