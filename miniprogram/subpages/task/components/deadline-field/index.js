/**
 * 任务截止时间（原 task-addAndEdit / task-form / inspection 的「今天 / 明天 / 其他时间」块）
 * 今天 / 明天 = 当天 23:59:59；其他时间进 addTime；已设置时显示日期 + 提醒铃 + ×
 * change: {endTime, startTime, remind, repeat}
 */
const { openPage } = require('../../../../utils/nav');
const { formatDate } = require('../../../../utils/util');
const { REMIND, CALENDAR_ICON, dayEnd } = require('../../utils/consts');

Component({
  properties: {
    endTime: { type: Number, value: 0 },
    startTime: { type: Number, value: 0 },
    remind: { type: Number, value: 0 },
    repeat: { type: Number, value: 0 },
    tip: String,
    required: { type: Boolean, value: true },
    label: { type: String, value: '任务截止时间' },
  },
  data: { text: '', remindText: '', icon: CALENDAR_ICON },
  observers: { 'endTime, remind'() { this.sync(); } },
  lifetimes: { attached() { this.sync(); } },
  methods: {
    sync() {
      const { endTime, remind } = this.data;
      this.setData({ text: endTime ? formatDate(endTime, 'MM月DD日 HH:mm') : '', remindText: endTime ? REMIND[remind] || '' : '' });
    },
    emit(patch) {
      const { endTime, startTime, remind, repeat } = this.data;
      if (patch.endTime && patch.endTime < (patch.startTime == null ? startTime : patch.startTime)) {
        wx.showToast({ title: '截止时间不能早于开始时间', icon: 'none' });
        return;
      }
      this.triggerEvent('change', { endTime, startTime, remind, repeat, ...patch });
    },
    onToday() { this.emit({ endTime: dayEnd(0) }); },
    onTomorrow() { this.emit({ endTime: dayEnd(1) }); },
    async onOther() {
      const { endTime, startTime, remind, repeat } = this.data;
      const r = await openPage('/subpages/task/addTime/index', { endTime, startTime, remind, repeat }, 'timeChange').catch(() => null);
      if (r) this.emit(r);
    },
    onClear() { this.emit({ endTime: 0 }); },
  },
});
