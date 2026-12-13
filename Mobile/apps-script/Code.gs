/**
 * Prava test — litsenziya serveri (Google Apps Script + Google Sheets).
 *
 * O'rnatish (bir marta):
 *  1) Yangi Google Sheets yarating → Kengaytmalar → Apps Script → shu faylni Code.gs ga joylang.
 *  2) Yuqoridagi ro'yxatdan "setup" funksiyasini tanlab ▶ Run bosing (ruxsat bering).
 *     Varaqlar yaratiladi, "Sozlamalar" varag'ida adminKey paydo bo'ladi — uni admin panelga kiritasiz.
 *  3) Deploy → New deployment → turi "Web app":
 *       Execute as: Me (o'zim),  Who has access: Anyone (hamma)
 *     Chiqqan ".../exec" manzilni ilovadagi www/js/config.js → api ga va admin panelga qo'ying.
 *  Kodni o'zgartirsangiz: Deploy → Manage deployments → ✎ → Version: New version (manzil o'zgarmaydi).
 *
 * Varaqlar:
 *  Oquvchilar — har qator bitta login. O'qituvchi admin paneldan yoki qo'lda qo'shadi.
 *  Sozlamalar — adminKey, defaultDays, latestVersion, apkUrl, updateMessage.
 *  Jurnal     — har bir kirish/tekshiruv yozuvi.
 */

var SH_USERS = 'Oquvchilar', SH_CFG = 'Sozlamalar', SH_LOG = 'Jurnal';
var COLS = ['Login', 'Parol', 'Ism familiya', 'Muddat (kun)', 'Holat', 'Qurilma ID', 'Qurilma', 'Birinchi kirish',
  'Tugash sanasi', 'Oxirgi faollik', 'Ilova versiyasi', 'Token', 'Izoh', 'Yaratilgan', 'Tarif'];
// Tariflar: 'video' — 15 kun, video darsliklar bilan; 'oddiy' — 30 kun, videosiz. Bo'sh qolsa — 'oddiy'.
// 'bepul' — o'quvchi o'zi ro'yxatdan o'tgan, tarif hali ulanmagan (muddatsiz, faqat bepul bo'limlar).
// Admin uni 'video' yoki 'oddiy' ga almashtirsa, muddat shu kundan boshlanadi.
var PLAN_DAYS = { video: 15, oddiy: 30 };
var C = {}; COLS.forEach(function (n, i) { C[n] = i; });
var DAY = 864e5;
var PASSWORD_ITERATIONS = 12000;
var LOGIN_LIMIT = 10;
var LOGIN_LIMIT_SECONDS = 900;

function passwordHash(password) {
  var pass = String(password || '');
  var salt = Utilities.getUuid().replace(/-/g, '');
  var digest = pass;
  for (var i = 0; i < PASSWORD_ITERATIONS; i++) {
    digest = Utilities.base64EncodeWebSafe(
      Utilities.computeHmacSignature(
        Utilities.MacAlgorithm.HMAC_SHA_256,
        pass + ':' + i,
        salt
      )
    );
  }
  return 'sha256-hmac$' + PASSWORD_ITERATIONS + '$' + salt + '$' + digest;
}

function verifyPassword(stored, password) {
  var value = String(stored || '');
  if (value.indexOf('sha256-hmac$') !== 0) return value === String(password || '');
  var parts = value.split('$');
  if (parts.length !== 4) return false;
  var iterations = Math.min(Math.max(parseInt(parts[1], 10) || 0, 1), PASSWORD_ITERATIONS);
  var salt = parts[2];
  var expected = parts[3];
  var pass = String(password || '');
  var digest = pass;
  for (var i = 0; i < iterations; i++) {
    digest = Utilities.base64EncodeWebSafe(
      Utilities.computeHmacSignature(
        Utilities.MacAlgorithm.HMAC_SHA_256,
        pass + ':' + i,
        salt
      )
    );
  }
  if (digest.length !== expected.length) return false;
  var mismatch = 0;
  for (var j = 0; j < digest.length; j++) mismatch |= digest.charCodeAt(j) ^ expected.charCodeAt(j);
  return mismatch === 0;
}

