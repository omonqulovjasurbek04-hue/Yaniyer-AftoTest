# SECURITY_REPORT.md — Yangiyer Avtotest

Branch: `security/full-audit` (10 ta commit, `main` ga qo'shilmagan, push qilinmagan). Sana: 2026-12-12.
Standart: [SECURITY_SKILL.md](SECURITY_SKILL.md). Bu hisobot "to'liq xavfsiz" degani emas.

Tekshiruv chegarasi: mahalliy mashinada `tsc`, `eslint`, `vitest` (mock'li unit testlar) va `vite build` ishga tushirildi. PostgreSQL, Redis, Docker, ClamAV va production muhiti bo'lmagani uchun DB'ga bog'liq testlar (`auth-hardening` da 21 ta) o'tkazib yuborildi, production da'volari tekshirilmadi.

## Hisobot jadvali

| Vazifa | Daraja | Holat | Fayllar | Testlar | Izoh |
|---|---|---|---|---|---|
| Savol videosi grantida tarif tekshiruvi yo'q (mehmon ham oladi) | Yuqori | bajarildi | `Backend/src/services/access.service.ts`, `Backend/src/routes/questionHls.routes.ts` | `tests/questionVideoAccess.test.ts` (5) | `AVTOTEST_VIDEO_PACKAGE_ID` majburiy, yo'q bo'lsa xodimdan boshqa hamma rad etiladi. Re-test `/api/content/videos/:id.mp4` yo'lida teshik topdi; u ham yopildi (`app.ts`), `publicVideos.test.ts` entitlement mock'i bilan tuzatildi. DB bilan route testi yo'q. |
| `/api/content/hls/:id/access` rate limit yo'q | O'rta | bajarildi | `Backend/src/middleware/rateLimit.middleware.ts`, `questionHls.routes.ts` | Alohida test yo'q | 8 so'rov/daqiqa. Testda limit o'chirilgan (`NODE_ENV=test`), 429 sinalmadi. |
| mp4 fallback skript `fetch()` bilan olinadi | O'rta | qisman | `questionHls.routes.ts` | `questionVideoAccess.test.ts` (1) | `Sec-Fetch-Dest` tekshiruvi; sarlavhani soxtalashtirish oson. HLS yo'q bo'lsa to'liq MP4 hamon beriladi. |
| Video tarqalganda manbani aniqlab bo'lmaydi | Past | qisman | `Frontend/src/components/QuizVideoPlayer.jsx`, `.css`, `Frontend/src/lib/api.js` | Brauzerda ko'zdan kechirildi (videosiz) | Player ustidagi overlay, DevTools yoki `ffmpeg` bilan chetlab o'tiladi. Haqiqiy video, to'liq ekran, mobil sinalmadi. |
| JWT `algorithms` ko'rsatilmagan | O'rta | bajarildi | `Backend/src/utils/jwt.ts` | `tests/jwt-session.test.ts` (HS512, `none` rad etiladi) | HS256 pin qilindi. |
| bcrypt cost 10 | O'rta | bajarildi | `Backend/src/utils/password.ts` | Mavjud auth testlari (8 o'tdi, 21 o'tkazib yuborildi) | Yangi hashlar cost 12. Eski hashlar o'zgarmaydi (login'da qayta hash qilinmaydi). |
| Admin panel uchun 2FA majburiy emas | Yuqori | qisman | `Backend/src/middleware/twoFactor.middleware.ts`, `Backend/src/app.ts`, `Backend/src/config/env.ts`, `.env.example` | `tests/adminTwoFactor.test.ts` (5) | `ADMIN_2FA_REQUIRED` sukut bo'yicha **o'chiq**. Production'da yoqish QO'LDA. 2FA setup yo'li yopilmaydi. |
| CI'da haqiqiy secret-scan yo'q | Yuqori | qisman | `.github/workflows/checks.yml` | GitHub'da ishga tushirilmagan | `gitleaks-action` job qo'shildi. Birinchi ishga tushishi kutilmoqda. |
| Backup shifrlanmagan, restore sinovi yo'q | Yuqori | qisman | `deploy/backup.sh`, `deploy/restore.sh`, `deploy/restore-test.sh` | Faqat `bash -n` | `openssl` + `BACKUP_PASSPHRASE`. Docker yo'q, ishga tushirilmadi. Off-site nusxa QO'LDA. |
| Privacy Policy / Terms yo'q | O'rta | qisman | `docs/legal/PRIVACY-POLICY.draft.md`, `docs/legal/TERMS.draft.md` | — | Qoralama, yurist tekshiruvi shart, saytga ulanmagan. |
| Dependabot yo'q | Past | bajarildi | `.github/dependabot.yml` | — | Backend, Frontend, Mobile, GitHub Actions (haftalik). |
| IDOR / mass-assignment uchun negative test yo'q | O'rta | bajarildi | `Backend/tests/idor.test.ts` | 4 ta, o'tdi | Mock'li; DB bilan integratsion test emas. |
| CI testlar ro'yxati kengaytirildi | Past | bajarildi | `.github/workflows/checks.yml` | — | 4 ta yangi test fayli CI ro'yxatida. |
| XSS (`innerHTML`) | O'rta | tekshirildi, o'zgarish kerak emas | `Data/Frontend/js/app.js` (React'da `dangerouslySetInnerHTML` yo'q) | — | `Mobile/admin`, `Mobile/editor` asosiy daraxtda yo'q, tekshirilmadi. |
| Upload xavfsizligi | O'rta | tekshirildi, o'zgarish kerak emas | `Backend/src/services/media.service.ts`, `lib/media/*` | Mavjud testlar ishga tushirilmadi | Magic-byte, ClamAV (fail-closed), hajm limiti, nosniff, CSP sandbox bor. |
| CORS / CSRF / headerlar / log va Sentry maskalash | O'rta | tekshirildi, o'zgarish kerak emas | `Backend/src/app.ts`, `lib/monitoring.ts` | — | `style-src 'unsafe-inline'` qolgan. |
| CAPTCHA | O'rta | bajarilmadi | — | — | Tashqi xizmat tanlovi kutilmoqda (Cloudflare Turnstile taklif qilingan). |
| Zaif paketlar: `zod` (high), `react-router` (high), `minimatch`, `@sentry/node` | Yuqori | bajarilmadi | `Backend/package.json`, `Frontend/package.json` | `npm audit` | `zod` 4 va `react-router` 7 breaking upgrade. `--force` ishlatilmadi. CI `--audit-level=high` bilan hozir qizil bo'lishi kerak. |
| Ro'yxatdan o'tishda email/telefon enumeration | O'rta | bajarilmadi | `Backend/src/services/auth.service.ts:71-74` | — | UX o'zgarishini talab qiladi. |

## QOLDIQ XAVFLAR
- Brauzer ijro etgan videoni 100% himoyalab bo'lmaydi: ekran yozish, HLS segmentlarini `ffmpeg`/`yt-dlp` bilan yig'ish, DevTools orqali watermarkni olib tashlash mumkin. DRM va server-side watermark qo'shilmagan.
- HLS paket topilmasa `/access` to'liq MP4 qaytaradi (fallback).
- Grant TTL (5–15 daqiqa) davomida tarif bekor qilingan bo'lsa ham amal qiladi.
- `Data/videos/*.mp4` originallari git'da kuzatiladi. Repo public bo'lsa, HLS himoyasi ma'nosiz.
- `Data/Yangiyer-Avtotest` ichki git repo (gitlink) sifatida kuzatiladi; kod nusxasi ikki joyda, tekshirilmagan.
- `/api/clips/:name` va `/api/images/:name` `isPublic` fayllarga ochiq. Qaysi fayllar public ekani DB'ga bog'liq, tekshirilmadi.
- `style-src 'unsafe-inline'` CSP'da qolgan.
- Mobile: `allowBackup="true"`, release'da `minifyEnabled false`, token saqlash joyi tekshirilmagan. 4-bosqich (mobil/infra) bajarilmadi.
- Rate limit CAPTCHA'siz; `REDIS_URL` bo'lmasa har jarayonda alohida hisoblanadi.
- Haqiqiy gateway ulanmagan; to'lov webhook mantiqi faqat kod o'qish orqali tekshirildi (mock provider).
- DB'ga bog'liq testlar (21 ta) bu muhitda o'tkazib yuborilgan; integratsion natija yo'q.
- gitleaks/trufflehog mahalliy ishga tushirilmadi; tarix faqat grep bilan skanerlandi.

## QO'LDA QILINADIGANLAR
- Production'da `QUESTION_HLS_SECRET`, `REDIS_URL`, `AVTOTEST_VIDEO_PACKAGE_ID` ni o'rnatish (`Task.md` bo'yicha birinchi ikkitasi yo'q edi).
- Barcha adminlar 2FA o'rnatgach `ADMIN_2FA_REQUIRED=true` ni yoqish.
- `BACKUP_PASSPHRASE` ni xavfsiz joyda saqlash, shifrlangan backup'ni serverdan tashqariga nusxalash, haqiqiy serverda `restore-test.sh` ni sinash.
- Private media storage va entitlement/refund live testlari (`Task.md` 4–5-bosqichlar).
- GitHub'da gitleaks workflow'ni birinchi marta ishga tushirib natijani ko'rish.
- Sentry/hosting dashboardida xatolik darajasi va anomaliya alertlarini sozlash.
- Maxfiylik siyosati va shartlarni yurist bilan tasdiqlab, saytga ulash.
- Repo public/private holatini tekshirish; public bo'lsa `Data/videos/*.mp4` ni tarixdan chiqarish masalasini hal qilish (git tarixini qayta yozishdan oldin kelishish kerak).
- Render/hosting sozlamalari, DNS, SSH, firewall, fail2ban.

## OCHIQ SAVOLLAR
1. CAPTCHA uchun qaysi xizmat (Cloudflare Turnstile, hCaptcha, reCAPTCHA)?
2. `zod` 4 va `react-router` 7 ga o'tishga ruxsat (alohida PR, to'liq test bilan)?
3. HLS yo'q bo'lganda MP4 fallbackni production'da o'chiraymi?
4. Repo GitHub'da public'mi yoki private'mi?
5. Bepul foydalanuvchiga namunaviy video (masalan 1–2 ta) berilsinmi, yoki hamma video faqat video tarif uchunmi?
6. Mobil ilova (4-bosqich) va ro'yxatdan o'tishdagi enumeration tuzatilsinmi?
7. Watermark shaffofligini oshirish va chegara chizig'i qo'shish kerakmi?
8. `docs/VIDEO_HIMOYA_HISOBOT.md`, `docs/konsol_skript.js`, `docs/VIDEO-HIMOYA-ARXIV.md` fayllari commit qilinsinmi (hozir kuzatilmaydi)?

## Qo'shimcha tekshiruv (getsentry `security-review` metodikasi bo'yicha)

Metodika: faqat yuqori ishonchli topilmalar, avval ma'lumot oqimini kuzatish. Skill fayllari `.downloads/` da ko'rib chiqish uchun turibdi, o'rnatilmagan. Tekshiruv grep va fayl o'qish orqali qo'lda qilindi; yangi test yozilmadi va ishga tushirilmadi.

| Mavzu | Natija | Dalil |
|---|---|---|
| Autentifikatsiyasiz route'lar | Faqat ommaviy katalog (`/courses`, `/lessons`); yopiq darslarda `videoUrl` bo'sh, `content` null | `routes/course.routes.ts:8-10`, `services/lesson.service.ts:34,56,82` |
| SQL injection | Barcha raw so'rovlar tagged template (parametrlashtirilgan) | `leaderboard.service.ts:44`, `refund.service.ts:15` va boshqalar |
| SSRF | Tashqi so'rov faqat Google token URL'iga (qat'iy konstanta) | `google.service.ts:49` |
| Command injection | `spawn(cmd, args)` shell'siz | `lib/media/hls.ts:37` |
| Mass assignment | `data: req.body` namunasi topilmadi | grep |
| To'lov webhook | Imzo tekshiriladi, noto'g'ri imzo 401 | `payment.service.ts:82-84` |
| Xato javoblari | Production'da stack chiqmaydi, umumiy 500 | `error.middleware.ts:62-69` |
| JWT sir | Production'da kamida 32 belgi majburiy | `config/env.ts:13-18` |

Yangi yuqori ishonchli zaiflik topilmadi. TEKSHIRILMADI: to'lov provayderlarining imzo algoritmi tafsiloti, parolni tiklash tokenining muddati/bir martaligi, jonli production.
