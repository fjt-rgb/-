const DAY = 86400000;
const UTC8 = 8 * 3600000;

function beijingDate(time) {
  return new Date(time + UTC8).toISOString().slice(0, 10);
}

function trendDates() {
  const now = Date.now();
  return Array.from({ length: 30 }, (_, index) => beijingDate(now - (30 - index) * DAY));
}

function statisticsDate(value) {
  const text = String(value ?? '').trim();
  if (/^\d{10}$/.test(text)) return beijingDate(Number(text) * 1000);
  if (/^\d{13}$/.test(text)) return beijingDate(Number(text));
  if (/[T ].*(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    const time = Date.parse(text.replace(' ', 'T'));
    return Number.isFinite(time) ? beijingDate(time) : '';
  }
  const match = /^(\d{4})[-/]?(\d{1,2})[-/]?(\d{1,2})(?:$|[ T])/.exec(text);
  if (!match) return '';
  const date = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(date) ? date : '';
}

module.exports = { beijingDate, trendDates, statisticsDate };
