import React from 'react';
import { createRoot } from 'react-dom/client';
import './theme-init.js';
import './browser-deterrents.js';
import { loadSettings } from './lib/runtimeSettings.js';
import { L } from './lib/license.js';
import { APP } from './lib/config.js';
import { S } from './lib/store.js';
import bundledBank from '../../Data/web/questions.json';
import './index.css';

if (window.location.hash.startsWith('#/')) {
  window.history.replaceState(null, '', window.location.hash.slice(1));
}

const isAdminPreview = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/');
async function syncPublishedQuestionBank() {
  if (!navigator.onLine) return;
  try {
    let cachedVersion = 0;
    try {
      cachedVersion = Number(JSON.parse(S.raw.get('qdata') || 'null')?.ver) || 0;
    } catch (error) {
      console.warn('Ignoring an unreadable cached question-bank version.', error);
    }
    const currentVersion = Math.max(Number(bundledBank.ver) || Date.parse(bundledBank.built) || 0, cachedVersion);
    const versionResponse = await fetch(`${APP.contentBase}version.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!versionResponse.ok) throw new Error(`Question-bank version request failed (${versionResponse.status})`);
    const remoteVersion = Number((await versionResponse.json())?.ver);
    if (!Number.isSafeInteger(remoteVersion) || remoteVersion <= currentVersion) return;

    const bankResponse = await fetch(`${APP.contentBase}questions.json?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!bankResponse.ok) throw new Error(`Question-bank request failed (${bankResponse.status})`);
    const bank = await bankResponse.json();
    // Version and bank are read in separate requests. The admin may publish between them,
    // so do not reject a structurally valid bank merely because the two snapshots differ.
    if (!Number.isSafeInteger(Number(bank?.ver)) || !Array.isArray(bank?.topics) || !Array.isArray(bank?.q) || !bank.q.length) {
      throw new Error('Published question bank has an invalid shape or version');
    }
    S.raw.set('qdata', JSON.stringify(bank));
  } catch (error) {
    console.warn('Published question bank could not be loaded; using the bundled or cached copy.', error);
  }
}

const appReady = isAdminPreview
  ? Promise.resolve()
  : Promise.all([loadSettings(), L.restore().catch(() => {}), syncPublishedQuestionBank()]);

appReady.then(async () => {
  const { default: App } = await import('./App.jsx');
  createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
  );
});
