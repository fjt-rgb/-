/** 达人报名项预置池（原 taro-base/config/let.ts customer_task_form）；按类型取 pool(type) */
const POOLS = [
 {
  type: [
   "TASK_TYPE_DY_CLOUD_SCISSORS",
   "TASK_TYPE_DY_EXPLORE",
   "TASK_TYPE_DY_DIRECT_SEEDING",
   "TASK_TYPE_DY_PIN_XUAN"
  ],
  shop_authority: [
   "TASK_TYPE_DY_CLOUD_SCISSORS",
   "TASK_TYPE_DY_EXPLORE",
   "TASK_TYPE_DY_DIRECT_SEEDING"
  ],
  list: [
   {
    id: "vh1axLTJ8uouaRX6ZHCpb2gQ2TU0a40v",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "抖音账号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "AELNZq2ptnUfXosRlbiIIz02Ffz55AJk",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "抖音昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "NRnSV7Vo5wPiARyKTR1oVOUgP5B5ywS7",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "达人等级",
    disabled: true,
    checked: true,
    required: true,
    form_type: "radio",
    select_list: [
     "Lv.0",
     "Lv.1",
     "Lv.2",
     "Lv.3",
     "Lv.4",
     "Lv.5",
     "Lv.6",
     "Lv.7"
    ]
   },
   {
    id: "GZ7IjQn5sswFxwNydEIDHbJvG2xM6XdV",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "粉丝数",
    disabled: true,
    checked: true,
    required: true,
    form_type: "text",
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "OZpyNEFmIxyCEuMNt4KfwvSXH9Fpe6dg",
    childTypeArr: [
     "TASK_TYPE_DY_EXPLORE"
    ],
    title: "探店时间",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    childTypeArr: [
     "TASK_TYPE_DY_DIRECT_SEEDING"
    ],
    title: "直播时间",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "SASNxIq5yS3FBBZC60Kah2RCQrYGWKiy",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "联系方式",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "qjbmDQdS1PJjh6uwZUjriTreH04p60zs",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "微信昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "io3EGGEtcM2qriAcWcRzc2DdAoDvuu3x",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "微信号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "nB7MCHJDFG5k1X82ilj1R3HU3wmIJYIg",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "达人IP",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "gKzUgftl7F9zp82zynWm6m3IaS6UTu0D",
    childTypeArr: [
     "TASK_TYPE_DY_DIRECT_SEEDING"
    ],
    title: "切片内容",
    note: "直播切片内容，大小20M以内",
    form_type: "video",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "XUFgrFRk5d0kHlqvtSCJ15YuKuvfUtTY",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "个人主页截图",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "7OMtYQT7yMwYaiuz0TuTTrcdF5EGgxdC",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "个人主页链接",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "yDcCQuxHMDakN3azPLrTmHuLLqmQJk4p",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "是否签约达人",
    form_type: "radio",
    required: true,
    select_list: [
     "否",
     "是"
    ]
   },
   {
    id: "er0ONebMyBdlw2GGUm524v9JDYobveGx",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "微信收款码",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ],
    note: "请上传微信保存的收款码，请勿用截图图片"
   },
   {
    id: "ISe83P0nZR9CVYxRiuXzBGxonNZkBOTI",
    childTypeArr: [
     "TASK_TYPE_DY_CLOUD_SCISSORS",
     "TASK_TYPE_DY_EXPLORE",
     "TASK_TYPE_DY_DIRECT_SEEDING",
     "TASK_TYPE_DY_PIN_XUAN"
    ],
    title: "支付宝收款码",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ],
    note: "请上传支付宝保存的收款码，请勿用截图图片"
   }
  ]
 },
 {
  type: [
   "TASK_TYPE_XHS_PIN_XUAN"
  ],
  shop_authority: [
   "TASK_TYPE_XHS_PIN_XUAN"
  ],
  list: [
   {
    id: "jvLaBuxhbPzPvT4tln8mH1V6kD0s5GQv",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "小红书号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "fzAudllEGuN6mUSdUU7rM4O2NeaxbRQa",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "小红昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "AOzsGj7YQrgHvm2pgAtfhQagNluIORNl",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "粉丝数",
    form_type: "text",
    disabled: true,
    checked: true,
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "OXSL6LfW6d1lKxEC5d05fTZz1l9rqCEO",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "联系方式",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "qDzM4xR1Rfj7w8vLqgLfhPLGuiIbNLqp",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "微信昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "yG2wSyENFHg0MDjOHSmesgxHMOzz00Lb",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "微信号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "aTyHCTPvq1rx4B5DXtQsDnf8vN6GjKtn",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "个人主页截图",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "95yX6qhBhuXUQfHY7pNTcG8ojtJMhak6",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "个人主页链接",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "si9d960uN34fm2QZZxKB0DrgnqcHDWCK",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "达人类型",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "Gp9cAUrVPFE6KeUBeP77g93OfHa8Wq0A",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "达人所在地",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "hpYm9B4VETHkyoIVuSxtnm7BiM0CBjlh",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "返点",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "xjzdm3M8YObPYZDJI6J4V8QdZkr2MCos",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "赞藏数",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "yiuyiHpnOwlqIRIDXkR9gwfOByFOwDiY",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "粉丝占比",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "lPRzEVt8PuRnFTjuBJTajNxmfdtrZcZK",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "收货地址",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "bnCaxHYWACV4J4Iw9W3FxXhKMiuYO3ZZ",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "微信收款码",
    note: "请上传微信保存的收款码，请勿用截图图片",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "ZIvRrWi23LpZaIktVZODAyE87TTv7TTD",
    childTypeArr: [
     "TASK_TYPE_XHS_PIN_XUAN"
    ],
    title: "支付宝收款码",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ],
    note: "请上传支付宝保存的收款码，请勿用截图图片"
   }
  ]
 },
 {
  type: [
   "TASK_TYPE_SPH_PIN_XUAN"
  ],
  shop_authority: [],
  list: [
   {
    id: "Ee2YqOy6SScj2A51NnUxnMEEjzNio2Pv",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "视频号账号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "cpmEpq16UKlD309KMJHT23ex0n046lfa",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "视频号昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "VTFw0VGpsAHYFLCpFdwHniVkf8hsoTcR",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "粉丝数",
    form_type: "text",
    disabled: true,
    checked: true,
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "OccIc4mNfHpRw0iHy1gjadJjaFfQT762",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "联系方式",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "qth7A7S5vUPzAgoDQPLuzVenbnNXPtfq",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "微信昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "Wod8dHY3fjKSftfqt8mfje7PCLPcWwVo",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "微信号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "SQs0I7JmUjjtCgwRdSsjiA8ClLc4WUYL",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "个人主页截图",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "XLlC5rNH9VHaga89TKq7ZZpGdnxbfVQ1",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "达人所在地",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "h3RYpEQbp84KllvdukctTkbs2jeTJzpa",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "微信收款码",
    note: "请上传微信保存的收款码，请勿用截图图片",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "i9Fqp24vd6Y6ANXxV9RY6OG2LxFGkBFv",
    childTypeArr: [
     "TASK_TYPE_SPH_PIN_XUAN"
    ],
    title: "支付宝收款码",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ],
    note: "请上传支付宝保存的收款码，请勿用截图图片"
   }
  ]
 },
 {
  type: [
   "TASK_TYPE_DZDP_PIN_XUAN"
  ],
  shop_authority: [],
  list: [
   {
    id: "e2hK8oU2OlouvnmnMYYcaUYaua0pR4ad",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "点评昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "leVoEyNpT3DLut0cu2cquZyvqGq9fJt4",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "达人等级",
    disabled: true,
    checked: true,
    required: true,
    form_type: "radio",
    select_list: [
     "Lv.0",
     "Lv.1",
     "Lv.2",
     "Lv.3",
     "Lv.4",
     "Lv.5",
     "Lv.6",
     "Lv.7"
    ]
   },
   {
    id: "cgFIdxWgFOAv4mc9tmkiSiff04OhhQsI",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "粉丝数",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "DG7DV03IHp8BYhM3LFatCNPOpaWvyRNN",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "联系方式",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "aqOlacl9brrfOQqdpDNToihDHZsPTa44",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "微信昵称",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "ghhqyDRPngSzJ5GnNUCrhLCNLaB936CU",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "微信号",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "uAKdMBmNq72z8BDqkSjzuUXZRdEs9H8r",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "个人主页截图",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "Ddc2UH6eYOH2ueOAbKtofzmY7qiyjzYy",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "达人所在地",
    form_type: "text",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "sXihnkhDz4RS2QKPP38kfDMY88Z9HqOk",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "微信收款码",
    note: "请上传微信保存的收款码，请勿用截图图片",
    form_type: "image",
    required: true,
    select_list: [
     "",
     ""
    ]
   },
   {
    id: "MJkfxGBlulB9YSoCYLeLgkSkcYF5sAla",
    childTypeArr: [
     "TASK_TYPE_DZDP_PIN_XUAN"
    ],
    title: "支付宝收款码",
    form_type: "image",
    required: true,
    note: "请上传支付宝保存的收款码，请勿用截图图片",
    select_list: [
     "",
     ""
    ]
   }
  ]
 },
 // 巡检任务（原 src/config/let.ts customer_task_form 末组，inspection 页用；无默认勾选项）
 {
  type: ["INSPECT_TASK", "TASK_TYPE_WX_INSPECTION"],
  shop_authority: [],
  list: [
   { id: "vh1axLTJ8uouaRX6ZHCpb2gQ2TU0a40v", childTypeArr: ["INSPECT_TASK", "TASK_TYPE_WX_INSPECTION"], title: "门店名称", form_type: "text", required: true, select_list: ["", ""] },
   { id: "wHrwbN28zZ4s87Ya7nMr9ALeUoP2Lvi7", childTypeArr: ["INSPECT_TASK", "TASK_TYPE_WX_INSPECTION"], title: "物料拍摄", form_type: "image", required: true, select_list: ["", ""] }
  ]
 }
];

/** 类型对应的预置报名项（无预置池返回空数组，门店 / 巡检类型不崩） */
function pool(type) {
  const g = POOLS.find((x) => x.type.includes(type));
  return g ? g.list.filter((i) => (i.childTypeArr || []).includes(type)).map(({ childTypeArr, ...rest }) => rest) : [];
}

/** 该类型是否可填门店地址 */
function hasShopAddress(type) {
  const g = POOLS.find((x) => x.type.includes(type));
  return !!(g && (g.shop_authority || []).includes(type));
}

/** 新建时默认勾选项（checked 的锁定项） */
function defaults(type) {
  return pool(type).filter((i) => i.checked);
}

module.exports = { pool, defaults, hasShopAddress };
