# Yangiyer Avtotest — bajarilmagan tasklar

Kod ko‘rigi: 2026-12-06. Bu hujjat ochiq ishlarni saqlaydi; butun loyiha xavfsizligi sertifikati emas. Production holati bu ko‘rikda qayta tekshirilmadi.

## P1 — video player va yuklanish

- [ ] 1_15.mp4 dekodlanishini tekshirish va yaroqli bo‘lsa unavailableVideos cheklovini olib tashlash. Jami 20 video saqlanadi.
- [ ] Video.js bilan real desktop/mobil playback, token yangilanishi va xatodan qayta urinishni brauzerda tekshirish; sessionStorage taqiqlanganda watermark identifikatori sahifani yiqitmasin.
- [ ] AGENTS.md bilan DevTools bloklash ziddiyatini bartaraf etish. Oyna o‘lchami noto‘g‘ri aniqlashi mumkin; klaviatura/accessibility va video ishlashi uchun regressiya testi kerak.
- [ ] HLS video ijrosini ishlab turgan serverda tekshirish; `Data/hls` 1.22 GB lokal va Git’da kuzatilmagan. Paketlarni server media storagega joylash va backend root yo‘lini moslash kerak.

## P1 — media va ruxsatlar

- [ ] Repo private qilinganidan keyin `Data/videos/1_1.mp4` anonim raw URL `404` qaytardi. MP4/HLS fayllar hali Git tarixida; ularni yopiq media storage'ga ko‘chirish va tarixni qayta yozish bo‘yicha alohida reja qilish qoldi. Oldin tarqalgan nusxalarni qaytarib bo‘lmaydi.
- [ ] Savol HLS uchun AES-128 paketlash kodi va sessiyaga bog‘langan kalit endpointi testdan o‘tdi; 46 ta lokal variant playlistidan faqat `1_1` dagi bittasida AES belgisi topildi. Qolgan paketlarni production kalitiga mos shifrlash, yopiq storage'ga joylash va playbackni tekshirish qoldi. Kalitni olgan foydalanuvchi uni nusxalay oladi.
- [ ] HLS savol videolari uchun backendda tarif/ruxsatni tekshirish. Hozir `/api/content/hls/:id/access` faqat loginni tekshiradi; frontenddagi `L.hasVideo()` pullik kontent himoyasi emas. Bilet 1 va pullik biletlar siyosatini serverdagi mavjud entitlement bilan bog‘lash, ruxsatsiz, boshqa user, muddati tugagan va bekor qilingan sessiya testlarini qo‘shish.
- [ ] Frontend/src/lib/api.js fetchWithAuth ixtiyoriy URLga bearer token qo‘shadi. questions.js tashqi fallback URL ham beradi. Tokenni faqat ishonchli API origin/pathga yuborish, tashqi CDN so‘rovida Authorization bo‘lmasligini tekshirish.
- [ ] AES-128 packaging va protected key endpoint yaratish. Backend/src/lib/media/keys.ts hozir key fayllarini tan olmaydi. Manifest/segment/key uchun anonymous, wrong-asset, expired, revoked va cache isolation testlari kerak.
- [ ] Data/hls ichida 20 master.m3u8 mavjud; “konvertatsiya umuman yo‘q” bandi eskirgan. Har paket segmentlari, davomiyligi, dekodlanishi va sifatlarini tekshirish, private storagega import va server ruxsatini tasdiqlash. Fayl mavjudligi playback ishlashini isbotlamaydi.
- [ ] 1280p balandlikmi yoki 1280x720 kenglikmi — sifat nomini aniqlashtirish. Manba sifatidan yuqori soxta variantlarni yaratmaslik.
- [ ] Rasmlarni public exam va private course guruhiga ajratish; private original, preview va imzolangan access uchun ruxsat testlari. CORS/Referer mustaqil authorization emas.

## P1 — chiqarish va sinov

- [ ] Repo private qilingach Render GitHub integratsiyasi yangi commitni olishini qayta deploy bilan tekshirish. Joriy frontend va API 200 qaytardi, ammo boshqaruv sahifasi javob bermagani uchun yangi deploy sinovi yakunlanmadi.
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
