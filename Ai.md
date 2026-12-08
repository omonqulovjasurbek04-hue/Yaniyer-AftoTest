# Yangiyer Avtotest / E-Avto Test: xavfsizlik hisoboti

Javoblaringiz source-based audit asosida yozilgan. Dashboard, real baza va serverlar tekshirilmagani uchun `NOMA'LUM` bo'lgan joylarni xavf deb hisobladim, ya'ni ular tasdiqlanmaguncha yopiq hisoblanmaydi. Kod tomoni ancha yaxshi qurilgan (RBAC, Zod, Prisma, refresh rotation, 2FA, Helmet, HttpOnly/Secure cookie). Asosiy xavflar **pullik media**, **mobil legacy oqim** va **tasdiqlanmagan production sozlamalari**da.

---

## A. Topilgan zaifliklar (xavf darajasi bo'yicha)

### 🔴 Kritik

**1. Pullik video/HLS himoyasi production'da tasdiqlanmagan**
- Xavf: to'lamagan foydalanuvchi videolarni ko'rishi yoki yuklab olishi, kontent o'g'irlanishi.
- Tuzatish:
  - HLS paketlarini production secret bilan qayta yarating.
  - Fayllarni private bucket'ga qo'ying (public URL bo'lmasin).
  - Playback grant berishdan oldin server enrollment/tarifni tekshirsin.
  - Grant va cookie muddati qisqa bo'lsin.
  - AES key endpoint'i ham auth talab qilsin.
  - Himoyalangan javoblarda `Cache-Control: private, no-store` bo'lsin (CDN/public cache xavfi).
  - Production-safe stagingda 5 ta testni o'tkazing: ruxsatsiz, muddati o'tgan, bekor qilingan, boshqa user, boshqa asset.

**2. Mobil legacy oqim: Apps Script + Google Sheets + plaintext parol xavfi**
- Xavf: Sheets'dagi parollar ochiq saqlansa, bitta sizish barcha akkauntlarni buzadi. Apps Script endpoint'i odatda ommaviy URL bo'ladi.
- Tuzatish:
  - Eng yaxshisi mobil ilovani ham backend JWT oqimiga ko'chirish va Sheets'dan voz kechish.
  - Vaqtincha: barcha parollarni hash'ga o'tkazing, Sheets'dagi plaintext'ni o'chiring, Apps Script'da so'rovlarni tekshirish va rate limit qo'shing, Sheets'ni faqat o'zingizga ulashing.
  - Parollar sizib chiqqan bo'lishi mumkinligini hisobga olib, foydalanuvchilarni parol almashtirishga majburlang.

**3. To'lov: mock provider va webhook**
- Xavf: production'da mock provider yoqilgan qolsa, soxta webhook bilan bepul tarif olish mumkin.
- Tuzatish:
  - Production'da mock provider kodda bloklansin (`NODE_ENV=production` bo'lsa ishga tushmasin).
  - Real provider (Payme/Click/Uzum) ulanganda webhook imzosi va summa tekshirilsin.
  - Webhook idempotent bo'lsin va IP allowlist qo'yilsin.
  - Tarif faqat server tomonida tasdiqlangan to'lovdan keyin berilsin.

### 🟠 Yuqori

**4. Secret va Git tarixi tekshirilmagan**
- Xavf: eski commit'da `.env`, kalit, keystore yoki APK qolgan bo'lishi mumkin.
- Tuzatish: `gitleaks detect` yoki `trufflehog git file://.` ishga tushiring. Topilgan har qanday secret'ni **rotate** qiling (tarixdan o'chirish yetarli emas). Repo private bo'lsin va CI'ga secret-scan qo'shing.

**5. Mobil: token/session localStorage'da, Keystore yo'q**
- Xavf: ilovada XSS yoki qurilma buzilsa token o'g'irlanadi.
- Tuzatish: Capacitor uchun secure-storage plugin (Android Keystore) ishlating. Access token faqat xotirada, refresh token Keystore'da saqlansin.

**6. Shaxsiy ma'lumotlar qonuni va Privacy Policy**
- Xavf: Terms va Privacy Policy yo'q. Ma'lumotlar Frankfurt/EU'da turibdi. Men yurist emasman, lekin O'zbekiston qonunchiligida fuqarolar shaxsiy ma'lumotlarini mamlakat ichidagi serverlarda saqlash talabi borligi ma'lum, buni yurist bilan albatta tasdiqlang.
- Tuzatish: Terms of Service va Privacy Policy yozing (qaysi ma'lumot, nima uchun, qancha saqlanadi, o'chirish tartibi). Data residency masalasini yurist bilan hal qiling. Kerak bo'lsa bazani O'zbekistondagi serverga ko'chiring.

**7. Backup/restore sinalmagan**
- Xavf: bazani yo'qotsangiz tiklab bo'lmasligi mumkin.
- Tuzatish: backup'ni **boshqa joyga** (boshqa provider/bucket) saqlang, shifrlang va oyiga kamida bir marta real restore sinovini o'tkazing. Neon'da point-in-time recovery yoqilganini tekshiring.

**8. Mobil XSS (vanilla JS)**
- Xavf: `innerHTML` bilan foydalanuvchi/server matni chiqarilsa, XSS orqali token o'g'irlanadi.
- Tuzatish: `grep -rn "innerHTML\|outerHTML\|insertAdjacentHTML\|document.write\|dangerouslySetInnerHTML"` bilan audit qiling. `textContent` ishlating, HTML kerak bo'lsa DOMPurify. Mobil WebView'ga ham CSP qo'shing.

### 🟡 O'rta

**9. Rate limit process-local (Redis yo'q bo'lsa)**
- Tuzatish: production'da Redis'ni majburiy qiling. Redis ulanmasa ilova ishga tushmasin yoki ogohlantirsin.

**10. CAPTCHA yo'q**
- Xavf: register, guest session va forgot-password orqali spam/bot hujumi, email bombing.
- Tuzatish: Cloudflare Turnstile yoki hCaptcha'ni register, guest, forgot-password va ketma-ket muvaffaqiyatsiz loginlarga qo'shing.

**11. Parol tiklash: SMTP yo'q bo'lsa link logga chiqadi**
- Xavf: loglarga kirgan odam istalgan akkauntni egallaydi.
- Tuzatish: production'da link loglanmasin. SMTP bo'lmasa ilova ishga tushmasin. Reset token qisqa muddatli, bir martalik, DB'da hash ko'rinishida bo'lsin.

**12. Admin akkauntlar va upload**
- Xavf: admin buzilsa upload orqali zararli fayl yuklanishi mumkin.
- Tuzatish: admin/superadmin/teacher uchun TOTP 2FA'ni **majburiy** qiling. ClamAV'ni production'da yoqing. Upload'ni faqat kerak bo'lganda yoqing (`MEDIA_UPLOAD_ENABLED`). Admin harakatlari audit logda qolsin.

**13. CSRF faqat SameSite + X-Requested-With**
- Tuzatish: har bir state-changing (POST/PUT/PATCH/DELETE) endpoint'da `X-Requested-With` majburiy ekanini testlar bilan tasdiqlang. Cookie ishlatiladigan endpoint'lar uchun Origin/Referer tekshiruvi qo'shing.

**14. Infratuzilma tekshirilmagan (SSH, firewall, Cloudflare)**
- Tuzatish: SSH'da `PasswordAuthentication no`, `PermitRootLogin no`, faqat 22/80/443 ochiq (UFW), `fail2ban`. DB va Redis portlari tashqariga ochilmasin. Cloudflare (WAF + bot himoya) orqasiga qo'ying va origin IP'ni yashiring.

**15. Dependency audit eskirgan**
- Tuzatish: `npm audit --omit=dev` va Dependabot/Renovate'ni yoqing. CI'da kritik zaiflik bo'lsa build yiqilsin. Backend, Frontend va Mobile uchun alohida.

