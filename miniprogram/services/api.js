/** 接口路径（由 taro-base/config/api.ts 转换；{sellerId} 由请求层替换） */
const SC_BASE = `/sc/v1`
const SC_BASE_V2 = `/sc/v2`
const SC_BASE_V3 = `/sc/v3`
const UC_BASE = `/uc/v1`
const BC_BASE = `/bc/v1`
const TC_BASE = `/tc/v1`
const CC_BASE = `/cc/v1`
const MC_BASE = `/mc/v1`
const MC_BASE_V2 = `/mc/v2`
const PC_BASE = `/pc/v1`
const XC_BASE = `/xc/v1`

const SC_API = {
    activity: `${SC_BASE_V2}/sellers/{sellerId}/activities`,
    activitySudi: `${SC_BASE_V2}/sellers/wpV3cNDAAAzB1SvwpAiAkaknw5qaM0zw/activities`,
    address: `${SC_BASE}/sellers/{sellerId}/addresses`,
    configs: `${SC_BASE}/sellers/{sellerId}/configs`,
    catalog: `${SC_BASE}/sellers/{sellerId}/catalogs`,
    contents: `${SC_BASE}/sellers/{sellerId}/contents`,
    coupon: `${SC_BASE}/sellers/{sellerId}/coupons`,
    couponsPlatform: `${SC_BASE}/coupons`,
    couponMolds: `${SC_BASE}/sellers/{sellerId}/coupon-molds`,
    departments: `${SC_BASE}/sellers/{sellerId}/departments`,
    fb: `${SC_BASE}/sellers/{sellerId}/fb/data`,
    files: `${SC_BASE}/sellers/{sellerId}/files`,
    footprints: `${SC_BASE}/sellers/{sellerId}/footprints`,
    member: `${SC_BASE}/sellers/{sellerId}/members`,
    myActivity: `${SC_BASE_V2}/sellers/{sellerId}/me/activities`,
    myParticipants: `${SC_BASE}/sellers/{sellerId}/me/participants`,
    opportunity: `${SC_BASE}/sellers/{sellerId}/opportunity`,
    order: `${SC_BASE}/sellers/{sellerId}/orders`,
    orderMe: `${SC_BASE}/sellers/{sellerId}/me/orders`,
    places: `${SC_BASE}/sellers/{sellerId}/places`,
    partners: `${SC_BASE}/sellers/{sellerId}/partners`,
    products: `${SC_BASE}/sellers/{sellerId}/products`,
    participants: `${SC_BASE}/sellers/{sellerId}/participants`,
    productsPlatform: `${SC_BASE}/products`,
    qrcodes: `${SC_BASE}/sellers/{sellerId}/qr-codes`,
    shop: `${SC_BASE}/sellers/{sellerId}/shops`,
    shopV2: `${SC_BASE}/shops`,
    scrm: `${SC_BASE}/sellers/{sellerId}/scrm`,
    staffs: `${SC_BASE}/sellers/{sellerId}/staffs`,
    sellers: `${SC_BASE}/sellers`,
    sellersC2: `${SC_BASE}/sellers_2c`,
    sellersV2: `${SC_BASE}/sellers/v2`,
    tags: `${SC_BASE}/sellers/{sellerId}/tags`,
    wxCpLogin: `${SC_BASE}/user/login/wx-cp/miniapp`,
    postertemplates: `${SC_BASE}/sellers/{sellerId}/postertemplates`,
    positions: `${SC_BASE}/sellers/{sellerId}/positions`,
    certs: `${SC_BASE}/sellers/{sellerId}/certs`,
    sellerSpace: `${SC_BASE}/sellers/{sellerId}/spaces`,
    accountV2: `${SC_BASE}/user/login/wx-cp/miniapp/inner/v2`,
    clues: `${SC_BASE}/sellers/{sellerId}/clues`,
    approver: `${SC_BASE}/{sellerId}/approver`,
    poi: `${SC_BASE}/sellers/{sellerId}/pois`,
    pob: `${SC_BASE}/sellers/{sellerId}/pobs`,
    sign: `${SC_BASE}/sellers/{sellerId}/sign`,
    douyin: `${SC_BASE}/douyin`,
    feishu: `${SC_BASE}/sellers/{sellerId}/feishu`,
    wallet: `${SC_BASE}/sellers/wallet`,
    walletSeller: `${SC_BASE}/sellers/{sellerId}/wallet`,
    rpt: `${SC_BASE}/rpt/endpoint`, //数据报表
    scrmApi: `${SC_BASE}/scrm/api`,
    licenses: `${SC_BASE}/sellers/{sellerId}/licenses/batch/get/active/info/by/sellerId`,

    seller: `${SC_BASE}/sellers/{sellerId}/`,
    getStoreNumberStatusUrl: `${SC_BASE}/sellers/{sellerId}/preh5config/get`,
    setStoreNumberStatusUrl: `${SC_BASE}/sellers/{sellerId}/preh5config/set`,
    coze: `${SC_BASE}/sellers/{sellerId}/coze/token`,
    league: `${SC_BASE}/sellers/{sellerId}/league`,
    money: `${SC_BASE}/sellers/{sellerId}/money`,
    ec: `${SC_BASE}/sellers/{sellerId}/ec`
}

