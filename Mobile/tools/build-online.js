// Capacitor packages the same online quiz as the web client.
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const frontend = path.resolve(__dirname, '../../Frontend');
const outDir = path.resolve(__dirname, '../online-www');
const api = new URL(process.env.AVTOTEST_API_URL || 'http://127.0.0.1:5000/api');
if (api.protocol !== 'https:' && !(api.protocol === 'http:' && api.hostname === '127.0.0.1')) {
  throw new Error('AVTOTEST_API_URL uchun HTTPS yoki lokal test manzili kerak');
}
execFileSync(process.execPath, [
  path.join(frontend, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', outDir, '--emptyOutDir',
], {
  cwd: frontend, stdio: 'inherit',
  env: { ...process.env, VITE_API_URL: api.href.replace(/\/$/, '') },
});