**16. Metrics va health endpoint'lari**
- Tuzatish: `/api/metrics` token yoki ichki tarmoq bilan yopilsin. Health javobida versiya/ichki ma'lumot chiqmasin.

### 🟢 Past

**17. SSL pinning, root detection, minification** — avval yuqoridagilarni hal qiling. Keyin R8/ProGuard'ni release'da yoqing, SSL pinning'ni (kalit yangilanishini hisobga olib, 2 ta pin bilan) qo'shing.

**18. Eski APK'ni bloklash yo'q** — backend `min_supported_version` qaytarsin va ilova eski versiyada yangilash ekranini ko'rsatib, API'dan foydalanishni to'xtatsin. Zaiflik topilganda bu sizning "o'chirish tugmangiz" bo'ladi.

**19. Bcrypt cost, DB at-rest encryption, PII** — bcrypt cost kamida 12 bo'lsin. Neon'da at-rest shifrlash va IP allowlist'ni tekshiring. Telefon/email kabi PII'ni loglarda yashiring.

**20. Monitoring alertlari** — Sentry/Uptime alertlari Telegram yoki emailga kelsin: ketma-ket 401/403 ko'payishi, webhook xatolari, HLS deny sonining keskin oshishi.

---

## B. Web xavfsizlik checklisti

**Autentifikatsiya**
- [ ] bcrypt cost ≥ 12
- [ ] Access token 15 daqiqa, refresh rotation va reuse detection ishlaydi
- [ ] Admin/teacher/manager uchun 2FA majburiy
- [ ] Parol tiklashda user enumeration yo'q (bir xil javob)
- [ ] CAPTCHA: register, guest, forgot-password

**API**
- [ ] Har endpoint uchun auth/role matritsasi yozilgan va testlangan
- [ ] IDOR testi: foydalanuvchi A, B'ning result/order/progress'iga kira olmaydi
- [ ] Zod validatsiya hamma yangi endpoint'da
- [ ] Mass assignment yo'q (role, status, price kabi maydonlar clientdan qabul qilinmaydi)
- [ ] CORS faqat o'z domenlaringiz, wildcard yo'q
- [ ] Rate limit Redis bilan, login/refresh/reset/test uchun alohida
- [ ] Webhook imzo va summa tekshiruvi, mock provider production'da o'chiq

**Ma'lumotlar**
- [ ] DB faqat private tarmoq/allowlist orqali
- [ ] Backup tashqi joyda, restore sinalgan
- [ ] Secretlar faqat environment/secret store'da, `gitleaks` toza
- [ ] Production va development bazalari/kalitlari alohida

**Brauzer va transport**
- [ ] HTTPS + HSTS (preload ixtiyoriy) live tekshirilgan (securityheaders.com, SSL Labs)
- [ ] CSP `unsafe-inline`siz, `frame-ancestors 'none'`
- [ ] Cookie: HttpOnly, Secure, SameSite=Strict, tor path
- [ ] `innerHTML`/`dangerouslySetInnerHTML` audit qilingan, HTML faqat sanitize'dan keyin

**Media**
- [ ] HLS private storage, short-lived grant, enrollment tekshiruvi
- [ ] Upload: MIME + magic-byte + hajm limiti + ClamAV
- [ ] Himoyalangan media javoblari cache'lanmaydi

**Server va jarayon**
- [ ] SSH kalit bilan, root yopiq, UFW + fail2ban
- [ ] Cloudflare/WAF yoqilgan, origin IP yashirin
- [ ] `npm audit` CI'da, Dependabot yoqilgan
- [ ] Alert kanali ulangan, loglarda parol/token/PII yo'q
- [ ] Terms, Privacy Policy, ma'lumot o'chirish tartibi
- [ ] Incident rejasi: kim, nima, qaysi tartibda (secretlarni rotate, userlarni xabardor qilish)

---

## C. Mobil ilova xavfsizlik checklisti

**Saqlash**
- [ ] Token/session Android Keystore (secure storage) orqali
- [ ] Ilovada hardcoded API key/parol yo'q (`apktool`/`jadx` bilan APK'ni tekshiring)
- [ ] Legacy Apps Script oqimi o'chirilgan yoki hash + rate limit bilan himoyalangan
- [ ] Progress/license ma'lumotlari serverda tekshiriladi (clientga ishonilmaydi)

**Tarmoq**
- [ ] Faqat HTTPS, `usesCleartextTraffic="false"`, mixed content o'chiq
- [ ] Network Security Config orqali faqat o'z domenlaringizga ruxsat
- [ ] SSL pinning (zaxira pin bilan)
- [ ] Video URL'lar qisqa muddatli signed grant orqali

**Build va manifest**
- [ ] Release'da `debuggable=false`, `allowBackup=false`
- [ ] R8/ProGuard yoqilgan, release APK/AAB'da tekshirilgan
- [ ] Faqat kerakli permission'lar (hozirgi ro'yxatni AAB'dan chiqarib tasdiqlang)
- [ ] Keystore Git'da emas, zaxira nusxasi xavfsiz joyda, Play App Signing yoqilgan
- [ ] Exported activity/receiver'lar kerak bo'lmasa `exported="false"`

**WebView/JS**
- [ ] `innerHTML` audit, `textContent`/DOMPurify
- [ ] WebView'da CSP, faqat o'z kontentingiz yuklanadi
- [ ] Debug/console loglarda token yo'q

**Hayot sikli**
- [ ] `min_supported_version` mexanizmi serverda
- [ ] Majburiy yangilash ekrani
- [ ] Root/emulator aniqlash (ixtiyoriy, pullik kontent uchun foydali)
- [ ] Play Console'da Data Safety bo'limi haqiqatga mos to'ldirilgan

---

## D. Ketma-ketlik tavsiyasi

1. **1-hafta:** secret-scan va rotate, mock to'lovni production'da bloklash, legacy parollarni hash'lash, HLS grant'ni enrollment'ga bog'lash va 5 ta testni o'tkazish.
2. **2-hafta:** Redis majburiy, CAPTCHA, admin 2FA majburiy, backup restore sinovi, Cloudflare/SSH/UFW.
3. **3–4-hafta:** mobil secure storage, XSS audit, min version enforcement, Terms/Privacy, data residency bo'yicha yurist xulosasi.
4. **Doimiy:** CI'da audit va secret-scan, alertlar.

Eslatma: bu hisob faqat siz bergan javoblarga asoslangan. Real production (live headerlar, bucket policy, firewall) tekshirilmaguncha "yopiq" deb hisoblamang.

Buni Word yoki PDF hisobot qilib, ya'ni har bir zaiflik uchun "topilma → xavf → tuzatish → holat" jadvali bilan berishim mumkin. Xohlasangiz, ayting.

Quyidagi promptni loyihangizdagi AI'ga (repo'ga kirish imkoni bor, masalan Claude Code yoki Codex) to'liq nusxalab bering.

