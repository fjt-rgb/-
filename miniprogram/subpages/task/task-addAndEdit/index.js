/**
 * 通用任务表单（原 src/subpages/task/task-addAndEdit）：企微 / 项目 / 自定义类型的新建、编辑、子任务
 * 路由：type id from taskParentId planId stage_name；「设置」Tab 并入可折叠「更多设置」
 */
const svc = require('../../../services/task');
const openCreated = require('../utils/open-created');
const types = require('../utils/types');
const codec = require('../utils/codec');
const C = require('../utils/consts');
const { openPage, onInit } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffInfo, getSellerInfo } = require('../../../utils/seller');

const SCOPE_KEYS = ['staffList', 'execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops', 'targetType'];

Page({
  data: {
    navTitle: '创建任务',
    // 多行占位（原写 &#10; 在小程序里会原样显示）
    descPh: '商家名称:企业名称(南坪万达店)\n时间:4.25~5.6\n拍摄要求:真人出镜+口播，视频30S以上。\n发布要求:三个月内不允许删除作品',
    isEdit: false,
    typeName: '',
    showContent: false,
    moments: false,
    form: {
      name: '', description: '', cover: [], endTime: 0, startTime: 0, remind: 0, repeat: 0,
      attachments: [{ msgtype: 'text', text: { content: '' } }], controlList: [],
      catalog: { id: 'default', name: '未分类' }, tags: [], priority: 'Middle', risk: 'Low',
    },
    scope: {},
    scopeCount: 0,
    scopeText: '请选择',
    moreOpen: false,
    catalogs: [],
    catalogIdx: 0,
    priorities: C.PRIORITY,
    priorityIdx: 1,
    risks: C.RISK,
    riskIdx: 0,
    priorityText: '中等',
    riskText: '无风险',
    tagsText: '',
    saving: false,
    loading: false,
  },

  onLoad(q) {
    this.q = { ...q, type: q.type ? decodeURIComponent(q.type) : '', stage_name: q.stage_name ? decodeURIComponent(q.stage_name) : '' };
    this.task = null;
    this.media = codec.initMedia();
    const type = this.q.type;
    this.setType(type);
    // 类型选择页经 init 交出类型详情（自定义类型带 control_list）
    onInit(this, (item) => {
      if (this.q.id || !item || !item.body) return;
      const body = codec.parse(item.body, {}) || {};
      if (body.control_list) this.setData({ 'form.controlList': body.control_list });
      if (item.title && !types.taskType(type)) this.setData({ typeName: item.title });
    });
    this.loadOptions();
    if (q.id) this.loadTask(q.id);
  },

  setType(type) {
    const t = types.taskType(type);
    const name = (t && t.name) || '';
    const isEdit = !!this.q.id;
    this.setData({
      isEdit,
      typeName: name,
      showContent: types.CONTENT_TYPES.includes(type),
      moments: type === 'TASK_TYPE_WX_MOMENTS',
    });
    this.setData({ navTitle: isEdit ? '编辑任务' : `创建${name}任务` });
  },

  /** 分组、优先级 / 风险级（C6：取自定义分级，无数据回退固定三档）、自定义类型 */
  async loadOptions() {
    const all = (type) => svc.catalogs.all(type, { silent: true }).then((r) => r.data || []).catch(() => []);
    const [cats, pr, rk, custom] = await Promise.all([
      all('TASK'), all('Task_PROIO_MANAGE'), all('Task_Risk_MANAGE'),
      svc.customTypes('TASK_TYPE_MANAGE', { silent: true }).then((r) => types.setCustom('TASK', r.data)).catch(() => []),
    ]);
    const catalogs = cats.map((c) => ({ id: c.id, name: c.name })).concat([{ id: 'default', name: '未分类' }]);
    const priorities = pr.length ? pr.map((c) => ({ id: c.id, name: c.name })) : C.PRIORITY;
    const risks = rk.length ? rk.map((c) => ({ id: c.id, name: c.name })) : C.RISK;
    this.setData({ catalogs, priorities, risks });
    const type = this.q.type;
    const ct = custom.find((c) => c.type === type);
    if (ct) {
      this.setType(type);
      if (!this.q.id && !this.data.form.controlList.length) this.setData({ 'form.controlList': ct.controlList || [] });
    }
    this.syncPickers();
  },
  /**
   * 值不在当前分级列表里（默认 Middle / Low、或分级已删）时不把第 0 项当成已选：
   * 显示名取 metadata 存的名称 → 固定三档名称 → 请选择，提交仍写原值（D25）
   */
  syncPickers() {
    const { form, catalogs, priorities, risks } = this.data;
    const pi = priorities.findIndex((p) => p.id === form.priority);
    const ri = risks.findIndex((p) => p.id === form.risk);
    const fixedName = (list, id) => (list.find((x) => x.id === id) || {}).name;
    this.setData({
      catalogIdx: Math.max(0, catalogs.findIndex((c) => c.id === form.catalog.id)),
      priorityIdx: Math.max(0, pi),
      riskIdx: Math.max(0, ri),
      priorityText: pi > -1 ? priorities[pi].name : (this.savedPriorityName || fixedName(C.PRIORITY, form.priority) || '请选择'),
      riskText: ri > -1 ? risks[ri].name : (this.savedRiskName || fixedName(C.RISK, form.risk) || '请选择'),
    });
  },

  async loadTask(id) {
    this.setData({ loading: true });
    try {
      const t = (await svc.tasks.get(id)).data || {};
      this.task = t;
      if (!this.q.type) { this.q.type = t.type; this.setType(t.type); }
      const d = codec.decode(t);
      const md = t.metadata || {};
      this.media = t.media && t.media.length ? t.media : codec.initMedia();
      const remind = C.REMIND.indexOf(md.remind);
      this.savedPriorityName = md.priorityName || '';
      this.savedRiskName = md.riskName || '';
      this.setData({
        form: {
          name: t.name || '',
          description: codec.mediaDoc(this.media),
          cover: Array.isArray(d.cover) ? d.cover : (d.cover ? [d.cover] : []),
          endTime: t.endTime || 0, startTime: t.startTime || 0, remind: remind > -1 ? remind : 0, repeat: t.fixRateType || 0,
          attachments: d.attachments, controlList: d.controlList || [],
          catalog: (t.catalogs || [])[0] || { id: 'default', name: '未分类' },
          tags: t.tags || [], priority: t.priority || 'Middle', risk: md.risk || 'Low',
        },
        tagsText: (t.tags || []).map((x) => x.name).join('、'),
      });
      this.setScope({
        staffList: t.execStaffs || [], execStaffs: t.execStaffs || [], departments: t.departments || [],
        sellerDefinedTagList: d.sellerDefinedTagList, groupTagList: d.groupTagList, shops: t.shops || codec.parse(md.shops, []), targetType: t.targetType,
      }, false);
      this.setData({ scopeCount: (t.execStaffs || []).length, scopeText: `共${(t.execStaffs || []).length}位员工` });
      this.syncPickers();
    } finally { this.setData({ loading: false }); }
  },

  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onCover(e) { this.setData({ 'form.cover': e.detail.value }); },
  onTime(e) {
    const { endTime, startTime, remind, repeat } = e.detail;
    this.setData({ 'form.endTime': endTime || 0, 'form.startTime': startTime || 0, 'form.remind': remind || 0, 'form.repeat': repeat || 0 });
  },
  onAttach(e) { this.setData({ 'form.attachments': e.detail.value }); },
  onControl(e) { this.setData({ [`form.controlList[${e.currentTarget.dataset.i}].value`]: e.detail.value }); },
  onControlImg(e) { this.setData({ [`form.controlList[${e.currentTarget.dataset.i}].value`]: e.detail.value[0] || '' }); },
  toggleMore() { this.setData({ moreOpen: !this.data.moreOpen }); },
  onCatalog(e) { const i = Number(e.detail.value); this.setData({ catalogIdx: i, 'form.catalog': this.data.catalogs[i] }); },
  onPriority(e) { const i = Number(e.detail.value); const p = this.data.priorities[i]; this.setData({ priorityIdx: i, 'form.priority': p.id, priorityText: p.name }); },
  onRisk(e) { const i = Number(e.detail.value); const r = this.data.risks[i]; this.setData({ riskIdx: i, 'form.risk': r.id, riskText: r.name }); },
  async onTags() {
    const r = await openPage('/compon/tag-picker/index?mode=flat&categoryCode=TASK_TAG&title=' + encodeURIComponent('关键词'), { selected: this.data.form.tags }).catch(() => null);
    if (!r) return;
    const tags = (r.list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'TASK_TAG' } }));
    this.setData({ 'form.tags': tags, tagsText: tags.map((t) => t.name).join('、') });
  },

  /** 执行方式：员工 / 门店；范围变化才重算人数 */
  async onScope() {
    const r = await openPage('/compon/staff-picker/index?variant=exec', { value: this.scope || {} }).catch(() => null);
    if (r) this.setScope(r, true);
  },
  setScope(r, recount) {
    const scope = {};
    SCOPE_KEYS.forEach((k) => { scope[k] = r[k] || (k === 'targetType' ? 'STAFF' : []); });
    if (!scope.execStaffs.length && scope.staffList.length) scope.execStaffs = scope.staffList;
    const key = JSON.stringify(scope);
    const changed = key !== this.scopeKey;
    this.scope = scope;
    this.scopeKey = key;
    if (recount && changed) this.count();
  },
  hasScope() {
    const s = this.scope || {};
    return ['execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops'].some((k) => (s[k] || []).length);
  },
  async count() {
    const s = this.scope;
    if (!this.hasScope()) { this.setData({ scopeCount: 0, scopeText: '请选择' }); return; }
    let n = 0;
    try {
      if (s.shops.length) {
        const seller = await getSellerInfo();
        const r = await svc.tasks.userStat({
          ...s, name: 'ok', endTime: 1, seller: { id: seller.id, name: seller.name },
          metadata: { shopQo: JSON.stringify({ ids: s.shops.map((i) => i.id), execQuery: true }) },
        });
        n = Number(r.data) || 0;
      } else {
        const r = await svc.countExpectSend({
          wxTagIds: s.sellerDefinedTagList.concat(s.groupTagList).map((i) => i.id).join(','),
          wxDepartmentIds: s.departments.map((i) => i.eid).filter(Boolean).join(','),
          wxUserIds: s.execStaffs.map((i) => i.id).join(','),
        });
        n = Number(r.data) || 0;
      }
    } catch (e) { n = s.execStaffs.length; }
    this.setData({ scopeCount: n, scopeText: `共${n}位员工` });
  },

  validate() {
    const { form } = this.data;
    if (!form.name.trim()) return '请输入任务名称';
    if (!form.endTime) return '请选择任务截止时间';
    if (form.endTime < C.todayStart()) return '任务截止时间不能早于今天';
    if (!this.hasScope()) return '请选择任务执行方式';
    return '';
  },

  onCancel() { wx.navigateBack(); },
  async onSubmit() {
    if (this.data.saving) return;
    if (this.retryOpen) return this.retryOpen();
    const msg = this.validate();
    if (msg) { toast(msg); return; }
    this.setData({ saving: true });
    try {
      const { form } = this.data;
      const [staff, seller] = await Promise.all([getStaffInfo(), getSellerInfo()]);
      const s = this.scope;
      const tagIds = s.sellerDefinedTagList.concat(s.groupTagList).map((i) => i.id);
      const type = this.q.type;
      const base = this.task || {};
      const md = { ...(base.metadata || {}) };
      const attachments = form.attachments.map((a) => (a.msgtype === 'video' ? { ...a, video: { url: a.video.url } } : a));
      Object.assign(md, {
        attachments: JSON.stringify(attachments),
        remind: C.REMIND[form.remind] || '',
        isEndTime: true,
        requirements: md.requirements || JSON.stringify({ fans: 0, offer: '0', interval: '0', balance: '', commission_model: '0', fans_info: {} }),
        groupTagList: JSON.stringify(s.groupTagList),
        sellerDefinedTagList: JSON.stringify(s.sellerDefinedTagList),
        control_list: JSON.stringify(form.controlList || []),
        shops: JSON.stringify(s.shops.map((i) => ({ id: i.id, name: i.name }))),
        shopQo: JSON.stringify(s.shops.length ? { shopIds: s.shops.map((i) => i.id), execQuery: true } : { wxTagIds: tagIds, execQuery: !!tagIds.length }),
        cover: JSON.stringify(form.cover || []),
        isQW: 'yes',
        risk: form.risk,
        riskName: this.data.riskText === '请选择' ? '' : this.data.riskText,
        priorityName: this.data.priorityText === '请选择' ? '' : this.data.priorityText,
      });
      if (!md.task_mode) md.task_mode = 'DISTRIBUTE';
      if (type === 'TASK_TYPE_WX_MOMENTS') md.eventHandler = 'friendMomentHandler';
      let media = codec.setMedia(this.media, 'doc', form.description);
      if (form.cover && form.cover[0]) media = codec.setMedia(media, 'cover', form.cover[0]);
      const body = codec.pick({
        ...base,
        name: form.name.trim(),
        type,
        startTime: form.startTime || base.startTime || Date.now(),
        endTime: form.endTime,
        fixRateType: form.repeat,
        owner: base.owner || staff,
        seller: base.seller || { id: seller.id, name: seller.name, type: 'VINCI_UC_USER', metadata: {} },
        notifyTime: C.REMIND_MIN[form.remind] || 0,
        staffPosition: base.staffPosition || ['ADMIN', 'WAITER', 'HR', 'MANAGER'],
        catalogs: [form.catalog],
        tags: form.tags,
        priority: form.priority,
        media,
        execStaffs: s.execStaffs,
        departments: s.departments,
        shops: s.shops,
        targetType: s.targetType || 'STAFF',
        scoreRule: base.scoreRule || { type: '13', score: false, rule: '' },
        metadata: md,
      });
      const { id, taskParentId, planId, stage_name: stage, from } = this.q;
      let res;
      if (id) res = await svc.tasks.update({ ...body, id });
      else if (taskParentId) res = await svc.tasks.createSub(taskParentId, body);
      else res = await svc.tasks.create(body);
      const newId = id || (res && res.data && res.data.id);
      const complete = async () => {
        if (stage && stage !== '全部' && planId && newId) await svc.tasks.setPlanGroup(newId, planId, stage).catch(() => {});
        toast(id ? '编辑成功' : '创建成功', 'success');
        setTimeout(() => types.backAfterSave(from, type), 600);
      };
      return id ? complete() : openCreated(this, svc.tasks, newId, complete);
    } catch (e) {
      this.setData({ saving: false });
    }
  },
});
