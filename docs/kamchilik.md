# Yangiyer Avtotest — kamchiliklar ro'yxati

Tahlil sanasi: 2026-12-02. Har bir band jiddiylik darajasi va joyi bilan ko'rsatilgan.

**Belgilar:** 🔴 kritik (ishlashiga to'sqinlik) · 🟠 muhim (xato/noto'g'ri natija) · 🟡 o'rtacha (texnik qarz) · ⚪ kichik

---

## 1. 🔴 Kritik

### 1.1. `deploy/` bu repo bilan mos emas — deploy ishlamaydi
- `deploy/Dockerfile.web:5-11` `frontend/package.json`, `frontend/package-lock.json` va `npm run build` (Vite/React) kutadi. Repodagi `Frontend/` esa **oddiy statik HTML/CSS/JS**, `package.json` ham, `vite.config.ts` ham yo'q.
- `deploy/Dockerfile.api:4,8` va `Dockerfile.web` kichik harfli `backend/` / `frontend/` yo'llarini ishlatadi, repo papkalari esa `Backend/` / `Frontend/`. Linux (Docker) fayl tizimi registrga sezgir → `COPY` xato beradi.
- `deploy/render.yaml` "React build" va `docs/DEPLOY_FREE.md` ga tayanadi — bu fayl repoda yo'q.
- Natija: `deploy/` butunlay boshqa (React) loyihadan qolgan; hozirgi loyihani deploy qilib bo'lmaydi.

### 1.2. Web saytda video ishlamaydi
- `Frontend/js/data.js` video yo'llarini `../Data/videos/...` ga qaratadi, lekin `Data/videos/` **bo'sh** (31 GB video repoga kirmagan).
- Server manzili (`videoBase`) faqat Mobile'da sozlangan; web uchun umumiy video CDN yo'q.
- Natija: xato javobdan keyin video o'rniga rasm ko'rsatiladi.

### 1.3. Backend, Frontend va Mobile bir-biriga ulanmagan
- `Backend/` — to'liq LMS API (auth, kurslar, testlar, to'lov, guruhlar, media, CMS).
- `Frontend/` — ma'lumotlari `localStorage`da, backendga umuman murojaat qilmaydi.
- `Mobile/` — litsenziya Google Apps Script + Google Sheets orqali.
- Uchta alohida tizim; kod, savollar va foydalanuvchi ma'lumotlari takrorlanadi. Backend amalda ishlatilmaydi.