```
VAZIFA: Yangiyer Avtotest / E-Avto Test loyihasida xavfsizlik zaifliklarini tuzat.

QOIDALAR
1. Yangi branch och: security/hardening. main'ga to'g'ridan-to'g'ri yozma.
2. Production, real baza, real storage va real secretlarga tegma. Faqat kod, konfiguratsiya, test va hujjat bilan ishla.
3. Hech qanday haqiqiy secret, parol yoki token yozma, chiqarma va loglama. Placeholder ishlat (masalan CHANGE_ME).
4. Har bir vazifa alohida commit bo'lsin (xabar: "security: <qisqa tavsif>").
5. Har vazifadan keyin mavjud testlarni ishga tushir va yangi test qo'sh. Test yiqilsa, to'xtab sababini ayt.
6. Foydalanuvchi ma'lumotlarini o'chiradigan, DB migratsiyasini production'ga qo'llaydigan yoki git tarixini qayta yozadigan harakatni mendan so'ramay qilma.
7. Kod orqali hal qilib bo'lmaydigan narsalarni (dashboard, server, yurist, secret rotate) "QO'LDA QILINADIGANLAR" ro'yxatiga yoz, o'zing bajarishga urinma.
8. Taxmin qilma. Bilmasang "NOMA'LUM" deb yoz va menga savol ber.

1-BOSQICH: KRITIK
1.1 To'lov: mock provider production'da ishlamasin (NODE_ENV=production yoki tegishli env bilan bloklansin; ishga tushishda xato bersin). /api/payments/webhook/* uchun: imzo tekshiruvi, summa va order mosligi, idempotentlik (bir webhook ikki marta tarif bermasin). Tarif faqat serverda tasdiqlangan to'lovdan keyin berilsin. Testlar: soxta webhook, takroriy webhook, noto'g'ri summa.
1.2 HLS/pullik media: playback grant berishdan oldin serverda enrollment/tarif tekshirilsin. Grant va cookie qisqa muddatli bo'lsin. AES key endpoint'i ham auth + enrollment talab qilsin. Himoyalangan javoblarda "Cache-Control: private, no-store" bo'lsin. Testlar: ruxsatsiz user, muddati o'tgan grant, bekor qilingan grant, boshqa user, boshqa asset. Hammasi rad etilishi kerak.
1.3 Mobile/apps-script/Code.gs va Mobile/www legacy oqimi: plaintext parol saqlash/solishtirishni topib, hash'ga o'tkazish yoki backend JWT oqimiga ko'chirish bo'yicha reja va kod tayyorla. Apps Script endpoint'iga so'rov tekshiruvi va rate limit qo'sh. Eski plaintext parollarni hash'ga migratsiya qiluvchi skript yoz (ishga tushirma, faqat tayyorla).

2-BOSQICH: YUQORI
2.1 Secret scan: gitleaks yoki trufflehog konfiguratsiyasini qo'sh (pre-commit va CI). Topilmalarni ro'yxatla, lekin qiymatlarini ko'rsatma. .gitignore'ni qayta tekshir (.env*, keystore, *.apk, *.aab).
2.2 Mobil saqlash: token/session localStorage o'rniga Android Keystore asosidagi secure-storage plugin (Capacitor) bilan saqlansin. Access token faqat xotirada bo'lsin.
2.3 XSS audit: butun repo bo'yicha innerHTML, outerHTML, insertAdjacentHTML, document.write, dangerouslySetInnerHTML'ni qidir. Har birini textContent bilan yoki DOMPurify orqali tuzat. Mobile/www uchun CSP meta/header qo'sh.
2.4 Backup: backup.sh tashqi joyga shifrlangan nusxa yuborsin; restore sinovi uchun skript va qadamlar hujjati yoz.
2.5 Privacy: Terms of Service va Privacy Policy loyihasini yoz (qaysi ma'lumotlar yig'iladi, maqsad, saqlash muddati, o'chirish tartibi, aloqa). Frontend'da sahifa va register paytida rozilik checkbox'i qo'sh. Yuridik tekshiruv kerakligini hujjatda belgila.

3-BOSQICH: O'RTA
3.1 Production'da Redis majburiy: REDIS_URL yo'q bo'lsa ishga tushishda xato yoki aniq ogohlantirish.
3.2 CAPTCHA (Cloudflare Turnstile): register, guest session, forgot-password va ketma-ket xato loginlarda. Backend tomonda token tekshirilsin.
3.3 Parol tiklash: production'da reset link hech qachon logga yozilmasin. SMTP yo'q bo'lsa production'da ishga tushmasin. Reset token DB'da hash ko'rinishida, qisqa muddatli, bir martalik bo'lsin. Javoblar user mavjudligini oshkor qilmasin.
3.4 Admin/teacher/manager/superadmin uchun TOTP 2FA majburiy qilinsin (kirishdan keyin sozlamasa panelga o'tkazmasin).
3.5 Upload: production'da ClamAV yoqilganini env orqali talab qil; MEDIA_UPLOAD_ENABLED default false qolsin.
3.6 CSRF: barcha POST/PUT/PATCH/DELETE endpoint'larda X-Requested-With va Origin/Referer tekshiruvi ishlashini middleware darajasida majburiy qil va test yoz.
3.7 IDOR va mass assignment: result, order, progress, enrollment endpoint'larida user faqat o'zining ma'lumotiga kirishini test bilan tasdiqla. Clientdan role, status, price kabi maydonlar qabul qilinmasin.
3.8 /api/metrics token yoki ichki tarmoq bilan yopilsin; /api/health javobida versiya yoki ichki ma'lumot bo'lmasin.
3.9 Dependency: npm audit --omit=dev'ni Backend, Frontend, Mobile'da ishga tushir, topilmalarni tuzat, Dependabot/Renovate konfiguratsiyasini va CI'da audit bosqichini qo'sh.
3.10 bcrypt cost kamida 12; loglarda telefon/email/token maskalansin.

4-BOSQICH: PAST
4.1 Android: release'da debuggable=false, allowBackup=false, usesCleartextTraffic=false, Network Security Config (faqat o'z domenlar), exported komponentlarni tekshir, R8/ProGuard release'da yoqilsin, permission ro'yxatini chiqarib ber.
4.2 Eski APK bloklash: backend min_supported_version qaytarsin, ilova eski versiyada majburiy yangilash ekranini ko'rsatsin.
4.3 SSL pinning (zaxira pin bilan) bo'yicha taklif va kod tayyorla, lekin default o'chiq qoldir va menga qaror uchun ayt.
4.4 Monitoring: ketma-ket 401/403, webhook xatolari va HLS deny keskin oshishi uchun alert qoidalari (Sentry yoki mavjud monitoring) konfiguratsiyasini tayyorla.

YAKUNIY HISOBOT (oxirida bitta fayl: SECURITY_REPORT.md)
Quyidagi jadvalni to'ldir: Vazifa raqami | Holat (bajarildi / qisman / bajarilmadi) | O'zgargan fayllar | Qo'shilgan testlar | Izoh.
Keyin ikki ro'yxat ber:
- QO'LDA QILINADIGANLAR: secretlarni rotate, Render/Neon/Cloudflare sozlamalari, SSH/UFW/fail2ban, DB at-rest shifrlash va IP allowlist, backup restore real sinovi, HLS paketlarini production secret bilan qayta yaratish, yurist xulosasi va data residency.
- OCHIQ SAVOLLAR: menga javob kerak bo'lgan narsalar.

Boshlashdan oldin repo'ni o'rganib, qaysi vazifalar allaqachon bajarilganini aniqla va qisqa reja ber. Keyin 1-bosqichdan boshla va har bosqich oxirida to'xtab, natijani ko'rsat.
```

**Maslahat:** prompt katta bo'lgani uchun AI bir vaqtda hammasini qilganda sifat tushishi mumkin. Shuning uchun uni bosqichma-bosqich bering: avval faqat 1-bosqich, tekshirib bo'lgach 2-bosqich va hokazo.

Xohlasangiz, buni `.md` fayl qilib ham beraman, yoki qisqaroq, faqat 1-bosqichli variantini tayyorlayman.


# Yangilangan xavfsizlik holati

Bu javoblar birinchi hisobotdan ancha aniq. Ba'zi xavflar kamaydi, ba'zilari yangidan chiqdi.

## 1. Muhim ogohlantirish

Ikkinchi auditda ko'p narsa **TEKSHIRILMADI** bo'lib qoldi, chunki AI buyruqlarni (`grep`, `git log`, `npm audit`) ishga tushirmagan, faqat kodni o'qigan. Eng muhim 4 ta tekshiruv hali natijasiz:

- XSS grep'i (A1)
- Git tarixida secret bor-yo'qligi (A3)
- Hardcoded secret skani (A4)
- CI/workflow tarkibi (A7)

Shuning uchun quyidagi promptning 0-bosqichi aynan shularni **haqiqatan ishga tushirishni** talab qiladi.

## 2. Nimalar yaxshi chiqdi

Bularni qayta tuzatish shart emas, faqat testlar bilan himoyalab qo'ying:

