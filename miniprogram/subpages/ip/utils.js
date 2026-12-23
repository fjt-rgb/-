/**
 * 门店号分包公共：常量、欢迎语解析 parseWelcome、海报 / 桌贴构造、合成 composePicture、前置页 HTML buildPageHtml、坐标换算
 * 来源：subpages/ip/ip-detail、ip-edit/consts、store/Ip/actions/submitIpFormAction、store/IpDesign/{consts,formats/generateHtml}
 */
const ip = require('../../services/ip');
const { pickEnterpriseContacts } = require('../../utils/enterprise-contacts');
const { request } = require('../../utils/request');
const { SC_API } = require('../../services/api');

const A = 'https://feibingassets.cdn.bcebos.com';
const ICONS = {
  group: `${A}/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png`,
  label: `${A}/images/connect/%E8%AE%A1%E5%88%92%E6%A0%87%E7%AD%BE.png`,
  template: `${A}/images/connect/%E9%97%A8%E5%BA%97%E5%8F%B7%E6%A8%A1%E7%89%88.png`,
  risk: `${A}/images/connect/%E4%BB%BB%E5%8A%A1%E9%A3%8E%E9%99%A9.png`,
  qrcode: 'https://fbbc.cdn.bcebos.com/20240222/ededd8a625d04415ad4ea718f39f8d52.png',
  log: `${A}/icon/%E4%BC%81%E5%BE%AE%E7%A7%81%E8%81%8A%E7%BE%A4%E5%8F%91.svg`,
  ipType: `${A}/images/connect/%E9%97%A8%E5%BA%97%E5%8F%B7%E7%B1%BB%E5%9E%8B.png`,
  channelLabel: `${A}/images/connect/%E6%B8%A0%E9%81%93%E5%8F%B7%E6%A0%87%E7%AD%BE.png`,
  welcomeImage: `${A}/icon/%E4%B8%8A%E4%BC%A0.svg`,
  feibing: 'https://fdev.cdn.bcebos.com/20220523/337928adaa0f4f1ca1ddb120b5370f2e.png',
  scope: `${A}/images/connect/%E8%8C%83%E5%9B%B4%E8%A7%84%E5%88%99.png`,
  city: `${A}/images/connect/%E9%97%A8%E5%BA%97%E5%9F%8E%E5%B8%82%E6%9E%B6%E6%9E%84.png`,
  setting: `${A}/images/connect/%E6%A8%A1%E6%9D%BF%E8%AE%BE%E7%BD%AE.png`,
  whiteQr: `${A}/icon/%E7%99%BD%E8%89%B2%E4%BA%8C%E7%BB%B4%E7%A0%81.png`,
  defaultAvatar: `${A}/icon/defaultAvatar.svg`,
  forward: 'https://bosassets.feibing.tech/icon/%E8%BD%AC%E5%8F%91.svg',
  download: 'https://bosassets.feibing.tech/icon/%E4%B8%8B%E8%BD%BD1.svg',
  rule: `${A}/iconfont/%E7%BB%84%E7%BB%87%E6%9E%B6%E6%9E%84.svg`,
};
const QR_SAMPLE = 'https://wework.qpic.cn/wwpic/592702_4qtTdEAqTcmlrZ8_1616483564/0';
const DEMO_BG = {
  stranger: 'https://fbbc.cdn.bcebos.com/20241220/55fad92905be43e39c1355e9816dc23e.png',
  friend: 'https://fbbc.cdn.bcebos.com/20241220/61656d64883747dc9e5cd1ccf0cf230a.png',
};
const DEFAULT_TEMPLATE_CATALOG = { id: '64ef050bbf4eab1906590d6e', name: '其他' };
const PUSH_APP = [{ id: 0, name: '推送链接' }, { id: 1, name: '推送小程序' }, { id: 2, name: '不推送' }];
const TABLE_TYPES = [{ value: 'link', label: '链接' }, { value: 'platformWeapp', label: '平台小程序' }];
const TEMPLATE_ICONS = ['10040_1', '10040_2', '10040_100000001', '10040_100000003', '10040_100000004', '10040_100000002', '10040_100000005',
  '10040_100000006', '10040_100000008', '10040_100000009', '10040_100000011', '10040_100000012', '10040_1000101', '10040_02', '10040_03',
  '10040_05', '10040_06', '10040_07', '10040_08', '10040_09', '10040_11', '10040_12', '10040_13', '10040_14', '10040_15', '10040_17',
  '10040_18', '10040_19', '10040_20', '10040_21', '10040_23', '10040_24', '10040_25', '10040_1000104', '10040_29', '10040_27', '10040_28']
  .map((n, i) => ({ name: `icon100${i + 1}`, url: `https://dldir1.qq.com/foxmail/icon/oa/${n}_in.svg` }));
