module.exports = async function openCreated(page, tasks, id, complete) {
  if (!id) {
    page.setData({ saving: false });
    page.retryOpen = () => wx.showToast({ title: '未取得任务编号，请返回列表核对', icon: 'none' });
    return page.retryOpen();
  }
  page.retryOpen = async () => {
    page.setData({ saving: true });
    try {
      await tasks.open(id);
    } catch (error) {
      page.setData({ saving: false, pendingOpen: true });
      wx.showToast({ title: '任务已创建，开启未确认，请重试', icon: 'none' });
      return;
    }
    return complete();
  };
  return page.retryOpen();
};
