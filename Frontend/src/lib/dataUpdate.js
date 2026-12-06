import { APP } from './config.js';
import { S } from './store.js';
import { IDB } from './idb.js';
import { bundledImg, getQD, needImgs } from './questions.js';

const cfetch = (f, o) =>
  fetch(APP.contentBase + f + (f.includes('?') ? '&' : '?') + 't=' + Date.now(), Object.assign({ cache: 'no-store' }, o));

export function qNew() {
  try {
    const v = JSON.parse(S.raw.get('qnew'));
    return v && v.ver > getQD().ver ? v : null;
  } catch (e) {
    return null;
  }
}

export async function checkQuestions() {
  if (!APP.contentBase || !navigator.onLine) return false;
  try {
    const v = await (await cfetch('version.json')).json();
    const had = !!qNew();
    if (v && v.ver > getQD().ver) S.raw.set('qnew', JSON.stringify(v));
    else S.raw.del('qnew');
    return !had && !!qNew();
  } catch (e) {
    return false;
  }
}

export async function updateQuestions(onProgress) {
  if (!APP.contentBase) throw new Error('no-content');
  const d = await (await cfetch('questions.json')).json();
  if (!d || !Array.isArray(d.q) || !d.q.length || !Array.isArray(d.topics)) throw new Error('bad');
  if (!(d.ver > getQD().ver)) {
    S.raw.del('qnew');
    return { status: 'latest' };
  }
  const need = needImgs(d);
  const have = new Set(await IDB.keys().catch(() => []));
  const miss = need.filter((n) => !have.has(n));
  for (let k = 0; k < miss.length; k++) {
    onProgress && onProgress(k + 1, miss.length);
    const r = await cfetch('img/' + encodeURIComponent(miss[k]));
    if (!r.ok) throw new Error('img ' + miss[k]);
    await IDB.put(miss[k], await r.blob());
  }
  const serialized = JSON.stringify(d);
  S.raw.set('qdata', serialized);
  if (S.raw.get('qdata') !== serialized) throw new Error('storage');
  have.forEach((n) => {
    if (!need.includes(n)) IDB.del(n).catch(() => {});
  });
  S.raw.del('qnew');
  return { status: 'done', count: d.q.length };
}

export { bundledImg };
