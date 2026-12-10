/**
 * 素材节点常量与纯函数（来源：src/subpages/source/constants.ts、channel-two-list、channel-group-list、compon/add/template-tool/let.ts）
 * 类型常量只保留新版一份；routeForContent 统一决定素材表单 form 与详情 view。
 */
const CDN = 'https://feibingassets.cdn.bcebos.com';
const IMG = `${CDN}/images/connect`;

/** 系统素材类型（码值沿用原 constants.ts） */
const SOURCE_TYPES = [
  { name: '文案', type: 'YXDT', id: 'cgdu81l9qgzrh8zyz1okxx8j', children: [
    { name: '朋友圈文案', id: 'cgdu81l9qgzrh8zyz1okxx8j1', type: 'QW_PYQWA', icon: `${IMG}/%E6%9C%8B%E5%8F%8B%E5%9C%88_2.png` },
    { name: '社群群发文案', id: 'cgdu81l9qgzrh8zyz1okxx8j2', type: 'QW_SQQFWA', icon: `${IMG}/%E7%BE%A4%E5%8F%91_2.png` },
    { name: '私聊群发文案', id: 'cgdu81l9qgzrh8zyz1okxx8j3', type: 'QW_SLQFWA', icon: `${IMG}/%E7%A7%81%E8%81%8A_2.png` },
    { name: '小红书笔记', id: 'cgdu81l9qgzrh8zyz1okxx8j4', type: 'XMT_XHSBJ', icon: `${IMG}/%E5%B0%8F%E7%BA%A2%E4%B9%A6_3.png` },
    { name: '大众点评评价', id: 'cgdu81l9qgzrh8zyz1okxx8j5', type: 'XMT_DZDPPJ', icon: `${IMG}/%E7%82%B9%E8%AF%84_2.png` },
    { name: '公众号文章', id: 'cgdu81l9qgzrh8zyz1okxx8j6', type: 'XMT_GZHWZ', icon: `${IMG}/%E5%85%AC%E4%BC%97%E5%8F%B7%E6%96%87%E7%AB%A0_2.png` },
    { name: '短视频脚本', id: 'cgdu81l9qgzrh8zyz1okxx8j7', type: 'XMT_DSPJB', icon: `${IMG}/%E5%85%AC%E4%BC%97%E5%8F%B7%E6%96%87%E7%AB%A0_2.png` },
    { name: '达人探店文案', id: 'cgdu81l9qgzrh8zyz1okxx8j8', type: 'XMT_DRTDWA', icon: `${IMG}/%E9%97%A8%E5%BA%97%E5%8F%B7%E7%A0%81.png` },
  ] },
  { name: 'AI', type: 'AI', id: 'cgdu81l9qxirh8zyz1okyx3x', children: [
    { name: '快捷指令', id: 'cgdu81l93gzrhiopp1okyzt61', type: 'AI_KJZL', icon: `${IMG}/%E4%B8%93%E9%A2%98.png` },
    { name: '提示词', id: 'cgdu81l93gzrhiopp1okyzt62', type: 'AI_TSC', icon: `${IMG}/%E4%B8%93%E9%A2%98.png` },
    { name: '助手库', id: 'kf7m2pz8dv3xq9hn4bj6tw1ry5s', type: 'AI_ZSK', icon: `${IMG}/%E4%B8%93%E9%A2%98.png` },
    { name: '使用案例', id: 'cgdu81l93gzrhiopp1okyzt64', type: 'AI_SYAL', icon: `${IMG}/%E4%B8%93%E9%A2%98.png` },
  ] },
  { name: '知识内容', type: 'ZSNR', id: 'cgdu81l9qgzrh8zyz1okxx2j', children: [
    { name: '专题', id: 'cgdu81l9qgzrh8zyz1okxx2j1', type: 'ZSNR_ZT', icon: `${IMG}/%E4%B8%93%E9%A2%98.png` },
    { name: '知识', id: 'cgdu81l9qgzrh8zyz1okxx2j2', type: 'ZSNR_ZS', icon: `${IMG}/%E7%9F%A5%E8%AF%86.png` },
    { name: '公告', id: 'cgdu81l9qgzrh8zyz1okxx2j3', type: 'ZSNR_GG', icon: `${IMG}/%E5%85%AC%E5%91%8A.png` },
    { name: '话术', id: 'cgdu81l9qgzrh8zyz1okxx2j4', type: 'ZSNR_HS', icon: `${IMG}/%E8%AF%9D%E6%9C%AF.png` },
  ] },
  { name: '场景二维码', type: 'CJEWM', id: 'cgdu81l9qgzrh8zy3k8kxx3j', children: [
    { name: '点评码', id: 'cgdu81l9qgzrh8zy3k8kxx3j1', type: 'CJEWM_DPM', icon: `${IMG}/%E7%82%B9%E8%AF%84%E7%A0%81_2.png` },
    // A11：渠道码不生成「联系我」活码，保持普通附件型素材
    { name: '门店号码', id: 'cgdu81l9qgzrh8zy3k8kxx3j2', type: 'CJEWM_MDHM', icon: `${IMG}/%E9%97%A8%E5%BA%97%E5%8F%B7%E7%A0%81.png` },
    { name: '渠道码', id: 'cgdu81l9qgzrh8zy3k8kxx3j3', type: 'CJEWM_QDM', icon: `${IMG}/%E6%B8%A0%E9%81%93%E7%A0%81.png` },
  ] },
  { name: '文件素材', type: 'WJSC', id: 'uw4utyzplre6w99jrqm7nly7', children: [
    { name: '图片', id: 'uw4utyzplre6w99jrqm7nly71', type: 'WJSC_TP', icon: `${IMG}/%E5%9B%BE%E7%89%87.png` },
    { name: '文件', id: 'uw4utyzplre6w99jrqm7nly72', type: 'WJSC_WJ', icon: `${IMG}/%E6%96%87%E4%BB%B6.png` },
    { name: '视频', id: 'uw4utyzplre6w99jrqm7nly73', type: 'WJSC_SP', icon: `${IMG}/%E8%A7%86%E9%A2%91.png` },
    { name: '选品', id: 'uw4utyzplre6w99jrqm7nly74', type: 'SHOP_WX_TYPE', icon: `${IMG}/%E8%A7%86%E9%A2%91.png` },
  ] },
  { name: '模板', type: 'YXCJMB', id: 'uw4utyzplre6w99jrqquis89t3', children: [
    { name: '点单海报模版', id: 'uw4utyzplre6w99jrqquis89t31', type: 'YXCJMB_DDHB', icon: 'https://dldir1.qq.com/foxmail/icon/oa/10040_100000008_in.svg' },
    { name: '个人名片模版', id: 'uw4utyzplre6w99jrqquis89t32', type: 'YXCJMB_GRMP', icon: `${IMG}/%E6%96%87%E4%BB%B6.png` },
    { name: '营销海报模版', id: 'uw4utyzplre6w99jrqquis89t33', type: 'YXCJMB_YXHB', icon: `${IMG}/%E7%BE%A4%E5%8F%91_2.png` },
    { name: '门店号样式模版', id: 'uw4utyzplre6w99jrqquis89t34', type: 'YXCJMB_MDHYS', icon: `${IMG}/%E9%97%A8%E5%BA%97%E5%8F%B7%E7%A0%81.png` },
  ] },
];