- Refresh token reuse detection: rotation, family revoke, 30 soniyalik grace window
- Parol o'zgarganda barcha sessiyalar bekor qilinadi
- TOTP AES-256-GCM bilan shifrlanadi
- CORS qat'iy, `null` origin rad etiladi
- Production error middleware generic javob qaytaradi
- `/api/metrics` token bilan yopiq
- Antivirus ulanmasa upload rad etiladi (fail-closed)
- Android'da faqat `INTERNET` permission bor
- Apps Script'da parol HMAC-SHA256 + salt + 12000 iteratsiya bilan hash qilinadi, eski plaintext login paytida migratsiya qilinadi

## 3. Xavf ro'yxati qanday o'zgardi

| # | Topilma | Avval | Hozir | Sabab |
|---|---|---|---|---|
| 1 | HLS entitlement faqat loginga bog'liq | Kritik | **Kritik** | Tasdiqlandi: grant faqat user/session/asset bilan imzolanadi, tarif tekshiruvi yo'q |
| 2 | HLS Render'da `STORAGE_DRIVER=local` | Yangi | **Yuqori** | Fayllar Render disk'ida qoladi, deploy'da yo'qolishi yoki private bo'lmasligi mumkin |
| 3 | To'lov webhook (imzo, replay, summa, idempotentlik) | Kritik | **Kritik** | Hammasi TEKSHIRILMADI, mock provider production'da yoqiqligi noma'lum |
| 4 | Apps Script plaintext parollar | Kritik | **Yuqori** | Login'da migratsiya bor, lekin hech kirmagan userlarning qatorlari plaintext qolgan |
| 5 | Apps Script hash: 12000 iteratsiya | Yangi | **O'rta** | Zamonaviy tavsiyadan ancha kam, lekin Apps Script cheklovi bor |
| 6 | Git tarixi va secret scan | Yuqori | **Yuqori** | Hali tekshirilmagan |
| 7 | bcrypt cost = 10 | O'rta | **O'rta** | Tasdiqlandi, 12 ga ko'tarish kerak |
| 8 | Redis majburiy emas (faqat warning) | O'rta | **O'rta** | Tasdiqlandi, Render'da `REDIS_URL` ham yo'q |
| 9 | Admin 2FA majburiy emas | O'rta | **Yuqori** | Admin buzilishi eng katta zarar beradi |
| 10 | `allowBackup="true"` | Yangi | **O'rta** | adb backup orqali localStorage ma'lumotlarini olish mumkin |
| 11 | Offline license bypass (localStorage) | Past | **O'rta** | Tasdiqlandi |
| 12 | Terms va Privacy Policy yo'q | Yuqori | **Yuqori** | O'zgarmadi |
| 13 | JWT'da `algorithms: ['HS256']` aniq berilmagan | Yangi | **O'rta** | TEKSHIRILMADI |
| 14 | TOTP kaliti `JWT_SECRET`dan derive bo'lishi mumkin | Yangi | **O'rta** | Kalitlar ajratilmagan |
| 15 | Leaderboard ochiq, qaysi maydonlar chiqishi noma'lum | Yangi | **O'rta** | PII sizishi mumkin |
| 16 | SVG upload siyosati | Yangi | **O'rta** | SVG ichida script bo'lishi mumkin |
| 17 | SSH parol/root yopilmagan, fail2ban yo'q | O'rta | **O'rta** | Tasdiqlandi |
| 18 | IDOR, mass assignment, teacher scope | O'rta | **O'rta** | Testlar yo'q, tasdiqlanmagan |
| 19 | CI/CD, audit va secret-scan | O'rta | **O'rta** | Noma'lum |
| 20 | ClamAV `stable` tag, container user | Yangi | **Past** | Digest bilan qotirish tavsiya |

**Eng tez ekspluatatsiya qilinadiganlar:** 1 (login qilgan har kim pullik videoni oladi), 3 (soxta webhook bilan bepul tarif), 4 (Sheets o'qilsa eski parollar), 11 (localStorage tahriri bilan license aylanib o'tiladi).

## 4. Tuzatish prompti (2-bosqich)

Loyiha AI'siga (Claude Code yoki Codex) bering. Birinchi promptdan farqi: avval haqiqiy tekshiruvlar, keyin faqat hali yopilmagan narsalar.

