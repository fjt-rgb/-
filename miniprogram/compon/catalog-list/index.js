/**
 * 分类列表（原 src/compon/list/catalog-list）：预置分类在前（只读）+ 自建分类分页；新增 / 改名 / 左滑回收
 * 打开方：wx.navigateTo({url:'/compon/catalog-list/index?type=', events:{saved}}) 并 emit init {presets, readonly}
 * 每次增删改成功都 emit saved（不返回），供类型列表回来后刷新
 */
const pagedList = require('../../behaviors/paged-list');
const { onInit } = require('../../utils/nav');
const { toast, confirm } = require('../../utils/util');
const svc = require('../../services/common');

const THUMB = 'https://feibingassets.cdn.bcebos.com/images/connect/%E7%B4%A0%E6%9D%90%E7%B1%BB%E5%9E%8B.png';
const ACTION_W = 140; // 回收按钮宽（rpx）

Page({
  behaviors: [pagedList],
  data: { presets: [], readonly: false, thumb: THUMB, openId: '', moveId: '', moveX: 0 },

  onLoad(q) {
    this.pageSize = 20;
    this.type = q.type || '';
    onInit(this, (init = {}) => {
      this.setData({ presets: (init.presets || []).map((p) => ({ ...p, disabled: true })), readonly: !!init.readonly });
    });
    this.rpx = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()).windowWidth / 750;
    this.reload();
  },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) { return svc.listCatalogs({ pageNum, pageSize, type: this.type }); },

  notifySaved() {
    const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
    if (ch && ch.emit) ch.emit('saved');
  },

  itemOf(e) {
    const { kind, i } = e.currentTarget.dataset;
    return kind === 'preset' ? this.data.presets[i] : this.data.list[i];
  },

  /* ---------- 左滑 ---------- */
  onTouchStart(e) {
    this.sx = e.touches[0].clientX;
    this.sy = e.touches[0].clientY;
    this.swiping = null;
  },
  onTouchMove(e) {
    const dx = e.touches[0].clientX - this.sx;
    const dy = e.touches[0].clientY - this.sy;
    if (this.swiping === null) this.swiping = Math.abs(dx) > Math.abs(dy) + 4;
    if (!this.swiping) return;
    const id = e.currentTarget.dataset.id;
    const base = this.data.openId === id ? -ACTION_W * this.rpx : 0;
    const x = Math.max(-ACTION_W * this.rpx, Math.min(0, base + dx));
    this.setData({ moveId: id, moveX: x });
  },
  onTouchEnd(e) {
    if (!this.swiping) return;
    const id = e.currentTarget.dataset.id;
    const open = this.data.moveX < -(ACTION_W * this.rpx) / 2;
    this.setData({ openId: open ? id : '', moveId: '', moveX: 0 });
  },

  /* ---------- 操作 ---------- */
  onTapRow(e) {
    if (this.data.openId) { this.setData({ openId: '' }); return; }
    const item = this.itemOf(e);
    if (item.disabled || this.data.readonly) { toast('无权限操作'); return; }
    this.editName(item);
  },
  onAdd() {
    if (this.data.readonly) { toast('无权限操作'); return; }
    this.editName(null);
  },
  editName(item) {
    wx.showModal({
      title: item ? '编辑分类' : '添加分类',
      editable: true,
      placeholderText: '请输入分类名称',
      content: item ? item.name : '',
      success: async (r) => {
        if (!r.confirm) return;
        const name = (r.content || '').trim();
        if (!name) { toast('请输入分类名称'); return; }
        try {
          if (item) await svc.updateCatalog({ ...item, name });
          else await svc.addCatalog({ type: this.type, name });
          // 原页面失败也提示成功；这里成功才提示
          toast(item ? '修改成功' : '新增成功', 'success');
          this.notifySaved();
          this.reload();
        } catch (e) { /* 请求层已提示 */ }
      },
    });
  },
  async onDelete(e) {
    const item = this.itemOf(e);
    this.setData({ openId: '' });
    if (item.disabled || this.data.readonly) { toast('无权限删除'); return; }
    if (!(await confirm(`确定要删除${item.name}分类吗?`, '提醒'))) return;
    try {
      await svc.deleteCatalog(item.id);
      toast('删除成功', 'success');
      this.notifySaved();
      this.reload();
    } catch (err) { /* 请求层已提示 */ }
  },
  onCancel() { wx.navigateBack(); },
});
