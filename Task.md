# Yangiyer Avtotest — bajariladigan ishlar rejasi

## 15 dekabr — web va mobil kontent auditi

Qaror: barcha biletlar internet bilan ishlaydi. Bilet 1 uchun bepul video siyosati saqlanadi.

| Holat | Vazifa va dalil |
|---|---|
| [✔] | Web savollar bankining statik importini va qdata offline nusxasini olib tashlash. Frontend build o‘tdi; 18 ta namunaviy savol yozuvi yig‘ilgan JS fayllarida topilmadi. |
| [✔] | Yopiq dars segmenti, poster va S3 imzolagan media javobiga private, no-store qo‘llash. media.hls va s3-storage regressiya testlari o‘tdi. |
| [✔] | Bilet 1, premium tarif, HLS paketlash, rasm dekodlash va boshqa talabaning natijasini rad etish uchun lokal testlar. Birinchi ishga tushirishda 30 PASS, DB talab qiluvchi 10 test skip. |
| [✔] | Alohida PostgreSQL 16 da migratsiyalar va exam, media.access, media.hls, media.direct, s3-storage testlari: 22 PASS, 0 skip. Bu natijalar oldingi sinovlar bilan qisman kesishadi. |
| [✔] | Web biletining tanlangan variantini backend baholaydi. Ochiq katalog faqat navigatsiya metama’lumotini beradi; autentifikatsiyalangan klient bir savol matni va variantlarini oladi. Baholash javobi faqat correct boolean. To‘liq bank GET/PUT tests:manage ruxsati bilan himoyalangan. onlineTicket va avtotestQuestionBank: 7 PASS. |
| [✔] | Mobil Capacitor yig‘ilishi web bilan bir xil server baholash klientini oladi. Android sync muvaffaqiyatli. Web dist va Android public aktivlarining har biri 1 311 ta manba yozuviga solishtirildi: to‘liq savol yozuvlari va offline questions.js/json aniqlanmadi. |
| [x] | Savol rasmlarini ochiq demo va yopiq materiallarga ajratish. Hozir app.ts umumiy rasmlarni statik yoki CDN orqali beradi. Yopiq rasm/PDF va preview huquqlarini ikki hisob bilan brauzerda sinash. |
| [x] | Offline–online o‘tish, akkaunt almashish, progress va media cache’ni haqiqiy brauzer va Android release’da tekshirish. |
| [x] | Production bucket ACL, eski storage credential bekor qilingani, real DRM, backup tiklanishi va deploy qilingan commitni tasdiqlash. |

Bu fayl loyiha bo‘yicha keyingi ishlarni ketma-ket bajarish uchun tuzilgan. Har bir bosqichdan keyin natijani tekshirmasdan keyingi bosqichga o‘tilmasin.

## Holat (2026-12-15 yangilangan)

Belgilar: [✔] tasdiqlangan, [~] qisman, [x] bajarilmagan. Secret qiymatlari ko‘rilmadi va yozilmadi; mosliklar faqat SHA-256 hash prefikslari bilan solishtirildi.

| Bosqich | Holat | Dalil / izoh |
|---|---|---|
| 1 — Ishchi daraxt va dependency | [✔] | Toza worktree’da Backend/Frontend `npm ci`, `prisma generate`, `tsc`, `vite build` o‘tdi. Production audit: 0. Backend’da 6 ta faqat dev zaiflik qoldi (vitest zanjiri; tuzatish vitest 5 ni talab qiladi, ERESOLVE). |
| 2 — Render konfiguratsiyasi | [✔] | `QUESTION_HLS_SECRET` va `MEDIA_SIGNING_SECRET` Render’da sozlandi va lokal paketlash secreti bilan moslandi (2026-12-13, “Environment updated” → 11:00 PM deploy Live, commit 4e8a344). `REDIS_URL` qayta tekshirilmadi. |
| 3 — HLS paketlarini tayyorlash | [✔] | 20 ta klip × 1080p/720p/480p/360p. Production `seg_0.ts` (1_1/360p) hash’i lokal paket bilan bir xil; lokal kalit bilan decrypt muvaffaqiyatli. Paketlarda `key.bin` yo‘q (kalit serverda derive qilinadi). |
| 4 — Private media storage | [✔] | Neon Object Storage bucket, `STORAGE_DRIVER=s3`, kalitlar `question/<id>/<file>`. 2026-12-15: bucket ro‘yxati va `question/1_1/master.m3u8` ga anonim so‘rov → 403. Production `STORAGE_DRIVER=local` ni rad etadi. |
| 5 — HLS authorization va entitlement | [~] | Grant’da server-side tekshiruv bor (`Backend/src/routes/questionHls.routes.ts:174`: bepul klip yoki `canWatchQuestionVideos`), revoke va shubhali so‘rovlar bloklanadi (`:240-252`). Refund/revoke/logout-all/deactivate live integration testlari bajarilmagan. |
| 6 — Local security testlar | [~] | vitest: 253 passed, 259 skipped (DB integration testlari ishga tushirilmagan). |
| 7 — Build, dependency va CI | [~] | `.github/workflows/checks.yml` PR’da ishlagan. `main` dagi oxirgi run natijasi tekshirilmadi. Branch protection private GitHub Free repoda majburiy emas. |
| 8 — Deploydan oldingi tasdiq | [~] | Deploy amalda bajarilgan, lekin backup/restore va rollback rejasi yozilmagan. |
| 9 — Production deploy | [~] | API va frontend Live (4e8a344), `/api/health/live` 200. Login qilingan sessiyada 1_1 video yuklanadi (playlist/key/segment 200, `readyState` 4, xato yo‘q); to‘liq ijro oxirigacha kuzatilmagan. Cookie’siz `seg_0.ts` va `key.bin` → 403 (2026-12-15). Guest, expired/boshqa user cookie va cookie atributlari (`HttpOnly`, `Secure`, `SameSite`) tekshirilmadi. |
| 10 — Hujjatlarni yangilash | [~] | `Task.md` yangilandi. README va boshqa hujjatlar yakuniy holatga moslanmagan. |