const iconUrl = (name) => (TEMPLATE_ICONS.find((i) => i.name === name) || {}).url || '';

const COLORS = { WHITE: { r: 255, g: 255, b: 255, hex: '#ffffff' }, BLACK: { r: 0, g: 0, b: 0, hex: '#000000' }, RED: { r: 236, g: 94, b: 85, hex: '#ec5f56' } };

/** 默认海报 / 桌贴样式（原 ip-edit/consts billDefault / tableDefalut） */
const DEFAULT_POSTER = {
  id: 'default', title: '默认样式', type: 'POSTER',
  backgroundUrl: 'https://fb-dev.oss-cn-shanghai.aliyuncs.com/20230711/79dc2da81da64a07b4d91573a8661198.png',
  qrCodeX: 225, qrCodeY: 618, qrCodeW: 300, qrCodeH: 300, tableX: 0, tableY: 0, tableSize: 0, imgScale: 2.34375, fontColor: 'WHITE', tableXelementLayoutType: 'CENTER',
};
const DEFAULT_STICKER = {
  id: 'default', title: '默认样式', type: 'TABLE_STICKERS',
  backgroundUrl: 'https://fb-dev.oss-cn-shanghai.aliyuncs.com/20211106/cc05cd06d8b0483b9c5c98ea477771e5.jpg',
  qrCodeX: 1185, qrCodeY: 422, qrCodeW: 434, qrCodeH: 434, tableX: 230, tableY: 700, tableSize: 165, imgScale: 6.109375, scale: 0.71, fontColor: 'BLACK', tableXelementLayoutType: 'ABSOLUTELY',
};

const json = (s, d) => { if (s && typeof s === 'object') return s; if (!s) return d; try { return JSON.parse(s); } catch (e) { return d; } };

/** 门店号 contact（metadata.contact 或 contactDerived） */
const contactOf = (place) => json(place && place.metadata && (place.metadata.contact || place.metadata.contactDerived), {}) || {};

/** 欢迎语表单 → contactDTO.welMsg（详情选模板、创建、批量模板共用） */
function parseWelcome(w) {
  const m = json(w, {}) || {};
  const first = {
    appId: m.tableAppId, link: m.tableLink, linkExpire: m.tableLinkExpire, noticeType: m.noticeType || 0,
    originalId: m.tableOriginalId, path: m.tablePath, type: m.tableType,
    linkTrackConfig: {
      activeNotice: false, advance: true, behaviorNotice: false, saveAsRadarLink: false,
      urlDesc: m.tableUrlDesc, urlPic: m.COVER && m.COVER[0] ? m.COVER[0].url : '', urlTitle: m.tableUrlTitle,
    },
  };
  return { attachments: [first].concat(formatAttachments(m.welcomeMsgAttachments)), content: m.welcomeMsgContent };
}

/** 附件：统一成接口格式（原 formatAttachmentsFromStateToParams + 模板里 platformWeapp → link） */
function formatAttachments(list) {
  return (Array.isArray(list) ? list : []).map((it) => {
    switch (it.type) {
      case 'image': return { type: 'image', noticeType: it.noticeType || 0, imageUrl: it.imageUrl || '' };
      case 'platformWeapp':
      case 'link': {
        const c = it.linkTrackConfig || {};
        return {
          type: 'link', noticeType: it.noticeType || 0, link: it.link || '', linkExpire: +it.linkExpire || 15,
          linkTrackConfig: { ...c, advance: !!c.advance, urlTitle: c.urlTitle || '', urlDesc: c.urlDesc || '', urlPic: c.urlPic || '', activeNotice: !!c.activeNotice, behaviorNotice: !!c.behaviorNotice, saveAsRadarLink: !!c.saveAsRadarLink },
        };
      }
      case 'miniprogram': {
        const p = it.miniprogram || {};
        return { type: 'miniprogram', noticeType: it.noticeType || 0, originalId: it.originalId || '', miniprogram: { title: p.title || '', picUrl: p.picUrl || '', appId: p.appId || '', page: p.page || '' } };
      }
      default: return it;
    }
  });
}

