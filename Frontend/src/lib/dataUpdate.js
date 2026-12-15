import { APP } from './config.js';
import { S } from './store.js';
import { bundledImg, getQD } from './questions.js';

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

export async function updateQuestions() {
  if (!APP.contentBase) throw new Error('no-content');
  const d = await (await cfetch('questions.json')).json();
  if (!d || !Array.isArray(d.q) || !d.q.length || !Array.isArray(d.topics)) throw new Error('bad');
  if (!(d.ver > getQD().ver)) {
    S.raw.del('qnew');
    return { status: 'latest' };
  }
  S.raw.del('qnew');
  return { status: 'done', count: d.q.length };
}

export { bundledImg };