### 1.4. CI/CD yo'q, lekin deploy unga tayanadi
- `.github/` papkasi va workflow yo'q.
- `deploy/render.yaml` `autoDeployTrigger: checksPass` (GitHub CI o'tishini kutadi) va `deploy/deploy.sh` CI image push'iga mo'ljallangan.
- Natija: avtomatik deploy ishga tushmaydi; testlar/lint ham avtomatik tekshirilmaydi.

### 1.5. Hujjat va kirish nuqtasi yo'q
- `README.md` faqat `# Android` (1 qator). Loyihani noldan ishga tushirish yo'riqnomasi, arxitektura tavsifi, litsenziya yo'q.
- `docs/TALABLAR.md` Backend va deploy'ni "bu hujjatga kirmaydi" deydi, holbuki ular reponing katta qismi.

---

## 2. 🟠 Muhim (xato yoki noto'g'ri ma'lumot)

### 2.1. Tarif narxi noto'g'ri
- `Mobile/www/js/config.js:32` — `oddiy` tarif narxi **`50000`**.
- `docs/TALABLAR.md:73` va biznes talabida — **`500 000` so'm**.
- Natija: ilovada "Sotib olish" ekranida 10 barobar kam narx ko'rsatiladi.

### 2.2. Ishlatilmaydigan o'lik fayl — ✅ tuzatildi
- `Frontend/allquest.js` (477 KB) **o'chirildi** (2026-12-02). Ma'lumotlar endi `Data/` da.

### 2.3. Savollar bazasi bir necha nusxada, sinxronizatsiyasiz
| Joy | Hajm |
|---|---|
| `Data/bundled-data.js` | 1311 savol (asosiy manba) |
| `Data/images/` | 929 rasm |
| `Mobile/www/data/questions.js` | `Data/bundled-data.js`dan generatsiya |
| `Backend/prisma/content/questions.ts` | namunaviy bank |

- Bitta manba (single source of truth) va avtomatik sinxronlash mexanizmi yo'q. Bir joyda o'zgartirilgan savol boshqasiga yetib bormaydi.

### 2.4. Google Fonts CSP bilan ziddiyatda
- `Frontend/index.html:8` va barcha `pages/*.html` `fonts.googleapis.com`dan Roboto yuklaydi.
- `Backend/src/app.ts:79` va `deploy/nginx.conf.template` CSP'da `font-src 'self' data:` — tashqi shrift **bloklanadi**.
- Internetsiz ham shrift yuklanmaydi (Mobile'da bu hisobga olingan, webda yo'q).

### 2.5. Deploy registry egasi mos emas
- `deploy/.env.production.example:5` — `IMAGE_REGISTRY=ghcr.io/omonqulovjasurbek04-hue`.
- Repo/brend egasi `TheAbdullayevDev`. Eski loyihadan qolgan qiymat; image push noto'g'ri akkauntga ketadi.

### 2.6. Chalkash, tugallanmagan prototip
- `Mobile/avtotest-web/` — alohida veb-ilova prototipi (Supabase, 33 ta namunaviy savol, boshqa dizayn). Asosiy `Frontend/`/`Mobile/` bilan bog'lanmagan va ishlatilmaydi.
- Repoda uch xil "frontend" bor: `Frontend/`, `Mobile/www/`, `Mobile/avtotest-web/`.

### 2.7. Bo'sh va tashlandiq papkalar — ✅ tuzatildi
- `Data/` endi to'ldirilgan: `bundled-data.js`, `images/`, `videos/`, `template-icons/`.
- Root `.gitignore` qo'shildi (node_modules, dist, .env, keystore, Android build va h.k.).

---

## 3. 🔴/🟠 Xavfsizlik

### 3.1. Litsenziya serveri zaif (Apps Script)
- `Mobile/apps-script/Code.gs:147` — parollar Google Sheets'da **ochiq matnda** saqlanadi va solishtiriladi.
- `Code.gs:85` — `adminKey` `!==` bilan solishtiriladi (constant-time emas).
- `Code.gs:158` — token oddiy `Utilities.getUuid()`, muddati yo'q; faqat qayta login'da almashadi.
- Login/check uchun **rate-limit yo'q** — parolni cheksiz urinib ko'rish mumkin.
- CORS `text/plain` orqali chetlab o'tilgan; Apps Script bepul limitlari ko'p foydalanuvchida yetmaydi.

### 3.2. Litsenziya himoyasi to'liq mijoz tomonda
- `Mobile/www/js/license.js` — muddat, bloklash va qurilma tekshiruvi telefonning o'zida.
- APK ichidagi savollar, vaqt va `config.js` teskari muhandislik qilish mumkin (hujjatda tan olingan).
- `wipeOnLock` faqat natijalarni o'chiradi; savollarni himoya qilmaydi.

### 3.3. Maxfiy manzillar kodda
- `Mobile/www/js/config.js:8,18,25` — Apps Script `/exec`, `raw.githubusercontent.com` va GitHub LFS manzillari ochiq. APK ichidan ko'rinadi (repo private bo'lsa ham).
- `Mobile/admin/admin.js:133` — `adminKey` brauzer `localStorage`da ochiq saqlanadi.

### 3.4. Backend `.gitignore` juda tor
- `Backend/.gitignore` faqat `node_modules`, `dist`, `.env`, `*.log`.
- `coverage/`, `.DS_Store`, `*.tsbuildinfo`, `prisma/*.db` kabi fayllar uchun qoida yo'q.

---

## 4. 🟡 O'rtacha (texnik qarz)

### 4.1. Frontend optimallashtirilmagan
- Tailwind build/minify bor, lekin har sahifada baribir **821 KB** `Data/bundled-data.js` qayta yuklanadi.
- `Data/images/` — 929 rasm ~212 MB; ba'zi rasmlar 1.3 MB (jpg) va 1.1 MB (png). WebP/lazy-load/rasm o'lchamlari izchil emas.
- `pages/*.html` deyarli bir xil shablon — header/script'lar har faylda takrorlanadi (DRY emas).

### 4.2. Mobile hajmi va tuzilishi
- `Mobile/www` ~70 MB (913 rasm), APK katta.
- `Mobile/www/js/app.js` 47.7 KB — bitta monolit fayl, modullarga bo'linmagan.
- Rasmlar aralash `jpg`/`webp`; `compress-images.ps1` natijasi izchil emas.

