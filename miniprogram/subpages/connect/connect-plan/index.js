/**
 * 制定 / 编辑招商计划（原 subpages/connect/connect-plan）
 * 重构：提交前先取最新 planV 再按 code 合并（避免多人覆盖）；去掉固定 2 秒等待改 loading；七项逐项提示并切到所在步；
 * 编辑从年度步开始；删除二次确认；提示「保存成功」；读计划静默，不弹后端原话。
 * 版式复刻原版：白卡 48rpx 内边距、下划线输入、步骤条、状态开关行、删除块。
 */
const svc = require('../../../services/connect');
const { parseJSON, tempId } = require('../utils');
const { toast } = require('../../../utils/util');

const writes = new Map();
const STEP_TITLES = ['年度计划', '季度计划', '月度计划'];
const FIELDS = [
  { key: 'planTitle', label: '计划名称', step: -1 },
  { key: 'yearStore', label: '年度新增门店数', step: 0, num: true },
  { key: 'yearCity', label: '年度重点城市', step: 0 },
  { key: 'quarterStore', label: '第一季度新增门店数', step: 1, num: true },
  { key: 'quarterCity', label: '第一季度重点城市', step: 1 },
  { key: 'monthStore', label: '本月新增门店数', step: 2, num: true },
  { key: 'monthCity', label: '本月重点城市', step: 2 },
];

Page({
  data: {
    code: '', form: {}, isSwitch: false, current: 0, steps: [], saving: false,
    stepFields: [FIELDS.slice(1, 3), FIELDS.slice(3, 5), FIELDS.slice(5, 7)],
    stepHeads: ['请输入你的年度计划', '请输入你的季度计划', '请输入你的月度计划'],
  },
  async onLoad(q) {
    this.id = q.id;
    this.setData({ code: q.code || '' });
    this.setStep(0);
    if (q.code) {
      try {
        const plans = await this.fetchPlans();
        const p = plans.find((x) => x.code === q.code);
        if (p) {
          this.original = JSON.stringify(p);
          this.setData({ form: p, isSwitch: !!p.isSwitch });
        }
      } catch (e) { toast('计划加载失败，请稍后重试'); }
    }
  },
  async fetchPlans() {
    const res = await svc.getActivity(this.id, { silent: true });
    if (!res.data) throw new Error('活动不存在');
    const raw = (res.data.metadata || {}).planV;
    const plans = raw == null || raw === '' ? [] : parseJSON(raw, null);
    if (!Array.isArray(plans)) throw new Error('计划数据异常');
    return plans;
  },
  async writePlan(item) {
    const code = this.data.code || item.code;
    const write = async () => {
      const latest = await this.fetchPlans();
      const index = latest.findIndex((plan) => plan.code === code);
      if (this.data.code ? index < 0 || JSON.stringify(latest[index]) !== this.original : index >= 0) {
        throw new Error('计划已变更');
      }
      if (!item) latest.splice(index, 1);
      else if (index >= 0) latest[index] = item;
      else latest.push(item);
      await svc.setActivityMetadata(this.id, 'planV', JSON.stringify(latest));
      const saved = (await this.fetchPlans()).find((plan) => plan.code === code);
      if (JSON.stringify(saved) !== JSON.stringify(item)) throw new Error('未确认保存结果');
    };
    const pending = (writes.get(this.id) || Promise.resolve()).then(write, write);
    writes.set(this.id, pending);
    try { await pending; } finally {
      if (writes.get(this.id) === pending) writes.delete(this.id);
    }
  },
  setStep(current) {
    const edit = !!this.data.code;
    const steps = STEP_TITLES.map((title, i) => ({ title, status: (edit || i < current) && i !== current ? 'success' : '' }));
    this.setData({ current, steps });
  },
  onStep(e) { this.setStep(e.detail.index); },
  onInput(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  onSwitch(e) { this.setData({ isSwitch: e.detail.value }); },

  onNext() {
    if (this.data.current < 2) { this.setStep(this.data.current + 1); return; }
    this.submit();
  },

  async submit() {
    if (this.data.saving) return;
    const form = this.data.form;
    const miss = FIELDS.find((f) => !String(form[f.key] == null ? '' : form[f.key]).trim());
    if (miss) {
      toast(`请输入${miss.label}`);
      if (miss.step >= 0) this.setStep(miss.step);
      return;
    }
    const bad = FIELDS.find((f) => f.num && !/^\d+$/.test(String(form[f.key]).trim()));
    if (bad) { toast(`${bad.label}请填写整数`); this.setStep(bad.step); return; }
    this.setData({ saving: true });
    try {
      const code = this.data.code || this.newCode || tempId();
      this.newCode = code;
      const item = { ...form, code, isSwitch: this.data.isSwitch };
      await this.writePlan(item);
      toast('保存成功', 'success');
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) {
      // 读最新计划静默失败时给统一提示（写接口失败请求层已提示）
      if (e && (e.missingParam || e.statusCode === 404)) toast('活动不存在或已删除');
      else toast('未确认保存结果，请重新打开计划核对');
      this.setData({ saving: false });
    }
  },

  onDelete() {
    wx.showModal({
      title: '删除计划', content: '删除后不可恢复，确定删除该招商计划吗？', confirmText: '删除', confirmColor: '#ff4d4f',
      success: async (r) => {
        if (!r.confirm || this.data.saving || !this.data.code) return;
        this.setData({ saving: true });
        wx.showLoading({ title: '删除中', mask: true });
        try {
          await this.writePlan();
          wx.hideLoading();
          toast('删除成功', 'success');
          setTimeout(() => wx.navigateBack(), 800);
        } catch (error) {
          wx.hideLoading();
          this.setData({ saving: false });
          toast('未确认删除结果，请重新打开计划核对');
        }
      },
    });
  },
});
