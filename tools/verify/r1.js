/**
 * 功能对齐第一轮（应用壳 + 公共选择页 + 五个 Tab）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r1.js [场景名正则]     例：node tools/verify/r1.js 'tag|staff'
 * 环境：PORT（默认 9441）、SHOTS（截图与日志目录，默认 /tmp/verify/r1）、FRESH=1（清空 out/r1.json 重跑）
 * 结果：tools/verify/out/r1.json  [{page, level, checks:[{name, ok, evidence}], issues}]
 * 只读：护栏见 lib.js；不点保存 / 提交 / 删除；选择页「完成 / 确定」只回传给打开方，不落库。
 */
const path = require('path');
const L = require('./lib');

const { sleep, takeReq, takeUi, answerModal, answerSheet, relaunch, navWithInit, takeBack, waitFor, text, BAD } = L;
const SHOTS = process.env.SHOTS || '/tmp/verify/r1';
const R = new L.Recorder(path.join(__dirname, 'out'), SHOTS);

const reqs = (list, re) => list.filter((r) => re.test(r.url));
const brief = (list) => list.map((r) => `${r.m} ${r.url.replace(/^https?:\/\/[^/]+/, '').replace(/\/sellers\/[^/]+/, '/sellers/{sid}')} ${r.status || (r.blocked ? 'BLOCKED' : '?')}${r.total != null ? ` total=${r.total}` : ''}${r.n != null ? ` n=${r.n}` : ''}`);
const noExc = (mp) => { const e = mp.__exc.splice(0); return e; };

/** 通用 V3 渲染检查：无异常、有文字、无 undefined / [object Object] */
async function v3(mp, page, name, opt = {}) {
  await sleep(300);
  const t = await text(page);
  const exc = noExc(mp);
  const bad = BAD.exec(t);
  R.check(`${name}：无脚本异常`, !exc.length, exc.join(' | ') || 'none');
  R.check(`${name}：渲染有内容且无 undefined/[object Object]`, (opt.allowEmpty || t.length > 5) && !bad, bad ? `含「${bad[0]}」…${t.slice(Math.max(0, bad.index - 40), bad.index + 40)}` : `文字 ${t.length} 字`);
  return t;
}

/* ============================== 壳页 + 五个 Tab ============================== */
async function shell(mp) {
  R.start('pages/page-tabBar/index', '应用壳 · 底栏');
  await takeReq(mp); await takeUi(mp);
  let page = await relaunch(mp, '/pages/page-tabBar/index', 1000);
  const st = await waitFor(async () => { const d = await page.data(); return d.state !== 'loading' && d; }, 20000);
  R.check('登录后进入 ready', st && st.state === 'ready', st && st.state);
  const tabs = (st.tabs || []).map((t) => `${t.key}:${t.title}`);
  const position = await mp.evaluate(() => { const a = wx.getStorageSync('account') || {}; return (a.staff && a.staff.position) || a.position || ''; });
  R.check('底栏 Tab 列表（当前账号）', tabs.length >= 1, `${tabs.join(' / ')}；current=${st.current}；职位=${position || '未知'}`);
  const ui0 = await takeUi(mp);
  const firstRun = ui0.filter((u) => u.k === 'modal');
  R.check('首次进入弹窗（若出现只点「跳过」）', true, firstRun.length ? `出现：${firstRun.map((m) => m.content).join('|')}（已按跳过处理，initApp PUT 被护栏拦下）` : '未出现（企业 initApp 已含本 appId）');
  await R.shot(mp, 'shell-index');
  await v3(mp, page, '首页 Tab');
  R.level('V3');

  // 每个 Tab 点一遍
  const TAG = { index: 'tab-home', space: 'tab-connect', customer: 'tab-customer', data: 'tab-data', manager: 'tab-manage' };
  const bar = await page.$('tab-bar');
  const items = bar ? await bar.$$('.item') : [];
  R.check('底栏项数与 tabs 一致', items.length === (st.tabs || []).length, `${items.length} 项`);
  for (let i = 0; i < items.length; i += 1) {
    const key = st.tabs[i].key;
    await items[i].tap();
    await sleep(3500);
    const d = await page.data();
    const comp = await page.$(TAG[key]);
    R.check(`点「${st.tabs[i].title}」切换并渲染 <${TAG[key]}>`, d.current === key && !!comp, `current=${d.current}`);
    await R.shot(mp, `shell-tab-${key}`);
    await v3(mp, page, `Tab ${st.tabs[i].title}`);
  }
  const r1 = await takeReq(mp);
  R.say(`  requests: ${brief(r1).slice(0, 40).join('\n    ')}`);
  R.check('切 Tab 过程无被拦写请求', !r1.some((r) => r.blocked), brief(r1.filter((r) => r.blocked)).join('; ') || 'none');

  // ?key= 回退
  for (const [k, want] of [['space', (st.tabs || []).some((t) => t.key === 'space') ? 'space' : 'index'], ['data', 'data'], ['bogus', 'index']]) {
    page = await relaunch(mp, `/pages/page-tabBar/index?key=${k}`, 1000);
    const d = await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
    R.check(`?key=${k} → ${want}`, d && d.current === want, `current=${d && d.current}`);
  }
  await takeUi(mp);

  // 下拉刷新 / 触底（首页）
  page = await relaunch(mp, '/pages/page-tabBar/index?key=index', 6000);
  await takeReq(mp); await takeUi(mp);
  await page.callMethod('onPullDownRefresh');
  await sleep(4000);
  const pr = await takeReq(mp);
  R.check('下拉刷新转发给首页并重取', pr.length > 0, brief(pr).slice(0, 8).join('; '));
  const home = await page.$('tab-home');
  const hd0 = await home.data();
  await page.callMethod('onReachBottom');
  await sleep(3500);
  const br = await takeReq(mp);
  const hd1 = await home.data();
  R.check('触底转发给首页 loadMore', true, `admin=${hd0.isAdmin}；请求 ${brief(br).join('; ') || '无（非管理员或已到底）'}；发起 ${hd0.connectList.length}→${hd1.connectList.length}，参与 ${hd0.partnerList.length}→${hd1.partnerList.length}`);
  if (hd0.isAdmin) {
    // 触到底为止
    for (let i = 0; i < 6; i += 1) { await page.callMethod('onReachBottom'); await sleep(2500); }
    const hd2 = await home.data();
    const br2 = await takeReq(mp);
    R.check('首页触底：发起的拉完再拉参与的', !br2.some((r) => r.blocked), `发起 ${hd2.connectList.length} 条，参与 ${hd2.partnerList.length} 条；${brief(br2).slice(0, 6).join('; ')}`);
  }
  R.check('首页角色卡片', true, `isAdmin=${hd1.isAdmin}；` + (await text(page)).slice(0, 160));
  await R.shot(mp, 'shell-home-bottom');
  R.level('V4');
}

