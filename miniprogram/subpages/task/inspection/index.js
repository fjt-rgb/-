/** 巡检任务表单（原 src/subpages/task/inspection + basic-information）：名称、描述、截止、负责人、巡检内容项 */
const svc = require('../../../services/task');
const openCreated = require('../utils/open-created');
const codec = require('../utils/codec');
const types = require('../utils/types');
const pools = require('../utils/pools');
const C = require('../utils/consts');
const { openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffInfo, getSellerInfo } = require('../../../utils/seller');

const SCOPE_KEYS = ['staffList', 'execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops', 'targetType'];

Page({
  data: {
    navTitle: '创建巡检任务',
    // 多行占位（原写 &#10; 在小程序里会原样显示）
    descPh: '任务描述：\n例：拍摄要求:如实拍摄门店物料\n时间:4.25~5.6',
    isEdit: false,
    form: { name: '', description: '', endTime: 0, startTime: 0, remind: 0, repeat: 0, fields: [] },
    staffText: '请选择',
    fieldsText: '',
    saving: false,
  },
  onLoad(q) {
    this.editId = q.id || '';
    this.setData({ isEdit: !!this.editId, loadState: this.editId ? 'loading' : 'ready' });
    this.type = q.type ? decodeURIComponent(q.type) : 'TASK_TYPE_WX_INSPECTION';
    this.from = q.from || '';
    this.task = null;
    this.scope = null;
    this.media = codec.initMedia();
    this.setData({ navTitle: q.id ? '编辑巡检任务' : '创建巡检任务' });
    if (this.editId) this.load();
    else this.setData({ 'form.fields': pools.defaults(this.type), fieldsText: pools.defaults(this.type).map((i) => i.title).join('/') });
  },
  async load() {
    if (!this.editId || this.loadingTask) return;
    this.loadingTask = true;
    this.setData({ loadState: 'loading' });
    try {
      const { data: task } = await svc.tasks.get(this.editId, { silent: true });
      if (!task || task.id !== this.editId) {
        this.setData({ loadState: 'error' });
        return;
      }
      this.applyTask(task);
      this.setData({ loadState: 'ready' });
    } catch (error) {
      this.setData({ loadState: 'error' });
    } finally {
      this.loadingTask = false;
    }
  },
  applyTask(t) {
    this.task = t;
    this.type = t.type || this.type;
    this.media = t.media && t.media.length ? t.media : codec.initMedia();
    const d = codec.decode(t);
    const reminder = t.notifyTime == null || t.notifyTime === ''
      ? C.REMIND.indexOf((t.metadata || {}).remind)
      : C.REMIND_MIN.indexOf(Number(t.notifyTime));
    this.applyScope({ staffList: t.execStaffs, execStaffs: t.execStaffs, departments: t.departments, sellerDefinedTagList: d.sellerDefinedTagList, groupTagList: d.groupTagList, shops: t.shops, targetType: t.targetType });
    this.setData({
      isEdit: true,
      form: { name: t.name || '', description: codec.mediaDoc(this.media), endTime: t.endTime || 0, startTime: t.startTime || 0, remind: Math.max(0, reminder), repeat: Number(t.fixRateType) || 0, fields: d.registrationForm || [] },
      fieldsText: (d.registrationForm || []).map((i) => i.title).join('/'),
    });
  },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onTime(e) { const { endTime, startTime, remind, repeat } = e.detail; this.setData({ 'form.endTime': endTime || 0, 'form.startTime': startTime || 0, 'form.remind': remind || 0, 'form.repeat': repeat || 0 }); },
  async onStaff() {
    // 原 StaffSelector 浮层只有 全部 / 组织架构 / 战区标签 / 分组标签，无门店执行方式
    const r = await openPage('/compon/staff-picker/index?variant=exec', { value: this.scope || {}, range: ['all', 'departments', 'definedTag', 'groupTag'] }).catch(() => null);
    if (r) this.applyScope(r);
  },
  applyScope(r) {
    const s = {};
    SCOPE_KEYS.forEach((k) => { s[k] = (r && r[k]) || (k === 'targetType' ? 'STAFF' : []); });
    if (!s.execStaffs.length && s.staffList.length) s.execStaffs = s.staffList;
    this.scope = s;
    const key = JSON.stringify(s);
    if (key === this.scopeKey) return;
    this.scopeKey = key;
    this.count();
  },
  /** 负责人人数：原 count_expect_send（企微 suiteId，D23），范围变化才重算；失败回落已选员工数 */
  async count() {
    const s = this.scope;
    if (!this.hasStaff()) { this.setData({ staffText: '请选择' }); return; }
    let n = 0;
    try {
      const r = await svc.countExpectSend({
        wxTagIds: s.sellerDefinedTagList.concat(s.groupTagList).map((i) => i.id).join(','),
        wxDepartmentIds: s.departments.map((i) => i.eid).filter(Boolean).join(','),
        wxUserIds: s.execStaffs.map((i) => i.id).join(','),
      });
      n = Number(r.data) || 0;
    } catch (e) { n = s.execStaffs.length; }
    this.setData({ staffText: n ? `${n}位员工` : '请选择' });
  },
  hasStaff() {
    const s = this.scope || {};
    return ['execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops'].some((k) => (s[k] || []).length);
  },
  async onFields() {
    const r = await openPage('/subpages/task/form-field-setting/index?scene=inspection', { selected: this.data.form.fields, pool: pools.pool(this.type) }, 'fieldsChange').catch(() => null);
    if (r) this.setData({ 'form.fields': r.list || [], fieldsText: (r.list || []).map((i) => i.title).join('/') });
  },
  onCancel() { wx.navigateBack(); },
  async onSubmit() {
    if (this.editId && this.data.loadState !== 'ready') return;
    if (this.data.saving) return;
    if (this.retryOpen) return this.retryOpen();
    const { form } = this.data;
    if (!form.name.trim()) { toast('请输入任务名称'); return; }
    if (!form.endTime || form.endTime < C.todayStart()) { toast('任务截止时间不能小于当前时间'); return; }
    if (!this.hasStaff()) { toast('请选择任务负责人'); return; } // 原页面负责人为空可提交
    this.setData({ saving: true });
    try {
      const s = this.scope;
      const tagIds = s.sellerDefinedTagList.concat(s.groupTagList).map((i) => i.id);
      const base = this.task || {};
      const body = codec.pick({
        ...base,
        name: form.name.trim(),
        type: this.type,
        startTime: form.startTime || base.startTime || new Date().setHours(0, 0, 0, 0),
        endTime: form.endTime,
        notifyTime: C.REMIND_MIN[form.remind] || 0,
        fixRateType: form.repeat,
        media: codec.setMedia(this.media, 'doc', form.description),
        execStaffs: s.execStaffs, departments: s.departments, shops: s.shops, targetType: s.targetType,
        metadata: {
          ...(base.metadata || {}),
          remind: C.REMIND[form.remind] || '',
          registration_form: JSON.stringify(form.fields),
          groupTagList: JSON.stringify(s.groupTagList),
          sellerDefinedTagList: JSON.stringify(s.sellerDefinedTagList),
          shopQo: JSON.stringify({ wxTagIds: tagIds, execQuery: !!tagIds.length }),
        },
      });
      if (this.editId) {
        await svc.tasks.update({ ...body, id: this.editId });
        toast('编辑成功', 'success');
      } else {
        const [seller, staff] = await Promise.all([getSellerInfo(), getStaffInfo()]);
        body.seller = { id: seller.id, name: seller.name, logo: seller.logo };
        body.owner = staff;
        const res = await svc.tasks.create(body);
        return openCreated(this, svc.tasks, res && res.data && res.data.id, () => {
          toast('创建成功', 'success');
          setTimeout(() => types.backAfterSave(this.from, this.type), 600);
        });
      }
      setTimeout(() => types.backAfterSave(this.from, this.type), 600);
    } catch (e) { this.setData({ saving: false }); }
  },
});