/** One-time, idempotent migration: plaintext passwords become HMAC-SHA256 hashes. */
function migratePlaintextPasswordsToHash() {
  var sh = users();
  if (!sh) return { ok: false, error: 'setup' };
  var v = sh.getDataRange().getValues();
  var changed = 0;
  for (var i = 1; i < v.length; i++) {
    var stored = String(v[i][C['Parol']] || '');
    if (stored && stored.indexOf('sha256-hmac$') !== 0) {
      sh.getRange(i + 1, C['Parol'] + 1).setValue(passwordHash(stored));
      changed++;
    }
  }
  return { ok: true, changed: changed };
}

// ---------------- o'rnatish ----------------
function setup() {
  var ss = SpreadsheetApp.getActive();
  var u = ss.getSheetByName(SH_USERS) || ss.insertSheet(SH_USERS);
  if (u.getLastRow() === 0) {
    u.appendRow(COLS);
    u.getRange(1, 1, 1, COLS.length).setFontWeight('bold').setBackground('#e8f5e9');
    u.setFrozenRows(1);
    u.getRange('A:B').setNumberFormat('@'); // login/parol — matn (0 bilan boshlansa ham)
  }
  var c = ss.getSheetByName(SH_CFG) || ss.insertSheet(SH_CFG);
  if (c.getLastRow() === 0) {
    c.appendRow(['Kalit', 'Qiymat', 'Izoh']);
    c.appendRow(['adminKey', Utilities.getUuid().replace(/-/g, '').slice(0, 20), 'Admin panel paroli. Hech kimga bermang.']);
    c.appendRow(['defaultDays', 30, "Yangi login necha kun amal qiladi (birinchi kirishdan boshlab)"]);
    c.appendRow(['latestVersion', '1.0.0', "Eng so'nggi APK versiyasi (config.js dagi version bilan bir xil)"]);
    c.appendRow(['apkUrl', '', 'Yangi APK ni yuklab olish havolasi (masalan Google Drive)']);
    c.appendRow(['updateMessage', '', "Yangilanish haqida qisqa matn (ixtiyoriy)"]);
    c.getRange(1, 1, 1, 3).setFontWeight('bold');
    c.getRange('B:B').setNumberFormat('@');
  }
  ensureCols();
  var l = ss.getSheetByName(SH_LOG) || ss.insertSheet(SH_LOG);
  if (l.getLastRow() === 0) { l.appendRow(['Vaqt', 'Login', 'Amal', 'Natija', 'Qurilma']); l.setFrozenRows(1); }
}

/** Eski jadvalga yangi ustun sarlavhalarini (masalan "Tarif") oxiridan qo'shadi */
function ensureCols() {
  var u = SpreadsheetApp.getActive().getSheetByName(SH_USERS);
  if (!u || u.getLastRow() === 0) return;
  var h = u.getRange(1, 1, 1, COLS.length).getValues()[0];
  COLS.forEach(function (n, i) { if (h[i] !== n && !h[i]) u.getRange(1, i + 1).setValue(n).setFontWeight('bold').setBackground('#e8f5e9'); });
}

// ---------------- kirish nuqtalari ----------------
function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad' }); }
  return out(handle(req));
}
function doGet(e) { return out(handle(e.parameter || {})); }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function handle(req) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var a = String(req.action || '');
    if (a === 'ping') return { ok: true, now: Date.now() };
    // Kod Google Sheets ichidan (Kengaytmalar → Apps Script) ochilgan bo'lishi kerak
    var ss = SpreadsheetApp.getActive();
    if (!ss) return { ok: false, error: 'server', message: "Skript Google Sheets jadvaliga ulanmagan. Jadvalni oching → Kengaytmalar → Apps Script, kodni o'sha yerga joylang." };
    // setup() ishga tushirilmagan bo'lsa — varaqlarni o'zi yaratadi
    if (!ss.getSheetByName(SH_USERS) || !ss.getSheetByName(SH_CFG) || !ss.getSheetByName(SH_LOG)) setup();
    else ensureCols();
    if (a === 'login') return login(req);
    if (a === 'register') return register(req);
    if (a === 'check') return check(req);
    if (a.indexOf('admin_') === 0) {
      if (!req.key || !constantTimeEqual(String(req.key), String(cfg().adminKey))) return { ok: false, error: 'key' };
      return admin(a.slice(6), req);
    }
    return { ok: false, error: 'action' };
  } catch (x) {
    return { ok: false, error: 'server', message: String(x) };
  } finally { try { lock.releaseLock(); } catch (x) { } }
}