/** 接口 welMsg → 欢迎语表单（编辑回填：attachments[0] 为主卡片） */
function welcomeFromWelMsg(contact, media) {
  const wm = (contact && contact.welMsg) || {};
  const atts = (wm.attachments || []).slice();
  const a = atts.shift() || {};
  const c = a.linkTrackConfig || {};
  return {
    welcomeMsgContent: wm.content || '',
    tableType: a.type === 'platformWeapp' ? 'platformWeapp' : 'link',
    tableLink: a.link || '', tableLinkExpire: a.linkExpire || 15,
    tableUrlTitle: c.urlTitle || '', tableUrlDesc: c.urlDesc || '',
    tableAppId: a.appId || '', tableOriginalId: a.originalId || '', tablePath: a.path || '',
    noticeType: a.noticeType || 0,
    COVER: media && media.length ? media : (c.urlPic ? [{ layout: 'COVER', order: 0, type: 'IMAGE', url: c.urlPic }] : []),
    zfbRedirect: (contact && contact.zfbRedirect) || '',
    welcomeMsgAttachments: atts,
  };
}

/** 新建欢迎语默认值 */
const newWelcome = () => ({
  welcomeMsgContent: '#用户昵称#，🔥欢迎光临本店🔥', tableType: 'link', tableLink: '', tableLinkExpire: 15,
  tableUrlTitle: '', tableUrlDesc: '当前桌台：#桌台#', tableAppId: '', tableOriginalId: '', tablePath: '',
  noticeType: 0, COVER: [], zfbRedirect: '', welcomeMsgAttachments: [],
});

/** 文字元素（sn 1002）：fontSize = round(size/1.2)，y 为基线 = tableY + round(size/1.2) */
function textItem(vo, content) {
  const c = COLORS[vo.fontColor] || COLORS.BLACK;
  const fs = Math.round((+vo.tableSize || 0) / 1.2);
  const it = {
    sn: '1002', relativeSn: '', xelementLayoutType: vo.tableXelementLayoutType || 'ABSOLUTELY', yelementLayoutType: 'ABSOLUTELY',
    elementImageType: 'RECTANGLE', elementMediaType: 'TEXT',
    color: { r: c.r, g: c.g, b: c.b }, font: { elementFontStyle: 1, fontSize: fs },
    x: Math.round(+vo.tableX || 0) || 0, y: Math.round((+vo.tableY || 0) + fs) || 0,
  };
  if (content !== undefined) it.elementContent = content;
  return it;
}

/** 模板 content（POSTER / TABLE_STICKERS）→ posterVo；未选用默认样式 */
function voOf(content, type) {
  if (!content || content.id === 'default') return { ...(type === 'POSTER' ? DEFAULT_POSTER : DEFAULT_STICKER) };
  const vo = { ...json(content.body, {}), id: content.id, title: content.title, type };
  vo.fontColor = vo.fontColor || vo.fonttColor || 'BLACK';
  return vo;
}

/** 海报：文字内容为门店号名称（原取 posterVo.name || title，模板无 name 时会把模板名印上去） */
function buildPoster(content, placeName) {
  const vo = voOf(content, 'POSTER');
  return { id: vo.id, title: vo.title, type: 'POSTER', posterVo: vo, items: [textItem(vo, placeName || vo.title)] };
}
function buildSticker(content) {
  const vo = voOf(content, 'TABLE_STICKERS');
  return { id: vo.id, title: vo.title, type: 'TABLE_STICKERS', posterVo: vo, items: [textItem(vo)] };
}

/** D7：服务端合成，返回图片 URL；失败返回 '' */
async function composePicture(backgroundUrl, items) {
  try {
    const r = await ip.picture({ backgroundUrl, items });
    return (r && r.data) || '';
  } catch (e) { return ''; }
}

