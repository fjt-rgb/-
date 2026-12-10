/**
 * 选择任务 / 计划（原 src/subpages/task/task-select-list）：type=TASK｜PLAN
 * 打开方 init {selected}；逐条加 / 移除即时经 eventChannel 发 selectChange / selectRemove {list, item}，页面不关闭
 */
const pagedList = require('../../../behaviors/paged-list');
const svc = require('../../../services/task');
const types = require('../utils/types');
const codec = require('../utils/codec');
const { onInit } = require('../../../utils/nav');
const { stripHtml } = require('../../../utils/util');

Page({
  behaviors: [pagedList],
  data: { type: 'PLAN', kindName: '计划', nameLike: '', kw: '', focus: false, selectedMap: {} },
  async onLoad(q) {
    const type = q.type === 'TASK' ? 'TASK' : 'PLAN';
    const kindName = type === 'TASK' ? '任务' : '计划';
    this.setData({ type, kindName });
    this.pageSize = 20;
    this.selected = [];
    onInit(this, (init = {}) => this.setSelected(init.selected || []));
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
    this.setData({ selectedMap });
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
  onAct(e) {
    const item = this.data.list[e.currentTarget.dataset.i];
    if (this.data.selectedMap[item.id]) this.onAdded(e); else this.onAdd(e);
  },
  onAdd(e) {
    const item = this.data.list[e.currentTarget.dataset.i].raw;
    const list = this.selected.concat([item]);
    this.setSelected(list);
    const ch = this.channel();
    if (ch && ch.emit) ch.emit('selectChange', { list, item });
  },
  onAdded(e) {
    const item = this.data.list[e.currentTarget.dataset.i].raw;
    const k = this.data.kindName;
    wx.showActionSheet({
      alertText: `移除后，该${k}将不会展示`,
      itemList: [`移除${k}`],
      success: () => {
        const list = this.selected.filter((i) => i.id !== item.id);
        this.setSelected(list);
        const ch = this.channel();
        if (ch && ch.emit) ch.emit('selectRemove', { list, item });
      },
    });
  },
});
