# Yangiyer Avtotest — loyiha strukturasi

Haydovchilik nazariy imtihoniga tayyorlov platformasi. Repo bir necha qismdan iborat:
statik web sayt, Android ilova, to'liq backend (LMS), umumiy ma'lumotlar papkasi va deploy konfiguratsiyalari.

> Holat: 2026-12-02. Fayl o'lchamlari taxminiy.

---

## 1. Umumiy ko'rinish

```
Yangiyer-Avtotest/
├── README.md              # deyarli bo'sh ("# Android")
├── .gitignore             # umumiy ignore qoidalari
├── docs/                  # hujjatlar
│   ├── TALABLAR.md        # talablar va bajarilganlar
│   ├── struktura.md       # shu fayl
│   └── kamchilik.md       # kamchiliklar ro'yxati
├── Frontend/              # statik web sayt KODI (HTML/CSS/JS)
├── Mobile/                # Android ilova (Capacitor) + admin + editor + Apps Script
├── Backend/               # Express + Prisma + PostgreSQL LMS API
├── Data/                  # umumiy ma'lumotlar: savollar, rasmlar, videolar
│   ├── bundled-data.js    # test savollari (asosiy manba)
│   ├── images/            # savol rasmlari
│   ├── videos/            # video darsliklar (repoga kirmaydi)
│   └── template-icons/    # zaxira ikonkalar
└── deploy/                # Docker / nginx / deploy skriptlari
```

| Qism | Texnologiya | Hajm | Holat |
|---|---|---|---|
| `Frontend/` | HTML/CSS/JS + Tailwind CSS 3.4, Font Awesome | ~1 MB kod | Ishlaydi, videolarsiz |
| `Data/` | JS ma'lumot + rasm/video | ~212 MB | Savollar va rasmlar to'liq |
| `Mobile/` | Capacitor 8, Android, vanilla JS | ~71 MB | Asosiy mahsulot |
| `Backend/` | Express 4, TypeScript, Prisma 5, PostgreSQL | ~1.4 MB kod | To'liq, lekin frontendga ulanmagan |
| `deploy/` | Docker Compose, nginx, bash | kichik | Boshqa frontendni kutadi (mos emas) |

---

## 2. Dasturlash tillari va texnologiyalar

Loyihada ishlatilgan tillar va ularning qayerda ishlatilishi (fayl soni taxminiy):

| Til / texnologiya | Kengaytma | Fayl | Qayerda ishlatilgan | Vazifasi |
|---|---|---|---|---|
| **JavaScript** | `.js`, `.mjs`, `.gs` | 28 | `Frontend/js`, `Mobile/www/js`, `Mobile/admin`, `Mobile/editor`, `Mobile/tools`, `Backend/scripts`, `Mobile/apps-script`, `Data/bundled-data.js` | Web va mobil logika, savol yig'ish, admin/editor, Apps Script serveri |
| **TypeScript** | `.ts` | 207 | `Backend/src`, `Backend/tests`, `Backend/prisma`, `Backend/scripts` | Backend API, servislar, validatsiya, testlar |
| **HTML** | `.html` | 13 | `Frontend/index.html`, `Frontend/pages`, `Mobile/www`, `Mobile/admin`, `Mobile/editor` | Sahifa va ekran tuzilishi |
| **CSS / Tailwind** | `.css` | 6 | `Frontend/css`, `Mobile/www/css`, `Mobile/admin`, `Mobile/editor` | Dizayn (Tailwind utility + komponentlar) |
| **SQL** | `.sql` | 43 | `Backend/prisma/migrations`, `Mobile/avtotest-web/supabase` | Ma'lumotlar bazasi sxemasi va migratsiyalar |
| **Prisma Schema** | `.prisma` | 1 | `Backend/prisma/schema.prisma` | Ma'lumot modeli (50+ model) |
| **Java** | `.java` | 3 | `Mobile/android/app/src` | Capacitor Android kirish nuqtasi (`MainActivity`) va testlar |
| **Gradle (Groovy)** | `.gradle` | 6 | `Mobile/android` | Android build konfiguratsiyasi |
| **XML** | `.xml` | 10 | `Mobile/android/app/src/main` | AndroidManifest, layout, resurslar |
| **Bash / Shell** | `.sh` | 4 | `deploy/` | Server sozlash, deploy, backup/restore |
| **PowerShell** | `.ps1` | 5 | `Mobile/tools/` | APK yig'ish, rasm/video siqish, ikonka, GitHub push |
| **Batch** | `.bat` | 5 | `Frontend/`, `Mobile/` | Windows uchun qisqa buyruq skriptlari |
| **Python** | `.py` | 1 | `Mobile/github_video_upload.py` | Videolarni GitHub'ga yuklash |
| **Google Apps Script** | `.gs` | 1 | `Mobile/apps-script/Code.gs` | Litsenziya serveri (Sheets bilan) |
| **YAML** | `.yaml`, `.yml` | 2 | `deploy/render.yaml` | Deploy konfiguratsiyasi |
| **JSON** | `.json` | 8 | Capacitor, package, VS Code, Supabase | Konfiguratsiya |
| **Markdown** | `.md` | 9 | `docs/`, `Data/`, `Frontend/CLAUDE.md`, `Mobile/README.md` | Hujjatlar |
| **Dockerfile** | `Dockerfile.*` | 4 | `deploy/`, `Backend/` | Konteyner obrazlari |
| **Nginx config** | `.template` | 2 | `deploy/` | Reverse proxy, CSP, statik sayt |
| **ProGuard** | `.pro` | 1 | `Mobile/android/app` | Android kodini himoyalash |
| **Rasm** | `.jpg`, `.png`, `.webp` | 1873 | `Data/images`, `Mobile/www/img`, `Mobile/android/res` | Savol rasmlari, ikonkalar, splash |