```
VAZIFA: Yangiyer Avtotest / E-Avto Test xavfsizlik tuzatishlari, 2-bosqich.

QOIDALAR
1. Branch: security/hardening-2 (main'ga to'g'ridan-to'g'ri yozma).
2. Production, real baza, real storage va real secretlarga tegma. Haqiqiy secret qiymatini yozma, chiqarma, loglama (placeholder: CHANGE_ME).
3. Har vazifa alohida commit: "security: <tavsif>". Har vazifadan keyin testlarni ishga tushir va yangi test qo'sh. Test yiqilsa, to'xtab sababini ayt.
4. DB migratsiyasini production'ga qo'llama, git tarixini qayta yozma, ma'lumot o'chirma. Bunday amal kerak bo'lsa, avval menga ayt.
5. Kod bilan hal bo'lmaydigan narsalarni (dashboard, secret rotate, server) "QO'LDA QILINADIGANLAR"ga yoz.
6. Har topilma va o'zgarishga dalil qo'sh: fayl yo'li:qator raqami. Ishga tushirgan buyruq natijasini ber. Ishga tushira olmasang "TEKSHIRILMADI" deb yoz va sababini ayt. Taxmin qilma.

0-BOSQICH: HAQIQIY TEKSHIRUVLAR (avval bajar, natijani ko'rsat, keyin to'xta va kutib tur)
0.1 grep -rnE "innerHTML|outerHTML|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML" Frontend/src Mobile/www Mobile/admin Mobile/editor. Har topilma uchun qiymat user/server ma'lumotidan keladimi, ayt.
0.2 git log --all --diff-filter=A --name-only -- "*.env*" "*.apk" "*.aab" "*.keystore" "*.jks" "*.pem" "*.key". Faqat fayl nomi va commit ko'rsat.
0.3 gitleaks detect --no-banner --redact (o'rnatilmagan bo'lsa trufflehog yoki o'xshash). Backend, Frontend, Mobile, Apps Script. Qiymatni ko'rsatma, faqat joyini ayt.
0.4 .github/workflows tarkibini ro'yxatla: qaysi branch'larda nima ishlaydi (test, lint, audit, secret-scan).
0.5 npm audit --omit=dev (Backend, Frontend, Mobile alohida). npm audit fix --force ISHLATMA.
0.6 Backend/prisma/schema.prisma: har model uchun PII maydonlar ro'yxati (ism, telefon, email, pasport/ID, lokatsiya, tug'ilgan sana, bola yoshi, karta).
0.7 Barcha Backend route'lar jadvali: metod | yo'l | auth | rol/permission | ownership tekshiruvi. Himoyasiz qolgan sezgir endpointlarni alohida ajrat.
0.8 Leaderboard javobida qaysi maydonlar chiqadi? Login xato javoblari "user topilmadi" va "parol noto'g'ri" bo'yicha farq qiladimi?
0.9 Recovery code'lar hash bilan saqlanadimi? TOTP kaliti JWT_SECRET'dan derive bo'lishi mumkinmi?

1-BOSQICH: KRITIK
1.1 HLS entitlement: /api/content/hls/:id/access endpointida grant berishdan oldin serverda user'ning tarif/enrollment huquqini tekshir (ticket -> course/tarif mapping ni ulash; bepul savollar bundan mustasno bo'lsin va aniq belgilangan bo'lsin). Cookie/grant imzosiga tarif versiyasini yoki entitlement ID'ni qo'sh. Enrollment bekor qilinsa yoki sessiya revoke bo'lsa, grant ishlamasin. Testlar (hammasi rad etilishi kerak): cookie'siz, muddati o'tgan, o'zgartirilgan imzo, boshqa user, boshqa asset, bekor qilingan sessiya, tarifsiz user.
1.2 To'lov webhook: provider imzo tekshiruvi (raw body), timestamp/replay himoyasi, idempotentlik kaliti (unique constraint), summa va valyuta order bilan mosligi, order status o'tish qoidalari (paid -> pending taqiqlangan), tranzaksiya ichida enrollment berish. Mock provider NODE_ENV=production'da ishga tushishda xato bersin. Testlar: soxta imzo, takroriy webhook, noto'g'ri summa, parallel ikki webhook (race), noto'g'ri status o'tishi. Order narxi serverda hisoblanishini test bilan tasdiqla (clientdan kelgan narx e'tiborsiz).
1.3 Storage: production'da STORAGE_DRIVER=local bo'lsa ishga tushishda xato berilsin (yoki aniq ogohlantirish va HLS o'chirilsin). render.yaml va .env.production.example'ni S3-compatible private bucket uchun to'g'rila (placeholder'lar bilan). Public bucket URL kodda ishlatilmasligini tekshir.

2-BOSQICH: YUQORI
2.1 Admin/superadmin/teacher/manager uchun TOTP 2FA majburiy (sozlamaguncha admin API'lari 403 qaytarsin, faqat 2FA sozlash endpointlari ochiq). Recovery code'lar hash bilan saqlansin (agar yo'q bo'lsa).
2.2 Apps Script (Code.gs): plaintext fallback (:48-50) ni o'chirish rejasi: (a) barcha qolgan plaintext qatorlarni hash'ga o'tkazuvchi bir martalik funksiya tayyorla (ishga tushirma), (b) fallback'ni feature flag orqasiga ol va migratsiya tugagach o'chirish uchun tayyor qil, (c) iteratsiyani oshirish imkoniyatini ko'r (Apps Script vaqt limitini hisobga olib, versiyalangan hash formati bilan), (d) endpoint'ga so'rov tekshiruvi va rate limit qo'sh, (e) butun jadvalni ommaviy o'qish/enumeration imkoni yo'qligini tekshir.
2.3 Secret/tarix: 0.2 va 0.3 natijalariga qarab: gitleaks'ni pre-commit va CI'ga qo'sh. Topilgan secret bo'lsa, ro'yxatini ber va "rotate qilinadiganlar" ga yoz (tarixdan o'chirish yetarli emas).
2.4 XSS: 0.1 topilmalarini textContent yoki DOMPurify bilan tuzat. Mobile/www uchun CSP meta qo'sh.
2.5 Privacy: Terms of Service va Privacy Policy loyihasi (2 til kamida: o'zbek lotin va rus), Frontend sahifalari, register'da rozilik checkbox'i, ma'lumot saqlash muddati va o'chirish tartibi. Hujjatda "yuridik tekshiruv kerak" deb belgila.

3-BOSQICH: O'RTA
3.1 bcrypt cost 12 (env orqali sozlanadigan), eski hash'lar login'da yangilansin (rehash on login).
3.2 Production'da REDIS_URL majburiy: yo'q bo'lsa ishga tushishda xato (yoki env bilan ochiq-oydin ruxsat berilgan bo'lsa warning). render.yaml'ga Redis'ni ulash namunasini qo'sh.
3.3 JWT: sign va verify'da algorithms: ['HS256'] aniq ko'rsat. TOTP_ENCRYPTION_KEY alohida bo'lishi shart bo'lsin (JWT_SECRET'ga fallback production'da o'chirilsin). Test qo'sh (alg=none va boshqa algoritm rad etilsin).
3.4 Leaderboard: faqat allowlist maydonlar (masalan, taxallus/qisqartirilgan ism va ball). Telefon/email/to'liq ism chiqmasin. Test qo'sh.
3.5 SVG upload: SVG'ni taqiqla yoki sanitize qil (script, foreignObject, tashqi havolalar olib tashlansin). Test qo'sh.
3.6 IDOR va mass assignment: result, order, progress, enrollment, notification, test endpointlarida boshqa user ma'lumotiga kirishni rad etuvchi negative testlar. create/update'da faqat allowlist maydonlar (role, status, price, tokenVersion clientdan o'zgarmasin). Teacher/manager faqat o'z guruhi doirasida (negative test).
3.7 Admin audit: 0.7 jadvalidagi barcha admin yozish amallari audit log yozsin. Yozmaydiganlarini ro'yxatla va qo'sh.
3.8 CSRF: barcha POST/PUT/PATCH/DELETE'da X-Requested-With va Origin/Referer tekshiruvi (cookie ishlatadigan endpointlarda majburiy) va test.
3.9 Login javoblari bir xil bo'lsin (user enumeration yo'q), vaqt farqi ham kamaytirilsin (mavjud bo'lmagan user uchun ham dummy hash solishtirish).
3.10 CAPTCHA (Cloudflare Turnstile): register, guest, forgot-password va ketma-ket xato loginlarda, backend token tekshiruvi bilan. Env bo'lmasa development'da o'chiq.
3.11 Loglarda parol, Authorization, Cookie, reset link, telefon/email maskalansin (test bilan).
3.12 Guest -> account upgrade: guest ma'lumotlari boshqa userga o'tib ketmasligini integration test bilan tasdiqla.

4-BOSQICH: MOBIL VA DEPLOY
4.1 AndroidManifest: release uchun allowBackup=false (yoki backup rules bilan token/license chiqarib tashlansin), usesCleartextTraffic=false, networkSecurityConfig (faqat o'z domenlar). Release'da debuggable=false va R8/ProGuard yoqilganini build config orqali tasdiqla.
4.2 Mobile token/session/license: Android Keystore asosidagi secure-storage plugin. Access token faqat xotirada. License holatini serverda tekshiradigan qilib, offline muddatni cheklangan qil (masalan, imzolangan license va qisqa offline oynasi).
4.3 min_supported_version: backend qaytarsin, ilova eski versiyada majburiy yangilash ekranini ko'rsatsin.
4.4 SSL pinning: taklif va kod tayyorla (zaxira pin bilan), default o'chiq. Menga qaror uchun ayt.
4.5 deploy/: server-setup.sh'ga SSH hardening (PasswordAuthentication no, PermitRootLogin no) va fail2ban'ni qo'sh, lekin lockout bo'lmasligi uchun ehtiyot qadamlari bilan (kalit bilan kirish tekshirilgandan keyingina). Docker image'larni versiya/digest bilan qotir, container'lar non-root bo'lsin (imkon bo'lsa). backup.sh: shifrlangan va tashqi nusxa, chmod 600, parol buyruq qatorida ko'rinmasin; restore sinovi skripti va hujjati.
4.6 CI: GitHub Actions: test, lint, npm audit, gitleaks, majburiy check'lar bilan main'ga merge. Dependabot/Renovate.
4.7 Monitoring: ketma-ket 401/403, webhook xatolari, HLS deny keskin oshishi uchun alert qoidalari konfiguratsiyasi.

YAKUNIY HISOBOT: SECURITY_REPORT.md
Jadval: Vazifa | Holat (bajarildi/qisman/bajarilmadi) | O'zgargan fayllar | Qo'shilgan testlar | Izoh.
Keyin ikki ro'yxat:
- QO'LDA QILINADIGANLAR: topilgan secretlarni rotate, Render/Neon/Cloudflare sozlamalari (Redis, S3, HSTS, WAF), Apps Script Web App access rejimi va migratsiyani ishga tushirish, HLS paketlarini production secret bilan qayta yaratish va private bucket'ga yuklash, SSH/UFW/fail2ban real server'da, DB at-rest shifrlash va IP allowlist, backup restore real sinovi, APK signing key zaxirasi, yurist xulosasi va data residency.
- OCHIQ SAVOLLAR: menga javob kerak bo'lganlar.

Ish tartibi: avval 0-bosqichni bajar va natijani ko'rsat, keyin to'xta. Men tasdiqlagandan keyin 1-bosqichdan boshla. Har bosqich oxirida to'xtab natijani ko'rsat.
```

## 5. Qo'lda qilinadigan ishlar (AI qila olmaydi)