## Qolgan ishlar (2026-12-15)

| Ish | Holat | Keyingi qadam |
|---|---|---|
| Neon S3 access key rotatsiyasi | Pending | Kalit chatga tushgan; yangi kalit yaratib Render va `Backend/.env` ga egasi o‘zi qo‘yadi. |
| DB ko‘chirish (Neon us-east-2 → `avtotest-frankfurt`) | Not done | Backup olish, ma’lumotni ko‘chirish, restore sinovi, keyin `DATABASE_URL` ni almashtirish. |
| Backup / restore / rollback | Not tested | Avvalgi Render deployment ID, DB restore nuqtasi va media versiyasini yozib qo‘yish. |
| Authorization live testlari | Not tested | Guest, expired, tampered, boshqa user cookie, refund/revoke/logout-all. |
| Cookie atributlari | Not tested | Brauzerda grant cookie’ning `HttpOnly`, `Secure`, `SameSite` va path’ini tekshirish. |
| `REDIS_URL` | Not checked | Render env’da mavjudligini tekshirish. |
| CI va branch protection | Partial | `main` dagi run natijasi; protection uchun Pro yoki public repo kerak. |
| Dev zaifliklar (vitest zanjiri) | Open | vitest 5 ga o‘tishni alohida sinash. |
| Rad etilgan yangilanishlar | Deferred | video.js 10 (`VJS8_LEGACY_INIT`), Express 5 (tsc/test xatolari), Capacitor 9 (tekshirib bo‘lmadi). |
| Hujjatlar, legal draftlar, Android build | Open | Alohida vazifalar. |

HLS AES-128 DRM emas: ruxsatli foydalanuvchi segment yoki kalitni saqlab qolishi mumkin.

## Umumiy qoidalar

- Production deploy, secret, database migration va storage o‘zgarishlari oldidan alohida tasdiq olinadi.
- Secretlar chatga, logga, commitga yoki README’ga yozilmaydi.
- `git reset --hard`, `git checkout -- .` va foydalanuvchi o‘zgarishlarini o‘chiruvchi buyruqlar ishlatilmaydi.
- F12/DevTools bloklash, `disable-devtool`, `debugger` tuzoqlari va frontenddagi soxta himoyalar qo‘shilmaydi.
- Har bir bosqichda bajarilgan buyruqlar, natija, qolgan xavf va keyingi qadam yozib boriladi.
- HLS AES-128 DRM emasligini hisobga olish kerak: authorized foydalanuvchi segment yoki kalitni saqlab qolishi mumkin.

## 1-bosqich — Ishchi daraxt va dependency holatini tekshirish

Vazifalar:

- Git branch, remote va uncommitted fayllarni tekshirish.
- Backend va Frontend dependency’larini lockfile asosida o‘rnatish.
- Typecheck, frontend build va security testlarni ishga tushirish.
- `npm audit` natijasini ko‘rib chiqish.

Tayyor prompt:

> Repo’ni read-only audit qil. Avval `git status`, branch, remote va lockfile’larni tekshir. Keyin Backend va Frontend dependency’larini xavfsiz tarzda o‘rnatib, `npm run typecheck`, `npm run build`, mavjud security testlar va `npm audit`ni ishga tushir. Hech qanday production deploy yoki destructive buyruq bajarma. Har bir buyruq va natijani yoz. Critical yoki high muammo bo‘lsa, dependency’ni majburan yangilama; avval ta’siri va mosligini tushuntir.

Qabul qilish mezoni:

