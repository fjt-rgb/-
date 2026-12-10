// 站点钩子：由共享生成器 feibing-neo-design/_site/operating-site/build.mjs 读取。
// 与 feibing-neo-design/_site/hooks.mjs 同口径：搜索条目用 client.mjs，首页用 home.mjs。
import fs from 'node:fs';
import path from 'node:path';
export { createSearchEntry as searchEntry } from './client.mjs';
export { renderHome, homeStyles } from './home.mjs';

// 界面图的「交互浏览原型」指向 dist/repo/<src>。共享生成器只镜像 feibing-neo-rust 仓库内的 mock，
// 本站的 mock 在本仓库 docs/design/_mockups，这里按同一路径镜像进去。
export function writeSupplement({ root, dist }) {
  const src = path.join(root, '_mockups');
  if (fs.existsSync(src)) fs.cpSync(src, path.join(dist, 'repo', 'docs', 'design', '_mockups'), { recursive: true });
}
