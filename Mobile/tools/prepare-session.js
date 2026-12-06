// Ship the same account, refresh and progress client as the React frontend.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'www/js/session');
fs.mkdirSync(dir, { recursive: true });
for (const file of ['api.js', 'license.js', 'store.js', 'runtimeSettings.js', 'profilePhoto.js']) {
  fs.copyFileSync(path.join(root, '../Frontend/src/lib', file), path.join(dir, file));
}
const defaults = JSON.parse(fs.readFileSync(path.join(root, '../Data/web/settings.json'), 'utf8'));
fs.writeFileSync(path.join(root, 'www/js/default-settings.js'), 'window.AVTOTEST_DEFAULTS = ' + JSON.stringify(defaults) + ';\n');
const endpoint = new URL(process.env.AVTOTEST_API_URL || 'http://127.0.0.1:5000/api');
if (endpoint.protocol !== 'https:' && !(endpoint.protocol === 'http:' && endpoint.hostname === '127.0.0.1')) {
  throw new Error('Use an HTTPS backend URL or loopback with adb reverse.');
}
fs.writeFileSync(path.join(root, 'www/js/backend-url.js'), 'window.AVTOTEST_API_URL = ' + JSON.stringify(endpoint.href.replace(/\/$/, '')) + ';\n');
