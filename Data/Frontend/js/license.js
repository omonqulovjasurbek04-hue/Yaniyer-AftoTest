/* Litsenziya: login/parol, qurilmaga biriktirish, muddat, masofadan bloklash.
   - Birinchi kirish: internet orqali Google Apps Script ga so'rov, server qurilmani loginga biriktiradi.
   - Keyin ilova to'liq offline ishlaydi: muddat qurilmada tekshiriladi.
   - Soatni orqaga surib aldash: eng katta ko'rilgan vaqt (maxSeen) saqlanadi; vaqt undan orqaga ketsa — qulf.
   - Server vaqti bilan farq (off) saqlanadi, shuning uchun telefon soatini oldinga/orqaga surish muddatni uzaytirmaydi.
   - Internet bo'lsa, har APP.checkEveryHours soatda server bilan solishtiriladi: bloklash/uzaytirish shu orqali keladi. */
(function (G) {
  const K = 'lic';
  const get = () => S.getJ(K, null);
  const save = v => S.setJ(K, v);
  // Test (soxta) serverdan qolgan login (token 't-...') haqiqiy serverda ishlamaydi va eski tarifni ko'rsatib qoladi — o'chiriladi
  if (!APP.mockApi) { const l0 = get(); if (l0 && /^t-/.test(String(l0.token || ''))) S.raw.del(K) }
  const eff = l => Date.now() + (l.off || 0);
  const plugin = n => G.Capacitor && G.Capacitor.Plugins && G.Capacitor.Plugins[n];

  async function deviceId() {
    try { const D = plugin('Device'); if (D && D.getId) { const r = await D.getId(); const id = r.identifier || r.uuid; if (id) return 'a-' + id } } catch (e) { }
    let id = S.raw.get('dev');
    if (!id) { id = 'w-' + (G.crypto && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); S.raw.set('dev', id) }
    return id;
  }
  async function deviceInfo() {
    try { const D = plugin('Device'); if (D && D.getInfo) { const i = await D.getInfo(); return [i.manufacturer, i.model, i.osVersion && 'Android ' + i.osVersion].filter(Boolean).join(' ') } } catch (e) { }
    return navigator.userAgent.slice(0, 120);
  }

  // TEST: soxta server (APP.mockApi). Foydalanuvchilar shu brauzerning localStorage'ida saqlanadi.
  function mock(p) {
    const users = JSON.parse(localStorage.getItem('mockUsers') || '{}'), now = Date.now();
    const keep = () => localStorage.setItem('mockUsers', JSON.stringify(users));
    // TEST: ro'yxatdan o'tgan foydalanuvchi bepul tarifda (1-2 bilet; mavzular yopiq). To'liq tarifni sinash uchun
    // brauzer konsolida: mockSetPlan('998901234567', 'video')  (qaytarish: 'free')
    const ok = u => { const paid = u.paid && u.expires > now; return { ok: true, now, login: u.login, name: u.name, token: u.token, status: 'faol', plan: paid ? u.paid : 'free', expires: paid ? u.expires : null } };
    const u = users[p.login];
    if (p.action === 'register') {
      if (u) return { ok: false, error: 'taken' };
      users[p.login] = { login: p.login, name: p.name, password: p.password, token: 't-' + now.toString(36) + Math.random().toString(36).slice(2) };
      keep(); return ok(users[p.login]);
    }
    if (p.action === 'login') return u && u.password === p.password ? ok(u) : { ok: false, error: 'creds' };
    if (p.action === 'check') return u && u.token === p.token ? ok(u) : { ok: false, error: 'creds' };
    if (p.action === 'update') {
      if (!u || u.token !== p.token) return { ok: false, error: 'revoked' };
      if (p.newPassword) { if (u.password !== p.password) return { ok: false, error: 'creds' }; u.password = p.newPassword }
      if (p.name) u.name = p.name;
      keep(); return ok(u);
    }
    return { ok: false, error: 'api' };
  }

  // TEST: soxta serverda tarif ulash (admin o'rniga)
  G.mockSetPlan = (login, plan) => { const us = JSON.parse(localStorage.getItem('mockUsers') || '{}'), u = us[login]; if (!u) return 'topilmadi';
    if (plan === 'video' || plan === 'oddiy') { u.paid = plan; u.expires = Date.now() + 30 * 864e5 } else { delete u.paid; delete u.expires }
    localStorage.setItem('mockUsers', JSON.stringify(us)); return 'ok — Profil → Tarifni tekshirish yoki sahifani yangilang' };

  async function api(payload) {
    if (APP.mockApi) { await new Promise(r => setTimeout(r, 400)); return mock(payload) }
    if (!APP.api) throw { code: 'api' };
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 20000);
    try {
      // text/plain — Apps Script uchun CORS "preflight" so'rovisiz
      const r = await fetch(APP.api, { method: 'POST', body: JSON.stringify(payload), signal: ctl.signal, redirect: 'follow' });
      return await r.json();
    } catch (e) { throw { code: 'net' } } finally { clearTimeout(tm) }
  }

  function apply(l, res) {
    l.off = res.now - Date.now();
    l.expires = res.expires;
    l.status = res.status;
    l.name = res.name || l.name;
    l.lastCheck = res.now;
    l.maxSeen = Math.max(l.maxSeen || 0, res.now);
    if (res.token) l.token = res.token;
    l.update = res.update || null;
    l.plan = res.plan === 'video' ? 'video' : res.plan === 'free' ? 'free' : 'oddiy';
    save(l);
  }

  G.L = {
    get,
    /** 'ok' | 'free' (bepul versiya, loginsiz) | 'none' (kirilmagan) | 'expired' | 'blocked' | 'clock' (soat orqaga surilgan) | 'revoked' (qurilma bekor qilingan) */
    state() {
      if (APP.devSkipLicense) return 'ok';
      const l = get();
      if (!l || !l.token) return 'none';   // saytga faqat ro'yxatdan o'tib / kirib kiriladi (mehmon rejimi yo'q)
      if (l.status === 'revoked') return 'revoked';
      if (l.status === 'bloklangan') return 'blocked';
      if (l.plan === 'free') return 'free';   // ro'yxatdan o'tgan, tarif hali ulanmagan — muddatsiz bepul versiya
      const t = eff(l);
      if (t < (l.maxSeen || 0) - 10 * 60e3) return 'clock';
      if (!l.expires || t > l.expires) return 'expired';
      return 'ok';
    },
    /** Har daqiqada chaqiriladi: ko'rilgan eng katta vaqtni yangilaydi */
    touch() { const l = get(); if (!l) return; const t = eff(l); if (t > (l.maxSeen || 0) && t - (l.maxSeen || 0) < 400 * 864e5) { l.maxSeen = t; save(l) } },
    /** 'video' (15 kun, video darsliklar bilan) | 'oddiy' (1 oy, videosiz) */
    /** 'free' — bepul versiya (ro'yxatdan o'tgan, tarif ulanmagan; yoki eski loginsiz rejim) */
    plan() { if (APP.devSkipLicense) return 'video'; const l = get(); if (!l || !l.token || l.plan === 'free') return 'free'; return l.plan === 'video' ? 'video' : 'oddiy' },
    /** hisob bilan kirganmi (ro'yxatdan o'tgan yoki login berilgan) */
    hasAccount() { const l = get(); return !!(l && l.token) },
    startFree() { S.raw.set('free', '1') },
    stopFree() { S.raw.del('free') },
    hasVideo() { return G.L.plan() === 'video' },
    daysLeft() { const l = get(); return l && l.expires ? Math.max(0, Math.ceil((l.expires - eff(l)) / 864e5)) : 0 },
    due() { const l = get(); return !!l && (!l.lastCheck || eff(l) - l.lastCheck > APP.checkEveryHours * 3600e3) },

    async login(login, password, name) {
      const id = await deviceId(), device = await deviceInfo();
      const res = await api({ action: 'login', login, password, name, deviceId: id, device, version: APP.version });
      if (!res.ok) throw { code: res.error || 'creds' };
      const l = { login: res.login || login, deviceId: id, maxSeen: 0 };
      apply(l, res); S.raw.del('free'); return l;
    },
    /** O'zi ro'yxatdan o'tish: bepul versiya ochiladi; tarif sotib olinganda admin uni ulaydi */
    async register(login, password, name) {
      const id = await deviceId(), device = await deviceInfo();
      const res = await api({ action: 'register', login, password, name, deviceId: id, device, version: APP.version });
      if (!res.ok) throw { code: res.error || 'net', login: res.login };
      const l = { login: res.login || login, deviceId: id, maxSeen: 0 };
      apply(l, res); S.raw.del('free'); return l;
    },
    async check() {
      const l = get(); if (!l) throw { code: 'none' };
      const res = await api({ action: 'check', login: l.login, token: l.token, deviceId: await deviceId(), version: APP.version });
      if (!res.ok) {
        if (res.error === 'revoked' || res.error === 'creds') { l.status = 'revoked'; save(l) }
        throw { code: res.error || 'net' };
      }
      apply(l, res); return l;
    },
    /** Profilni o'zgartirish: ism va (ixtiyoriy) parol. Parol o'zgarsa eski parol talab qilinadi. */
    async update(name, password, newPassword) {
      const l = get(); if (!l) throw { code: 'none' };
      const res = await api({ action: 'update', login: l.login, token: l.token, deviceId: await deviceId(), name, password, newPassword, version: APP.version });
      if (!res.ok) throw { code: res.error || 'net' };
      apply(l, res); return l;
    },
    logout() { S.raw.del(K) }
  };
})(window);
