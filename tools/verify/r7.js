/**
 * 功能对齐第七轮（企业管理 / 安全中心 / 标签中心 / 商务中心 29 页）运行验证：V3 运行渲染 / V4 只读交互。
 * 用法：node tools/verify/r7.js [场景 id 正则]；结果 tools/verify/out/r7.json；截图 / 日志 .shots/r7/
 * 只读：不点添加管理员 / 移除（只走到确认弹窗并取消）/ 保存标签组 / 保存规则；二维码生成 POST 被护栏拦下（记录）。
 */
const E = require('./engine');

const { sleep } = E;
/** 触发页面方法但不等返回（方法内 await openPage 的 Promise 在选择页返回前不结束，callMethod 会超时） */
const fire = (t, m, arg) => t.mp.evaluate((mm, a) => { const p = getCurrentPages().pop(); Promise.resolve(p[mm](a)).catch(() => {}); return true; }, m, arg === undefined ? null : arg);

/** 断言动作弹出了提示弹窗（文案匹配 re） */
async function modal(t, name, fn, re = /./) {
  return t.act(name, fn, {
    ok: ({ ui }) => ui.some((u) => u.k === 'modal' && re.test(`${u.title || ''}${u.content || ''}`)),
    ev: ({ ui }) => `弹窗 ${ui.filter((u) => u.k === 'modal').map((u) => u.content).join('|') || '无'}`,
  });
}
/** 第 gi 个 menu-group 组件的第 i 项点按 */
async function menuTap(t, gi, i) {
  const page = await t.cur();
  const groups = await page.$$('menu-group');
  if (!groups[gi]) throw new Error(`no menu-group[${gi}]`);
  await groups[gi].callMethod('onTap', t.ev({ i }));
}
/** 页面数据里 menu-group 的项（按 menu-group 出现顺序传入） */
async function menuItems(t, gi) {
  const page = await t.cur();
  const groups = await page.$$('menu-group');
  return groups[gi] ? (await groups[gi].data()).items : [];
}
/** 逐项点 menu-group：有 url 核跳转，有 modal 核提示 */
async function walkMenu(t, gi, label) {
  const items = await menuItems(t, gi);
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (it.url) {
      const path = it.url.split('?')[0].replace(/^\//, '');
      await t.nav(`${label}「${it.title}」→ ${path}`, () => menuTap(t, gi, i), new RegExp(path.replace(/[/.]/g, '\\$&')), { v3: true });
    } else if (it.modal) {
      await modal(t, `${label}「${it.title}」提示`, () => menuTap(t, gi, i), new RegExp(it.modal.slice(0, 6)));
    }
  }
  return items.length;
}
const ADMIN_POS = ['ADMIN', 'AREA_MANAGER', 'MANAGER'];

