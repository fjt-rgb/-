/**
 * 登录链耗时：在开发者工具里反复调用 getApp().$debug.login.relogin()（开发版才挂 $debug），
 * 记每次总耗时与登录期间的请求时间线（护栏记录）。只发登录类 POST 与员工 / 职位查询 GET，不改业务数据。
 * 用法：node tools/perf/login.js [tag] [次数=5] → tools/perf/out/login-<tag>.json
 */
const fs = require('fs');
const path = require('path');
const L = require('../verify/lib');
const E = require('../verify/engine');

const tag = process.argv[2] || 'now';
const N = Number(process.argv[3] || 5);
const OUT = path.join(__dirname, 'out');

(async () => {
  await E.lock('perf:login');
  const mp = await L.connect();
  const runs = [];
  try {
    await L.guard(mp);
    await L.relaunch(mp, '/pages/me/index', 1500);
    await L.waitIdle(mp);
    for (let i = 0; i < N; i += 1) {
      await mp.evaluate(() => { const a = getApp(); a.__req = []; a.__lg = null; const t = Date.now(); a.$debug.login.relogin().then(() => { a.__lg = { ms: Date.now() - t, t }; }, (e) => { a.__lg = { err: String(e && (e.message || e.errMsg)), t }; }); });
      const r = await L.waitFor(() => mp.evaluate(() => getApp().__lg), 30000, 200);
      const reqs = await mp.evaluate(() => (getApp().__req || []).map((x) => ({ m: x.m, url: x.url, t: x.t, done: x.done })));
      const t0 = r && r.t;
      runs.push({ ...r, reqs: reqs.map((x) => `${x.m} ${E.strip(x.url).split('?')[0]} +${x.t - t0}..${x.done ? x.done - t0 : '?'}`) });
      console.log(`#${i + 1} ${r && (r.ms != null ? `${r.ms}ms` : r.err)} ${runs[runs.length - 1].reqs.join(' | ')}`);
      await L.sleep(800);
    }
  } finally { await mp.disconnect().catch(() => {}); E.unlock(); }
  const ms = runs.map((r) => r.ms).filter((x) => x != null).sort((a, b) => a - b);
  const out = { tag, at: new Date().toISOString(), median: ms[Math.floor((ms.length - 1) / 2)], min: ms[0], max: ms[ms.length - 1], runs };
  fs.writeFileSync(path.join(OUT, `login-${tag}.json`), JSON.stringify(out, null, 1));
  fs.appendFileSync(path.join(OUT, 'progress.md'), `- ${new Date().toISOString().slice(0, 16)} 登录链 [${tag}] 中位 ${out.median}ms（${out.min}–${out.max}，${ms.length} 次）\n`);
  console.log(`median ${out.median}ms`);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
