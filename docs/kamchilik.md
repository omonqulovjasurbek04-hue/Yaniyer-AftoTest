# Yangiyer Avtotest — bajarilmagan tasklar

Kod ko‘rigi: 2026-12-06. Bu hujjat ochiq ishlarni saqlaydi; butun loyiha xavfsizligi sertifikati emas. Production holati bu ko‘rikda qayta tekshirilmadi.

## P1 — video player va yuklanish

- [ ] 1_15.mp4 dekodlanishini tekshirish va yaroqli bo‘lsa unavailableVideos cheklovini olib tashlash. Jami 20 video saqlanadi.
- [ ] Video.js bilan real desktop/mobil playback, token yangilanishi va xatodan qayta urinishni brauzerda tekshirish. Masked watermark (ID + playback marker) qo‘shildi va storage’ga bog‘liq emas; real brauzer sinovi qoldi.
- [ ] AGENTS.md bilan DevTools bloklash ziddiyatini bartaraf etish. Oyna o‘lchami noto‘g‘ri aniqlashi mumkin; klaviatura/accessibility va video ishlashi uchun regressiya testi kerak.
- [ ] HLS video ijrosini ishlab turgan serverda tekshirish; `Data/hls` 1.22 GB lokal va Git’da kuzatilmagan. Paketlarni server media storagega joylash va backend root yo‘lini moslash kerak.

## P1 — media va ruxsatlar

- [ ] Repo private qilinganidan keyin `Data/videos/1_1.mp4` anonim raw URL `404` qaytardi. MP4/HLS fayllar hali Git tarixida; ularni yopiq media storage'ga ko‘chirish va tarixni qayta yozish bo‘yicha alohida reja qilish qoldi. Oldin tarqalgan nusxalarni qaytarib bo‘lmaydi.
- [ ] Savol HLS uchun AES-128 paketlash va sessiyaga bog‘langan kalit endpointi testdan o‘tdi. 2026-12-06 da 20 ta lokal paket qayta shifrlandi (46 variant, 20/20 kalit bilan deshifrlandi). Qolgan: production kalitiga mos qayta paketlash, yopiq storage'ga joylash va live playback. Kalitni olgan foydalanuvchi uni nusxalay oladi.
- [ ] HLS savol videolari uchun backendda tarif/ruxsatni tekshirish. Hozir `/api/content/hls/:id/access` faqat loginni tekshiradi; frontenddagi `L.hasVideo()` pullik kontent himoyasi emas. Bilet 1 va pullik biletlar siyosatini serverdagi mavjud entitlement bilan bog‘lash, ruxsatsiz, boshqa user, muddati tugagan va bekor qilingan sessiya testlarini qo‘shish.
- [ ] AES-128 packaging va protected key endpoint joriy etildi: `keys.ts` `key.bin`ni qabul qiladi, `packageQuestionHls` kalitni vaqtincha yaratib o‘chiradi, `/play/:token/*/key.bin` cookie, session va playlistni tekshirib 16 bayt qaytaradi. Anonymous, wrong-session, expired, path-traversal va cache testlari `publicVideos.test.ts`da; revoked sessiyaning eski granti TTL tugaguncha ishlashi mumkin.
- [ ] Data/hls ichida 20 master.m3u8 va AES-128 bilan shifrlangan segmentlar mavjud; 20/20 paketning birinchi segmenti hosil qilingan kalit bilan deshifrlandi. Private storage'ga import, production secret bilan qayta paketlash va real brauzer playbackini tasdiqlash qoldi. Fayl mavjudligi playback ishlashini isbotlamaydi.
- [ ] 1280p balandlikmi yoki 1280x720 kenglikmi — sifat nomini aniqlashtirish. Manba sifatidan yuqori soxta variantlarni yaratmaslik.
- [ ] Rasmlarni public exam va private course guruhiga ajratish; private original, preview va imzolangan access uchun ruxsat testlari. CORS/Referer mustaqil authorization emas.