/** 系统内容库类型（知识动态：图片库 / 知识库） */
const SPACE_TYPES = [
  { name: '知识动态', type: 'ZSDT', id: 'cgdu81l90gzrh8zyz198xxzs', children: [
    { name: '图片库', id: 'cgdu81l90gzrh8zyz198xxzs1', type: 'NR_TPK', icon: 'https://dldir1.qq.com/foxmail/icon/oa/10040_18_in.svg' },
    { name: '知识库', id: 'cgdu81l90gzrh8zyz198xxzs2', type: 'NR_ZSK', icon: 'https://dldir1.qq.com/foxmail/icon/oa/10040_23_in.svg' },
  ] },
];

/** 附件型系统类型：文案 8 · AI 4 · 门店号码 · 渠道码 · 文件 4 · 模板 4 */
const ATTACH_TYPES = SOURCE_TYPES.filter((g) => ['YXDT', 'AI', 'WJSC', 'YXCJMB'].includes(g.type))
  .flatMap((g) => g.children.map((c) => c.type)).concat(['CJEWM_MDHM', 'CJEWM_QDM']);

const SYS_TYPE_MAP = SOURCE_TYPES.reduce((m, g) => {
  g.children.forEach((c) => { m[c.type] = { ...c, group: g }; });
  return m;
}, { VIDEO_WX_TYPE: { name: '视频号', type: 'VIDEO_WX_TYPE' } });

/** 统一分流：view=moments|blocks|video；form=attach|block|product|''（只读） */
function routeForContent(item) {
  const md = (item && item.metadata) || {};
  if (md.typee === 'VIDEO_WX_TYPE') return { view: 'video', form: '' };
  if (md.typee === 'SHOP_WX_TYPE') return { view: 'moments', form: 'product' };
  if (ATTACH_TYPES.includes(md.scType)) return { view: 'moments', form: 'attach' };
  return { view: 'blocks', form: 'block' };
}

