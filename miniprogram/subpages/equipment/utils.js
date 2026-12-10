/**
 * 设备分包公共：设备解析、巡检状态文案、选员工、标签合并（docs/design/50-tab-manage/3-offline/10-equipment/equip-architecture.md）
 */
const { qy } = require('../../utils/wx');
const { request } = require('../../utils/request');
const { SC_API } = require('../../services/api');
const { formatDate } = require('../../utils/util');
const { DEFAULT_COVER, FIXED_DEVICE_TYPES, json } = require('../../components/offline-group/kinds');

const ICONS = {
  normal: 'https://feibingassets.cdn.bcebos.com/common/%E6%AD%A3%E5%B8%B8.svg',
  abnormity: 'https://feibingassets.cdn.bcebos.com/common/%E5%BC%82%E5%B8%B8.svg',
  check: 'https://fbbc.cdn.bcebos.com/20250613/968fc90cadb3409db07eca9b8a245160.png',
  template: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%BE%E5%A4%87%E5%B7%A1%E6%A3%80%E6%A8%A1%E7%89%88.png',
  tag: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
};

/** 巡检状态：normal 正常 / abnormity 异常（原记录详情误判 adnormity，已统一） */
const statusText = (s) => (s === 'abnormity' ? '异常' : '正常');
const isBad = (s) => s === 'abnormity';

/** 设备对象 → 视图字段 */
function viewDevice(d) {
  const m = (d && d.metadata) || {};
  const type = json(m.type, {});
  const tpl = json(m.inspectionTemplate, {});
  const items = json((tpl.metadata || {}).inspectionList, null) || json(m.inspectionList, []) || [];
  return {
    ...d,
    cover: m.cover || DEFAULT_COVER,
    typeName: type.name || type.title || (FIXED_DEVICE_TYPES.find((t) => t.id === d.type) || {}).title || '',
    shop: json(m.shopInfoTemplate, {}),
    executor: json(m.executor, null),
    template: tpl,
    controls: json(m.control_list, []) || [],
    checkItems: Array.isArray(items) ? items : [],
    createdText: formatDate(d && d.createdTime, 'YYYY-MM-DD HH:mm'),
    bad: isBad(d && d.status),
  };
}

/** 企业微信通讯录单选员工 → 员工档案（原 checkSessionSelectEnterpriseContact） */
async function pickStaff(selected) {
  await qy.checkSession().catch(() => null);
  const res = await qy.selectEnterpriseContact({
    fromDepartmentId: 0, mode: 'single', type: ['user'], selectedUserIds: selected ? [selected] : [],
  });
  const u = res && res.result && res.result.userList && res.result.userList[0];
  if (!u) return null;
  const r = await request({ url: SC_API.staffs, data: { nickName: u.id } });
  return (r.data && r.data[0]) || { nickName: u.id, name: u.name };
}

/** 标签：单条编辑 → 保留其他分类标签 + 所选设备标签；批量 → 追加（C8） */
const isDeviceTag = (t) => t && t.metadata && t.metadata.code === 'EQUIPMENT_TAG';
/** 写入设备的标签统一带 metadata.code=EQUIPMENT_TAG（同原创建 / 详情页），否则下次改标签认不出旧设备标签 */
const markTags = (list) => (list || []).map((t) => ({ ...t, metadata: { code: 'EQUIPMENT_TAG' } }));
function replaceTags(old, picked) {
  return (old || []).filter((t) => !isDeviceTag(t)).concat(markTags(picked));
}
function appendTags(old, picked) {
  const ids = new Set((old || []).map((t) => t.id));
  return (old || []).concat(markTags(picked).filter((t) => !ids.has(t.id)));
}

const TAG_PICKER = '/compon/tag-picker/index?mode=flat&categoryCode=EQUIPMENT_TAG&title=%E9%80%89%E6%8B%A9%E8%AE%BE%E5%A4%87%E6%A0%87%E7%AD%BE';

/** 下载网络图并存相册；拒绝授权引导 openSetting */
function saveImage(url) {
  if (!url) return Promise.resolve(false);
  wx.showLoading({ title: '保存中', mask: true });
  return new Promise((resolve) => {
    wx.downloadFile({
      url,
      success: (r) => wx.saveImageToPhotosAlbum({
        filePath: r.tempFilePath,
        success: () => { wx.hideLoading(); wx.showToast({ title: '保存成功' }); resolve(true); },
        fail: (e) => {
          wx.hideLoading();
          if (/auth|deny|denied/.test((e && e.errMsg) || '')) {
            wx.showModal({
              title: '提示', content: '需要授权保存到相册', confirmText: '去设置',
              success: (m) => { if (m.confirm) wx.openSetting(); },
            });
          } else if (!/cancel/.test((e && e.errMsg) || '')) {
            wx.showModal({ title: '提示', content: '图片保存失败，请检查企业微信的相册和存储权限', showCancel: false, confirmText: '知道了' });
          }
          resolve(false);
        },
      }),
      fail: () => { wx.hideLoading(); wx.showToast({ title: '图片下载失败', icon: 'none' }); resolve(false); },
    });
  });
}

module.exports = { ICONS, statusText, isBad, viewDevice, pickStaff, replaceTags, appendTags, markTags, isDeviceTag, TAG_PICKER, saveImage, json, FIXED_DEVICE_TYPES };
