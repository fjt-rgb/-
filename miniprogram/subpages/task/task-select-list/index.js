/**
 * 选择任务 / 计划（原 src/subpages/task/task-select-list）：type=TASK｜PLAN
 * 打开方 init {selected}；G5：行首勾选，点「确定」时按差异经 eventChannel 发 selectRemove / selectChange {list, item}
 * （事件名与载荷不变；list 统一为确定时的最终选择，多条并发写入结果一致），然后返回；「取消」不发事件
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { onInit } = require('../../../utils/nav');
const { stripHtml } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { type: 'PLAN', kindName: '计划', nameLike: '', kw: '', focus: false, selectedMap: {}, count: 0 },
  async onLoad(q) {
    const type = q.type === 'TASK' ? 'TASK' : 'PLAN';
    const kindName = type === 'TASK' ? '任务' : '计划';
    this.setData({ type, kindName });
    this.pageSize = 20;
    this.selected = [];
    this.initial = [];
    onInit(this, (init = {}) => {
      this.saveSelection = init.saveSelection;
      this.saveErrorText = init.saveErrorText;
      this.initial = (init.selected || []).slice();
      this.setSelected(this.initial);
    });
    // 类型名只拉一次
    await svc.customTypes(type === 'TASK' ? 'TASK_TYPE_MANAGE' : 'PLAN_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom(type, r.data)).catch(() => {});
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  setSelected(list) {
    this.selected = list;
    const selectedMap = {};
    list.forEach((i) => { selectedMap[i.id] = true; });
    this.setData({ selectedMap, count: list.length });
  },
  async fetchPage({ pageNum, pageSize }) {
    const isTask = this.data.type === 'TASK';
    const params = { pageNum, pageSize };
    if (this.data.nameLike) params.nameLike = this.data.nameLike;
    const r = await (isTask ? svc.tasks.list : svc.plans.list)(params, { silent: true });
    // 简卡「描述：」是纯文本行，富文本简介先去标签（原样显示过 <p>…</p>）
    const deco = (it) => { const d = (isTask ? codec.decorateTask : codec.decoratePlan)(it); if (d.description) d.description = stripHtml(d.description); return d; };
    return { data: (r.data || []).map(deco), total: r.total || 0 };
  },
  onUnload() { clearTimeout(this.st); },
  /* 搜索：输入防抖 300ms；确认键立即查 */
  onFocus() { this.setData({ focus: true }); },
  onBlur() { this.setData({ focus: false }); },
  onInput(e) {
    this.setData({ kw: e.detail.value });
    clearTimeout(this.st);
    this.st = setTimeout(() => this.search(), 300);
  },
  onConfirm() { clearTimeout(this.st); this.search(); },
  onClear() { clearTimeout(this.st); this.setData({ kw: '' }); this.search(); },
  search() {
    const v = this.data.kw.trim();
    if (v === this.data.nameLike) return;
    this.setData({ nameLike: v });
    this.reload();
  },
  channel() { return this.getOpenerEventChannel && this.getOpenerEventChannel(); },
  onCheck(e) {
    if (this.data.saving || this.data.groupFailed) return;
    const row = this.data.list.find((r) => r.id === e.detail.id);
    if (!row) return;
    const item = row.raw;
    const on = !this.data.selectedMap[item.id];
    this.setSelected(on ? this.selected.concat([item]) : this.selected.filter((i) => i.id !== item.id));
  },
  onCancel() { if (!this.data.saving) wx.navigateBack(); },
  async saveAndReturn(added, removed) {
    if (this.data.saving) return;
    this.setData({ saving: true });
    try {
      const saved = await this.saveSelection({ added, removed });
      if (saved) {
        wx.navigateBack();
      } else if (saved === false) {
        this.setData({ groupFailed: true });
      }
    } catch (error) {
      wx.showToast({ title: this.saveErrorText || '保存关联计划失败，请重试', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
  /** 确定：已有项被取消勾选时先确认一次，再按差异逐条发事件并返回 */
  onOk() {
    if (this.data.saving) return;
    const k = this.data.kindName;
    const ids = new Set(this.selected.map((i) => i.id));
    const was = new Set(this.initial.map((i) => i.id));
    const removed = this.initial.filter((i) => !ids.has(i.id));
    const added = this.selected.filter((i) => !was.has(i.id));
    const done = () => {
      if (this.saveSelection) return this.saveAndReturn(added, removed);
      const ch = this.channel();
      const list = this.selected.slice();
      if (ch && ch.emit) {
        removed.forEach((item) => ch.emit('selectRemove', { list, item }));
        added.forEach((item) => ch.emit('selectChange', { list, item }));
      }
      wx.navigateBack();
    };
    if (!removed.length || this.data.groupFailed) { done(); return; }
    wx.showModal({ title: `移除 ${removed.length} 个${k}？`, content: `移除后，该${k}将不会展示`, success: (r) => { if (r.confirm) done(); } });
  },
});
