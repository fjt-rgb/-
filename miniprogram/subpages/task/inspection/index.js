/** 巡检任务表单（原 src/subpages/task/inspection + basic-information）：名称、描述、截止、负责人、巡检内容项 */
const svc = require('../../../services/task');
const codec = require('../utils/codec');
const pools = require('../utils/pools');
const C = require('../utils/consts');
const { openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { getStaffInfo, getSellerInfo } = require('../../../utils/seller');

const SCOPE_KEYS = ['staffList', 'execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops', 'targetType'];

Page({
  data: {
    // 多行占位（原写 &#10; 在小程序里会原样显示）
    descPh: '任务描述：\n例：拍摄要求:如实拍摄门店物料\n时间:4.25~5.6',
    isEdit: false,
    form: { name: '', description: '', endTime: 0, startTime: 0, remind: 0, repeat: 0, fields: [] },
    staffText: '请选择',
    saving: false,
  },
  onLoad(q) {
    this.type = q.type ? decodeURIComponent(q.type) : 'TASK_TYPE_WX_INSPECTION';
    this.from = q.from || '';
    this.task = null;
    this.scope = null;
    this.media = codec.initMedia();
    wx.setNavigationBarTitle({ title: q.id ? '编辑巡检任务' : '创建巡检任务' });
    if (q.id) this.load(q.id);
    else this.setData({ 'form.fields': pools.defaults(this.type) });
  },
  async load(id) {
    const t = (await svc.tasks.get(id)).data || {};
    this.task = t;
    this.type = t.type || this.type;
    this.media = t.media && t.media.length ? t.media : codec.initMedia();
    const d = codec.decode(t);
    this.applyScope({ staffList: t.execStaffs, execStaffs: t.execStaffs, departments: t.departments, sellerDefinedTagList: d.sellerDefinedTagList, groupTagList: d.groupTagList, shops: t.shops, targetType: t.targetType });
    this.setData({
      isEdit: true,
      form: { name: t.name || '', description: codec.mediaDoc(this.media), endTime: t.endTime || 0, startTime: t.startTime || 0, remind: 0, repeat: 0, fields: d.registrationForm || [] },
    });
  },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.k}`]: e.detail.value }); },
  onTime(e) { const { endTime, startTime, remind, repeat } = e.detail; this.setData({ 'form.endTime': endTime || 0, 'form.startTime': startTime || 0, 'form.remind': remind || 0, 'form.repeat': repeat || 0 }); },
  async onStaff() {
    const r = await openPage('/compon/staff-picker/index?variant=exec', { value: this.scope || {} }).catch(() => null);
    if (r) this.applyScope(r);
  },
  applyScope(r) {
    const s = {};
    SCOPE_KEYS.forEach((k) => { s[k] = (r && r[k]) || (k === 'targetType' ? 'STAFF' : []); });
    if (!s.execStaffs.length && s.staffList.length) s.execStaffs = s.staffList;
    this.scope = s;
    const n = s.execStaffs.length;
    const any = n || s.departments.length || s.sellerDefinedTagList.length || s.groupTagList.length || s.shops.length;
    this.setData({ staffText: any ? (n ? `${n}位员工` : '已设置') : '请选择' });
  },
  hasStaff() {
    const s = this.scope || {};
    return ['execStaffs', 'departments', 'sellerDefinedTagList', 'groupTagList', 'shops'].some((k) => (s[k] || []).length);
  },
  async onFields() {
    const r = await openPage('/subpages/task/form-field-setting/index?scene=inspection', { selected: this.data.form.fields, pool: pools.pool(this.type) }, 'fieldsChange').catch(() => null);
    if (r) this.setData({ 'form.fields': r.list || [] });
  },
  onCancel() { wx.navigateBack(); },
  async onSubmit() {
    if (this.data.saving) return;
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
        media: codec.setMedia(this.media, 'doc', form.description),
        execStaffs: s.execStaffs, departments: s.departments, shops: s.shops, targetType: s.targetType,
        metadata: {
          ...(base.metadata || {}),
          registration_form: JSON.stringify(form.fields),
          groupTagList: JSON.stringify(s.groupTagList),
          sellerDefinedTagList: JSON.stringify(s.sellerDefinedTagList),
          shopQo: JSON.stringify({ wxTagIds: tagIds, execQuery: !!tagIds.length }),
        },
      });
      if (base.id) {
        await svc.tasks.update({ ...body, id: base.id });
        toast('编辑成功', 'success');
      } else {
        const [seller, staff] = await Promise.all([getSellerInfo(), getStaffInfo()]);
        body.seller = { id: seller.id, name: seller.name, logo: seller.logo };
        body.owner = staff;
        const res = await svc.tasks.create(body);
        if (res && res.data && res.data.id) await svc.tasks.open(res.data.id).catch(() => {});
        toast('创建成功', 'success');
      }
      setTimeout(() => {
        if (this.from === 'index') wx.redirectTo({ url: `/subpages/task/task-list/index?type=${this.type}` });
        else wx.navigateBack();
      }, 600);
    } catch (e) { this.setData({ saving: false }); }
  },
});