Bular kodga emas, sizning o'zingizga bog'liq:

1. Render/Vercel dashboard: Redis ulash, S3 bucket credential'lari, HSTS va live header'larni tekshirish (securityheaders.com, SSL Labs)
2. Apps Script Web App "Anyone" yoki cheklanganligini tekshirish
3. Topilgan secretlarni rotate qilish
4. HLS paketlarini production secret bilan qayta yaratib, private bucket'ga yuklash va live brauzerda 5 ta rad etish testini o'tkazish
5. Real serverda SSH, UFW va fail2ban holatini tekshirish
6. Backup'ni haqiqatan tiklab ko'rish
7. APK signing keystore'ning xavfsiz nusxasini saqlash
8. Yurist bilan Privacy Policy va data residency masalasi (Frankfurt/EU'da turgan ma'lumotlar uchun)

**Maslahat:** promptni bir yo'la emas, bosqichma-bosqich bering. 0-bosqich natijalarini menga yuborsangiz, xavf ro'yxatini yana yangilayman (ayniqsa git tarixi va secret scan natijasi muhim). Xohlasangiz, buni Word yoki PDF hisobot sifatida ham tayyorlab beraman.


# Video va rasmlarni himoyalash

## 1. Avval haqiqat: 100% himoya mavjud emas

Foydalanuvchi ekranda ko'rgan narsani ekran yozish, telefon kamerasi yoki HDMI-capture bilan olish mumkin. Brauzer videoni ochishi uchun uni dekodlashi kerak, shuning uchun to'liq to'siq texnik jihatdan mumkin emas. Netflix va Disney ham shunday himoyalanadi va ularning kontenti ham piratlikka tushadi.

Real maqsad:
1. **Oddiy yuklab olishni imkonsiz qilish** (IDM, "Save as", DevTools, yt-dlp)
2. **Ommaviy ko'chirishni qimmat va sekin qilish**
3. **Sizib chiqsa, kim sizdirganini aniqlash** (watermark)
4. **Huquqiy yo'l** (shartlar, akkaunt bloklash, takedown)

Himoyaning haqiqiy kuchi qatlamlarning yig'indisida.

## 2. Formatlar

### Video

| Format | Vazifasi | Himoya nuqtayi nazaridan |
|---|---|---|
| **.mov** | Apple/montaj manbasi (ProRes, HEVC), juda katta | Saytga bevosita bermang. Faqat manba, private storage'da |
| **.mp4** (H.264+AAC) | Eng keng tarqalgan format | Bevosita `<video src="x.mp4">` eng zaif variant: URL'ni olgan odam yuklab oladi. Pullik kontent uchun bevosita MP4 bermang |
| **.mkv, .avi, .webm** | Boshqa manbalar | Faqat kirish formati, HLS'ga o'giriladi |
| **HLS** (.m3u8 + .ts yoki fMP4 segmentlar) | Yetkazib berish formati | Video 4–6 soniyalik bo'laklarga bo'linadi, AES-128 bilan shifrlanadi, kalit alohida himoyalangan endpoint'dan beriladi. Sizda bor |
| **DASH/CMAF + DRM** | Eng yuqori daraja | Widevine (Chrome, Android), FairPlay (Safari, iOS), PlayReady (Edge). Kalit brauzer/qurilma ichida qoladi, HW darajasida ekran yozish qora ekran beradi |

Tavsiya etilgan oqim: **manba (.mov/.mp4) → private storage → FFmpeg → HLS (bir nechta sifat) → shifrlash → signed grant orqali beriladi**.

AES-128 HLS DRM emas: ruxsatli foydalanuvchi kalit va segmentlarni saqlab qolishi mumkin. Haqiqiy pullik video uchun multi-DRM xizmati (VdoCipher, PallyCon, EZDRM, BuyDRM, Bunny Stream va boshqalar) kerak. Narxi va imkoniyatlarini ularning saytlarida joriy holatda tekshiring.

### Rasm

| Format | Qachon | Eslatma |
|---|---|---|
| **JPG** | Fotosuratlar, skrinshotlar | Kichik hajm, shaffoflik yo'q |
| **PNG** | Shaffoflik, aniq chiziqlar (belgilar, sxemalar) | Katta hajm |
| **WebP / AVIF** | Web uchun asosiy format | Eng kichik hajm, JPG/PNG uchun fallback bilan |
| **SVG** | Ikonka, logotip | Ichida `<script>` bo'lishi mumkin, foydalanuvchi yuklagan SVG'ni sanitize qiling yoki taqiqlang |
| **GIF** | Qisqa animatsiya | Videoga o'tkazish yaxshiroq |

Rasm uchun qoidalar:
- Original yuqori sifatli fayl **faqat private storage**'da qolsin.
- Saytga **kichraytirilgan, watermarklangan nusxa** chiqsin.
- EXIF metama'lumot (GPS, kamera) olib tashlansin.
- Fayl nomlari tasodifiy bo'lsin (`question_123.jpg` emas, `a8f3...webp`).
- URL qisqa muddatli imzolangan yoki cookie bilan himoyalangan bo'lsin.

Rasmni brauzerda ko'rsatilgan zahoti skrinshot qilish mumkin, buni to'xtatib bo'lmaydi. Right-click o'chirish, `draggable=false` va canvas bilan chizish faqat oddiy foydalanuvchini to'xtatadi, jiddiy odamni emas. Shuning uchun asosiy himoya watermark va past ruxsat.

## 3. Qatlamlar (video)

1. **Server-side entitlement:** tarif/enrollment tekshiruvisiz grant yo'q (sizning eng muhim ochiq masalangiz).
2. **Qisqa muddatli, user+session+asset'ga bog'langan grant** (bor).
3. **Bevosita MP4 yo'q**, faqat HLS. `controlsList="nodownload noremoteplayback"`, `disablePictureInPicture`.
4. **Dinamik ko'rinuvchi watermark:** foydalanuvchi ID yoki telefonning oxirgi raqamlari, tasodifiy joyda siljib turadi. Sizib chiqsa, kim ekanini aniqlaysiz.
5. **Ko'rinmas (forensic) watermark:** serverda har sessiya uchun (A/B segment variantlari). Odatda xizmat ko'rsatuvchi provayder orqali.
6. **Bir vaqtda cheklangan sessiyalar** (masalan, 1–2 qurilma) va akkaunt almashishni aniqlash.
7. **Anomaliya aniqlash:** kimdir qisqa vaqtda hamma segmentlarni yuklasa, yoki video ko'rmasdan faqat segment so'rasa, sessiya bekor qilinadi, akkaunt belgilanadi.
8. **Sifat cheklovi:** DRM bo'lmagan qurilmalarda faqat SD, HD faqat DRM bilan.
9. **Mobil ilova:** Android'da `FLAG_SECURE` (skrinshot va ekran yozish qora ekran beradi, Capacitor uchun privacy-screen plagini bor). iOS'da `isCaptured` aniqlash va video yashirish. Bu web'dan ancha samarali.
10. **Huquqiy:** Foydalanish shartlarida yozib qo'yish, akkauntni bloklash, takedown jarayoni.

## 4. Qatlamlar (rasm va savol bazasi)

Sizning rasmlaringiz asosan savol rasmlari. Aslida eng katta o'g'irlik xavfi **butun savol bazasini API orqali skraping qilish**: `/api/content/questions` ochiq. Himoya:
- Sahifalash va so'rov limiti, ommaviy yuklashni bloklash
- Bot himoyasi (Cloudflare WAF/Turnstile)
- Bitta IP/akkaunt'dan ketma-ket so'rovlar anomaliyasi
- Baza ichiga "tuzoq" (canary) savollar kiritish: ular boshqa saytda chiqsa, o'g'rini aniqlaysiz
- Rasmlarga yengil watermark (logo), hotlink himoyasi (Referer/signed URL)

## 5. Web va ma'lumotlar himoyasi (qisqacha)

