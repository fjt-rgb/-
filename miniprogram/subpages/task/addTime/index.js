/**
 * 截止时间设置（原 taro-base/pages/task/addTime）：月历选日 + 截止时间 + 提醒 + 重复 + 可选开始日期 / 时间
 * 只回传 timeChange {endTime, startTime, remind, repeat}，确定后立即返回
 */
const { onInit, emitBack } = require('../../../utils/nav');
const { toast, formatDate, pad } = require('../../../utils/util');
const C = require('../utils/consts');

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

Page({
  data: {
    week: WEEK, year: 0, month: 0, days: [], endDate: '', endTime: '23:59', remind: 0, repeat: 0, repeatTmp: 0,
    startDate: '', startTime: '', reminds: C.REMIND, repeats: C.REPEAT, repeatShow: false,
  },
  onLoad() {
    const now = new Date();
    this.setData({ endDate: formatDate(now, 'YYYY-MM-DD') });
    this.render(now.getFullYear(), now.getMonth());
    onInit(this, (init = {}) => {
      const patch = { remind: init.remind || 0, repeat: init.repeat || 0 };
      if (init.endTime) {
        const d = new Date(init.endTime);
        patch.endDate = formatDate(d, 'YYYY-MM-DD');
        patch.endTime = formatDate(d, 'HH:mm');
        this.render(d.getFullYear(), d.getMonth());
      }
      if (init.startTime) { patch.startDate = formatDate(init.startTime, 'YYYY-MM-DD'); patch.startTime = formatDate(init.startTime, 'HH:mm'); }
      this.setData(patch, () => this.render(this.data.year, this.data.month));
    });
  },
  /** 生成某月的日历格 */
  render(year, month) {
    const first = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    const today = formatDate(Date.now(), 'YYYY-MM-DD');
    const days = [];
    for (let i = 0; i < first; i += 1) days.push({ key: `e${i}`, d: '' });
    for (let d = 1; d <= count; d += 1) {
      const date = `${year}-${pad(month + 1)}-${pad(d)}`;
      days.push({ key: date, d, date, today: date === today, on: date === this.data.endDate });
    }
    this.setData({ year, month, days });
  },
  prev() { const m = this.data.month - 1; this.render(m < 0 ? this.data.year - 1 : this.data.year, (m + 12) % 12); },
  next() { const m = this.data.month + 1; this.render(m > 11 ? this.data.year + 1 : this.data.year, m % 12); },
  onDay(e) {
    const date = e.currentTarget.dataset.date;
    if (!date) return;
    this.setData({ endDate: date }, () => this.render(this.data.year, this.data.month));
  },
  onEndTime(e) { this.setData({ endTime: e.detail.value }); },
  onRemind(e) { this.setData({ remind: Number(e.detail.value) }); },
  openRepeat() { this.setData({ repeatShow: true, repeatTmp: this.data.repeat }); },
  onRepeatTmp(e) { this.setData({ repeatTmp: Number(e.currentTarget.dataset.i) }); },
  closeRepeat() { this.setData({ repeatShow: false }); }, // 取消：还原（不写回）
  confirmRepeat() { this.setData({ repeatShow: false, repeat: this.data.repeatTmp }); },
  onStartDate(e) { this.setData({ startDate: e.detail.value }); },
  onStartTime(e) { this.setData({ startTime: e.detail.value }); },
  toTs(date, time) {
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '00:00').split(':').map(Number);
    return new Date(y, m - 1, d, hh, mm, 0).getTime();
  },
  onConfirm() {
    const { endDate, endTime, startDate, startTime, remind, repeat } = this.data;
    const end = this.toTs(endDate, endTime) + 59000; // 截止到该分钟末
    let start = 0;
    if (startDate || startTime) start = this.toTs(startDate || formatDate(Date.now(), 'YYYY-MM-DD'), startTime || '00:00');
    if (start && start > end) { toast('开始时间不能晚于结束时间'); return; }
    emitBack(this, { endTime: end, startTime: start, remind, repeat }, 'timeChange');
  },
});
