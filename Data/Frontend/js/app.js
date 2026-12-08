/* Ilova: ekranlar, marshrutlash, test dvigateli, kirish va ro'yxatdan o'tish. */
(function () {
  'use strict';
  // ---------- yordamchilar ----------
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let lang = T[S.lang] ? S.lang : 'uz';
  const t = k => T[lang][k];
  /** savol matni: manbada faqat o'zbekcha; kirill — avtomatik, rus — o'zbekcha ko'rsatiladi */
  const tx = s => lang === 'kr' ? toCyr(s) : s;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a };
  const fmt = s => { s = Math.max(0, Math.round(s)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') };
  const I = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    car: '<path d="M5 17v2M19 17v2M3 13l2-6a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 6v4H3z"/><path d="M3 13h18"/>',
    book: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.5 11h7M8.5 14.5h7"/>',
    inf: '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
    gauge: '<path d="M3.5 16a9 9 0 1 1 17 0z"/><path d="m12 14 4-4"/>',
    warn: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="m9 5 7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', text: '<path d="M5 6h14M5 10h14M5 14h10M5 18h7"/>',
    split: '<path d="M12 3v18M5 8l-2 4 2 4M19 8l2 4-2 4"/>', shuffle: '<path d="M3 7h3c4 0 6 10 10 10h5M3 17h3c1.5 0 2.7-1.4 3.8-3.2M21 7h-5c-1.5 0-2.7 1.4-3.8 3.2M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
    send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m10 13 4-4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    playf: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
    zoom: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    chevl: '<path d="m15 5-7 7 7 7"/>', arrowl: '<path d="M19 12H5M11 18l-6-6 6-6"/>'
  };
  const icon = (k, c) => `<svg class="i${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`;
  let toastT;
  const toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200) };

  // ---------- ma'lumotlar ----------
  // APK ichidagi baza; telefonda yuklab olingan yangiroq baza bo'lsa — o'sha ishlatiladi
  const BUNDLED = window.QDATA;
  BUNDLED.ver = BUNDLED.ver || Date.parse(BUNDLED.built) || 0;
  const bundledImg = new Set(BUNDLED.q.map(a => a[6]).filter(Boolean));
  let QD = BUNDLED;
  try { const u = JSON.parse(S.raw.get('qdata')); if (u && Array.isArray(u.q) && u.ver > BUNDLED.ver) QD = u } catch (e) { }
  // yangi rasmlar (APK da yo'qlari) qurilma xotirasida (IndexedDB) saqlanadi
  const DLIMG = {};
  const imgSrc = n => !n ? null : bundledImg.has(n) ? 'img/' + n : DLIMG[n] || (APP.contentBase ? APP.contentBase + 'img/' + encodeURIComponent(n) : null);
  const questions = QD.q.map(a => ({ id: a[0], ticket: a[1], n: a[2], q: a[3], o: a[4], c: a[5], _img: a[6] || null, get img() { return imgSrc(this._img) }, topic: a[7], ex: a[8] || null, vid: a[9] || null }));
  const FREE_T = APP.freeTickets || 2, FREE_VID = APP.freeVideoTickets || [1];
  const isFree = () => L.plan() === 'free';
  const ticketOpen = n => !isFree() || n <= FREE_T;
  /** bepul versiyada ochiq sahifalar */
  const FREE_TOP = APP.freeTopics == null ? FREE_T : APP.freeTopics;
  const topicOpen = key => { if (!isFree()) return true; const i = topics.findIndex(tp => tp.key === key); return i >= 0 && i < FREE_TOP };
  const freeOk = (name, a, b) => !name || ['home', 'tickets', 'tariffs', 'profile', 'account', 'settings'].includes(name) || (name === 'topics' && FREE_TOP > 0) || (name === 'quiz' && (a === 'mistakes' || a === 'saved' || (a === 'ticket' && +b >= 1 && +b <= FREE_T) || (a === 'topic' && topicOpen(b))));
  const videoUrl = q => q.vid && APP.videoBase ? APP.videoBase + q.vid + (APP.videoExt || '') : null;
  const byId = {}; questions.forEach(q => byId[q.id] = q);
  const tickets = []; questions.forEach(q => (tickets[q.ticket - 1] = tickets[q.ticket - 1] || []).push(q.id));
  const topics = QD.topics.map(([key, uz, ru]) => ({ key, uz, ru, ids: questions.filter(q => q.topic === key).map(q => q.id) })).filter(x => x.ids.length);
  const topicName = tp => lang === 'ru' ? tp.ru : lang === 'kr' ? toCyr(tp.uz) : tp.uz;
  const all = questions.map(q => q.id);
  const progress = ids => { const st = S.stats(); let ok = 0, seen = 0; ids.forEach(id => { if (id in st) { seen++; if (st[id]) ok++ } }); return { ok, seen, pct: ids.length ? Math.round(ok * 100 / ids.length) : 0 } };

  // ---------- marshrut ----------
  const app = $('#app');
  const go = h => { if (location.hash === h) route(); else location.hash = h };
  let cleanup = null;
  function route() {
    if (cleanup) { cleanup(); cleanup = null }
    closeSheet();
    document.documentElement.lang = lang === 'ru' ? 'ru' : 'uz';
    const st = L.state();
    if (st === 'none') return screenLogin();
    if (st !== 'ok' && st !== 'free') return screenLock(st);
    const [, name, a, b] = (location.hash || '#/home').split('/');
    if (st === 'free' && !freeOk(name, a, b)) { toast(name === 'topics' || a === 'topic' ? t('topicsLocked') : t('paidOnly')); history.replaceState(null, '', '#/tariffs'); return screenTariffs() }
    const scr = { home: screenHome, tickets: screenTickets, topics: screenTopics, special: screenSpecial, cheat: screenCheat, tariffs: screenTariffs, profile: screenProfile, account: screenAccount, settings: screenSettings, quiz: () => screenQuiz(a, b) }[name] || screenHome;
    scr();
  }

  const TABS = [['home', 'home'], ['tickets', 'car'], ['topics', 'book'], ['mistakes', 'alert'], ['profile', 'user']];
  const LSHORT = { uz: 'UZ', kr: 'ЎЗ', ru: 'RU' };
  const langSeg = () => `<div class="lseg" role="group" aria-label="${esc(t('lang'))}">${LANGS.map(([k]) => `<button data-lang="${k}" class="${k === lang ? 'on' : ''}" aria-pressed="${k === lang}">${LSHORT[k] || k}</button>`).join('')}</div>`;
  const isLight = () => S.settings().theme === 'light';
  const brand = () => `<a class="brand" href="#/home" aria-label="Avtotest"><span class="bi">${icon('car')}</span><span class="bn">Avtotest</span></a>`;
  const themeBtn = () => `<button class="cb mute" data-act="theme" aria-label="${esc(isLight() ? t('themeDark') : t('themeLight'))}" aria-pressed="${isLight()}">${icon(isLight() ? 'moon' : 'sun')}</button>`;
  /** sahifa sarlavhasi: [orqaga] Sarlavha / izoh [amallar] */
  const pageHead = (title, sub, back, actions) => `<section class="ph"><div class="ph-l">${back ? `<button class="cb" data-go="${back}" aria-label="${esc(t('back'))}">${icon('arrowl')}</button>` : ''}<div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></div>${actions ? `<div class="ph-r">${actions}</div>` : ''}</section>`;
  function shell(active, title, body, opts = {}) {
    const mist = S.mistakes().filter(id => byId[id]).length;
    app.innerHTML = `<div class="scr${opts.cls ? ' ' + opts.cls : ''}">
      <header class="top"><div class="top-in">${brand()}${langSeg()}
        <div class="tact"><a class="buy" href="#/tariffs">${icon('crown')}<span class="l">${esc(t('buyCourse'))}</span><span class="s">${esc(t('buyShort'))}</span></a>${themeBtn()}<a class="cb" href="#/profile" aria-label="${esc(t('profile'))}">${icon('user')}</a></div></div></header>
      <main class="body" id="body"><div class="wrap">${opts.noHead ? '' : pageHead(title, opts.sub, opts.back, opts.actions)}${body}</div></main>
      <nav class="tabs" aria-label="${esc(t('home'))}"><div class="tabs-in">${TABS.map(([k, ic]) => {
        const href = k === 'mistakes' ? '#/quiz/mistakes' : '#/' + k;
        return `<a href="${href}" class="${active === k ? 'on' : ''}"${active === k ? ' aria-current="page"' : ''}>${icon(ic)}<span><i class="dt">${esc(t(k))}</i><i class="mb">${esc(t(k + 'Tab') || t(k))}</i></span>${k === 'mistakes' && mist ? `<b class="badge">${mist > 99 ? '99+' : mist}</b>` : ''}</a>`;
      }).join('')}</div></nav></div>`;
  }

  // ---------- kirish va ro'yxatdan o'tish ----------
  // Saytga faqat hisob bilan kiriladi. Login = telefon (998901234567) yoki email.
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  const normPhone = v => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 9) d = '998' + d; return /^998\d{9}$/.test(d) ? d : '' };
  const OLD_LOGIN_RE = /^[a-z0-9_.+]{3,32}$/;   // avval berilgan loginlar (masalan jasur_01) ham ishlasin
  const normLogin = v => { v = String(v || '').trim().toLowerCase(); if (EMAIL_RE.test(v)) return v; if (/^[\d\s()+-]+$/.test(v)) return normPhone(v) || (OLD_LOGIN_RE.test(v.replace(/\D/g, '')) ? v.replace(/\D/g, '') : ''); v = v.replace(/\s+/g, ''); return OLD_LOGIN_RE.test(v) ? v : '' };
  let authTab = 'login';
  const authPage = (inner, withTheme) => `<div class="auth"><header class="ah">${brand().replace('href="#/home"', 'href="#/"')}<div class="tact">${langSeg()}${withTheme ? themeBtn() : ''}</div></header>
      <main class="am">${inner}</main><footer class="af"><p class="ver">Avtotest · ${t('version')} ${APP.version}</p></footer></div>`;
  const pwField = (name, label, ac, ph, extra = '') => { const tag = extra ? 'div' : 'label'; return `<${tag} class="fld"><span class="fl">${label}${extra}</span><span class="pw"><input name="${name}" type="password" required autocomplete="${ac}" placeholder="${esc(ph)}" aria-label="${esc(label)}"><button type="button" data-act="pw" aria-label="${esc(t('showPass'))}" aria-pressed="false">${icon('eye')}</button></span></${tag}>` };
  function screenLogin(err) {
    const reg = authTab === 'reg';
    app.innerHTML = authPage(`<section class="acard">
      <header><h1>${t(reg ? 'regTitle' : 'loginTitle')}</h1><p>${reg ? esc(t('regSub').replace('{n}', tickets.length)) : t('loginSub')}</p></header>
      <form id="lf" autocomplete="on" novalidate>
        ${reg ? `<label class="fld"><span>${t('fullName2')}</span><input name="name" required autocomplete="name" placeholder="${esc(t('namePh'))}"></label>
        <label class="fld"><span>${t('phone')}</span><input name="login" type="tel" inputmode="tel" required autocomplete="tel" placeholder="+998 90 123 45 67"></label>`
        : `<label class="fld"><span>${t('phoneOrEmail')}</span><input name="login" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="+998 90 123 45 67"></label>`}
        ${reg ? pwField('password', t('passNew'), 'new-password', t('passPh8'))
              : pwField('password', t('password'), 'current-password', '••••••••', `<button type="button" class="fgt" data-act="forgot"><i class="dt">${t('forgot')}</i><i class="mb">${t('forgotShort')}</i></button>`)}
        <p class="err" id="lerr" role="alert">${err ? esc(err) : ''}</p>
        <button class="btn p big" id="lbtn">${t(reg ? 'regCreate' : 'enter')}${icon('chev')}</button>
      </form>
      <div class="or"><span>${t('or')}</span></div>
      <button class="btn big" data-act="google">${t(reg ? 'googleCont' : 'googleIn')}</button>
      <p class="alink">${t(reg ? 'haveAccount' : 'noAcc')}<button data-auth="${reg ? 'login' : 'reg'}">${t(reg ? 'tabLogin' : 'regLink')}</button></p>
    </section>`);
    $('#lf').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, errEl = $('#lerr'), btn = $('#lbtn');
      const raw = f.login.value, pass = f.password.value;
      const fail = m => { errEl.textContent = m };
      let name = '', login;
      if (reg) {
        name = f.name.value.trim().replace(/\s+/g, ' ');
        if (!name || !raw.trim() || !pass) return fail(t('errFill'));
        if (name.split(' ').length < 2) return fail(t('errName'));
        login = normPhone(raw); if (!login) return fail(t('errPhone'));
        if (pass.length < 8) return fail(t('errPass8'));
      } else {
        if (!raw.trim() || !pass) return fail(t('errFill'));
        login = normLogin(raw); if (!login) return fail(t('errPhoneOrEmail'));
      }
      if (!navigator.onLine && !APP.mockApi) return fail(t('needNet'));
      const lbl = btn.innerHTML;
      btn.disabled = true; btn.textContent = t('checking'); errEl.textContent = '';
      try {
        if (reg) await L.register(login, pass, name);
        else {
          // eski hisob telefon raqamsiz (masalan 901234567) ochilgan bo'lsa — shu ko'rinishda ham urinib ko'ramiz
          const alt = raw.replace(/\D/g, '');
          try { await L.login(login, pass) } catch (x) { if (x.code === 'creds' && /^\d{3,32}$/.test(alt) && alt !== login) await L.login(alt, pass); else throw x }
        }
        if (reg) toast(t('regDone'));
        go('#/home');
      } catch (x) {
        fail(errText(x.code) + (x.code === 'hasAccount' && x.login ? ': ' + x.login : ''));
        btn.disabled = false; btn.innerHTML = lbl;
      }
    };
  }
  const errText = c => ({ taken: t('errTaken'), badLogin: t('errLogin'), badPass: t('errPassShort'), badName: t('errName'), hasAccount: t('errHasAccount'), creds: t('errCreds'), notfound: t('errCreds'), device: t('errDevice'), blocked: t('errBlocked'), expired: t('errExpired'), net: t('errNet'), api: t('errApi'), action: t('errOldServer') }[c] || t('errNet'));

  function screenLock(st) {
    if (APP.wipeOnLock && (st === 'expired' || st === 'blocked')) S.wipeProgress();
    const m = { expired: ['clock', t('lockExpired'), t('lockExpiredNote')], blocked: ['lock', t('lockBlocked'), t('lockBlockedNote')], clock: ['clock', t('lockClock'), t('lockClockNote')], revoked: ['user', t('lockRevoked'), t('lockRevokedNote')] }[st];
    const l = L.get() || {};
    app.innerHTML = authPage(`<section class="acard">
      <div class="lock-ic">${icon(m[0])}</div><header><h1>${esc(m[1])}</h1><p>${esc(m[2])}</p></header>
      ${l.name ? `<p class="who">${esc(l.name)} · ${esc(l.login || '')}</p>` : ''}
      ${st === 'revoked' ? `<button class="btn p big" data-act="relogin">${t('relogin')}</button>` : `<button class="btn p big" data-act="recheck">${icon('refresh')}${t('update')}</button>`}
      <p class="err" id="lerr"></p></section>`, true).replace('class="auth"', 'class="auth lock"');
  }

  // ---------- bosh sahifa ----------
  function screenHome() {
    const l = L.get() || {}, p = progress(all), days = L.daysLeft();
    const mist = S.mistakes().filter(id => byId[id]).length, sv = S.saved().filter(id => byId[id]).length;
    // keyingi yechilmagan OCHIQ bilet; bepul versiyada ochiqlari tugasa — tugma Tariflarga olib boradi
    const done = S.tickets(), nextT = tickets.findIndex((_, k) => done[k + 1] == null && ticketOpen(k + 1)) + 1;
    const upd = l.update && newer(l.update.version, APP.version) ? `<a class="banner" data-act="upd">${icon('download')}<span><b>${t('newVersion')}: ${esc(l.update.version)}</b>${l.update.message ? `<small>${esc(l.update.message)}</small>` : ''}</span>${icon('chev')}</a>` : '';
    // [havola, ikon, nom, izoh, badge, ajratilgan, yopiq]
    const items = [
      ['#/tickets', 'car', t('tickets'), tickets.length + ' ' + t('ticket').toLowerCase() + ' · ' + t('ticketsSub')],
      ['#/topics', 'book', t('topics'), topics.length + ' · ' + t('topicsSub')],
      ['#/quiz/exam', 'clip', t('exam'), t('examRule'), '', 1],
      ['#/quiz/marathon', 'inf', t('marathon'), all.length + ' ' + t('qN') + ' · ' + t('marathonRule')],
      ['#/quiz/mistakes', 'alert', t('mistakes'), t('mistSub'), mist],
      ['#/quiz/saved', 'bookmark', t('saved'), sv + ' ' + t('qN')],
      ['#/quiz/topic/sign', 'warn', t('signs'), t('signsSub')],
      ['#/cheat', 'bolt', t('cheat'), t('cheatSub')]
    ];
    // bepul versiyada yopiq bo'limlar: qulf belgisi, bosilsa — tariflar
    if (isFree()) items.forEach(it => { const [, nm, a] = it[0].split('/'); if (!freeOk(nm, a)) { it[0] = '#/tariffs'; it[1] = 'lock'; it[6] = 1 } });
    const name = (l.name || '').split(' ')[0];
    const qn = qNew() ? `<a class="banner" href="#/settings">${icon('sparkle')}<span><b>${t('qNew')}</b><small>${esc(t('qNewNote'))}</small></span>${icon('chev')}</a>` : '';
    const sub = isFree() ? `${t('plan_free')} · ${t('planTag_free')}` : name ? `${t('hi')}, ${name}!` : '';
    shell('home', t('home'), `
      ${upd}${qn}
      <section class="hero">
        <div><h1>${esc(t('homeTitle'))}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>
        <div class="hstat"><div><b>${p.pct}%</b><small>${t('progress')} · ${p.ok}/${all.length} ${t('correctAns')}</small></div>
          ${APP.devSkipLicense || isFree() ? '' : `<div class="days ${days <= 3 ? 'warn' : ''}"><b>${days}</b><small>${t('daysLeft')}</small></div>`}</div>
        <div class="prog" role="progressbar" aria-valuenow="${p.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p.pct}%"></i></div>
        ${nextT ? `<a class="cta" href="#/quiz/ticket/${nextT}"><span>${t('ticket')} ${nextT}</span>${icon('chev')}</a>`
          : isFree() ? `<a class="cta" href="#/tariffs">${icon('lock')}<span>${t('ctaMore')}</span>${icon('chev')}</a>`
          : `<a class="cta" href="#/quiz/ticket/1"><span>${t('ticket')} 1</span>${icon('chev')}</a>`}
      </section>
      <ul class="modes">${items.map(([href, ic, label, sub, badge, hl, lk], i) => `<li><a class="mode${hl ? ' feat' : ''}${lk ? ' lk' : ''}" href="${href}" style="animation-delay:${Math.min(i * 35, 200)}ms">
        <span class="nb${lk ? ' alt' : ''}">${i + 1}</span><span class="txt"><strong>${esc(label)}${badge ? `<span class="cnt">${badge > 99 ? '99+' : badge}</span>` : ''}</strong><small>${esc(sub)}</small></span>${icon(ic)}</a></li>`).join('')}</ul>
`, { noHead: true });
  }

  let tFilter = 'all';
  function screenTickets() {
    const best = S.tickets(), free = isFree();
    if (!free) tFilter = tFilter === 'free' || tFilter === 'prem' ? 'all' : tFilter;
    const nextT = tickets.findIndex((_, k) => best[k + 1] == null && ticketOpen(k + 1)) + 1;
    const fl = free ? [['all', `${t('fAll')} (${tickets.length})`], ['free', `${t('fFree')} (${Math.min(FREE_T, tickets.length)})`], ['prem', t('fPrem')]]
      : [['all', `${t('fAll')} (${tickets.length})`], ['done', `${t('fDone')} (${Object.keys(best).length})`]];
    const show = n => tFilter === 'free' ? ticketOpen(n) : tFilter === 'prem' ? !ticketOpen(n) : tFilter === 'done' ? best[n] != null : true;
    const grid = tickets.map((ids, k) => {
      const n = k + 1; if (!show(n)) return '';
      const b = best[n], tot = ids.length, done = b != null, pass = done && b >= tot - 2;
      const d = `style="animation-delay:${Math.min(k * 12, 200)}ms"`;
      if (!ticketOpen(n)) return `<a class="tk lk" href="#/tariffs" ${d} aria-label="${t('ticket')} ${n} · ${t('fPrem')}"><span class="nb alt">${n}</span><span class="tt"><b>${t('ticket')} ${n}</b><small>${tot} ${t('qN')} · ${t('fPrem')}</small></span>${icon('lock')}${icon('lock', 'lki')}</a>`;
      const cls = done ? pass ? 'pass' : 'fail' : n === nextT ? 'next' : free ? 'free' : '';
      return `<a class="tk ${cls}" href="#/quiz/ticket/${n}" ${d} aria-label="${t('ticket')} ${n}"><span class="nb">${n}</span><span class="tt"><b>${t('ticket')} ${n}</b><small>${done ? b : 0} / ${tot}${free ? ' · ' + t('fFree') : ''}</small></span>${icon('chev')}</a>`;
    }).join('');
    const legend = `<section class="legend"><ul><li><span class="dot"></span>${t('tSel')}</li>
        ${free ? `<li><span class="dot free"></span>${t('fFree')} (1–${FREE_T})</li><li>${icon('lock')}${t('fPrem')} (${FREE_T + 1}–${tickets.length})</li>` : `<li><span class="dot ok"></span>${t('tPassed')}</li><li><span class="dot bad"></span>${t('tFailed')}</li>`}</ul>
        ${nextT ? `<a class="cta" href="#/quiz/ticket/${nextT}"><span>${t('ticket')} ${nextT}${t('startT')}</span>${icon('chev')}</a>` : ''}</section>`;
    shell('tickets', t('tickets'), `<section class="tgrid" aria-label="${esc(t('tickets'))}">${grid}</section>${legend}`,
      { sub: `${tickets.length} ${t('ticketsHead')} · ${t('perTicket')}`, actions: `<div class="pills" role="tablist">${fl.map(([k, l]) => `<button role="tab" data-tf="${k}" class="${tFilter === k ? 'on' : ''}" aria-selected="${tFilter === k}">${esc(l)}</button>`).join('')}</div>` });
  }

  function screenTopics() {
    const draw = s => {
      s = (s || '').trim().toLowerCase();
      $('#tl').innerHTML = topics.map((tp, i) => {
        if (s && !topicName(tp).toLowerCase().includes(s)) return '';
        const open = topicOpen(tp.key), p = progress(tp.ids);
        return `<li><a class="mode${open ? '' : ' lk'}" href="${open ? '#/quiz/topic/' + tp.key : '#/tariffs'}"${open ? '' : ' data-act="plans"'} style="animation-delay:${Math.min(i * 35, 200)}ms"><span class="nb${open ? '' : ' alt'}">${i + 1}</span><span class="txt"><strong>${esc(topicName(tp))}</strong><small>${tp.ids.length} ${t('qShort')}${p.seen ? ` · ${p.pct}%` : ''}</small></span>${icon(open ? 'chev' : 'lock')}</a></li>`;
      }).join('');
    };
    shell('topics', t('topics'), `<ul class="modes tl" id="tl"></ul>`,
      { cls: 'tp', back: '#/home', sub: `${topics.length} ${t('topicsHead')}`, actions: `<div class="sw sm">${icon('search')}<input id="ts" type="search" placeholder="${esc(t('topicSearch'))}" autocomplete="off" aria-label="${esc(t('topicSearch'))}"></div>` });
    $('#ts').oninput = e => draw(e.target.value);
    draw('');
  }

  function screenSpecial() {
    const st = S.stats(), ic = { hard: 'split', img: 'image', noimg: 'text', yesno: 'check', new: 'sparkle', weak: 'target', rand: 'shuffle' };
    const cnt = { hard: questions.filter(q => q.o.length >= 5).length, img: questions.filter(q => q.img).length, noimg: questions.filter(q => !q.img).length, yesno: questions.filter(q => q.o.length === 2).length, new: questions.filter(q => !(q.id in st)).length, rand: 20 };
    shell('home', t('special'), `<div class="rows two">${t('sp').map(([k, n, d]) => `<a class="row" href="#/quiz/special/${k}">${icon(ic[k])}<div class="tx"><b>${esc(n)}</b><small>${esc(d)}</small></div>${cnt[k] != null ? `<span class="val">${cnt[k]}</span>` : ''}</a>`).join('')}</div>`, { back: '#/home', sub: t('specialSub') });
  }

  function screenCheat() {
    shell('home', t('cheat'), `<div class="sw">${icon('search')}<input id="sq" type="search" placeholder="${esc(t('search'))}" autocomplete="off"></div><p class="muted small" id="sn" style="margin:-4px 4px"></p><div id="cl" class="cheat"></div>`, { back: '#/home', sub: t('cheatSub') });
    let list = [], shown = 0;
    const more = () => {
      const chunk = list.slice(shown, shown + 60); shown += chunk.length;
      $('#cl').insertAdjacentHTML('beforeend', chunk.map(q => `<div class="qa"><span class="id">${q.id}</span><p>${esc(tx(q.q))}</p><p class="a">✓ ${esc(tx(q.o[q.c]))}</p></div>`).join(''));
    };
    const draw = () => {
      const s = $('#sq').value.trim().toLowerCase();
      list = questions.filter(q => !s || (tx(q.q) + ' ' + tx(q.o[q.c]) + ' ' + q.id).toLowerCase().includes(s));
      $('#sn').textContent = list.length + ' ' + t('nRes'); $('#cl').innerHTML = ''; shown = 0; more();
    };
    let tm; $('#sq').oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 150) };
    const body = $('#body'); body.onscroll = () => { if (body.scrollTop + body.clientHeight > body.scrollHeight - 400 && shown < list.length) more() };
    draw();
  }

  // ---------- tariflar ----------
  const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  /** tarif kartalari: Tariflar sahifasi va qulfli mavzu bosilganda ochiladigan panel uchun */
  const planCards = cur => `<div class="plans">${APP.plans.map(p => `
        <section class="plan${p.video ? ' best' : ''}${p.key === cur ? ' cur' : ''}">
          <div class="plan-h"><b>${esc(t('plan_' + p.key))}</b><span class="ptag">${esc(t('planTag_' + p.key))}</span></div>
          ${p.key === cur ? `<span class="pcur">${icon('check')}${esc(t('curPlan'))}</span>` : ''}
          <div class="price">${money(p.price)} <small>${t('sum')}</small></div>
          <ul>${t('planF_' + p.key).map((f, i) => `<li class="${!p.video && i === 3 ? 'no' : ''}">${icon(!p.video && i === 3 ? 'x' : 'check')}${esc(f)}</li>`).join('')}</ul>
          <button class="btn ${p.video ? 'p' : ''} big" data-act="buy" data-plan="${p.key}">${icon('send')}${p.key === cur ? t('renew') : t('buy')}</button>
        </section>`).join('')}</div>`;
  /** qulfli mavzu bosilganda — tarif narxlari paneli (sahifadan chiqmasdan) */
  function showPlans() {
    sheet(`<h3>${icon('lock')} ${esc(t('topicsLocked'))}</h3><p class="muted center" style="margin:0 0 14px">${esc(t('topicsLockedNote').replace('{n}', tickets.length))}</p>
      <div class="sheet-plans">${planCards(L.plan())}</div>
      <div class="acts" style="margin-top:12px"><button class="btn" data-close>${t('close')}</button><a class="btn" href="#/tariffs" data-close>${t('tariffs')}</a></div>`);
  }
  function screenTariffs() {
    const cur = L.plan();
    shell('home', t('tariffs'), `
      ${cur === 'free' ? `<div class="banner">${icon('sparkle')}<span><b>${t('curPlan')}: ${t('plan_free')}</b><small>${esc(t('freeNote'))}</small></span></div>` : ''}
      ${planCards(cur)}
      ${cur === 'free' && L.hasAccount() ? `<button class="btn big" data-act="recheck">${icon('refresh')}${t('checkPlan')}</button><p class="muted small center" style="margin:-8px 0 0">${esc(t('checkPlanNote'))}</p>` : ''}`,
      { back: '#/home', sub: t('buyNote') });
  }

  // ---------- profil va sozlamalar ----------
  function screenProfile() {
    const l = L.get() || {}, free = isFree(), p = progress(all);
    const exp = l.expires ? new Date(l.expires).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ') : '—';
    const name = l.name || t('student');
    const ini = name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'A';
    const ph = /^998\d{9}$/.test(l.login || '') ? l.login.replace(/^998(\d\d)(\d{3})(\d\d)(\d\d)$/, '+998 $1 $2 $3 $4') : (l.login || '—');
    const tk = S.tickets(), solved = Object.keys(tk).length, passed = Object.keys(tk).filter(n => tickets[n - 1] && tk[n] >= tickets[n - 1].length - 2).length;
    const days = S.days(), today = days[new Date().toISOString().slice(0, 10)] || 0, nDays = Object.keys(days).length;
    const curLang = (LANGS.find(([k]) => k === lang) || [, ''])[1];
    const row = (href, ic, ti, sub, right) => `<a class="row" href="${href}">${icon(ic)}<div class="tx"><b>${esc(ti)}</b><small>${esc(sub)}</small></div>${right || icon('chev')}</a>`;
    const stat = (ic, ti, sub, val) => `<div class="row">${icon(ic)}<div class="tx"><b>${esc(ti)}</b><small>${esc(sub)}</small></div><span class="val">${esc(val)}</span></div>`;
    shell('profile', t('profile'), `
      <section class="card prof"><span class="av ini" aria-hidden="true">${esc(ini)}</span>
        <div class="pi"><b>${esc(name)}</b><small>${t('login')}: ${esc(ph)}</small>
          <small>${free ? `${esc(t('plan_free'))} · ${esc(t('planTag_free'))}` : `${t('validUntil')}: ${exp} · ${L.daysLeft()} ${t('daysLeft')}`}</small></div>
        <a class="cb" href="#/account" aria-label="${esc(t('editP'))}">${icon('edit')}</a></section>
      <div class="rows">
        ${row('#/tariffs', 'crown', `${t('plan')}: ${t('plan_' + L.plan())}`, free ? t('upTitle') : t('planTag_' + L.plan()))}
        ${row('#/account', 'edit', t('editP'), t('editSub'))}
        ${row('#/special', 'target', t('special'), t('specialSub'))}
        ${row('#/settings', 'gear', t('settings'), `${curLang} · ${t('fontSize')} · ${t('theme')}`)}
      </div>
      <h2 class="sec">${t('statsHead')}</h2>
      <div class="rows three">
        ${stat('gauge', t('progress'), `${p.ok}/${all.length} ${t('correctAns')}`, p.pct + '%')}
        ${stat('car', t('stSolved'), free ? `${t('fFree')}: ${t('planTag_free')}` : `${t('tPassed')}: ${passed}`, `${solved}/${tickets.length}`)}
        ${stat('clock', t('stDays'), `${t('today')}: ${today} ${t('answersN')}`, `${nDays} ${t('dayN')}`)}
      </div>
      ${free && L.hasAccount() ? `<button class="btn big" data-act="recheck">${icon('refresh')}${t('checkPlan')}</button><p class="muted small center" style="margin:-8px 0 0">${esc(t('checkPlanNote'))}</p>` : ''}
      <button class="btn danger" data-act="logout">${icon('logout')}${t('logout')}</button>
      <p class="ver">${t('version')} ${APP.version} · ${esc(QD.built)}</p>`,
      { cls: 'pf', actions: `<a class="cb" href="#/settings" aria-label="${esc(t('settings'))}">${icon('gear')}</a>` });
  }

  // ---------- profilni tahrirlash (ism, parol) ----------
  function screenAccount() {
    const l = L.get() || {};
    const ph = /^998\d{9}$/.test(l.login || '') ? l.login.replace(/^998(\d\d)(\d{3})(\d\d)(\d\d)$/, '+998 $1 $2 $3 $4') : (l.login || '');
    shell('profile', t('editTitle'), `
      <form id="af" class="stack" autocomplete="off" novalidate>
        <section class="card acc">
          <label class="fld"><span>${t('fullName2')}</span><input name="name" value="${esc(l.name || '')}" autocomplete="name" placeholder="${esc(t('namePh'))}"></label>
          <label class="fld"><span>${t('phone')}</span><input value="${esc(ph)}" disabled><small class="muted small">${t('phoneFixed')}</small></label>
        </section>
        <h2 class="sec">${t('passChange')}</h2>
        <section class="card acc">
          ${pwField('old', t('passOld'), 'current-password', '')}
          ${pwField('p1', t('passNew2'), 'new-password', t('passPh8'))}
          ${pwField('p2', t('password2'), 'new-password', t('passPh8'))}
          <small class="muted small">${t('passKeep')}</small>
        </section>
        <p class="err" id="aerr" role="alert"></p>
        <button class="btn p big" id="abtn">${icon('check')}${t('saveP')}</button>
      </form>`, { back: '#/profile', sub: t('editSub') });
    $('#af').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, err = $('#aerr'), btn = $('#abtn'), fail = m => { err.textContent = m };
      const name = f.name.value.trim().replace(/\s+/g, ' '), old = f.old.value, p1 = f.p1.value, p2 = f.p2.value;
      if (name.split(' ').length < 2) return fail(t('errName'));
      if (p1 || p2) {
        if (!old) return fail(t('errOld'));
        if (p1.length < 8) return fail(t('errPass8'));
        if (p1 !== p2) return fail(t('errPass2'));
      }
      if (name === (l.name || '') && !p1) return go('#/profile');
      if (!navigator.onLine && !APP.mockApi) return fail(t('needNet'));
      const lbl = btn.innerHTML; btn.disabled = true; btn.textContent = t('checking'); err.textContent = '';
      try { await L.update(name, p1 ? old : '', p1); toast(t('savedP')); go('#/profile') }
      catch (x) { fail(x.code === 'creds' ? t('errOldWrong') : errText(x.code)); btn.disabled = false; btn.innerHTML = lbl }
    };
  }

  function screenSettings() {
    const l = L.get() || {}, set = S.settings();
    const tg = (k, lab, note) => `<label class="set"><span>${esc(lab)}${note ? `<small>${esc(note)}</small>` : ''}</span><input type="checkbox" class="sw-in" data-set="${k}" ${set[k] ? 'checked' : ''}></label>`;
    const seg = (name, items, cur) => `<div class="seg">${items.map(([v, lab]) => `<button data-${name}="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${esc(lab)}</button>`).join('')}</div>`;
    const lc = l.lastCheck ? new Date(l.lastCheck).toLocaleString(lang === 'ru' ? 'ru-RU' : 'uz-UZ') : t('never');
    shell('profile', t('settings'), `
      <h2 class="sec">${t('sTest')}</h2>
      <section class="card">${tg('auto', t('sAuto'), t('sAutoNote'))}${tg('shufA', t('sShufA'))}${tg('examView', t('sExam'), t('sExamNote'))}</section>
      <h2 class="sec">${t('theme')}</h2>
      <section class="card"><div class="set col">${seg('theme', [['dark', t('themeD')], ['light', t('themeL')]], set.theme || 'dark')}</div></section>
      <h2 class="sec">${t('lang')}</h2>
      <section class="card"><div class="set col">${seg('lang', LANGS, lang)}</div></section>
      <h2 class="sec">${t('fontSize')}</h2>
      <section class="card"><div class="set col">${seg('font', [[0.9, t('small')], [1, t('medium')], [1.15, t('large')]], set.font)}
        <p class="qa-prev">${esc(t('fontPrev'))}</p></div></section>
      <h2 class="sec">${t('sQ')}</h2>
      <section class="card"><div class="set"><span>${t('qBase')}<small>${questions.length} ${t('qN')} · ${esc(QD.built || '')}</small></span>${qNew() ? `<b class="qnew">${t('qNew')}</b>` : ''}</div></section>
      <button class="btn ${qNew() ? 'p' : ''} big" data-act="qupd">${icon('download')}${t('qUpd')}</button>
      ${isFree() && !L.hasAccount() ? '' : `<h2 class="sec">${t('update')}</h2>
      <button class="btn p big" data-act="update">${icon('refresh')}${t('update')}</button>
      <p class="muted small center" style="margin:-8px 0 0">${t('updateNote')}<br>${t('lastCheck')}: ${esc(lc)}</p>`}
      <button class="btn danger" data-act="wipe">${icon('trash')}${t('resetStats')}</button>
      <p class="ver">${t('version')} ${APP.version}</p>`, { back: '#/profile' });
  }

  // ---------- test ----------
  function setupQuiz(mode, arg) {
    const c = { nav: true, limit: 0, maxWrong: 0, stopOnWrong: false, auto: 0, back: '#/home' };
    let ids = [], title = '', empty = t('emptyQ');
    switch (mode) {
      case 'ticket': { const n = +arg || 1; ids = tickets[n - 1] || []; title = t('ticket') + ' ' + n; c.back = '#/tickets'; c.ticket = n; c.video = true; break }
      case 'topic': { const tp = topics.find(x => x.key === arg) || topics[0]; ids = tp.ids; title = topicName(tp); c.back = arg === 'sign' ? '#/home' : '#/topics'; break }
      case 'special': { const sp = t('sp').find(x => x[0] === arg) || t('sp')[0]; ids = special(sp[0]); title = sp[1]; c.back = '#/special'; break }
      case 'mistakes': ids = S.mistakes().filter(id => byId[id]); title = t('mistakes'); empty = t('emptyMist'); c.list = 'mist'; break;
      case 'saved': ids = S.saved().filter(id => byId[id]); title = t('saved'); empty = t('emptySaved'); c.list = 'saved'; break;
      case 'exam': ids = shuffle(all).slice(0, 20); title = t('exam'); c.limit = 1500; c.maxWrong = 3; break;
      case 'survival': ids = shuffle(all); title = t('survival'); c.nav = false; c.stopOnWrong = true; c.rec = 'survival'; break;
      case 'blitz': ids = shuffle(all); title = t('blitz'); c.nav = false; c.limit = 180; c.auto = 1; c.rec = 'blitz'; break;
      default: {
        mode = 'marathon';
        const m = S.marathon();
        if (m && m.order && m.order.length === all.length && m.order.every(id => byId[id])) { ids = m.order; c.resume = m } else ids = shuffle(all);
        title = t('marathon'); c.nav = false; c.persist = true;
      }
    }
    return { mode, ids, title, empty, c };
  }
  function special(p) {
    const st = S.stats();
    const f = { hard: q => q.o.length >= 5, img: q => !!q.img, noimg: q => !q.img, yesno: q => q.o.length === 2, new: q => !(q.id in st) };
    if (p === 'rand') return shuffle(all).slice(0, 20);
    if (p === 'weak') {
      const cnt = {}; S.mistakes().forEach(id => { const q = byId[id]; if (q) cnt[q.topic] = (cnt[q.topic] || 0) + 1 });
      const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || topics.slice().sort((a, b) => progress(a.ids).pct - progress(b.ids).pct)[0].key;
      return shuffle(questions.filter(q => q.topic === best).map(q => q.id));
    }
    return shuffle(questions.filter(f[p] || f.hard).map(q => q.id));
  }

  function screenQuiz(mode, arg) {
    const SET = S.settings();
    let cfg = setupQuiz(mode, arg); mode = cfg.mode;
    let st;
    const fresh = () => { const r = cfg.c.resume; st = { i: r ? Math.min(r.i || 0, cfg.ids.length - 1) : 0, ans: r ? r.ans || {} : {}, t0: Date.now(), done: false, perm: {}, badVid: {}, vid: {}, vidAuto: {} } };
    fresh();
    const n = () => cfg.ids.length, Q = i => byId[cfg.ids[i]];
    const score = () => { let ok = 0, bad = 0; for (const k in st.ans) { const q = Q(k); if (q) st.ans[k] === q.c ? ok++ : bad++ } return { ok, bad, answered: ok + bad } };
    const elapsed = () => (Date.now() - st.t0) / 1000;
    const reveal = i => st.done || (st.ans[i] != null && !SET.examView);
    const perm = i => st.perm[i] || (st.perm[i] = SET.shufA ? shuffle(Q(i).o.map((_, k) => k)) : Q(i).o.map((_, k) => k));

    function render() {
      const qhead = right => `<header class="top qh"><div class="top-in"><button class="cb" data-go="${cfg.c.back}" aria-label="${esc(t('back'))}">${icon('arrowl')}</button>${right}</div></header>`;
      if (!n()) {
        app.innerHTML = `<div class="scr quiz">${qhead(`<div class="qt"><b>${esc(cfg.title)}</b></div>`)}
          <main class="body"><div class="empty">${icon(mode === 'saved' ? 'bookmark' : 'alert')}<p>${esc(cfg.empty)}</p></div></main></div>`;
        return;
      }
      const q = Q(st.i), a = st.ans[st.i], answered = a != null, rv = reveal(st.i), sc = score();
      const bm = S.isSaved(q.id);
      const opts = perm(st.i).map((k, pos) => {
        let cls = '';
        if (rv) cls = k === q.c ? 'ok' : k === a ? 'bad' : 'dim';
        else if (k === a) cls = 'sel';
        return `<button class="opt ${cls}" data-o="${k}" ${rv ? 'disabled' : ''}><span class="k"><i class="dt">F</i>${pos + 1}</span><span class="v">${esc(tx(q.o[k]))}</span></button>`;
      }).join('');
      // 40 tagacha savol — pastda to'r (dizayndagidek), ko'p bo'lsa — tepada aylantiriladigan qator
      const many = n() > 40;
      const nums = cfg.c.nav ? `<nav class="nums${many ? ' scroll' : ''}" id="nums" aria-label="${esc(t('question'))}">${cfg.ids.map((_, k) => {
        const v = st.ans[k], c = v == null ? '' : reveal(k) ? (v === Q(k).c ? 'ok' : 'bad') : 'ans';
        return `<button class="${c}${k === st.i ? ' cur' : ''}" data-j="${k}"${k === st.i ? ' aria-current="step"' : ''}>${k + 1}</button>`;
      }).join('')}</nav>` : '';
      const last = st.i >= n() - 1;
      // o'ynayotgan video qayta chizilganda boshidan boshlanmasin — eski elementni saqlaymiz
      const ov = $('.qimg.vid video'), keep = ov && ov.dataset.q === String(q.id) && st.vid[st.i] ? { el: ov.parentNode, playing: !ov.paused } : null;
      const nextLbl = st.done ? (last ? t('result') : t('nextQ')) : (last && sc.answered >= n() - (answered ? 0 : 1) ? t('finish') : t('nextQ'));
      app.innerHTML = `<div class="scr quiz">
        ${qhead(`<div class="qt"><b>${esc(cfg.title)}</b><small><i class="dt">${t('question')} </i>${st.i + 1} / ${n()}<i class="mb"> ${t('qOf')}</i> ${(SET.examView && !st.done) || !(sc.ok + sc.bad) ? '' : `· <i class="g">✓ ${sc.ok}</i> <i class="r">✗ ${sc.bad}</i>`} <i class="vdl" id="vdl">${vdlText()}</i></small></div>
          <span class="tm" role="status">${icon(cfg.c.limit ? 'timer' : 'book')}<span id="tm">${cfg.c.limit ? '' : `${st.i + 1}/${n()}`}</span></span>
          ${cfg.c.list ? `<button class="cb mute" data-act="clear" aria-label="${esc(t('clearList'))}">${icon('trash')}</button>` : ''}
          ${cfg.c.persist ? `<button class="cb mute" data-act="restart" aria-label="${esc(t('restart'))}">${icon('reset')}</button>` : ''}
          <button class="cb ${bm ? 'on' : 'mute'}" data-act="bm" aria-pressed="${bm}" aria-label="${esc(bm ? t('bmOn') : t('saved'))}">${icon('bookmark')}</button>`)}
        ${many ? nums : ''}
        <main class="body qbody" id="qs"><div class="wrap">
          <section class="qgrid">
            <h2 class="qq">${esc(tx(q.q))}</h2>
            <div class="qmedia">${media(q, st.i, answered && rv && a !== q.c)}</div>
            <div class="opts" role="group">${opts}</div>
            ${rv && q.ex ? `<div class="ex"><b>${icon('info')}${esc(t('ruleBox'))}</b>${esc(tx(q.ex))}</div>` : ''}
          </section>
          ${many ? '' : nums}
        </div></main>
        ${cfg.c.auto && !st.done ? '' : `<footer class="qfoot"><div class="qfoot-in">
          ${cfg.c.nav ? `<button class="btn pv" data-act="prev" aria-label="${esc(t('prev'))}" ${st.i === 0 ? 'disabled' : ''}>${icon('chevl')}<span>${t('prev')}</span></button>` : ''}
          ${cfg.c.nav && !st.done && !cfg.c.persist ? `<button class="btn" data-act="finish">${t('finish')}</button>` : ''}
          <button class="btn p" data-act="next" ${!answered && !st.done && !cfg.c.nav ? 'disabled' : ''}><span>${nextLbl}</span>${icon('chev')}</button></div></footer>`}
      </div>`;
      const nv = $('.qimg.vid');
      if (keep && nv) { nv.replaceWith(keep.el); if (keep.playing) keep.el.querySelector('video').play().catch(() => { }) }
      else if (nv) { const id = q.id, v = $('video', nv); v.addEventListener('error', () => {
        // yuklangan nusxa o'ynamasa — internetdan o'ynatib ko'ramiz, u ham bo'lmasa rasm qoladi
        if (VC.blob[id] && v.src === VC.blob[id]) { URL.revokeObjectURL(VC.blob[id]); delete VC.blob[id]; v.removeAttribute('data-q'); return render() }
        st.badVid[id] = 1; st.vid[st.i] = 0; if (Q(st.i).id === id) render() }, { once: true }) }
      const nav = $('#nums'), cur = nav && $('.cur', nav);
      if (cur) nav.scrollLeft = cur.offsetLeft - nav.clientWidth / 2 + cur.offsetWidth / 2;
      tick();
    }

    // Rasm o'rni. Biletlarda: video ochiq bo'lsa — chap pastda ▶ tugma, xato javobda video avtomatik o'ynaydi;
    // video yopiq bo'lsa (tarif) — xato javobdan keyin rasm pastida kichik "Premium" oyna.
    const vidAllowed = q => !!(cfg.c.video && q.vid && (FREE_VID.includes(q.ticket) || L.hasVideo()));
    const vidReady = q => vidAllowed(q) && !!APP.videoBase && !st.badVid[q.id];
    function media(q, i, wrong) {
      if (vidReady(q) && st.vid[i]) {
        const src = VC.blob[q.id] || videoUrl(q);
        return `<div class="qimg vid"><video data-q="${esc(q.id)}" src="${esc(src)}" autoplay ${st.vidAuto[i] ? 'muted' : ''} playsinline controls preload="auto"${q.img ? ` poster="${esc(q.img)}"` : ''}></video>
          <button class="vx" data-act="vclose" aria-label="${esc(t('close'))}">${icon('x')}</button></div>`;
      }
      const pic = q.img ? `<button class="qimg" data-act="zoom" aria-label="zoom"><img src="${esc(q.img)}" alt="" decoding="async">${icon('zoom', 'zi')}</button>`
        : `<div class="qimg ph"><img src="img/logo.jpg" alt="" decoding="async"></div>`;
      let over = '';
      if (vidReady(q)) over = `<button class="vplay" data-act="vplay" aria-label="${esc(t('watchVid'))}">${icon('playf')}<span>${esc(t('watchVid'))}</span></button>`;
      else if (cfg.c.video && q.vid && wrong && !vidAllowed(q)) over = `<a class="vlock" href="#/tariffs">${icon('lock')}<span>${esc(t('vidLocked'))}</span><b>${esc(t('buy'))}</b></a>`;
      const note = vidAllowed(q) && APP.videoBase && st.badVid[q.id] ? `<p class="muted small center">${esc(t('vidNet'))}</p>` : '';
      return `<div class="mwrap">${pic}${over}</div>${note}`;
    }

    // ---- videolarni orqa fonda oldindan yuklash (faqat ilova xotirasida; biletdan chiqqanda o'chiriladi) ----
    const VC = { blob: {}, total: 0, done: 0, alive: true, ctl: window.AbortController ? new AbortController() : null };
    function vdlText() { return VC.total ? (VC.done < VC.total ? `⬇ ${VC.done}/${VC.total}` : '▶ ' + VC.total) : '' }
    function preload() {
      if (!APP.videoBase || !cfg.c.video || !cfg.c.ticket) return;
      // joriy savoldan boshlab, keyin qolganlari
      const order = cfg.ids.map((_, k) => (k + st.i) % n()).map(k => Q(k)).filter(q => vidAllowed(q));
      VC.total = order.length; if (!VC.total) return;
      let p = 0;
      const one = async () => {
        while (VC.alive && p < order.length) {
          const q = order[p++];
          try {
            const r = await fetch(videoUrl(q), VC.ctl ? { signal: VC.ctl.signal } : {});
            if (!r.ok) throw new Error(r.status);
            const b = await r.blob();
            if (!VC.alive) return;
            // .mov fayllar ichi MP4 — WebView ishonchli o'ynashi uchun turi mp4 qilib beriladi
            VC.blob[q.id] = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
          } catch (e) { if (!VC.alive) return }
          VC.done++;
          const el = $('#vdl'); if (el) el.textContent = vdlText();
        }
      };
      one(); one();
    }
    function dropVideos() { VC.alive = false; try { VC.ctl && VC.ctl.abort() } catch (e) { } for (const k in VC.blob) URL.revokeObjectURL(VC.blob[k]); VC.blob = {} }

    function tick() {
      const el = $('#tm'); if (!el) return;
      if (cfg.c.limit) {
        const left = cfg.c.limit - (st.done ? st.spent || 0 : elapsed());
        el.textContent = fmt(left); el.parentNode.classList.toggle('warn', left <= 60);
        if (left <= 0 && !st.done) finish('timeUp');
      }
    }

    function choose(k) {
      if (st.done || st.ans[st.i] != null) return;
      const i = st.i, q = Q(i), ok = k === q.c;
      st.ans[i] = k; S.answer(q.id, ok, mode);
      if (!ok && vidReady(q) && !SET.examView && !st.vid[i]) { st.vid[i] = 1; st.vidAuto[i] = 1 }
      if (cfg.c.persist) S.setMarathon({ order: cfg.ids, ans: st.ans, i });
      if (!ok && navigator.vibrate) try { navigator.vibrate(60) } catch (e) { }
      const sc = score(); render();
      if (cfg.c.maxWrong && sc.bad >= cfg.c.maxWrong) return finish('tooMany');
      if (cfg.c.stopOnWrong && !ok) return finish('firstWrong', 1100);
      if (sc.answered >= n() && !cfg.c.nav && !cfg.c.persist) return finish('done', 700);
      if (cfg.c.auto) return setTimeout(() => { if (!st.done) goTo(st.i + 1) }, ok ? 350 : 1000);
      if (SET.auto && (ok || SET.examView) && !st.vid[i] && i < n() - 1) setTimeout(() => { if (!st.done && st.i === i) goTo(i + 1) }, SET.examView ? 250 : 650);
    }
    function goTo(j) {
      if (j < 0) return;
      if (j >= n()) return st.done ? showResult() : next();
      st.i = j;
      if (cfg.c.persist) S.setMarathon({ order: cfg.ids, ans: st.ans, i: j });
      render(); const b = $('#qs'); if (b) b.scrollTop = 0;
    }
    function next() {
      if (st.done) return st.i < n() - 1 ? goTo(st.i + 1) : showResult();
      if (!cfg.c.nav && st.ans[st.i] == null) return;
      if (st.i < n() - 1) return goTo(st.i + 1);
      const un = cfg.ids.findIndex((_, k) => st.ans[k] == null);
      if (un >= 0 && cfg.c.nav) return goTo(un);
      finish('done');
    }
    function finish(reason, delay) {
      if (st.done) return;
      st.done = true; st.reason = reason; st.spent = Math.min(elapsed(), cfg.c.limit || Infinity);
      const sc = score();
      if (cfg.c.ticket) S.setTicket(cfg.c.ticket, sc.ok);
      if (cfg.c.persist && reason === 'done') S.setMarathon(null);
      if (cfg.c.rec) st.newRec = S.setRecord(cfg.c.rec, sc.ok);
      render(); delay ? setTimeout(showResult, delay) : showResult();
    }
    function showResult() {
      const sc = score();
      let head = t('done'), cls = '';
      if (mode === 'exam') { const pass = sc.bad <= 2 && sc.answered === n(); head = pass ? t('passedExam') : t('failedExam'); cls = pass ? 'ok' : 'bad' }
      const why = { timeUp: t('timeUp'), tooMany: t('tooMany'), firstWrong: t('firstWrong') }[st.reason] || '';
      sheet(`<h3 class="${cls}">${esc(head)}</h3>
        <div class="res-big">${cfg.c.rec ? sc.ok : sc.ok + ' / ' + n()}</div><p class="muted center">${esc(st.newRec ? t('newRecord') : why)}</p>
        <div class="res-row"><span>${t('correctN')}<b class="g">${sc.ok}</b></span><span>${t('wrongN')}<b class="r">${sc.bad}</b></span><span>${t('time')}<b>${fmt(st.spent || 0)}</b></span>${cfg.c.rec ? `<span>${t('record')}<b>${S.record(cfg.c.rec)}</b></span>` : ''}</div>
        <div class="acts">${cfg.c.nav ? `<button class="btn" data-act="review">${t('review')}</button>` : ''}<button class="btn" data-go="${cfg.c.back}">${t('back')}</button><button class="btn p" data-act="again">${t('again')}</button></div>`);
    }
    function restart() { closeSheet(); if (cfg.c.persist) S.setMarathon(null); cfg = setupQuiz(mode, arg); fresh(); render() }

    // hodisalar (ekran yopilganda olib tashlanadi)
    const onClick = e => {
      const o = e.target.closest('[data-o]'); if (o) return choose(+o.dataset.o);
      const j = e.target.closest('[data-j]'); if (j) return goTo(+j.dataset.j);
      const a = e.target.closest('[data-act]'); if (!a) return;
      const act = a.dataset.act;
      if (act === 'next') next();
      else if (act === 'prev') goTo(st.i - 1);
      else if (act === 'finish') finish('done');
      else if (act === 'bm') { toast(S.toggleSaved(Q(st.i).id) ? t('bmOn') : t('bmOff')); render() }
      else if (act === 'clear') { S.clear(cfg.c.list); toast(t('cleared')); cfg = setupQuiz(mode, arg); fresh(); render() }
      else if (act === 'restart' || act === 'again') restart();
      else if (act === 'review') { closeSheet(); st.i = 0; render() }
      else if (act === 'zoom') lightbox(Q(st.i).img);
      else if (act === 'vplay') { st.vid[st.i] = 1; st.vidAuto[st.i] = 0; render() }
      else if (act === 'vclose') { st.vid[st.i] = 0; render() }
    };
    const onKey = e => {
      if ($('#lb.on') || $('#sheet.on')) return;
      const d = /^[1-6]$/.test(e.key) ? +e.key : 0;
      if (d) { const p = perm(st.i); if (d <= p.length) choose(p[d - 1]) }
      else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft' && cfg.c.nav) goTo(st.i - 1);
    };
    // chapga/o'ngga surish — savollar orasida o'tish
    let sx = 0, sy = 0, swiping = false;
    const onTs = e => { if (!e.target.closest('#qs')) return; swiping = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY };
    const onTe = e => {
      if (!swiping) return; swiping = false;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
      if (dx < 0) { if (cfg.c.nav || st.ans[st.i] != null || st.done) next() } else if (cfg.c.nav) goTo(st.i - 1);
    };
    // document ga: natija oynasi (#sheet) #app dan tashqarida
    document.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
    app.addEventListener('touchstart', onTs, { passive: true }); app.addEventListener('touchend', onTe);
    const timer = setInterval(() => { if (!st.done) tick() }, 250);
    cleanup = () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); app.removeEventListener('touchstart', onTs); app.removeEventListener('touchend', onTe); clearInterval(timer); closeSheet(); dropVideos() };
    render(); preload();
  }

  // ---------- pastdan chiquvchi oyna ----------
  function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="sheet-c">${html}</div>`; s.classList.add('on') }
  function closeSheet() { $('#sheet').classList.remove('on') }
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet() });

  // ---------- rasmni kattalashtirish (ikki barmoq bilan, ikki marta bosib) ----------
  function lightbox(src) {
    const lb = $('#lb');
    lb.innerHTML = `<img src="${esc(src)}" alt=""><button class="lbx" aria-label="${esc(t('close'))}">${icon('x')}</button>`;
    lb.classList.add('on');
    const img = $('img', lb);
    let s = 1, x = 0, y = 0, d0 = 0, s0 = 1, px = 0, py = 0, lastTap = 0, moved = false;
    const apply = () => { img.style.transform = `translate(${x}px,${y}px) scale(${s})` };
    const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    lb.ontouchstart = e => {
      moved = false;
      if (e.touches.length === 2) { d0 = dist(e); s0 = s }
      else { px = e.touches[0].clientX - x; py = e.touches[0].clientY - y }
    };
    lb.ontouchmove = e => {
      e.preventDefault(); moved = true;
      if (e.touches.length === 2) { s = Math.min(5, Math.max(1, s0 * dist(e) / d0)) }
      else if (s > 1) { x = e.touches[0].clientX - px; y = e.touches[0].clientY - py }
      apply();
    };
    lb.ontouchend = e => {
      if (s <= 1) { s = 1; x = y = 0; apply() }
      if (moved || e.touches.length) return;
      const now = Date.now();
      if (now - lastTap < 300) { s = s > 1 ? 1 : 2.5; x = y = 0; apply() }
      lastTap = now;
    };
    lb.onclick = e => { if (e.target.closest('.lbx') || (s === 1 && e.target === lb)) { lb.classList.remove('on'); lb.innerHTML = '' } };
  }

  // ---------- global hodisalar ----------
  const newer = (a, b) => { const p = v => String(v || '0').split('.').map(Number); const x = p(a), y = p(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) } return false };
  function showUpdate(u) {
    sheet(`<h3>${icon('download')} ${t('newVersion')}: ${esc(u.version)}</h3>${u.message ? `<p class="muted">${esc(u.message)}</p>` : ''}
      <div class="acts"><button class="btn" data-close>${t('later')}</button>${u.url ? `<a class="btn p" href="${esc(u.url)}" target="_blank" rel="noopener">${t('download')}</a>` : ''}</div>`);
  }
  async function recheck(btn, quiet) {
    if (btn) { btn.disabled = true; btn.dataset.l = btn.innerHTML; btn.textContent = t('checking') }
    const before = L.state(), planBefore = L.plan();
    try {
      const l = await L.check();
      if (L.state() !== before || !quiet) route();
      // tarif ulandi (bepul -> pullik): fondagi tekshiruvda ham xabar beramiz
      if (planBefore === 'free' && L.plan() !== 'free') toast(t('planOn') + ': ' + t('plan_' + L.plan()));
      else if (!quiet) { if (l.update && newer(l.update.version, APP.version)) showUpdate(l.update); else toast(L.plan() === 'free' ? t('planNotYet') : t('upToDate')) }
    } catch (x) {
      if (!quiet) { const el = $('#lerr'); el ? el.textContent = errText(x.code) : toast(errText(x.code)) }
      if (L.state() !== before) route();
    } finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.l } }
  }
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { closeSheet(); return go(g.dataset.go) }
    if (e.target.closest('[data-close]')) return closeSheet();
    const at = e.target.closest('[data-auth]'); if (at) { authTab = at.dataset.auth; return screenLogin() }
    const lg = e.target.closest('[data-lang]'); if (lg) { lang = lg.dataset.lang; S.lang = lang; return route() }
    const f = e.target.closest('[data-font]'); if (f) { const s = S.settings(); s.font = +f.dataset.font; S.setSettings(s); applyFont(); return route() }
    const th = e.target.closest('button[data-theme]'); if (th) { setTheme(th.dataset.theme); return route() }
    const tf = e.target.closest('[data-tf]'); if (tf) { tFilter = tf.dataset.tf; return screenTickets() }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'plans') { e.preventDefault(); return showPlans() }
    if (act === 'theme') { setTheme(isLight() ? 'dark' : 'light'); return route() }
    if (act === 'pw') { const inp = a.parentNode.querySelector('input'), show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; a.setAttribute('aria-pressed', show); a.innerHTML = icon(show ? 'eyeoff' : 'eye'); return }
    if (act === 'update' || act === 'recheck') recheck(a);
    else if (act === 'qupd') updateQuestions(a);
    else if (act === 'relogin') { L.logout(); route() }
    else if (act === 'logout') { if (confirm(t('logoutQ'))) { L.logout(); location.hash = '#/'; route() } }
    else if (act === 'free') { L.startFree(); location.hash = '#/home'; route() }
    else if (act === 'google') toast(t('googleSoon'));
    else if (act === 'forgot') { const u = String(APP.telegram || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, ''); toast(t('forgotNote')); if (u) window.open('https://t.me/' + encodeURIComponent(u), '_blank') }
    else if (act === 'tologin') { L.stopFree(); route() }
    else if (act === 'upd') showUpdate(L.get().update);
    else if (act === 'buy') {
      const u = String(APP.telegram || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '');
      if (!u) return toast(t('tgMissing'));
      const l = L.get() || {}, pl = t('plan_' + a.dataset.plan) + ' (' + t('planTag_' + a.dataset.plan) + ')';
      const msg = `${t('tariffs')}: ${pl}` + (l.login ? `