/** 桌贴码：二维码 1001 + 桌台号 1002 + 头像 1004（k = qrCodeW / 396），https 原址（D7） */
function stickerItems(place) {
  const m = place.metadata || {};
  const st = json(m.tableStickers, null);
  if (!st || !st.posterVo) return null;
  const vo = st.posterVo;
  const k = (+vo.qrCodeW || 0) / 396;
  const text = { ...((st.items || [])[0] || textItem(vo)), elementContent: place.name };
  const base = { xelementLayoutType: 'ABSOLUTELY', yelementLayoutType: 'ABSOLUTELY', elementMediaType: 'IMG', elementImageType: 'RECTANGLE' };
  return {
    backgroundUrl: vo.backgroundUrl,
    items: [
      { ...base, sn: '1001', elementContent: m.qrCode || '', x: +vo.qrCodeX, y: +vo.qrCodeY, width: +vo.qrCodeW, height: +vo.qrCodeH },
      text,
      { ...base, sn: '1004', elementContent: m.qrCodeAvatar || '', x: Math.round(+vo.qrCodeX + 155 * k), y: Math.round(+vo.qrCodeY + 155 * k), width: Math.round(86 * k), height: Math.round(86 * k) },
    ],
  };
}

/* ---------- 前置页热区坐标（画布宽 = 屏宽 − 40；百分比都除以画布宽） ---------- */
function canvasMetrics() {
  const s = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
  const safe = s.safeArea || { width: s.windowWidth, height: s.windowHeight };
  const canvasWidth = s.windowWidth - 40;
  const containerHeight = safe.height + (s.statusBarHeight || 20) - 38 - 15 - 43;
  return { canvasWidth, containerHeight, safe, windowWidth: s.windowWidth };
}
const toPercent = (v, cw) => +((v / cw) * 100).toFixed(4);

/** 一页前置页 HTML（与 H5 端约定的 class / redirect(n) / wx-open-launch-weapp 保持不变） */
function buildPageHtml(cfg, type) {
  const { canvasWidth, containerHeight } = canvasMetrics();
  const c = cfg || {};
  const w = +c.backgroundImageWidth || 1;
  const h = +c.backgroundImageHeight || 0;
  const realH = (h / w) * canvasWidth;
  const yFix = toPercent((containerHeight - realH) / 2, canvasWidth);
  const showType = type === 'friendConfig' ? '2' : type === 'strangerConfig' ? '1' : '0';
  const img = (it) => `<img class="" src="${it.imageUrl || ''}" style="width:100%; display: ${it.imageUrl ? 'block' : 'none'}; pointer-events=auto"/>`;
  const pos = (it, withH = true) => `width:${it.widthPercent}vw;${withH ? ` height:${it.heightPercent}vw;` : ''} position:absolute; top:${it.yPercent - yFix}vw; left:${it.xPercent}vw; padding: 0; margin: 0;`;
  const area = (it, i) => {
    switch (it.type) {
      case 'qrcode':
        return `<div id="designItemOrder" class="item" draggable=false style="${pos(it)}"></div><script>setTimeout(function () {const designQrCode = document.createElement('img');designQrCode.style.width = '100%';designQrCode.style.height = '100%';designQrCode.style.pointerEvents = 'auto';designQrCode.draggable = false;designQrCode.src = qrCode;document.getElementById('designItemOrder').appendChild(designQrCode);}, 1000)</script>`;
      case 'mp':
        return `<div class="itemItem quickOrder noMargin" id='${i}' style="${pos(it)}"><wx-open-launch-weapp id="launch-btn" username="${it.mpOriginalId || ''}" path="${it.mpPath || ''}"><script type="text/wxtag-template">${img(it)}</script></wx-open-launch-weapp></div>`;
      case 'link':
        return `<div class="itemItem noMargin" id='${i}' onclick="redirect(2, '${it.linkAddress || ''}')" style="${pos(it, false)}">${img(it)}</div>`;
      case 'quickOrder':
        return `<div onclick="redirect(4)" class="itemItem quickOrder noMargin" id='${i}' style="${pos(it)}">${img(it)}</div>`;
      case 'welcome':
        return `<div onclick="redirect(6)" class="item" style="${pos(it, false)}">${img(it)}</div>`;
      default:
        return `<div class="item" id='${i}' style="${pos(it)}">${img(it)}</div>`;
    }
  };
  return `<div class="page item" data-debug-times='xxx' data-showType="${showType}" style="background-image: url(${c.backgroundImage || ''});background-color:${c.backgroundColor || ''};padding: 0;margin: 0;min-height: ${(h / w) * 100}vw;height: ${(h / w) * 100}vw;"><div class="list">${(c.hotAreas || []).map(area).join('')}</div></div>`;
}

