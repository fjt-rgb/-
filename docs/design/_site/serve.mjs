#!/usr/bin/env node
// 本地预览。不自带服务器 —— 复用 feibing-neo-design 的共享生成器，只把 --site 指向本目录。
// 用法: node docs/design/_site/serve.mjs [--port=7816] [--open]
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const GEN = process.env.NEO_SITE_GEN || '/Users/neo/git/feibing-neo-rust_20260708/docs/feibing-neo-design/_site/operating-site/serve.mjs';
process.argv.push(`--site=${here}`);
if (!process.argv.some((a) => a.startsWith('--port='))) process.argv.push('--port=7816');
await import(GEN);
