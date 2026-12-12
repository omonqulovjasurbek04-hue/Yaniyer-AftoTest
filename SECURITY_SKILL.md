# SECURITY_SKILL.md — Universal sayt/ilova xavfsizlik standarti

Bu fayl har qanday loyihada (web, backend, mobil, bot) xavfsizlik ishini
bajarishda qo'llaniladigan doimiy qoidalar to'plami. Yangi loyihaga
tushganda yoki xavfsizlik vazifasi berilganda, avval shu faylni o'qi,
keyin ishga kirish.

## 0. Umumiy tamoyillar

- **100% himoya yo'q.** Har doim "qoldiq xavf" ro'yxatini yoz. Hech qachon
  "to'liq xavfsiz" deb yozma.
- **Taxmin qilma.** Bilmasang NOMA'LUM yoki TEKSHIRILMADI yoz, kodni o'qib
  yoki buyruq ishga tushirib tekshir.
- **Dalil bilan yoz.** Har topilma: fayl:qator raqami. Har tuzatish:
  qaysi fayl o'zgardi, qaysi test qo'shildi.
- **Secret yozma.** Haqiqiy parol/kalit/token hech qachon chiqmasin,
  loglanmasin, commit qilinmasin. Placeholder: CHANGE_ME.
- **Kichik qadamlar.** Har vazifa — alohida commit ("security: <tavsif>").
  Har vazifadan keyin mavjud testlarni ishga tushir.
- **Buzma.** Production'ga, real bazaga, real foydalanuvchiga tegma.
  Migratsiya, o'chirish, git tarixini qayta yozishdan oldin so'ra.
- **Kod bilan hal bo'lmaydiganlar** ("QO'LDA QILINADIGANLAR" ro'yxati):
  dashboard sozlamalari, server, DNS, secret rotate, yurist xulosasi.

## 1. Tekshirish tartibi (har doim shu ketma-ketlikda)

1. Loyiha xaritasi: texnologiyalar, platformalar, rollar, ma'lumotlar
   turlari.
2. Auth/sessiya: parol hash, token, 2FA, parol tiklash, enumeration.
3. Avtorizatsiya/IDOR: har route uchun kim nima qila oladi jadvali.
4. API: validatsiya, rate limit, CORS, CSRF, fayl yuklash.
5. Ma'lumotlar: PII, shifrlash, backup, SQL xavfsizligi.
6. Secretlar: joylashuvi, Git tarixi, hardcode skan.
7. Web sarlavhalar: CSP, HSTS, cookie, XSS.
8. Media (video/rasm/fayl): to'g'ridan-to'g'ri URL bormi, watermark,
   skraping.
9. Mobil (agar bor bo'lsa): storage, pinning, manifest, build.
10. Infratuzilma: server, firewall, CI/CD, monitoring.
11. Huquqiy: Privacy Policy, Terms, mahalliy qonunchilik (yurist bilan).

## 2. Har bosqich uchun minimal standart (checklist)

### Auth
- [ ] Parol: bcrypt/argon2, cost ≥ 12 (bcrypt) yoki argon2id
- [ ] JWT: algorithms aniq ko'rsatilgan, "none" rad etiladi
- [ ] Access token qisqa (15 daqiqa atrofida), refresh HttpOnly+Secure+SameSite
- [ ] Refresh rotation + reuse detection
- [ ] Parol o'zgarsa barcha sessiya bekor
- [ ] 2FA muhim rollarga (admin) majburiy
- [ ] Login/register/reset: rate limit + CAPTCHA
- [ ] Enumeration yo'q (bir xil javob, dummy hash timing)

### Avtorizatsiya
- [ ] Har endpoint: auth kerakmi, qaysi rol, ownership tekshiruvimi
- [ ] IDOR test: user A, B'ning ma'lumotiga kira olmaydi
- [ ] Mass assignment yo'q (role/status/price clientdan kelmaydi)
- [ ] Admin harakatlari audit logda

### API
- [ ] Validatsiya hamma inputda (Zod/Joi/class-validator va h.k.)
- [ ] CORS faqat o'z domenlar, wildcard+credentials birga yo'q
- [ ] CSRF: SameSite + X-Requested-With/Origin tekshiruvi
- [ ] Rate limit: Redis/shared store bilan, production'da majburiy
- [ ] Upload: MIME+magic-byte+hajm+random nom+private storage+antivirus
- [ ] Xato javoblari: stack trace yo'q, generic matn

### Ma'lumotlar
- [ ] PII inventarizatsiyasi (qaysi maydon, nima uchun)
- [ ] Parametrlangan so'rov/ORM, raw SQL yo'q
- [ ] Sezgir maydonlar (telefon/email) shifrlash ixtiyoriy, hech bo'lmasa
      loglarda maskalangan
- [ ] Backup: shifrlangan, tashqi joy, restore sinalgan
- [ ] DB faqat private tarmoq/allowlist

### Secret
- [ ] .env* .gitignore'da
- [ ] gitleaks/trufflehog CI'da
- [ ] Hardcode skan (grep + AI audit)
- [ ] Dev/prod secretlari alohida

### Web
- [ ] HTTPS+HSTS
- [ ] CSP (unsafe-inline/eval'siz imkon qadar)
- [ ] X-Content-Type-Options, X-Frame-Options/frame-ancestors, Referrer-Policy
- [ ] Cookie: HttpOnly, Secure, SameSite
- [ ] innerHTML/dangerouslySetInnerHTML audit, XSS yo'q

### Media
- [ ] Pullik video: to'g'ridan-to'g'ri URL yo'q, HLS+grant+entitlement
- [ ] Rasm: original private, web nusxa kichraytirilgan+watermark+EXIF'siz
- [ ] Ommaviy skraping: sahifalash+rate limit+bot himoyasi
- [ ] Qoldiq xavf hujjatlashtirilgan (ekran yozish to'xtatilmaydi)

### Mobil
- [ ] Token: Keystore/Keychain, localStorage emas
- [ ] allowBackup=false (yoki backup rules bilan tozalangan)
- [ ] usesCleartextTraffic=false, networkSecurityConfig
- [ ] Release: debuggable=false, R8/ProGuard yoqilgan
- [ ] Hardcoded secret yo'q

### Infratuzilma
- [ ] SSH: kalit bilan, root/parol kirish yopiq, fail2ban
- [ ] Firewall: faqat kerakli portlar
- [ ] CI: test+lint+audit+secret-scan majburiy check
- [ ] Monitoring+alert: xato darajasi, anomaliya

## 3. Hisobot formati

Har vazifa SECURITY_REPORT.md'ga shu jadval bilan yoziladi:

| Vazifa | Daraja | Holat | Fayllar | Testlar | Izoh |
|---|---|---|---|---|---|

Daraja: Kritik / Yuqori / O'rta / Past.
Holat: bajarildi / qisman / bajarilmadi / QO'LDA.

Oxirida uchta ro'yxat:
- QOLDIQ XAVFLAR (tuzatib bo'lmaydigan/hali tuzatilmagan)
- QO'LDA QILINADIGANLAR (dashboard, server, yurist)
- OCHIQ SAVOLLAR (owner'dan javob kerak)
