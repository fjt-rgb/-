/** 重启开发者工具项目（持开发者工具锁，不打断别的场景）。用法：node tools/verify/restart.js */
const E = require('./engine');

(async () => {
  await E.lock('restart');
  try { console.log((await E.restartDevtools()) ? 'PORT OPEN' : 'PORT CLOSED'); } finally { E.unlock(); }
})();