### 4.3. Backend sifat nazorati
- 59 test mavjud, lekin CI'da avtomatik ishlamaydi.
- `lint`/`typecheck` majburiy emas (pre-commit/CI yo'q).
- **`npm run typecheck` xato beradi** (2026-12-02 holatiga 11 ta xato):
  - `src/lib/cache.ts:1` — `redis` eksporti yo'q; `:168` — `v` implicitly `any`.
  - `src/lib/i18n.ts:258` — matn turi mos emas.
  - `src/routes/videoProgress.routes.ts:30,33,50,67` — `req.user` yo'q, `string` → `number`.
  - `src/services/background.service.ts:158,196,221` — `cleanupExpiredOrders`, `sendPendingTelegramNotifications`, `warmupLeaderboardCache` funksiyalari topilmaydi.
- `prisma/content/questions.ts` faqat 246 qator — to'liq savollar banki emas, namuna.

### 4.4. i18n to'liq emas
- `Frontend/js/data.js:59` — `ru: null`; rus tilida savol matni o'zbekcha qoladi.
- Kirill avtomatik translit (`toCyr`) — imlo/xatolar ehtimoli bor.

### 4.5. Video infratuzilmasi barqaror emas
- Videolar GitHub LFS'da; oylik trafik limiti ko'p foydalanuvchiga yetmaydi.
- `.mov` kengaytmasi va `media.githubusercontent.com` — sinov uchun; doimiy CDN/server yo'q.
- `Frontend` va `Mobile` video manbalari ikki xil.

### 4.6. Hujjatlar nomuvofiqligi
- `docs/TALABLAR.md` ayrim joylarda eskirgan: `telegram` "bo'sh" deyilgan, lekin `config.js:22` da to'ldirilgan; `oddiy` narx 500 000, kodda 50 000.
- `deploy/render.yaml` mavjud bo'lmagan `docs/DEPLOY_FREE.md` ga havola qiladi.
- Root `README.md` deyarli bo'sh.

### 4.7. Backend va Mobile ma'lumot modeli mos emas
- Mobile `questions.js` ixcham massiv formatida; Backend `Question`/`Test` Prisma modellari bilan boshqacha.
- Backend'ga ko'chish uchun migratsiya/import skripti yo'q.

---

## 5. ⚪ Kichik

- `docs/` da faqat `TALABLAR.md` bor edi; struktura va kamchilik hujjatlari yo'q edi (endi qo'shildi).
- Rootda `LICENSE` yo'q.
- `README.md` sarlavhasi `# Android` — loyiha nomiga mos emas.
- Ba'zi rasm fayllari `12083-1.jpg` kabi eski nomlash bilan qolgan.
- `Data/template-icons` (6 fayl) hozir kodda ishlatilmaydi (zaxira).
- `.bat`/`.ps1` skriptlar faqat Windows uchun; boshqa OS'da ishlamaydi.

---

## 6. Ustuvorlik bo'yicha tavsiyalar

1. **Deploy'ni tuzatish** — `deploy/` ni hozirgi statik `Frontend/` va `Backend/` ga moslash (yoki eski React frontendni olib tashlash).
2. **Yagona savollar manbasi** — ✅ qisman: `Data/bundled-data.js` yagona manba, `allquest.js` o'chirildi. Keyingi qadam: web/mobile/backendga avtomatik generatsiya.
3. **Narxni tuzatish** — `config.js` `50000` → `500000`.
4. **Video server** — doimiy CDN (`videoBase`) va web uchun ham umumiy manba.
5. **Arxitektura qarori** — Backend'ni asosiy qilib, Mobile va webni unga ulash YOKI Backend'ni olib tashlab, hujjatni yangilash.
6. **Xavfsizlik** — Apps Script parollarini hash qilish, rate-limit, token muddati; ✅ root `.gitignore` qo'shildi.
7. **CI** — GitHub Actions: backend test/lint/typecheck, frontend/mobile build tekshiruvi.
8. **Hujjat** — to'liq root `README.md`, ishga tushirish yo'riqnomasi, `TALABLAR.md`ni yangilash.
9. **Optimallashtirish** — rasm WebP + lazy-load, JS minify, `Data/bundled-data.js`ni bo'laklarga ajratish.

---

## 7. Joriy holat qayta auditi (2026-12-02)

Audit `Jasurbek` shoxidagi `906fc84` holatida bajarildi. Quyida hozirgi kod bilan qayta tasdiqlangan muammolar va eski bandlarning holati keltirilgan.

### 7.1. Joriy tasdiqlangan kamchiliklar

#### 7.1.1. 🔴 Deploy konfiguratsiyasi Linux'da buildni to'xtatadi

