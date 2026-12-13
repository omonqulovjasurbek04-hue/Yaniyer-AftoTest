# Yangiyer Avtotest — bajariladigan ishlar rejasi

Bu fayl loyiha bo‘yicha keyingi ishlarni ketma-ket bajarish uchun tuzilgan. Har bir bosqichdan keyin natijani tekshirmasdan keyingi bosqichga o‘tilmasin.

## Holat

| Bosqich | Holat | Izoh |
|---|---|---|
| 1 — Ishchi daraxt va dependency | [✔] Bajarilgan | Clean install, typecheck, frontend build, security testlar, backend/frontend audit bajarildi. |
| 2 — Render konfiguratsiyasi | [✔] Tekshirildi | YAML, `/api` rewrite, `main` branch, live service va health/database readiness dashboard orqali tasdiqlandi. Tekshiruvda live `QUESTION_HLS_SECRET` va `REDIS_URL` topilmagani aniqlandi; ular keyingi tuzatish sifatida qolmoqda. |
| 3 — HLS paketlarini tayyorlash | [✔] Bajarilgan | `Data/hls` mavjud: 20 katalog, 20 master playlist, 80 variant playlist, 2519 segment va 0 `key.bin`; har bir katalogda 1080p/720p/480p/360p mavjud. Production secret bilan moslik hali tasdiqlanmadi. |
| 4 — Private media storage | [x] Bajarilmagan | Storage/dashboard credentiallari va private bucket tasdig‘i yo‘q. |
| 5 — HLS authorization va entitlement | [x] Qisman | Server-side HLS tekshiruvlari mavjud; DB integration va refund/revoke live testlar bajarilmagan. |
| 6 — Local security testlar | [✔] Bajarilgan | Mavjud HLS/media unit va security testlari lokal ishga tushirildi. |
| 7 — Build, dependency va CI | [x] Qisman | `.github/workflows/checks.yml` qo‘shildi: backend/frontend typecheck, lint, build, audit, HLS testlar va tracked-secret scan. GitHub’da workflow hali ishga tushirib tasdiqlanmadi. |
| 8 — Deploydan oldingi tasdiq | [✔] No-go hisobot tayyor | Quyidagi checklist bo‘yicha qaror: **NO-GO**. Owner tasdig‘i va production credentiallari, private storage, entitlement/revoke tekshiruvi yetishmaydi. |
| 9 — Production deploy | [x] Bajarilmagan | Tasdiqlangan production deploy va credentiallar yo‘q. |
| 10 — Hujjatlarni yangilash | [x] Qisman | `Task.md` va `Javob.md` yangilandi; README va barcha security/deployment hujjatlari yakuniy live holatga moslab tugallanmagan. |

## 2026-12-08 — Qolgan ishlar va deploy qarori

**Qaror: NO-GO.** 9-bosqichni hozir production’ga chiqarish qabul mezonlariga javob bermaydi. Quyidagi holatlar kod va oldingi dashboard tekshiruviga asoslangan; live secret qiymatlari ko‘rilmadi va yozilmadi.

| Tekshiruv | Holat | Mas’ul va keyingi qadam |
|---|---|---|
| Private HLS storage | Pending | Infra egasi private bucket, public access block va anonymous `GET` rad etilishini tasdiqlaydi. `questionHls.routes.ts` HLS’ni hozir `Data/hls` diskidan o‘qiydi; S3 media driver borligi HLS route’ni S3’ga ulamaydi. |
| Production HLS secret va paket mosligi | Pending | Infra egasi `QUESTION_HLS_SECRET`ni secret manager/Render’da barqaror sozlaydi; paketlash egasi HLS paketlari shu secret bilan yaratilganini qiymatni oshkor qilmasdan tekshiradi. |
| Authorization va revoke | Pending | Backend egasi `/:id/access` va har bir playlist/segment/key so‘rovini serverdagi entitlement, active session va account status bilan bog‘laydi; refund, revoke, logout-all va deactivate integration testlarini o‘tkazadi. Hozir route grantda `authMiddleware`dan keyin alohida entitlement tekshirmaydi. |
| CI required checks | Pending | Repo egasi `.github/workflows/checks.yml`ni GitHub’da ishga tushirib, natijani va branch protection required checks’ni tasdiqlaydi. Lokal faylning mavjudligi CI o‘tganini anglatmaydi. |
| Migration va backup | Not tested | DB egasi backward-compatible migration, backup joyi, oxirgi muvaffaqiyatli backup va restore sinovini tekshiradi. |
| Environment va health | Partial | Render’da live health/database readiness oldin tekshirilgan; infra egasi `QUESTION_HLS_SECRET`, `REDIS_URL`, storage credentiallari va origin sozlamalarini qayta tekshiradi. |
| Live playback va cookie | Not tested | Test egasi login qilingan account bilan HLS, guest, expired/wrong-user cookie, revoke va browser cookie atributlarini staging’da tekshiradi. |
| Rollback | Pending | Release egasi avvalgi Render deployment ID, DB restore nuqtasi va media versiyasini yozib, rollback vakolatini belgilaydi. |
| Owner tasdig‘i | Pending | Yuqoridagi dalillar yig‘ilgach release egasi production deploy uchun aniq ruxsat beradi. |

**Operator ketma-ketligi:** private bucket va HLS delivery integratsiyasini staging’da sinash; entitlement/revoke testlarini o‘tkazish; CI va backup/restore dalillarini olish; environment va HLS secret mosligini tekshirish; owner go qaroridan keyin backend, migration, frontend va media versiyasini chiqarish; har qadamda `/api/health/live` va authenticated/unauthorized playbackni tekshirish. Muammo bo‘lsa yangi deployni to‘xtatish, avvalgi deploymentga qaytish va DB rollbackni faqat mos backup/migration rejasi bo‘yicha bajarish. HLS AES-128 DRM emas.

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