## P1 — chiqarish va sinov

- [ ] Repo private qilingach Render yangi commitni olishda "unable to access your GitHub repository" xatosini berdi. Render hisobidagi Git deployment credential `omonovjasur02-ops`, repo egasi `omonqulovjasurbek04-hue`; shu repo uchun Render credentialini ulash yoki ruxsatni sozlash, keyin frontend/backend deploy va live playbackni tekshirish qoldi.
- [ ] Token URLdan olib tashlangan cookie-scoped savol video yo‘lini Renderda chiqarib, desktop/mobil playerda HLS, MP4 Range, 20 ta video hisoblagichi va muddati tugagan cookie bilan sinash. Lokal backend testlari o‘tgan; live holat hali eski tokenli URLdan foydalanadi.
- [ ] Render repository/branch, live URL va commitni qayta tasdiqlash. Avvalgi chatda turli Render manzillari aralashtirilgan. /playerjs.js 200, haqiqiy JS MIME va playbackni tekshirish; oldingi 404 natijasini bugungi fakt deb qabul qilmaslik.
- [ ] PostgreSQL integratsion testlarni ajratilgan bazada ishga tushirish: oldingi media sinovlarida 10 test skip bo‘lgan.
- [ ] Dependency advisorylarni qayta tekshirish va ta’sirini baholash. Oldingi audit React Router, Zod, glob/minimatch haqida ogohlantirgan; joriy exploit mavjudligi tasdiqlanmagan.
- [ ] .github/workflows/checks.yml ni GitHub’da ishlatish, secret scan va required checks qo‘shish. Render failed checks holatida deploy qilmasligini tekshirish.

## P2 — akkaunt va ma’lumotni tiklash

- [ ] Mehmon sessiyasi → login/parolga upgrade → haqiqiy tasdiqlangan kurs to‘lovi → studentNumber oqimini ajratilgan PostgreSQL va payment sandboxda integratsion tekshirish. Lokal mock testlar o‘tgan, `TEST_DATABASE_URL` bo‘lmagani uchun DB testlari skip bo‘lgan; production to‘loviga tegilmagan.
- [ ] Legacy Apps Script hash migratsiyasini staging va haqiqiy Sheets’da yakunlash, eski plaintext qatorlar qolmaganini tekshirish. Kodda PBKDF2, secret redaction va login lock bor; 7 lokal test o‘tgan. Live deployment, token expiry/revocation va admin secret rotation holati hali tasdiqlanmagan.
- [ ] Eski Google Sheets hisoblarini Express/PostgreSQL akkauntlariga ko‘chirish, ID/enrollment/progress moslashuvi va rollback. Web va yangi Mobile umumiy API ishlatadi; oldingi “umuman ulanmagan” xulosasi eskirgan.
- [ ] Backupni alohida saqlash, retention, encryption, muvaffaqiyatsizlik alerti va staging restore mashqini tekshirish. deploy/backup.sh atomik yozadi, ammo bu real tiklashni isbotlamaydi. deploy/restore.sh uchun xatoda to‘xtash va tranzaksiya strategiyasini sinash.
- [ ] Offline progress, quota xatosi va bir necha qurilma nizosini sinash; foydalanuvchiga yuborilmagan natijalar holatini ko‘rsatish.

## P2 — hujjat va yakuniy tekshiruv

- [ ] docs/TALABLAR.md, Data/README.md, deploy manzillari va docs/website-protection-skills-v2/kamchilik.md eski nusxasini yagona manbaga moslash.
- [ ] Playerni desktop/mobil, klaviatura, network uzilishi, ruxsat muddati tugashi va sifat almashtirish bilan amalda tekshirish.
- [ ] HLS AES kaliti authorized playerga yetkaziladi; frontendga kalitni hardcode qilmaslik. AES DRM emas va ekran yozuvini to‘liq to‘xtatmaydi.