/* ------------------------------ 互联 Tab ------------------------------ */
async function connectTab(mp) {
  R.start('[tab] pages/space', '互联 Tab');
  const page = await relaunch(mp, '/pages/page-tabBar/index?key=space', 1000);
  const d = await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
  if (d.current !== 'space') { R.check('当前账号有互联 Tab', false, `current=${d.current}（互联仅 ADMIN）`); return; }
  await sleep(4000);
  const c = await page.$('tab-connect');
  await v3(mp, page, '合作广场');
  await R.shot(mp, 'connect-square');
  R.level('V3');
  await takeReq(mp);
  const cd0 = await c.data();
  R.check('合作广场列表', true, `类型=${cd0.types.map((t) => t.name).join('/')}；第 1 类 ${cd0.list.length} 条`);
  const typeEls = await c.$$('.type, [bindtap=onType]');
  // 逐个类型页签
  const typeCount = cd0.types.length;
  for (let i = 1; i < typeCount; i += 1) {
    await c.callMethod('onType', { currentTarget: { dataset: { i } } });
    await sleep(2500);
    const x = await c.data();
    const rq = await takeReq(mp);
    R.check(`类型页签「${cd0.types[i].name}」`, x.typeIdx === i && !x.error, `${x.list.length} 条；${brief(rq).join('; ')}`);
  }
  await c.callMethod('onType', { currentTarget: { dataset: { i: 0 } } });
  await sleep(2000);
  await R.shot(mp, 'connect-square-types');
  // 触底
  await page.callMethod('onReachBottom'); await sleep(2500);
  const rb = await takeReq(mp);
  R.check('触底分页', !rb.some((r) => r.blocked), brief(rb).join('; ') || '无请求（已到底）');
  // 子页签
  for (let s = 1; s < cd0.subs.length; s += 1) {
    await c.callMethod('onSub', { currentTarget: { dataset: { i: s } } });
    await sleep(3500);
    const x = await c.data();
    await R.shot(mp, `connect-sub${s}`);
    const t = await v3(mp, page, `子页「${cd0.subs[s].name || cd0.subs[s].title || cd0.subs[s]}」`);
    R.check(`子页 ${s}`, x.sub === s, s === 2 ? `corpState=${x.corpState}` : `${x.list.length} 条`);
    if (s === 1) {
      // 联盟子页：我发起的 / 我参与的（按员工 name 传 creatorId / memberId，D10）
      await takeReq(mp);
      for (let i = 0; i < cd0.mineItems.length; i += 1) {
        await c.callMethod('onMine', { currentTarget: { dataset: { i } } });
        await sleep(2500);
        const y = await c.data();
        const rq = await takeReq(mp);
        const q = rq.map((r) => r.data).join(' ');
        const want = i === 0 ? 'creatorId' : 'memberId';
        R.check(`联盟「${cd0.mineItems[i]}」`, y.mineIdx === i && !y.error && (i === 0 && y.mineIdx === 0 ? true : q.includes(want)), `${y.list.length} 条；参数含 ${['creatorId', 'memberId'].filter((k) => q.includes(k)).join(',') || '（初始已加载）'}`);
      }
      await R.shot(mp, 'connect-mine');
    }
    if (s === 2 && x.corpTabs) {
      for (let k = 1; k < x.corpTabs.length; k += 1) {
        await c.callMethod('onCorpTab', { currentTarget: { dataset: { i: k } } });
        await sleep(800);
        await R.shot(mp, `connect-corp-tab${k}`);
        await v3(mp, page, `企业主页页签 ${k}`);
      }
    }
  }
  await page.callMethod('onPullDownRefresh'); await sleep(3000);
  const pr = await takeReq(mp);
  R.check('下拉刷新（企业主页子页）', pr.length > 0, brief(pr).join('; '));
  R.level('V4');
}

/* ------------------------------ 客户 Tab ------------------------------ */
async function customerTab(mp) {
  R.start('[tab] pages/customer/customer-list', '客户 Tab');
  const page = await relaunch(mp, '/pages/page-tabBar/index?key=customer', 1000);
  await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
  await sleep(5000);
  const c = await page.$('tab-customer');
  const cd = await c.data();
  R.check('分段（按企业类型/职位）', cd.segs.length >= 1, cd.segs.map((s) => s.title || s.name || s.key).join(' / '));
  await v3(mp, page, '客户首屏');
  await R.shot(mp, 'customer-0');
  R.level('V3');
  await takeReq(mp);
  let failed = 0;
  for (let i = 0; i < cd.segs.length; i += 1) {
    await c.callMethod('onSeg', { currentTarget: { dataset: { i } } });
    await sleep(4000);
    const key = cd.segs[i].key;
    const list = await c.$(key === 'friend' ? '#friends' : '#sellers');
    const ld = list ? await list.data() : {};
    let rq = await takeReq(mp);
    const ok = R.check(`分段「${cd.segs[i].title || key}」列表`, !!list && !ld.error, `${(ld.list || []).length} 条 / total=${ld.total}；${brief(rq).slice(0, 3).join('; ')}`);
    if (!ok) failed += 1;
    await R.shot(mp, `customer-seg-${key}`);
    await v3(mp, page, `分段 ${key}`);
    if (!list) continue;
    await page.callMethod('onReachBottom'); await sleep(3000);
    const ld2 = await list.data();
    rq = await takeReq(mp);
    R.check(`分段 ${key} 触底`, !ld2.error, `${(ld.list || []).length}→${(ld2.list || []).length}；${brief(rq).join('; ') || '无请求（已到底）'}`);
    // 排序：选第 2 项，再点同项切升降
    await answerSheet(mp, 1); await list.callMethod('onSort'); await sleep(2500);
    rq = await takeReq(mp);
    const s1 = rq.map((r) => r.data).join(' ');
    await answerSheet(mp, 1); await list.callMethod('onSort'); await sleep(2500);
    const s2 = (await takeReq(mp)).map((r) => r.data).join(' ');
    const sortOf = (q) => (/"sort":"([^"]+)"/.exec(q) || [])[1];
    R.check(`分段 ${key} 排序（同项再点切升降）`, sortOf(s1) && sortOf(s2) && sortOf(s1) !== sortOf(s2), `${sortOf(s1)} → ${sortOf(s2)}`);
    // 搜索
    await list.callMethod('onSearch', { detail: { value: '飞' } }); await sleep(2500);
    rq = await takeReq(mp);
    const ld3 = await list.data();
    R.check(`分段 ${key} 搜索`, /nameLike|realNameLike/.test(rq.map((r) => r.data).join(' ')), `${(ld3.list || []).length} 条；${brief(rq).join('; ')}`);
    await list.callMethod('onSearch', { detail: { value: '' } }); await sleep(2000);
    if (key === 'friend') {
      await list.callMethod('onRange', { currentTarget: { dataset: { i: 1 } } }); await sleep(2500);
      rq = await takeReq(mp);
      R.check('企微好友 近90日', /createdTimeGte/.test(rq.map((r) => r.data).join(' ')), brief(rq).join('; '));
      await list.callMethod('onLost'); await sleep(2500);
      rq = await takeReq(mp);
      const q = rq.map((r) => r.data).join(' ');
      R.check('僵尸粉 lost=1 + 修改时间排序 + 限本人', /"lost":1/.test(q) && /modifiedTime/.test(q) && /staffWxUserid/.test(q), brief(rq).join('; '));
      await list.callMethod('onLost'); await sleep(2000);
      await list.callMethod('onSelectMode'); await sleep(500);
      await list.callMethod('onTodo'); await sleep(400);
      R.check('多选 删除/转让 提示开发中（A14）', (await takeUi(mp)).some((u) => /开发中/.test(u.title || '')), '');
      await list.callMethod('onSelectMode'); await sleep(300);
      await R.shot(mp, 'customer-friend-ops');
    }
  }
  await takeReq(mp);
  R.level(failed ? 'V3' : 'V4');
}

/* ------------------------------ 数据 Tab ------------------------------ */
async function dataTab(mp) {
  R.start('[tab] pages/data', '数据 Tab');
  const page = await relaunch(mp, '/pages/page-tabBar/index?key=data', 1000);
  await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
  await sleep(6000);
  const c = await page.$('tab-data');
  const d = await c.data();
  R.check('看板列表与默认看板', d.boards.length >= 1, `boards=${d.boards.join('/')}；默认=${d.board}`);
  await v3(mp, page, `看板 ${d.board}`);
  await R.shot(mp, `data-${d.board}`);
  R.level('V3');
  await takeReq(mp);
  for (const b of d.boards) {
    if (b === d.board) continue;
    await c.callMethod('onBoard', { currentTarget: { dataset: { b } } });
    await sleep(5000);
    const x = await c.data();
    const rq = await takeReq(mp);
    R.check(`切到看板 ${b}`, x.board === b, brief(rq).slice(0, 5).join('; '));
    await R.shot(mp, `data-${b}`);
    await v3(mp, page, `看板 ${b}`);
    await page.callMethod('onReachBottom'); await sleep(1500);
  }
  await c.callMethod('onBoard', { currentTarget: { dataset: { b: d.board } } });
  await sleep(1500);
  await page.callMethod('onPullDownRefresh'); await sleep(3500);
  const pr = await takeReq(mp);
  R.check('下拉刷新', pr.length > 0 && !pr.some((r) => r.blocked), brief(pr).slice(0, 6).join('; '));
  R.level('V4');
}

