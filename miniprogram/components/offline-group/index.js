/**
 * 分组管理（合并 subpages/ip/ip-group-list 与 subpages/equipment/equipment-group-list）
 * 无 pid：一级分组列表 + 添加分组；有 pid：组内成员 + 添加 / 更多管理（编辑、移除、删除）
 * properties: kind=place|device · pid · name；页面 onReachBottom / onPullDownRefresh 转调 loadMore / refresh
 */
const pagedList = require('../../behaviors/paged-list');
const { KINDS, GROUP_ICON } = require('./kinds');
const { toast, confirm } = require('../../utils/util');
const { go } = require('../../utils/nav');
const { isQy } = require('../../utils/env');
const { getSellerIdSync } = require('../../utils/login');
const ip = require('../../services/ip');

Component({
  behaviors: [pagedList],
  properties: { kind: { type: String, value: 'place' }, pid: String, name: String },
  data: {
    label: '', icon: GROUP_ICON, groups: [], gState: 'loading', cards: [],
    removing: false, checked: {}, checkedN: 0,
    modal: false, modalTitle: '', input: '', saving: false, qy: isQy(), corpid: '',
  },
  lifetimes: {
    attached() {
      this.k = KINDS[this.data.kind] || KINDS.place;
      this.pageSize = 20;
      this.setData({ label: this.k.label, corpid: getSellerIdSync() || '' });
      this.refresh();
    },
  },
  pageLifetimes: {
    show() { if (this.dirty) { this.dirty = false; this.refresh(); } },
  },
  methods: {
    refresh() {
      if (this.data.pid) return this.reload();
      return this.loadGroups();
    },
    async loadGroups() {
      if (!this.data.groups.length) this.setData({ gState: 'loading' });
      try {
        const { data } = await this.k.catalogs();
        const groups = data || [];
        this.setData({ groups, gState: groups.length ? 'ready' : 'empty' });
      } catch (e) {
        this.setData({ gState: this.data.groups.length ? 'ready' : 'error' });
      } finally { wx.stopPullDownRefresh(); }
    },
    async fetchPage({ pageNum, pageSize }) {
      const res = await this.k.members({ catalogId: this.data.pid, pageNum, pageSize });
      const rows = res.data || [];
      this.rows = pageNum === 1 ? rows : (this.rows || []).concat(rows);
      this.setData({ cards: this.rows.map(this.k.card) });
      return res;
    },
    onGroup(e) {
      const g = this.data.groups[e.currentTarget.dataset.i];
      this.dirty = true;
      go(`${this.k.groupUrl}&pid=${g.id}&name=${encodeURIComponent(g.name)}`);
    },
    onMember(e) {
      const i = e.currentTarget.dataset.i;
      if (this.data.removing) {
        const id = this.rows[i].id;
        const checked = { ...this.data.checked, [id]: !this.data.checked[id] };
        this.setData({ checked, checkedN: Object.keys(checked).filter((k) => checked[k]).length });
        return;
      }
      go(this.k.detailUrl(this.rows[i]));
    },
    /** 添加：选择页逐条加入 / 移出，回来刷新 */
    onAdd() {
      wx.navigateTo({
        url: `${this.k.pickerUrl}&pid=${this.data.pid}&name=${encodeURIComponent(this.data.name)}`,
        events: { memberChange: () => { this.dirty = true; } },
      });
    },
    onMore() {
      const has = this.data.list.length > 0;
      // 原逻辑有成员时「移除」反而置灰；改为无成员时不给此项
      const items = ['编辑当前分组'].concat(has ? [`移除${this.k.label}`] : [], ['删除该分组']);
      wx.showActionSheet({
        itemList: items,
        itemColor: '#333333',
        success: ({ tapIndex }) => {
          const act = items[tapIndex];
          if (act === '编辑当前分组') this.openModal(true);
          else if (act === '删除该分组') this.onDelete();
          else this.setData({ removing: true, checked: {}, checkedN: 0 });
        },
      });
    },
    onCancelRemove() { this.setData({ removing: false, checked: {}, checkedN: 0 }); },
    async onConfirmRemove() {
      const ids = Object.keys(this.data.checked).filter((k) => this.data.checked[k]);
      if (!ids.length) { toast('请选择需要移除的内容'); return; }
      if (this.busy) return;
      this.busy = true;
      wx.showLoading({ title: '请稍后', mask: true });
      const rows = this.rows.filter((r) => ids.includes(r.id));
      const res = await Promise.all(rows.map((r) => this.k.leave(r).then(() => true, () => false)));
      wx.hideLoading();
      this.busy = false;
      const fail = res.filter((x) => !x).length;
      toast(fail ? `移除成功 ${res.length - fail} 条，失败 ${fail} 条` : '移除成功');
      this.setData({ removing: false, checked: {}, checkedN: 0 });
      this.reload();
    },
    async onDelete() {
      if (!(await confirm('请确认是否要删除该分组'))) return;
      try {
        await ip.catalogs.remove(this.data.pid);
        toast('操作成功');
        setTimeout(() => wx.navigateBack(), 800);
      } catch (e) { /* 请求层已提示 */ }
    },
    openModal(edit) {
      this.editing = !!edit;
      this.setData({ modal: true, modalTitle: edit ? '编辑分组' : '添加分组', input: edit ? this.data.name : '' });
    },
    onAddGroup() { this.openModal(false); },
    onInput(e) { this.setData({ input: e.detail.value }); },
    onModalCancel() { this.setData({ modal: false }); },
    async onModalOk() {
      const name = (this.data.input || '').trim();
      if (!name) { toast('请输入分组名称'); return; }
      if (this.data.saving) return;
      this.setData({ saving: true });
      try {
        if (this.editing) {
          const { data } = await ip.catalogs.get(this.data.pid);
          await ip.catalogs.update({ ...data, id: this.data.pid, name });
          this.setData({ name });
          wx.setNavigationBarTitle({ title: name });
          toast('编辑成功');
        } else {
          await ip.catalogs.create({ name, order: '', icon: '', type: this.k.catalogType });
          toast('创建成功');
          this.loadGroups();
        }
        this.setData({ modal: false });
      } catch (e) { /* 请求层已提示 */ }
      this.setData({ saving: false });
    },
    noop() {},
  },
});
