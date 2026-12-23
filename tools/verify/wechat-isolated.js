function isolated() {
  return (async () => {
    const results = {};
    const noop = () => {};
    const mocks = {
      env: { isQy: () => false, isDevTools: () => true, openDataOk: () => false }, util: { toast: noop },
      utils: { newWelcome: () => ({}), buildPageHtml: () => '' }, store: { get: () => ({}) },
      ip: { contents: {} }, ent: { listDepartments: async () => ({ data: [] }) }, upload: {},
    };
    const fakeWx = { showLoading: noop, hideLoading: noop, stopPullDownRefresh: noop };
    function mount(factory) {
      let definition;
      const register = (value) => { definition = value; };
      const local = { exports: {} };
      factory(register, register, (id) => mocks[id.split('/').pop()] || {}, fakeWx, noop, local);
      if (!definition) return local.exports;
      return { ...definition, ...definition.methods, setData(patch) { Object.assign(this.data, patch); }, triggerEvent: noop };
    }
    let writes = 0;
    mocks.ip.contents.create = async () => { writes++; };
    const template = mount(sources.template);
    template.validate = () => true;
    await template.onPublish();
    await template.onPublish();
    results[46] = writes === 1 && template.data.saving;
    const pending = {};
    mocks.ent.listDepartmentStaffs = ({ departmentId }) => new Promise((resolve) => { pending[departmentId] = resolve; });
    const dept = mount(sources.department);
    for (const id of ['old', 'new']) {
      dept.data.crumbs = [{ id, wxId: id }];
      await dept.load();
    }
    pending.old({ data: [{ id: 'old' }] });
    await Promise.resolve();
    const locked = dept.data.staffLoading;
    pending.new({ data: [{ id: 'new' }] });
    await Promise.resolve();
    results[47] = locked && !dept.data.staffLoading && dept.data.staffs[0].id === 'new';
    let picks = 0;
    fakeWx.chooseMedia = async () => { picks++; return { tempFiles: [{ tempFilePath: 'test' }] }; };
    mocks.upload.upload = async () => 'mock';
    const upload = mount(sources.image);
    upload.setData({ value: [], max: 1 });
    let changes = 0;
    upload.triggerEvent = (name, detail) => { changes += detail.value.length; };
    await Promise.all([upload.onAdd(), upload.onAdd()]);
    results[48] = changes === 1 && picks === 1 && !upload.data.uploading;
    let finish;
    const picker = mount(sources.picker);
    picker.k = { join: () => new Promise((resolve) => { finish = resolve; }), card: (item) => item };
    picker.setData({ pid: 'new' });
    picker.rows = [{ id: 'A' }];
    const save = picker.write(picker.rows[0], true);
    picker.rows = [{ id: 'A', name: 'updated' }];
    finish();
    await save;
    results[50] = picker.data.added.A && picker.rows[0].catalog.id === 'new' && picker.rows[0].name === 'updated';
    mocks.util = mount(sources.util);
    const feed = mount(sources.feed);
    const stamp = '2026-12-01T19:30:00-05:00';
    feed.observers['list, targetType, limit, autoLink'].call(feed, [{ createdTime: stamp }], '', 20, false);
    results[51] = feed.data.years.length === 1 && mocks.util.formatDate(stamp) === mocks.util.formatDate(new Date(stamp));
    return results;
  })();
}