**Asosiy tillar:** JavaScript (frontend/mobile) va TypeScript (backend). Yordamchi: SQL, Bash, PowerShell, Java, Python.
**Runtime:** Node.js 22+ (backend, editor, tools), Android (Capacitor), brauzer (web).

---

## 3. `Frontend/` — React web ilovasi

Vite va React 18 asosidagi ilova. Tailwind CSS dizayn tokenlari va utility classlar uchun,
`src/styles/app.css` esa ilovaning qolgan komponent uslublari uchun ishlatiladi.

```
Frontend/
├── index.html
├── package.json
├── vite.config.js           # Vite, React va umumiy Data/ fayllarini serve/build qilish
├── tailwind.config.js
└── src/
    ├── main.jsx             # React DOM kirish nuqtasi
    ├── index.css            # sahifa va root elementlarning bazaviy uslublari
    ├── app/
    │   ├── App.jsx          # Shadow DOM, ilova holati va sahifa marshrutlari
    │   └── AppContext.js
    ├── pages/               # marshrut bo'yicha ekran komponentlari
    ├── components/
    │   ├── layout/          # AppShell va navigatsiya
    │   └── ui/               # ikonka, til/tema tugmalari, overlaylar
    ├── hooks/                # ilova konteksti, hash-marshrut va title hooklari
    ├── config/               # ilova sozlamalari va statik asset yo'llari
    ├── i18n/                 # tarjimalar va til yordamchilari
    ├── lib/                  # savollar, litsenziya va localStorage logikasi
    ├── styles/               # app.css va Tailwind manba CSS'i
    └── utils/                # qayta ishlatiladigan validatsiya yordamchilari
```

**Qoidalar:** yangi ekranlarni `src/pages/`ga, qayta ishlatiladigan vizual elementlarni
`src/components/`ga, React hooklarini `src/hooks/`ga qo'shing. `companents` kabi
muqobil/xato nomlangan papkalar ochmang. Ilova konteksti `src/app/AppContext.js`da,
mahalliy saqlash va litsenziya logikasi esa `src/lib/`da turadi.

**Ma'lumot oqimi:** `Data/loyiha/data/questions.js` → `src/lib/data.js` → sahifalar;
foydalanuvchi sozlamalari va progress `src/lib/store.js`-dagi localStorage wrapper orqali saqlanadi.
`vite.config.js` umumiy `Data/` papkasini `/data` yo'li bilan serve qiladi va production buildga nusxalaydi.

---

## 4. `Data/` — umumiy ma'lumotlar

Web va Mobile uchun barcha kontent. Kod bu papkadan foydalanadi, ma'lumot kod ichida saqlanmaydi.