/** 新建时按类型码决定表单：附件型 → attach，其余（含自定义类型）→ block */
const formForType = (code) => (ATTACH_TYPES.includes(code) ? 'attach' : 'block');

/** 素材的类型码：scType / typee / 类型目录 */
function typeCodeOf(item) {
  const md = (item && item.metadata) || {};
  if (md.scType || md.typee || md.type) return md.scType || md.typee || md.type;
  const cat = ((item && item.catalogs) || []).find((c) => c && c.metadata && c.metadata.type);
  return cat ? cat.metadata.type : '';
}

/** 类型名：系统表 → 自定义类型（id → title）→「未知类型」 */
function typeNameOf(item, customTypes = []) {
  const code = typeCodeOf(item);
  if (SYS_TYPE_MAP[code]) return SYS_TYPE_MAP[code].name;
  const c = customTypes.find((t) => t.id === code);
  return c ? c.title : '未知类型';
}

/** 类型筛选进请求（D8：系统附件型按 scType，其余按 typee） */
function typeFilterParams(code) {
  if (!code) return {};
  return { metadataKey: ATTACH_TYPES.includes(code) ? 'scType' : 'typee', metadataValue: code };
}

/** 类型选择页的系统分组（交给公共 type-list 的 extraGroups） */
function extraGroupsOf(groups) {
  return groups.map((g) => ({
    id: g.id, name: g.name, type: g.type, sys: true, disabled: true,
    data_list: g.children.map((c) => ({ id: c.type, type: c.type, title: c.name, logo: c.icon, body: JSON.stringify({ logo: c.icon }), status: 'PUBLISHED', disabled: true, sys: true })),
  }));
}

const safeParse = (s, d) => {
  if (s == null || s === '') return d;
  if (typeof s !== 'string') return s;
  try { return JSON.parse(s); } catch (e) { return d; }
};

/** 封面：metadata.cover → 首张图片附件 → 默认图 */
const DEFAULT_COVER = `${IMG}/%E5%9B%BE%E7%89%87_list_2.png`;
const DEFAULT_BANNER = 'https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg';
function coverOf(item) {
  const md = (item && item.metadata) || {};
  if (md.cover) return md.cover;
  const att = safeParse(md.attachments, []);
  const img = Array.isArray(att) && att.find((a) => a && a.msgtype === 'image' && a.image);
  return (img && img.image.imgUrl) || DEFAULT_COVER;
}

/** 内容库 metadata.contents：双层 JSON → 素材对象数组 */
function parseSpaceContents(raw) {
  const outer = safeParse(raw, []);
  return (Array.isArray(outer) ? outer : []).map((s) => safeParse(s, null)).filter(Boolean);
}

/** 内容库 metadata.type（JSON）→ 类型名 */
function spaceTypeName(space) {
  const t = safeParse(space && space.metadata && space.metadata.type, null);
  return (t && (t.title || t.name)) || '';
}

/** 图标库（素材图标 / 内容库图标） */
const ICONS = ['1', '2', '100000001', '100000003', '100000004', '100000002', '100000005', '100000006', '100000008', '100000009', '100000011', '100000012',
  '1000101', '02', '03', '05', '06', '07', '08', '09', '11', '12', '13', '14', '15', '17', '18', '19', '20', '21', '23', '24', '25', '1000104', '29', '27', '28']
  .map((n) => `https://dldir1.qq.com/foxmail/icon/oa/10040_${n}_in.svg`);
const DEFAULT_LOGO = `${IMG}/%E9%A3%9E%E6%9C%BA.svg`;

/** 系统频道（禁改禁删）：原「系统」角标名单 + 自动初始化的频道；后端补系统标记字段前以此为准 */
const SYSTEM_PDIDS = ['xingtuxueyuan', 'feibingxingtutuijian', 'feibingchanpinggonggao', 'feibinghulianshouyegonggao', 'feibinghulianzhengce',
  'feibingxiaozhenshouyetuijian', 'feibingxiaozhenshouyezixun', 'feibingxiaodianshouyegonggao', 'sudishopqingjiegonggao', 'sudishopqingjiebaogao', 'sudishopsudixueyuan'];
/** 商品频道（添加内容走选择商品） */
const PRODUCT_PDIDS = ['wxProductHotSales', 'wxProductGaoyong', 'wxProductLowPrice', 'wxProductIncLusive', 'wxProductQuality', 'wxSelectedGifts', 'wxSuperBrands',
  'wxBrandOsmun', 'wxBrandOsmunPro', 'wxBrandNongFuSpring', 'wxBrandTsingtaoBeer', 'wxBrandAdoptaCow', 'wxBrandBosideng', 'wxSelectShop', 'wxProductctHd',
  'wxProductSellerItem', 'wxProductSellerItemBL', 'wxProductctHdBL', 'wxHotCourseBL', 'wxTrainingCourseBL', 'wxListenCourseBL', 'wxFeaturedCourseBL',
  'wxFamousTeachersCourseBL', 'wxSuggestBL', 'wxProductCS', 'wxProductLH', 'wxProductJD', 'wxProductBP'];
