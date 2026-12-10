/** 选择分组（原 src/subpages/task/group-select-list）：type=TASK｜PLAN，checkId 当前分组；点选回传 groupChoose {item}（不选择分组 item=null） */
const svc = require('../../../services/task');
const C = require('../utils/consts');
const { emitBack } = require('../../../utils/nav');

Page({
  data: { list: [], loading: true, error: '', checkId: '', icon: C.GROUP_ICON, check: C.CHECK_ICON },
  onLoad(q) {
    this.type = q.type === 'PLAN' ? 'PLAN' : 'TASK';
    this.setData({ checkId: q.checkId || '' });
    wx.setNavigationBarTitle({ title: this.type === 'PLAN' ? '计划分组' : '任务分组' });
    this.load();
  },
  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.catalogs.all(this.type, { silent: true });
      this.setData({ list: (data || []).map((c) => ({ id: c.id, name: c.name })), loading: false });
    } catch (e) { this.setData({ loading: false, error: (e && e.message) || '加载失败' }); }
  },
  onPick(e) {
    const i = e.currentTarget.dataset.i;
    emitBack(this, { item: i === -1 ? null : this.data.list[i] }, 'groupChoose');
  },
});
