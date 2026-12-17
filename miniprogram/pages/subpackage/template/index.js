/**
 * 模板（合并 pages/subpackage/template/template-list 与 template-manage-list）
 * mode=pick：平台模板宫格 → 跳调用方编辑页（url 中 preview 换 edit，带 templateId / type）
 * mode=manage：企业已有模板按分类分组，触底分页；从编辑页回传 saved 再刷新
 * 参数：type、url（编辑页，encodeURIComponent）、title（pick 标题，缺省「添加模板」）
 */
const pagedList = require('../../../behaviors/paged-list');
const { openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const svc = require('../../../services/app');
const PLATFORM = require('./platform');

const DEFAULT_ICON = 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg';
const TASK_TEMPLATE_EDITOR = '/compon/type-form/index?mode=edit&type=TASK_TEMPLATE';

function withQuery(url, params) {
  const qs = Object.keys(params).filter((k) => params[k] !== undefined && params[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&');
  return qs ? url + (url.includes('?') ? '&' : '?') + qs : url;
}

Page({
  behaviors: [pagedList],
  data: { mode: 'pick', platform: [], groups: [], defaultIcon: DEFAULT_ICON },

  onLoad(q) {
    const mode = q.mode === 'manage' ? 'manage' : 'pick';
    this.type = q.type || '';
    this.url = q.url ? decodeURIComponent(q.url) : '';
    this.setData({ mode });
    if (mode === 'pick') {
      wx.setNavigationBarTitle({ title: q.title ? decodeURIComponent(q.title) : '添加模板' });
      this.setData({ platform: PLATFORM[this.type] || [] });
    } else {
      wx.setNavigationBarTitle({ title: '模板管理' });
      this.reload().then(() => this.build());
    }
  },
  onPullDownRefresh() {
    if (this.data.mode === 'manage') this.reload().then(() => this.build());
    else wx.stopPullDownRefresh();
  },
  onReachBottom() { if (this.data.mode === 'manage') this.loadMore().then(() => this.build()); },
  fetchPage({ pageNum, pageSize }) { return svc.listTemplates({ pageNum, pageSize, type: this.type }); },
  refresh() { this.reload().then(() => this.build()); },

  /** 按分类分组；无分类归「未分类」 */
  build() {
    const groups = [];
    this.data.list.forEach((it) => {
      const c = (it.catalogs || [])[0] || {};
      const id = c.id || 'default';
      let g = groups.find((x) => x.id === id);
      if (!g) { g = { id, name: c.name || '未分类', items: [] }; groups.push(g); }
      const meta = it.metadata || {};
      g.items.push({ id: it.id, title: it.title || '未命名', icon: meta.iconUrl || DEFAULT_ICON, mtype: meta.type || '' });
    });
    this.setData({ groups });
  },

  /* ---------- pick ---------- */
  onPick(e) {
    const { g, i } = e.currentTarget.dataset;
    const item = this.data.platform[g].children[i];
    let target = '';
    if (this.url) target = withQuery(this.url.replace('preview', 'edit'), { templateId: item.id, type: item.type });
    else if (item.url) target = item.url;
    if (!target) { toast('未配置路径信息'); return; }
    // 编辑页保存后回传 saved：转告打开方（模板管理）并返回
    openPage(target, undefined, 'saved').then((data) => {
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', data);
      wx.navigateBack();
    }).catch(() => {});
  },

  /* ---------- manage ---------- */
  onAdd() {
    const url = this.type === 'TASK_TEMPLATE'
      ? TASK_TEMPLATE_EDITOR
      : withQuery('/pages/subpackage/template/index', { mode: 'pick', type: this.type, url: this.url });
    openPage(url, undefined, 'saved').then(() => this.refresh()).catch(() => {});
  },
  onItem(e) {
    const { g, i } = e.currentTarget.dataset;
    const it = this.data.groups[g].items[i];
    let url;
    if (this.type === 'TASK_TEMPLATE') {
      if (!it.id) { toast('未找到该模板'); return; }
      url = withQuery(TASK_TEMPLATE_EDITOR, { id: it.id });
    } else {
      if (!this.url) { toast('未配置路径信息'); return; }
      url = withQuery(this.url, { id: it.id, type: it.mtype });
    }
    openPage(url, undefined, 'saved').then(() => this.refresh()).catch(() => {});
  },
});
