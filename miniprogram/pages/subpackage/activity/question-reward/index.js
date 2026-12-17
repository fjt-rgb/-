const service = require('../../../../services/question-reward');
const { login } = require('../../../../utils/login');
const { toast, confirm } = require('../../../../utils/util');
const model = require('./model');

const ROUTE = '/pages/subpackage/activity/question-reward/index';
const FR_MINIPROGRAM = { appId: 'wxe87f500c8cef4c8a', path: 'pages/home/home' };

function validParam(value) {
  return typeof value === 'string' && !!value.trim() && !['null', 'undefined'].includes(value);
}

function location() {
  return new Promise((resolve, reject) => wx.getLocation({ type: 'wgs84', success: resolve, fail: reject }));
}

function couponSerial() {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).slice(-8).padStart(8, '0');
  const random = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return timestamp + random;
}

Page({
  data: {
    state: 'loading', error: '', activityStatus: '', questionIndex: 0, total: 0, question: null,
    cover: '', head: '', color: '#13c2c2', blocks: [], prizes: [], submitted: false,
    submitting: false, claiming: false, rewardOpen: false, reward: null,
  },

  onLoad(query) {
    this.entry = query || {};
    return this.load();
  },

  onShow() {
    this.hidden = false;
    this.syncStatus();
  },

  onHide() {
    this.hidden = true;
    clearTimeout(this.statusTimer);
  },

  onUnload() { this.onHide(); },

  syncStatus() {
    clearTimeout(this.statusTimer);
    if (this.hidden || !this.activity) return;
    const now = Date.now();
    const activityStatus = model.activityStatus(this.activity, now);
    if (activityStatus !== this.data.activityStatus) this.setData({ activityStatus });
    const next = Math.min(...[this.activity.startTime, this.activity.endTime].map(Number).filter((time) => time > now));
    if (Number.isFinite(next)) {
      this.statusTimer = setTimeout(() => this.syncStatus(), Math.min(next - now, 2147483647));
    }
  },

  async load() {
    this.setData({ state: 'loading', error: '', questionIndex: 0, submitted: false, rewardOpen: false });
    try {
      const query = { ...this.entry };
      if (validParam(query.scene)) {
        const config = await service.scene(model.decode(query.scene));
        const decoded = model.queryFromScene(config);
        if (!validParam(decoded.id)) throw new Error('二维码已失效');
        Object.assign(query, decoded);
      }
      if (!validParam(query.id)) throw new Error('缺少活动信息，请从原分享链接或二维码进入');
      this.query = query;
      const [activity, session] = await Promise.all([service.activity(query.id), login()]);
      if (!activity || !activity.id || !activity.sellerId) throw new Error('未找到该活动');
      if (activity.type !== 'QUESTION_REWARD') throw new Error('该活动不是答题活动');
      if (!session || !session.user || !session.user.id) throw new Error('未能获取微信用户，请重试');
      const view = model.activityView(activity);
      const participant = await service.participant(activity.id, session.user.id);
      this.activity = activity;
      this.user = session.user;
      this.questions = view.questions;
      this.answers = model.array(model.parse(participant && participant.metadata && participant.metadata.resume, []));
      this.participant = participant;
      this.rememberInviter();
      this.setData({
        state: 'ready', color: view.color, cover: view.cover, head: view.head,
        blocks: view.blocks, prizes: view.prizes, total: this.questions.length,
        submitted: this.isSubmitted(participant), activityStatus: model.activityStatus(activity),
        question: model.questionView(this.questions[0], this.answers[0]),
      });
      this.syncStatus();
    } catch (error) {
      this.setData({ state: 'error', error: error.message || '活动加载失败，请重试' });
    }
  },

  rememberInviter() {
    const { id: activityId, sellerId } = this.activity;
    const entries = model.array(model.parse(wx.getStorageSync('inviter'), []));
    const found = entries.find((item) => item && item.sid === sellerId && item.aid === activityId);
    const uid = this.query.uid;
    if (validParam(uid) && uid !== this.user.id) {
      if (found) found.inviterId = uid;
      else entries.push({ sid: sellerId, aid: activityId, inviterId: uid });
      wx.setStorageSync('inviter', entries);
      this.inviterId = uid;
    } else {
      this.inviterId = found && found.inviterId !== this.user.id ? found.inviterId : '';
    }
  },

  onShareAppMessage() {
    const query = this.query || this.entry || {};
    if (!validParam(query.id) && validParam(query.scene)) {
      return { title: '快来答题领取奖励吧', path: `${ROUTE}?scene=${encodeURIComponent(query.scene)}` };
    }
    const params = { id: query.id, uid: this.user && this.user.id || query.uid, shopId: query.shopId };
    const search = Object.keys(params).filter((key) => validParam(params[key]))
      .map((key) => `${key}=${encodeURIComponent(params[key])}`).join('&');
    return { title: '快来答题领取奖励吧', path: search ? `${ROUTE}?${search}` : ROUTE };
  },

  setAnswer(value) {
    const index = this.data.questionIndex;
    this.answers[index] = value;
    this.setData({ question: model.questionView(this.questions[index], value) });
  },

  onInput(event) {
    if (!this.data.submitted && !this.data.submitting && this.data.activityStatus === 'active') this.setAnswer(event.detail.value);
  },

  onChoice(event) {
    if (this.data.submitted || this.data.submitting || this.data.activityStatus !== 'active') return;
    const index = String(event.currentTarget.dataset.index);
    if (this.data.question.type === 'radio') return this.setAnswer(index);
    const selected = model.array(this.answers[this.data.questionIndex]).map(String);
    this.setAnswer(selected.includes(index) ? selected.filter((choice) => choice !== index) : selected.concat(index).sort((first, second) => Number(first) - Number(second)));
  },

  async onNext() {
    if (this.data.submitting || this.data.submitted || !this.activity || !this.data.total) return;
    const activityStatus = model.activityStatus(this.activity);
    if (activityStatus !== 'active') return this.setData({ activityStatus });
    const index = this.data.questionIndex;
    const question = this.questions[index];
    const answer = this.answers[index];
    const filled = Array.isArray(answer) ? answer.length > 0 : answer != null && String(answer).trim() !== '';
    if (model.enabled(question.required) && !filled) return toast('请填写答案');
    if (index + 1 < this.questions.length) {
      return this.setData({ questionIndex: index + 1, question: model.questionView(this.questions[index + 1], this.answers[index + 1]) });
    }
    await this.submit();
  },

  async shopOfficer() {
    const { id, sellerId, metadata = {} } = this.activity;
    if (!model.enabled(metadata.shop_officer)) return null;
    let shopId = validParam(this.query.shopId) ? this.query.shopId : '';
    if (!shopId) {
      let point;
      try { point = await location(); } catch (error) {
        if (!model.enabled(metadata.needLocation)) return null;
        if (await confirm('参与活动需要获取地理位置，请开启定位信息')) wx.openSetting();
        throw new Error('请开启定位后重试');
      }
      const shops = await service.nearbyShops(sellerId, id, point);
      const nearest = model.array(shops)[0];
      shopId = nearest && nearest.id;
    }
    return shopId ? service.officer(id, shopId) : null;
  },

  async submit() {
    this.setData({ submitting: true });
    try {
      const { id, sellerId, metadata = {} } = this.activity;
      const existing = await service.participant(id, this.user.id);
      if (this.isSubmitted(existing)) {
        this.setSubmitted(existing);
        return;
      }
      const officer = await this.shopOfficer();
      const staffId = officer && officer.staff && officer.staff.nickName;
      const data = { sellerId, activityId: id, user: this.user, metadata: {} };
      if (this.inviterId) data.inviter = { id: this.inviterId };
      if (officer && officer.shop && officer.shop.id) data.metadata.shopId = officer.shop.id;
      if (staffId) data.metadata.staffId = staffId;

      if (model.enabled(metadata.rule_add_friends) && metadata.contact_id) {
        const { unionId } = { ...this.user.wxUser, ...this.user.wx };
        const contact = model.parse(metadata.contact_scrm, {}) || {};
        const customer = unionId && await service.isCustomer(sellerId, unionId, staffId || model.array(contact.owners)[0]);
        if (!customer) {
          const qrCode = officer && officer.metadata && officer.metadata.qrCode || metadata.qrCode;
          if (!qrCode) throw new Error('暂无可用的好友二维码，请联系活动方');
          if (!this.visitorRegistered && !(existing && existing.id)) {
            await service.registerVisitor(data);
            this.visitorRegistered = true;
          }
          const poster = await service.picture(qrCode).catch(() => '');
          wx.previewImage({ current: poster || qrCode, urls: [poster || qrCode] });
          return;
        }
      }

      data.metadata.formList = JSON.stringify(this.questions);
      data.metadata.resume = JSON.stringify(this.questions.map((question, index) => this.answers[index] ?? (question.type === 'checkbox' ? [] : '')));
      const participant = await service.submit(data);
      if (!participant || !participant.id) throw new Error('未获取到提交结果，请重试');
      this.setSubmitted(participant);
      if (!this.openReward()) wx.showModal({ content: '谢谢参与', showCancel: false, confirmText: '知道了' });
    } catch (error) {
      toast(error.message || '提交失败，请重试');
    } finally {
      this.setData({ submitting: false });
    }
  },

  setSubmitted(participant) {
    this.participant = participant;
    const stored = model.parse(participant.metadata && participant.metadata.resume, null);
    if (Array.isArray(stored)) this.answers = stored;
    this.setData({ submitted: true, questionIndex: 0, question: model.questionView(this.questions[0], this.answers[0]) });
  },

  isSubmitted(participant) {
    if (!participant || !participant.id) return false;
    const activityMetadata = this.activity.metadata || {};
    if (!model.enabled(activityMetadata.rule_add_friends) || !activityMetadata.contact_id) return true;
    const metadata = participant.metadata || {};
    return Array.isArray(model.parse(metadata.resume, null)) || model.array(model.parse(metadata.rewardCoupon, [])).length > 0;
  },

  openReward() {
    const metadata = this.participant && this.participant.metadata;
    this.rewards = model.array(model.parse(metadata && metadata.rewardCoupon, [])).filter((item) => item && item.mold);
    if (!this.rewards.length) return false;
    this.setData({ reward: model.couponView(this.rewards[0].mold, 0), rewardOpen: true });
    return true;
  },

  onCheckReward() { if (!this.openReward()) this.openCoupons(); },
  onCloseReward() { if (!this.data.claiming) this.setData({ rewardOpen: false }); },

  openCoupons() {
    wx.navigateTo({ url: `/pages/subpackage/coupon/coupon-list/index?sid=${encodeURIComponent(this.activity.sellerId)}` });
  },

  async onUseReward() {
    if (this.data.claiming) return;
    const reward = this.rewards && this.rewards[0] && this.rewards[0].mold;
    if (!reward || reward.type !== 'THIRD') {
      this.onCloseReward();
      this.openCoupons();
      return;
    }
    if (!reward.metadata || !reward.metadata.FRCouponId) {
      if (!reward.appId) return toast('暂未配置卡券使用入口');
      wx.navigateToMiniProgram({ appId: reward.appId, path: reward.path, fail: () => toast('无法打开卡券，请重试') });
      return;
    }
    this.setData({ claiming: true });
    try {
      const identity = { ...this.user.wxUser, ...this.user.wx };
      if (!identity.unionId || !identity.openId) throw new Error('未获取到领券账户');
      const uid = await service.frAccount(identity);
      const key = `question-reward:${this.user.id}:${this.activity.id}:${this.participant.id}`;
      const claims = wx.getStorageSync(key) || {};
      for (const [index, item] of this.rewards.entries()) {
        const metadata = item.mold.metadata || {};
        if (!metadata.FRCouponId) continue;
        const ticketId = Number(metadata.FRCouponId);
        if (!Number.isInteger(ticketId) || ticketId <= 0) throw new Error('卡券配置无效，请联系活动方');
        const claimKey = `${ticketId}:${item.id || index}`;
        if (claims[claimKey] && claims[claimKey].done) continue;
        const serial = claims[claimKey] && claims[claimKey].serial || couponSerial();
        claims[claimKey] = { serial, done: false };
        wx.setStorageSync(key, claims);
        const count = Number(metadata.count || item.mold.count);
        const issued = await service.sendFrCoupon(ticketId, uid, Number.isInteger(count) && count > 0 ? count : 1, serial);
        if (!issued || !issued.ticket_codes) throw new Error('卡券领取失败，请重试');
        claims[claimKey].done = true;
        wx.setStorageSync(key, claims);
      }
      this.setData({ rewardOpen: false });
      toast('领取成功', 'success');
      wx.navigateToMiniProgram({ ...FR_MINIPROGRAM, fail: () => toast('请在费芮小程序查看已领取卡券') });
    } catch (error) {
      toast(error.message || '领取失败，请重试');
    } finally {
      this.setData({ claiming: false });
    }
  },

  onPreview(event) {
    const { url, urls } = event.currentTarget.dataset;
    if (url) wx.previewImage({ current: url, urls: urls || [url] });
  },
});