```
Data/
├── README.md              # ma'lumotlarni yangilash qo'llanmasi
├── bundled-data.js        # 1311 savol / 66 shablon (821 KB, asosiy manba)
├── images/                # 929 savol rasmi + logo.png / logo2.png
├── videos/                # video darsliklar (repoga kirmaydi, README bilan)
└── template-icons/        # 6 ta ikonka (zaxira, hozir ishlatilmaydi)
```

**Format:** `globalThis.BUNDLED_TEMPLATES = [{ name, questions: [{ savol, variantlar, togri_javob, rasm, izoh, izoh_video }] }]`.
Rasm: `rasmlar/<nom>`, video: `videolar/<bilet>_<savol>.mov`.

---

## 5. `Mobile/` — Android ilova

Capacitor 8 asosidagi oflayn ilova. Litsenziya Google Apps Script + Google Sheets orqali.

```
Mobile/
├── package.json            # Capacitor, skriptlar (data, apk, sync)
├── capacitor.config.json
├── README.md               # o'rnatish/APK qo'llanmasi
├── github_video_upload.py  # videolarni GitHub'ga yuklash (Python)
├── www/                    # ilova (APK ichiga shu kiradi)
│   ├── index.html
│   ├── css/app.css
│   ├── js/
│   │   ├── config.js       # versiya, API, tariflar, video/manzillar
│   │   ├── i18n.js         # 3 til
│   │   ├── store.js        # natijalar (localStorage)
│   │   ├── license.js      # login, qurilma, muddat, bloklash
│   │   └── app.js          # ekranlar va test (47.7 KB monolit)
│   ├── data/questions.js   # avtomatik yaratiladi (511 KB)
│   └── img/                # 913 siqilgan rasm
├── apps-script/
│   └── Code.gs             # litsenziya serveri (login/check/admin)
├── admin/                  # o'qituvchi paneli (brauzerda)
│   ├── index.html
│   ├── admin.js
│   └── admin.css
├── editor/                 # savol qo'shish dasturi (localhost:5577)
│   ├── server.js
│   └── ui/{index.html, editor.js, editor.css}
├── tools/
│   ├── build-data.js       # Data/ dan savollarni yig'ish
│   ├── compress-images.ps1 # rasmlarni siqish
│   ├── compress-videos.ps1 # videolarni siqish (ffmpeg)
│   ├── build-apk.ps1       # imzolangan APK
│   ├── make-icons.ps1      # ikonka/splash (Data/images/logo2.png)
│   └── github-push.ps1     # GitHub'ga yuklash
├── android/                # Capacitor Android loyihasi (Gradle, Java)
├── avtotest-web/           # ALOHIDA tugallanmagan prototip (Supabase)
├── savol-qoshish.bat
├── videolarni-siqish.bat
└── github-yuklash.bat
```

**Asosiy ekranlar:** Kirish, Bosh sahifa, Test, Profil, Sozlamalar, Tariflar.
**Tariflar:** `free` (2 bilet), `oddiy` (30 kun), `video` (15 kun, videolar).

---

## 6. `Backend/` — LMS API

Mustaqil, to'liq platforma: autentifikatsiya, kurslar, testlar, to'lov, guruhlar, media, CMS.

```
Backend/
├── package.json            # skriptlar: dev, build, test, lint, prisma:*
├── tsconfig.json
├── vitest.config.ts
├── eslint.config.mjs
├── Dockerfile
├── .env.example            # 50+ env kalit
├── .gitignore
├── prisma/
│   ├── schema.prisma       # 50+ model
│   ├── migrations/         # 41 migratsiya
│   ├── bootstrap.ts        # prod bootstrap (katalog, savollar, admin)
│   ├── seed.ts / seed-roles.ts
│   └── content/
│       ├── catalog.ts
│       ├── courses.ts
│       └── questions.ts    # namuna savollar banki
├── scripts/                # prod-smoke, perf-check (.mjs)
├── tests/                  # 59 test fayli (vitest + supertest)
└── src/
    ├── server.ts           # ishga tushirish, graceful shutdown
    ├── app.ts              # express, helmet/CORS/CSP, route mount
    ├── config/
    │   ├── env.ts          # env validatsiya (prod'da qat'iy)
    │   └── database.ts     # Prisma client
    ├── routes/             # 20 route fayli
    ├── controllers/        # 13 controller
    ├── services/           # 44 biznes-logika servisi
    ├── middleware/         # auth, admin, rate limit, cache, error
    ├── lib/                # 30 yordamchi modul
    │   ├── media/          # S3, HLS, antivirus, rasm xavfsizligi
    │   ├── payments/       # provider abstraksiyasi (mock)
    │   └── ...             # i18n, cache, redis, totp, pricing
    ├── utils/              # jwt, password, cookies, redact...
    ├── validators/         # 10 zod validatsiya fayli
    └── scripts/            # superadmin, video import
```