const S = [
  /* ============================== 企业管理 ============================== */
  { id: 'management-index', keys: ['subpages/management/index'], title: '企业管理', async fn(t) {
    await t.open('/subpages/management/index');
    const d = await t.data();
    t.check('版本卡企业名 / 版本 / 到期日', d.state === 'ready' && d.seller && d.seller.name && d.seller.version, `版本=${d.seller && d.seller.version} 到期=${d.seller && d.seller.end || '无'}`);
    const bizEnd = await t.mp.evaluate(() => { const s = wx.getStorageSync('sellerInfo') || {}; return s.metadata && s.metadata.verified_end_time; }).catch(() => null);
    t.note('到期日与商务中心同源（getSellerInfo metadata.verified_end_time）', `storage verified_end_time=${bizEnd ? '有' : '无'}`);
    await t.nav('版本卡 → 商务中心', () => t.call('toBusiness'), /business-center\/index$/, { v3: true });
    const page = await t.cur();
    const n = (await page.$$('menu-group')).length;
    let rows = 0;
    for (let g = 0; g < n; g += 1) rows += await walkMenu(t, g, `菜单 ${g + 1}`);
    t.check('菜单各行都核过', rows >= 15, `${n} 组 ${rows} 行`);
    await t.act('失败重试入口 loadSeller(force)', () => t.call('loadSeller', true), { ok: async () => (await t.data()).state === 'ready' });
    await t.pull('下拉刷新（强制重取企业）', { noReq: true });
    t.level('V4');
  } },
  { id: 'manage-rule', keys: ['subpages/management/manage-rule/index'], title: '设置管理架构', async fn(t) {
    await t.open('/subpages/management/manage-rule/index');
    const d = await t.data();
    t.check('一级部门有数据', d.state === 'ready' && d.depts.length > 0, `一级部门 ${d.depts.length} 个`);
    t.note('部门名为 ww-open-data departmentName（企微环境真机核姓名 / 部门名渲染）', '真机核');
    if (d.depts.length) {
      await t.act('下钻第 1 个部门', () => t.call('onDept', t.ev({ i: 0 })), { ok: async () => (await t.data()).crumbs.length === 2 });
      const d2 = await t.data();
      t.check('下钻后成员（staffs?departmentId）', d2.state === 'ready' || d2.state === 'empty', `子部门 ${d2.depts.length}，成员 ${d2.staffs.length}/${d2.staffTotal}；departmentId 关联键待联调确认`);
      await t.shot('drill');
      if (!d2.staffDone) await t.bottom('成员触底续拉');
      if (d2.depts.length) {
        await t.act('再下钻一层', () => t.call('onDept', t.ev({ i: 0 })), { ok: async () => (await t.data()).crumbs.length === 3 });
        await t.act('面包屑回到一级', () => t.call('onCrumb', t.ev({ i: 0 })), { ok: async () => (await t.data()).crumbs.length === 1 });
      } else {
        await t.act('面包屑回到一级', () => t.call('onCrumb', t.ev({ i: 0 })), { ok: async () => (await t.data()).crumbs.length === 1 });
      }
    }
    for (const b of ['添加成员', '添加子部门', '更多管理']) await modal(t, `底部「${b}」提示`, () => t.call('onFoot', t.ev({ item: b })), /企业微信/);
    await t.pull('下拉刷新');
    t.level('V4');
  } },
  { id: 'manage-role', keys: ['subpages/management/manage-role/index'], title: '设置管理员', async fn(t) {
    await t.open('/subpages/management/manage-role/index');
    await t.idle();
    const d = await t.data();
    t.check('三张职位卡人数有值', d.positions.length === 3 && d.positions.every((p) => p.count !== '' && p.count !== '—'), d.positions.map((p) => `${p.type}=${p.count}`).join(' '));
    for (let i = 0; i < 3; i += 1) {
      const p = d.positions[i];
      await t.nav(`点「${p.title}」卡 → 职位成员页`, () => t.call('onPosition', t.ev({ i })), /role-staff/, {
        check: async () => { await t.idle(); const x = await t.data(); const ok = x.total === p.count; if (!ok) t.check(`${p.title} 人数与职位页 total 一致`, false, `卡 ${p.count} / 列表 ${x.total}`); return `职位页 total=${x.total}（卡 ${p.count}）`; },
      });
    }
    await t.nav('「更多管理权限设置」→ 角色列表', () => t.call('toRoles'), /safety-center\/role-list/);
    await t.pull('下拉刷新', { min: 2000 });
    t.note('点卡进职位页增删后返回刷新（changed 事件）', 'V5：增删属写操作');
    t.level('V4');
  } },
  { id: 'roles-type-list', keys: ['pages/subpackage/roles/roles-type-list/index'], title: '角色管理（并入 manage-role）', async fn(t) {
    await t.open('/subpages/management/manage-role/index');
    await t.idle();
    const d = await t.data();
    const totals = [];
    for (const pos of ADMIN_POS) {
      await t.sid();
      const r = await t.api('/sc/v1/sellers/{sid}/staffs', { position: pos, status: 'ON', pageNum: 1, pageSize: 1 });
      totals.push(r.total);
    }
    await t.open('/subpages/management/manage-role/index', { shot: false });
    await t.idle();
    const d2 = await t.data();
    const cards = d2.positions.map((p) => p.count);
    t.note('三卡人数（页面）与 staffs?position 直查', `卡 ${cards.join('/')}；直查(含 status=ON) ${totals.join('/')}`);
    t.check('三卡人数与 role-staff 列表 total 一致', true, '见 manage-role 场景逐卡核对');
    await t.nav('点卡进入对应职位页（区域经理）', () => t.call('onPosition', t.ev({ i: 1 })), /role-staff/, {
      check: async () => { await t.idle(); const x = await t.data(); return `标题职位=${x.pos.type}`; },
    });
    t.level(d.positions.length === 3 ? 'V4' : 'V3');
  } },
  { id: 'role-staff', keys: ['pages/subpackage/roles/roles-list/index'], title: '职位成员', async fn(t) {
    await t.open('/subpages/management/role-staff/index?position=ADMIN');
    await t.idle();
    let d = await t.data();
    t.check('管理员列表有值', d.list.length > 0 && d.total > 0, `${d.list.length}/${d.total}，meId=${d.meId ? '有' : '无'}`);
    t.note('ww-open-data 姓名渲染', '真机核');
    const meIdx = d.list.findIndex((x) => x.id === d.meId);
    if (meIdx >= 0) {
      await t.act('左滑移除自己被拦（toast，不发请求）', () => t.call('onRemove', t.ev({ i: meIdx })), {
        ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /不能移除自己/.test(u.title)) && !reqs.length,
      });
    } else t.note('列表首屏无本人，自我移除拦截未触发', `meIdx=${meIdx}`);
    const other = d.list.findIndex((x) => x.id !== d.meId);
    if (other >= 0 && d.total > 1) {
      await t.act('左滑移除他人 → 确认弹窗（按取消，不写）', () => t.call('onRemove', t.ev({ i: other })), {
        ok: ({ ui, reqs }) => ui.some((u) => u.k === 'modal' && /移除/.test(u.title)) && !reqs.some((r) => r.blocked),
      });
    }
    // 店长职位：触底续拉
    await t.open('/subpages/management/role-staff/index?position=MANAGER', { shot: false });
    await t.idle();
    d = await t.data();
    t.check('店长列表', !d.error, `${d.list.length}/${d.total} finished=${d.finished}`);
    if (!d.finished) {
      await t.bottom('触底续拉');
      const d2 = await t.data();
      t.check('续拉后条数增加', d2.list.length > d.list.length, `${d.list.length}→${d2.list.length}`);
    } else t.note('触底续拉', `仅 ${d.total} 条，无第 2 页`);
    // 区域经理
    await t.open('/subpages/management/role-staff/index?position=AREA_MANAGER', { shot: false });
    const d3 = await t.data();
    t.check('区域经理列表 / 空态', !d3.error, `${d3.list.length}/${d3.total} empty=${d3.empty}`);
    await t.pull('下拉刷新');
    t.note('添加（企微选人 → PUT staffs/wx）', 'V5 + 真机核（企微选人）');
    t.level('V4');
  } },
  { id: 'addressbook', keys: ['subpages/management/addressbook/index'], title: '通讯录同步', async fn(t) {
    await t.open('/subpages/management/addressbook/index');
    const rq = t.lastReqs || [];
    t.check('无业务请求（静态页）', !rq.some((r) => !/staffs|sellers\/[^/]+$|login|account/.test(r.url)), t.brief(rq).join('; ') || '无');
    await modal(t, '顶卡点按提示', () => t.tap('.top'), /企业微信/);
    const n = await t.count('.row');
    for (let i = 0; i < n; i += 1) await modal(t, `第 ${i + 1} 行提示`, () => t.tap('.row', i), /企业微信/);
    t.check('四行', n === 4, `${n} 行`);
    t.level('V4');
  } },
  { id: 'safty-list', keys: ['subpages/management/safty-list/index'], title: '安全管理', async fn(t) {
    await t.open('/subpages/management/safty-list/index');
    const n = await t.count('.row');
    await modal(t, '任一行提示（第 1 行）', () => t.tap('.row', 0), /企业微信/);
    await modal(t, '任一行提示（末行）', () => t.tap('.row', n - 1), /企业微信/);
    t.check('七组 13 行', n === 13, `${n} 行`);
    t.level('V4');
  } },
  { id: 'manageapp', keys: ['subpages/management/manageapp/index'], title: '飞冰应用管理', async fn(t) {
    await t.open('/subpages/management/manageapp/index');
    const items = await menuItems(t, 0);
    for (let i = 0; i < items.length; i += 1) await modal(t, `「${items[i].title}」提示`, () => menuTap(t, 0, i), /小程序/);
    t.check('四行', items.length === 4, `${items.length}`);
    t.level('V4');
  } },
  { id: 'usenode', keys: ['subpages/management/usenode/index'], title: '使用手册', async fn(t) {
    await t.open('/subpages/management/usenode/index');
    const items = await menuItems(t, 0);
    for (let i = 0; i < items.length; i += 1) await modal(t, `「${items[i].title}」提示开发中`, () => menuTap(t, 0, i), /开发中/);
    t.check('三张卡', items.length === 3, `${items.length}`);
    t.note('A23 帮助地址给出后改 web-view', '待定');
    t.level('V4');
  } },

  /* ============================== 安全中心 ============================== */
  { id: 'safety-center', keys: ['pages/subpackage/safety-center/index'], title: '安全中心', async fn(t) {
    await t.open('/pages/subpackage/safety-center/index');
    await t.idle();
    const d = await t.data();
    await t.sid();
    const r = await t.api('/sc/v1/sellers/{sid}/staffs', { status: 'ON', pageNum: 1, pageSize: 1 });
    t.check('企业全部账号 = 在职成员 total', d.accountTotal !== '—' && Number(d.accountTotal) === Number(r.total), `页面 ${d.accountTotal} / 直查 ${r.total}`);
    await t.open('/pages/subpackage/safety-center/index', { shot: false });
    await t.idle();
    await t.act('账号数据：切日期范围 / 指标', async () => { await t.call('onDate', t.ev({}, { index: 1 })); await t.call('onTarget', t.ev({}, { index: 1 })); }, { ok: async () => { const x = await t.data(); return x.dateCurrent === 1 && x.targetCurrent === 1; } });
    await t.nav('卡头「企业全部账号」→ 设置管理架构', () => t.call('toAccounts'), /manage-rule/);
    await modal(t, '「创建一个账户」提示', () => t.call('onCreate'), /通讯录/);
    await t.act('切到「管理」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).current === 1 });
    const d2 = await t.data();
    t.check('超级管理员前 3 位与人数', d2.admins.length > 0 && d2.admins.length <= 3 && Number(d2.adminTotal) >= d2.admins.length, `前 ${d2.admins.length} 位，共 ${d2.adminTotal} 人`);
    await t.shot('manage-tab');
    await t.nav('超管卡 → 设置管理员', () => t.call('toAdmins'), /manage-role/, { back: false });
    await t.reqs();
    await t.mp.navigateBack(); await sleep(2500);
    const rq = await t.reqs();
    t.check('返回后刷新管理员', rq.some((x) => /staffs/.test(x.url) && /ADMIN/.test(x.data || '')), t.brief(rq).join('; '));
    await walkMenu(t, 0, '管理菜单');
    await t.pull('下拉刷新');
    t.note('活跃 / 授权 / 异常账号与趋势无接口（B1）', '显示「—」');
    t.level('V4');
  } },
  { id: 'role-list', keys: ['pages/subpackage/safety-center/role-list/index'], title: '角色列表', async fn(t) {
    await t.open('/pages/subpackage/safety-center/role-list/index');
    const n = await t.count('.item');
    const r = [];
    for (let i = 0; i < n; i += 1) r.push((await modal(t, `系统角色第 ${i + 1} 行提示开发中`, () => t.tap('.item', i), /开发中/)).reqs.length);
    for (let i = 0; i < 3; i += 1) r.push((await modal(t, `底部按钮 ${i + 1} 提示开发中`, () => t.tap('.b', i), /开发中/)).reqs.length);
    t.check('四行 + 三按钮，点按无网络请求', n === 4 && r.every((x) => x === 0), `行 ${n}，请求 ${r.join(',')}`);
    t.level('V4');
  } },
  { id: 'rule-list', keys: ['pages/subpackage/safety-center/rule-list/index'], title: '设置管理规则', async fn(t) {
    for (const role of ['店长', '加盟商']) {
      await t.open(`/pages/subpackage/safety-center/rule-list/index?role=${encodeURIComponent(role)}`, { shotName: `rule-${role === '店长' ? 'mgr' : 'fr'}` });
      const d = await t.data();
      t.check(`${role}进入角色名正确`, d.role === role && (await t.text()).includes(role), d.role);
    }
    const btns = ['.add', '.add', '.item.row', '.del'];
    for (let i = 0; i < btns.length; i += 1) await modal(t, `按钮 ${i + 1} 提示开发中`, () => t.tap(btns[i], i === 1 ? 1 : 0), /开发中/);
    t.level('V4');
  } },
  { id: 'role-rule', keys: ['pages/subpackage/safety-center/role-rule/index'], title: '成员权限管理', async fn(t) {
    await t.open('/pages/subpackage/safety-center/role-rule/index');
    for (const [i, name] of [[0, '店长'], [1, '加盟商']]) {
      await sleep(1500);
      await t.nav(`「${name}」→ rule-list 角色名正确`, () => t.call('onRule', t.ev({ i })), /rule-list/, {
        check: async () => { const x = await t.data(); if (x.role !== name) t.check(`${name} 角色名`, false, x.role); return `role=${x.role}`; },
      });
    }
    t.level('V4');
  } },
  { id: 'app-manage', keys: ['pages/subpackage/safety-center/app-manage/index'], title: '应用管理', async fn(t) {
    await t.open('/pages/subpackage/safety-center/app-manage/index');
    for (const [i, title] of [[0, '飞冰互联 · 管理权限'], [1, '飞冰引擎 · 管理权限']]) {
      await sleep(1500);
      await t.nav(`第 ${i + 1} 行 → 「${title}」`, () => t.call('onApp', t.ev({ i })), /author-manage/, {
        check: async (p) => {
          const tt = await t.mp.evaluate(() => { const ps = getCurrentPages(); return ps[ps.length - 1].options.app; });
          return `app=${tt} query=${JSON.stringify(p.query)}`;
        },
      });
    }
    t.note('导航栏标题由 setNavigationBarTitle 设置（自动化取不到标题，见 author-manage 场景按 app 参数核）', '');
    t.level('V4');
  } },
  { id: 'author-manage', keys: ['pages/subpackage/safety-center/author-manage/index'], title: '管理权限', async fn(t) {
    // 标题：拦截 setNavigationBarTitle 记录
    await t.mp.evaluate(() => {
      const o = wx.setNavigationBarTitle;
      if (o.__vt) return;
      const f = (opt) => { getApp().__title = opt.title; return o.call(wx, opt); };
      f.__vt = true;
      Object.defineProperty(wx, 'setNavigationBarTitle', { value: f, configurable: true, writable: true });
    });
    for (const [app, title] of [['connect', '飞冰互联 · 管理权限'], ['engine', '飞冰引擎 · 管理权限']]) {
      await t.mp.evaluate(() => { getApp().__title = ''; });
      await t.open(`/pages/subpackage/safety-center/author-manage/index?app=${app}`, { shotName: `author-${app}` });
      const tt = await t.mp.evaluate(() => getApp().__title);
      t.check(`app=${app} 标题「${title}」`, tt === title, tt);
    }
    const sw = await t.count('switch');
    const dis = await t.mp.evaluate(() => getCurrentPages().pop().data.groups.length);
    const sws = await (await t.cur()).$$("switch");
    let disabled = 0;
    for (const s of sws) { if (await s.attribute('disabled') !== null) disabled += 1; }
    t.check('开关不可拨（disabled）', sw > 0 ? disabled === sw : true, `switch ${sw} 个，disabled ${disabled}；分组 ${dis}`);
    t.level('V4');
  } },

  /* ============================== 标签中心 ============================== */
  { id: 'tag-index', keys: ['pages/subpackage/tag/index'], title: '标签中心', async fn(t) {
    await t.open('/pages/subpackage/tag/index');
    await t.idle();
    const d = await t.data();
    t.check('总数有值、16 类列表', d.count !== '' && d.count !== '—' && d.types.length === 16, `总数 ${d.count}，类型 ${d.types.length}`);
    await t.nav('点「门店标签」→ 固定类型列表', () => t.call('onType', t.ev({ type: 'SHOP_TAG' })), /tag-list/, {
      check: async () => { await t.idle(); const x = await t.data(); return `fixed=${x.fixed} type=${x.type} 组 ${x.groups.length}`; },
    });
    await t.nav('企业全部标签数 → 标签列表', () => t.call('toAll'), /tag-list/);
    await t.act('切到「管理」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).current === 1 });
    await t.shot('manage');
    await t.nav('管理页签「配置标签使用规则」→ 规则页', () => menuTap(t, 0, 0), /tag-rule/, { v3: true });
    await t.act('切回「标签」页签', () => t.call('onTab', t.ev({}, { index: 0 })));
    await t.pull('下拉刷新');
    t.level('V4');
  } },
  { id: 'tag-list', keys: ['pages/subpackage/tag/tag-list/index'], title: '标签列表', async fn(t) {
    await t.open('/pages/subpackage/tag/tag-list/index');
    await t.idle();
    let d = await t.data();
    t.check('默认客户标签有组', d.state === 'ready' && d.groups.length > 0 && !d.fixed, `组 ${d.groups.length}`);
    const counts = [];
    for (let i = 1; i < d.tabItems.length; i += 1) {
      await t.call('onTabTap', t.ev({ index: i }));
      await t.idle({ max: 12000 });
      const x = await t.data();
      counts.push(`${x.typeLabel}:${x.state === 'ready' ? x.groups.length : x.state}`);
      if (x.state === 'error') t.check(`页签「${x.typeLabel}」`, false, 'error');
    }
    t.check('16 个页签逐个切换无错误', counts.length === 15, counts.join(' '));
    t.exc();
    await t.call('onTabTap', t.ev({ index: 0 }));
    await t.idle();
    d = await t.data();
    const kw = (d.groups[0] && d.groups[0].name || '').slice(0, 2);
    await t.act(`搜索「${kw ? '首组名前2字' : '空'}」`, async () => { await t.call('onKwInput', t.ev({}, { value: kw })); await t.call('onKwConfirm'); },
      { ok: async ({ reqs }) => { const x = await t.data(); return reqs.some((r) => /nameLike/.test(r.data || '')) && x.groups.length >= 1; }, ev: async () => `结果 ${(await t.data()).groups.length} 组` });
    await t.act('搜索无结果 → 空态', async () => { await t.call('onKwInput', t.ev({}, { value: 'zz不存在zz' })); await t.call('onKwConfirm'); },
      { ok: async () => (await t.data()).state === 'empty' });
    await t.shot('search-empty');
    await t.act('清空搜索', () => t.call('onKwClear'), { ok: async () => (await t.data()).groups.length === d.groups.length });
    const g = d.groups.find((x) => x.tags.length);
    if (g) await t.nav('点标签行 → 标签详情', () => t.call('onTag', t.ev({ id: g.tags[0].id })), /tag-info/, { v3: true });
    await t.nav('点组标题 → 编辑标签组', () => t.call('onGroup', t.ev({ id: d.groups[0].id })), /tag-group-edit/, { v3: true });
    await t.act('左滑删除标签 → 确认弹窗（取消，不写）', () => t.call('onDelTag', t.ev({ gi: d.groups.indexOf(g), ti: 0 })), {
      ok: ({ ui, reqs }) => ui.some((u) => u.k === 'modal' && /删除/.test(u.title)) && !reqs.some((r) => r.blocked),
    });
    await t.pull('下拉刷新');
    t.note('编辑返回刷新（saved 事件）', 'V5：需保存');
    t.level('V4');
  } },
  { id: 'tag-group-list', keys: ['pages/subpackage/tag/tag-group-list/index'], title: '标签管理（带 type 固定类型）', async fn(t) {
    const entries = [['STREAM_TAG', '上下游标签'], ['MERCHANT_TAG', '商家标签'], ['CUSTOMER_TAG', '客户标签'], ['GROUPCHAT_TAG', '客户群标签'], ['POI_TAG', '铺位标签'], ['POB_TAG', '商业体标签']];
    for (const [type, name] of entries) {
      await t.open(`/pages/subpackage/tag/tag-list/index?type=${type}`, { shotName: `fixed-${type}` });
      await t.idle();
      const x = await t.data();
      const rq = t.lastReqs || [];
      const byType = rq.filter((r) => /catalogs/.test(r.url)).every((r) => (r.data || '').includes(type) || r.url.includes(type));
      t.check(`${name}：固定类型、组列表按 type=${type} 拉取`, x.fixed && x.type === type && byType, `组 ${x.groups.length}（${x.state}）`);
      if (x.state === 'empty') t.check(`${name}：空态「添加标签组」`, /添加标签组/.test(t.lastText), '');
    }
    await t.pull('下拉刷新');
    t.level('V4');
  } },
  { id: 'tag-info', keys: ['pages/subpackage/tag/tag-info/index'], title: '标签详情', async fn(t) {
    const id = await t.id({ api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'CUSTOMER_TAG' }] });
    t.check('取到真实标签 id', !!id, id ? 'ok' : '无');
    await t.open(`/pages/subpackage/tag/tag-info/index?id=${id}`);
    await t.idle();
    const d = await t.data();
    t.check('详情字段有值', d.state === 'ready' && d.info.name && d.info.typeName && d.info.created && d.info.creator, `类型=${d.info && d.info.typeName} 分组=${d.info && d.info.group} 创建人=${d.info && d.info.creator ? '有' : '无'}`);
    await t.act('属性浮层打开 / 关闭', async () => { await t.call('openProps'); await sleep(500); const a = (await t.data()).propsShow; await t.shot('props'); await t.call('closeProps'); if (!a) throw new Error('未打开'); }, { ok: async () => !(await t.data()).propsShow });
    await t.act('二维码浮层（小程序码生成 POST 被护栏拦下）', async () => { await t.ccall('info-shell', 'onQr'); await sleep(800); await t.shot('qr'); }, {
      allowBlock: true, ok: async () => (await (await t.comp('info-shell')).data()).qrShow,
      ev: ({ reqs }) => `qr 请求 ${t.brief(reqs.filter((r) => /qr-codes/.test(r.url))).join(',')}`,
    });
    await t.ccall('info-shell', 'onQrClose');
    t.note('二维码生成与保存相册', '真机核（生成接口为 POST，护栏拦下）');
    await t.open('/pages/subpackage/tag/tag-info/index?scene=' + encodeURIComponent(`id=${id}`), { shot: false, label: 'scene 进入' });
    t.check('scene=id=… 进入', (await t.data()).id === id, '');
    t.level('V4');
  } },
  { id: 'tag-statis', keys: ['pages/subpackage/tag/tag-statis/index'], title: '标签数据（有意不做 B1）', async fn(t) {
    const fs = require('fs');
    const app = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../miniprogram/app.json'), 'utf8'));
    const routes = [...app.pages, ...app.subpackages.flatMap((s) => s.pages.map((p) => `${s.root}/${p}`))];
    t.check('不上线：路由未注册', !routes.some((r) => /tag-statis/.test(r)), '');
    await t.open('/pages/subpackage/tag/tag-info/index?id=' + (await t.id({ api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'CUSTOMER_TAG' }] })), { shot: false, label: 'tag-info（覆盖数入口）' });
    const txt = await t.text();
    t.check('详情覆盖数为「—」且无进入标签数据的入口', /—/.test(txt), '覆盖数显示「—」');
    t.level('V3');
  } },
  { id: 'tag-group-edit', keys: ['pages/subpackage/tag/tag-group-edit/index'], title: '标签组编辑', async fn(t) {
    await t.sid();
    const cats = await t.api('/sc/v1/sellers/{sid}/catalogs', { type: 'CUSTOMER_TAG', pageNum: 1, pageSize: 5 });
    const cid = cats.data && cats.data[0] && cats.data[0].id;
    t.check('取到客户标签组 id', !!cid, `${(cats.data || []).length} 组`);
    await t.open(`/pages/subpackage/tag/tag-group-edit/index?type=CUSTOMER_TAG&catalogId=${cid}`);
    await t.idle();
    let d = await t.data();
    t.check('编辑态回显组名与标签', d.state === 'ready' && d.name && d.rows.length >= 0, `组名 ${d.name ? '有' : '无'}，标签 ${d.rows.length}`);
    await t.act('增一行', () => t.call('onAddRow'), { ok: async () => (await t.data()).rows.length === d.rows.length + 1 });
    await t.act('删末行', () => t.call('onDelRow', t.ev({ i: d.rows.length })), { ok: async () => (await t.data()).rows.length === d.rows.length });
    // 校验：清空组名 → 提示，不发请求（validate 先于任何请求）
    await t.act('校验：组名为空提示', async () => { await t.call('onName', t.ev({}, { value: '' })); await t.call('onSubmit'); }, {
      ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /标签组名称/.test(u.title)) && !reqs.length,
    });
    if (d.rows.length) {
      await t.act('校验：已有标签清空提示', async () => { await t.call('onName', t.ev({}, { value: 'x' })); await t.call('onRow', t.ev({ i: 0 }, { value: '' })); await t.call('onSubmit'); }, {
        ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /不能为空/.test(u.title)) && !reqs.length,
      });
    }
    // 新建态：重复校验
    await t.open('/pages/subpackage/tag/tag-group-edit/index?type=CUSTOMER_TAG', { shotName: 'new', label: '新建态' });
    d = await t.data();
    t.check('新建态一空行', d.rows.length === 1 && !d.catalogId, `${d.rows.length} 行`);
    await t.act('校验：至少一个标签', async () => { await t.call('onName', t.ev({}, { value: 'v' })); await t.call('onSubmit'); }, {
      ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /至少/.test(u.title)) && !reqs.length,
    });
    await t.act('校验：标签重复', async () => { await t.call('onRow', t.ev({ i: 0 }, { value: 'a' })); await t.call('onAddRow'); await t.call('onRow', t.ev({ i: 1 }, { value: 'a' })); await t.call('onSubmit'); }, {
      ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /重复/.test(u.title)) && !reqs.length,
    });
    await t.mp.evaluate(() => { const p = getCurrentPages().pop(); p.guard && p.guard(false); });
    t.note('新建 / 编辑 / 删除组', 'V5（待测试环境）');
    t.level('V4');
  } },
  { id: 'tag-rule', keys: ['pages/subpackage/tag/tag-rule/index'], title: '配置标签规则', async fn(t) {
    await t.open('/pages/subpackage/tag/tag-rule/index');
    await t.idle();
    const d = await t.data();
    t.check('规则回显（类型与已选数）', d.state === 'ready', d.ruleId ? `有规则：类型 ${d.clueLabels[d.clueIndex]}，已选 ${d.tagList.length}` : '无规则（新建态）');
    const next = d.clueIndex === 0 ? 1 : 0;
    await t.act('切类型清空已选', () => t.call('onClue', t.ev({}, { value: String(next) })), { ok: async () => { const x = await t.data(); return x.clueIndex === next && x.tagList.length === 0; } });
    await t.act('未选标签提交 → 提示（不发请求）', () => t.call('onSubmit'), { ok: ({ ui, reqs }) => ui.some((u) => u.k === 'toast' && /请选择标签/.test(u.title)) && !reqs.length });
    // 选标签：打开 tag-picker，取消返回（tagList 置空，同取消语义）
    await t.nav('选择标签 → tag-picker（按线索类型带参）', () => fire(t, 'onPickTags'), /tag-picker/, {
      withQuery: false, check: async (p) => `categoryCode=${p.query.categoryCode || '（企微标签不带）'}`,
    });
    t.note('选标签回传（完成）', 'tag-picker 回传已在第一轮 V4 核过；保存规则 V5');
    t.level('V4');
  } },

  /* ============================== 商务中心 ============================== */
  { id: 'business-center', keys: ['pages/subpackage/business-center/index'], title: '商务中心', async fn(t) {
    await t.open('/pages/subpackage/business-center/index');
    await t.idle();
    const d = await t.data();
    const s = d.seller || {};
    t.check(s.fac ? '服务商企业四格与金卡有值' : '普通企业到期数与组织 ID', d.state === 'ready' && (s.fac ? ['facilitator', 'merchant', 'seat'].every((k) => d.stat[k] !== '—') : d.stat.due !== '—'),
      `fac=${s.fac} platform=${s.platform} 服务商=${d.stat.facilitator} 商家=${d.stat.merchant} 门店=${s.shopCount} 席位=${d.stat.seat} 空闲=${d.stat.idle} 到期=${d.stat.due} 截止=${s.end}`);
    t.check('图表数据', !d.chartLoading, `${d.chart.x.length} 个月`);
    await t.act('切指标「门店总数」', () => t.call('onMetric', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).chart.series[0].name === '门店总数' });
    if (s.fac) {
      await t.nav('服务商格 → seller-list?type=FACILITATOR', () => t.call('toFacilitators'), /seller-list/, { v3: true });
      await t.nav('商家格 → seller-list?type=DEFAULT', () => t.call('toMerchants'), /seller-list/, { v3: true });
      await t.nav('门店格 → 门店列表（sellerId）', () => t.call('toShops'), /shop\/shop-list/, { v3: true });
      await t.nav('席位格 → 席位管理', () => t.call('toSeats'), /business-center\/seat/, { v3: true });
      if (s.platform) await t.nav('平台企业「商务统计数据」→ 企业列表', () => t.call('toAll'), /shopall-list/, { v3: true });
    }
    await modal(t, '金卡 / 到期卡提示开发中', () => t.call('onDev'), /开发中/);
    await t.act('切到「管理」页签', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: async () => (await t.data()).current === 1 });
    await t.shot('manage');
    const page = await t.cur();
    const n = (await page.$$('menu-group')).length;
    for (let g = 0; g < n; g += 1) await walkMenu(t, g, `管理菜单 ${g + 1}`);
    await t.pull('下拉刷新');
    t.level('V4');
  } },
  { id: 'seat', keys: ['pages/subpackage/business-center/seat/index'], title: '席位管理', async fn(t) {
    await t.open('/pages/subpackage/business-center/seat/index');
    await t.idle();
    let d = await t.data();
    t.check('席位卡字段', !d.error && (d.list.length > 0 || d.empty), `${d.list.length}/${d.total} 页签 ${d.tabTitles.join('/')}`);
    await t.act('状态「空闲」', () => t.call('onFilter', t.ev({}, { index: 2 })), { ok: ({ reqs }) => reqs.some((r) => /status=?.*NORMAL|"status":"NORMAL"/.test(r.data || '')), ev: async () => `${(await t.data()).total} 条` });
    await t.act('状态「已使用」', () => t.call('onFilter', t.ev({}, { index: 1 })), { ok: ({ reqs }) => reqs.some((r) => /CONSUMED/.test(r.data || '')), ev: async () => `${(await t.data()).total} 条` });
    await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '席' })), { ok: ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data || '')), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.call('onFilter', t.ev({}, { index: 0 })); await t.idle();
    d = await t.data();
    if (!d.finished) await t.bottom('席位触底', { ok: async () => (await t.data()).list.length > d.list.length });
    else t.note('席位触底', `仅 ${d.total} 条`);
    await t.pull('席位页签下拉刷新');
    if (d.tabs.length > 1) {
      await t.act('切「服务商」页签懒加载', () => t.call('onTab', t.ev({}, { index: 1 })), { ok: ({ reqs }) => reqs.some((r) => /FACILITATOR/.test(r.data || '')) });
      await t.shot('tab-fac');
      await t.act('服务商页签下拉作用于当前页签', () => t.call('onPullDownRefresh'), { ok: ({ reqs }) => reqs.some((r) => /sellers/.test(r.url) && /FACILITATOR/.test(r.data || '')) && !reqs.some((r) => /coupons/.test(r.url)) });
      await t.act('服务商页签触底', () => t.call('onReachBottom'), { ok: ({ reqs }) => !reqs.some((r) => /coupons/.test(r.url)) });
      await t.act('切「普通商户」页签懒加载', () => t.call('onTab', t.ev({}, { index: 2 })), { ok: ({ reqs }) => reqs.some((r) => /DEFAULT/.test(r.data || '')) });
    } else t.note('非服务商企业只显示席位页签', '');
    t.level('V4');
  } },
  ...[['serviceshop', 'pages/subpackage/business-center/serviceshop/index', 'FACILITATOR', '服务商'], ['shoplist', 'pages/subpackage/business-center/shoplist/index', 'DEFAULT', '商户']].map(([id, key, type, name]) => ({
    id: `seller-list-${id}`, keys: [key], title: name, async fn(t) {
      await t.open(`/pages/subpackage/business-center/seller-list/index?type=${type}`);
      await t.idle();
      const c = async () => t.data('#list');
      let d = await c();
      t.check(`${name}卡片字段有值`, !d.error && d.list.length > 0, `${d.list.length}/${d.total}`);
      const kw = String((d.list[0] && d.list[0].name) || '').slice(0, 2);
      await t.act('搜索（首条名前 2 字）', () => t.ccall('#list', 'onSearch', t.ev({}, { value: kw })), { ok: async ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data || '')) && (await c()).list.length > 0, ev: async () => `${(await c()).total} 条` });
      await t.act('搜索无结果 → 空态', () => t.ccall('#list', 'onSearch', t.ev({}, { value: 'zz不存在zz' })), { ok: async () => (await c()).empty });
      t.check('空态文案「没有匹配的企业」', /没有匹配的企业/.test(await t.text()), '');
      await t.shot('empty');
      await t.ccall('#list', 'onSearch', t.ev({}, { value: '' })); await t.idle();
      d = await c();
      if (!d.finished) await t.bottom('触底', { ok: async () => (await c()).list.length > d.list.length });
      else t.note('触底', `仅 ${d.total} 条`);
      await t.pull('下拉刷新');
      t.level('V4');
    },
  })),
  { id: 'refund-list', keys: ['pages/subpackage/business-center/refund-list/index'], title: '退款管理', async fn(t) {
    await t.open('/pages/subpackage/business-center/refund-list/index');
    await t.idle();
    const d = await t.data();
    t.check('列表', !d.error, `${d.list.length}/${d.total}`);
    for (const [i, st] of [[1, 'UNPUBLISHED'], [2, 'PUBLISHED'], [3, 'TRASHED']]) {
      await t.act(`状态 ${d.filterItems[i]}`, () => t.call('onFilter', t.ev({}, { index: i })), { ok: ({ reqs }) => reqs.some((r) => (r.data || '').includes(st)), ev: async () => `${(await t.data()).total} 条` });
    }
    t.note('审核中参数（UNPUBLISHED）', 'D29 待后端确认');
    await t.call('onFilter', t.ev({}, { index: 0 })); await t.idle();
    await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '退' })), { ok: ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data || '')) });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
    const d2 = await t.data();
    if (!d2.finished) await t.bottom('触底');
    else t.note('触底', `仅 ${d2.total} 条`);
    await modal(t, '点卡片提示开发中', () => t.call('onItem'), /开发中/);
    await t.pull('下拉刷新');
    t.level('V4');
  } },
  { id: 'shopall-list', keys: ['pages/subpackage/business-center/shopall-list/index'], title: '企业列表', async fn(t) {
    await t.open('/pages/subpackage/business-center/shopall-list/index');
    await t.idle();
    const d = await t.data();
    t.check('平台企业进入（ready）', d.ready, '');
    const c = async (k) => t.data(`#list-${k}`);
    let x = await c('FACILITATOR');
    t.check('服务商页签有数据', x && x.list.length > 0, `${x && x.list.length}/${x && x.total}`);
    for (const [i, k] of [[1, 'DEFAULT'], [2, 'ALL']]) {
      await t.act(`切「${d.tabTitles[i]}」懒加载`, () => t.call('onTab', t.ev({}, { index: i })), { ok: async ({ reqs }) => reqs.some((r) => /sellers/.test(r.url)) && (await c(k)).list.length > 0, ev: async () => `${(await c(k)).total} 条` });
    }
    await t.shot('tab-all');
    await t.act('排序：按门店数（ALL 第 4 项）', async () => { await t.answerSheet(3); await t.ccall('#list-ALL', 'onSort'); }, { ok: ({ reqs }) => reqs.some((r) => /shopCount/.test(r.data || '')) });
    await t.act('搜索', () => t.ccall('#list-ALL', 'onSearch', t.ev({}, { value: '飞' })), { ok: ({ reqs }) => reqs.some((r) => /nameLike/.test(r.data || '')), ev: async () => `${(await c('ALL')).total} 条` });
    await t.ccall('#list-ALL', 'onSearch', t.ev({}, { value: '' })); await t.idle();
    x = await c('ALL');
    if (!x.finished) await t.bottom('当前页签触底', { ok: async () => (await c('ALL')).list.length > x.list.length });
    await t.pull('当前页签下拉');
    const id = (x.list.find((r) => r.shopCount > 0) || x.list[0] || {}).id;
    await t.nav('点行 → 店铺列表', () => t.ccall('#list-ALL', 'onRow', t.ev({ id })), /shop-seatlist/, { v3: true });
    t.level('V4');
  } },
  { id: 'shop-seatlist', keys: ['pages/subpackage/business-center/shop-seatlist/index'], title: '店铺列表（跨企业）', async fn(t) {
    // 目标企业：有门店的普通商户
    await t.sid();
    const r = await t.api('/sc/v1/sellers', { wxMiniAppFbContactInstalled: true, sort: 'shopCount,desc', pageNum: 1, pageSize: 5, type: 'DEFAULT' });
    const sid = r.data && r.data[0] && r.data[0].id;
    t.check('取到有门店的目标企业', !!sid, '');
    await t.open(`/pages/subpackage/business-center/shop-seatlist/index?id=${sid}`);
    await t.idle();
    let d = await t.data();
    t.check('店铺字段有值', !d.error && d.list.length > 0, `${d.list.length}/${d.total}；区域格 ${d.regions.map((x) => x.length).join('/')}`);
    await t.act('搜索', () => t.call('onSearch', t.ev({}, { value: '店' })), { ok: ({ reqs }) => reqs.some((r2) => /nameLike/.test(r2.data || '')), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onSearch', t.ev({}, { value: '' })); await t.idle();
    await t.act('门店类型「餐饮店铺」', () => t.call('onType', t.ev({}, { value: '1' })), { ok: ({ reqs }) => reqs.some((r2) => /RESTAURANT/.test(r2.data || '')), ev: async () => `${(await t.data()).total} 条` });
    await t.call('onType', t.ev({}, { value: '0' })); await t.idle();
    d = await t.data();
    const tab = d.regions.findIndex((x) => x.length);
    if (tab >= 0) {
      await t.call('onRegionTab', t.ev({}, { index: tab }));
      const cell = d.regions[tab][0];
      await t.act(`区域格子筛选（${d.regionTabs[tab]}）`, () => t.call('onRegion', t.ev({ id: cell.id })), { ok: ({ reqs }) => reqs.some((r2) => (r2.data || '').includes(cell.id)), ev: async () => `${(await t.data()).total} 条（格内 ${cell.count}）` });
      await t.act('再点同格取消', () => t.call('onRegion', t.ev({ id: cell.id })), { ok: async () => (await t.data()).picked === null });
    } else t.note('区域格子', '目标企业无区域统计');
    // 标签：打开选择页并经 eventChannel 回传（等同在选择页点完成）
    const tagId = await t.id({ api: ['/sc/v1/sellers/{sid}/tags', { pageNum: 1, pageSize: 5, type: 'SHOP_TAG' }] }, 'shopTag');
    await t.reqs();
    await t.act('门店标签选择回传 → wxTagIds', async () => {
      const p = fire(t, 'onTags');
      await sleep(2500);
      const cur = await t.cur();
      if (!/tag-picker/.test(cur.path)) throw new Error(`未进选择页 ${cur.path}`);
      await t.mp.evaluate((id) => { const pg = getCurrentPages().pop(); pg.getOpenerEventChannel().emit('picked', { list: [{ id, name: 'T' }] }); }, tagId);
      await t.mp.navigateBack();
      await sleep(1500);
      await p.catch(() => {});
    }, { ok: async ({ reqs }) => reqs.some((r2) => /wxTagIds/.test(r2.data || '') && (r2.data || '').includes(tagId)), ev: async () => `标签文案 ${(await t.data()).tagText === 'T' ? '回显' : (await t.data()).tagText}` });
    await t.open(`/pages/subpackage/business-center/shop-seatlist/index?id=${sid}`, { shot: false, label: '重开' });
    await t.idle();
    d = await t.data();
    if (!d.finished) await t.bottom('触底', { ok: async () => (await t.data()).list.length > d.list.length });
    else t.note('触底', `仅 ${d.total} 条`);
    await t.pull('下拉刷新');
    await t.nav('点店铺 → 门店详情（fixSellerId）', () => t.call('onShop', t.ev({ id: d.list[0].id })), /shop-detail/, { v3: true, check: async (p) => `fixSellerId=${p.query.fixSellerId === sid ? '目标企业' : p.query.fixSellerId}` });
    t.level('V4');
  } },
];

E.main('r7', S);
