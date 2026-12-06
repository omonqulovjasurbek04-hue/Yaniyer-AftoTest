import { request } from './api.js';
const P = 'pm_';
let owner = '';
let saving = false;
let revision = 0;
let authenticated = false;
const storageKey = k => P + (owner && PROGRESS.includes(k) ? owner + '_' : '') + k;
const pendingKey = id => P + id + '_pending';
const pending = id => JSON.parse(localStorage.getItem(pendingKey(id)) || '{}');
function queue(k, v) {
  revision++;
  if (!owner || !PROGRESS.includes(k)) return;
  localStorage.setItem(pendingKey(owner), JSON.stringify({ ...pending(owner), [k]: v }));
  void flush();
}
async function flush() {
  if (saving || !authenticated || !owner) return;
  saving = true;
  const id = owner;
  try {
    while (owner === id) {
      const entry = Object.entries(pending(id))[0];
      if (!entry) break;
      const [key, value] = entry;
      await request('/me/avtotest', 'PUT', { key, value: JSON.parse(value) });
      const next = pending(id);
      if (next[key] === value) delete next[key];
      localStorage.setItem(pendingKey(id), JSON.stringify(next));
    }
  } catch { /* Keep pending writes for the next connection. */ }
  finally { saving = false; if (owner && owner !== id) void flush(); }
}
window.addEventListener('online', flush);
setInterval(flush, 30000);
export async function refreshTickets() {
  if (!authenticated || !owner || pending(owner).tk !== undefined) return;
  const id = owner;
  const before = revision;
  const snapshot = await request('/me/avtotest');
  if (id !== owner || before !== revision) return;
  localStorage.setItem(storageKey('tk'), JSON.stringify(snapshot.tk || {}));
}

export function useProgress(id, snapshot = {}) {
  owner = id;
  authenticated = !!id && snapshot !== null;
  if (!authenticated) return;
  const local = pending(id);
  for (const k of PROGRESS) {
    if (k in local) continue;
    if (k in snapshot) localStorage.setItem(storageKey(k), JSON.stringify(snapshot[k]));
    else localStorage.removeItem(storageKey(k));
  }
  void flush();
}
const raw = {
  get(k) {
    try {
      return localStorage.getItem(storageKey(k));
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(storageKey(k), v);
      queue(k, v);
    } catch (e) {}
  },
  del(k) {
    try {
      localStorage.removeItem(storageKey(k)); queue(k, 'null');
    } catch (e) {}
  },
};

const getJ = (k, d) => {
  try {
    const v = JSON.parse(raw.get(k));
    return v == null ? d : v;
  } catch (e) {
    return d;
  }
};
const setJ = (k, v) => raw.set(k, JSON.stringify(v));
const PROGRESS = ['stats', 'mist', 'saved', 'tk', 'rec', 'mar'];

export const S = {
  refreshTickets,
  getJ,
  setJ,
  raw,
  get lang() {
    return raw.get('lang') || 'uz';
  },
  set lang(v) {
    raw.set('lang', v);
  },
  settings() {
    return Object.assign({ auto: true, shufA: false, examView: false, font: 1 }, getJ('set', {}));
  },
  setSettings(v) {
    setJ('set', v);
  },
  stats() {
    return getJ('stats', {});
  },
  mistakes() {
    return getJ('mist', []);
  },
  saved() {
    return getJ('saved', []);
  },
  isSaved(id) {
    return S.saved().includes(id);
  },
  toggleSaved(id) {
    const s = S.saved();
    const i = s.indexOf(id);
    i < 0 ? s.push(id) : s.splice(i, 1);
    setJ('saved', s);
    return i < 0;
  },
  clear(list) {
    setJ(list, []);
  },
  answer(id, ok, mode) {
    const st = S.stats();
    st[id] = ok ? 1 : 0;
    setJ('stats', st);
    const m = S.mistakes();
    const i = m.indexOf(id);
    if (!ok && i < 0) m.push(id);
    if (ok && i >= 0 && mode === 'mistakes') m.splice(i, 1);
    setJ('mist', m);
  },
  tickets() {
    return getJ('tk', {});
  },
  setTicket(n, c) {
    const t = S.tickets();
    if (t[n] == null || c > t[n]) t[n] = c;
    setJ('tk', t);
  },
  record(k) {
    return getJ('rec', {})[k] || 0;
  },
  setRecord(k, v) {
    const r = getJ('rec', {});
    if (v > (r[k] || 0)) {
      r[k] = v;
      setJ('rec', r);
      return true;
    }
    return false;
  },
  marathon() {
    return getJ('mar', null);
  },
  setMarathon(v) {
    v ? setJ('mar', v) : raw.del('mar');
  },
  wipeProgress() {
    PROGRESS.forEach(raw.del);
  },
};

export default S;