- `deploy/Dockerfile.api:4-9,19` `backend/` yo'lini, `deploy/Dockerfile.web:5,7` esa `frontend/` yo'lini ko'chiradi. Repodagi haqiqiy nomlar `Backend/` va `Frontend/`.
- `deploy/render.yaml:18,99` ham `rootDir: backend` va `rootDir: frontend` deb ko'rsatadi.
- Linux/Docker fayl tizimida registr farqlanadi. Shu sabab Docker `COPY` va Render root directory repo papkalarini topolmaydi; API va web deploy pipeline'ini tuzatmasdan ishga tushirib bo'lmaydi.
- `deploy/render.yaml:3` `docs/DEPLOY_FREE.md` ga yo'naltiradi, lekin bu hujjat mavjud emas.

#### 7.1.2. 🟠 Vite build butun `Data/`ni production ichiga ko'chiradi

- `Frontend/vite.config.js:21-24` build tugaganda `Data/`ni filtrlarsiz, rekursiv ravishda `Frontend/dist/data/`ga nusxalaydi.
- Audit paytidagi build natijasi **307,279,013 bayt (~293 MiB)** bo'ldi. Uning ichida `Data/loyiha/node_modules/` ham bor edi (**11,393,748 bayt**); `Data/loyiha/img/` ichidagi 913 rasm **72,448,957 bayt** hajmni egallaydi.
- Natijada web deploy ortiqcha loyiha fayllari va lokal o'rnatilgan paketlarni ham olib ketadi. `Data/` ichidagi kerakli kontent fayllarinigina kiritadigan allowlist kerak; faqat `.gitignore` bunga ta'sir qilmaydi.

#### 7.1.3. 🟠 Mobile savollarini qayta yig'ish ishlamaydi

- `Mobile/tools/build-data.js:10-13` `Frontend/loyiha/js/data.js` faylini o'qishga urinadi. Hozirgi `Frontend/` React/Vite ilova bo'lib, bu yo'l mavjud emas (`Frontend/src/lib/data.js` mavjud).
- `cd Mobile; node tools/build-data.js` tekshiruvi `ENOENT` bilan tugadi. Shuning uchun `Mobile/package.json` dagi `npm run data` ham yangi savollarni va `tools/images.json`ni yig'a olmaydi.
- Generatorni hozirgi yagona manbaga moslash va Mobile hamda `Data/loyiha` chiqishlarini bitta takrorlanadigan buyruq bilan yaratish kerak.

#### 7.1.4. 🟠 Tarif narxi talabdan 10 baravar past

- `Mobile/www/js/config.js:32` va `Data/loyiha/js/config.js:32` oddiy tarifni **50 000** qilib belgilaydi; `docs/TALABLAR.md:73,135` esa **500 000 so'm** deydi.
- Xarid ekranida noto'g'ri narx ko'rsatilishi mumkin. Narxning yagona ishonchli manbasi bo'lishi, mobil va veb konfiguratsiyalar hamda talab hujjati bir vaqtda yangilanishi kerak.

#### 7.1.5. 🟠 Litsenziya parollari ochiq matnda saqlanadi

- `Mobile/apps-script/Code.gs:147,203` login parolini Google Sheets'dagi qiymat bilan oddiy matn ko'rinishida solishtiradi va yangi parolni o'sha holida yozadi.
- `Mobile/admin/admin.js:133` admin API manzili va `adminKey`ni brauzer `localStorage`iga saqlaydi.
- Sheets yoki admin qurilmasiga ruxsatsiz kirish bo'lsa, hisob ma'lumotlari ochilib qolishi mumkin. Parollarni server tomonda saltlangan hash ko'rinishida saqlash, admin kalitini klientda doimiy saqlamaslik va serverda kirish urinishlarini cheklash kerak.

#### 7.1.6. 🟠 Frontend va Backend foydalanuvchi oqimida ulanmagan

- `Frontend/src/` ichida API chaqiruvlari (`fetch`, `VITE_API_URL`, `/api/`) topilmadi; `Frontend/src/lib/store.js` natija va sozlamalarni `localStorage`da saqlaydi.
- `Backend/` esa alohida JWT, foydalanuvchi, kurs, to'lov va enrollment API'sini yuritadi. `Mobile/` litsenziya va login uchun Google Apps Script/Sheets'dan foydalanadi.
- Shu holatda web, mobil va LMS orasida bitta akkaunt yoki natijalar sinxronizatsiyasi yo'q. Agar bu ataylab alohida mahsulotlar bo'lsa, talab/hujjatlarda chegarasi yozilishi kerak; aks holda integratsiya rejalashtirilmagan.

