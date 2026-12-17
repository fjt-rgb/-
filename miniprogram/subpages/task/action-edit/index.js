/**
 * 新增动作（原 src/pages/subpackage/calendar/action-edit，迁入任务分包；A28 入口在 T35 计划详情任务 Tab）
 * 经 fb 代理保存运营计划 /plan/c/addOrUpdate，再建一条挂到计划的任务；编辑时 onLoad 回填一次
 */
const svc = require('../../../services/task');
const types = require('../utils/types');
const { openPage } = require('../../../utils/nav');
const { toast, confirm, formatDate } = require('../../../utils/util');
const { login } = require('../../../utils/login');
const { getSellerInfo } = require('../../../utils/seller');

const REPEAT_TYPES = [{ label: '每天', value: 0 }, { label: '每周', value: 1 }, { label: '每月', value: 2 }];
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];
const MONTHDAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const ATT_NAMES = { image: '图片', link: '链接', miniprogram: '小程序' };

Page({
  data: {
    navTitle: '创建任务',
    id: '', planName: '',
    form: { planName: '', crowdId: '', type: '', date: '', time: '', content: '', attachments: [], repeat: 0, repeatType: 0, repeatValue: '', stopRepeat: 1, stopTimes: '', stopDate: '' },
    crowds: [], crowdIdx: -1, taskTypes: types.TASK_TYPES.map((t) => ({ name: t.name, type: t.type })), typeIdx: -1,
    repeatTypes: REPEAT_TYPES, weekdays: WEEKDAYS, monthdays: MONTHDAYS, stopOptions: ['次数', '日期'],
    atts: [], saving: false,
  },
  async onLoad(q) {
    this.planId = q.planId || '';
    const id = q.id || '';
    this.setData({ id, planName: q.planName ? decodeURIComponent(q.planName) : '' });
    this.setData({ navTitle: id ? '编辑任务' : '创建任务' });
    const session = await login().catch(() => ({}));
    const account = session.account || {};
    // 原 getAccountInfo().openId；缺省再取 user.wx.openId
    this.userId = account.openId || (account.user && account.user.wx && account.user.wx.openId) || '';
    const crowd = await svc.fb({ page: 1, pageSize: 999, userId: this.userId, api: '/crowd/c/list' }).catch(() => null);
    const crowds = (crowd && crowd.list) || [];
    this.setData({ crowds });
    if (id) this.backfill(id);
  },
  /** 编辑回填（只在 onLoad 一次，原 onShow 每次重置） */
  async backfill(id) {
    const info = await svc.fb({ userId: this.userId, api: `/plan/c/info?id=${id}` }).catch(() => null);
    if (!info) return;
    const cfg = info.config || {};
    let msg = {};
    try { msg = JSON.parse(info.actions.actions[0].value.message) || {}; } catch (e) { msg = {}; }
    const [date = '', time = ''] = String(cfg.executeTime || '').split(' ');
    const form = {
      ...this.data.form, ...cfg, id: info.id, planName: info.planName || '', crowdId: info.crowdId || '', type: info.type || '',
      content: msg.content || '', attachments: msg.attachments || [], date, time,
      stopDate: cfg.stopDate ? formatDate(cfg.stopDate, 'YYYY-MM-DD') : '',
    };
    this.setForm(form);
  },
  setForm(form) {
    this.setData({
      form,
      crowdIdx: this.data.crowds.findIndex((c) => c.id === form.crowdId),
      typeIdx: this.data.taskTypes.findIndex((t) => t.type === form.type),
      atts: (form.attachments || []).map((a) => ({
        thumb: a.imageUrl || (a.linkTrackConfig && a.linkTrackConfig.urlPic) || (a.miniprogram && a.miniprogram.picUrl) || '',
        title: (a.linkTrackConfig && a.linkTrackConfig.urlTitle) || (a.miniprogram && a.miniprogram.title) || '',
        typeName: ATT_NAMES[a.type] || '附件',
      })),
    });
  },
  set(k, v) { this.setForm({ ...this.data.form, [k]: v }); },
  onInput(e) { this.set(e.currentTarget.dataset.k, e.detail.value); },
  onCrowd(e) { this.set('crowdId', this.data.crowds[Number(e.detail.value)].id); },
  onType(e) { this.set('type', this.data.taskTypes[Number(e.detail.value)].type); },
  onRepeat(e) { this.set('repeat', e.detail.value ? 1 : 0); },
  onRepeatType(e) { this.set('repeatType', Number(e.detail.value)); },
  onRepeatValue(e) { this.set('repeatValue', Number(e.detail.value) + 1); },
  onStop(e) { this.set('stopRepeat', Number(e.detail.value) ? 2 : 1); },

  /* 附件：上移 / 下移 / 编辑 / 删除 */
  async onAddAtt(index) {
    const i = typeof index === 'number' ? index : -1;
    const init = i > -1 ? this.data.form.attachments[i] : undefined;
    const item = await openPage('/pages/subpackage/attachment/attachment-edit/index', init, 'addItem').catch(() => null);
    if (!item) return;
    const list = this.data.form.attachments.slice();
    if (i > -1) list[i] = item; else list.push(item);
    this.set('attachments', list);
  },
  onAtt(e) {
    const i = Number(e.currentTarget.dataset.i);
    wx.showActionSheet({
      itemList: ['上移', '下移', '编辑', '删除'],
      success: async ({ tapIndex }) => {
        const list = this.data.form.attachments.slice();
        if (tapIndex < 2) {
          const j = tapIndex === 0 ? i - 1 : i + 1;
          if (j < 0 || j >= list.length) return;
          [list[i], list[j]] = [list[j], list[i]];
          this.set('attachments', list);
        } else if (tapIndex === 2) {
          this.onAddAtt(i);
        } else if (await confirm(`确定要删除附件${i + 1}`)) {
          list.splice(i, 1); // 原页面删除未生效
          this.set('attachments', list);
        }
      },
    });
  },
  onAddAttTap() { this.onAddAtt(-1); },

  validate() {
    const f = this.data.form;
    if (!String(f.planName).trim()) return '请输入动作名称';
    if (!f.crowdId) return '请选择人群';
    if (!f.date) return '请选择开始日期';
    if (!f.time) return '请选择执行时间';
    if (!String(f.content).trim()) return '群发内容不能为空';
    if (f.repeat) {
      if (f.repeatType && !f.repeatValue) return '请输入重复频率';
      if (f.stopRepeat === 1 && !f.stopTimes) return '请输入结束重复次数';
      if (f.stopRepeat === 2 && !f.stopDate) return '请输入结束重复日期';
    }
    return '';
  },
  async onSubmit() {
    if (this.data.saving) return;
    const msg = this.validate();
    if (msg) { toast(msg); return; }
    const f = this.savedAction || JSON.parse(JSON.stringify(this.data.form));
    const config = {
      executeTime: `${f.date} ${f.time}`, repeat: f.repeat, repeatType: f.repeatType, repeatValue: f.repeatValue,
      stopDate: f.stopDate ? new Date(f.stopDate.replace(/-/g, '/')).getTime() : null, stopRepeat: f.stopRepeat, stopTimes: f.stopTimes,
    };
    this.setData({ saving: true });
    try {
      if (!this.savedAction) await svc.fb({
        api: '/plan/c/addOrUpdate', userId: this.userId, id: f.id, crowdId: f.crowdId, planName: f.planName, config,
        actions: { actions: [{ code: 'GroupSend', name: '群发', value: { message: JSON.stringify({ content: f.content, attachments: f.attachments }) } }] },
      });
      if (!this.data.id) {
        this.savedAction = f;
        if (!this.linkedTaskId) {
        const [session, seller] = await Promise.all([login(), getSellerInfo()]);
        const now = new Date();
        const res = await svc.tasks.create({
          owner: (session.account && session.account.user) || session.user, seller: { id: seller.id, name: seller.name, type: 'VINCI_UC_USER', metadata: {} },
          name: f.planName, type: f.type, media: [], staffPosition: ['ADMIN', 'WAITER', 'HR', 'MANAGER'], departments: [], execStaffs: [],
          catalogs: [{ id: 'default', name: '未分类', metadata: {} }], tags: [], startTime: now.getTime(), endTime: now.getTime() + 864e5,
          plans: [{ id: this.planId, name: this.data.planName }],
          metadata: {
            config: JSON.stringify(config),
            actions: JSON.stringify([{ code: 'GroupSend', name: '群发', value: { message: { content: f.content, attachments: f.attachments } } }]),
            attachments: JSON.stringify([{ msgtype: 'text', text: { content: '' } }]),
          },
        });
        // 原提交体写 plan:{id,name}（非 Task 字段）且 metadata 拼成 metadate，任务实际不挂计划；这里显式挂到计划
          this.linkedTaskId = res && res.data && res.data.id;
          if (!this.linkedTaskId) {
            toast('未返回任务编号，请返回计划核对');
            return;
          }
        }
        if (this.planId) await svc.tasks.addPlan(this.linkedTaskId, this.planId);
      }
      toast('发布成功', 'success');
      setTimeout(() => wx.navigateBack(), 600);
    } catch (error) {
      this.setData({ saving: false });
      if (this.savedAction) toast('动作已保存，请重试关联任务');
    }
  },
});