${t('login')}: ${l.login}` : '') + (l.name ? `
${l.name}` : '');
      window.open('https://t.me/' + encodeURIComponent(u) + '?text=' + encodeURIComponent(msg), '_blank');
    }
    else if (act === 'wipe') { if (confirm(t('resetConfirm'))) { S.wipeProgress(); toast(t('cleared')); route() } }
  });
  document.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.set; if (!k) return;
    const s = S.settings(); s[k] = e.target.checked; S.setSettings(s);
  });
  function applyFont() { document.documentElement.style.setProperty('--fz', S.settings().font || 1) }
  /** tungi / kunduzgi rejim (sozlamalarda saqlanadi) */
  function applyTheme() {
    const light = isLight(), m = document.querySelector('meta[name=theme-color]');
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    if (m) m.content = light ? '#FFFFFF' : '#080706';
  }
  function setTheme(v) { const s = S.settings(); s.theme = v === 'light' ? 'light' : 'dark'; S.setSettings(s); applyTheme() }

  // Android "orqaga" tugmasi (Capacitor App plagini)
  const AppP = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
  if (AppP) AppP.addListener('backButton', () => {
    if ($('#lb.on')) { $('#lb').classList.remove('on'); return }
    if ($('#sheet.on')) return closeSheet();
    const h = location.hash || '#/home';
    if (h === '#/home' || !['ok', 'free'].includes(L.state())) AppP.exitApp();
    else { const b = $('[data-go]'); go(b ? b.dataset.go : '#/home') }
  });

  // ---------- savollar bazasini yangilash ----------
  const IDB = (() => {
    let dbp;
    const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('pm_img', 1); r.onupgradeneeded = () => r.result.createObjectStore('i'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }));
    const run = (mode, f) => db().then(d => new Promise((ok, no) => { const tr = d.transaction('i', mode), rq = f(tr.objectStore('i')); tr.oncomplete = () => ok(rq && rq.result); tr.onerror = () => no(tr.error) }));
    return { get: k => run('readonly', s => s.get(k)), put: (k, v) => run('readwrite', s => s.put(v, k)), del: k => run('readwrite', s => s.delete(k)), keys: () => run('readonly', s => s.getAllKeys()) };
  })();
  const needImgs = d => [...new Set(d.q.map(a => a[6]).filter(n => n && !bundledImg.has(n)))];
  async function loadImgs() {
    for (const n of needImgs(QD)) { try { const b = await IDB.get(n); if (b) DLIMG[n] = URL.createObjectURL(b) } catch (e) { } }
  }
  /** yangi savollar bormi — e'lon qilingan versiya telefondagidan yangiroq bo'lsa */
  function qNew() { try { const v = JSON.parse(S.raw.get('qnew')); return v && v.ver > QD.ver ? v : null } catch (e) { return null } }
  const cfetch = (f, o) => fetch(APP.contentBase + f + (f.includes('?') ? '&' : '?') + 't=' + Date.now(), Object.assign({ cache: 'no-store' }, o));
  async function checkQuestions() {
    if (!APP.contentBase || !navigator.onLine) return;
    try {
      const v = await (await cfetch('version.json')).json();
      const had = !!qNew();
      if (v && v.ver > QD.ver) S.raw.set('qnew', JSON.stringify(v)); else S.raw.del('qnew');
      if (!had && qNew() && /^#\/(home|settings)?$/.test(location.hash || '#/')) route();
    } catch (e) { }
  }
  async function updateQuestions(btn) {
    if (!APP.contentBase) return toast(t('qErr'));
    const label = btn.innerHTML; btn.disabled = true; btn.textContent = t('checking');
    try {
      const d = await (await cfetch('questions.json')).json();
      if (!d || !Array.isArray(d.q) || !d.q.length || !Array.isArray(d.topics)) throw new Error('bad');
      if (!(d.ver > QD.ver)) { S.raw.del('qnew'); toast(t('qLatest')); return }
      const need = needImgs(d), have = new Set(await IDB.keys().catch(() => []));
      const miss = need.filter(n => !have.has(n));
      for (let k = 0; k < miss.length; k++) {
        btn.textContent = `${t('qLoading')} ${k + 1}/${miss.length}`;
        const r = await cfetch('img/' + encodeURIComponent(miss[k]));
        if (!r.ok) throw new Error('img ' + miss[k]);
        await IDB.put(miss[k], await r.blob());
      }
      have.forEach(n => { if (!need.includes(n)) IDB.del(n).catch(() => { }) });   // keraksiz eski rasmlar
      S.raw.set('qdata', JSON.stringify(d)); S.raw.del('qnew');
      toast(t('qDone') + ': ' + d.q.length + ' ' + t('qN'));
      setTimeout(() => location.reload(), 900);   // yangi baza bilan qayta ochiladi; natijalar saqlanib qoladi
    } catch (e) { toast(t('qErr')) }
    finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = label } }
  }

  window.addEventListener('hashchange', route);
  applyFont(); applyTheme();
  loadImgs().catch(() => { }).finally(route);
  setInterval(() => L.touch(), 60e3); L.touch();
  // internet bo'lsa — jim tekshiruv (bloklash/uzaytirish/yangi versiya)
  const bg = () => { if (navigator.onLine && L.get() && (L.due() || APP.mockApi)) recheck(null, true) };   // test serverida har ochilganda tarif tekshiriladi
  bg(); window.addEventListener('online', bg);
  checkQuestions(); window.addEventListener('online', checkQuestions);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { L.touch(); if (!['ok', 'free'].includes(L.state()) && !$('.auth')) route(); bg() } });
})();
