/**
 * 把运行验证结果写回台账人工表 tools/parity/manual.json：
 *   out/r2.json … r7.json 里「已跑完、无失败检查、等级 ≥ V3」的场景，其 keys 对应的 note 前缀
 *   「V2 静态。」→「V4 运行（日期 D）。」/「V3 运行（日期 D）。」；「V2 静态（…）。」→「V4 运行（日期 D；静态：…）。」
 *   同一个键被多个场景覆盖时取最低等级；其中任一场景未过则不改。
 * 用法：node tools/verify/mark.js [--dry]    之后跑 node tools/parity/scan.mjs 刷新台账
 */
const fs = require('fs');
const path = require('path');

const DATE = process.env.DATE || '2026-12-10';
const OUT = path.join(__dirname, 'out');
const MANUAL = path.join(__dirname, '../parity/manual.json');
const manual = JSON.parse(fs.readFileSync(MANUAL, 'utf8'));
const dry = process.argv.includes('--dry');

const byKey = {};
for (const f of fs.readdirSync(OUT).filter((x) => /^r[2-7]\.json$/.test(x))) {
  for (const p of JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'))) {
    for (const k of p.keys || []) {
      (byKey[k] = byKey[k] || []).push({ f, id: p.page, level: p.level, pass: !!p.done && !p.checks.some((c) => !c.ok) && /V[34]/.test(p.level) });
    }
  }
}
const rank = { V3: 3, V4: 4 };
let n = 0;
const skipped = [];
for (const [k, recs] of Object.entries(byKey)) {
  if (!manual[k]) { skipped.push(`${k}（manual.json 无此键）`); continue; }
  if (!recs.every((r) => r.pass)) { skipped.push(`${k}（未过：${recs.filter((r) => !r.pass).map((r) => r.id).join(',')}）`); continue; }
  const lv = recs.reduce((m, r) => Math.min(m, rank[r.level]), 9);
  const tag = `V${lv} 运行（日期 ${DATE}`;
  const note = manual[k].note || '';
  let next = note;
  if (note.startsWith('V2 静态。')) next = `${tag}）。${note.slice('V2 静态。'.length)}`;
  else if (note.startsWith('V2 静态（')) next = note.replace(/^V2 静态（/, `${tag}；静态：`);
  else if (/^V[34] 运行（日期 [^；）]+/.test(note)) next = note.replace(/^V[34] 运行（日期 [^；）]+/, tag);
  if (next !== note) { manual[k].note = next; n += 1; }
}
if (!dry) fs.writeFileSync(MANUAL, `${JSON.stringify(manual, null, 2)}\n`);
console.log(`${dry ? '[dry] ' : ''}更新 ${n} 条；未改 ${skipped.length} 条`);
skipped.forEach((s) => console.log(`  - ${s}`));
