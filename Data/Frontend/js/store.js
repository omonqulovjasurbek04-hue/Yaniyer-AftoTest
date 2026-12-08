/* Qurilmadagi ma'lumotlar (localStorage). APK yangilansa ham saqlanib qoladi (ilova ID va imzo bir xil bo'lsa). */
(function (G) {
  const P = 'pm_';
  const raw = {
    get(k) { try { return localStorage.getItem(P + k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(P + k, v) } catch (e) { } },
    del(k) { try { localStorage.removeItem(P + k) } catch (e) { } }
  };
  const getJ = (k, d) => { try { const v = JSON.parse(raw.get(k)); return v == null ? d : v } catch (e) { return d } };
  const setJ = (k, v) => raw.set(k, JSON.stringify(v));
  const PROGRESS = ['stats', 'mist', 'saved', 'tk', 'rec', 'mar', 'days'];

  G.S = {
    getJ, setJ, raw,
    get lang() { return raw.get('lang') || 'uz' }, set lang(v) { raw.set('lang', v) },
    settings() { return Object.assign({ auto: true, shufA: false, examView: false, font: 1 }, getJ('set', {})) },
    setSettings(v) { setJ('set', v) },

    stats() { return getJ('stats', {}) },
    mistakes() { return getJ('mist', []) },
    saved() { return getJ('saved', []) },
    isSaved(id) { return G.S.saved().includes(id) },
    toggleSaved(id) { const s = G.S.saved(), i = s.indexOf(id); i < 0 ? s.push(id) : s.splice(i, 1); setJ('saved', s); return i < 0 },
    clear(list) { setJ(list, []) },
    answer(id, ok, mode) {
      const st = G.S.stats(); st[id] = ok ? 1 : 0; setJ('stats', st);
      const dy = G.S.days(), d = new Date().toISOString().slice(0, 10); dy[d] = (dy[d] || 0) + 1; setJ('days', dy);   // faol kunlar
      const m = G.S.mistakes(), i = m.indexOf(id);
      if (!ok && i < 0) m.push(id);
      if (ok && i >= 0 && mode === 'mistakes') m.splice(i, 1);
      setJ('mist', m);
    },
    days() { return getJ('days', {}) },
    tickets() { return getJ('tk', {}) },
    setTicket(n, c) { const t = G.S.tickets(); if (t[n] == null || c > t[n]) t[n] = c; setJ('tk', t) },
    record(k) { return getJ('rec', {})[k] || 0 },
    setRecord(k, v) { const r = getJ('rec', {}); if (v > (r[k] || 0)) { r[k] = v; setJ('rec', r); return true } return false },
    marathon() { return getJ('mar', null) },
    setMarathon(v) { v ? setJ('mar', v) : raw.del('mar') },
    wipeProgress() { PROGRESS.forEach(raw.del) }
  };
})(window);