- Working tree’dagi mavjud foydalanuvchi o‘zgarishlari saqlangan.
- Backend typecheck muvaffaqiyatli.
- Frontend build muvaffaqiyatli.
- Test va audit natijalari yozib qo‘yilgan.

## 2-bosqich — Render konfiguratsiyasini tekshirish

Vazifalar:

- `deploy/render.yaml` sintaksisini tekshirish.
- Frontend `VITE_API_URL=/api` ishlatayotganini tekshirish.
- `/api/*` rewrite backend service’ga yo‘naltirilganini tekshirish.
- `QUESTION_HLS_SECRET` Render environment’da borligini tasdiqlash.
- `CLIENT_URL`, `PUBLIC_API_ORIGIN`, `TRUST_PROXY_HOPS` qiymatlarini live service bilan solishtirish.

Tayyor prompt:

> Render konfiguratsiyasini read-only tekshir. `deploy/render.yaml`dagi frontend rewrite, backend service, branch, health check, `CLIENT_URL`, `PUBLIC_API_ORIGIN`, `TRUST_PROXY_HOPS`, `VITE_API_URL` va `QUESTION_HLS_SECRET` sozlamalarini tekshir. Dashboard credential yoki production access bo‘lmasa, taxmin qilma va qaysi ma’lumot kerakligini aniq yoz. O‘zgartirish kiritishdan oldin diff ko‘rsat.

Qabul qilish mezoni:

- Frontend `/api` orqali same-origin ishlaydi.
- HLS secret deploylar orasida o‘zgarmaydi.
- API health route va rewrite manzili mos.

## 3-bosqich — HLS paketlarini tayyorlash

Vazifalar:

- Barcha kerakli MP4 source fayllarni aniqlash.
- Production secretni source code yoki logga chiqarmasdan ishlatish.
- HLS paketlarini production secret bilan yaratish.
- `master.m3u8`, variant playlistlar, segmentlar mavjudligini tekshirish.
- `key.bin` fayllari diskda saqlanmasligini tekshirish.

Tayyor prompt:

> HLS paketlashni lokal yoki staging muhitida bajargin. Production secretni hech qachon chatga yoki logga chiqarma. `QUESTION_HLS_SECRET` environment orqali berilsin. `npm run media:encrypt-questions -- --force` bajarilgandan keyin 20 ta question video katalogi, master playlistlar, variant playlistlar va segmentlar mavjudligini tekshir. `key.bin` fayllari doimiy storage’da qolmaganini tekshir. HLS AES-128 ekanini va DRM emasligini yakuniy hisobotda ko‘rsat.

Qabul qilish mezoni:

- Kerakli barcha HLS paketlar yaratilgan.
- Playlist path’lari backend kutayotgan formatga mos.
- Key fayllari source repository yoki doimiy public katalogga tushmagan.

## 4-bosqich — Private media storage

Vazifalar:

- Private S3/R2/Neon Object Storage bucket tayyorlash.
- Public listing va anonymous read’ni o‘chirish.
- HLS paketlarini private storage’ga yuklash.
- Backend signed/private delivery sozlamalarini tekshirish.
- Origin URL bevosita ochilmasligini tekshirish.

Tayyor prompt:

> HLS media uchun private object storage’ni sozlash rejasini tuz va faqat tasdiqdan keyin o‘zgartirish kirit. Bucket public listing yoki anonymous read bermasin. Storage credentiallarini hech qachon chiqarmagin. Backend `STORAGE_DRIVER`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, access key va secret konfiguratsiyasini tekshir. Origin URL anonim so‘rovda rad etilishini tasdiqlovchi xavfsiz test yoz.

Qabul qilish mezoni:

- Storage public emas.
- Backend faqat authorizationdan keyin media beradi.
- Origin URL bilan bevosita media olish mumkin emas.

## 5-bosqich — HLS authorization va entitlement

Vazifalar:

- `/api/content/hls/:id/access` server-side authorizationini tekshirish.
- Foydalanuvchi sessiyasi, account statusi va enrollment/tarif huquqini bog‘lash.
- Bepul video va pullik videolar siyosatini aniq belgilash.
- Refund/revoke/deactivate holatlarida keyingi media so‘rovlarini rad etish.
- Boshqa foydalanuvchi cookie’si, muddati tugagan cookie va boshqa asset ID testlarini qo‘shish.

Tayyor prompt:

> HLS playback authorizationni audit qil. Client yuborgan tarif yoki `isPaid` qiymatiga ishonma. Har bir playback grantda server-side user, active session, account status, course enrollment yoki tarif huquqini tekshir. Bepul bilet/video siyosatini mavjud business rule bilan moslashtir. Refund, revoke, logout-all, deactivated user, expired cookie, tampered cookie, wrong user va wrong asset testlarini yoz. Mapping aniq bo‘lmasa, taxmin qilma — avval mavjud Prisma model va entitlement oqimini ko‘rsat.

