/**
 * 计划表单（原 src/subpages/task/plan-addAndEdit）：计划 / 设置 两页签
 * 重构：开始日期不限；保存合并 metadata；先校验再取负责人
 * 负责人：原 StaffSelector 通讯录（成员 + 部门）/ 全部；人数按 count_expect_send 预估（D23 suiteId）；
 * 原战区 / 分组标签两项选了也不进 members、人数为 0 提交不了（老版缺陷）→ 不提供
 */
const svc = require('../../../services/task');
const types = require('../utils/types');
const C = require('../utils/consts');
const ICONS = require('../../../utils/task-icons');
const { openPage, onInit } = require('../../../utils/nav');
const { toast, formatDate, stripHtml } = require('../../../utils/util');
const { getSellerInfo } = require('../../../utils/seller');
const { login } = require('../../../utils/login');

Page({
  data: {
    navTitle: '创建计划', navH: 0,
    current: 0, tabs: ['计划', '设置'], isEdit: false, typeFixed: false,
    form: { name: '', icon: C.DEFAULT_PLAN_ICON, description: '', cover: [], type: '', startDate: '', startTime: '', endDate: '', endTime: '', tags: [] },
    planTypes: [], typeIdx: -1, catalogs: [{ id: 'default', name: '默认分组' }], catalogIdx: 0,
    staffCount: 0, tagsText: '', icons: ICONS, iconShow: false, saving: false,
  },
  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  onLoad(q) {
    this.q = q;
    this.staff = [];
    this.departments = [];
    this.plan = null;
    const type = q.type ? decodeURIComponent(q.type) : '';
    this.setData({ 'form.type': type, typeFixed: type === 'PLAN_T35' });
    onInit(this, (item) => {
      // 类型选择页交出的自定义类型：带图标
      if (item && item.body && !this.q.id) {
        const logo = (JSON.parse(item.body || '{}') || {}).logo;
        if (logo) this.setData({ 'form.icon': logo });
      }
    });
    this.loadOptions(type);
    if (q.id) this.load(q.id);
  },
  async loadOptions(type) {
    const [cats, custom] = await Promise.all([
      svc.catalogs.all('PLAN', { silent: true }).then((r) => r.data || []).catch(() => []),
      svc.customTypes('PLAN_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('PLAN', r.data)).catch(() => []),
    ]);
    const planTypes = types.PLAN_PICK.concat(custom.map((c) => ({ name: c.name, type: c.type })));
    const catalogs = [{ id: 'default', name: '默认分组' }].concat(cats.map((c) => ({ id: c.id, name: c.name })));
    const selected = this.data.catalogs[this.data.catalogIdx];
    if (selected && !catalogs.some((entry) => entry.id === selected.id)) catalogs.push(selected);
    const t = this.data.form.type || type;
    this.setData({
      planTypes, catalogs,
      typeIdx: planTypes.findIndex((p) => p.type === t),
      catalogIdx: Math.max(0, catalogs.findIndex((entry) => entry.id === selected.id)),
    });
  },
  async load(id) {
    const p = (await svc.plans.get(id)).data || {};
    this.plan = p;
    this.catalogId = ((p.catalogs || [])[0] || {}).id || 'default';
    if (!this.data.catalogs.some((entry) => entry.id === this.catalogId)) {
      this.setData({ catalogs: this.data.catalogs.concat(p.catalogs[0]) });
    }
    this.staff = (p.members || []).map((m) => ({ ...m, id: m.eid || m.id }));
    this.departments = p.departments || [];
    const md = p.metadata || {};
    // 简介可能是富文本（PC 端编辑）：输入框里显示纯文本；未改动时保存原值，不丢格式
    this.origDesc = p.description || '';
    this.plainDesc = stripHtml(this.origDesc);
    this.setData({
      isEdit: true,
      typeFixed: p.type === 'PLAN_T35',
      form: {
        name: p.name || '', icon: md.icon || C.DEFAULT_PLAN_ICON, description: this.plainDesc, cover: md.cover ? [md.cover] : [], type: p.type || '',
        startDate: p.startTime ? formatDate(p.startTime, 'YYYY-MM-DD') : '', startTime: p.startTime ? formatDate(p.startTime, 'HH:mm') : '',
        endDate: p.endTime ? formatDate(p.endTime, 'YYYY-MM-DD') : '', endTime: p.endTime ? formatDate(p.endTime, 'HH:mm') : '',
        tags: p.tags || [],
      },
      staffCount: this.staff.length + this.departments.length,
      tagsText: (p.tags || []).map((t) => t.name).join('、'),
      catalogIdx: Math.max(0, this.data.catalogs.findIndex((c) => c.id === this.catalogId)),
      typeIdx: this.data.planTypes.findIndex((x) => x.type === p.type),
    });
    this.setData({ navTitle: '编辑计划' });
    this.countStaff();
  },
  onTab(e) { this.setData({ current: e.detail.index }); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value }); },
  openIcons() { this.setData({ iconShow: true }); },
  closeIcons() { this.setData({ iconShow: false }); },
  onIcon(e) { this.setData({ 'form.icon': e.currentTarget.dataset.url, iconShow: false }); },
  onType(e) { const i = Number(e.detail.value); this.setData({ typeIdx: i, 'form.type': this.data.planTypes[i].type }); },
  onTypeFixed() { toast('该计划类型不可修改'); },
  onCatalog(e) { this.setData({ catalogIdx: Number(e.detail.value) }); },
  async onStaff() {
    const value = { staffList: this.staff, execStaffs: this.staff, departments: this.departments };
    const r = await openPage('/compon/staff-picker/index?variant=exec', { value, range: ['departments', 'all'] }).catch(() => null);
    if (!r) return;
    this.staff = r.execStaffs || r.staffList || [];
    this.departments = r.departments || [];
    this.countStaff();
  },
  /** 原 getUserLength：GET count_expect_send（部门 + 成员）预估人数，失败回退已选人数 */
  async countStaff() {
    const seq = (this.countSeq = (this.countSeq || 0) + 1);
    const fallback = this.staff.length + this.departments.length;
    if (!fallback) { this.setData({ staffCount: 0 }); return; }
    let n = fallback;
    try {
      const r = await svc.countExpectSend({
        wxDepartmentIds: this.departments.map((d) => d.eid).filter(Boolean).join(','),
        wxUserIds: this.staff.map((s) => s.id).join(','),
      });
      n = Number(r && r.data) || fallback;
    } catch (e) { /* 静默：保留已选数 */ }
    if (seq === this.countSeq) this.setData({ staffCount: n });
  },
  async onTags() {
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=PLAN_TAG&title=' + encodeURIComponent('计划标签'), { selected: this.data.form.tags }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'PLAN_TAG' } }));
    this.setData({ 'form.tags': tags, tagsText: tags.map((t) => t.name).join('、') });
  },
  ts(date, time) {
    if (!date) return 0;
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '00:00').split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0).getTime();
  },
  onCancel() { wx.navigateBack(); },
  async onSubmit() {
    if (this.data.saving) return;
    const { form } = this.data;
    if (!form.name.trim()) { toast('请输入计划名称'); return; }
    if (!this.staff.length && !this.departments.length) { toast('请选择计划负责人'); return; }
    if (!form.startDate) { toast('请选择开始日期'); return; }
    if (!form.startTime) { toast('请选择开始时间'); return; }
    if (!form.cover.length) { toast('请上传封面图'); return; }
    if (!form.endDate) { toast('请选择结束日期'); return; }
    if (!form.endTime) { toast('请选择结束时间'); return; }
    const start = this.ts(form.startDate, form.startTime);
    const end = this.ts(form.endDate, form.endTime);
    if (end < start) { toast('结束时间不能早于开始时间'); return; }
    this.setData({ saving: true });
    try {
      const [session, seller] = await Promise.all([login(), getSellerInfo()]);
      const user = (session.account && session.account.user) || session.user || {};
      const base = this.plan || {};
      const md = { ...(base.metadata || {}), icon: form.icon, cover: form.cover[0] };
      if (this.q.planType && this.q.planId) { md.planType = this.q.planType; md.planId = this.q.planId; }
      const body = {
        ...base,
        name: form.name.trim(),
        description: this.origDesc && form.description === this.plainDesc ? this.origDesc : form.description,
        type: form.type,
        startTime: start,
        endTime: end,
        catalogs: [this.data.catalogs[this.data.catalogIdx]],
        tags: form.tags,
        staffPosition: base.staffPosition || ['ADMIN', 'WAITER', 'HR', 'MANAGER'],
        owner: base.owner || { ...user, nickName: user.realName || user.nickName },
        seller: base.seller || { id: seller.id, name: seller.name, type: 'VINCI_UC_USER', metadata: {} },
        sellerId: seller.id,
        metadata: md, // 合并原 metadata，不覆盖
        members: this.staff.map((s) => ({ eid: s.id, name: s.name })),
        departments: this.departments, // 原 ...formData 带上 StaffSelector 的部门
      };
      if (base.id) await svc.plans.update(body); else await svc.plans.create(body);
      toast('操作成功', 'success');
      setTimeout(() => {
        if (!base.id && this.q.from === 'index') wx.redirectTo({ url: '/subpages/task/plan-list/index' });
        else wx.navigateBack();
      }, 500);
    } catch (e) { this.setData({ saving: false }); }
  },
});
