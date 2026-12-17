/**
 * 类型预览 / 编辑（合并 src/compon/add/template-preview 与 src/compon/add/template-tool）
 * mode=view：头部 + 类型 / 规则页签只读 + 删除（先确认）+ 编辑；只收 id 自己 GET contents/{id}（预置类型由 init.preset 给整对象）
 * mode=edit：基本信息 + 控件配置；保存后 emit saved 立即返回（原「规则」空壳页签编辑态不显示）
 * 打开方：wx.navigateTo({url, events:{saved}}) 并 emit init {preset, basicForm, ruleForm, extraGroups}
 */
const { onInit, openPage } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');
const svc = require('../../services/common');
const { parseJSON, withQuery } = require('../_lib/util');
const { ICONS, CONTROLS, newForm } = require('./controls');
const taskTemplate = require('./task-template');

const DEFAULT_LOGO = 'https://fdev.cdn.bcebos.com/20220307/91ab7777fbc34083957088b681306a98.png';
const RULE_ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E7%BB%84%E7%BB%87%E6%9E%B6%E6%9E%84.svg';

Page({
  data: {
    navTitle: '类型',
    mode: 'view',
    state: 'loading',
    form: {},
    tab: 0,
    basicForm: [],
    ruleForm: [],
    canEdit: false,
    // edit
    catalogs: [],
    catalogIdx: -1,
    inspectionTitle: '',
    iconPop: false,
    ctrlPop: false,
    icons: ICONS,
    controls: CONTROLS,
    saving: false,
    defaultLogo: DEFAULT_LOGO,
    ruleIcon: RULE_ICON,
  },

  onLoad(q) {
    const mode = q.mode === 'edit' ? 'edit' : 'view';
    this.id = q.id || '';
    this.type = q.type || '';
    const label = this.type === 'TASK_TEMPLATE' ? '任务模板' : '类型';
    const navTitle = mode === 'edit' ? (this.id ? '编辑' : '添加') + label : `${label}详情`;
    this.setData({ mode, navTitle });
    this.init = {};
    let started = false;
    onInit(this, (init = {}) => {
      this.init = init;
      this.setData({ basicForm: init.basicForm || [], ruleForm: init.ruleForm || [] });
      // 预置类型只能经 init 拿到
      if (started && init.preset) this.load();
    });
    started = true;
    return this.load();
  },

  onPullDownRefresh() { this.load(); },
  onUnload() { clearTimeout(this.missTimer); },

  async load() {
    const preset = this.init.preset;
    try {
      let form;
      if (preset) {
        form = { ...preset };
      } else if (this.id) {
        this.setData({ state: this.data.form.id ? 'ready' : 'loading' });
        form = (await svc.getContent(this.id)).data || {};
        if (this.type === 'TASK_TEMPLATE' && (form.id !== this.id || form.type !== this.type)) {
          this.setData({ state: 'missing' });
          return;
        }
      } else if (this.data.mode === 'edit') {
        form = newForm(this.type);
      } else {
        // 预览页无 id 且预置对象尚未送达：等 init；迟迟不到（直接打开 / 参数缺失）则提示，不无限转圈
        clearTimeout(this.missTimer);
        this.missTimer = setTimeout(() => {
          if (!this.init.preset && this.data.state === 'loading') this.setData({ state: 'missing' });
        }, 1500);
        return;
      }
      form.body = parseJSON(form.body, {}) || {};
      form.body.control_list = form.body.control_list || [];
      form.metadata = form.metadata || {};
      const task = form.type === 'TASK_TEMPLATE' ? taskTemplate.prepare(form) : {};
      if (!this.type) this.type = form.type;
      this.setData({
        ...task,
        form,
        state: 'ready',
        canEdit: !!form.id && !form.disabled && !preset,
        inspectionTitle: parseJSON(form.metadata.inspectionTemplate, {}).title || '',
      });
      if (this.data.mode === 'edit') this.loadCatalogs();
    } catch (e) {
      this.setData({ state: 'error' });
    } finally { wx.stopPullDownRefresh(); }
  },

  /** 通知打开方刷新（不返回） */
  notifySaved() {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('saved');
  },

  /* ================= view ================= */
  onTab(e) { this.setData({ tab: e.detail.index }); },
  onMore() {
    wx.showActionSheet({
      itemList: ['删除'],
      itemColor: '#ff3c32',
      success: () => this.onDelete(),
    });
  },
  async onDelete() {
    const { form } = this.data;
    if (!(await confirm(`确定要删除类型「${form.title || ''}」吗？`))) return;
    wx.showLoading({ title: '删除中', mask: true });
    try {
      await svc.updateContent({ ...form, body: JSON.stringify(form.body), status: 'TRASHED' });
      wx.hideLoading();
      toast('删除成功', 'success');
      this.notifySaved();
      wx.navigateBack();
    } catch (e) { wx.hideLoading(); }
  },
  onEdit() {
    if (!this.data.canEdit) return;
    wx.navigateTo({
      url: withQuery('/compon/type-form/index', { mode: 'edit', id: this.data.form.id, type: this.type }),
      events: { saved: () => { this.load(); this.notifySaved(); } },
      success: (res) => { if (res.eventChannel) res.eventChannel.emit('init', { extraGroups: this.init.extraGroups }); },
    });
  },
  onBack() { wx.navigateBack(); },

  /* ================= edit ================= */
  async loadCatalogs() {
    const request = this.catalogRequest = {};
    try {
      const isTask = this.type === 'TASK_TEMPLATE';
      const selected = isTask && this.data.taskTypes[this.data.taskIndex];
      const { data } = await svc.allCatalogs(selected ? selected.type : this.type);
      if (this.catalogRequest !== request) return;
      const catalogs = (data || []).slice();
      const fallback = isTask ? taskTemplate.uncategorized : { name: '未分类', id: 'default' };
      if (!catalogs.some((item) => item.id === fallback.id)) catalogs.push(fallback);
      const cur = (this.data.form.catalogs || [])[0];
      if (isTask && cur && !catalogs.some((item) => item.id === cur.id)) catalogs.push(cur);
      this.setData({ catalogs, catalogIdx: cur ? catalogs.findIndex((i) => i.id === cur.id) : -1 });
    } catch (e) { /* 请求层已提示 */ }
  },
  onTitle(e) { this.setData({ 'form.title': e.detail.value }); },
  onTaskType(e) {
    const taskIndex = Number(e.detail.value);
    if (taskIndex === this.data.taskIndex) return;
    this.setData({ taskIndex, catalogs: [], catalogIdx: -1, 'form.catalogs': [taskTemplate.uncategorized] });
    this.loadCatalogs();
  },
  onTaskRule(e) {
    const key = e.currentTarget.dataset.key;
    this.setData({ [`taskRules.${key}`]: e.detail.value });
  },
  onIconPop() { this.setData({ iconPop: true }); },
  onIconClose() { this.setData({ iconPop: false }); },
  onIcon(e) { this.setData({ 'form.body.logo': this.data.icons[e.currentTarget.dataset.i], iconPop: false }); },
  onCatalog(e) {
    const idx = Number(e.detail.value);
    const c = this.data.catalogs[idx];
    if (!c) return;
    this.setData({ catalogIdx: idx, 'form.catalogs': [{ id: c.id, name: c.name, metadata: c.metadata || {} }] });
  },
  /** 巡检模板（设备节点的巡检模板列表，选择模式） */
  async onInspection() {
    const cur = parseJSON(this.data.form.metadata.inspectionTemplate, {});
    const r = await openPage(withQuery('/subpages/equipment/inspection-template-list/index', { choose: 'true', checkItemId: cur.id || '' }), { selected: cur.id ? [cur] : [] }).catch(() => null);
    if (!r) return;
    this.setData({ 'form.metadata.inspectionTemplate': JSON.stringify(r), inspectionTitle: r.title || '' });
  },
  onCtrlName(e) { this.setData({ [`form.body.control_list[${e.currentTarget.dataset.i}].name`]: e.detail.value }); },
  onCtrlOp(e) {
    const { i, op } = e.currentTarget.dataset;
    const list = this.data.form.body.control_list.slice();
    const n = Number(i);
    if (op === 'up' && n > 0) [list[n - 1], list[n]] = [list[n], list[n - 1]];
    else if (op === 'down' && n < list.length - 1) [list[n + 1], list[n]] = [list[n], list[n + 1]];
    else if (op === 'del') {
      if (list.length === 1) { toast('至少保留一项'); return; }
      list.splice(n, 1);
    } else return;
    this.setData({ 'form.body.control_list': list });
  },
  onCtrlSetting() { toast('该功能开发中'); },
  onAddCtrl() {
    if (this.data.form.body.control_list.some((i) => !i.name)) { toast('请输入控件标题'); return; }
    this.setData({ ctrlPop: true });
  },
  onCtrlClose() { this.setData({ ctrlPop: false }); },
  onPickCtrl(e) {
    const item = CONTROLS[e.currentTarget.dataset.i];
    if (item.disabled) { toast('功能待开放'); return; }
    const list = this.data.form.body.control_list;
    const add = { ...item, title: `item${list.length}` };
    delete add.disabled;
    this.setData({ 'form.body.control_list': list.concat([add]), ctrlPop: false });
  },

  async onSave() {
    if (this.data.saving) return;
    const form = JSON.parse(JSON.stringify(this.data.form));
    const isTask = form.type === 'TASK_TEMPLATE';
    if (!String(form.title || '').trim()) { toast(isTask ? '请输入模板名称' : '请输入类型名称'); return; }
    if (!form.body.logo) { toast('请选择类型图标'); return; }
    if (form.type === 'EQUIPMENT_TEMPLATE_TYPE' && !form.metadata.inspectionTemplate) { toast('请选择巡检模板'); return; }
    if (!isTask && form.body.control_list.some((i) => !i.name)) { toast('请输入控件标题'); return; }
    if (isTask) {
      const error = taskTemplate.sync(form, this.data);
      if (error) { toast(error); return; }
    }
    form.body = JSON.stringify(form.body);
    this.setData({ saving: true });
    try {
      if (form.id) await svc.updateContent(form); else await svc.addContent(form);
      toast(form.id ? '修改成功' : '创建成功', 'success');
      this.notifySaved();
      wx.navigateBack();
    } catch (e) {
      this.setData({ saving: false });
    }
  },
});
