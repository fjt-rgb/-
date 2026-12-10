#!/usr/bin/env node
/**
 * 生成「管理」宫格图标（对标企业微信工作台应用图标）
 * 48 网格 · 圆角方块底（按分组取色，色值来自企业微信官方色板）· 白色线性图形 2.4 线宽
 * 输出：miniprogram/assets/icons/manage/<key>.svg
 * 用法：node tools/gen-manage-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'miniprogram/assets/icons/manage');

/** 分组底色：[渐变起, 渐变止]（企业微信 blue / 品牌青 / orange / green） */
export const GROUPS = {
  admin: ['#5B9DF5', '#267EF0'],
  collab: ['#3CCBCB', '#13B0B5'],
  offline: ['#FDAA4E', '#FA8F25'],
  online: ['#4CD474', '#26BF4C'],
};

/** 图形：白色描边路径（48 网格，主体落在 13–35） */
export const ICONS = [
  { key: 'enterprise', title: '企业管理', group: 'admin', d: `<rect x="15" y="13" width="18" height="22" rx="2.5"/><path d="M20 18.5h2M26 18.5h2M20 23.5h2M26 23.5h2M21.5 35v-5h5v5"/>` },
  { key: 'safety', title: '安全中心', group: 'admin', d: `<path d="M24 12.5l9 3.4v7.1c0 5.9-3.9 10.3-9 12.5-5.1-2.2-9-6.6-9-12.5v-7.1z"/><path d="M19.8 23.6l3 3 5.6-5.8"/>` },
  { key: 'tag', title: '标签中心', group: 'admin', d: `<path d="M14 16.5v6.9c0 .8.3 1.6.9 2.1l9.6 9.6c1.2 1.2 3.1 1.2 4.2 0l6.1-6.1c1.2-1.2 1.2-3.1 0-4.2l-9.6-9.6c-.6-.6-1.3-.9-2.1-.9H17c-1.7 0-3 1.3-3 3z"/><circle cx="19.8" cy="19.6" r="1.9" fill="#fff" stroke="none"/>` },
  { key: 'business', title: '商务中心', group: 'admin', d: `<rect x="13" y="18" width="22" height="15.5" rx="2.6"/><path d="M19.8 18v-2.4c0-.9.7-1.6 1.6-1.6h5.2c.9 0 1.6.7 1.6 1.6V18M13 24.2h22"/><rect x="21.6" y="22.2" width="4.8" height="4" rx="1.2" fill="#fff" stroke="none"/>` },
  { key: 'stream', title: '上下游', group: 'collab', d: `<circle cx="24" cy="15.2" r="3.2"/><circle cx="15.6" cy="31.6" r="3.2"/><circle cx="32.4" cy="31.6" r="3.2"/><path d="M22.5 18l-5.4 10.8M25.5 18l5.4 10.8M18.8 31.6h10.4"/>` },
  { key: 'task', title: '任务', group: 'collab', d: `<rect x="15" y="14.5" width="18" height="20.5" rx="2.6"/><path d="M20.5 14.5v-1.2c0-.7.6-1.3 1.3-1.3h4.4c.7 0 1.3.6 1.3 1.3v1.2M19.6 22.6l2.1 2.1 3.9-3.9M19.6 29.6h8.8"/>` },
  { key: 'poi', title: '铺位', group: 'offline', d: `<path d="M24 35s-8.2-7.1-8.2-13.3a8.2 8.2 0 0116.4 0C32.2 27.9 24 35 24 35z"/><circle cx="24" cy="21.8" r="2.9"/>` },
  { key: 'shop', title: '门店', group: 'offline', d: `<path d="M15.6 14h16.8l2.4 5.2c0 1.9-1.6 3.4-3.6 3.4s-3.6-1.5-3.6-3.4c0 1.9-1.6 3.4-3.6 3.4s-3.6-1.5-3.6-3.4c0 1.9-1.6 3.4-3.6 3.4s-3.6-1.5-3.6-3.4z"/><path d="M15.4 22.4V34h17.2V22.4M21.4 34v-5.2h5.2V34"/>` },
  { key: 'ip', title: '门店号', group: 'offline', d: `<rect x="14" y="14" width="7.6" height="7.6" rx="1.6"/><rect x="26.4" y="14" width="7.6" height="7.6" rx="1.6"/><rect x="14" y="26.4" width="7.6" height="7.6" rx="1.6"/><g fill="#fff" stroke="none"><rect x="26.4" y="26.4" width="3" height="3" rx=".8"/><rect x="31" y="26.4" width="3" height="3" rx=".8"/><rect x="26.4" y="31" width="3" height="3" rx=".8"/><rect x="31" y="31" width="3" height="3" rx=".8"/></g>` },
  { key: 'equipment', title: '设备', group: 'offline', d: `<rect x="13" y="14" width="22" height="15.4" rx="2.6"/><path d="M24 29.4v4.4M19 34h10"/>` },
  { key: 'product', title: '商品', group: 'offline', d: `<path d="M24 12.8l10.2 5.1v12.2L24 35.2l-10.2-5.1V17.9z"/><path d="M13.8 17.9L24 23l10.2-5.1M24 23v12.2"/>` },
  { key: 'trade', title: '交易', group: 'offline', d: `<path d="M16 13h16v22l-2.7-1.7-2.6 1.7-2.7-1.7-2.7 1.7-2.6-1.7L16 35z"/><path d="M20.6 18.6l3.4 4 3.4-4M24 22.6v6.4M20.9 24.6h6.2M20.9 27.4h6.2"/>` },
  { key: 'customer', title: '客户', group: 'online', d: `<circle cx="21" cy="19" r="4.6"/><path d="M13.4 34c0-4.4 3.4-7.6 7.6-7.6s7.6 3.2 7.6 7.6M31.4 18.6v6.4M28.2 21.8h6.4"/>` },
  { key: 'material', title: '素材', group: 'online', d: `<rect x="13" y="14.6" width="22" height="18.8" rx="2.6"/><circle cx="19.4" cy="20.8" r="2"/><path d="M13.6 30.8l6.4-6.2 4.8 4.6 3.4-3.2 6.4 6"/>` },
  { key: 'coupon', title: '卡券', group: 'online', d: `<path d="M13 18c0-1.1.9-2 2-2h18c1.1 0 2 .9 2 2v3.3a2.7 2.7 0 000 5.4V30c0 1.1-.9 2-2 2H15c-1.1 0-2-.9-2-2v-3.3a2.7 2.7 0 000-5.4z"/><path d="M28.4 18.2v1.4M28.4 23.3v1.4M28.4 28.4v1.4"/>` },
  { key: 'relay', title: '接龙', group: 'online', d: `<path d="M14 17c0-1.7 1.3-3 3-3h14c1.7 0 3 1.3 3 3v10.6c0 1.7-1.3 3-3 3h-7.6L19 34.4v-3.8h-2c-1.7 0-3-1.3-3-3z"/><path d="M19.4 20.2h.1M23 20.2h6M19.4 24.6h.1M23 24.6h6"/>` },
];

export function svg(icon, size = 48) {
  const [a, b] = GROUPS[icon.group];
  const id = `g-${icon.key}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#${id})"/><g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icon.d}</g></svg>\n`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.mkdirSync(out, { recursive: true });
  for (const icon of ICONS) fs.writeFileSync(path.join(out, `${icon.key}.svg`), svg(icon));
  console.log(`${ICONS.length} 个图标 → ${path.relative(root, out)}`);
}