// ---------------- yordamchilar ----------------
function cfg() {
  var c = SpreadsheetApp.getActive().getSheetByName(SH_CFG).getDataRange().getValues(), o = {};
  for (var i = 1; i < c.length; i++) if (c[i][0]) o[c[i][0]] = c[i][1];
  return o;
}
function setCfg(key, val) {
  var sh = SpreadsheetApp.getActive().getSheetByName(SH_CFG), v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][0] === key) { sh.getRange(i + 1, 2).setValue(val); return; }
  sh.appendRow([key, val, '']);
}
function users() { return SpreadsheetApp.getActive().getSheetByName(SH_USERS); }
/** Login bo'yicha qator (katta-kichik harf farqsiz). {row: 1-based, v: qiymatlar} yoki null */
function findUser(login) {
  login = String(login || '').trim().toLowerCase();
  if (!login) return null;
  var v = users().getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][C['Login']]).trim().toLowerCase() === login) return { row: i + 1, v: v[i] };
  return null;
}
function loginAttemptKey(login) {
  return 'login_attempts:' + String(login || '').trim().toLowerCase();
}
function loginAllowed(login) {
  var cache = CacheService.getScriptCache();
  var key = loginAttemptKey(login);
  return (+cache.get(key || '')) < LOGIN_LIMIT;
}
function recordFailedLogin(login) {
  var cache = CacheService.getScriptCache();
  var key = loginAttemptKey(login);
  var count = (+cache.get(key || '') || 0) + 1;
  cache.put(key, String(count), LOGIN_LIMIT_SECONDS);
}
function clearFailedLogins(login) {
  CacheService.getScriptCache().remove(loginAttemptKey(login));
}
function constantTimeEqual(a, b) {
  var left = String(a || ''), right = String(b || '');
  if (left.length !== right.length) return false;
  var mismatch = 0;
  for (var i = 0; i < left.length; i++) mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return mismatch === 0;
}
function put(u, col, val) { users().getRange(u.row, C[col] + 1).setValue(val); u.v[C[col]] = val; }
function ms(d) { return d instanceof Date ? d.getTime() : (d ? new Date(d).getTime() : 0); }
function log(login, action, res, device) {
  SpreadsheetApp.getActive().getSheetByName(SH_LOG).appendRow([new Date(), login || '', action, res, device || '']);
}
function status(u) {
  if (String(u.v[C['Holat']]).trim().toLowerCase() === 'bloklangan') return 'bloklangan';
  var exp = ms(u.v[C['Tugash sanasi']]);
  if (exp && exp < Date.now()) return 'muddati tugagan';
  return 'faol';
}
function planRaw(u) { var p = String(u.v[C['Tarif']] || '').trim().toLowerCase(); return p === 'video' || p === 'bepul' ? p : 'oddiy'; }
/** ilovaga yuboriladigan tarif: 'video' | 'oddiy' | 'free' */
function plan(u) { var p = planRaw(u); return p === 'bepul' ? 'free' : p; }
function cmpVer(a, b) {
  var x = String(a || '0').split('.'), y = String(b || '0').split('.');
  for (var i = 0; i < 3; i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d; }
  return 0;
}
function updateInfo(version) {
  var c = cfg();
  if (c.latestVersion && cmpVer(c.latestVersion, version) > 0)
    return { version: String(c.latestVersion), url: String(c.apkUrl || ''), message: String(c.updateMessage || '') };
  return null;
}
function reply(u, extra) {
  var r = { ok: true, login: String(u.v[C['Login']]), name: String(u.v[C['Ism familiya']] || ''), status: status(u),
    expires: ms(u.v[C['Tugash sanasi']]), now: Date.now(), plan: plan(u) };
  for (var k in extra) r[k] = extra[k];
  return r;
}