const UC_API = {
    wxLogin: `${UC_BASE}/auth/login/wx-miniapp`,
    account: `${UC_BASE}/account`,
    users: `${UC_BASE}/users`,
    login: `${UC_BASE}/auth/login`,
    team: `${UC_BASE}/teams`,
    feishuLogin: `${UC_BASE}/auth/login/feishu/miniapp`,
    loginInner: `${UC_BASE}/auth/login/wx-cp/miniapp/inner`,
}

const BC_API = {
    catalogs: `${BC_BASE}/catalogs`,
    tag: `${BC_BASE}/tags`,
    tools: `${BC_BASE}/tools`,
    configs: `${BC_BASE}/configs`,
}

const CC_API = {
    footprints: `${CC_BASE}/footprints`,
    contents: `${CC_BASE}/contents`,
    device: `${CC_BASE}/device`,
    devices: `${CC_BASE}/devices`,
    scannerDevices: `${CC_BASE}/scannerdevice`,
    scannerdevice: `${CC_BASE}/scannerdevice`,
    spaces: `${CC_BASE}/spaces`,
    spaces_batch_delete:`${CC_BASE}`,
}

const TC_API = {
    myOrders: `${TC_BASE}/me/orders`,
    orders: `${TC_BASE}/orders`,
    carts: `${TC_BASE}/carts`,
    hf: `${TC_BASE}/hf`,
}

const MC_API = {
    activity: `${MC_BASE}/activities`,
    checkins: `${MC_BASE}/checkins`,
    participants: `${MC_BASE}/participants`,
    tasks: `${MC_BASE}/tasks`,
    task: `${MC_BASE}/task`,
    task_v2: `${MC_BASE_V2}/tasks`,
    v2_task: `${MC_BASE_V2}/task`,
    plan: `${MC_BASE}/plans`,
    executors: `${MC_BASE}/task/executors`,
    staffScores: `${MC_BASE}/staff/scores`,
    coupons: `${MC_BASE}/coupons`,
    couponMolds: `${MC_BASE}/coupon-molds`,
}

const PC_API = {
    categories: `${PC_BASE}/categories`
}

const XC_API = {
    cp: `${XC_BASE}/cp`,
    cps: `${XC_BASE}/cps`,
    cpsMsg: `${XC_BASE}/cps/msg`,
    miniapps: `${XC_BASE}/miniapps`,
    mps: `${XC_BASE}/mps`,
}

module.exports = { SC_BASE, SC_BASE_V2, SC_BASE_V3, UC_BASE, BC_BASE, TC_BASE, CC_BASE, MC_BASE, MC_BASE_V2, PC_BASE, XC_BASE, SC_API, UC_API, BC_API, CC_API, TC_API, MC_API, PC_API, XC_API };
