const { BC_API, MC_API, SC_API, SC_BASE } = require('./api');
const { APPID } = require('../config/index');
const { request } = require('../utils/request');

const FR_SELLER = 'wpV3cNDAAA7gXDSpALtCGXgFxSpYMBQQ';

function read(url, data) {
  return request({ url, data, silent: true }).then((response) => response.data);
}

function post(url, data) {
  return request({ url, data, method: 'POST', silent: true, retryOnTimeout: false }).then((response) => response.data);
}

module.exports = {
  scene: (id) => read(`${BC_API.configs}/${encodeURIComponent(id)}`),
  activity: (id) => read(`${MC_API.activity}/${encodeURIComponent(id)}`),
  participant: (activityId, userId) => read(MC_API.participants, { activityId, userId, pageNum: 1, pageSize: 1 })
    .then((rows) => rows && rows[0]),
  submit: (data) => post(MC_API.participants, data),
  registerVisitor: (data) => post(`${MC_API.participants}/auto`, data),
  officer: (activityId, shopId) => post(`${MC_API.activity}/${encodeURIComponent(activityId)}/officer/${encodeURIComponent(shopId)}`, { toC: true }),
  nearbyShops: (sellerId, activityId, { latitude, longitude }) => read(SC_API.shop, { sellerId, activityId, latitude, longitude, radius: 50 }),
  isCustomer: (sellerId, thirdUnionId, staffWxUserids) => {
    const scope = staffWxUserids ? { staffWxUserids } : { type: 1 };
    return read(SC_API.member, { ...scope, sellerId, thirdUnionId, target: 'friend', appId: APPID, toC: true })
      .then((rows) => Array.isArray(rows) && rows.length > 0);
  },
  picture: (qrCode) => post(`${BC_API.tools}/picture`, {
    backgroundUrl: 'https://feibing-web-assets.oss-cn-shanghai.aliyuncs.com/xcx-static/images/showQrCodeBackground.png',
    items: [{ elementMediaType: 'IMG', elementContent: qrCode, xelementLayoutType: 'ABSOLUTELY', yelementLayoutType: 'ABSOLUTELY', x: 136, y: 480, width: 830, height: 830, sn: 1000 }],
    toC: true,
  }),
  frAccount: async ({ unionId, openId }) => {
    const eid = await read(`${SC_BASE}/sellers/${FR_SELLER}/wxid2eid`, { unionid: unionId, openid: openId });
    if (!eid) throw new Error('未获取到领券账户');
    const uid = await read(`${SC_BASE}/ydd/eid2uid`, { eid });
    if (!uid) throw new Error('未获取到领券账户');
    return uid;
  },
  sendFrCoupon: (ticketId, openId, total, serial) => post(`${SC_BASE}/ydd/coupon/send`, { ticket_id: ticketId, openId, total, order_sn: serial, request_sn: serial }),
};