// ---------------- o'quvchi so'rovlari ----------------
function login(req) {
  var loginName = String(req.login || '').trim();
  var u = findUser(loginName), dev = String(req.device || '').slice(0, 120);
  if (!loginAllowed(loginName)) { log(loginName, 'login', 'rate limited', dev); return { ok: false, error: 'rate' }; }
  if (!u || !verifyPassword(String(u.v[C['Parol']]).trim(), String(req.password || '').trim())) {
    recordFailedLogin(loginName);
    log(loginName, 'login', "noto'g'ri parol", dev);
    return { ok: false, error: 'creds' };
  }
  var storedPassword = String(u.v[C['Parol']]).trim();
  if (storedPassword.indexOf('sha256-hmac$') !== 0) put(u, 'Parol', passwordHash(String(req.password || '').trim()));
  clearFailedLogins(loginName);
  if (status(u) === 'bloklangan') { log(req.login, 'login', 'bloklangan', dev); return { ok: false, error: 'blocked' }; }
  var bound = String(u.v[C['Qurilma ID']] || '');
  if (bound && bound !== String(req.deviceId)) { log(req.login, 'login', 'boshqa qurilma', dev); return { ok: false, error: 'device' }; }
  var now = new Date();
  if (!u.v[C['Birinchi kirish']] && planRaw(u) !== 'bepul') {
    var days = +u.v[C['Muddat (kun)']] || +cfg().defaultDays || 30;
    put(u, 'Birinchi kirish', now);
    put(u, 'Tugash sanasi', new Date(now.getTime() + days * DAY));
  }
  if (status(u) === 'muddati tugagan') { log(req.login, 'login', 'muddati tugagan', dev); return { ok: false, error: 'expired' }; }
  var token = Utilities.getUuid();
  put(u, 'Qurilma ID', String(req.deviceId || ''));
  put(u, 'Qurilma', dev);
  put(u, 'Token', token);
  if (req.name) put(u, 'Ism familiya', String(req.name).slice(0, 80));
  put(u, 'Oxirgi faollik', now);
  put(u, 'Ilova versiyasi', String(req.version || ''));
  log(u.v[C['Login']], 'login', 'ok', dev);
  return reply(u, { token: token, update: updateInfo(req.version) });
}

/** O'quvchi o'zi ro'yxatdan o'tadi: tarif 'bepul', qurilmaga darhol biriktiriladi. */
function register(req) {
  var login = String(req.login || '').trim().toLowerCase().replace(/\s+/g, ''),
    pass = String(req.password || '').trim(), name = String(req.name || '').trim().replace(/\s+/g, ' '),
    devId = String(req.deviceId || ''), dev = String(req.device || '').slice(0, 120);
  if (!/^[a-z0-9_.+]{3,32}$/.test(login)) return { ok: false, error: 'badLogin' };
  if (pass.length < 6 || pass.length > 64) return { ok: false, error: 'badPass' };
  if (name.split(' ').length < 2 || name.length > 80) return { ok: false, error: 'badName' };
  if (!devId) return { ok: false, error: 'bad' };
  if (findUser(login)) { log(login, "ro'yxat", 'band', dev); return { ok: false, error: 'taken' }; }
  // bitta qurilmada bittadan ortiq bepul hisob ochilmasin
  var v = users().getDataRange().getValues();
  for (var i = 1; i < v.length; i++)
    if (String(v[i][C['Qurilma ID']]) === devId && String(v[i][C['Tarif']]).trim().toLowerCase() === 'bepul') {
      log(login, "ro'yxat", 'qurilmada hisob bor', dev);
      return { ok: false, error: 'hasAccount', login: String(v[i][C['Login']]) };
    }
  var now = new Date(), token = Utilities.getUuid(), row = COLS.map(function () { return ''; });
    row[C['Login']] = login; row[C['Parol']] = passwordHash(pass); row[C['Ism familiya']] = name;
  row[C['Holat']] = 'faol'; row[C['Tarif']] = 'bepul';
  row[C['Qurilma ID']] = devId; row[C['Qurilma']] = dev; row[C['Token']] = token;
  row[C['Birinchi kirish']] = now; row[C['Oxirgi faollik']] = now; row[C['Yaratilgan']] = now;
  row[C['Ilova versiyasi']] = String(req.version || ''); row[C['Izoh']] = "o'zi ro'yxatdan o'tgan";
  users().appendRow(row);
  var u = findUser(login);
  log(login, "ro'yxat", 'ok', dev);
  return reply(u, { token: token, update: updateInfo(req.version) });
}

function check(req) {
  var u = findUser(req.login);
  if (!u || !req.token || String(u.v[C['Token']]) !== String(req.token) || String(u.v[C['Qurilma ID']]) !== String(req.deviceId)) {
    log(req.login, 'tekshiruv', 'bekor qilingan', '');
    return { ok: false, error: 'revoked' };
  }
  put(u, 'Oxirgi faollik', new Date());
  put(u, 'Ilova versiyasi', String(req.version || ''));
  return reply(u, { update: updateInfo(req.version) });
}