#### 7.1.7. 🟠 React web shrift va ikonkalari CSP sabab bloklanadi

- `Frontend/index.html:8,10-11` Google Fonts va Font Awesome'ni tashqi domenlardan yuklaydi; Font Awesome'ning 5- va 7-versiyalari bir vaqtda kiritilgan.
- `deploy/render.yaml:127` dagi CSP `style-src` va `font-src` direktivalari faqat `'self'`/`data:`ga ruxsat beradi. `Backend/src/app.ts`da build qilingan sayt uchun beriladigan CSP ham tashqi stylesheet/font domenlarini ruxsat ro'yxatiga qo'shmaydi.
- Production'da Roboto va ikonka CSS'i bloklanadi; kerakli domenlarni CSP'ga aniq qo'shish yoki resurslarni lokal bundle qilish lozim.

#### 7.1.8. 🟡 `Data/loyiha` build buyrug'i yangi ilovani build qilmaydi

- `Data/loyiha/index.html:9` `css/app.css`ni yuklaydi, ammo `Data/loyiha/package.json:9-10` `npm run build` va `watch` orqali `css/main.css`ni chiqaradi.
- Demak build natijasi sahifada ishlatilmaydi; `css/app.css` o'zgartirilganda build uni tekshirmaydi yoki yangilamaydi. Skriptlarni yangi ilovaning haqiqiy CSS jarayoniga moslash yoki Tailwind skriptlarini olib tashlash kerak.

#### 7.1.9. 🟡 Avtomatik tekshiruvlar yetarli emas

- Repoda `.github/workflows/` yo'q, shu sabab push/PR uchun test, lint va build'larni ishga tushiradigan GitHub Actions pipeline mavjud emas. `deploy/render.yaml` dagi `autoDeployTrigger: checksPass` loyiha testlarini o'zi yaratmaydi.
- Backend test natijasi: **141 passed, 274 skipped**. Ko'p integratsion testlar `TEST_DATABASE_URL` bo'lmaganda skip qilinadi; shu muhitda haqiqiy PostgreSQL bilan auth, to'lov, guruh, notification va access-control oqimlari tekshirilmagan.
- `Backend`ning to'liq `npm run lint` buyrug'i **13 ta xato** bilan tugaydi: `middleware/cache.middleware.ts`, `middleware/error.middleware.ts`, `services/adminSettings.service.ts`, `services/auth.service.ts`, `services/test.service.ts`, `utils/emailVerification.ts`.

#### 7.1.10. 🟡 Hujjatlar amaldagi tuzilishga mos emas

- `README.md:1` faqat `# Android` sarlavhasidan iborat; repo ichidagi ishga tushirish va deploy yo'riqnomalari yo'q.
- `docs/TALABLAR.md:17,27` Backend yo'qligini va `Frontend/` oddiy HTML/CSS/JS ekanini yozadi; amalda Backend mavjud, Frontend React/Vite, `Data/loyiha` esa yana alohida statik ilova.
- `Data/README.md:3-4,19-23` `Data/` faqat ma'lumotlar papkasi deydi va eski `Frontend/js/data.js` yo'llarini ko'rsatadi. Hozir `Data/loyiha` ichida to'liq ilova kodi va 913 rasm bor.
- `docs/TALABLAR.md:83,132` Telegram akkaunti bo'sh deydi; hozir `Mobile/www/js/config.js:22` da akkaunt ko'rsatilgan. Eski bayonotlar ham yangilanishi kerak.

#### 7.1.11. 🟡 Video va kontentning tashqi xizmatga bog'liqligi

- `Data/README.md:36` videolar repoda yo'qligini qayd etadi; `Mobile/www/js/config.js:25` video manzili GitHub LFS test endpoint'iga bog'langan.
- GitHub LFS trafik/cheklovlari yoki kontent repodagi URL o'zgarsa video darslar ishlamay qolishi mumkin. Doimiy CDN/object storage va monitoring yo'q; videolarni production'da ishlatishdan oldin server manzili hamda yuklama sinovi kerak.

#### 7.1.12. ⚪ Sayt ijtimoiy havolalari placeholder

- `Frontend/src/pages/Home.jsx:89-91` Telegram, Instagram va YouTube havolalarining hammasi `href="#"`; bosilganda haqiqiy sahifaga olib bormaydi.

### 7.2. Tekshiruv natijalari

