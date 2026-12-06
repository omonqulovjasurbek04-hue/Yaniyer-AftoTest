import { APP } from './config.js';

const cacheKey = 'pm_public_settings:' + APP.api;
function apply(data) {
  if (!data || !/^@?[a-zA-Z0-9_]*$/.test(data.telegram) || typeof data.telegram !== 'string'
    || typeof data.videoBase !== 'string'
    || (data.videoBase !== '/api/content/videos/' && data.videoBase && !data.videoBase.startsWith('https://'))
    || !/^\.[a-z0-9]+$/.test(data.videoExt)
    || (data.videoFallbackBase !== undefined && typeof data.videoFallbackBase !== 'string')
    || (data.videoFallbackBase && !data.videoFallbackBase.startsWith('https://'))
    || (data.videoFallbackExt !== undefined && !/^\.[a-z0-9]+$/.test(data.videoFallbackExt))
    || (data.imageBase !== undefined && (typeof data.imageBase !== 'string' || (data.imageBase && !/^https:\/\/.+\/$/.test(data.imageBase))))
    || (data.localVideoIds !== undefined && (!Array.isArray(data.localVideoIds) || !data.localVideoIds.every(v => typeof v === 'string' && /^\d+_\d+$/.test(v))))
    || !Array.isArray(data.unavailableVideos) || !data.unavailableVideos.every(v => typeof v === 'string')
    || !Number.isInteger(data.freeTickets) || data.freeTickets < 1
    || !Array.isArray(data.freeVideoTickets) || !data.freeVideoTickets.every(Number.isInteger)
    || !Array.isArray(data.plans) || !data.plans.every(p => p && ['video', 'oddiy'].includes(p.key)
      && Number.isInteger(p.days) && p.days > 0 && Number.isFinite(p.price) && p.price >= 0
      && typeof p.video === 'boolean')) return false;
  for (const key of ['telegram', 'videoBase', 'videoExt', 'unavailableVideos', 'freeTickets', 'freeVideoTickets', 'plans']) APP[key] = data[key];
  APP.videoFallbackBase = data.videoFallbackBase || data.videoBase;
  APP.videoFallbackExt = data.videoFallbackExt || data.videoExt;
  APP.imageBase = data.imageBase || '';
  APP.localVideoIds = data.localVideoIds || [];
  return true;
}
export async function loadSettings() {
  try { apply(JSON.parse(localStorage.getItem(cacheKey))); } catch {}
  try {
    const response = await fetch(APP.contentBase + 'settings.json', { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
    if (!response.ok) return;
    const data = await response.json();
    if (apply(data)) localStorage.setItem(cacheKey, JSON.stringify(data));
  } catch { /* Use the last valid settings while offline. */ }
}

export function settingsText(key, value, ticketCount) {
  const fill = text => {
    if (typeof text !== 'string' || !text.includes('{')) return text;
    const range = APP.freeTickets === 1 ? '1' : '1–' + APP.freeTickets;
    const days = APP.plans.find(plan => 'plan_' + plan.key === key)?.days;
    const args = [range, APP.freeVideoTickets.join(', ') || '—', ticketCount, days];
    return text.replace(/\{([0-3])\}/g, (match, i) => args[i] ?? match);
  };
  return Array.isArray(value) ? value.map(fill) : fill(value);
}