Qabul qilish mezoni:

- Ruxsat faqat serverda beriladi.
- Pullik kontent guest yoki enrollment’siz userga berilmaydi.
- Sessiya bekor qilingach keyingi playlist/segment/key so‘rovi rad etiladi.

## 6-bosqich — Local security testlar

Tayyor prompt:

> HLS va media security testlarini lokal muhitda ishga tushir. Quyidagilarni alohida tekshir: cookie’siz request, expired cookie, tampered cookie, wrong asset cookie, boshqa user cookie’si, cross-site `Sec-Fetch-Site`, playlist, variant playlist, segment, AES key, MP4 Range va logout/revoke’dan keyingi request. Har bir test uchun expected status va real statusni yoz. Production endpointga hujum yoki stress-test qilma.

Qabul qilish mezoni:

- Unauthorized media requestlar 401/403/404 bilan rad etiladi.
- Authorized user playlist, segment, key va MP4 playbackni oladi.
- Cookie URL query yoki path ichida tokenni oshkor qilmaydi.
- Loglarda secret va to‘liq token chiqmaydi.

## 7-bosqich — Build, dependency va CI

Tayyor prompt:

> Release oldidan Backend va Frontend uchun clean install, typecheck, build, unit/integration test va native package auditni bajar. `npm audit fix --force` ishlatma. Critical/high dependency topilsa, reachable yoki faqat development ekanini ajrat. `.env`, key material, token, HLS secret va storage credentiallar staged diffga tushmaganini tekshir. CI’da security testlar va build required check bo‘lishini tavsiya qil.

Qabul qilish mezoni:

- Clean install reproducible.
- Buildlar muvaffaqiyatli.
- Security testlar muvaffaqiyatli.
- Secret scanning toza.
- Audit istisnolari hujjatlashtirilgan.

## 8-bosqich — Production deploydan oldingi tasdiq

Tayyor prompt:

> Production deploydan oldin faqat checklist va risk hisobotini tayyorla. Deploy qilma. Tekshir: migration backward-compatible, backup mavjud, rollback rejasi bor, HLS paketlar production secret bilan mos, private storage tayyor, environment qiymatlari to‘liq, health check ishlaydi, cookie policy mos va live test account mavjud. Yetishmayotgan credential yoki owner tasdig‘ini aniq sanab ber.

Qabul qilish mezoni:

- Deploy uchun aniq go/no-go qaror mavjud.
- Qolgan barcha risklar egasi va keyingi qadami bilan yozilgan.

## 9-bosqich — Production deploy va verification

Bu bosqich faqat owner tasdig‘i va kerakli credentiallar mavjud bo‘lganda bajariladi.

Tayyor prompt:

> Tasdiqlangan production deployni bosqichma-bosqich bajargin. Avval backup va mavjud deployment holatini tekshir. Keyin backend, database migration, frontend va HLS storage deploy qil. Har bir bosqichdan keyin health checkni tekshir. Login qilingan test account bilan video ochilishini tekshir. Incognito/cookie’siz, muddati tugagan va boshqa user cookie’si bilan 403/404 qaytishini tekshir. Network URL’da bearer/token ko‘rinmasin. Production secretni outputga chiqarmagin. Muammo bo‘lsa rollbackni faqat tasdiqdan keyin bajargin.

Qabul qilish mezoni:

- `/api/health/live` muvaffaqiyatli.
- Authenticated HLS playback ishlaydi.
- Unauthorized playback ishlamaydi.
- Cookie `HttpOnly`, `Secure`, `SameSite=Strict` va asset-scoped.
- Rollback rejasi tasdiqlangan.

## 10-bosqich — Hujjatlarni yangilash

Tayyor prompt:

> Yakuniy holatga mos ravishda README, `docs/struktura.md`, `docs/TALABLAR.md`, `docs/VIDEO-URL-HIMOYA.md`, `docs/kamchilik.md` va security hujjatlarini yangila. Eski production URL, branch, test natijasi yoki “tayyor” degan da’volarni tekshirmasdan qoldirma. Har bir hujjatda verified, pending va not tested holatlarini ajrat. Secretlarni yozma.

Qabul qilish mezoni:

- Hujjatlar amaldagi kod va deployment bilan mos.
- Eski yoki tasdiqlanmagan ma’lumotlar belgilangan.
- Keyingi operator uchun ishga tushirish va rollback ko‘rsatmasi mavjud.

## Yakuniy hisobot formati

Har bir ish yakunida quyidagilar yozilsin:

1. Bajarilgan ishlar.
2. O‘zgargan fayllar.
3. Bajarilgan buyruqlar.
4. Test natijalari.
5. Production’da tekshirilmagan narsalar.
6. Qolgan xavflar.
7. Keyingi bosqich.