- **Web:** CSP, HSTS, cookie bayroqlari, CORS, CSRF, rate limit, CAPTCHA, admin 2FA. Bular oldingi promptlarda bor.
- **Ma'lumotlar:** keraksiz PII yig'maslik, DB at-rest shifrlash, telefon/email uchun maydon darajasida shifrlash (ixtiyoriy), DB rollari (ilova faqat kerakli huquq bilan), backup shifrlash, saqlash muddati va o'chirish tartibi, loglarda PII maskalash, Privacy Policy, ma'lumot o'chirish so'rovi oqimi. O'zbekiston qonunchiligi (data residency) bo'yicha yurist xulosasi kerak. Men yurist emasman.
- **Qo'shimcha:** monitoring va alert, incident reja, tashqi penetration test, dependency/secret scan CI'da.

## 6. Loyiha AI'siga prompt

```
VAZIFA: Yangiyer Avtotest / E-Avto Test loyihasida video, rasm, savol bazasi, web va ma'lumotlar himoyasini kuchaytir.

MUHIM HAQIQAT (hujjatga ham yoz)
100% himoya mavjud emas: ekran yozish va kamera bilan olishni to'liq to'xtatib bo'lmaydi. Maqsad: oddiy yuklab olishni imkonsiz qilish, ommaviy ko'chirishni qimmatlashtirish, sizib chiqishni kuzatish (watermark), va huquqiy chora uchun dalil to'plash. Hech qachon "to'liq himoyalangan" deb yozma; SECURITY_REPORT.md'da qoldiq xavflarni ochiq ko'rsat.

QOIDALAR
1. Branch: security/media-protection. main'ga to'g'ridan-to'g'ri yozma.
2. Production, real baza, real storage va real secretlarga tegma. Secret qiymatlarini yozma, chiqarma, loglama (placeholder: CHANGE_ME).
3. Har vazifa alohida commit ("security: <tavsif>"). Har vazifadan keyin testlarni ishga tushir va yangi test qo'sh. Yiqilsa to'xtab sababini ayt.
4. Production'ga migratsiya qo'llama, git tarixini qayta yozma, ma'lumot o'chirma. Bunday amal kerak bo'lsa avval menga ayt.
5. Kod bilan hal bo'lmaydiganlarni "QO'LDA QILINADIGANLAR"ga yoz.
6. Har topilma va o'zgarishga dalil: fayl:qator. Ishga tushgan buyruq natijasini ko'rsat; ishga tushira olmasang "TEKSHIRILMADI" de. Taxmin qilma.
7. Yangi tashqi xizmat/paket qo'shishdan oldin variantlarni (narxi, kamchiligi) ayt va menga tanlash imkonini ber.

0-BOSQICH: HOZIRGI HOLAT (natijani ko'rsat va to'xta)
0.1 Frontend/Mobile'da <video>, <img>, Video.js va HLS ishlatilgan barcha joylarni ro'yxatla. Qaysi joyda bevosita .mp4/.mov URL beriladi?
0.2 Storage'da va public/ papkalarda qaysi video/rasm formatlari bor? Original (yuqori sifatli) fayllar public yo'ldami?
0.3 Rasm va video yetkazib berish endpoint'lari: qaysi biri auth, grant yoki signed URL talab qiladi, qaysi biri ochiq? Cache-Control sarlavhalari.
0.4 /api/content/* endpoint'lari: savol bazasini ommaviy yuklab olish (skraping) mumkinmi? Sahifalash, limit, javob hajmi.
0.5 Mobile/www va Android: skrinshot/ekran yozishdan himoya (FLAG_SECURE) bormi?

1-BOSQICH: VIDEO PIPELINE
1.1 Qabul qilinadigan manba formatlari: .mp4, .mov, .mkv, .webm, .avi. Upload'da MIME + magic-byte + hajm tekshiruvi (mavjud bo'lsa, mosligini tekshir).
1.2 FFmpeg asosida skript/servis: har qanday manbani H.264+AAC ga o'girib, HLS (fMP4/CMAF) ga bo'l: 3 sifat (masalan 360p, 480p, 720p; 1080p ixtiyoriy), 4–6 soniyali segmentlar, AES-128 shifrlash. Kalit va secretlar env'dan. Manba fayl private storage'da qolsin, public URL bo'lmasin.
1.3 Pullik videoga bevosita .mp4/.mov URL berish butunlay olib tashlansin. Bepul/namuna video bo'lsa, u aniq belgilangan ro'yxatda bo'lsin.
1.4 Playback grant'dan oldin serverda tarif/enrollment tekshiruvi (ticket -> course/tarif mapping). Grant imzosiga entitlement ID/versiyasi kirsin. Enrollment yoki sessiya bekor qilinsa grant ishlamasin. Bepul kontent istisnosi aniq belgilangan bo'lsin.
1.5 Key, playlist va segment endpoint'lari: har biri auth+grant, Cache-Control: private, no-store, X-Content-Type-Options: nosniff. Cross-site so'rovlar rad etilsin.
1.6 Player: <video> uchun controlsList="nodownload noremoteplayback", disablePictureInPicture, oncontextmenu o'chiq (deterrent ekanini kommentda yoz). Bevosita blob/segment URL'lari sahifada oson ko'rinib qolmasin.
1.7 DRM tayyorgarligi: player va backend'da DRM-adapter interfeysi (Widevine/FairPlay/PlayReady) qo'sh, default o'chiq. Mavjud multi-DRM xizmatlari (VdoCipher, PallyCon, EZDRM, BuyDRM, Bunny va boshqalar) bo'yicha qisqa taqqoslama yoz (narx, integratsiya qiyinligi, Uzbekiston uchun CDN) va menga tanlash uchun ber. O'zing tanlama.
1.8 Testlar (hammasi rad etilishi kerak): cookie'siz, muddati o'tgan, o'zgartirilgan imzo, boshqa user, boshqa asset, bekor qilingan sessiya, tarifsiz user, bevosita .mp4 URL, cross-site so'rov.

2-BOSQICH: WATERMARK VA SIZIB CHIQISHNI KUZATISH
2.1 Frontend'da dinamik ko'rinuvchi watermark overlay: foydalanuvchi ID yoki telefon oxirgi 4 raqami, yarim shaffof, har 20–40 soniyada tasodifiy joyga siljiydi. Overlay DOM'dan olib tashlansa yoki yashirilsa, video pauza bo'lsin (MutationObserver). Baribir to'liq to'siq emasligini hujjatla.
2.2 Serverda sessiya bo'yicha forensic watermark uchun arxitektura taklifi (A/B segment variantlari yoki provayder). Kod yozishdan oldin variantlar va narxini ayt.
2.3 Bir vaqtda faol sessiyalar chegarasi (env orqali, default 2). Ortiqcha sessiya bo'lsa eskisi bekor qilinsin yoki yangisi rad etilsin (menga qaysi biri yaxshiroqligini ayt).
2.4 Anomaliya aniqlash: qisqa vaqtda juda ko'p segment/key so'rovi, video ko'rmasdan segment yuklash, bir akkauntdan turli IP/qurilmadan bir vaqtda ko'rish. Hodisani audit logga yoz, chegaradan oshsa sessiyani bekor qil va admin'ga alert (konfiguratsiya).
2.5 Admin panelda "shubhali akkauntlar" ro'yxati uchun endpoint/ma'lumot tayyorla (UI ixtiyoriy).

3-BOSQICH: RASM PIPELINE
3.1 Upload'da Sharp bilan: original private storage'ga, web nusxalar: WebP/AVIF (JPG fallback), kerakli o'lchamlarga kichraytirilgan, EXIF/GPS metama'lumot olib tashlangan.
3.2 Fayl nomlari tasodifiy (hash/UUID), savol ID'si URL'dan ko'rinmasin.
3.3 Yetkazib berish: pullik/himoyalangan rasmlar signed URL yoki session cookie bilan; hotlink himoyasi (Referer/Origin tekshiruvi, signed URL). Cache siyosati: himoyalangan rasm uchun private, no-store; ochiq statik rasm uchun alohida va aniq belgilangan.
3.4 Yengil watermark (logo) web nusxalarga qo'shiladigan variantni qo'sh (env bilan yoqiladi). Original sifat faqat private.
3.5 SVG: foydalanuvchi yuklagan SVG taqiqlansin yoki sanitize qilinsin (script, foreignObject, tashqi havolalar olib tashlansin). Test qo'sh.
3.6 Frontend: <img draggable=false>, right-click deterrent. Bularning to'liq himoya emasligini kommentda yoz.

4-BOSQICH: SAVOL BAZASINI SKRAPINGDAN HIMOYALASH
4.1 /api/content/questions va tegishli endpoint'larda: sahifalash, maksimal sahifa hajmi, IP+akkaunt bo'yicha rate limit, ketma-ket ommaviy so'rovni bloklash. Guest va login qilingan foydalanuvchi uchun alohida limitlar.
4.2 To'liq bazani bir so'rovda berish yo'q. Mobil offline bazasi uchun alohida, imzolangan va versiyalangan paket (agar kerak bo'lsa) va uning xavfi hujjatlansin.
4.3 Canary (tuzoq) savollar: bazaga bir nechta nomli, noyob belgilangan savollar qo'shish mexanizmi (qaysi maydon va qanday aniqlanishini taklif qil; kontentni o'zgartirishdan oldin menga ayt).
4.4 Bot himoyasi: Cloudflare Turnstile (register, guest, ommaviy so'rovlar uchun), WAF/rate-limit qoidalari konfiguratsiyasi (QO'LDA bo'limiga yoz).

5-BOSQICH: MOBIL ILOVA
5.1 Capacitor/Android: skrinshot va ekran yozishni bloklash (FLAG_SECURE, privacy-screen plagini yoki native kod) video va savol ekranlari uchun. Bu faqat Android'da; iOS loyihasi yo'qligini ayt.
5.2 Video ilovada ham HLS+grant orqali (bevosita .mp4 yo'q). Offline yuklab olish bo'lsa, shifrlangan va muddati cheklangan holda ekanini tekshir.
5.3 Token/license Android Keystore asosidagi secure-storage'da. allowBackup=false (yoki backup rules bilan token/license chiqarib tashlansin). Root/emulator aniqlash ixtiyoriy variant sifatida taklif qil (default o'chiq).

6-BOSQICH: WEB HIMOYASI
6.1 CSP (unsafe-inline'ni imkon qadar olib tashla, nonce/hash), HSTS, X-Frame-Options/frame-ancestors, Referrer-Policy, Permissions-Policy. Render/Vercel/nginx/Helmet konfiguratsiyalari o'zaro mos.
6.2 Cookie: HttpOnly, Secure, SameSite=Strict, tor path. CORS faqat o'z domenlar. CSRF: X-Requested-With va Origin/Referer tekshiruvi barcha o'zgartiruvchi so'rovlarda + test.
6.3 innerHTML/dangerouslySetInnerHTML audit (grep natijasini ko'rsat) va tuzatish. Mobile/www uchun CSP meta.
6.4 Rate limit Redis bilan (production'da REDIS_URL majburiy), CAPTCHA, admin/teacher/manager uchun majburiy TOTP 2FA.
6.5 JWT: algorithms ['HS256'] aniq. bcrypt cost 12 (env), login'da rehash. User enumeration yo'q (bir xil javob, dummy hash).

7-BOSQICH: MA'LUMOTLAR HIMOYASI
7.1 PII inventarizatsiyasi: schema bo'yicha har model uchun PII maydonlar ro'yxati va nima uchun kerakligi. Keraksizlarini olib tashlashni taklif qil (o'chirma, menga ayt).
7.2 Telefon/email kabi sezgir maydonlar uchun maydon darajasida shifrlash (AES-256-GCM, alohida kalit, key rotation rejasi) bo'yicha taklif va kod; mavjud ma'lumotni migratsiya qilish skriptini tayyorla (ishga tushirma). Qidiruv kerak bo'lsa blind index taklif qil.
7.3 DB rollari: ilova foydalanuvchisi faqat kerakli huquqlar bilan (SUPERUSER emas); migratsiya foydalanuvchisi alohida. Konfiguratsiya va hujjat.
7.4 Loglarda parol, token, Authorization, Cookie, reset link, telefon/email maskalansin (test bilan). Leaderboard faqat allowlist maydonlar (taxallus/qisqartirilgan ism, ball).
7.5 Backup: shifrlangan, tashqi nusxa, chmod 600, parol buyruq qatorida ko'rinmasin, restore sinov skripti va hujjati.
7.6 Saqlash muddati (retention) va foydalanuvchi ma'lumotini o'chirish/eksport qilish oqimi (endpoint + audit). Eski guest akkauntlar va tugagan sessiyalarni tozalash vazifasi.
7.7 Terms of Service va Privacy Policy loyihasi (o'zbek lotin va rus), register'da rozilik checkbox'i, "Kontentni nusxalash, yuklab olish va tarqatish taqiqlanadi, qoidabuzarlikda akkaunt bloklanadi" bandi. "Yuridik tekshiruv kerak" deb belgila.

8-BOSQICH: MONITORING VA JARAYON
8.1 Alert qoidalari konfiguratsiyasi: ketma-ket 401/403, webhook xatolari, HLS deny keskin oshishi, anomaliya hodisalari.
8.2 CI: test, lint, npm audit --omit=dev (npm audit fix --force ISHLATMA), gitleaks, majburiy check'lar. Dependabot/Renovate.
8.3 Incident reja hujjati: sizib chiqish aniqlansa nima qilinadi (akkauntni topish, bloklash, secret rotate, takedown/DMCA xati shabloni, foydalanuvchini xabardor qilish).

YAKUNIY HISOBOT: SECURITY_REPORT.md
Jadval: Vazifa | Holat (bajarildi/qisman/bajarilmadi) | O'zgargan fayllar | Qo'shilgan testlar | Izoh.
Bo'limlar:
- QOLDIQ XAVFLAR: ekran yozish, kamera, authorized foydalanuvchi key/segmentni saqlab qolishi (DRM'siz), skrinshot (web'da), canary'siz skraping, va h.k.
- QO'LDA QILINADIGANLAR: HLS paketlarini production secret bilan qayta yaratib private bucket'ga yuklash, multi-DRM xizmatini tanlash va ulash, Cloudflare WAF/Turnstile sozlash, Render/Neon/Redis/S3 sozlamalari, secretlarni rotate, DB at-rest shifrlash va IP allowlist, backup real restore sinovi, SSH/UFW/fail2ban, yurist xulosasi va data residency.
- OCHIQ SAVOLLAR: menga javob kerak bo'lganlar.

ISH TARTIBI
Avval 0-bosqichni bajar va natijani ko'rsat, keyin to'xta. Men tasdiqlagandan keyin 1-bosqichdan boshla. Har bosqich oxirida to'xtab natijani ko'rsat.
```

## 7. Maslahatlar

- **Bu prompt oldingi 2-bosqich xavfsizlik promptidan keyin yoki u bilan birga** ishlatilsin: HLS entitlement va to'lov webhook (1-bosqich) bu yerdagi video himoyasining poydevori.
- **Eng katta real samara beradiganlar:** server-side entitlement, bevosita MP4'ni olib tashlash, dinamik watermark, bir vaqtda sessiya cheklovi, Android `FLAG_SECURE`, skraping limiti. Multi-DRM esa byudjet va daromadga qarab keyingi qadam.
- **Savol:** video kontentingiz qanchalik qimmat? Agar kurs videolari asosiy daromad bo'lsa, multi-DRM xizmatiga o'tish arziydi; agar asosiy qiymat savol bazasida bo'lsa, skraping himoyasi va canary savollar muhimroq.

Xohlasangiz, 0-bosqich natijalarini yuboring, men xavf ro'yxatini yangilayman. Yoki bu promptni `.md` fayl sifatida tayyorlab beraman.