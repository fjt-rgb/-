function smoke(issue) {
  return (async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const page = () => getCurrentPages().slice(-1)[0];
    const start = page();
    const depth = getCurrentPages().length;
    const returned = () => getCurrentPages().length === depth && page().route === start.route;
    const results = {};
    if (!start || start.route !== 'pages/page-tabBar/index' || start.data.state !== 'ready') return { skip: 'Open a ready tab first' };
    async function visit(id, url, run, events = {}) {
      if (id !== issue) return;
      if (!returned()) throw Error('Unexpected navigation');
      const route = url.split('?')[0];
      try {
        const nav = await new Promise((resolve, reject) => wx.navigateTo({ url: '/' + url, events, success: resolve, fail: reject }));
        await wait(600);
        if (page().route !== route) throw Error('Route mismatch');
        results[id] = await run(page(), nav);
      } catch (error) {
        results[id] = String(error.message || error.errMsg || error).slice(0, 120);
      } finally {
        if (page().route === route) await new Promise((resolve) => wx.navigateBack({ complete: resolve }));
        await wait(400);
      }
    }
    async function ready(obj) {
      for (let count = 0; count < 60 && (obj.data.loading || !obj._seq); count++) await wait(100);
      if (obj.data.loading || !obj._seq || obj.data.error) throw Error('List unavailable');
    }
    const search = (obj, value) => obj.onSearch({ detail: { value } });
    const filter = async (obj) => {
      await ready(obj);
      search(obj, 'zz_mcp_nonmatch');
      search(obj, '');
      await ready(obj);
      await wait(800);
      return obj.data.keyword === '' && obj.data.cards.length > 0 && obj.data.cards.every((item, index) =>
        item.id === obj.data.list[index].id && item.id === obj.rows[index].id &&
        (!obj.k || obj.k.inGroup(obj.rows[index], obj.data.pid) === obj.data.added[item.id]));
    };
    await visit(41, 'subpages/ip/ip-all-list/index', filter);
    let picked;
    await visit(42, 'subpages/ip/template-list/index?type=SHOP_PAGE&mode=select', async (obj) => {
      await ready(obj);
      if (!obj.rows.length) return 'No templates';
      const id = obj.rows[0].id;
      obj.onRow({ currentTarget: { dataset: { idx: 0 } } });
      search(obj, 'zz_mcp_nonmatch');
      await ready(obj);
      if (obj.rows.length) return 'Not filtered';
      obj.onConfirm();
      await wait(500);
      return picked === id;
    }, { picked: (item) => { picked = item.id; } });
    let saved;
    await visit(43, 'pages/subpackage/attachment/attachment-edit/index', async (obj, nav) => {
      nav.eventChannel.emit('init', { type: 'link', link: 'https://example.org', linkTrackConfig: {
        urlTitle: 'check', urlDesc: 'check', activeNotice: true, behaviorNotice: false, saveAsRadarLink: true,
      } });
      await wait(100);
      obj.onSubmit();
      await wait(500);
      return !!saved && saved.activeNotice === true && saved.behaviorNotice === false && saved.saveAsRadarLink === true;
    }, { addItem: (item) => { saved = item.linkTrackConfig; } });
    await visit(44, 'subpages/ip/ip-template-design/index', async (obj) => {
      if (!obj.areas.length) obj.onAdd();
      for (const handle of ['tl', 'br', 'move']) {
        obj.onTouchStart({ currentTarget: { dataset: { i: 0, h: handle } }, touches: [{ clientX: 0, clientY: 0 }] });
        const delta = handle === 'br' ? 2000 : -2000;
        obj.onTouchMove({ touches: [{ clientX: delta, clientY: delta }] });
        obj.onTouchEnd();
        const area = obj.areas[0];
        if (area.x < 0 || area.y < 0 || area.x + area.width > obj.data.cw || area.y + area.height > obj.data.ch) return false;
      }
      return true;
    });
    await visit(45, 'subpages/activitys/activitys-list-two/index', async (obj) => {
      await ready(obj);
      if (!obj.data.list.length) return 'No entries';
      const id = obj.data.list[0].id;
      obj.onBatch();
      obj.toggle(id);
      search(obj, 'zz_mcp_nonmatch');
      await ready(obj);
      return !obj.data.list.length && obj.data.checkedCount === 1 && !!obj.raws[id];
    });
    await visit(49, 'subpages/ip/member-picker/index?kind=place', (obj) => filter(obj.selectComponent('#m')));
    await visit(52, 'subpages/product/product-list-new/index', async (obj) => {
      await ready(obj);
      const bar = obj.selectComponent('.product-search');
      const seq = obj._seq;
      bar.onInput({ detail: { value: 'test' } });
      obj.onClear();
      await wait(600);
      return bar.data.kw === '' && obj._seq === seq + 1;
    });
    return { results, returned: returned(), route: page().route };
  })();
}