/** 视频类系统频道：不可进入 */
const VIDEO_PDIDS = ['wxVideoList', 'wxVideoShowSwiper', 'wxVideoTopSwiper'];

/** 首次为空时初始化的「飞冰星图」频道 */
const CHANNEL_COVER = 'https://fbbc.cdn.bcebos.com/20250303/593969f47efb472b86392386a9a39854.png';
const INIT_CHANNELS = [
  ['热销商品', '飞冰星图-广场-星图选品-热销商品', 'wxProductHotSales'],
  ['高佣商品', '飞冰星图-广场-星图选品-高佣商品', 'wxProductGaoyong'],
  ['低价商品', '飞冰星图-广场-星图选品-低价商品', 'wxProductLowPrice'],
  ['普惠商品', '飞冰星图-广场-星图选品-普惠商品', 'wxProductIncLusive'],
  ['品质商品', '飞冰星图-广场-星图选品-品质商品', 'wxProductQuality'],
  ['精选礼物', '飞冰星图-广场-星图选品-精选礼物', 'wxSelectedGifts'],
  ['超级品牌', '飞冰星图-广场-星图选品-超级品牌', 'wxSuperBrands'],
  ['精选商品', '飞冰星图-广场-星图选品-精选商品', 'wxSelectShop'],
  ['最近活动', '飞冰星图-广场-星图选品-最近活动', 'wxProductctHd'],
  ['企业橱窗', '飞冰星图-企业橱窗', 'wxProductSellerItem'],
  ['企业专题', '飞冰星图-企业专题', 'wxEnterpriseTopics'],
  ['最新资讯', '飞冰星图-广场-星图任务-最新资讯', 'wxTaskInfomation'],
  ['最新资讯', '飞冰星图-推客-推客广场-达人资讯', 'wxCustomerBanner'],
].map(([name, description, pdId]) => ({ name, description, type: 'CONTENT_CHANNEL_MANAGE', metadata: { pdId, cover: CHANNEL_COVER, system: '1' } }));
const INIT_PDIDS = INIT_CHANNELS.map((c) => c.metadata.pdId);

/** 是否系统频道：后端标记 metadata.system 优先，其次两份名单 */
function isSystemChannel(ch) {
  const md = (ch && ch.metadata) || {};
  return md.system === '1' || md.system === true || SYSTEM_PDIDS.includes(md.pdId) || INIT_PDIDS.includes(md.pdId);
}

/** 分组种类 → catalog.type 与文案 */
const GROUP_KINDS = {
  material: { type: 'FILE_GROUP_MANAGE', title: '素材分组', item: '素材' },
  space: { type: 'CONTENT_GROUP_MANAGE', title: '内容库分组', item: '内容库' },
  channel: { type: 'CHANNEL_GROUPING_MANAGE', title: '频道分组', item: '频道' },
};

const GROUP_ICON = `${IMG}/%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png`;
const CHANNEL_ICON = `${CDN}/common/%E9%A2%91%E9%81%93f.svg`;
const DEFAULT_AVATAR = `${CDN}/icon/defaultAvatar.svg`;

/** 列表批量态图标底栏（门店同款，bottom-bar variant=tool items）：编辑标签 / 回收 / 取消编辑 */
const BATCH_TOOL_ITEMS = [
  { key: 'tags', text: '编辑标签', icon: '/assets/icons/equalizer.svg' },
  { key: 'recycle', text: '回收', icon: '/assets/icons/trash.svg' },
  { key: 'cancel', text: '取消编辑', icon: 'https://fbbc.cdn.bcebos.com/20240312/46e1e5fe08dc4a5faf9107f2376c2b73.png' },
];

module.exports = {
  BATCH_TOOL_ITEMS,
  SOURCE_TYPES, SPACE_TYPES, ATTACH_TYPES, SYS_TYPE_MAP, ICONS, DEFAULT_LOGO, DEFAULT_COVER, DEFAULT_BANNER, DEFAULT_AVATAR,
  SYSTEM_PDIDS, PRODUCT_PDIDS, VIDEO_PDIDS, INIT_CHANNELS, GROUP_KINDS, GROUP_ICON, CHANNEL_ICON, IMG, CDN,
  routeForContent, formForType, typeCodeOf, typeNameOf, typeFilterParams, extraGroupsOf, safeParse, coverOf,
  parseSpaceContents, spaceTypeName, isSystemChannel,
};