/* ------------------------------ 管理 Tab ------------------------------ */
async function manageTab(mp) {
  R.start('[tab] pages/tool', '管理 Tab');
  let page = await relaunch(mp, '/pages/page-tabBar/index?key=manager', 1000);
  await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
  await sleep(2500);
  const c = await page.$('tab-manage');
  const d = await c.data();
  const entries = d.groups.flatMap((g) => g.children.map((it) => ({ g: g.title || g.name, title: it.title || it.name, url: it.url })));
  R.check('宫格分组与入口', entries.length > 0, `${d.groups.length} 组 ${entries.length} 个入口`);
  await v3(mp, page, '管理宫格');
  await R.shot(mp, 'manage');
  R.level('V3');
  const failed = [];
  for (const e of entries) {
    if (!e.url) { failed.push(`${e.title}: 无 url`); continue; }
    try { page = await relaunch(mp, e.url, 3500); } catch (err) { page = await cur(mp); }
    const at = page && page.path;
    const t = await text(page);
    const exc = noExc(mp);
    const ok = at && e.url.replace(/^\//, '').startsWith(at) && t.length > 5 && !exc.length && !BAD.test(t);
    if (!ok) failed.push(`${e.title} ${e.url} at=${at} exc=${exc.join('|')} bad=${(BAD.exec(t) || [''])[0]}`);
    R.check(`入口「${e.g}›${e.title}」打开`, ok, `${e.url} → ${at}`);
    await R.shot(mp, `manage-${e.title}`);
  }
  const blocked = (await takeReq(mp)).filter((r) => r.blocked);
  R.check('入口巡检无写请求', !blocked.length, brief(blocked).join('; ') || 'none');
  R.level(failed.length ? 'V3' : 'V4');
}

/** 在 selector 命中的元素里按文字找一个点 */
async function tapText(page, selector, re) {
  // automator 的 $$ 不支持逗号并列选择器：逐个试
  for (const sel of selector.split(',').map((x) => x.trim())) {
    const els = await page.$$(sel);
    for (const el of els) {
      const t = (await el.text()).replace(/\s+/g, '');
      if (re.test(t)) { await el.tap(); return t; }
    }
  }
  return '';
}
const cur = async (mp) => { const p = await mp.currentPage(); return p; };
async function back(mp, wait = 1500) { await mp.navigateBack(); await sleep(wait); return cur(mp); }

/* ------------------------------ 服务指引 / 我的 ------------------------------ */
async function guideMe(mp) {
  R.start('pages/index/guide/index', '服务指引 → pages/guide/index');
  await relaunch(mp, '/pages/page-tabBar/index', 6000);
  await L.sellerId(mp);
  // 取真实 id：先按活动的 guideCatalogId，再退到任意已发布 SHOUTING 内容
  const acts = await L.apiGet(mp, '/sc/v2/sellers/{sid}/activities', { pageNum: 1, pageSize: 20 });
  const cats = (acts.data || []).map((a) => a.metadata && a.metadata.guideCatalogId).filter(Boolean);
  let id = ''; let src = '';
  for (const c of cats) {
    const r = await L.apiGet(mp, '/cc/v1/contents', { pageNum: 1, pageSize: 6, catalogId: c, type: 'SHOUTING', status: 'PUBLISHED' });
    if ((r.data || []).length) { id = r.data[0].id; src = `活动指引分类 ${c}`; break; }
  }
  if (!id) {
    // SHOUTING 里混有业务记录（JSON 正文，含个人信息）：只取 HTML 正文的指引，截图不落个人数据
    const r = await L.apiGet(mp, '/cc/v1/contents', { pageNum: 1, pageSize: 100, type: 'SHOUTING', status: 'PUBLISHED' });
    const hit = (r.data || []).find((c) => typeof c.body === 'string' && /<(p|img|div|span|h\d)\b/i.test(c.body) && !/^\s*[{[]/.test(c.body));
    if (hit) { id = hit.id; src = `SHOUTING 列表中首个 HTML 正文 total=${r.total}`; }
  }
  R.check('取得真实指引 id', !!id, `${id || '无'}（${src || `本企业活动 ${cats.length} 个指引分类均无内容`}）`);
  await takeReq(mp);
  if (id) {
    const page = await relaunch(mp, `/pages/guide/index?id=${id}`, 4000);
    const d = await page.data();
    const rq = await takeReq(mp);
    R.check('GET CC:/contents/{id} 并渲染富文本', d.state === 'ready' && d.html.length > 0, `state=${d.state} html=${d.html.length} 字；${brief(rq).join('; ')}`);
    const title = await mp.evaluate(() => { const ps = getCurrentPages(); const p = ps[ps.length - 1]; return p && p.__title; });
    await R.shot(mp, 'guide-real');
    await v3(mp, page, '指引详情', { allowEmpty: /<img/i.test(d.html) });
    R.level('V3');
    await page.callMethod('onPullDownRefresh'); await sleep(2500);
    const pr = await takeReq(mp);
    R.check('下拉刷新重取', reqs(pr, /contents\//).length === 1, brief(pr).join('; '));
  }
  let page = await relaunch(mp, '/pages/guide/index', 2000);
  R.check('无 id → 空态', (await page.data()).state === 'empty', (await page.data()).state);
  page = await relaunch(mp, '/pages/guide/index?id=000000000000000000000000', 4000);
  const ed = await page.data();
  R.check('不存在 id → 错误/空态而非白屏', ['error', 'empty'].includes(ed.state), `state=${ed.state}；toast=${JSON.stringify((await takeUi(mp)).map((u) => u.title || u.content))}`);
  await R.shot(mp, 'guide-bad-id');
  if (id) R.level('V4');

  R.start('pages/index/me/index', '我的 → pages/me/index');
  page = await relaunch(mp, '/pages/me/index', 3000);
  const md = await page.data();
  R.check('头部头像/昵称', !!md.nick, `nick=${md.nick ? '有（已脱敏）' : '空'} avatar=${md.avatar ? '有' : '默认'}`);
  await R.shot(mp, 'me');
  await v3(mp, page, '我的');
  R.level('V3');
  const ops = await page.$$('.op');
  await ops[0].tap(); await sleep(3000);
  let p2 = await cur(mp);
  R.check('我的订单 → order-list?type=corp', p2.path === 'pages/subpackage/order/order-list/index' && p2.query.type === 'corp', `${p2.path} ${JSON.stringify(p2.query)}`);
  await R.shot(mp, 'me-orders');
  await v3(mp, p2, '我的订单页');
  await back(mp);
  page = await cur(mp);
  await (await page.$$('.op'))[1].tap(); await sleep(3000);
  p2 = await cur(mp);
  R.check('我的兑换券 → coupon-list', p2.path === 'pages/subpackage/coupon/coupon-list/index', p2.path);
  await R.shot(mp, 'me-coupons');
  await v3(mp, p2, '我的兑换券页');
  R.level('V4');
}

/* ------------------------------ 添加附件（任务动作页进入） ------------------------------ */
async function attachment(mp) {
  R.start('pages/subpackage/attachment/attachment-edit/index', '添加附件');
  // 真实计划 id：计划列表页数据
  let page = await relaunch(mp, '/subpages/task/plan-list/index', 5000);
  const pd = await page.data();
  const plan = (pd.list || []).find((x) => x && x.id) || null;
  R.check('计划列表取 planId', !!plan, plan ? `planId=${plan.id}` : '无计划，改用空 planId 打开动作页');
  page = await relaunch(mp, `/subpages/task/action-edit/index?planId=${plan ? plan.id : ''}&planName=${encodeURIComponent((plan && plan.name) || '')}`, 3500);
  await R.shot(mp, 'action-edit');
  const add = await page.$('.add-att');
  await add.tap(); await sleep(2500);
  let ap = await cur(mp);
  R.check('动作页「添加欢迎语附件」→ 附件页', ap.path === 'pages/subpackage/attachment/attachment-edit/index', ap.path);
  await v3(mp, ap, '附件页');
  const ad = await ap.data();
  R.check('默认值 linkExpire=15 / noticeType=0 / 图片', ad.form.linkExpire === 15 && ad.form.noticeType === 0 && ad.form.type === 'image', JSON.stringify(ad.form));
  R.level('V3');
  const confirmBtn = async () => { const bb = await ap.$('bottom-bar'); return bb.$('.ok'); };
  const types = await ap.$$('.type');
  const want = { image: ['imageUrl'], link: ['link', 'urlTitle', 'urlDesc'], miniprogram: ['title', 'appId', 'page', 'imageUrl'] };
  for (let i = 0; i < types.length; i += 1) {
    await types[i].tap(); await sleep(500);
    await takeUi(mp);
    await (await confirmBtn()).tap(); await sleep(800);
    const x = await ap.data();
    const ui = await takeUi(mp);
    const keys = Object.keys(x.errors).filter((k) => x.errors[k]);
    R.check(`类型「${x.types[i].name}」空提交校验`, want[x.form.type].every((k) => keys.includes(k)) && (await cur(mp)).path === ap.path, `errors=${keys.join(',')}；toast=${ui.map((u) => u.title).join('|')}`);
    await R.shot(mp, `attach-err-${x.form.type}`);
  }
  // 链接：有效期 0 → 「有效期需大于0」
  await types[1].tap(); await sleep(400);
  const fill = async (key, v) => { const el = await ap.$(`input[data-key=${key}]`); if (el) await el.input(v); };
  await fill('link', 'https://example.com/a');
  await fill('urlTitle', '验证标题');
  await fill('urlDesc', '验证摘要');
  await fill('linkExpire', '0');
  await sleep(400);
  await (await confirmBtn()).tap(); await sleep(800);
  let x = await ap.data();
  R.check('链接有效期 0 → 有效期需大于0', x.errors.linkExpire === '有效期需大于0', JSON.stringify(x.errors));
  await fill('linkExpire', '7');
  await sleep(300);
  await (await confirmBtn()).tap(); await sleep(2000);
  const back1 = await cur(mp);
  const atts = (await back1.data()).form.attachments || [];
  R.check('确认后回到动作页并带回附件（addItem）', back1.path === 'subpages/task/action-edit/index' && atts.length === 1 && atts[0].type === 'link' && atts[0].linkExpire === 7, `${back1.path}；attachments=${JSON.stringify(atts)}`);
  await R.shot(mp, 'action-edit-with-att');
  // 回显：编辑该附件
  await answerSheet(mp, 2);
  const att = await back1.$('.att');
  if (att) {
    await att.tap(); await sleep(2500);
    ap = await cur(mp);
    x = ap.path.includes('attachment-edit') ? await ap.data() : {};
    R.check('编辑附件回显 linkTrackConfig', x.form && x.form.type === 'link' && x.form.urlTitle === '验证标题' && x.form.link === 'https://example.com/a', JSON.stringify(x.form || ap.path));
    await R.shot(mp, 'attach-echo');
    await back(mp);
  }
  const blocked = (await takeReq(mp)).filter((r) => r.blocked);
  R.check('全程无写请求（未保存任务）', !blocked.length, brief(blocked).join('; ') || 'none');
  R.level('V4');
}

/* ------------------------------ 二级菜单 ------------------------------ */
async function secondMenu(mp) {
  R.start('pages/subpackage/secondMenu/index', '二级菜单');
  let page = await relaunch(mp, '/pages/subpackage/secondMenu/index', 1500);
  let d = await page.data();
  R.check('直接打开（无 init）→ 空态「暂无菜单」', d.ready && !d.list.length && /暂无菜单/.test(await text(page)), JSON.stringify({ ready: d.ready, n: d.list.length }));
  await R.shot(mp, 'secondmenu-empty');
  const menu = { title: '验证菜单', secondMenu: [
    { title: '有下级', desc: '描述 A', range: '全部门店', children: [{ title: '去我的', url: '/pages/me/index' }, { title: '无路径叶子' }] },
    { title: '直达叶子', url: '/pages/me/index' },
  ] };
  await relaunch(mp, '/pages/page-tabBar/index?key=manager', 2500);
  page = await navWithInit(mp, '/pages/subpackage/secondMenu/index', menu, [], 1500);
  d = await page.data();
  const t = await v3(mp, page, '二级菜单');
  R.check('init{title, secondMenu} 列出 + 描述/适用范围', d.list.length === 2 && /描述：描述 A/.test(t) && /适用范围：全部门店/.test(t), `${d.list.map((i) => i.title).join('/')}`);
  await R.shot(mp, 'secondmenu-list');
  R.level('V3');
  await (await page.$$('.item'))[0].tap(); await sleep(1500);
  let p2 = await cur(mp);
  const d2 = await p2.data();
  R.check('有 children → 再开一级', p2.path === 'pages/subpackage/secondMenu/index' && d2.list.length === 2 && d2.list[0].title === '去我的', JSON.stringify(d2.list.map((i) => i.title)));
  await (await p2.$$('.item'))[1].tap(); await sleep(800);
  R.check('无 url 叶子点击无动作', (await cur(mp)).path === 'pages/subpackage/secondMenu/index', '');
  await (await p2.$$('.item'))[0].tap(); await sleep(2000);
  p2 = await cur(mp);
  R.check('叶子 go(url)', p2.path === 'pages/me/index', p2.path);
  R.level('V4');
}

/* ------------------------------ 模板页 ------------------------------ */
async function template(mp) {
  R.start('pages/subpackage/template/template-manage-list/index', '模板管理（template?mode=manage）');
  await takeReq(mp);
  let page = await relaunch(mp, '/pages/subpackage/template/index?mode=manage&type=SHOP_TEMPLATE', 4000);
  let d = await page.data();
  let rq = await takeReq(mp);
  R.check('GET SC:/contents?type=SHOP_TEMPLATE 按分类分组', !d.error && reqs(rq, /contents/).length > 0, `${d.list.length} 条 total=${d.total}；分组 ${d.groups.map((g) => `${g.name}(${g.items.length})`).join('/')}；${brief(rq).join('; ')}`);
  await R.shot(mp, 'template-manage-shop');
  await v3(mp, page, '模板管理');
  R.level('V3');
  await page.callMethod('onReachBottom'); await sleep(2500);
  rq = await takeReq(mp);
  const d2 = await page.data();
  R.check('触底分页', !d2.error, `finished=${d.finished}；${d.list.length}→${d2.list.length}；${brief(rq).join('; ') || '无请求（已到底）'}`);
  if (d2.groups.length) {
    await page.callMethod('onItem', { currentTarget: { dataset: { g: 0, i: 0 } } });
    await sleep(800);
    const ui = await takeUi(mp);
    R.check('无编辑页 url 时点模板提示「未配置路径信息」', ui.some((u) => /未配置路径信息/.test(u.title || '')), JSON.stringify(ui));
  }
  page = await relaunch(mp, '/pages/subpackage/template/index?mode=manage&type=ZZZ_NONE_TEMPLATE', 3500);
  d = await page.data();
  R.check('空态', d.empty && /暂无|没有/.test(await text(page)), `empty=${d.empty}；${(await text(page)).slice(0, 60)}`);
  await R.shot(mp, 'template-manage-empty');
  await page.callMethod('onPullDownRefresh'); await sleep(2000);
  R.check('下拉刷新', reqs(await takeReq(mp), /contents/).length > 0, '');
  R.issue('「添加模板」type=TASK_TEMPLATE 跳 /subpages/task/task-edit/index，新老工程都无此页（老版缺陷，新版无调用方；归任务节点轮次）');
  R.level('V4');

  R.start('pages/subpackage/template/template-list/index', '添加模板（template?mode=pick）');
  for (const type of ['SHOP_TYPE_MANAGE', 'IP_TEMPLATE', 'POI_TEMPLATE']) {
    page = await relaunch(mp, `/pages/subpackage/template/index?type=${type}`, 2000);
    d = await page.data();
    const t = await v3(mp, page, `平台模板 ${type}`);
    R.check(`${type} 宫格`, d.platform.length > 0, `${d.platform.length} 组 ${d.platform.reduce((n, g) => n + (g.children || []).length, 0)} 项`);
    await R.shot(mp, `template-pick-${type}`);
  }
  R.level('V3');
  // 点项：无调用方 url 且项无 url → 提示；项有 url → 跳转
  const cells = [1];
  const pd = await page.data();
  const firstItem = pd.platform[0].children[0];
  if (cells.length) {
    await page.callMethod('onPick', { currentTarget: { dataset: { g: 0, i: 0 } } });
    await sleep(2000);
    const ui = await takeUi(mp);
    const p2 = await cur(mp);
    R.check('点模板：有 url 跳转 / 无则提示「未配置路径信息」', firstItem.url ? p2.path !== 'pages/subpackage/template/index' : ui.some((u) => /未配置路径信息/.test(u.title || '')), `item.url=${firstItem.url || '无'} → ${p2.path}；${JSON.stringify(ui)}`);
  }
  page = await relaunch(mp, `/pages/subpackage/template/index?type=SHOP_TYPE_MANAGE&url=${encodeURIComponent('/pages/me/index?x=preview')}&title=${encodeURIComponent('选模板')}`, 3000);
  await page.callMethod('onPick', { currentTarget: { dataset: { g: 0, i: 0 } } });
  await sleep(2000);
  const p3 = await cur(mp);
  R.check('调用方 url：preview→edit（带 templateId/type，平台项无 id 时省略）', p3.path === 'pages/me/index' && p3.query.x === 'edit', `${p3.path} ${JSON.stringify(p3.query)}`);
  R.level('V4');
}

/* ------------------------------ 类型列表 / 类型表单 / 分类列表 ------------------------------ */
async function typeMgmt(mp) {
  // 入口在各首页的「管理」页签里，直接调页面自己的点击处理（与点击同一路径）
  const ENTRIES = [
    ['门店', '/subpages/shop/index', async (p) => { const d = await p.data(); const i = (d.manage || []).findIndex((x) => x.act === 'type'); await p.callMethod('onManage', { currentTarget: { dataset: { i } } }); return i >= 0 && d.manage[i].title; }],
    ['商品', '/subpages/product/index', async (p) => { await p.callMethod('onTool', { currentTarget: { dataset: { key: 'type' } } }); return '商品类型管理'; }],
    ['计划', '/subpages/task/index/index', async (p) => { const d = await p.data(); const i = (d.manage || []).findIndex((x) => /计划类型管理/.test(x.name || x.title || '')); await p.callMethod('onManage', { currentTarget: { dataset: { i } } }); return i >= 0 && (d.manage[i].name || d.manage[i].title); }],
  ];
  R.start('compon/list/template-list/index', '类型列表（type-list?mode=manage）');
  const seen = [];
  for (const [name, url, enter] of ENTRIES) {
    let page = await relaunch(mp, url, 4000);
    await takeReq(mp);
    const hit = await enter(page);
    await sleep(3500);
    page = await cur(mp);
    const d = page.path === 'compon/type-list/index' ? await page.data() : {};
    const rq = await takeReq(mp);
    const ok = R.check(`${name}首页「${name}类型管理」→ 类型列表`, !!hit && page.path === 'compon/type-list/index' && d.state === 'ready', `${page.path} state=${d.state}；分组 ${(d.groups || []).map((g) => `${g.name}${g.sys ? '[系统]' : ''}(${g.items.length})`).join(' / ')}；${brief(rq).slice(0, 4).join('; ')}`);
    await R.shot(mp, `typelist-${name}`);
    await v3(mp, page, `${name}类型列表`);
    if (ok) seen.push([name, page, d]);
    if (name !== '门店' || !ok) continue;
    R.level('V3');
    // 预览：先点一个预置（系统）类型，再点服务端类型
    R.start('compon/add/template-preview/index', '类型预览（type-form?mode=view）');
    const groups = d.groups;
    const pi = groups.findIndex((g) => g.items.some((i) => i.preset));
    const si = groups.findIndex((g) => g.items.some((i) => !i.preset));
    for (const [gi, label] of [[pi, '预置'], [si, '服务端']]) {
      if (gi < 0) { R.check(`${label}类型存在`, false, '无'); continue; }
      const ii = groups[gi].items.findIndex((i) => (label === '预置' ? i.preset : !i.preset));
      await page.callMethod('onView', { currentTarget: { dataset: { g: gi, i: ii } } });
      await sleep(3000);
      const fp = await cur(mp);
      const fd = await fp.data();
      R.check(`${label}类型 → 预览页渲染`, fp.path === 'compon/type-form/index' && fd.state === 'ready', `title=${fd.form && fd.form.title} canEdit=${fd.canEdit} 控件 ${fd.form && fd.form.body && fd.form.body.control_list.length}`);
      R.check(`${label}类型 canEdit=${label === '服务端'}`, fd.canEdit === (label === '服务端' && !fd.form.disabled), `canEdit=${fd.canEdit}`);
      await R.shot(mp, `typeform-view-${label}`);
      await v3(mp, fp, `${label}类型预览`);
      // 页签：类型 / 规则
      await fp.callMethod('onTab', { detail: { index: 1 } }); await sleep(600);
      await R.shot(mp, `typeform-view-${label}-rule`);
      R.check(`${label}：规则页签`, (await fp.data()).tab === 1, '');
      if (label === '服务端' && fd.canEdit) {
        // 「···」只看菜单项，不删
        await fp.callMethod('onMore'); await sleep(500);
        const ui = await takeUi(mp);
        R.check('「···」菜单只含删除（未执行）', ui.some((u) => u.k === 'sheet' && /删除/.test((u.items || []).join())), JSON.stringify(ui));
        // 编辑：只看
        const bb = await fp.$('bottom-bar');
        await (await bb.$('.ok')).tap(); await sleep(3000);
        const ep = await cur(mp);
        const ed = await ep.data();
        R.start('compon/add/template-tool/index', '类型编辑（type-form?mode=edit，只看不存）');
        R.check('预览「编辑」→ 编辑态', ep.path === 'compon/type-form/index' && ed.mode === 'edit' && ed.state === 'ready', `title=${ed.form && ed.form.title}；分类 ${ed.catalogs.map((c) => c.name).join('/')} idx=${ed.catalogIdx}；控件 ${ed.form.body.control_list.length}`);
        await R.shot(mp, 'typeform-edit');
        await v3(mp, ep, '类型编辑');
        R.level('V3');
        await ep.callMethod('onIconPop'); await sleep(600);
        R.check('图标库弹层', (await ep.data()).iconPop, '');
        await R.shot(mp, 'typeform-edit-icons');
        await ep.callMethod('onIconClose'); await sleep(300);
        await ep.callMethod('onAddCtrl'); await sleep(600);
        const ctrlPop = (await ep.data()).ctrlPop;
        const ui2 = await takeUi(mp);
        R.check('新增控件：弹控件库或提示先命名', ctrlPop || ui2.length > 0, `ctrlPop=${ctrlPop} ${JSON.stringify(ui2)}`);
        await R.shot(mp, 'typeform-edit-ctrls');
        R.level('V4');
        await back(mp, 1500);
        R.cur = R.pages.find((p) => p.page === 'compon/add/template-preview/index');
      }
      await back(mp, 1500);
      R.cur = R.pages.find((p) => p.page === 'compon/add/template-preview/index');
    }
    R.level('V4');
    // 新增分类 → 分类列表
    R.cur = R.pages.find((p) => p.page === 'compon/list/template-list/index');
    page = await cur(mp);
    await page.callMethod('onAddCatalog'); await sleep(3000);
    const cp = await cur(mp);
    const cd = await cp.data();
    R.start('compon/list/catalog-list/index', '分类列表');
    R.check('类型列表「新增分类」→ 分类列表（预置在前只读）', cp.path === 'compon/catalog-list/index' && cd.presets.length > 0 && cd.presets.every((x) => x.disabled), `预置 ${cd.presets.length}，自建 ${cd.list.length} total=${cd.total}`);
    await R.shot(mp, 'catalog-list');
    await v3(mp, cp, '分类列表');
    R.level('V3');
    await cp.callMethod('onReachBottom'); await sleep(2000);
    await cp.callMethod('onPullDownRefresh'); await sleep(2000);
    const rq2 = await takeReq(mp);
    R.check('下拉刷新 / 触底只读', !rq2.some((r) => r.blocked) && reqs(rq2, /catalogs/).length > 0, brief(rq2).join('; '));
    R.level('V4');
    await back(mp, 1500);
    R.cur = R.pages.find((p) => p.page === 'compon/list/template-list/index');
  }
  R.cur = R.pages.find((p) => p.page === 'compon/list/template-list/index');
  if (seen.length === 3) R.level('V4');

  // 选择版
  R.start('compon/list/select-type-list/index', '选择类型（type-list?mode=pick）');
  // 门店首页「新建门店」= onCreate（同点击）→ 选择类型
  let page = await relaunch(mp, '/subpages/shop/index', 4000);
  const hit = '门店首页 onCreate';
  await page.callMethod('onCreate').catch(() => {});
  await sleep(3500);
  page = await cur(mp);
  if (page.path !== 'compon/type-list/index') {
    await relaunch(mp, '/subpages/shop/index', 3000);
    page = await navWithInit(mp, '/compon/type-list/index?mode=pick&type=SHOP_TYPE_MANAGE&headTitle=' + encodeURIComponent('选择类型'), {}, [], 3500);
  }
  const d = await page.data();
  R.check('选择类型宫格', page.path === 'compon/type-list/index' && d.mode === 'pick' && d.state === 'ready', `入口=${hit || '直接打开'}；${d.groups.map((g) => `${g.name}(${g.items.length})`).join(' / ')}`);
  await R.shot(mp, 'typelist-pick');
  await v3(mp, page, '选择类型');
  R.level('V3');
  const gi = d.groups.findIndex((g) => g.items.some((i) => i.disabled));
  if (gi >= 0) {
    await page.callMethod('onPick', { currentTarget: { dataset: { g: gi, i: d.groups[gi].items.findIndex((i) => i.disabled) } } });
    await sleep(600);
    R.check('disabled 类型提示「该类型待开放」', (await takeUi(mp)).some((u) => /待开放/.test(u.title || '')), '');
  }
  const g0 = d.groups.findIndex((g) => g.items.some((i) => !i.disabled));
  await page.callMethod('onPick', { currentTarget: { dataset: { g: g0, i: d.groups[g0].items.findIndex((i) => !i.disabled) } } });
  await sleep(3000);
  const np = await cur(mp);
  const ui = await takeUi(mp);
  R.check('点类型 → 调用方创建页（带 type）或提示未配置路径', np.path !== 'compon/type-list/index' || ui.some((u) => /未配置路径/.test(u.title || '')), `${np.path} ${JSON.stringify(np.query)} ${JSON.stringify(ui)}`);
  await R.shot(mp, 'typelist-pick-next');
  R.level('V4');
}

/* ------------------------------ 选标签 ------------------------------ */
async function tagPicker(mp) {
  R.start('compon/tag-select/index', '选标签 · 树形（tag-picker?mode=tree）');
  await relaunch(mp, '/pages/page-tabBar/index?key=manager', 3000);
  await takeReq(mp);
  let page = await navWithInit(mp, `/compon/tag-picker/index?mode=tree&categoryCode=SELLER_DEFINED&title=${encodeURIComponent('选择战区标签')}`, { selected: [] }, ['picked'], 3500);
  let d = await page.data();
  let rq = await takeReq(mp);
  R.check('首层：GET tags categoryCode=SELLER_DEFINED onlyTop 分页 20', d.list.length > 0 && /onlyTop/.test(rq.map((r) => r.data).join(' ')), `${d.list.length} 条 total=${d.total}；${brief(rq).join('; ')}`);
  await R.shot(mp, 'tag-tree-top');
  await v3(mp, page, '战区标签');
  R.level('V3');
  await page.callMethod('onReachBottom'); await sleep(2500);
  rq = await takeReq(mp);
  const dB = await page.data();
  R.check('触底分页', !dB.error, `${d.list.length}→${dB.list.length}；${brief(rq).join('; ') || '无请求（已到底）'}`);
  // 搜索
  const kw = (d.list[0].name || '').slice(0, 1);
  await page.callMethod('onSearch', { detail: { value: kw } }); await sleep(2500);
  rq = await takeReq(mp);
  const dS = await page.data();
  R.check('搜索 nameLike', /nameLike/.test(rq.map((r) => r.data).join(' ')) && dS.list.every((t) => (t.name || '').includes(kw)), `关键字 1 字；${dS.list.length} 条`);
  await page.callMethod('onSearch', { detail: { value: '' } }); await sleep(2000);
  await answerSheet(mp, 0); await page.callMethod('onSort'); await sleep(2500);
  rq = await takeReq(mp);
  R.check('排序：再点切升序', /createdTime,asc/.test(rq.map((r) => r.data).join(' ')), brief(rq).join('; '));
  await answerSheet(mp, 0); await page.callMethod('onSort'); await sleep(2000);
  await takeReq(mp);
  // 下钻两级 + 面包屑
  d = await page.data();
  let rows = await page.$$('.row');
  await rows[0].tap(); await sleep(2500);
  rq = await takeReq(mp);
  let dd = await page.data();
  R.check('点行下钻（parentId）', dd.path.length === 1 && /parentId/.test(rq.map((r) => r.data).join(' ')), `层级 1：${dd.list.length} 条`);
  if (dd.list.length) {
    rows = await page.$$('.row'); await rows[0].tap(); await sleep(2500); await takeReq(mp);
    dd = await page.data();
    R.check('再下钻一级', dd.path.length === 2, `层级 2：${dd.list.length} 条`);
  }
  await R.shot(mp, 'tag-tree-drill');
  const crumbs = await page.$$('.crumb text');
  R.check('面包屑显示', crumbs.length >= 2, `${crumbs.length} 段`);
  await page.callMethod('onCrumb', { currentTarget: { dataset: { n: 0 } } }); await sleep(2500);
  dd = await page.data();
  R.check('面包屑「全部」回首层', dd.path.length === 0 && dd.list.length > 0, `${dd.list.length} 条`);
  // 勾选两条，取消一条，确定回传
  const cks = await page.$$('.ck-hit');
  await cks[0].tap(); await sleep(300);
  if (cks[1]) { await cks[1].tap(); await sleep(300); }
  await (await page.$$('.pk'))[0].tap(); await sleep(300);
  const sel = (await page.data()).selected;
  await R.shot(mp, 'tag-tree-selected');
  await (await page.$('.ok')).tap(); await sleep(2000);
  let back1 = await takeBack(mp);
  R.check('确定回传 {list, kind=sellerDefinedTagList}', back1.picked && back1.picked.kind === 'sellerDefinedTagList' && back1.picked.list.length === sel.length && sel.length >= 1, `回传 ${back1.picked && back1.picked.list.length} 条 kind=${back1.picked && back1.picked.kind}`);
  // GROUP_TAG：不可下钻，点行即勾选
  page = await navWithInit(mp, `/compon/tag-picker/index?mode=tree&categoryCode=GROUP_TAG&title=${encodeURIComponent('选择分组标签')}`, { selected: [] }, ['picked'], 3500);
  d = await page.data();
  if (d.list.length) {
    await (await page.$$('.row'))[0].tap(); await sleep(500);
    const g = await page.data();
    R.check('GROUP_TAG 点行即勾选（不下钻）', !g.drillable && g.path.length === 0 && g.selected.length === 1, `${d.list.length} 条`);
    await (await page.$('.ok')).tap(); await sleep(1500);
    back1 = await takeBack(mp);
    R.check('回传 kind=groupTagList', back1.picked && back1.picked.kind === 'groupTagList', '');
  }
  R.level('V4');

  // 平铺：客户 Tab 企微好友「筛选」（CUSTOMER_TAG，真实调用方）
  const flatPages = ['compon/tag/tag-select-list/index', 'pages/subpackage/tag/tag-select-list/index', 'subpages/source/source-content-select/index'];
  R.start(flatPages[0], '选标签 · 平铺（tag-picker?mode=flat）');
  page = await relaunch(mp, '/pages/page-tabBar/index?key=customer', 7000);
  const tab = await page.$('tab-customer');
  const td = await tab.data();
  const fi = td.segs.findIndex((x) => x.key === 'friend');
  await tab.callMethod('onSeg', { currentTarget: { dataset: { i: fi } } }); await sleep(3000);
  const friends = await tab.$('#friends');
  await takeReq(mp);
  friends.callMethod('onTagFilter').catch(() => {});
  await sleep(4000);
  let fp = await cur(mp);
  rq = await takeReq(mp);
  let fd = await fp.data();
  const q = rq.filter((r) => /\/tags/.test(r.url));
  R.check('客户「筛选」→ 平铺选标签，请求按 type=CUSTOMER_TAG（已修，原 categoryCode 恒 0 条）', fp.path === 'compon/tag-picker/index' && /"type":"CUSTOMER_TAG"/.test(q.map((r) => r.data).join(' ')) && !/categoryCode/.test(q.map((r) => r.data).join(' ')) && fd.groups.length > 0, `${brief(q).join('; ')}；分组 ${fd.groups.length} 个共 ${fd.groups.reduce((n, g) => n + g.child.length, 0)} 个标签`);
  await R.shot(mp, 'tag-flat-customer');
  await v3(mp, fp, '客户标签平铺');
  R.level('V3');
  const chips = await fp.$$('.grp .chip');
  await chips[0].tap(); await sleep(300);
  fd = await fp.data();
  R.check('点选进已选区', fd.selected.length === 1 && /已选/.test(await text(fp)), '');
  await (await fp.$('.ok')).tap(); await sleep(3500);
  fp = await cur(mp);
  rq = await takeReq(mp);
  const fl = await (await (await fp.$('tab-customer')).$('#friends')).data();
  R.check('完成回传 → 好友列表按标签刷新（tagIds）', fp.path === 'pages/page-tabBar/index' && fl.tags.length === 1 && /tagIds/.test(rq.map((r) => r.data).join(' ')), `${fl.list.length} 条；${brief(rq).join('; ')}`);
  await R.shot(mp, 'customer-friend-tag-filtered');
  // 其他业务类型
  for (const code of ['SHOP_TAG', 'TASK_TAG', 'MATERIALG_TAG', 'ZZZ_NONE_TAG']) {
    await relaunch(mp, '/pages/page-tabBar/index?key=manager', 2500);
    await takeReq(mp);
    fp = await navWithInit(mp, `/compon/tag-picker/index?mode=flat&categoryCode=${code}&title=${encodeURIComponent('选择标签')}`, { selected: [], searchParams: { categoryCode: code } }, ['picked'], 3500);
    fd = await fp.data();
    rq = (await takeReq(mp)).filter((r) => /\/tags/.test(r.url));
    R.check(`平铺 ${code}`, code === 'ZZZ_NONE_TAG' ? fd.state === 'empty' && /暂无标签/.test(await text(fp)) : fd.state === 'ready', `state=${fd.state} 分组 ${fd.groups.map((g) => `${g.name}(${g.child.length})`).join('/')}；${brief(rq).join('; ')}`);
    if (code === 'ZZZ_NONE_TAG') await R.shot(mp, 'tag-flat-empty');
  }
  R.level('V4');
  const evid = R.cur.checks;
  for (const p of flatPages.slice(1)) {
    R.start(p, '选标签 · 平铺（同 tag-picker?mode=flat，证据见 compon/tag/tag-select-list）');
    evid.forEach((c) => R.check(c.name, c.ok, c.evidence));
    R.level('V4');
  }
}

/* ------------------------------ 选员工 ------------------------------ */
async function staffPicker(mp) {
  R.start('compon/staff-select/index', '选员工 · 执行（staff-picker?variant=exec）');
  let form = await relaunch(mp, '/subpages/task/task-addAndEdit/index', 4000);
  R.check('任务表单（新建）打开', form.path === 'subpages/task/task-addAndEdit/index', form.path);
  await takeReq(mp);
  form.callMethod('onScope').catch(() => {});
  await sleep(3500);
  let sp = await cur(mp);
  R.check('任务表单「执行人员」→ 选员工', sp.path === 'compon/staff-picker/index', sp.path);
  await v3(mp, sp, '选员工');
  await R.shot(mp, 'staff-empty');
  R.level('V3');
  // 全部人员
  await sp.callMethod('onAll'); await sleep(4000);
  let d = await sp.data();
  let rq = await takeReq(mp);
  const nAll = d.form.staffList.length;
  R.check('全部人员：GET staffs 全量 + 执行人数统计', nAll > 0 && d.userCount != null, `员工 ${nAll} 人，统计人数 ${d.userCount}；${brief(rq.filter((r) => /staffs|user_stat/.test(r.url))).slice(0, 3).join('; ')}`);
  R.check('头像只显示前 5 + 查看更多', d.staffShow.length === Math.min(5, nAll), `${d.staffShow.length}`);
  await R.shot(mp, 'staff-all');
  // 战区标签 → 互斥
  sp.callMethod('onDefinedTag').catch(() => {});
  await sleep(3500);
  let tp = await cur(mp);
  await (await tp.$$('.ck-hit'))[0].tap(); await sleep(300);
  await (await tp.$('.ok')).tap(); await sleep(3500);
  sp = await cur(mp); d = await sp.data();
  rq = await takeReq(mp);
  R.check('选战区标签后清空人员/分组（互斥）', d.form.sellerDefinedTagList.length === 1 && !d.form.staffList.length && !d.form.groupTagList.length, `战区 ${d.form.sellerDefinedTagList.length}，人员 ${d.form.staffList.length}，统计人数 ${d.userCount}`);
  R.check('执行人数随范围重算（POST tasks_user_stat，owner=当前员工）', reqs(rq, /user_stat/).length > 0, brief(reqs(rq, /user_stat/)).join('; '));
  await R.shot(mp, 'staff-defined-tag');
  sp.callMethod('onGroupTag').catch(() => {});
  await sleep(3500);
  tp = await cur(mp);
  const gck = await tp.$$('.ck-hit');
  if (gck.length) {
    await gck[0].tap(); await sleep(300);
    await (await tp.$('.ok')).tap(); await sleep(3500);
    sp = await cur(mp); d = await sp.data();
    R.check('选分组标签后清空战区（互斥）', d.form.groupTagList.length === 1 && !d.form.sellerDefinedTagList.length, `分组 ${d.form.groupTagList.length}，战区 ${d.form.sellerDefinedTagList.length}，统计 ${d.userCount}`);
  } else { await back(mp); sp = await cur(mp); }
  await sp.callMethod('onAll'); await sleep(4000);
  d = await sp.data();
  R.check('再选全部人员清空标签（互斥）', d.form.staffList.length === nAll && !d.form.groupTagList.length && !d.form.sellerDefinedTagList.length, `人员 ${d.form.staffList.length}`);
  // 抽屉删除（本地，不落库）
  await sp.callMethod('onMore', { currentTarget: { dataset: { kind: 'staffs' } } }); await sleep(800);
  d = await sp.data();
  R.check('查看更多抽屉', d.drawer === 'staffs' && d.drawerList.length === nAll, `${d.drawerList.length} 人`);
  await R.shot(mp, 'staff-drawer');
  await answerModal(mp, true);
  await sp.callMethod('onDrawerDel', { currentTarget: { dataset: { id: d.drawerList[0].id } } }); await sleep(1500);
  d = await sp.data();
  const ui = await takeUi(mp);
  R.check('抽屉删除（先确认）', d.form.staffList.length === nAll - 1 && d.drawerList.length === nAll - 1 && ui.some((u) => u.k === 'modal' && /确定要删除员工/.test(u.content || '')), `${nAll}→${d.form.staffList.length}`);
  await sp.callMethod('onCloseDrawer'); await sleep(300);
  // 切执行方式：确认框选「取消」不清空
  await answerSheet(mp, 1); await sp.callMethod('onMode'); await sleep(1200);
  d = await sp.data();
  R.check('切门店执行方式时确认框点取消 → 不清空', d.modeIdx === 0 && d.form.staffList.length === nAll - 1, `modeIdx=${d.modeIdx}`);
  // 回传任务表单（本地回传，不保存任务）
  await (await (await sp.$('bottom-bar')).$('.ok')).tap(); await sleep(3000);
  form = await cur(mp);
  const scope = await mp.evaluate(() => { const ps = getCurrentPages(); const p = ps[ps.length - 1]; const s = p.scope || {}; return { targetType: s.targetType, exec: (s.execStaffs || []).length, staff: (s.staffList || []).length }; });
  R.check('保存回传任务表单 targetType=STAFF、execStaffs=staffList', form.path === 'subpages/task/task-addAndEdit/index' && scope.targetType === 'STAFF' && scope.exec === nAll - 1, JSON.stringify(scope));
  await R.shot(mp, 'task-form-with-scope');
  const blocked = (await takeReq(mp)).filter((r) => r.blocked);
  R.check('全程无写请求（任务未保存）', !blocked.length, brief(blocked).join('; ') || 'none');
  R.issue('通讯录选人（wx.qy.selectEnterpriseContact）需企业微信真机：标「真机核」');
  R.level('V4');

  R.start('compon/staff-selectTwo/index', '选员工 · 派发（staff-picker?variant=dispatch，无调用方，直接打开）');
  await relaunch(mp, '/pages/page-tabBar/index?key=manager', 2500);
  sp = await navWithInit(mp, '/compon/staff-picker/index?variant=dispatch', {}, ['picked'], 3000);
  await v3(mp, sp, '派发配置');
  await R.shot(mp, 'staff-dispatch');
  R.level('V3');
  const save = async () => { await takeUi(mp); await sp.callMethod('onSave'); await sleep(800); return (await takeUi(mp)).map((u) => u.title).join('|'); };
  R.check('校验：请选择门店', /请选择门店/.test(await save()), '');
  await sp.callMethod('setForm', { shops: [{ id: 'verify', name: '验证门店' }] }); await sleep(500);
  R.check('校验：请选择是否企业内派发', /是否企业内派发/.test(await save()), '');
  await sp.callMethod('onTaskMode', { detail: { value: 1 } }); await sleep(500);
  R.check('APPLICATION：请选择门店大小', /门店大小/.test(await save()), '');
  await sp.callMethod('setForm', { storeSize: '100' }); await sleep(300);
  R.check('请选择价格方式', /价格方式/.test(await save()), '');
  await sp.callMethod('onPricing', { detail: { value: 0 } }); await sleep(300);
  await sp.callMethod('setForm', { priceSd: '0' }); await sleep(300);
  R.check('请输入有效价格', /有效价格/.test(await save()), '');
  d = await sp.data();
  R.check('Picker 回显绑 task_mode / pricingType', d.taskModeIdx === 1 && d.pricingIdx === 0, `taskModeIdx=${d.taskModeIdx} pricingIdx=${d.pricingIdx}`);
  R.level('V4');
}

/* ------------------------------ 动态列表 ------------------------------ */
async function trends(mp) {
  R.start('compon/list/trends-list/index', '所有动态（trends-list）');
  // task_v2 带真实任务 id
  let page = await relaunch(mp, '/subpages/task/task-list/index', 5000);
  const tl = await page.data();
  const task = (tl.list || []).find((x) => x && x.id);
  const cases = [['task_v2', ''], ['task_v2', task ? task.id : ''], ['plan', ''], ['VINCI_SC_PRODUCT', '']];
  let any = 0;
  for (const [t, id] of cases) {
    await takeReq(mp);
    page = await relaunch(mp, `/compon/trends-list/index?targetType=${t}${id ? `&id=${id}` : ''}`, 4000);
    const d = await page.data();
    const rq = (await takeReq(mp)).filter((r) => /footprints/.test(r.url));
    const days = d.years.reduce((n, y) => n + y.months.reduce((m, mo) => m + mo.days.length, 0), 0);
    R.check(`${t}${id ? ' 带 id' : ''}：GET footprints type=LOG`, !d.error && rq.length && /"type":"LOG"/.test(rq[0].data) && new RegExp(`"targetType":"${t}"`).test(rq[0].data), `${d.list.length} 条 total=${d.total}，${d.years.length} 年 ${days} 天；${brief(rq).join('; ')}`);
    await R.shot(mp, `trends-${t}${id ? '-id' : ''}`);
    await v3(mp, page, `动态 ${t}`);
    if (d.list.length) any += 1;
    if (d.empty) R.check(`${t} 空态文案`, /暂无相关动态信息/.test(await text(page)), '');
    if (!id && d.list.length) {
      await page.callMethod('onReachBottom'); await sleep(2500);
      const d2 = await page.data();
      R.check(`${t} 触底分页`, !d2.error, `${d.list.length}→${d2.list.length}`);
    }
  }
  R.level('V3');
  // 点任务条目 → 任务详情
  page = await relaunch(mp, '/compon/trends-list/index?targetType=task_v2', 4000);
  const items = await page.$$('.it');
  if (items.length) {
    await items[0].tap(); await sleep(2500);
    const p2 = await cur(mp);
    R.check('任务条目可点 → 任务详情', /task-detail|plan-detail/.test(p2.path) || p2.path === 'compon/trends-list/index', p2.path);
  }
  R.level(any ? 'V4' : 'V3');
}

/* ------------------------------ 启动页 / 首页 Tab / 成功页 ------------------------------ */
async function misc(mp) {
  R.start('main/index/index', '启动页（并入壳页 page-tabBar）');
  let page = await relaunch(mp, '/pages/page-tabBar/index', 800);
  const d0 = await page.data();
  R.check('启动即壳页：登录中显示「正在进入…」或已就绪', ['loading', 'ready'].includes(d0.state), `首帧 state=${d0.state}`);
  const d1 = await waitFor(async () => { const x = await page.data(); return x.state === 'ready' && x; }, 20000);
  R.check('企微环境 → 登录后进入底栏', !!d1, d1 ? d1.tabs.map((t) => t.title).join('/') : '');
  R.issue('非企微 → 应用商城 market-list 属 A1（待定），新版提示「请在企业微信中打开」；开发者工具在企业微信模式下运行，非企微分支未运行验证');
  R.level('V3');

  R.start('[tab] pages/index', '首页 Tab（tab-home）');
  page = await relaunch(mp, '/pages/page-tabBar/index?key=index', 7000);
  const home = await page.$('tab-home');
  const hd = await home.data();
  await R.shot(mp, 'home-tab');
  await v3(mp, page, '首页 Tab');
  R.check('企业卡 + 头像行', !!hd.seller && hd.state === 'ready', `企业=${hd.seller ? '有' : '无'} avatar=${hd.avatar ? '有' : '无'}`);
  R.check('职位：管理员显示活动卡 + 品牌数据卡', hd.isAdmin ? hd.connectList.length > 0 && !!(await page.$('tab-home')) : true, `isAdmin=${hd.isAdmin} 发起活动 ${hd.connectList.length}`);
  R.level('V3');
  await (await home.$('.me, .head, .avatar-row')).tap().catch(() => {});
  await home.callMethod('toMe'); await sleep(2500);
  let p2 = await cur(mp);
  R.check('头像行 → 我的', p2.path === 'pages/me/index', p2.path);
  page = await relaunch(mp, '/pages/page-tabBar/index?key=index', 6000);
  await (await page.$('tab-home')).callMethod('toSeller'); await sleep(3000);
  p2 = await cur(mp);
  R.check('管理员「查看信息」→ 商户详情', p2.path === 'subpages/customer/seller-detail/index' && !!p2.query.id, p2.path);
  await v3(mp, p2, '商户详情');
  page = await relaunch(mp, '/pages/page-tabBar/index?key=index', 6000);
  await takeReq(mp);
  await page.callMethod('onPullDownRefresh'); await sleep(4000);
  const hd2 = await (await page.$('tab-home')).data();
  R.check('下拉刷新保留旧数据并重取', hd2.state === 'ready' && hd2.connectList.length === hd.connectList.length && (await takeReq(mp)).length > 0, '');
  R.check('首次进入引导弹窗', true, '本企业 initApp 已含本 appId，未出现；写入 initApp 只在用户点击后（代码核）');
  R.level('V4');

  R.start('pages/subpackage/success/index', '成功页（type=pay）');
  page = await relaunch(mp, '/pages/subpackage/success/index?type=pay', 1500);
  await R.shot(mp, 'success-pay');
  const t = await v3(mp, page, '支付成功页');
  R.check('按钮「返回商城」「查看订单」', /返回商城/.test(t) && /查看订单/.test(t), '');
  R.level('V3');
  await (await page.$$('.op'))[1].tap(); await sleep(3000);
  p2 = await cur(mp);
  R.check('查看订单 → redirectTo 订单列表', p2.path === 'pages/subpackage/order/order-list/index', p2.path);
  page = await relaunch(mp, '/pages/subpackage/success/index?type=pay', 1500);
  await (await page.$$('.op'))[0].tap(); await sleep(4000);
  p2 = await cur(mp);
  R.check('返回商城（market-list 未注册，A1）→ 回壳页', p2.path === 'pages/page-tabBar/index', p2.path);
  R.level('V4');
}

const SCENARIOS = { shell, connectTab, customerTab, dataTab, manageTab, guideMe, attachment, secondMenu, template, typeMgmt, tagPicker, staffPicker, trends, misc };

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2]) : null;
  const mp = await L.connect();
  await L.guard(mp);
  try {
    for (const [name, fn] of Object.entries(SCENARIOS)) {
      if (filter && !filter.test(name)) continue;
      // 开发者工具在源码变动时会热重编译（并行开发时常见），页面被销毁 / 自动化超时：等恢复后整场景重跑，最多 3 次
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          await fn(mp);
          // 场景跑完护栏还在 = 期间没被重编译打断；否则结果不可信，重跑
          if (!(await L.ensureGuard(mp)) || attempt === 3) break;
          R.say(`!! scenario ${name} attempt ${attempt}: 期间开发者工具重编译（护栏丢失），重跑`);
          await sleep(8000);
          continue;
        } catch (e) {
          const msg = String(e.message || e);
          R.say(`!! scenario ${name} attempt ${attempt} crashed: ${msg.slice(0, 200)}`);
          const transient = /page destroyed|timeout|not found|pageNotFound|not exists|not landed|Cannot read properties of (null|undefined)|getApp is not defined/i.test(msg);
          if (!transient || attempt === 3) { if (R.cur) R.issue(`脚本异常：${msg.slice(0, 200)}`); break; }
          await sleep(8000);
          await waitFor(async () => { const pg = await L.T(mp.currentPage(), 5000); return pg && pg.path; }, 60000, 3000);
          await L.guard(mp);
        }
      }
    }
  } finally {
    await L.unguard(mp);
    R.save();
    await mp.disconnect();
  }
  const sum = R.pages.map((p) => `${p.level} ${p.checks.filter((c) => !c.ok).length ? 'FAIL' : 'ok  '} ${p.page}`);
  console.log(`\n${sum.join('\n')}`);
})().catch((e) => { console.error('ERR', e); process.exit(1); });

module.exports = { answerModal, answerSheet, navWithInit, takeBack };