- `Frontend`: `npm run build` muvaffaqiyatli; lekin yuqoridagi sabab bilan build papkasi keragidan katta.
- `Backend`: `npm run typecheck` muvaffaqiyatli; `npm test`da 141 test o'tdi va 274 test muhit sabab skip bo'ldi; to'liq lint muvaffaqiyatsiz (13 xato).
- `Data/loyiha`: JS fayllari sintaksisi tekshirildi, statik server smoke-testida asosiy HTML/CSS/JS/data va rasmlar HTTP 200 qaytardi.
- Deploy, Google Apps Script va real Android APK tashqi servis/secret/Android SDK ga bog'liq; bu auditda production muhitida ishga tushirib tekshirilmagan.

### 7.3. Avvalgi ro'yxatdagi bandlar holati

- 4.3-banddagi `Backend npm run typecheck` xatolari joriy `906fc84` holatida tuzatilgan; hozir typecheck o'tadi. Bu tarixiy bandni ochiq deb hisoblamang.
- `APP.telegram` bo'sh degan xulosa eskirgan; hozir konfiguratsiyada qiymat bor.
- Tarif narxi, deploy path'lari, CI yo'qligi, video hosting va hujjatlarning eskirganligi esa qayta tekshiruvda ham tasdiqlandi.

---

## 8. Joriy holat qayta auditi (2026-12-06)

Audit repodagi hozirgi ishchi daraxt asosida bajarildi. `Frontend/` ichida oldindan mavjud, commit qilinmagan tahrirlar bor edi; ular o'zgartirilmadi. Quyidagi bandlar hozirgi fayllardan tekshirildi.

### 8.1. Tasdiqlangan kamchiliklar

#### 8.1.1. 🔴 Linux deploy konfiguratsiyasi katalog nomlarini topmaydi

- `deploy/Dockerfile.api` `backend/`ni, `deploy/Dockerfile.web` `frontend/`ni ko'chiradi; `deploy/render.yaml`da ham `rootDir: backend` va `rootDir: frontend` yozilgan.
- Repo kataloglari `Backend/` va `Frontend/` (bosh harflar bilan). Linux/Docker'da yo'l registri farqlanadi, shu sabab build va Render deploy manba papkalarini topolmaydi.
- Dockerfile sharhlarida `vite.config.ts` deyiladi, amaldagi fayl `Frontend/vite.config.js`.

#### 8.1.2. 🟠 Mobil ma'lumot yig'ish skripti mavjud bo'lmagan manbani o'qiydi

- `Mobile/tools/build-data.js` `Frontend/loyiha/js/data.js`ni ochadi va `ctx.DB`ni kutadi. Hozirgi React frontendda bunday fayl yo'q; mavjud savol modullari `Frontend/src/lib/questions.js`/`Frontend/src/data/questions.js`da, umumiy to'plam `Data/bundled-data.js`da.
- `Mobile/package.json`dagi `data` buyrug'i shu skriptni chaqiradi. Skript joriy tuzilishga moslanmaguncha savollarni yangi manbadan qayta yig'ish jarayoni buzilgan.

#### 8.1.3. 🟠 Tarif narxi hujjat bilan mos emas

- `Frontend/src/lib/config.js:14` va `Mobile/www/js/config.js:32` oddiy tarifni 50 000 deb belgilaydi. Oldingi auditda `docs/TALABLAR.md`da 500 000 so'm гэж тэмдэглэгдсэн; hujjat bilan kod o'rtasidagi tafovut hal qilinmagan.
- Narxni foydalanuvchiga ko'rsatishdan oldin amaldagi biznes narxi yagona manbada belgilanib, web, mobil va hujjatlarda bir xil qilinishi kerak.

#### 8.1.4. 🟠 Mobil litsenziya servisida parol va admin kalitlari himoyasi sust

- `Mobile/apps-script/Code.gs:152,177,237,276` foydalanuvchi parolini Sheets'da oddiy matn sifatida tekshiradi/saqlaydi.
- `Code.gs:88` admin kalitini oddiy tenglik bilan tekshiradi. Admin interfeysi `Mobile/admin/admin.js:133`da API manzili va kalitni `localStorage`ga yozadi.
- Admin ro'yxat ko'rinishi parollarni matn ko'rinishida chiqaradi (`admin.js:79`). Sheets yoki admin brauzeriga kirish oqibati barcha hisoblar oshkor bo'lishi mumkin.

#### 8.1.5. 🟠 Web va Android savol/manba oqimlari ajralgan

