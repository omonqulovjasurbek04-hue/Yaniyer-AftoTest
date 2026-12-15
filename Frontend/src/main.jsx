import React from 'react';
import { createRoot } from 'react-dom/client';
import './theme-init.js';
import { loadSettings } from './lib/runtimeSettings.js';
import { L } from './lib/license.js';
import { APP } from './lib/config.js';
import { S } from './lib/store.js';
import { setQuestionBank } from './lib/onlineQuestionBank.js';
import './index.css';

if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1));
}

const isAdminPreview = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
S.raw.del('qdata');
async function syncPublishedQuestionBank() {
  const response = await fetch(APP.contentBase + 'questions.json', {
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Savollar yuklanmadi');
  setQuestionBank(await response.json());
}

const appReady = isAdminPreview
  ? syncPublishedQuestionBank().catch(() => {})
  : Promise.all([loadSettings(), L.restore().catch(() => {}), syncPublishedQuestionBank()]);

appReady.then(async () => {
  const { default: App } = await import('./App.jsx');
  createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
  );
}).catch(() => {
  const root = createRoot(document.getElementById('root'));
  root.render(<main><p>Savollarni yuklash uchun internet aloqasini tekshiring.</p>
    <button onClick={() => location.reload()}>Qayta urinish</button></main>);
});
