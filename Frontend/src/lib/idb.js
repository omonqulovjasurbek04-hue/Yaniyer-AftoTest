let dbp;
const db = () =>
  dbp ||
  (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('pm_img', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('i');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));

const run = (mode, f) =>
  db().then(
    (d) =>
      new Promise((ok, no) => {
        const tr = d.transaction('i', mode);
        const rq = f(tr.objectStore('i'));
        tr.oncomplete = () => ok(rq && rq.result);
        tr.onerror = () => no(tr.error);
      })
  );

export const IDB = {
  get: (k) => run('readonly', (s) => s.get(k)),
  put: (k, v) => run('readwrite', (s) => s.put(v, k)),
  del: (k) => run('readwrite', (s) => s.delete(k)),
  keys: () => run('readonly', (s) => s.getAllKeys()),
};

export default IDB;