- Web savol yuklash va yangilashda `Frontend/src/lib/questions.js` va `Frontend/src/lib/dataUpdate.js`dan foydalanadi; Android esa `Mobile/www/data/questions.js`dagi oldindan yig'ilgan faylni ishlatadi.
- `Mobile/tools/build-data.js`ning eskirgan kirish yo'li sabab umumiy manbadan mobil nusxani ishonchli yangilash yo'q. Kontent yangilanishi web va APK'da turlicha qolishi mumkin.

#### 8.1.6. 🟠 LMS backend asosiy frontend/mobil oqimiga ulanmagan

- `Frontend/src/lib/license.js` Apps Script endpoint'iga murojaat qiladi; `Mobile/www/js/license.js` ham `APP.api` litsenziya servisidan foydalanadi.
- Backend esa alohida LMS API va Prisma ma'lumotlar bazasiga ega. Web va mobilning akkaunt, progress va xarid oqimlari backend bilan umumiy emas; bu mahsulotlar ataylab alohida bo'lmasa, foydalanuvchi ma'lumotlari sinxronlanmaydi.

#### 8.1.7. 🟠 CSP tashqi shrift/ikon resurslarini bloklashi mumkin

- `deploy/render.yaml` va `deploy/nginx.conf.template` CSP `style-src`/`font-src`da faqat lokal va `data:` resurslarga ruxsat beradi.
- `Frontend/index.html`ning joriy holatida tashqi font/ikon importlari ko'rinmadi; shu bois avvalgi auditdagi aynan shu frontendga doir xulosa joriy holatga tatbiq etilmaydi. Lekin CSP production'da tashqi stylesheet/font kerak bo'ladigan yangi resurslarni bloklaydi; ikonlar lokal komponentlar orqali beriladi.

#### 8.1.8. 🟡 `Frontend` build natijasiga butun `Data/` ko'chadi

- `Frontend/vite.config.js`da build yakunida `Data/`ni nusxalovchi hook bor. Filtr bo'lmasa, `Data/` ichidagi ilova kodi, rasmlar va boshqa keraksiz fayllar ham deploy artifact'iga tushadi.
- Savol, rasm va zarur statik resurslar uchun aniq allowlist yoki alohida public data katalogi kerak; aks holda build hajmi va deploy vaqti ortadi.

#### 8.1.9. 🟡 Frontend'da foydalanuvchi ma'lumotlari qurilmada saqlanadi

- `Frontend/src/lib/store.js` localStorage wrapper'dan foydalanadi; progress va sozlamalar qurilmalar o'rtasida sinxronlanmaydi va brauzer ma'lumotlari tozalansa yo'qolishi mumkin.
- Bu backendga ulanmagan arxitektura bilan birga akkauntlararo tiklash/sinxronlashni cheklaydi.

#### 8.1.10. 🟡 Video hosting tashqi manbaga bog'liq

- Web `Frontend/src/lib/config.js`, Android `Mobile/www/js/config.js` GitHub `media.githubusercontent.com` manzilidan video oladi.
- Bu alohida CDN/object storage monitoringi yoki o'z domenidagi barqaror video xizmati emas; tashqi manzil yoki trafik cheklovi o'zgarsa dars videolari ishlamasligi mumkin.

#### 8.1.11. 🟡 Audit hujjatlari o'zaro eskirgan

- Root `README.md` hali ham faqat `# Android`dan iborat.
- `docs/struktura.md` ichida Frontend katalogi va fayllari joriy React tuzilishidan farq qiladigan tavsiflar bor; `docs/TALABLAR.md` va `Data/README.md` ham koddan farq qiladigan joylarini qayta ko'rib chiqishni talab qiladi.
- `deploy/render.yaml` `docs/DEPLOY_FREE.md`ga havola qiladi, lekin fayl topilmadi.

#### 8.1.12. ⚪ Media/CMS havolalari tekshirilishi kerak

- `Mobile/admin/admin.js` ro'yxat ko'rinishida login/parolni ochiq matnda chiqaradi. Bu panelda ekran ulashish yoki nusxa ko'chirishda hisob ma'lumotlari tasodifan oshkor bo'lishi mumkin.
- Mahsulot ichidagi tashqi ijtimoiy havolalar va haqiqiy production media URL'lari auditda alohida ishlatib tasdiqlanmadi.

### 8.2. Hozirgi audit chegarasi

