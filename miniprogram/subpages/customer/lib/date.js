/** 日期小工具（原 taro-base getOffsetDate / dateFormat） */
const { formatDate } = require('../../../utils/util');

const DAY = 864e5;
/** offset 天后的 YYYY-MM-DD */
const day = (offset = 0) => formatDate(Date.now() + offset * DAY);
/** offset 天后 0 点的时间戳 */
function dayStart(offset = 0) {
  const d = new Date(Date.now() + offset * DAY);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
/** [from, to] 天的日期数组 */
function days(from, to) {
  const out = [];
  for (let i = from; i <= to; i += 1) out.push(day(i));
  return out;
}
const toTime = (s) => new Date(String(s).replace(/-/g, '/')).getTime();
/** 2026-12-01 → 12.01 */
const short = (s) => String(s || '').replace(/^\d{4}-/, '').replace(/-/g, '.');

module.exports = { DAY, day, dayStart, days, toTime, short, formatDate };