/** 扫码演示 / 模板预览：二维码热区在预览图上的位置（取不到返回 null，不画） */
function qrOverlay(strangerConfig, renderWidth) {
  const c = strangerConfig || {};
  const qr = (c.hotAreas || []).find((h) => h.type === 'qrcode');
  if (!qr || !c.backgroundImageWidth) return null;
  const { canvasWidth, containerHeight } = canvasMetrics();
  const realH = (+c.backgroundImageHeight / +c.backgroundImageWidth) * canvasWidth;
  const yFix = toPercent((containerHeight - realH) / 2, canvasWidth);
  const k = renderWidth / 100;
  return { left: qr.xPercent * k, top: (qr.yPercent - yFix) * k, width: qr.widthPercent * k, height: qr.heightPercent * k };
}

function displayQr(metadata, code) {
  return (code === 'qrCode' ? metadata.qrCode : '') || metadata.preQrCode || '';
}

/** 停用备用员工时保留名单，只清除当前生效的筛选。 */
function backupFilter(openFilter, filterUserIds, previous) {
  return { ...previous, openFilter, filterUserIds, $filterUserIds: openFilter && filterUserIds.length ? filterUserIds : false };
}

/** 企业微信通讯录选员工：single 返回员工档案，multi 返回 userid 数组 */
async function pickStaff(mode = 'single', selected = []) {
  const result = await pickEnterpriseContacts({ mode, selectedUserIds: selected || [] });
  if (!result) return null;
  const users = result.userList || [];
  if (mode !== 'single') return users.map((u) => u.id);
  if (result.staff) return result.staff[0] || null;
  if (!users[0]) return null;
  const r = await request({ url: SC_API.staffs, data: { nickName: users[0].id } });
  return (r.data && r.data[0]) || { nickName: users[0].id, name: users[0].id };
}

/** 下载网络图存相册；拒绝授权引导 openSetting */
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
          const msg = (e && e.errMsg) || '';
          if (/auth|deny|denied/.test(msg)) {
            wx.showModal({ title: '提示', content: '需要授权保存到相册', confirmText: '去设置', success: (m) => { if (m.confirm) wx.openSetting(); } });
          } else if (!/cancel/.test(msg)) {
            wx.showModal({ title: '提示', content: '图片保存失败，请检查企业微信的相册和存储权限', showCancel: false, confirmText: '知道了' });
          }
          resolve(false);
        },
      }),
      fail: () => { wx.hideLoading(); wx.showToast({ title: '图片下载失败', icon: 'none' }); resolve(false); },
    });
  });
}

const IP_TAG_PICKER = '/compon/tag-picker/index?mode=flat&categoryCode=IP_TAG&title=%E9%80%89%E6%8B%A9%E9%97%A8%E5%BA%97%E5%8F%B7%E6%A0%87%E7%AD%BE';
const isIpTag = (t) => t && t.metadata && t.metadata.code === 'IP_TAG';
const asIpTags = (list) => (list || []).map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: 'IP_TAG' } }));

module.exports = {
  ICONS, QR_SAMPLE, DEMO_BG, DEFAULT_TEMPLATE_CATALOG, PUSH_APP, TABLE_TYPES, TEMPLATE_ICONS, iconUrl, COLORS,
  DEFAULT_POSTER, DEFAULT_STICKER, json, contactOf, parseWelcome, formatAttachments, welcomeFromWelMsg, newWelcome,
  buildPoster, buildSticker, voOf, composePicture, stickerItems, canvasMetrics, toPercent, buildPageHtml, qrOverlay,
  pickStaff, backupFilter, displayQr, saveImage, IP_TAG_PICKER, isIpTag, asIpTags,
};