- Bu tekshiruv statik kod ko'rigi bo'ldi; build, test, lint, real Android APK va production servislar qayta ishga tushirilmadi.
- Frontend ishchi daraxtida audit boshlanishidan oldin mavjud o'zgarishlar bo'lgani uchun natijalar commit holatiga emas, ko'rilgan ayni ishchi fayllarga tegishli.

### 8.3. Oldingi xulosalardagi holat o'zgarishlari

- Frontend endi `package.json`, `vite.config.js` va React/Vite manba fayllariga ega; shuning uchun 2026-12-02 dagi "oddiy statik HTML, package.json yo'q" xulosasi eskirgan.
- Hozirgi `Frontend/index.html`da Google Fonts/Font Awesome tashqi importlari ko'rinmaydi; oldingi CSP-shrift bandi ushbu ko'rilgan frontend kodi uchun qayta tasdiqlanmadi.
- `deploy/` yo'llarining kichik harfda qolishi va tarif qiymati tafovuti esa hozirgi kodda ham tasdiqlandi.

---

## 9. Qo‘shimcha kod ko‘rigi (2026-12-06)

**Oldingi auditga tuzatish.** 8.1.8-bandda Vite butun `Data/` papkasini nusxalaydi deb yozilgan. Joriy `Frontend/vite.config.js` faqat React plaginini va saytning asosiy yo‘lini belgilaydi. Unda bunday nusxalash amali yo‘q.

### 9.1. 🟠 Tiklash skripti baza parolini terminalga chiqarishi mumkin

`deploy/restore.sh:9-11` tasdiq berilmaganda ogohlantirishga ulanish manzilini qo‘shadi. Skript faqat `?` dan keyingi parametrlarni kesadi. Manzil ichida foydalanuvchi nomi va parol bo‘lsa, ular terminalda yoki ish jurnallarida ko‘rinadi. Ogohlantirishda faqat server va baza nomini ko‘rsatish kerak.

### 9.2. 🟠 Savollar saqlanmasa ham ilova yangilanishni muvaffaqiyatli deb ko‘rsatadi

`Frontend/src/lib/store.js:10-13` brauzer xotirasiga yozish xatosini yashiradi. Xotira limiti tugaganda `Frontend/src/lib/dataUpdate.js` yangi savollar yozilganini tekshirmasdan yangilanish belgisini o‘chiradi va `done` qaytaradi. Sozlamalar sahifasi qayta yuklanganda eski savollar ochiladi. Bundan tashqari, eski to‘plamga kerakli rasmlar o‘chirishga yuborilgan bo‘lishi mumkin. Android ilovasida ham shu ketma-ketlik bor (`Mobile/www/js/app.js:645-646`). Yozish xatosini foydalanuvchiga bildirish va eski rasmlarni faqat yangi to‘plam saqlangach o‘chirish kerak.

### 9.3. 🟠 Rasm bir xil nom bilan tuzatilsa, eski nusxasi ko‘rinadi

`Frontend/src/lib/questions.js` ichidagi `imgSrc` dastur bilan kelgan rasmni nomi bo‘yicha tanlaydi. `needImgs` bunday nomlarni yuklash ro‘yxatiga kiritmaydi. Avval yuklangan rasmlar ham `Frontend/src/lib/dataUpdate.js`da faqat nomi bo‘yicha tekshiriladi. Masalan, yo‘l belgisi rasmi tuzatilib, fayl nomi saqlansa, yangi savol eski rasm bilan chiqishi mumkin. Kontent nashrida o‘zgargan rasmlarga yangi nom berish yoki rasm versiyasini kesh kalitiga qo‘shish kerak.

### 9.4. 🟠 Muvaffaqiyatsiz zaxira nusxasi tayyor fayllar qatorida qolishi mumkin

`deploy/backup.sh:9-11` bazani bevosita yakuniy `.dump` fayliga yozadi. Disk to‘lsa yoki ulanish yozish vaqtida uzilsa, skript xato bilan to‘xtaydi, ammo qisman yozilgan fayl qolishi mumkin. Keyingi muvaffaqiyatli ishga tushishda saqlanadigan 14 nusxa nom va sana bo‘yicha sanaladi. Bunda chala fayl ham eski, yaroqli nusxaning o‘rnini egallashi mumkin. Nusxani vaqtinchalik faylga yozib, `pg_dump` muvaffaqiyatli tugagach yakuniy nomga o‘tkazish kerak.

Xulosalar joriy kod va konfiguratsiyaga asoslangan. Ushbu ko‘rikda brauzer xotirasini to‘ldirish, bazani tiklash va zaxira olish amallari bajarilmadi.