**Model guruhlari:** User, Course/Lesson/Question/Test, Order/Payment/Refund/Enrollment,
TeacherGroup/ScheduleSlot/Attendance, Media/VideoAsset/FileAsset, CMS, Notification, AuditLog, PlatformSetting.

**Route guruhlari:** `/api/auth`, `/api`, `/api/admin/*`, `/api/video`, `/api/telegram/webhook`, `/api/health`, `/api/metrics`.

---

## 7. `deploy/` — infratuzilma

```
deploy/
├── docker-compose.prod.yml # db, redis, clamav, migrate, api, web
├── Dockerfile.api          # Backend (build → migrate → runtime)
├── Dockerfile.web          # Vite/React build kutadi (bu repo bilan mos EMAS)
├── Dockerfile.railway
├── nginx.conf.template     # statik sayt + xavfsizlik headerlari
├── nginx/eavto.conf.template
├── render.yaml             # Render Blueprint (Neon DB)
├── deploy.sh               # CI image push + deploy
├── server-setup.sh         # serverda bir marta sozlash
├── backup.sh / restore.sh  # PostgreSQL backup/restore
└── .env.production.example # production env namunasi
```

---

## 8. `docs/` — hujjatlar

```
docs/
├── TALABLAR.md     # buyurtmachi talablari va bajarilganlar
├── struktura.md    # shu fayl
└── kamchilik.md    # aniqlangan kamchiliklar
```

---

## 9. Ma'lumot manbalari (muhim)

Savollar bir necha joyda saqlanadi va ular orasida avtomatik sinxronizatsiya yo'q:

| Joy | Format | Hajm |
|---|---|---|
| `Data/bundled-data.js` | Web uchun boy format (asosiy manba) | 1311 savol |
| `Data/images/` | Savol rasmlari | 929 fayl |
| `Mobile/www/data/questions.js` | `build-data.js` hosilasi | `Data/bundled-data.js`dan |
| `Backend/prisma/content/questions.ts` | LMS namunaviy bank | kichik |

**Video:** `Mobile` videoni GitHub LFS'dan oladi (`config.js → videoBase`), web esa
`Data/videos/` dan kutadi. `Data/videos/` hozir bo'sh (31 GB video repoga kirmagan).

---

## 10. Ishga tushirish (qisqa)

```powershell
# Web sayt — CSS build + ochish
cd Frontend
npm install
npm run build
start index.html

# Android ilova
cd Mobile
npm install
npm run data        # Data/ dan savol + rasmlarni yig'ish
npm run apk         # imzolangan APK -> dist/

# Backend
cd Backend
npm install
copy .env.example .env   # qiymatlarni to'ldirish
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

> `Backend/`, `Mobile/` va `Frontend/` uchun `npm install` bajarilgan.
> `Frontend/` da uslublar Tailwind bilan yig'iladi: `npm run build` (yoki `npm run watch`).

---

## 11. Bog'liqliklar diagrammasi

```
        ┌─────────────────────────┐        ┌──────────────────────┐
        │  Frontend (statik kod)  │───────▶│  Data/               │
        │  HTML/CSS/JS            │        │  bundled-data.js     │
        │  localStorage           │        │  images/ videos/     │
        └─────────────────────────┘        └──────────────────────┘
                                                     ▲
        ┌─────────────────────────┐                  │
        │  Mobile (Capacitor)     │──────────────────┘
        │  offline APK            │─────▶ Google Apps Script + Sheets
        └─────────────────────────┘─────▶ GitHub LFS (videolar)

        ┌─────────────────────────┐
        │  Backend (LMS API)      │  ── hech bir frontendga ULANMAGAN
        │  Express + Prisma       │
        └─────────────────────────┘

        ┌─────────────────────────┐
        │  deploy/                │  ── Vite/React frontendni kutadi (mos emas)
        └─────────────────────────┘
```