// ---------------- admin ----------------
function rowObj(v) {
  var o = {};
  COLS.forEach(function (n, i) { o[n] = v[i] instanceof Date ? v[i].getTime() : v[i]; });
  delete o['Token'];
  o.status = status({ v: v });
  o.plan = planRaw({ v: v });
  return o;
}

function admin(a, req) {
  var sh = users();
  if (a === 'list') {
    var v = sh.getDataRange().getValues(), list = [];
    for (var i = 1; i < v.length; i++) if (v[i][0] !== '') list.push(rowObj(v[i]));
    return { ok: true, users: list, config: cfg(), now: Date.now() };
  }
  if (a === 'add') {
    var items = req.users || [req], added = [], skipped = [];
    items.forEach(function (it) {
      var login = String(it.login || '').trim();
      if (!login || findUser(login)) { skipped.push(login); return; }
      var row = COLS.map(function () { return ''; });
      row[C['Login']] = login; row[C['Parol']] = passwordHash(String(it.password || ''));
      var pl = it.plan === 'video' ? 'video' : 'oddiy';
      row[C['Tarif']] = pl;
      row[C['Muddat (kun)']] = +it.days || PLAN_DAYS[pl];
      row[C['Holat']] = 'faol'; row[C['Izoh']] = String(it.note || ''); row[C['Ism familiya']] = String(it.name || '');
      row[C['Yaratilgan']] = new Date();
      sh.appendRow(row);
      added.push(login);
    });
    return { ok: true, added: added, skipped: skipped };
  }
  if (a === 'config') {
    ['defaultDays', 'latestVersion', 'apkUrl', 'updateMessage'].forEach(function (k) { if (req[k] !== undefined) setCfg(k, req[k]); });
    return { ok: true, config: cfg() };
  }
  // quyidagilar bitta login ustida
  var u = findUser(req.login);
  if (!u) return { ok: false, error: 'notfound' };
  if (a === 'block') { put(u, 'Holat', 'bloklangan'); log(req.login, 'admin', 'bloklandi', ''); return { ok: true }; }
  if (a === 'unblock') { put(u, 'Holat', 'faol'); log(req.login, 'admin', 'ochildi', ''); return { ok: true }; }
  if (a === 'extend') {
    var d = +req.days || 30, exp = ms(u.v[C['Tugash sanasi']]);
    if (!exp) put(u, 'Muddat (kun)', (+u.v[C['Muddat (kun)']] || 0) + d);  // hali kirmagan — muddat kuni oshadi
    else put(u, 'Tugash sanasi', new Date(Math.max(exp, Date.now()) + d * DAY));
    log(req.login, 'admin', '+' + d + ' kun', ''); return { ok: true };
  }
  if (a === 'resetDevice') { put(u, 'Qurilma ID', ''); put(u, 'Token', ''); put(u, 'Qurilma', ''); log(req.login, 'admin', 'qurilma tozalandi', ''); return { ok: true }; }
  if (a === 'setPlan') {
    var np = req.plan === 'video' ? 'video' : req.plan === 'bepul' ? 'bepul' : 'oddiy', wasFree = planRaw(u) === 'bepul';
    put(u, 'Tarif', np);
    // bepul -> pullik: muddat shu kundan (tugagan bo'lsa ham)
    if (wasFree && np !== 'bepul') {
      if (!u.v[C['Birinchi kirish']]) put(u, 'Birinchi kirish', new Date());
      var ex = ms(u.v[C['Tugash sanasi']]);
      if (!ex || ex < Date.now()) put(u, 'Tugash sanasi', new Date(Date.now() + PLAN_DAYS[np] * DAY));
      put(u, 'Muddat (kun)', PLAN_DAYS[np]);
    }
    log(req.login, 'admin', 'tarif: ' + np, ''); return { ok: true };
  }
  if (a === 'setPassword') { put(u, 'Parol', passwordHash(String(req.password || ''))); return { ok: true }; }
  if (a === 'note') { put(u, 'Izoh', String(req.note || '')); return { ok: true }; }
  if (a === 'delete') { sh.deleteRow(u.row); log(req.login, 'admin', "o'chirildi", ''); return { ok: true }; }
  return { ok: false, error: 'action' };
}
