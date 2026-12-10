/**
 * 内容库成员宫格（原 source-detailXin / content-create 设置页签）：最多 8 人，管理员 / 店员用标签样式区分
 * (+) 选人（预选并保留管理员交集）；(−) 进入门店成员勾选移除；底行「门店成员 N人 ›」
 */
const { DEFAULT_AVATAR } = require('../../utils/const');

Component({
  properties: {
    employees: { type: Array, value: [] },
    staffs: { type: Array, value: [] },
    sellerId: String,
  },
  data: { shown: [], avatar: DEFAULT_AVATAR },
  observers: {
    'employees, staffs': function (emps, staffs) {
      const admin = new Set((staffs || []).map((s) => s.id));
      this.setData({ shown: (emps || []).slice(0, 8).map((e) => ({ ...e, admin: admin.has(e.id) })) });
    },
  },
  methods: {
    onAdd() { this.triggerEvent('add'); },
    onRemove() { this.triggerEvent('remove'); },
    onList() { this.triggerEvent('list'); },
  },
});
